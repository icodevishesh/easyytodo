"use client";

import React, { useMemo, useState, useCallback } from "react";
import { useDashboard, fmt, CATEGORY_LABELS, CATEGORY_COLORS } from "../dashboard-provider";
import { ClipboardCheck, ClipboardPen, AlertCircle, ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { type Todo } from "@/lib/db";

const PAGE_SIZE = 5;

export default function HistoryPage() {
  const { historyTodos, loading, removeHistoryTodo } = useDashboard();
  const [now] = useState(() => Date.now());
  const [completedPage, setCompletedPage] = useState(0);
  const [incompletePage, setIncompletePage] = useState(0);

  const completed = useMemo(() => {
    return historyTodos.filter(t => t.completed);
  }, [historyTodos]);

  const incomplete = useMemo(() => {
    return historyTodos.filter(t => !t.completed);
  }, [historyTodos]);

  const completedTotalPages = Math.max(1, Math.ceil(completed.length / PAGE_SIZE));
  const incompleteTotalPages = Math.max(1, Math.ceil(incomplete.length / PAGE_SIZE));
  const completedPageClamped = Math.min(completedPage, completedTotalPages - 1);
  const incompletePageClamped = Math.min(incompletePage, incompleteTotalPages - 1);

  const pagedCompleted = useMemo(
    () => completed.slice(completedPageClamped * PAGE_SIZE, completedPageClamped * PAGE_SIZE + PAGE_SIZE),
    [completed, completedPageClamped]
  );
  const pagedIncomplete = useMemo(
    () => incomplete.slice(incompletePageClamped * PAGE_SIZE, incompletePageClamped * PAGE_SIZE + PAGE_SIZE),
    [incomplete, incompletePageClamped]
  );

  const handlePrevCompleted = useCallback(() => setCompletedPage(p => Math.max(0, p - 1)), []);
  const handleNextCompleted = useCallback(() => setCompletedPage(p => p + 1), []);
  const handlePrevIncomplete = useCallback(() => setIncompletePage(p => Math.max(0, p - 1)), []);
  const handleNextIncomplete = useCallback(() => setIncompletePage(p => p + 1), []);

  return (
    <section className="py-6 grid gap-6 animate-fade-in">
      <div>
        <p className="text-sm text-zinc-400">Tasks created more than 7 days ago.</p>
      </div>
      {loading ? (
        <p className="empty-state">Loading…</p>
      ) : (
        <div className="grid gap-5 xl:grid-cols-2">
          {/* Completed Column */}
          <div className="flex flex-col gap-3">
            <h3 className="flex items-center gap-2 text-base font-semibold text-app-accent">
              <ClipboardCheck size={18} />
              <span>Completed</span>
              <span className="rounded-full bg-app-soft px-2 py-0.5 text-xs text-zinc-400">
                {completed.length}
              </span>
            </h3>
            {completed.length === 0 && <p className="empty-state">No completed tasks in history.</p>}
            {pagedCompleted.map(t => (
              <HistoryCard key={t.id} todo={t} now={now} onDelete={removeHistoryTodo} />
            ))}
            {completedTotalPages > 1 && (
              <PaginationControls
                page={completedPageClamped}
                totalPages={completedTotalPages}
                onPrev={handlePrevCompleted}
                onNext={handleNextCompleted}
              />
            )}
          </div>

          {/* Incomplete Column */}
          <div className="flex flex-col gap-3">
            <h3 className="flex items-center gap-2 text-base font-semibold text-zinc-400">
              <ClipboardPen size={18} />
              <span>Incomplete</span>
              <span className="rounded-full bg-app-soft px-2 py-0.5 text-xs text-zinc-400">
                {incomplete.length}
              </span>
            </h3>
            {incomplete.length === 0 && <p className="empty-state">No incomplete tasks in history.</p>}
            {pagedIncomplete.map(t => (
              <HistoryCard key={t.id} todo={t} now={now} onDelete={removeHistoryTodo} />
            ))}
            {incompleteTotalPages > 1 && (
              <PaginationControls
                page={incompletePageClamped}
                totalPages={incompleteTotalPages}
                onPrev={handlePrevIncomplete}
                onNext={handleNextIncomplete}
              />
            )}
          </div>
        </div>
      )}
    </section>
  );
}

// ── PaginationControls Component ───────────────────────────────

function PaginationControls({
  page,
  totalPages,
  onPrev,
  onNext,
}: {
  page: number;
  totalPages: number;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <div className="mt-1 flex items-center justify-between border-t border-app-line/40 pt-3">
      <button
        type="button"
        onClick={onPrev}
        disabled={page === 0}
        className="ghost-button flex items-center gap-1 text-xs disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
      >
        <ChevronLeft size={14} />
        Prev
      </button>
      <span className="text-xs text-zinc-500">
        Page {page + 1} of {totalPages}
      </span>
      <button
        type="button"
        onClick={onNext}
        disabled={page >= totalPages - 1}
        className="ghost-button flex items-center gap-1 text-xs disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
      >
        Next
        <ChevronRight size={14} />
      </button>
    </div>
  );
}

// ── HistoryCard Component ─────────────────────────────────────

function HistoryCard({ todo, now, onDelete }: { todo: Todo; now: number; onDelete: (id: string) => void }) {
  const overdue = !todo.completed && todo.dueDate < now;
  return (
    <article
      className={`rounded-lg border bg-app-panel p-4 transition-all duration-200 hover:shadow-sm ${
        todo.completed
          ? "border-app-line opacity-75 hover:opacity-100"
          : overdue
          ? "border-red-500/40 bg-red-500/5 hover:border-red-400"
          : "border-app-line hover:border-zinc-500"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {overdue && <AlertCircle size={14} className="shrink-0 text-red-400" />}
            <h3 className={`font-['Cause'] break-words font-semibold ${overdue ? "text-red-300" : "text-zinc-200"}`}>
              {todo.title}
            </h3>
          </div>
          {todo.description && <p className="font-['Cause'] mt-1 text-sm text-zinc-400">{todo.description}</p>}
          <span className={`mt-2 inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${CATEGORY_COLORS[todo.category]}`}>
            {CATEGORY_LABELS[todo.category]}
          </span>
        </div>
        <span
          className={
            todo.completed
              ? "status status-done"
              : overdue
              ? "shrink-0 rounded-full border border-red-400 px-2.5 py-1 text-xs font-semibold text-red-400"
              : "status text-zinc-400 border-zinc-500"
          }
        >
          {todo.completed ? "Done" : overdue ? "Overdue" : "Incomplete"}
        </span>
      </div>
      <dl className="font-['Cause'] mt-3 grid gap-1 text-xs text-zinc-500 sm:grid-cols-2 border-t border-app-line/20 pt-2.5">
        <div>
          <dt className="text-[10px] text-zinc-400 uppercase">Created</dt>
          <dd className="mt-0.5 text-zinc-400">{fmt(todo.createdAt)}</dd>
        </div>
        <div>
          <dt className="text-[10px] text-zinc-400 uppercase">Due</dt>
          <dd className={`mt-0.5 ${overdue ? "text-red-400" : "text-zinc-400"}`}>{fmt(todo.dueDate)}</dd>
        </div>
        {todo.completedAt && (
          <div className="sm:col-span-2">
            <dt className="text-[10px] text-zinc-400 uppercase">Completed</dt>
            <dd className="mt-0.5 text-zinc-400">{fmt(todo.completedAt)}</dd>
          </div>
        )}
      </dl>
      <div className="mt-3 flex justify-end border-t border-app-line/20 pt-3">
        <button
          type="button"
          onClick={() => onDelete(todo.id)}
          className="danger-button hover:bg-red-500/20 cursor-pointer inline-flex items-center gap-1 text-xs"
          aria-label="Delete task"
        >
          <Trash2 size={13} />
          <span>Delete</span>
        </button>
      </div>
    </article>
  );
}
