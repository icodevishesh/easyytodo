import type { JobJson } from "@/lib/jobs/serialize";
import type { ScrapedJob, SearchPreferences } from "@/lib/jobs/search-types";

export class ApiClientError extends Error {
  status: number;
  code: string;
  fields?: Record<string, string>;

  constructor(status: number, code: string, message: string, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch {
    throw new ApiClientError(0, "offline", "You appear to be offline");
  }

  const body = await res.json().catch(() => null);

  if (!res.ok) {
    const error = body?.error;
    throw new ApiClientError(
      res.status,
      error?.code ?? "unknown_error",
      error?.message ?? "Something went wrong",
      error?.fields
    );
  }

  return body as T;
}

export function getPreferences() {
  return request<{ preferences: SearchPreferences | null }>("/api/jobs/search-preferences");
}

export function savePreferences(prefs: SearchPreferences) {
  return request<{ preferences: SearchPreferences }>("/api/jobs/search-preferences", {
    method: "PUT",
    body: JSON.stringify(prefs),
  });
}

export function scrapeJobs(prefs: SearchPreferences) {
  return request<{ success: boolean; total: number; jobs: ScrapedJob[] }>("/api/jobs/scrape", {
    method: "POST",
    body: JSON.stringify(prefs),
  });
}

/** Adds a scraped job to the Job Tracker ("applied"). Returns the created job. */
export function addToTracker(input: {
  company: string;
  role: string;
  url?: string;
  job_site?: string;
}) {
  return request<{ job: JobJson }>("/api/jobs", {
    method: "POST",
    body: JSON.stringify({ ...input, status: "applied" }),
  }).then((r) => r.job);
}
