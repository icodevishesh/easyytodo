"use client";

import React, { useState } from "react";

// ── Section card ──────────────────────────────────────────────

export function SectionCard({
  title,
  subtitle,
  action,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <article className={`rounded-xl border border-app-line bg-app-panel p-5 ${className}`}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-[var(--app-text)]">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-zinc-500">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </article>
  );
}

// ── Stat tile ─────────────────────────────────────────────────

export function StatTile({
  label,
  value,
  sublabel,
  icon,
  tint = "text-app-accent",
}: {
  label: string;
  value: string | number;
  sublabel?: string;
  icon?: React.ReactNode;
  tint?: string;
}) {
  return (
    <article className="rounded-xl border border-app-line bg-app-panel p-5 transition duration-200 hover:border-app-accent">
      <div className="flex items-center justify-between">
        <p className="text-xs text-zinc-400">{label}</p>
        {icon && <span className={tint}>{icon}</span>}
      </div>
      <p className={`mt-2 text-3xl font-bold tabular-nums ${tint}`}>{value}</p>
      {sublabel && <p className="mt-1 text-xs text-zinc-500">{sublabel}</p>}
    </article>
  );
}

export function EmptyHint({ text }: { text: string }) {
  return (
    <div className="flex min-h-32 items-center justify-center rounded-lg border border-dashed border-app-line px-4 text-center text-sm text-zinc-500">
      {text}
    </div>
  );
}

// ── Vertical bars over time (hero trend chart, hoverable) ─────

export interface Bar {
  label: string;
  value: number;
}

