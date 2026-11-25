"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import type { JobJson } from "@/lib/jobs/serialize";
import { JOB_STATUSES, type JobStatus } from "@/lib/jobs/types";
import { STATUS_LABELS } from "../lib/status";
import Dialog from "./Dialog";

export interface JobFormValues {
  company: string;
  role: string;
  status: JobStatus;
  applied_at: string;
  job_site: string;
  next_step_text: string;
  /** "" when unset, else "YYYY-MM-DD". */
  next_step_at: string;
  url: string;
  notes: string;
}

function toFormValues(job?: JobJson | null): JobFormValues {
  return {
    company: job?.company ?? "",
    role: job?.role ?? "",
    status: job?.status ?? "applied",
    applied_at: job?.applied_at ?? new Date().toISOString().slice(0, 10),
    job_site: job?.job_site ?? "",
    next_step_text: job?.next_step_text ?? "",
    next_step_at: job?.next_step_at ? new Date(job.next_step_at).toISOString().slice(0, 10) : "",
    url: job?.url ?? "",
    notes: job?.notes ?? "",
  };
}

/**
 * Add/edit dialog. Pass a `key` at the call site (e.g. job?.id ?? "add") so React remounts
 * this component — and re-initializes its form state — when switching which job is being edited.
 */
export default function JobDialog({
  open,
  mode,
  job,
  isSaving,
  onClose,
  onSave,
  onDelete,
}: {
  open: boolean;
  mode: "add" | "edit";
  job?: JobJson | null;
  isSaving: boolean;
  onClose: () => void;
  onSave: (values: JobFormValues) => Promise<void> | void;
  onDelete?: () => void;
}) {
  const [values, setValues] = useState<JobFormValues>(() => toFormValues(job));
  const [error, setError] = useState<string | null>(null);
  const titleId = "job-dialog-title";

  const update = <K extends keyof JobFormValues>(key: K, value: JobFormValues[K]) =>
    setValues((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!values.company.trim() || !values.role.trim()) {
      setError("Company and role are required");
      return;
    }
    setError(null);
    await onSave(values);
  };

  return (
    <Dialog open={open} onClose={onClose} titleId={titleId}>
      <form onSubmit={handleSubmit}>
        <h2 id={titleId} className="mb-5 text-lg font-semibold">
          {mode === "add" ? "Add job" : "Edit job"}
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="jt-label">Company</span>
            <input
              className="jt-input"
              value={values.company}
              onChange={(e) => update("company", e.target.value)}
              required
              autoFocus
            />
          </label>

          <label className="block">
            <span className="jt-label">Role</span>
            <input
              className="jt-input"
              value={values.role}
              onChange={(e) => update("role", e.target.value)}
              required
            />
          </label>

          <label className="block">
            <span className="jt-label">Status</span>
            <select
              className="jt-select"
              value={values.status}
              onChange={(e) => update("status", e.target.value as JobStatus)}
            >
              {JOB_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="jt-label">Applied on</span>
            <input
              type="date"
              className="jt-input"
              value={values.applied_at}
              onChange={(e) => update("applied_at", e.target.value)}
            />
          </label>

          <label className="block">
            <span className="jt-label">Source</span>
            <input
              className="jt-input"
              placeholder="e.g. LinkedIn, Indeed, Company site"
              value={values.job_site}
              onChange={(e) => update("job_site", e.target.value)}
            />
          </label>

          <label className="block">
            <span className="jt-label">Job link</span>
            <input
              type="url"
              className="jt-input"
              placeholder="https://..."
              value={values.url}
              onChange={(e) => update("url", e.target.value)}
            />
          </label>

          <div className="block sm:col-span-2">
            <span className="jt-label">Next step</span>
            <div className="flex gap-2">
              <input
                className="jt-input flex-1"
                placeholder="e.g. Reply to recruiter"
                value={values.next_step_text}
                onChange={(e) => update("next_step_text", e.target.value)}
                aria-label="Next step"
              />
              <input
                type="date"
                className="jt-input w-40"
                value={values.next_step_at}
                onChange={(e) => update("next_step_at", e.target.value)}
                aria-label="Next step date"
              />
            </div>
          </div>

          <label className="block sm:col-span-2">
            <span className="jt-label">Notes</span>
            <textarea
              className="jt-textarea"
              rows={3}
              value={values.notes}
              onChange={(e) => update("notes", e.target.value)}
            />
          </label>
        </div>

        {error && <p className="mt-3 text-sm text-red-400">{error}</p>}

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-app-line pt-4">
          {mode === "edit" && onDelete ? (
            <button type="button" className="jt-button-danger cursor-pointer" onClick={onDelete} disabled={isSaving}>
              <Trash2 size={14} />
              Delete job
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button type="button" className="jt-button-ghost cursor-pointer" onClick={onClose} disabled={isSaving}>
              Cancel
            </button>
            <button type="submit" className="jt-button-primary cursor-pointer" disabled={isSaving}>
              {mode === "add" ? "Add job" : "Save changes"}
            </button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}
