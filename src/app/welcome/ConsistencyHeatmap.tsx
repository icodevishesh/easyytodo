"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarCheck, Flame, Trophy } from "lucide-react";

/**
 * Landing-page demo of easyytodo's consistency heatmap: a full year of (sample) daily
 * activity, a big total, and a tooltip per day. Data is generated from a fixed seed and all
 * dates are UTC with a fixed locale, so server and client render identical markup.
 */

const YEAR = 2026;
const GAP = 3; // px between squares
const LABEL_W = 28; // px, weekday label column
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["", "Mon", "", "Wed", "", "Fri", ""];

const fmtDay = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

type Day = { ts: number; value: number };

// Small deterministic PRNG (mulberry32) so the sample year never changes between renders.
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildYear(): Day[] {
  const rand = seeded(20260101);
  const start = Date.UTC(YEAR, 0, 1);
  const end = Date.UTC(YEAR + 1, 0, 1);
  const days: Day[] = [];
  for (let ts = start, i = 0; ts < end; ts += 86_400_000, i++) {
    const weekday = new Date(ts).getUTCDay();
    // The habit builds over the year: more active days later on, fewer on weekends.
    let pActive = 0.3 + 0.55 * (i / 365);
    if (weekday === 0 || weekday === 6) pActive *= 0.6;
    const value = rand() < pActive ? 1 + Math.floor(rand() * rand() * 9) : 0;
    days.push({ ts, value });
  }
  return days;
}

function summarize(days: Day[]) {
  let total = 0;
  let active = 0;
  let longest = 0;
  let run = 0;
  let best = days[0];
  for (const d of days) {
    total += d.value;
    if (d.value > 0) {
      active++;
      run++;
      longest = Math.max(longest, run);
    } else {
      run = 0;
    }
    if (d.value > best.value) best = d;
  }
  return { total, active, longest, best };
}

function level(v: number) {
  if (v <= 0) return "bg-[#2a2a2a]";
  if (v <= 2) return "bg-app-accent/25";
  if (v <= 4) return "bg-app-accent/50";
  if (v <= 6) return "bg-app-accent/75";
  return "bg-app-accent";
}

// Static sample data: computed once per module load, identical on server and client.
const days = buildYear();
const stats = summarize(days);

export default function ConsistencyHeatmap() {
  const [hover, setHover] = useState<{ day: Day; x: number; y: number } | null>(null);

  // GitHub-style layout: 7 rows (Sun→Sat), one column per week, first week padded.
  const leadPad = new Date(days[0].ts).getUTCDay();
  const weeks = Math.ceil((leadPad + days.length) / 7);
  const monthCols = MONTHS.map((_, m) => {
    const dayIndex = Math.round((Date.UTC(YEAR, m, 1) - days[0].ts) / 86_400_000);
    return Math.floor((leadPad + dayIndex) / 7);
  });

  // One label column, then equal-width week columns that stretch to fill the card.
  const columns = `${LABEL_W}px repeat(${weeks}, minmax(0, 1fr))`;

  const miniStats = [
    { icon: CalendarCheck, label: "Active days", value: `${stats.active} / ${days.length}` },
    { icon: Flame, label: "Longest streak", value: `${stats.longest} days` },
    { icon: Trophy, label: "Best day", value: `${stats.best.value} tasks · ${fmtDay.format(stats.best.ts)}` },
  ];

  return (
    <div className="rounded-xl border-2 border-zinc-200/90 bg-[#1a1a1a] p-6 shadow-[5px_5px_0_0_#3f3f46] sm:p-8">
      {/* Big total + mini stats */}
      <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
        <div>
          <p className="text-sm text-zinc-400">Tasks completed in {YEAR}</p>
          <p className="mt-1 font-[family-name:var(--font-google-sans)] text-6xl font-normal leading-none text-app-accent sm:text-7xl">
            {stats.total.toLocaleString("en-US")}
          </p>
        </div>
        <dl className="grid gap-3 sm:grid-cols-3 lg:gap-4">
          {miniStats.map(({ icon: Icon, label, value }) => (
            <div key={label} className="rounded-md border border-zinc-700 bg-[#222] px-4 py-3">
              <dt className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                <Icon size={13} className="text-app-accent" /> {label}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-zinc-100">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Year heatmap: squares grow to fill the card; scrolls sideways on narrow screens */}
      <div className="mt-8 overflow-x-auto pb-2">
        <div className="min-w-[720px]">
          {/* month labels */}
          <div className="grid h-5 text-[10px] text-zinc-500" style={{ gridTemplateColumns: columns, columnGap: GAP }}>
            {MONTHS.map((m, i) => (
              <span key={m} style={{ gridColumnStart: monthCols[i] + 2 }} className="whitespace-nowrap">
                {m}
              </span>
            ))}
          </div>

          {/* weekday labels (first column), then day squares, flowing down each week */}
          <div
            className="relative grid grid-flow-col"
            style={{ gridTemplateColumns: columns, gridTemplateRows: "repeat(7, auto)", gap: GAP }}
            role="img"
            aria-label={`Sample heatmap: ${stats.total} tasks completed across ${stats.active} active days in ${YEAR}.`}
            onMouseLeave={() => setHover(null)}
          >
            {WEEKDAYS.map((w, i) => (
              <span key={`wd-${i}`} aria-hidden="true" className="flex items-center text-[10px] leading-none text-zinc-500">
                {w}
              </span>
            ))}
            {Array.from({ length: leadPad }, (_, i) => (
              <span key={`pad-${i}`} />
            ))}
            {days.map((d) => (
              <span
                key={d.ts}
                aria-hidden="true"
                className={`aspect-square rounded-[2px] ${level(d.value)} transition-[outline-color] outline outline-1 -outline-offset-1 ${
                  hover?.day.ts === d.ts ? "outline-white" : "outline-transparent"
                }`}
                onMouseEnter={(e) => {
                  const el = e.currentTarget;
                  setHover({ day: d, x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop });
                }}
              />
            ))}

            {hover && (
              <div
                className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md border-2 border-app-accent bg-[#141414] px-2.5 py-1.5 text-[11px] text-zinc-100 shadow-[3px_3px_0_0_#4d6b10]"
                style={{ left: hover.x, top: hover.y - 8 }}
              >
                <span className="font-semibold text-app-accent">
                  {hover.day.value ? `${hover.day.value} task${hover.day.value === 1 ? "" : "s"}` : "No tasks"}
                </span>{" "}
                · {fmtDay.format(hover.day.ts)}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Legend + CTA */}
      <div className="mt-6 flex flex-col-reverse items-start justify-between gap-5 sm:flex-row sm:items-center">
        <Link
          href="/signup"
          className="inline-flex items-center gap-2 rounded-md bg-app-accent px-6 py-3 font-semibold text-black shadow-[5px_5px_0_0_#4d6b10] transition hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[3px_3px_0_0_#4d6b10]"
        >
          Start tracking <ArrowRight size={18} />
        </Link>
        <div className="flex items-center gap-1.5 text-[11px] text-zinc-500">
          <span>Less</span>
          {[0, 2, 4, 6, 8].map((v) => (
            <span key={v} className={`h-3 w-3 rounded-[2px] ${level(v)}`} />
          ))}
          <span>More</span>
        </div>
      </div>
      <p className="mt-4 text-[11px] text-zinc-500">Sample data. Yours fills in as you complete tasks.</p>
    </div>
  );
}
