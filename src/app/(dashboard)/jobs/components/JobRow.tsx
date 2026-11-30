"use client";

import { useState } from "react";
import { ExternalLink, Loader2, Pencil, Trash2 } from "lucide-react";
import type { JobJson } from "@/lib/jobs/serialize";
import type { JobStatus } from "@/lib/jobs/types";
import StatusMenu from "./StatusMenu";
import { formatIsoDate, needsFollowUp } from "../lib/format";

export interface JobRowActions {
  onEdit: (job: JobJson) => void;
  onDelete: (job: JobJson) => void;
  onStatusChange: (job: JobJson, status: JobStatus) => void;
  onSendFollowUp: (job: JobJson) => void;
  onFixExtraction: (job: JobJson, company: string, role: string) => void;
}

export function ConfidenceFlag() {
  return (
    <span className="jt-confidence-flag" title="Low confidence — double-check this value">
      Check
    </span>
  );
}

export function useFailedExtractionFix(job: JobJson, onFixExtraction: JobRowActions["onFixExtraction"]) {
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const trySave = () => {
    if (company.trim() && role.trim()) onFixExtraction(job, company.trim(), role.trim());
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") trySave();
  };
  return { company, setCompany, role, setRole, trySave, onKeyDown };
}

export default function JobRow({
  job,
  onEdit,
  onDelete,
  onStatusChange,
  onSendFollowUp,
  onFixExtraction,
}: { job: JobJson } & JobRowActions) {
  const pending = job.extraction_state === "pending";
  // Once the user manually fills in company/role, treat the row as resolved even though
  // extraction_state stays "failed" server-side as a permanent record of the failed attempt.
  const failed = job.extraction_state === "failed" && !job.company;
  const flagged = needsFollowUp(job);
  const companyLowConfidence = (job.field_confidence.company ?? 1) < 0.6;
  const roleLowConfidence = (job.field_confidence.role ?? 1) < 0.6;
  const fix = useFailedExtractionFix(job, onFixExtraction);

  return (
    <tr data-job-row={job.id} className="border-b border-app-line/60 last:border-0">
      <td className="px-4 py-3 align-top">
        {pending ? (
          <div className="h-4 w-28 animate-pulse rounded bg-app-soft" aria-hidden />
        ) : failed ? (
          <div className="space-y-1.5">
            <p className="text-xs text-amber-400">Couldn&apos;t read this page.</p>
            <input
              className="jt-input min-h-9 w-36 py-1.5 text-sm"
              placeholder="Company"
              value={fix.company}
              onChange={(e) => fix.setCompany(e.target.value)}
              onBlur={fix.trySave}
              onKeyDown={fix.onKeyDown}
              aria-label="Company"
            />
          </div>
        ) : (
          <span className="inline-flex items-center gap-1.5">
            {job.company}
            {companyLowConfidence && <ConfidenceFlag />}
          </span>
        )}
      </td>

      <td className="px-4 py-3 align-top">
        {pending ? (
          <div className="flex items-center gap-2 text-zinc-500">
            <Loader2 size={14} className="animate-spin" aria-hidden />
            <span className="text-xs">Reading job details...</span>
          </div>
        ) : failed ? (
          <input
            className="jt-input min-h-9 w-36 py-1.5 text-sm"
            placeholder="Role"
            value={fix.role}
            onChange={(e) => fix.setRole(e.target.value)}
            onBlur={fix.trySave}
            onKeyDown={fix.onKeyDown}
            aria-label="Role"
          />
        ) : (
          <span className="inline-flex items-center gap-1.5">
            {job.role}
            {roleLowConfidence && <ConfidenceFlag />}
          </span>
        )}
      </td>

      <td className="px-4 py-3 align-top">
        <StatusMenu status={job.status} onChange={(next) => onStatusChange(job, next)} />
      </td>

      <td className="whitespace-nowrap px-4 py-3 align-top text-zinc-400">{formatIsoDate(job.applied_at)}</td>

      <td className="px-4 py-3 align-top text-zinc-400">{job.job_site ?? "—"}</td>

      <td className="px-4 py-3 align-top">
        {job.url ? (
          <a
            href={job.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-app-accent hover:underline"
            aria-label={`Open ${job.company ?? "job"} posting in a new tab`}
          >
            <ExternalLink size={14} />
            <span>Open</span>
          </a>
        ) : (
          <span className="text-zinc-500">—</span>
        )}
      </td>

      <td className="px-4 py-3 align-top">
        {flagged ? (
          <button
            type="button"
            className="cursor-pointer text-sm font-medium text-app-accent hover:underline"
            onClick={() => onSendFollowUp(job)}
          >
            Send follow-up
          </button>
        ) : job.next_step_text ? (
          <span className="text-zinc-300">{job.next_step_text}</span>
        ) : (
          <span className="text-zinc-500">—</span>
        )}
      </td>

      <td className="px-4 py-3 align-top text-right">
        <div className="flex justify-end gap-2">
          <button
            type="button"
            className="jt-button-secondary cursor-pointer px-3"
            onClick={() => onEdit(job)}
            aria-label={`Edit ${job.company ?? "job"}`}
          >
            <Pencil size={14} />
          </button>
          <button
            type="button"
            className="jt-button-danger cursor-pointer px-3"
            onClick={() => onDelete(job)}
            aria-label={`Delete ${job.company ?? "job"}`}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </td>
    </tr>
  );
}
