"use client";

import { useState } from "react";
import { ExternalLink, Check, Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ScrapedJob } from "@/lib/jobs/search-types";

const PAGE_SIZE = 5;

export interface ResultsTableProps {
  jobs: ScrapedJob[];
  /** Ids of jobs already added to the tracker this session. */
  addedIds: Set<string>;
  /** Id currently being added (shows a spinner), or null. */
  applyingId: string | null;
  onApply: (job: ScrapedJob) => void;
}

function Cell({ value }: { value: string | null }) {
  return <span className={value ? "" : "text-zinc-500"}>{value ?? "—"}</span>;
}

export default function ResultsTable({ jobs, addedIds, applyingId, onApply }: ResultsTableProps) {
  const [page, setPage] = useState(0);

  // Reset to the first page whenever a new result set comes in (adjust during render to
  // avoid a cascading effect-driven re-render).
  const [prevJobs, setPrevJobs] = useState(jobs);
  if (jobs !== prevJobs) {
    setPrevJobs(jobs);
    setPage(0);
  }

  const pageCount = Math.max(1, Math.ceil(jobs.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const start = safePage * PAGE_SIZE;
  const visible = jobs.slice(start, start + PAGE_SIZE);

  return (
    <div className="flex flex-col gap-3">
      <div className="jt-card overflow-x-auto">
        <table className="w-full min-w-[840px] text-left text-sm">
          <thead>
            <tr className="border-b border-app-line text-xs uppercase tracking-wide text-zinc-500">
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Company</th>
              <th className="px-4 py-3 font-medium">Location</th>
              <th className="px-4 py-3 font-medium">Posted</th>
              <th className="px-4 py-3 font-medium">Salary</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Source</th>
              <th className="px-4 py-3 text-right font-medium">Apply</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((job) => {
              const added = addedIds.has(job.id);
              const applying = applyingId === job.id;
              return (
                <tr key={job.id} className="border-b border-app-line/60 last:border-0 align-top">
                  <td className="px-4 py-3 font-medium text-[var(--app-text)]">
                    <Cell value={job.title} />
                  </td>
                  <td className="px-4 py-3">
                    <Cell value={job.company} />
                  </td>
                  <td className="px-4 py-3 text-zinc-400">
                    <Cell value={job.location} />
                  </td>
                  <td className="px-4 py-3 text-zinc-400 whitespace-nowrap">
                    <Cell value={job.postedAt} />
                  </td>
                  <td className="px-4 py-3 text-zinc-400">
                    <Cell value={job.salary} />
                  </td>
                  <td className="px-4 py-3 text-zinc-400 whitespace-nowrap">
                    <Cell value={job.scheduleType} />
                  </td>
                  <td className="px-4 py-3 text-zinc-400 whitespace-nowrap">
                    <Cell value={job.via} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      {added ? (
                        <>
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-app-accent">
                            <Check size={14} /> Tracked
                          </span>
                          <Link href="/jobs" className="jt-button-ghost px-3 py-1 text-xs">
                            View
                          </Link>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={applying || !job.title}
                          onClick={() => onApply(job)}
                          className="jt-button-primary cursor-pointer px-3 py-1.5 text-xs whitespace-nowrap"
                          title={job.applyLink ? "Open the listing and add it to your tracker" : "Add to your tracker"}
                        >
                          {applying ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : job.applyLink ? (
                            <ExternalLink size={14} />
                          ) : null}
                          Apply
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination — 5 at a time */}
      <div className="flex items-center justify-between gap-3 text-sm text-zinc-400">
        <span>
          Showing {jobs.length === 0 ? 0 : start + 1}–{Math.min(start + PAGE_SIZE, jobs.length)} of {jobs.length}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="jt-button-ghost cursor-pointer px-3 py-1.5 text-xs disabled:cursor-not-allowed"
            disabled={safePage === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
          >
            <ChevronLeft size={14} /> Prev
          </button>
          <span className="tabular-nums">
            {safePage + 1} / {pageCount}
          </span>
          <button
            type="button"
            className="jt-button-ghost cursor-pointer px-3 py-1.5 text-xs disabled:cursor-not-allowed"
            disabled={safePage >= pageCount - 1}
            onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
          >
            Next <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
