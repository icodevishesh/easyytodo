import type { EmploymentType, ExtractionState, Job, JobSource, JobStatus, WorkMode } from "./types";

/** Wire shape of a Job: snake_case, no internal userId. */
export interface JobJson {
  id: string;
  url: string | null;
  url_normalized: string | null;
  company: string | null;
  role: string | null;
  location: string | null;
  work_mode: WorkMode | null;
  employment_type: EmploymentType | null;
  salary_text: string | null;
  status: JobStatus;
  applied_at: string;
  source: JobSource;
  job_site: string | null;
  next_step_text: string | null;
  next_step_at: number | null;
  notes: string | null;
  description_snapshot: string | null;
  extraction_state: ExtractionState;
  field_confidence: Record<string, number>;
  last_status_change_at: number;
  followed_up_at: number | null;
  deleted_at: number | null;
  created_at: number;
  updated_at: number;
}

export function toJobJson(job: Job): JobJson {
  return {
    id: job.id,
    url: job.url ?? null,
    url_normalized: job.urlNormalized ?? null,
    company: job.company,
    role: job.role,
    location: job.location ?? null,
    work_mode: job.workMode ?? null,
    employment_type: job.employmentType ?? null,
    salary_text: job.salaryText ?? null,
    status: job.status,
    applied_at: job.appliedAt,
    source: job.source,
    job_site: job.jobSite ?? null,
    next_step_text: job.nextStepText ?? null,
    next_step_at: job.nextStepAt ?? null,
    notes: job.notes ?? null,
    description_snapshot: job.descriptionSnapshot ?? null,
    extraction_state: job.extractionState,
    field_confidence: job.fieldConfidence,
    last_status_change_at: job.lastStatusChangeAt,
    followed_up_at: job.followedUpAt ?? null,
    deleted_at: job.deletedAt ?? null,
    created_at: job.createdAt,
    updated_at: job.updatedAt,
  };
}
