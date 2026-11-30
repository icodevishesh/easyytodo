"use client";

import React, { useMemo } from "react";
import { useDashboard } from "../dashboard-provider";
import { signOut } from "@/app/actions/auth";
import { type AutoDeleteDays } from "@/lib/db";
import {
  Sun,
  Moon,
  Volume2,
  ShieldCheck,
  Trash2,
  LogOut,
  CheckCircle,
  BarChart,
  Timer,
  ListTodo,
  Cat,
  Panda,
  Dog,
  Rabbit,
  Bird,
  Squirrel,
  Fish,
  Turtle,
  Snail,
  type LucideIcon,
} from "lucide-react";

// Companion icons (moved here from the former Profile page).
export const ANIMAL_ICONS: Record<string, LucideIcon> = {
  cat: Cat,
  panda: Panda,
  dog: Dog,
  rabbit: Rabbit,
  bird: Bird,
  squirrel: Squirrel,
  fish: Fish,
  turtle: Turtle,
  snail: Snail,
};

const AUTO_DELETE_OPTIONS: { value: AutoDeleteDays; label: string; hint: string }[] = [
  { value: null, label: "Never", hint: "Keep tasks forever" },
  { value: 7, label: "1 week", hint: "Older than 7 days" },
  { value: 30, label: "30 days", hint: "Older than 30 days" },
];

