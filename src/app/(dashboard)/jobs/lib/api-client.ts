import type { JobJson } from "@/lib/jobs/serialize";
import type {
  CreateJobFromLinkInput,
  CreateJobManualInput,
  JobCounts,
  JobStatusFilter,
  PatchJobInput,
  Stats,
} from "@/lib/jobs/types";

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
    throw new ApiClientError(res.status, error?.code ?? "unknown_error", error?.message ?? "Something went wrong", error?.fields);
  }

  return body as T;
}

export interface ListJobsResult {
  jobs: JobJson[];
  next_cursor: string | null;
  counts: JobCounts;
}

export function listJobs(params: { status: JobStatusFilter; q?: string; cursor?: string; limit?: number }) {
  const search = new URLSearchParams({ status: params.status });
  if (params.q) search.set("q", params.q);
  if (params.cursor) search.set("cursor", params.cursor);
  if (params.limit) search.set("limit", String(params.limit));
  return request<ListJobsResult>(`/api/jobs?${search.toString()}`);
}

export function getJob(id: string) {
  return request<{ job: JobJson }>(`/api/jobs/${id}`).then((r) => r.job);
}

export function createJobManual(input: CreateJobManualInput) {
  return request<{ job: JobJson }>("/api/jobs", { method: "POST", body: JSON.stringify(input) }).then((r) => r.job);
}

export function createJobFromLink(input: CreateJobFromLinkInput) {
  return request<{ job: JobJson; duplicate: boolean }>("/api/jobs/from-link", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function patchJob(id: string, patch: PatchJobInput) {
  return request<{ job: JobJson }>(`/api/jobs/${id}`, { method: "PATCH", body: JSON.stringify(patch) }).then(
    (r) => r.job
  );
}

export function deleteJob(id: string) {
  return request<{ job: JobJson }>(`/api/jobs/${id}`, { method: "DELETE" }).then((r) => r.job);
}

export function restoreJob(id: string) {
  return request<{ job: JobJson }>(`/api/jobs/${id}/restore`, { method: "POST" }).then((r) => r.job);
}

export function markFollowedUp(id: string) {
  return request<{ job: JobJson }>(`/api/jobs/${id}/followed-up`, { method: "POST" }).then((r) => r.job);
}

export function getStats() {
  return request<Stats>("/api/stats");
}
