import type { JobStatus } from "@/lib/jobs/types";

export const STATUS_LABELS: Record<JobStatus, string> = {
  saved: "Saved",
  applied: "Applied",
  interview: "Interview",
  offered: "Offered",
  rejected: "Rejected",
  no_response: "No response",
};

/** Statuses a user can move a job between from the table/dialog. "saved" is an internal, unsurfaced status. */
export const ASSIGNABLE_STATUSES: JobStatus[] = ["applied", "interview", "offered", "rejected", "no_response"];
