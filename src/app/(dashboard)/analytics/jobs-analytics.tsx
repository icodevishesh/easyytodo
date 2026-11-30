"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Briefcase, MessageSquare, CalendarClock, Trophy } from "lucide-react";
import * as api from "../jobs/lib/api-client";
import type { JobJson } from "@/lib/jobs/serialize";
import type { JobStatus, Stats } from "@/lib/jobs/types";
import { buildJobsAnalytics } from "./lib/jobs-compute";
import { SectionCard, StatTile, BarsOverTime, HBars, Funnel, Donut, Heatmap } from "./components/charts";

const STATUS_LABEL: Record<JobStatus, string> = {
  saved: "Saved",
  applied: "Applied",
  interview: "Interview",
  offered: "Offered",
  rejected: "Rejected",
  no_response: "No response",
};

// Matches the job status chip colors used elsewhere in the app.
const STATUS_COLOR: Record<JobStatus, string> = {
  saved: "#a1a1aa",
  applied: "#38bdf8",
  interview: "#a78bfa",
  offered: "var(--app-accent)",
  rejected: "#f87171",
  no_response: "#fbbf24",
};

const DONUT_ORDER: JobStatus[] = ["applied", "interview", "offered", "rejected", "no_response"];

export default function JobsAnalytics({ now }: { now: number }) {
  const [jobs, setJobs] = useState<JobJson[] | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([api.listJobs({ status: "all", limit: 100 }), api.getStats()])
      .then(([list, s]) => {
        if (!active) return;
        setJobs(list.jobs);
        setStats(s);
      })
      .catch(e => active && setError(e instanceof Error ? e.message : "Failed to load job data"));
    return () => {
      active = false;
    };
  }, []);

  const a = useMemo(() => (jobs ? buildJobsAnalytics(jobs, now) : null), [jobs, now]);

  if (error) {
    return (
      <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-6 text-sm text-red-300">{error}</div>
    );
  }

  if (!a) {
    return <div className="rounded-xl border border-app-line bg-app-panel p-10 text-center text-sm text-zinc-400">Loading job analytics…</div>;
  }

  if (a.total === 0) {
    return (
      <div className="rounded-xl border border-dashed border-app-line bg-app-panel p-10 text-center text-sm text-zinc-400">
        No applications tracked yet. Add jobs in the Job Tracker and your search analytics will appear here.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* KPI tiles */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Applications"
          value={a.total}
          sublabel={`${a.active} still active`}
          icon={<Briefcase size={18} />}
          tint="text-app-accent"
        />
        <StatTile
          label="Response rate"
          value={`${a.responseRate}%`}
          sublabel={`${a.responded} heard back`}
          icon={<MessageSquare size={18} />}
          tint={a.responseRate >= 30 ? "text-green-400" : a.responseRate >= 15 ? "text-yellow-400" : "text-red-400"}
        />
        <StatTile
          label="Interview rate"
          value={`${a.interviewRate}%`}
          sublabel={`${a.byStatus.interview + a.byStatus.offered} reached interview`}
          icon={<CalendarClock size={18} />}
          tint="text-violet-400"
        />
        <StatTile
          label="Offer rate"
          value={`${a.offerRate}%`}
          sublabel={`${a.byStatus.offered} offer${a.byStatus.offered === 1 ? "" : "s"}`}
          icon={<Trophy size={18} />}
          tint="text-app-accent"
        />
      </div>

      {stats && stats.followups_due > 0 && (
        <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-4 text-sm text-amber-200">
          You have <span className="font-semibold">{stats.followups_due}</span> follow-up
          {stats.followups_due === 1 ? "" : "s"} due. Nudging a recruiter is one of the highest-leverage things you can do.
        </div>
      )}

      {/* Funnel + status donut */}
      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Application funnel" subtitle="Where applications currently stand (% is stage-to-stage conversion)">
          <Funnel stages={a.funnel} />
        </SectionCard>

        <SectionCard title="Status breakdown" subtitle="Current status of every application">
          <Donut
            slices={DONUT_ORDER.map(s => ({
              label: STATUS_LABEL[s],
              value: a.byStatus[s],
              color: STATUS_COLOR[s],
            }))}
            centerValue={a.total}
            centerLabel="total"
          />
        </SectionCard>
      </div>

      {/* Applications over time + by source */}
      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Applications per week" subtitle="Last 10 weeks — are you keeping a steady pace?">
          <BarsOverTime
            bars={a.byWeek.map(w => ({ label: w.label, value: w.value }))}
            barClass="bg-app-accent"
            format={v => `${v} application${v === 1 ? "" : "s"}`}
            tickEvery={2}
            emptyText="No applications in the last 10 weeks."
          />
        </SectionCard>

        <SectionCard title="By source" subtitle="Which job boards actually get you interviews">
          <HBars
            bars={a.bySource.slice(0, 6).map(s => ({
              label: s.site,
              value: s.total,
              barClass: "bg-app-accent",
              note: s.total > 0 ? `${Math.round((s.interviews / s.total) * 100)}% interview` : undefined,
            }))}
            format={v => `${v}`}
          />
        </SectionCard>
      </div>

      {/* Apply consistency heatmap (GitHub-style) */}
      <SectionCard title="Apply consistency" subtitle="Did you apply to jobs each day?">
        <Heatmap days={a.appliedByDay} noun="applied" />
        <p className="mt-3 text-xs text-zinc-500">
          {a.activeDays30} of the last 30 days with at least one application.
        </p>
      </SectionCard>
    </div>
  );
}
