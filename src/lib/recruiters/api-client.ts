import {
  type CreateRecruiterInput,
  type PatchRecruiterInput,
  type RecruiterDetailJson,
} from "./types";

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

export interface ListRecruitersResponse {
  recruiters: RecruiterDetailJson[];
  total: number;
}

export function listRecruiters(params: { q?: string; limit?: number } = {}) {
  const search = new URLSearchParams();
  if (params.q) search.set("q", params.q);
  if (params.limit) search.set("limit", String(params.limit));
  const queryStr = search.toString();
  return request<ListRecruitersResponse>(`/api/recruiters${queryStr ? `?${queryStr}` : ""}`);
}

export function getRecruiter(id: string) {
  return request<{ recruiter: RecruiterDetailJson }>(`/api/recruiters/${id}`).then((r) => r.recruiter);
}

export function createRecruiter(input: CreateRecruiterInput) {
  return request<{ recruiter: RecruiterDetailJson }>("/api/recruiters", {
    method: "POST",
    body: JSON.stringify(input),
  }).then((r) => r.recruiter);
}

export function updateRecruiter(id: string, patch: PatchRecruiterInput) {
  return request<{ recruiter: RecruiterDetailJson }>(`/api/recruiters/${id}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  }).then((r) => r.recruiter);
}

export function deleteRecruiter(id: string) {
  return request<{ recruiter: RecruiterDetailJson }>(`/api/recruiters/${id}`, {
    method: "DELETE",
  }).then((r) => r.recruiter);
}
