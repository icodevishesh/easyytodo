import type { JobJson } from "@/lib/jobs/serialize";
import type { JobStatus } from "@/lib/jobs/types";
import { lastNDayStarts, startOfLocalDay, type DayPoint } from "./compute";

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;

/** Parse an ISO "YYYY-MM-DD" applied_at into a local timestamp. */
function isoToTs(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return Date.now();
  return new Date(y, m - 1, d).getTime();
}

export interface WeekPoint {
  ts: number;
  label: string;
  value: number;
}

export interface SourceStat {
  site: string;
  total: number;
  interviews: number; // interview + offered
  offers: number;
}

export interface JobsAnalytics {
  total: number;
  byStatus: Record<JobStatus, number>;
  active: number;
  responded: number;
  responseRate: number; // %
  interviewRate: number; // % reaching interview or beyond
  offerRate: number; // %
  funnel: { label: string; value: number; pctOfTotal: number }[];
  byWeek: WeekPoint[];
  bySource: SourceStat[];
  appliedByDay: DayPoint[]; // last 30 days — application consistency
  activeDays30: number; // days in the last 30 with ≥1 application
}

const STATUS_ORDER: JobStatus[] = ["saved", "applied", "interview", "offered", "rejected", "no_response"];

export function buildJobsAnalytics(jobs: JobJson[], now: number): JobsAnalytics {
  const byStatus = Object.fromEntries(STATUS_ORDER.map(s => [s, 0])) as Record<JobStatus, number>;
  for (const j of jobs) byStatus[j.status] = (byStatus[j.status] ?? 0) + 1;

  const total = jobs.length;
  const interviewPlus = byStatus.interview + byStatus.offered;
  // A rejection is still a response; "applied" with no movement and "no_response" are the non-responses.
  const responded = byStatus.interview + byStatus.offered + byStatus.rejected;
  const active = byStatus.applied + byStatus.interview;

  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);

  const funnel = [
    { label: "Applied", value: total, pctOfTotal: 100 },
    { label: "Interview+", value: interviewPlus, pctOfTotal: pct(interviewPlus) },
    { label: "Offer", value: byStatus.offered, pctOfTotal: pct(byStatus.offered) },
  ];

  // Applications per week — last 10 weeks, oldest → newest.
  const WEEKS = 10;
  const todayStart = (() => {
    const d = new Date(now);
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  })();
  const windowStart = todayStart - (WEEKS - 1) * WEEK_MS;
  const buckets = new Array(WEEKS).fill(0);
  for (const j of jobs) {
    const ts = isoToTs(j.applied_at);
    if (ts < windowStart) continue;
    const idx = Math.min(WEEKS - 1, Math.floor((ts - windowStart) / WEEK_MS));
    if (idx >= 0) buckets[idx] += 1;
  }
  const byWeek: WeekPoint[] = buckets.map((value, i) => {
    const ts = windowStart + i * WEEK_MS;
    const d = new Date(ts);
    return {
      ts,
      label: new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(d),
      value,
    };
  });

  // By source (job site).
  const sourceMap = new Map<string, SourceStat>();
  for (const j of jobs) {
    const site = (j.job_site ?? "").trim() || "Unknown";
    const entry = sourceMap.get(site) ?? { site, total: 0, interviews: 0, offers: 0 };
    entry.total += 1;
    if (j.status === "interview" || j.status === "offered") entry.interviews += 1;
    if (j.status === "offered") entry.offers += 1;
    sourceMap.set(site, entry);
  }
  const bySource = [...sourceMap.values()].sort((a, b) => b.total - a.total);

  // Application consistency — applications bucketed into the last 30 local days.
  const dayStarts = lastNDayStarts(30, now);
  const dayIndex = new Map<number, number>();
  dayStarts.forEach((ts, i) => dayIndex.set(ts, i));
  const dayValues = new Array(dayStarts.length).fill(0);
  for (const j of jobs) {
    const i = dayIndex.get(startOfLocalDay(isoToTs(j.applied_at)));
    if (i !== undefined) dayValues[i] += 1;
  }
  const appliedByDay: DayPoint[] = dayStarts.map((ts, i) => ({ ts, value: dayValues[i] }));
  const activeDays30 = appliedByDay.filter(d => d.value > 0).length;

  return {
    total,
    byStatus,
    active,
    responded,
    responseRate: pct(responded),
    interviewRate: pct(interviewPlus),
    offerRate: pct(byStatus.offered),
    funnel,
    byWeek,
    bySource,
    appliedByDay,
    activeDays30,
  };
}