export default function SettingsPage() {
  const {
    userEmail,
    userName,
    todos,
    historyTodos,
    pomodoroSessions,
    loading,
    profileIcon,
    setProfileIcon,
    theme,
    setTheme,
    autoDeleteDays,
    updateAutoDeleteDays,
  } = useDashboard();

  const allTodos = useMemo(() => [...todos, ...historyTodos], [todos, historyTodos]);

  const stats = useMemo(() => {
    const total = allTodos.length;
    const completed = allTodos.filter(t => t.completed).length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    const workSessions = pomodoroSessions.filter(s => s.type === "work" && !s.interrupted);
    const focusMins = workSessions.reduce((sum, s) => sum + (s.durationMinutes ?? 0), 0);
    const focusHours = parseFloat((focusMins / 60).toFixed(1));

    return {
      total,
      completed,
      completionRate,
      focusSessions: workSessions.length,
      focusHours,
    };
  }, [allTodos, pomodoroSessions]);

  const handleSignOut = async (e: React.FormEvent) => {
    e.preventDefault();
    await signOut();
  };

  if (loading) {
    return <p className="empty-state">Loading settings…</p>;
  }

  const initials = userName
    ? userName
        .split(" ")
        .map(w => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "U";

  const ActiveIcon = ANIMAL_ICONS[profileIcon] || Cat;

  const STAT_CARDS = [
    { label: "Total Tasks Created", value: stats.total, icon: ListTodo, tint: "text-app-accent" },
    {
      label: "Tasks Completed",
      value: (
        <>
          {stats.completed}{" "}
          <span className="text-xs font-normal text-zinc-500">({stats.completionRate}%)</span>
        </>
      ),
      icon: CheckCircle,
      tint: "text-green-400",
    },
    { label: "Focus Sessions Completed", value: stats.focusSessions, icon: Timer, tint: "text-blue-400" },
    { label: "Focus Time Logged", value: `${stats.focusHours}h`, icon: BarChart, tint: "text-orange-400" },
  ];

  return (
    <section className="w-full py-8 space-y-8 animate-fade-in">
      {/* ── Profile header ── */}
      <article className="relative overflow-hidden rounded-2xl border border-app-line bg-app-panel p-6 sm:p-8 shadow-xl">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-app-accent/10 blur-3xl" />
        <div className="absolute -left-10 -bottom-10 h-40 w-40 rounded-full bg-blue-500/10 blur-3xl" />

        <div className="relative z-10 flex flex-col items-center gap-6 text-center sm:flex-row sm:items-center sm:text-left">
          <div className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-full border-2 border-app-accent bg-app-soft text-app-accent shadow-inner">
            <ActiveIcon size={44} className="transition-transform duration-300 hover:scale-110" />
            <span className="absolute -bottom-1 -right-1 flex h-7 w-7 select-none items-center justify-center rounded-full bg-app-accent text-xs font-bold text-black shadow-md">
              {initials}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-2xl font-bold tracking-tight text-[var(--app-text)]">{userName || "Productive User"}</h2>
            <p className="mt-1 text-sm text-zinc-400">{userEmail}</p>
            <p className="mt-2 font-mono text-xs text-zinc-500">Member since: June 2026</p>
          </div>

          <form onSubmit={handleSignOut} className="w-full shrink-0 sm:ml-auto sm:w-auto">
            <button
              type="submit"
              className="danger-button inline-flex w-full cursor-pointer items-center justify-center gap-2 font-medium hover:brightness-110 sm:w-auto"
            >
              <LogOut size={16} />
              <span>Sign Out</span>
            </button>
          </form>
        </div>
      </article>

      {/* ── Lifetime stats ── */}
      <div>
        <h3 className="mb-4 text-sm font-semibold text-zinc-300">Your Lifetime Stats</h3>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {STAT_CARDS.map(({ label, value, icon: Icon, tint }) => (
            <div
              key={label}
              className="flex items-center gap-4 rounded-xl border border-app-line bg-app-panel p-5 transition duration-200 hover:border-app-accent"
            >
              <div className={`flex h-12 w-12 items-center justify-center rounded-lg bg-app-soft ${tint}`}>
                <Icon size={24} />
              </div>
              <div>
                <p className="text-xs text-zinc-400">{label}</p>
                <p className="mt-1 text-2xl font-bold text-[var(--app-text)]">{value}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Settings grid ── */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Companion icon */}
        <div className="rounded-xl border border-app-line bg-app-panel p-6 shadow-md">
          <h3 className="mb-2 text-lg font-semibold text-[var(--app-text)]">Companion Icon</h3>
          <p className="mb-4 text-sm text-zinc-400">Pick the avatar shown across your dashboard.</p>
          <div className="grid grid-cols-5 gap-3 sm:grid-cols-9 lg:grid-cols-5">
            {Object.entries(ANIMAL_ICONS).map(([key, IconComponent]) => {
              const isSelected = profileIcon === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setProfileIcon(key)}
                  className={`flex h-12 w-12 items-center justify-center rounded-xl border transition-all duration-200 cursor-pointer ${
                    isSelected
                      ? "border-app-accent bg-app-accent/10 text-app-accent shadow-md shadow-app-accent/5"
                      : "border-app-line text-zinc-400 hover:border-zinc-500"
                  }`}
                  title={`Select ${key}`}
                  aria-label={`Select ${key} icon`}
                >
                  <IconComponent size={24} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Theme */}
        <div className="rounded-xl border border-app-line bg-app-panel p-6 shadow-md">
          <h3 className="mb-2 flex items-center gap-2 text-lg font-semibold text-[var(--app-text)]">
            {theme === "dark" ? <Moon size={20} className="text-app-accent" /> : <Sun size={20} className="text-yellow-500" />}
            <span>Theme Preferences</span>
          </h3>
          <p className="mb-4 text-sm text-zinc-400">Choose how easyytodo looks on your device.</p>

          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={() => setTheme("dark")}
              className={`flex flex-col items-center justify-center rounded-xl border p-4 transition-all duration-200 cursor-pointer ${
                theme === "dark"
                  ? "border-app-accent bg-app-accent/5 text-app-accent shadow-md shadow-app-accent/5"
                  : "border-app-line text-zinc-400 hover:border-zinc-500"
              }`}
            >
              <Moon size={24} className="mb-2" />
              <span className="text-sm font-semibold">Night Mode</span>
            </button>

            <button
              onClick={() => setTheme("light")}
              className={`flex flex-col items-center justify-center rounded-xl border p-4 transition-all duration-200 cursor-pointer ${
                theme === "light"
                  ? "border-app-accent bg-app-accent/5 text-app-accent shadow-md shadow-app-accent/5"
                  : "border-app-line text-zinc-400 hover:border-zinc-500"
              }`}
            >
              <Sun size={24} className="mb-2" />
              <span className="text-sm font-semibold">Day Mode</span>
            </button>
          </div>
        </div>

        {/* Automatic task cleanup */}
        <div className="rounded-xl border border-app-line bg-app-panel p-6 shadow-md">
          <h3 className="mb-2 flex items-center gap-2 text-lg font-semibold text-[var(--app-text)]">
            <Trash2 size={20} className="text-red-400" />
            <span>Automatic Task Deletion</span>
          </h3>
          <p className="mb-4 text-sm text-zinc-400">
            Automatically remove old tasks to keep your history tidy. This runs whenever the dashboard loads and cannot be undone.
          </p>

          <div className="grid grid-cols-3 gap-4">
            {AUTO_DELETE_OPTIONS.map(opt => {
              const active = autoDeleteDays === opt.value;
              return (
                <button
                  key={String(opt.value)}
                  onClick={() => updateAutoDeleteDays(opt.value)}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl border p-4 transition-all duration-200 cursor-pointer ${
                    active
                      ? "border-app-accent bg-app-accent/5 text-app-accent shadow-md shadow-app-accent/5"
                      : "border-app-line text-zinc-400 hover:border-zinc-500"
                  }`}
                >
                  <span className="text-sm font-semibold">{opt.label}</span>
                  <span className="text-[11px] text-zinc-500">{opt.hint}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Focus timer info */}
        <div className="rounded-xl border border-app-line bg-app-panel p-6 shadow-md">
          <h3 className="mb-2 flex items-center gap-2 text-lg font-semibold text-[var(--app-text)]">
            <Volume2 size={20} className="text-zinc-400" />
            <span>Focus Timer (Pomodoro) Settings</span>
          </h3>
          <p className="mb-4 text-sm text-zinc-400">Default configurations for your focus sessions.</p>

          <dl className="grid gap-3 border-t border-app-line/20 pt-4 text-sm">
            <div className="flex justify-between py-1">
              <dt className="text-zinc-400">Focus Duration</dt>
              <dd className="font-medium text-[var(--app-text)]">25 minutes</dd>
            </div>
            <div className="flex justify-between border-t border-app-line/10 py-1">
              <dt className="text-zinc-400">Short Break Duration</dt>
              <dd className="font-medium text-[var(--app-text)]">5 minutes</dd>
            </div>
            <div className="flex justify-between border-t border-app-line/10 py-1">
              <dt className="text-zinc-400">Long Break Duration</dt>
              <dd className="font-medium text-[var(--app-text)]">15 minutes</dd>
            </div>
          </dl>
        </div>

        {/* System status — full width on the grid */}
        <div className="rounded-xl border border-app-line bg-app-panel p-6 shadow-md lg:col-span-2">
          <h3 className="mb-2 flex items-center gap-2 text-lg font-semibold text-[var(--app-text)]">
            <ShieldCheck size={20} className="text-green-500" />
            <span>System &amp; Account Status</span>
          </h3>
          <p className="mb-4 text-sm text-zinc-400">Verification and active database connection info.</p>

          <dl className="grid gap-3 border-t border-app-line/20 pt-4 text-sm sm:grid-cols-2">
            <div className="flex justify-between py-1">
              <dt className="text-zinc-400">Database Engine</dt>
              <dd className="flex items-center gap-1.5 font-semibold text-green-400">
                <span>MongoDB</span>
                <span className="h-2 w-2 animate-ping rounded-full bg-green-500" />
              </dd>
            </div>
            <div className="flex justify-between py-1">
              <dt className="text-zinc-400">Application Version</dt>
              <dd className="font-medium text-zinc-300">1.0.0</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
