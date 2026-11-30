"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Flame, Clock, Timer, Target } from "lucide-react";
import { getFocusSessionsSince, type Todo, type WeeklyGoal } from "@/lib/db";
import { CATEGORY_LABELS } from "../dashboard-provider";
import { buildProductivity, fmtHours, fmtMinutes } from "./lib/compute";
import { SectionCard, StatTile, BarsOverTime, Heatmap, HBars } from "./components/charts";

const CATEGORY_BAR: Record<Todo["category"], string> = {
  study: "bg-blue-400",
  fitness: "bg-green-400",
  household: "bg-yellow-400",
  other: "bg-zinc-400",
};

const shortDate = (ts: number) =>
  new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(ts);

export default function Productivity({
  userId,
  allTodos,
  goals,
  goalWorkedMinutes,
  now,
}: {
  userId: string;
  allTodos: Todo[];
  goals: WeeklyGoal[];
  goalWorkedMinutes: Record<string, number>;
  now: number;
}) {
  const [focus, setFocus] = useState<{ startedAt: number; durationMinutes: number }[] | null>(null);

  useEffect(() => {
    let active = true;
    getFocusSessionsSince(userId, 30)
      .then(r => active && setFocus(r))
      .catch(() => active && setFocus([]));
    return () => {
      active = false;
    };
  }, [userId]);

  const p = useMemo(
    () => buildProductivity(allTodos, focus ?? [], goals, goalWorkedMinutes, now),
    [allTodos, focus, goals, goalWorkedMinutes, now]
  );

  if (allTodos.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-app-line bg-app-panel p-10 text-center text-sm text-zinc-400">
        No tasks yet. Create a few tasks and complete them — your progress trends will show up here.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* KPI tiles */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Tasks completed"
          value={p.completedAllTime}
          sublabel={`of ${p.createdAllTime} created · ${p.openCount} open`}
          icon={<CheckCircle2 size={18} />}
          tint="text-app-accent"
        />
        <StatTile
          label="Current streak"
          value={`${p.streak.current}d`}
          sublabel={`Best run: ${p.streak.longest} days`}
          icon={<Flame size={18} />}
          tint="text-orange-400"
        />
        <StatTile
          label="On-time rate"
          value={`${p.onTimeRate}%`}
          sublabel={p.onTimeSample ? `${p.onTimeSample} tasks had due dates` : "No due dates set yet"}
          icon={<Clock size={18} />}
          tint={p.onTimeRate >= 70 ? "text-green-400" : p.onTimeRate >= 40 ? "text-yellow-400" : "text-red-400"}
        />
        <StatTile
          label="Focus (30 days)"
          value={fmtHours(p.focusHours30)}
          sublabel={`${p.focusSessions30} sessions · ${p.activeDays30} active days`}
          icon={<Timer size={18} />}
          tint="text-blue-400"
        />
      </div>

      {/* Completions trend */}
      <SectionCard title="Tasks completed per day" subtitle="Last 30 days">
        <BarsOverTime
          bars={p.completedByDay.map(d => ({ label: shortDate(d.ts), value: d.value }))}
          barClass="bg-app-accent"
          format={v => `${v} task${v === 1 ? "" : "s"}`}
          emptyText="No completed tasks in the last 30 days."
        />
      </SectionCard>

      {/* Consistency heatmap (GitHub-style) */}
      <SectionCard title="Consistency" subtitle="Did you make progress each day?">
        <Heatmap days={p.completedByDay.map(d => ({ ts: d.ts, value: d.value }))} />
        <p className="mt-3 text-xs text-zinc-500">
          {p.activeDays30} of 30 days active · current streak {p.streak.current} day
          {p.streak.current === 1 ? "" : "s"}.
        </p>
      </SectionCard>

      {/* Focus + category */}
      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard
          title="Focus time per day"
          subtitle={focus === null ? "Loading…" : "Last 30 days of Pomodoro work sessions"}
        >
          <BarsOverTime
            bars={p.focusByDay.map(d => ({ label: shortDate(d.ts), value: d.value }))}
            barClass="bg-blue-400"
            format={v => fmtMinutes(v)}
            emptyText="No focus sessions in the last 30 days."
          />
        </SectionCard>

        <SectionCard title="Where your effort goes" subtitle="Completed tasks by category">
          <HBars
            bars={p.categories.map(c => ({
              label: CATEGORY_LABELS[c.category],
              value: c.completed,
              barClass: CATEGORY_BAR[c.category],
              note: `of ${c.total}`,
            }))}
            format={v => String(v)}
          />
        </SectionCard>
      </div>

      {/* Weekly goals */}
      {p.goals.count > 0 && (
        <SectionCard title="Weekly goals" subtitle={`${p.goals.count} goal${p.goals.count === 1 ? "" : "s"} tracked`}>
          <div className="grid gap-5 sm:grid-cols-3">
            <div className="sm:col-span-1">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="flex items-center gap-1.5 text-zinc-400">
                  <Target size={14} /> Avg completion
                </span>
                <span className="font-semibold text-[var(--app-text)]">{p.goals.avgCompletion}%</span>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-app-soft">
                <div
                  className="h-full rounded-full bg-app-accent transition-all duration-500"
                  style={{ width: `${p.goals.avgCompletion}%` }}
                />
              </div>
            </div>
            <div className="flex items-center gap-4 rounded-lg border border-app-line bg-app-soft/40 p-3">
              <div>
                <p className="text-xs text-zinc-400">Achieved</p>
                <p className="mt-1 text-2xl font-bold text-app-accent">{p.goals.achieved}</p>
              </div>
              <div className="h-8 w-px bg-app-line" />
              <div>
                <p className="text-xs text-zinc-400">In progress</p>
                <p className="mt-1 text-2xl font-bold text-zinc-300">{p.goals.count - p.goals.achieved}</p>
              </div>
            </div>
            <div className="flex items-center gap-4 rounded-lg border border-app-line bg-app-soft/40 p-3">
              <div>
                <p className="text-xs text-zinc-400">Hours worked</p>
                <p className="mt-1 text-2xl font-bold text-blue-400">{p.goals.workedHours}h</p>
              </div>
              <div className="h-8 w-px bg-app-line" />
              <div>
                <p className="text-xs text-zinc-400">Planned</p>
                <p className="mt-1 text-2xl font-bold text-zinc-300">{p.goals.plannedHours}h</p>
              </div>
            </div>
          </div>
        </SectionCard>
      )}
    </div>
  );
}
