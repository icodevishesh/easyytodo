import * as cheerio from "cheerio";
import type { EmploymentType } from "@/lib/jobs/types";

export interface JsonLdJobPosting {
  company: string | null;
  role: string | null;
  location: string | null;
  /** Raw schema.org employmentType value (e.g. "FULL_TIME"); map via mapSchemaEmploymentType. */
  employmentType: string | null;
  salaryText: string | null;
  /** YYYY-MM-DD, or null. */
  applyDeadline: string | null;
}

function firstJobPostingNode(data: unknown): Record<string, unknown> | null {
  const nodes: unknown[] = Array.isArray(data)
    ? data
    : data && typeof data === "object" && Array.isArray((data as Record<string, unknown>)["@graph"])
      ? (data as Record<string, unknown>)["@graph"] as unknown[]
      : [data];

  for (const node of nodes) {
    if (!node || typeof node !== "object") continue;
    const type = (node as Record<string, unknown>)["@type"];
    const isJobPosting = type === "JobPosting" || (Array.isArray(type) && type.includes("JobPosting"));
    if (isJobPosting) return node as Record<string, unknown>;
  }
  return null;
}

/** Extracts the first JobPosting JSON-LD block from the page, if any. */
export function extractJsonLd(html: string): JsonLdJobPosting | null {
  const $ = cheerio.load(html);
  const scripts = $('script[type="application/ld+json"]');

  for (const el of scripts.toArray()) {
    let data: unknown;
    try {
      data = JSON.parse($(el).text());
    } catch {
      continue;
    }
    const node = firstJobPostingNode(data);
    if (!node) continue;

    const company =
      typeof node.hiringOrganization === "object" && node.hiringOrganization
        ? ((node.hiringOrganization as Record<string, unknown>).name as string | undefined) ?? null
        : null;
    const role = typeof node.title === "string" ? node.title : null;

    const jobLocation = Array.isArray(node.jobLocation) ? node.jobLocation[0] : node.jobLocation;
    const address =
      jobLocation && typeof jobLocation === "object"
        ? (jobLocation as Record<string, unknown>).address
        : undefined;
    let location: string | null = null;
    if (address && typeof address === "object") {
      const a = address as Record<string, unknown>;
      location =
        [a.addressLocality, a.addressRegion, a.addressCountry].filter((v) => typeof v === "string" && v).join(", ") ||
        null;
    }

    const employmentTypeRaw = Array.isArray(node.employmentType) ? node.employmentType[0] : node.employmentType;
    const employmentType = typeof employmentTypeRaw === "string" ? employmentTypeRaw : null;

    let salaryText: string | null = null;
    const baseSalary = node.baseSalary as Record<string, unknown> | undefined;
    const salaryValue = baseSalary?.value as Record<string, unknown> | undefined;
    if (salaryValue) {
      const currency = (baseSalary?.currency as string) ?? "";
      const unit = typeof salaryValue.unitText === "string" ? `/${salaryValue.unitText.toLowerCase()}` : "";
      if (salaryValue.minValue != null && salaryValue.maxValue != null) {
        salaryText = `${salaryValue.minValue}-${salaryValue.maxValue} ${currency}${unit}`.trim();
      } else if (salaryValue.value != null) {
        salaryText = `${salaryValue.value} ${currency}${unit}`.trim();
      }
    }

    const applyDeadline = typeof node.validThrough === "string" ? node.validThrough.slice(0, 10) : null;

    if (company || role) {
      return { company, role, location, employmentType, salaryText, applyDeadline };
    }
  }

  return null;
}

/** Maps a schema.org employmentType string (e.g. "FULL_TIME", "Full-time") to our enum. */
export function mapSchemaEmploymentType(value: string | null): EmploymentType | null {
  if (!value) return null;
  const v = value.toUpperCase();
  if (v.includes("FULL")) return "full-time";
  if (v.includes("PART")) return "part-time";
  if (v.includes("CONTRACT") || v.includes("TEMP")) return "contract";
  if (v.includes("INTERN")) return "internship";
  return null;
}

