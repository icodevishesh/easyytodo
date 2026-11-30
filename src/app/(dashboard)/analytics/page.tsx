"use client";

import React, { useMemo, useState } from "react";
import { BarChart2, Briefcase } from "lucide-react";
import { useDashboard } from "@/app/(dashboard)/dashboard-provider";
import Productivity from "./productivity";
import JobsAnalytics from "./jobs-analytics";

type Tab = "productivity" | "jobs";

export default function AnalyticsPage() {
  const { userId, todos, historyTodos, goals, goalWorkedMinutes, loading } = useDashboard();
  const [tab, setTab] = useState<Tab>("productivity");
  const [now] = useState(() => Date.now());

  const allTodos = useMemo(() => [...todos, ...historyTodos], [todos, historyTodos]);

  if (loading) {
    return <p className="empty-state">Loading analytics…</p>;
  }

  return (
    <section className="flex flex-col gap-6 py-6 animate-fade-in">
      {/* Tabs */}
      <div className="flex gap-2 border-b border-app-line pb-3">
        <button
          type="button"
          onClick={() => setTab("productivity")}
          className={`tab flex items-center gap-2 cursor-pointer ${tab === "productivity" ? "tab-active" : ""}`}
        >
          <BarChart2 size={16} />
          Productivity
        </button>
        <button
          type="button"
          onClick={() => setTab("jobs")}
          className={`tab flex items-center gap-2 cursor-pointer ${tab === "jobs" ? "tab-active" : ""}`}
        >
          <Briefcase size={16} />
          Job Search
        </button>
      </div>

      {tab === "productivity" ? (
        <Productivity
          userId={userId}
          allTodos={allTodos}
          goals={goals}
          goalWorkedMinutes={goalWorkedMinutes}
          now={now}
        />
      ) : (
        <JobsAnalytics now={now} />
      )}
    </section>
  );
}
