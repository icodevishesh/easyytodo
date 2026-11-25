import { applyExtractionResult, getJobById } from "@/lib/jobs/db";
import { getCachedExtraction, setCachedExtraction } from "@/lib/jobs/url-cache";
import type { ExtractionResult } from "@/lib/jobs/types";
import { logEvent } from "@/lib/logger";
import { FetchPageError, fetchPageHtml } from "./fetch-page";
import { extractWithLLM } from "./gemini";
import {
  extractEmbeddedState,
  extractJsonLd,
  extractOpenGraphTitle,
  extractReadableText,
  looksLikeLoginWall,
  mapSchemaEmploymentType,
} from "./parse-page";

function emptyResult(): ExtractionResult {
  return {
    company: null,
    role: null,
    location: null,
    workMode: null,
    employmentType: null,
    salaryText: null,
    descriptionSnapshot: null,
    fieldConfidence: {},
  };
}

function hasUsableResult(result: ExtractionResult): boolean {
  return Boolean(result.company || result.role);
}

/**
 * Runs the full link-extraction pipeline for one job: url_cache check, SSRF-safe fetch,
 * JSON-LD -> OpenGraph/title -> readable-text extraction, an LLM call only if company/role
 * are still missing, then writes the result and sets extraction_state to "done" or "failed".
 * Never logs raw page HTML/text — only short, structured summaries.
 */
export async function runExtraction(userId: string, jobId: string): Promise<void> {
  const job = await getJobById(userId, jobId);
  if (!job) {
    void logEvent({ level: "warn", scope: "extraction.pipeline", message: "Job not found", userId, meta: { jobId } });
    return;
  }
  if (!job.url || !job.urlNormalized) {
    await applyExtractionResult(jobId, emptyResult(), "failed");
    return;
  }

  const cached = await getCachedExtraction(job.urlNormalized);
  if (cached) {
    const state = hasUsableResult(cached) ? "done" : "failed";
    await applyExtractionResult(jobId, cached, state);
    void logEvent({
      level: "info",
      scope: "extraction.pipeline",
      message: "Reused a cached extraction (fresh within 7 days)",
      userId,
      meta: { jobId, url: job.urlNormalized, state },
    });
    return;
  }

  let html: string;
  try {
    const fetched = await fetchPageHtml(job.url);
    html = fetched.html;
  } catch (err) {
    const code = err instanceof FetchPageError ? err.code : "unknown";
    void logEvent({
      level: "error",
      scope: "extraction.pipeline",
      message: `Could not fetch the page (${code})`,
      userId,
      meta: { jobId, code },
    });
    await applyExtractionResult(jobId, emptyResult(), "failed");
    return;
  }

  const jsonLd = extractJsonLd(html);
  const embeddedState = extractEmbeddedState(html);
  const og = extractOpenGraphTitle(html);
  const text = extractReadableText(html);

  if (embeddedState) {
    void logEvent({
      level: "info",
      scope: "extraction.pipeline",
      message: "Found embedded page state (e.g. __NEXT_DATA__); using it as LLM input",
      userId,
      meta: { jobId, embeddedStateChars: embeddedState.length },
    });
  }

  // The visible-text heuristic can false-positive on heavily client-rendered pages where
  // the real content lives in embedded state (or JSON-LD) rather than the static HTML text.
  if (!jsonLd && !embeddedState && looksLikeLoginWall(text)) {
    void logEvent({
      level: "warn",
      scope: "extraction.pipeline",
      message: "Page looks blocked, login-walled, or empty",
      userId,
      meta: { jobId, textLength: text.length },
    });
    await applyExtractionResult(jobId, emptyResult(), "failed");
    return;
  }

  // Prefer the page's own data over scraped visible text — more complete and more accurate.
  const llmInput = embeddedState ?? text;

  const result: ExtractionResult = {
    company: jsonLd?.company ?? null,
    role: jsonLd?.role ?? og.title,
    location: jsonLd?.location ?? null,
    workMode: null,
    employmentType: mapSchemaEmploymentType(jsonLd?.employmentType ?? null),
    salaryText: jsonLd?.salaryText ?? null,
    descriptionSnapshot: text.slice(0, 2000) || null,
    fieldConfidence: {},
  };
  if (result.company) result.fieldConfidence.company = jsonLd?.company ? 0.95 : 0.5;
  if (result.role) result.fieldConfidence.role = jsonLd?.role ? 0.95 : 0.5;

  const companyConfident = (result.fieldConfidence.company ?? 0) >= 0.6;
  const roleConfident = (result.fieldConfidence.role ?? 0) >= 0.6;

  if (!companyConfident || !roleConfident) {
    const llm = await extractWithLLM(llmInput);
    if (llm) {
      if (!companyConfident) {
        result.company = llm.company ?? result.company;
        result.fieldConfidence.company = llm.confidence.company;
      }
      if (!roleConfident) {
        result.role = llm.role ?? result.role;
        result.fieldConfidence.role = llm.confidence.role;
      }
      result.location = result.location ?? llm.location;
      result.workMode = result.workMode ?? llm.work_mode;
      result.employmentType = result.employmentType ?? llm.employment_type;
      result.salaryText = result.salaryText ?? llm.salary_text;
    }
  }

  const success = hasUsableResult(result);
  await applyExtractionResult(jobId, result, success ? "done" : "failed");
  if (success) await setCachedExtraction(job.urlNormalized, result);

  void logEvent({
    level: success ? "info" : "warn",
    scope: "extraction.pipeline",
    message: success ? "Extraction completed" : "No usable company/role found on the page",
    userId,
    meta: {
      jobId,
      company: result.company,
      role: result.role,
      usedLlm: !companyConfident || !roleConfident,
      usedEmbeddedState: Boolean(embeddedState),
    },
  });
}
