import { z } from "zod";

// ── Enums ─────────────────────────────────────────────────────

export const JOB_STATUSES = [
  "saved",
  "applied",
  "interview",
  "offered",
  "rejected",
  "no_response",
] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

/** Status filter values accepted by GET /api/jobs (adds the "all" and "active" groupings). */
export const JOB_STATUS_FILTERS = ["all", "active", ...JOB_STATUSES] as const;
export type JobStatusFilter = (typeof JOB_STATUS_FILTERS)[number];

export const WORK_MODES = ["onsite", "hybrid", "remote"] as const;
export type WorkMode = (typeof WORK_MODES)[number];

export const EMPLOYMENT_TYPES = ["full-time", "part-time", "contract", "internship"] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];

export const JOB_SOURCES = ["link", "phone_share", "manual"] as const;
export type JobSource = (typeof JOB_SOURCES)[number];

export const EXTRACTION_STATES = ["pending", "done", "failed"] as const;
export type ExtractionState = (typeof EXTRACTION_STATES)[number];

export const JOB_EVENT_TYPES = [
  "created",
  "status_changed",
  "edited",
  "deleted",
  "restored",
  "followed_up",
] as const;
export type JobEventType = (typeof JOB_EVENT_TYPES)[number];

/** Fields the extraction pipeline (src/lib/extraction) can fill in, and its confidence per field. */
export const EXTRACTABLE_RESULT_FIELDS = [
  "company",
  "role",
  "location",
  "workMode",
  "employmentType",
  "salaryText",
] as const;
export type ExtractableResultField = (typeof EXTRACTABLE_RESULT_FIELDS)[number];

export interface ExtractionResult {
  company: string | null;
  role: string | null;
  location: string | null;
  workMode: WorkMode | null;
  employmentType: EmploymentType | null;
  salaryText: string | null;
  descriptionSnapshot: string | null;
  fieldConfidence: Partial<Record<ExtractableResultField, number>>;
}

// ── Domain types ──────────────────────────────────────────────

export interface Job {
  id: string;
  userId: string;
  url?: string;
  urlNormalized?: string;
  company: string | null;
  role: string | null;
  location?: string | null;
  workMode?: WorkMode | null;
  employmentType?: EmploymentType | null;
  salaryText?: string | null;
  status: JobStatus;
  /** ISO date, e.g. "2026-11-14". */
  appliedAt: string;
  source: JobSource;
  jobSite?: string | null;
  nextStepText?: string | null;
  nextStepAt?: number | null;
  notes?: string | null;
  descriptionSnapshot?: string | null;
  extractionState: ExtractionState;
  /** Per-field confidence 0-1. A value of 1 marks a field as user-edited (never overwritten by extraction). */
  fieldConfidence: Record<string, number>;
  lastStatusChangeAt: number;
  followedUpAt?: number | null;
  deletedAt?: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface JobEvent {
  id: string;
  jobId: string;
  userId: string;
  type: JobEventType;
  fromValue?: string | null;
  toValue?: string | null;
  createdAt: number;
}

// ── Validation ────────────────────────────────────────────────
//
// Request/response field names are snake_case on the wire (per the API design doc),
// translated to the camelCase Job type above at the route handler boundary.
// See FIELD_MAP / toJobJson in ./serialize.ts.

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected an ISO date (YYYY-MM-DD)");

export const createJobManualSchema = z.object({
  company: z.string().trim().min(1, "Company is required"),
  role: z.string().trim().min(1, "Role is required"),
  status: z.enum(JOB_STATUSES).optional(),
  applied_at: isoDate.optional(),
  source: z.literal("manual").optional(),
  url: z.string().trim().url("Must be a valid URL").optional(),
  job_site: z.string().trim().max(100).optional(),
  next_step_text: z.string().trim().max(500).optional(),
  notes: z.string().trim().max(5000).optional(),
});
export type CreateJobManualInput = z.infer<typeof createJobManualSchema>;

export const createJobFromLinkSchema = z.object({
  url: z.string().trim().url("Must be a valid URL"),
  source: z.enum(["link", "phone_share"]).optional(),
});
export type CreateJobFromLinkInput = z.infer<typeof createJobFromLinkSchema>;

export const patchJobSchema = z
  .object({
    company: z.string().trim().min(1).optional(),
    role: z.string().trim().min(1).optional(),
    location: z.string().trim().max(200).nullable().optional(),
    work_mode: z.enum(WORK_MODES).nullable().optional(),
    employment_type: z.enum(EMPLOYMENT_TYPES).nullable().optional(),
    salary_text: z.string().trim().max(200).nullable().optional(),
    status: z.enum(JOB_STATUSES).optional(),
    applied_at: isoDate.optional(),
    job_site: z.string().trim().max(100).nullable().optional(),
    next_step_text: z.string().trim().max(500).nullable().optional(),
    next_step_at: z.number().int().nullable().optional(),
    notes: z.string().trim().max(5000).nullable().optional(),
    url: z.string().trim().url("Must be a valid URL").nullable().optional(),
  })
  .refine((patch) => Object.keys(patch).length > 0, {
    message: "At least one field is required",
  });
export type PatchJobInput = z.infer<typeof patchJobSchema>;

/** Maps snake_case PATCH keys to the camelCase Job field they write. */
export const PATCH_FIELD_MAP: Record<keyof PatchJobInput, keyof Job> = {
  company: "company",
  role: "role",
  location: "location",
  work_mode: "workMode",
  employment_type: "employmentType",
  salary_text: "salaryText",
  status: "status",
  applied_at: "appliedAt",
  job_site: "jobSite",
  next_step_text: "nextStepText",
  next_step_at: "nextStepAt",
  notes: "notes",
  url: "url",
};

/** Subset of PATCH keys the extraction pipeline also writes; editing one pins its confidence to 1. */
export const EXTRACTABLE_PATCH_FIELDS = [
  "company",
  "role",
  "location",
  "work_mode",
  "employment_type",
  "salary_text",
] as const satisfies readonly (keyof PatchJobInput)[];

export const listJobsQuerySchema = z.object({
  status: z.enum(JOB_STATUS_FILTERS).default("all"),
  q: z.string().trim().max(200).optional(),
  sort: z.literal("applied_at_desc").default("applied_at_desc"),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});
export type ListJobsQuery = z.infer<typeof listJobsQuerySchema>;

/**
 * Counts backing the UI's status tabs (All, Active, Offered, Rejected, No response).
 * "all" excludes soft-deleted jobs and status "saved" so it matches stats.total_applied.
 */
export interface JobCounts {
  all: number;
  active: number;
  offered: number;
  rejected: number;
  no_response: number;
}

export interface Stats {
  total_applied: number;
  active: number;
  rejected: number;
  no_response: number;
  offered: number;
  rejected_pct: number;
  no_response_pct: number;
  nearest_offer_deadline: string | null;
  followups_due: number;
}
