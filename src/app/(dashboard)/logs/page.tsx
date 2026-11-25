"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import type { LogLevel } from "@/lib/logs/types";
import type { LogJson } from "@/lib/logs/serialize";
import { roboto } from "../fonts";

const LEVEL_CHIP_CLASS: Record<LogLevel, string> = {
  info: "jt-chip-applied",
  warn: "jt-chip-no_response",
  error: "jt-chip-rejected",
};

const LEVEL_FILTERS: (LogLevel | "")[] = ["", "info", "warn", "error"];

function formatTime(ts: number): string {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(ts);
}

export default function LogsPage() {
  const [logs, setLogs] = useState<LogJson[]>([]);
  const [level, setLevel] = useState<LogLevel | "">("");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (level) params.set("level", level);
      if (q) params.set("q", q);
      const res = await fetch(`/api/logs?${params.toString()}`);
      const body = await res.json();
      if (!res.ok) throw new Error(body?.error?.message ?? "Failed to load logs");
      setLogs(body.logs);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load logs");
    } finally {
      setLoading(false);
    }
  }, [level, q]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(load, 5000);
    return () => clearInterval(interval);
  }, [autoRefresh, load]);

  return (
    <div className={`${roboto.className} flex flex-1 flex-col gap-5 py-6`}>
      <p className="text-sm text-zinc-500">
        Recent API and server activity, newest first — use this when something fails silently in the UI.
      </p>

      <div className="jt-card flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1">
          {LEVEL_FILTERS.map((l) => (
            <button
              key={l || "all"}
              type="button"
              className={`jt-button-ghost cursor-pointer ${
                level === l ? "border-app-accent bg-app-accent text-black hover:text-black" : ""
              }`}
              onClick={() => setLevel(l)}
            >
              {l === "" ? "All" : l[0].toUpperCase() + l.slice(1)}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <input
            type="search"
            className="jt-input sm:w-56"
            placeholder="Search message or scope"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search logs"
          />
          <label className="flex min-h-11 items-center gap-1.5 text-xs text-zinc-400">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="h-4 w-4"
            />
            Auto-refresh
          </label>
          <button
            type="button"
            className="jt-button-secondary cursor-pointer"
            onClick={load}
            aria-label="Refresh logs"
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {error && <div className="jt-card border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">{error}</div>}

      <div className="jt-card overflow-x-auto">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead>
            <tr className="border-b border-app-line text-xs uppercase tracking-wide text-zinc-500">
              <th className="px-4 py-3 font-medium">Time</th>
              <th className="px-4 py-3 font-medium">Level</th>
              <th className="px-4 py-3 font-medium">Scope</th>
              <th className="px-4 py-3 font-medium">Message</th>
            </tr>
          </thead>
          <tbody>
            {loading && logs.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-zinc-500">
                  Loading...
                </td>
              </tr>
            )}
            {!loading && logs.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-zinc-500">
                  No log entries yet.
                </td>
              </tr>
            )}
            {logs.map((log) => (
              <Fragment key={log.id}>
                <tr
                  className="cursor-pointer border-b border-app-line/60 last:border-0 hover:bg-app-soft/40"
                  onClick={() => setExpandedId(expandedId === log.id ? null : log.id)}
                >
                  <td className="whitespace-nowrap px-4 py-2.5 text-zinc-400">{formatTime(log.created_at)}</td>
                  <td className="px-4 py-2.5">
                    <span className={`jt-chip ${LEVEL_CHIP_CLASS[log.level]}`}>{log.level}</span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-zinc-400">{log.scope}</td>
                  <td className="px-4 py-2.5">{log.message}</td>
                </tr>
                {expandedId === log.id && log.meta && (
                  <tr className="border-b border-app-line/60 bg-app-soft/30 last:border-0">
                    <td colSpan={4} className="px-4 py-3">
                      <pre className="overflow-x-auto whitespace-pre-wrap text-xs text-zinc-400">
                        {JSON.stringify(log.meta, null, 2)}
                      </pre>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