export function BarsOverTime({
  bars,
  barClass = "bg-app-accent",
  format = (v: number) => String(v),
  height = 160,
  tickEvery = 7,
  emptyText = "No data yet.",
}: {
  bars: Bar[];
  barClass?: string;
  format?: (v: number) => string;
  height?: number;
  tickEvery?: number;
  emptyText?: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...bars.map(b => b.value));
  const hasData = bars.some(b => b.value > 0);

  if (!hasData) return <EmptyHint text={emptyText} />;

  return (
    <div>
      <div className="relative flex items-end gap-[2px]" style={{ height }}>
        {bars.map((b, i) => {
          const h = b.value > 0 ? Math.max(3, (b.value / max) * (height - 4)) : 0;
          const active = hover === i;
          return (
            <div
              key={i}
              className="group relative flex flex-1 items-end justify-center"
              style={{ height }}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
            >
              {/* hover column highlight */}
              <div className={`absolute inset-0 rounded-sm ${active ? "bg-app-soft/50" : ""}`} />
              <div
                className={`relative w-full rounded-t ${barClass} transition-[height,opacity] duration-300 ${
                  hover !== null && !active ? "opacity-55" : "opacity-100"
                }`}
                style={{ height: h || 2, minHeight: b.value > 0 ? 3 : 2 }}
              />
              {active && (
                <div className="pointer-events-none absolute -top-1 left-1/2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md border border-app-line bg-app-panel px-2 py-1 text-xs shadow-lg">
                  <span className="font-semibold text-[var(--app-text)]">{format(b.value)}</span>
                  <span className="ml-1 text-zinc-500">{b.label}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-[2px] text-[10px] text-zinc-600">
        {bars.map((b, i) => (
          <div key={i} className="flex-1 text-center">
            {i % tickEvery === 0 || i === bars.length - 1 ? b.label : ""}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Activity heatmap (consistency, GitHub-style) ──────────────

const WEEKDAY_ROWS = "repeat(7, 0.75rem)"; // 7 rows, one per weekday

export function Heatmap({
  days,
  noun = "completed",
}: {
  days: { ts: number; value: number }[];
  /** what a cell's value counts, used in the tooltip (e.g. "completed", "applied"). */
  noun?: string;
}) {
  const level = (v: number) => {
    if (v <= 0) return "bg-app-soft";
    if (v === 1) return "bg-app-accent/30";
    if (v <= 3) return "bg-app-accent/60";
    return "bg-app-accent";
  };
  const fmtDay = (ts: number) =>
    new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric" }).format(ts);

  // GitHub-style layout: 7 rows (Sun→Sat), weeks flow left→right as columns.
  // Pad the first week so each day lands on its real weekday row.
  const leadPad = days.length ? new Date(days[0].ts).getDay() : 0;
  const cells: ({ ts: number; value: number } | null)[] = [...Array(leadPad).fill(null), ...days];

  const weekdayLabels = ["", "Mon", "", "Wed", "", "Fri", ""];

  return (
    <div>
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {/* weekday labels */}
        <div className="grid shrink-0 gap-1 pr-1 text-[9px] leading-3 text-zinc-500" style={{ gridTemplateRows: WEEKDAY_ROWS }}>
          {weekdayLabels.map((w, i) => (
            <span key={i} className="flex items-center">{w}</span>
          ))}
        </div>
        {/* day grid */}
        <div className="grid grid-flow-col gap-1" style={{ gridTemplateRows: WEEKDAY_ROWS }}>
          {cells.map((d, i) =>
            d ? (
              <div
                key={d.ts}
                className={`h-3 w-3 rounded-sm ${level(d.value)} transition-colors`}
                title={`${fmtDay(d.ts)} · ${d.value} ${noun}`}
              />
            ) : (
              <div key={`pad-${i}`} className="h-3 w-3" />
            )
          )}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] text-zinc-500">
        <span>Less</span>
        <span className="h-3 w-3 rounded-sm bg-app-soft" />
        <span className="h-3 w-3 rounded-sm bg-app-accent/30" />
        <span className="h-3 w-3 rounded-sm bg-app-accent/60" />
        <span className="h-3 w-3 rounded-sm bg-app-accent" />
        <span>More</span>
      </div>
    </div>
  );
}

// ── Horizontal bars (breakdown) ───────────────────────────────

export interface HBar {
  label: string;
  value: number;
  barClass: string;
  note?: string;
}

export function HBars({ bars, format = (v: number) => String(v) }: { bars: HBar[]; format?: (v: number) => string }) {
  const max = Math.max(1, ...bars.map(b => b.value));
  if (!bars.length) return <EmptyHint text="Nothing to show yet." />;
  return (
    <div className="flex flex-col gap-3">
      {bars.map((b, i) => (
        <div key={i}>
          <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
            <span className="truncate text-zinc-300">{b.label}</span>
            <span className="shrink-0 font-semibold text-[var(--app-text)]">
              {format(b.value)}
              {b.note && <span className="ml-1 text-xs font-normal text-zinc-500">{b.note}</span>}
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-app-soft">
            <div
              className={`h-full rounded-full ${b.barClass} transition-all duration-500`}
              style={{ width: `${Math.max(4, Math.round((b.value / max) * 100))}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Funnel ────────────────────────────────────────────────────

export function Funnel({
  stages,
}: {
  stages: { label: string; value: number; pctOfTotal: number }[];
}) {
  const max = Math.max(1, ...stages.map(s => s.value));
  return (
    <div className="flex flex-col gap-3">
      {stages.map((s, i) => {
        const prev = i > 0 ? stages[i - 1].value : null;
        const stepConv = prev && prev > 0 ? Math.round((s.value / prev) * 100) : null;
        return (
          <div key={s.label}>
            <div className="mb-1 flex items-baseline justify-between text-sm">
              <span className="text-zinc-300">{s.label}</span>
              <span className="font-semibold text-[var(--app-text)]">
                {s.value}
                <span className="ml-1.5 text-xs font-normal text-zinc-500">{s.pctOfTotal}% of all</span>
              </span>
            </div>
            <div className="h-7 overflow-hidden rounded-md bg-app-soft">
              <div
                className="flex h-full items-center rounded-md bg-app-accent/80 px-2 text-xs font-semibold text-black transition-all duration-500"
                style={{ width: `${Math.max(6, Math.round((s.value / max) * 100))}%` }}
              >
                {stepConv !== null && s.value > 0 && <span>{stepConv}%</span>}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Donut ─────────────────────────────────────────────────────

export interface DonutSlice {
  label: string;
  value: number;
  /** stroke color — a CSS color or var(). */
  color: string;
}

export function Donut({
  slices,
  centerValue,
  centerLabel,
}: {
  slices: DonutSlice[];
  centerValue: string | number;
  centerLabel: string;
}) {
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const radius = 54;
  const circ = 2 * Math.PI * radius;

  if (total === 0) return <EmptyHint text="No applications yet." />;

  // Precompute each visible segment's dash length and cumulative offset (no mutation during render).
  const segments: { s: DonutSlice; frac: number; dash: number; offset: number }[] = [];
  let acc = 0;
  for (const s of slices) {
    if (s.value <= 0) continue;
    const frac = s.value / total;
    const dash = frac * circ;
    segments.push({ s, frac, dash, offset: acc });
    acc += dash;
  }

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <div className="relative shrink-0">
        <svg width="140" height="140" viewBox="0 0 140 140" className="-rotate-90">
          <circle cx="70" cy="70" r={radius} fill="none" className="stroke-app-soft" strokeWidth="16" />
          {segments.map(({ s, frac, dash, offset }, i) => (
            <circle
              key={i}
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke={s.color}
              strokeWidth="16"
              strokeDasharray={`${Math.max(0, dash - 2)} ${circ - Math.max(0, dash - 2)}`}
              strokeDashoffset={-offset}
            >
              <title>{`${s.label}: ${s.value} (${Math.round(frac * 100)}%)`}</title>
            </circle>
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold tabular-nums text-[var(--app-text)]">{centerValue}</span>
          <span className="text-[10px] uppercase tracking-wide text-zinc-500">{centerLabel}</span>
        </div>
      </div>
      <ul className="flex flex-1 flex-col gap-1.5 text-sm">
        {slices
          .filter(s => s.value > 0)
          .map(s => (
            <li key={s.label} className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-zinc-300">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
                {s.label}
              </span>
              <span className="font-semibold tabular-nums text-[var(--app-text)]">
                {s.value}
                <span className="ml-1 text-xs font-normal text-zinc-500">
                  {Math.round((s.value / total) * 100)}%
                </span>
              </span>
            </li>
          ))}
      </ul>
    </div>
  );
}
