import { NextRequest, NextResponse } from "next/server";
import { ApifyClient } from "apify-client";
import { requireUserId } from "@/lib/api-auth";
import { readJsonBody, toErrorResponse } from "@/lib/api-error";
import { checkRateLimit } from "@/lib/rate-limit";
import { searchPreferencesSchema, type ScrapedJob } from "@/lib/jobs/search-types";

export const runtime = "nodejs";
// Apify actor runs can take a while; give the handler room on platforms that honour this.
export const maxDuration = 300;

const ACTOR_ID = "3wBvpEIGPBWRrA2jV";

const client = new ApifyClient({
  token: process.env.APIFY_API_TOKEN!,
});

function str(v: unknown): string | null {
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

/**
 * The Apify Google Jobs actor isn't guaranteed to use one fixed field layout, so we read
 * from the common aliases and keep only the fields the table shows.
 */
function normalizeJob(item: Record<string, unknown>, index: number): ScrapedJob {
  const meta = (item.metadata ?? item.detectedExtensions ?? {}) as Record<string, unknown>;
  const rawOptions = Array.isArray(item.applyOptions)
    ? item.applyOptions
    : Array.isArray(item.apply_options)
      ? item.apply_options
      : [];
  const firstOption = (rawOptions[0] ?? {}) as Record<string, unknown>;

  const applyLink =
    str(item.applyLink) ??
    (rawOptions.length ? str(firstOption.link) ?? str(firstOption.url) : null) ??
    str(item.url) ??
    str(item.shareLink) ??
    str(item.share_link) ??
    str(item.link);

  return {
    id: str(item.id) ?? str(item.jobId) ?? str(item.job_id) ?? `job-${index}`,
    title: str(item.title) ?? str(item.jobTitle) ?? str(item.position) ?? str(item.role),
    company: str(item.companyName) ?? str(item.company) ?? str(item.company_name) ?? str(item.employer),
    location: str(item.location) ?? str(item.jobLocation),
    via: str(item.via) ?? str(item.source) ?? str(item.publisher),
    postedAt: str(meta.postedAt) ?? str(meta.posted_at) ?? str(item.postedAt) ?? str(item.datePosted),
    salary: str(meta.salary) ?? str(item.salary),
    scheduleType:
      str(meta.scheduleType) ??
      str(meta.schedule_type) ??
      str(item.scheduleType) ??
      str(item.employmentType) ??
      str(item.jobType),
    applyLink,
  };
}

export async function POST(request: NextRequest) {
  try {
    const userId = await requireUserId();
    // Actor runs cost money — cap how often a user can trigger one.
    await checkRateLimit(`jobs-scrape:${userId}`, 20, 3600);

    const prefs = searchPreferencesSchema.parse(await readJsonBody(request));

    const input = {
      queries: prefs.queries,
      locations: prefs.locations,
      country: prefs.country,
      maxJobsPerSearch: prefs.maxJobsPerSearch,
      postedWithin: prefs.postedWithin,
      employmentType: "any",
      includeDescription: false,
      onlyNewJobs: false,
    };

    const run = await client.actor(ACTOR_ID).call(input);
    const { items } = await client.dataset(run.defaultDatasetId).listItems();

    const jobs = (items as Record<string, unknown>[]).map(normalizeJob);

    return NextResponse.json({ success: true, total: jobs.length, jobs });
  } catch (error) {
    return toErrorResponse(error, "api.jobs.scrape");
  }
}
