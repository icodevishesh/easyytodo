"use client";

import React from "react";
import { Plus, Search, Users } from "lucide-react";

export default function RecruiterToolbar({
  searchQuery,
  onSearchChange,
  onAddRecruiter,
  totalCount,
}: {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onAddRecruiter: () => void;
  totalCount: number;
}) {
  return (
    <div className="jt-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <div className="relative flex-1 sm:w-72">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by name, company, email..."
            className="jt-input w-full pl-9 text-sm"
          />
        </div>
        <span className="flex items-center gap-1.5 text-xs text-zinc-400">
          <Users size={14} className="text-app-accent" />
          <span>{totalCount} {totalCount === 1 ? "recruiter" : "recruiters"}</span>
        </span>
      </div>

      <button
        type="button"
        onClick={onAddRecruiter}
        className="jt-button-primary inline-flex items-center justify-center gap-1.5 cursor-pointer text-sm font-semibold"
      >
        <Plus size={16} />
        <span>Add Recruiter</span>
      </button>
    </div>
  );
}