export function extractOpenGraphTitle(html: string): { title: string | null; siteName: string | null } {
  const $ = cheerio.load(html);
  const title = $('meta[property="og:title"]').attr("content")?.trim() || $("title").text().trim() || null;
  const siteName = $('meta[property="og:site_name"]').attr("content")?.trim() || null;
  return { title, siteName };
}

/** ~4 chars/token; caps the fallback text sent to the LLM to roughly 6,000 tokens. */
const MAX_TEXT_CHARS = 24000;

/** Strips scripts/styles/nav/footer and returns trimmed visible body text. */
export function extractReadableText(html: string): string {
  const $ = cheerio.load(html);
  $("script, style, noscript, svg, nav, footer, head").remove();
  const text = $("body").text().replace(/\s+/g, " ").trim();
  return text.slice(0, MAX_TEXT_CHARS);
}

const LOGIN_WALL_PHRASES = [
  "sign in to continue",
  "log in to view",
  "please enable javascript",
  "verify you are human",
  "access denied",
  "enable cookies",
];

/** Crude heuristic for a login wall / cookie wall / blocked page: very little real text, or a known phrase. */
export function looksLikeLoginWall(text: string): boolean {
  if (text.length < 200) return true;
  const lower = text.toLowerCase();
  return LOGIN_WALL_PHRASES.some((phrase) => lower.includes(phrase));
}

const EMBEDDED_STATE_MAX_CHARS = 24000; // same ~6,000-token budget as the plain-text fallback

/**
 * Scans forward from `openIndex` (which must point at `{` or `[`) and returns the
 * matching balanced JSON substring, respecting string literals so braces inside
 * quoted strings don't throw off the depth count.
 */
function findBalancedJson(source: string, openIndex: number): string | null {
  const open = source[openIndex];
  const close = open === "{" ? "}" : open === "[" ? "]" : null;
  if (!close) return null;

  let depth = 0;
  let inString: string | null = null;
  let escaped = false;

  for (let i = openIndex; i < source.length; i++) {
    const ch = source[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === inString) inString = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      inString = ch;
      continue;
    }
    if (ch === open) depth++;
    else if (ch === close) {
      depth--;
      if (depth === 0) return source.slice(openIndex, i + 1);
    }
  }
  return null;
}

/**
 * Looks for a page's own embedded state JSON — the same data its client-side JS would
 * render from, often more complete/accurate than scraped visible text. Handles two shapes:
 *   1. Next.js Pages Router's dedicated `<script id="__NEXT_DATA__" type="application/json">`.
 *   2. The generic `window.__SOME_DUNDER_NAME__ = {...}` pattern used by Nuxt, Apollo,
 *      Redux preloaded state, etc. — matched by name shape, not a hardcoded list, so new
 *      frameworks using the same convention work without code changes.
 * Returns a JSON string (truncated to the token budget) or null if nothing parseable is found.
 */
export function extractEmbeddedState(html: string): string | null {
  const $ = cheerio.load(html);
  const nextData = $("script#__NEXT_DATA__").text().trim();
  if (nextData) {
    try {
      JSON.parse(nextData);
      return nextData.slice(0, EMBEDDED_STATE_MAX_CHARS);
    } catch {
      // fall through to the generic scan
    }
  }

  const assignmentPattern = /(?:window\.)?__[A-Z0-9_]+__\s*=\s*/g;
  let match: RegExpExecArray | null;
  while ((match = assignmentPattern.exec(html))) {
    const afterEquals = match.index + match[0].length;
    const next = html[afterEquals];
    if (next !== "{" && next !== "[") continue;
    const json = findBalancedJson(html, afterEquals);
    if (!json) continue;
    try {
      JSON.parse(json);
      return json.slice(0, EMBEDDED_STATE_MAX_CHARS);
    } catch {
      continue;
    }
  }

  return null;
}
