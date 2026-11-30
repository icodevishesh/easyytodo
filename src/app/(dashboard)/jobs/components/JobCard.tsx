import { ExternalLink, Loader2, Pencil, Trash2 } from "lucide-react";
import type { JobJson } from "@/lib/jobs/serialize";
import { formatIsoDate, needsFollowUp } from "../lib/format";
import { ConfidenceFlag, useFailedExtractionFix, type JobRowActions } from "./JobRow";
import StatusMenu from "./StatusMenu";

export default function JobCard({
  job,
  onEdit,
  onDelete,
  onStatusChange,
  onSendFollowUp,
  onFixExtraction,
}: { job: JobJson } & JobRowActions) {
  const pending = job.extraction_state === "pending";
  const failed = job.extraction_state === "failed" && !job.company;
  const flagged = needsFollowUp(job);
  const companyLowConfidence = (job.field_confidence.company ?? 1) < 0.6;
  const roleLowConfidence = (job.field_confidence.role ?? 1) < 0.6;
  const fix = useFailedExtractionFix(job, onFixExtraction);

  return (
    <div className="jt-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {pending ? (
            <div className="space-y-2">
              <div className="h-4 w-32 animate-pulse rounded bg-app-soft" aria-hidden />
              <div className="flex items-center gap-2 text-zinc-500">
                <Loader2 size={14} className="animate-spin" aria-hidden />
                <span className="text-xs">Reading job details...</span>
              </div>
            </div>
          ) : failed ? (
            <div className="space-y-2">
              <p className="text-xs text-amber-400">Couldn&apos;t read this page. Add the company and role.</p>
              <input
                className="jt-input min-h-9 py-1.5 text-sm"
                placeholder="Company"
                value={fix.company}
                onChange={(e) => fix.setCompany(e.target.value)}
                onBlur={fix.trySave}
                onKeyDown={fix.onKeyDown}
                aria-label="Company"
              />
              <input
                className="jt-input min-h-9 py-1.5 text-sm"
                placeholder="Role"
                value={fix.role}
                onChange={(e) => fix.setRole(e.target.value)}
                onBlur={fix.trySave}
                onKeyDown={fix.onKeyDown}
                aria-label="Role"
              />
            </div>
          ) : (
            <>
              <p className="truncate font-semibold">
                {job.company}
                {companyLowConfidence && (
                  <span className="ml-1.5 inline-block align-middle">
                    <ConfidenceFlag />
                  </span>
                )}
              </p>
              <p className="truncate text-sm text-zinc-400">
                {job.role}
                {roleLowConfidence && (
                  <span className="ml-1.5 inline-block align-middle">
                    <ConfidenceFlag />
                  </span>
                )}
              </p>
            </>
          )}
        </div>
        <StatusMenu status={job.status} onChange={(next) => onStatusChange(job, next)} />
      </div>

      <div className="mt-3 flex items-center justify-between text-xs text-zinc-500">
        <span>Applied {formatIsoDate(job.applied_at)}</span>
        {job.job_site && <span>{job.job_site}</span>}
      </div>

      {job.url && (
        <div className="mt-2">
          <a
            href={job.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm text-app-accent hover:underline"
            aria-label={`Open ${job.company ?? "job"} posting in a new tab`}
          >
            <ExternalLink size={14} />
            <span>Open posting</span>
          </a>
        </div>
      )}

      {(flagged || job.next_step_text) && (
        <div className="mt-2">
          {flagged ? (
            <button
              type="button"
              className="cursor-pointer text-sm font-medium text-app-accent hover:underline"
              onClick={() => onSendFollowUp(job)}
            >
              Send follow-up
            </button>
          ) : (
            <p className="text-sm text-zinc-300">{job.next_step_text}</p>
          )}
        </div>
      )}

      <div className="mt-3 flex gap-2 border-t border-app-line/60 pt-3">
        <button type="button" className="jt-button-secondary flex-1 cursor-pointer" onClick={() => onEdit(job)}>
          <Pencil size={14} />
          Edit
        </button>
        <button type="button" className="jt-button-danger flex-1 cursor-pointer" onClick={() => onDelete(job)}>
          <Trash2 size={14} />
          Delete
        </button>
      </div>
    </div>
  );
}
