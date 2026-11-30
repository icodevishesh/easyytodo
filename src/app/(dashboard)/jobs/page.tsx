"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Briefcase, Users } from "lucide-react";
import toast from "react-hot-toast";
import { roboto } from "../fonts";
import RecruiterView from "@/app/(dashboard)/recruiters/components/RecruiterView";
import type { JobJson } from "@/lib/jobs/serialize";
import type { JobCounts, JobStatus, JobStatusFilter, Stats } from "@/lib/jobs/types";
import * as api from "./lib/api-client";
import { ApiClientError } from "./lib/api-client";
import { formatIsoDate, needsFollowUp } from "./lib/format";
import AddJobBar from "./components/AddJobBar";
import KpiCards from "./components/KpiCards";
import FollowUpBanner from "./components/FollowUpBanner";
import JobsToolbar from "./components/JobsToolbar";
import JobsTable from "./components/JobsTable";
import JobCard from "./components/JobCard";
import JobDialog, { type JobFormValues } from "./components/JobDialog";
import ConfirmDeleteDialog from "./components/ConfirmDeleteDialog";
import EmptyState from "./components/EmptyState";
import Skeleton from "./components/Skeleton";

const EXTRACTION_POLL_INTERVAL_MS = 2000;
const EXTRACTION_POLL_TIMEOUT_MS = 30000;

type DialogState = { mode: "add" | "edit"; job: JobJson | null } | null;

function errorMessage(e: unknown): string {
  if (e instanceof ApiClientError) return e.message;
  if (e instanceof Error) return e.message;
  return "Something went wrong";
}

function highlightRow(jobId: string) {
  // Both the desktop <tr> and the mobile card carry this attribute; whichever one CSS
  // currently shows (table vs. card list) is the one we scroll to.
  const elements = document.querySelectorAll<HTMLElement>(`[data-job-row="${jobId}"]`);
  let scrolled = false;
  elements.forEach((el) => {
    if (!scrolled && el.offsetParent !== null) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      scrolled = true;
    }
    el.classList.add("ring-2", "ring-app-accent");
    setTimeout(() => el.classList.remove("ring-2", "ring-app-accent"), 2000);
  });
}

function patchToPayload(values: JobFormValues) {
  return {
    company: values.company.trim(),
    role: values.role.trim(),
    status: values.status,
    applied_at: values.applied_at,
    job_site: values.job_site.trim() || null,
    next_step_text: values.next_step_text.trim() || null,
    next_step_at: values.next_step_at ? new Date(values.next_step_at).getTime() : null,
    url: values.url.trim() || null,
    notes: values.notes.trim() || null,
  };
}

function JobsPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentTab = searchParams.get("tab") ?? "applications";
  const status = (searchParams.get("status") as JobStatusFilter | null) ?? "all";
  const q = searchParams.get("q") ?? "";

  const [jobs, setJobs] = useState<JobJson[]>([]);
  const [counts, setCounts] = useState<JobCounts | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);

  const [dialog, setDialog] = useState<DialogState>(null);
  const [deleteTarget, setDeleteTarget] = useState<JobJson | null>(null);
  const [isAddingLink, setIsAddingLink] = useState(false);
  const [isSavingDialog, setIsSavingDialog] = useState(false);
  const [followupsOnly, setFollowupsOnly] = useState(false);

  const pollTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const loadJobs = useCallback(async () => {
    try {
      const result = await api.listJobs({ status, q: q || undefined, limit: 100 });
      setJobs(result.jobs);
      setCounts(result.counts);
      setLoadError(null);
      setOffline(false);
    } catch (e) {
      if (e instanceof ApiClientError && e.status === 0) {
        setOffline(true);
      } else {
        setLoadError(errorMessage(e));
      }
    } finally {
      setLoading(false);
    }
  }, [status, q]);

  const loadStats = useCallback(async () => {
    try {
      setStats(await api.getStats());
    } catch {
      // The table's own error/offline state already surfaces the problem; KPIs just stay stale.
    }
  }, []);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    const timers = pollTimers.current;
    return () => {
      for (const timer of timers.values()) clearTimeout(timer);
    };
  }, []);

  const setStatusFilter = useCallback(
    (next: JobStatusFilter) => {
      setFollowupsOnly(false);
      const params = new URLSearchParams(searchParams.toString());
      if (next === "all") params.delete("status");
      else params.set("status", next);
      router.replace(`?${params.toString()}`, { scroll: false });
    },
    [router, searchParams]
  );

  const setSearch = useCallback(
    (next: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (next) params.set("q", next);
      else params.delete("q");
      router.replace(`?${params.toString()}`, { scroll: false });
    },
    [router, searchParams]
  );

  const pollExtraction = useCallback((jobId: string) => {
    const startedAt = Date.now();
    const tick = async () => {
      try {
        const updated = await api.getJob(jobId);
        setJobs((prev) => prev.map((j) => (j.id === jobId ? updated : j)));
        if (updated.extraction_state === "pending" && Date.now() - startedAt < EXTRACTION_POLL_TIMEOUT_MS) {
          pollTimers.current.set(jobId, setTimeout(tick, EXTRACTION_POLL_INTERVAL_MS));
        } else {
          pollTimers.current.delete(jobId);
        }
      } catch {
        pollTimers.current.delete(jobId);
      }
    };
    tick();
  }, []);

  // ── Add from link ────────────────────────────────────────────

  const handleAddLink = useCallback(
    async (url: string) => {
      setIsAddingLink(true);
      const tempId = `temp-${crypto.randomUUID()}`;
      const placeholder: JobJson = {
        id: tempId,
        url,
        url_normalized: null,
        company: null,
        role: null,
        location: null,
        work_mode: null,
        employment_type: null,
        salary_text: null,
        status: "applied",
        applied_at: new Date().toISOString().slice(0, 10),
        source: "link",
        job_site: null,
        next_step_text: null,
        next_step_at: null,
        notes: null,
        description_snapshot: null,
        extraction_state: "pending",
        field_confidence: {},
        last_status_change_at: Date.now(),
        followed_up_at: null,
        deleted_at: null,
        created_at: Date.now(),
        updated_at: Date.now(),
      };
      setJobs((prev) => [placeholder, ...prev]);

      try {
        const { job, duplicate } = await api.createJobFromLink({ url, source: "link" });
        if (duplicate) {
          setJobs((prev) => prev.filter((j) => j.id !== tempId));
          toast.custom((t) => (
            <div
              className={`jt-card flex items-center gap-3 px-4 py-3 shadow-lg transition-opacity ${t.visible ? "opacity-100" : "opacity-0"}`}
            >
              <span className="text-sm">You already added this on {formatIsoDate(job.applied_at)}</span>
              <button
                type="button"
                className="jt-button-ghost cursor-pointer px-3 py-1 text-xs"
                onClick={() => {
                  toast.dismiss(t.id);
                  setFollowupsOnly(false);
                  if (status !== "all") setStatusFilter("all");
                  setTimeout(() => highlightRow(job.id), 300);
                }}
              >
                View
              </button>
            </div>
          ));
        } else {
          setJobs((prev) => prev.map((j) => (j.id === tempId ? job : j)));
          loadStats();
          pollExtraction(job.id);
        }
      } catch (e) {
        setJobs((prev) => prev.filter((j) => j.id !== tempId));
        toast.error(errorMessage(e));
        throw e;
      } finally {
        setIsAddingLink(false);
      }
    },
    [status, loadStats, pollExtraction, setStatusFilter]
  );

  // ── Add / edit via dialog ─────────────────────────────────────

  const handleSaveDialog = useCallback(
    async (values: JobFormValues) => {
      if (!dialog) return;
      setIsSavingDialog(true);
      const payload = patchToPayload(values);

      if (dialog.mode === "add") {
        const tempId = `temp-${crypto.randomUUID()}`;
        const now = Date.now();
        const placeholder: JobJson = {
          id: tempId,
          url: payload.url,
          url_normalized: null,
          company: payload.company,
          role: payload.role,
          location: null,
          work_mode: null,
          employment_type: null,
          salary_text: null,
          status: payload.status,
          applied_at: payload.applied_at,
          source: "manual",
          job_site: payload.job_site,
          next_step_text: payload.next_step_text,
          next_step_at: payload.next_step_at,
          notes: payload.notes,
          description_snapshot: null,
          extraction_state: "done",
          field_confidence: { company: 1, role: 1 },
          last_status_change_at: now,
          followed_up_at: null,
          deleted_at: null,
          created_at: now,
          updated_at: now,
        };
        setJobs((prev) => [placeholder, ...prev]);
        setDialog(null);

        try {
          const job = await api.createJobManual({
            company: payload.company,
            role: payload.role,
            status: payload.status,
            applied_at: payload.applied_at,
            url: payload.url ?? undefined,
            job_site: payload.job_site ?? undefined,
            next_step_text: payload.next_step_text ?? undefined,
            notes: payload.notes ?? undefined,
          });
          setJobs((prev) => prev.map((j) => (j.id === tempId ? job : j)));
          loadStats();
          showUndoableToast("Job added", async () => {
            await api.deleteJob(job.id);
            setJobs((prev) => prev.filter((j) => j.id !== job.id));
            loadStats();
          });
        } catch (e) {
          setJobs((prev) => prev.filter((j) => j.id !== tempId));
          toast.error(errorMessage(e));
        } finally {
          setIsSavingDialog(false);
        }
        return;
      }

      // Edit mode
      const original = dialog.job;
      if (!original) return;
      setJobs((prev) =>
        prev.map((j) =>
          j.id === original.id
            ? {
                ...j,
                company: payload.company,
                role: payload.role,
                status: payload.status,
                applied_at: payload.applied_at,
                job_site: payload.job_site,
                next_step_text: payload.next_step_text,
                next_step_at: payload.next_step_at,
                url: payload.url,
                notes: payload.notes,
              }
            : j
        )
      );
      setDialog(null);

      try {
        const updated = await api.patchJob(original.id, payload);
        setJobs((prev) => prev.map((j) => (j.id === original.id ? updated : j)));
        loadStats();
        toast.success("Job updated");
      } catch (e) {
        setJobs((prev) => prev.map((j) => (j.id === original.id ? original : j)));
        toast.error(errorMessage(e));
      } finally {
        setIsSavingDialog(false);
      }
    },
    [dialog, loadStats]
  );

  function showUndoableToast(message: string, onUndo: () => Promise<void>) {
    toast.custom(
      (t) => (
        <div
          className={`jt-card flex items-center gap-3 px-4 py-3 shadow-lg transition-opacity ${t.visible ? "opacity-100" : "opacity-0"}`}
        >
          <span className="text-sm">{message}</span>
          <button
            type="button"
            className="jt-button-ghost cursor-pointer px-3 py-1 text-xs"
            onClick={async () => {
              toast.dismiss(t.id);
              try {
                await onUndo();
              } catch (e) {
                toast.error(errorMessage(e));
              }
            }}
          >
            Undo
          </button>
        </div>
      ),
      { duration: 10000 }
    );
  }

  // ── Status change ─────────────────────────────────────────────

  const handleStatusChange = useCallback(
    async (job: JobJson, next: JobStatus) => {
      const original = job;
      setJobs((prev) =>
        prev.map((j) => (j.id === job.id ? { ...j, status: next, last_status_change_at: Date.now() } : j))
      );
      try {
        const updated = await api.patchJob(job.id, { status: next });
        setJobs((prev) => prev.map((j) => (j.id === job.id ? updated : j)));
        loadStats();
      } catch (e) {
        setJobs((prev) => prev.map((j) => (j.id === job.id ? original : j)));
        toast.error(errorMessage(e));
      }
    },
    [loadStats]
  );

  // ── Fix a failed extraction ────────────────────────────────────

  const handleFixExtraction = useCallback(async (job: JobJson, company: string, role: string) => {
    const original = job;
    setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, company, role } : j)));
    try {
      const updated = await api.patchJob(job.id, { company, role });
      setJobs((prev) => prev.map((j) => (j.id === job.id ? updated : j)));
    } catch (e) {
      setJobs((prev) => prev.map((j) => (j.id === job.id ? original : j)));
      toast.error(errorMessage(e));
    }
  }, []);

  // ── Send follow-up ──────────────────────────────────────────────

  const handleSendFollowUp = useCallback(
    async (job: JobJson) => {
      const original = job;
      setJobs((prev) => prev.map((j) => (j.id === job.id ? { ...j, followed_up_at: Date.now() } : j)));
      try {
        const updated = await api.markFollowedUp(job.id);
        setJobs((prev) => prev.map((j) => (j.id === job.id ? updated : j)));
        toast.success("Marked as followed up");
        loadStats();
      } catch (e) {
        setJobs((prev) => prev.map((j) => (j.id === job.id ? original : j)));
        toast.error(errorMessage(e));
      }
    },
    [loadStats]
  );

  // ── Delete / undo ───────────────────────────────────────────────

  const confirmDelete = useCallback(async () => {
    const job = deleteTarget;
    if (!job) return;
    setDeleteTarget(null);
    setJobs((prev) => prev.filter((j) => j.id !== job.id));

    try {
      await api.deleteJob(job.id);
      loadStats();
      showUndoableToast("Job deleted", async () => {
        const restored = await api.restoreJob(job.id);
        setJobs((prev) => [restored, ...prev]);
        loadStats();
      });
    } catch (e) {
      setJobs((prev) => [job, ...prev]);
      toast.error(errorMessage(e));
    }
  }, [deleteTarget, loadStats]);

  // ── Derived view ─────────────────────────────────────────────────

  const visibleJobs = followupsOnly ? jobs.filter((j) => needsFollowUp(j)) : jobs;
  const showEmptyState = !loading && !loadError && !offline && jobs.length === 0;

  return (
    <div className={`${roboto.className} flex flex-1 flex-col gap-5 py-6`}>
      {/* Top Tab Switcher: Applications | Recruiters */}
      <div className="flex gap-2 border-b border-app-line pb-3">
        <button
          type="button"
          onClick={() => {
            const next = new URLSearchParams(searchParams.toString());
            next.delete("tab");
            router.replace(`/jobs${next.toString() ? `?${next.toString()}` : ""}`);
          }}
          className={`tab flex items-center gap-2 cursor-pointer ${currentTab !== "recruiters" ? "tab-active" : ""}`}
        >
          <Briefcase size={16} />
          <span>Applications</span>
        </button>
        <button
          type="button"
          onClick={() => {
            const next = new URLSearchParams(searchParams.toString());
            next.set("tab", "recruiters");
            router.replace(`/jobs?${next.toString()}`);
          }}
          className={`tab flex items-center gap-2 cursor-pointer ${currentTab === "recruiters" ? "tab-active" : ""}`}
        >
          <Users size={16} />
          <span>Recruiters</span>
        </button>
      </div>

      {currentTab === "recruiters" ? (
        <RecruiterView />
      ) : (
        <>
          <div>
            <p className="text-sm text-zinc-500">Paste a link after you apply. Everything else is filled in for you.</p>
          </div>

          <AddJobBar onAddLink={handleAddLink} onAddManual={() => setDialog({ mode: "add", job: null })} isSubmitting={isAddingLink} />

          <KpiCards stats={stats} loading={loading && !stats} />

          {stats && <FollowUpBanner count={stats.followups_due} onReview={() => { setFollowupsOnly(true); if (status !== "all") setStatusFilter("all"); }} />}

          <JobsToolbar status={status} onStatusChange={setStatusFilter} q={q} onSearchChange={setSearch} counts={counts} />

          {offline && (
            <div className="jt-card border-amber-400/40 bg-amber-500/10 p-4 text-sm text-amber-200">
              You&apos;re offline. Showing the last loaded applications.
            </div>
          )}

          {loadError && (
            <div className="jt-card flex items-center justify-between gap-3 border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">
              <span>{loadError}</span>
              <button type="button" className="jt-button-secondary cursor-pointer" onClick={loadJobs}>
                Retry
              </button>
            </div>
          )}

          {loading && jobs.length === 0 ? (
            <Skeleton />
          ) : showEmptyState ? (
            <EmptyState />
          ) : (
            <>
              <JobsTable
                jobs={visibleJobs}
                onEdit={(job) => setDialog({ mode: "edit", job })}
                onDelete={setDeleteTarget}
                onStatusChange={handleStatusChange}
                onSendFollowUp={handleSendFollowUp}
                onFixExtraction={handleFixExtraction}
              />
              <div className="flex flex-col gap-3 md:hidden">
                {visibleJobs.map((job) => (
                  <div key={job.id} data-job-row={job.id}>
                    <JobCard
                      job={job}
                      onEdit={(j) => setDialog({ mode: "edit", job: j })}
                      onDelete={setDeleteTarget}
                      onStatusChange={handleStatusChange}
                      onSendFollowUp={handleSendFollowUp}
                      onFixExtraction={handleFixExtraction}
                    />
                  </div>
                ))}
              </div>
            </>
          )}

          {dialog && (
            <JobDialog
              key={dialog.job?.id ?? "add"}
              open
              mode={dialog.mode}
              job={dialog.job}
              isSaving={isSavingDialog}
              onClose={() => setDialog(null)}
              onSave={handleSaveDialog}
              onDelete={dialog.mode === "edit" && dialog.job ? () => { setDeleteTarget(dialog.job); setDialog(null); } : undefined}
            />
          )}

          <ConfirmDeleteDialog job={deleteTarget} onCancel={() => setDeleteTarget(null)} onConfirm={confirmDelete} />
        </>
      )}
    </div>
  );
}

export default function JobsPage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <JobsPageInner />
    </Suspense>
  );
}
