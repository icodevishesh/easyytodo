"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { JobStatus } from "@/lib/jobs/types";
import { ASSIGNABLE_STATUSES, STATUS_LABELS } from "../lib/status";
import StatusChip from "./StatusChip";

export default function StatusMenu({
  status,
  onChange,
  disabled,
}: {
  status: JobStatus;
  onChange: (next: JobStatus) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div className="relative inline-block" ref={rootRef}>
      <button
        type="button"
        className="jt-chip-hit cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
        onClick={() => setOpen((o) => !o)}
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Status: ${STATUS_LABELS[status]}. Activate to change.`}
      >
        <StatusChip status={status} />
        <ChevronDown size={14} className="ml-1 text-zinc-400" aria-hidden />
      </button>

      {open && (
        <div
          role="menu"
          className="jt-card absolute left-0 top-full z-20 mt-1 min-w-[170px] overflow-hidden py-1 shadow-lg"
        >
          {ASSIGNABLE_STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              role="menuitem"
              className={`flex min-h-11 w-full items-center gap-2 px-3 text-left text-sm transition hover:bg-app-soft focus-visible:outline-none focus-visible:bg-app-soft cursor-pointer ${
                s === status ? "bg-app-soft/60" : ""
              }`}
              onClick={() => {
                setOpen(false);
                if (s !== status) onChange(s);
              }}
            >
              <StatusChip status={s} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
