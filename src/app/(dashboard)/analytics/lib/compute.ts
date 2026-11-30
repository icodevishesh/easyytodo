import type { Todo, WeeklyGoal } from "@/lib/db";

const DAY_MS = 24 * 60 * 60 * 1000;

export function startOfLocalDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export interface DayPoint {
  /** start-of-day timestamp (local) */
  ts: number;
  value: number;
}

/** An ascending list of the last `n` local-day start timestamps, ending today. */
export function lastNDayStarts(n: number, now: number): number[] {
  const today = startOfLocalDay(now);
  const out: number[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(today - i * DAY_MS);
  return out;
}

/** Buckets items into the last `n` days by a timestamp accessor (count or summed amount). */
function bucketByDay(
  starts: number[],
  items: { ts: number; amount?: number }[]
): DayPoint[] {
  const index = new Map<number, number>();
  starts.forEach((ts, i) => index.set(ts, i));
  const values = new Array(starts.length).fill(0);
  for (const { ts, amount } of items) {
    const key = startOfLocalDay(ts);
    const i = index.get(key);
    if (i !== undefined) values[i] += amount ?? 1;
  }
  return starts.map((ts, i) => ({ ts, value: values[i] }));
}

/**
 * Current streak = consecutive days (ending today, or yesterday as a grace day so the
 * streak doesn't visually "break" before the day is over) with ≥1 completion.
 * Longest streak scans the full completion-day history.
 */
export function computeStreaks(completedDayStarts: number[], now: number): { current: number; longest: number } {
  const days = new Set(completedDayStarts);
  const today = startOfLocalDay(now);

  let current = 0;
  let cursor = days.has(today) ? today : today - DAY_MS;
  // Only count a "current" streak if the most recent activity is today or yesterday.
  if (days.has(cursor)) {
    while (days.has(cursor)) {
      current++;
      cursor -= DAY_MS;
    }
  }

  const sorted = [...days].sort((a, b) => a - b);
  let longest = 0;
  let run = 0;
  let prev: number | null = null;
  for (const d of sorted) {
    run = prev !== null && d - prev === DAY_MS ? run + 1 : 1;
    if (run > longest) longest = run;
    prev = d;
  }

  return { current, longest };
}

export interface CategorySlice {
  category: Todo["category"];
  completed: number;
  total: number;
}

export interface Productivity {
  completedAllTime: number;
  createdAllTime: number;
  openCount: number;
  onTimeRate: number; // 0-100, among completed tasks that had a due date
  onTimeSample: number; // how many completed tasks had a due date
  focusHours30: number;
  focusSessions30: number;
  activeDays30: number;
  streak: { current: number; longest: number };
  completedByDay: DayPoint[]; // last 30
  createdByDay: DayPoint[]; // last 30
  focusByDay: DayPoint[]; // last 30 (minutes)
  categories: CategorySlice[];
  goals: {
    count: number;
    avgCompletion: number;
    achieved: number;
    plannedHours: number;
    workedHours: number;
  };
}

export function buildProductivity(
  allTodos: Todo[],
  focusSessions: { startedAt: number; durationMinutes: number }[],
  goals: WeeklyGoal[],
  goalWorkedMinutes: Record<string, number>,
  now: number
): Productivity {
  const completed = allTodos.filter(t => t.completed);
  const starts30 = lastNDayStarts(30, now);

  const completedByDay = bucketByDay(
    starts30,
    completed.filter(t => t.completedAt != null).map(t => ({ ts: t.completedAt! }))
  );
  const createdByDay = bucketByDay(starts30, allTodos.map(t => ({ ts: t.createdAt })));
  const focusByDay = bucketByDay(
    starts30,
    focusSessions.map(s => ({ ts: s.startedAt, amount: s.durationMinutes }))
  );

  const focusMinutes30 = focusByDay.reduce((sum, d) => sum + d.value, 0);
  const activeDays30 = completedByDay.filter(d => d.value > 0).length;

  // On-time rate among completed tasks that had a due date.
  const withDue = completed.filter(t => t.completedAt != null && t.dueDate != null);
  const onTimeCount = withDue.filter(t => (t.completedAt ?? 0) <= t.dueDate).length;
  const onTimeRate = withDue.length ? Math.round((onTimeCount / withDue.length) * 100) : 0;

  // Streaks from the full completion history (not just the 30-day window).
  const completedDayStarts = completed
    .filter(t => t.completedAt != null)
    .map(t => startOfLocalDay(t.completedAt!));
  const streak = computeStreaks(completedDayStarts, now);

  // Category breakdown.
  const CATS: Todo["category"][] = ["study", "fitness", "household", "other"];
  const categories: CategorySlice[] = CATS.map(category => ({
    category,
    completed: completed.filter(t => t.category === category).length,
    total: allTodos.filter(t => t.category === category).length,
  })).filter(c => c.total > 0);

  const plannedHours = goals.reduce((sum, g) => sum + (g.totalHours ?? 0), 0);
  const workedHours = Object.values(goalWorkedMinutes).reduce((sum, m) => sum + m, 0) / 60;
  const avgCompletion = goals.length
    ? Math.round(goals.reduce((sum, g) => sum + (g.completionPercentage ?? 0), 0) / goals.length)
    : 0;

  return {
    completedAllTime: completed.length,
    createdAllTime: allTodos.length,
    openCount: allTodos.length - completed.length,
    onTimeRate,
    onTimeSample: withDue.length,
    focusHours30: Math.round((focusMinutes30 / 60) * 10) / 10,
    focusSessions30: focusSessions.length,
    activeDays30,
    streak,
    completedByDay,
    createdByDay,
    focusByDay,
    categories,
    goals: {
      count: goals.length,
      avgCompletion,
      achieved: goals.filter(g => g.status === "achieved").length,
      plannedHours: Math.round(plannedHours * 10) / 10,
      workedHours: Math.round(workedHours * 10) / 10,
    },
  };
}

export function fmtHours(hours: number): string {
  if (hours <= 0) return "0h";
  if (hours < 1) return `${Math.round(hours * 60)}m`;
  return `${hours}h`;
}

export function fmtMinutes(mins: number): string {
  if (mins <= 0) return "0m";
  if (mins < 60) return `${Math.round(mins)}m`;
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}
