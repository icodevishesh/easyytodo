"use client";

import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import type { JobCounts, JobStatusFilter } from "@/lib/jobs/types";

const TABS: { key: keyof JobCounts; label: string }[] = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "offered", label: "Offered" },
  { key: "rejected", label: "Rejected" },
  { key: "no_response", label: "No response" },
];

export default function JobsToolbar({
  status,
  onStatusChange,
  q,
  onSearchChange,
  counts,
}: {
  status: JobStatusFilter;
  onStatusChange: (status: JobStatusFilter) => void;
  q: string;
  onSearchChange: (q: string) => void;
  counts: JobCounts | null;
}) {
  const [localQ, setLocalQ] = useState(q);
  const [prevQ, setPrevQ] = useState(q);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keep the box in sync if q changes externally (e.g. browser back/forward),
  // adjusted during render rather than an effect to avoid an extra render pass.
  if (q !== prevQ) {
    setPrevQ(q);
    setLocalQ(q);
  }

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const handleInput = (value: string) => {
    setLocalQ(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => onSearchChange(value), 300);
  };

  return (
    <div className="jt-card flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap gap-1" role="tablist" aria-label="Filter by status">
        {TABS.map((tab) => {
          const count = counts ? counts[tab.key] : null;
          const active = status === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              className={`jt-button-ghost cursor-pointer ${
                active ? "border-app-accent bg-app-accent text-black hover:text-black" : ""
              }`}
              onClick={() => onStatusChange(tab.key)}
            >
              {tab.label}
              {count !== null && <span className="ml-1.5 text-xs opacity-75">{count}</span>}
            </button>
          );
        })}
      </div>

      <div className="relative sm:w-64">
        <Search
          size={15}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
          aria-hidden
        />
        <label htmlFor="jobs-search" className="sr-only">
          Search by company or role
        </label>
        <input
          id="jobs-search"
          type="search"
          className="jt-input pl-8"
          placeholder="Search company or role"
          value={localQ}
          onChange={(e) => handleInput(e.target.value)}
        />
      </div>
    </div>
  );
}
