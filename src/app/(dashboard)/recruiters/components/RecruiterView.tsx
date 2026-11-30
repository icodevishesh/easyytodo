"use client";

import React, { useState, useEffect, useCallback } from "react";
import toast from "react-hot-toast";
import { Users, UserPlus } from "lucide-react";
import * as api from "@/lib/recruiters/api-client";
import { ApiClientError } from "@/lib/recruiters/api-client";
import { type RecruiterDetailJson } from "@/lib/recruiters/types";
import RecruiterToolbar from "./RecruiterToolbar";
import RecruiterTable from "./RecruiterTable";
import RecruiterCard from "./RecruiterCard";
import RecruiterDialog, { type RecruiterFormValues } from "./RecruiterDialog";
import ConfirmDeleteDialog from "@/app/(dashboard)/jobs/components/ConfirmDeleteDialog";

type DialogState = { mode: "add" | "edit"; recruiter: RecruiterDetailJson | null } | null;

export default function RecruiterView() {
  const [recruiters, setRecruiters] = useState<RecruiterDetailJson[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [dialog, setDialog] = useState<DialogState>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<RecruiterDetailJson | null>(null);

  const loadRecruiters = useCallback(async (queryStr: string) => {
    try {
      setLoading(true);
      const res = await api.listRecruiters({ q: queryStr || undefined });
      setRecruiters(res.recruiters);
      setTotalCount(res.total);
      setLoadError(null);
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : "Failed to load recruiters";
      setLoadError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadRecruiters(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery, loadRecruiters]);

  const handleSave = async (values: RecruiterFormValues) => {
    if (!dialog) return;
    setIsSaving(true);
    try {
      if (dialog.mode === "add") {
        const created = await api.createRecruiter(values);
        setRecruiters((prev) => [created, ...prev]);
        setTotalCount((c) => c + 1);
        toast.success(`Added ${created.name}`);
      } else if (dialog.recruiter) {
        const updated = await api.updateRecruiter(dialog.recruiter.id, values);
        setRecruiters((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
        toast.success(`Updated ${updated.name}`);
      }
      setDialog(null);
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : "Failed to save recruiter";
      toast.error(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    setDeleteTarget(null);

    // Optimistic removal
    setRecruiters((prev) => prev.filter((r) => r.id !== target.id));
    setTotalCount((c) => Math.max(0, c - 1));

    try {
      await api.deleteRecruiter(target.id);
      toast.success(`Deleted ${target.name}`);
    } catch (err) {
      // Rollback
      setRecruiters((prev) => [target, ...prev]);
      setTotalCount((c) => c + 1);
      const msg = err instanceof ApiClientError ? err.message : "Failed to delete recruiter";
      toast.error(msg);
    }
  };

  return (
    <div className="flex flex-1 flex-col gap-5">
      {/* Header description */}
      <div className="flex flex-col gap-1">
        <p className="text-sm text-zinc-400">
          Save contact details for recruiters, headhunters, and hiring contacts.
        </p>
      </div>

      {/* Toolbar with Search and Add */}
      <RecruiterToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onAddRecruiter={() => setDialog({ mode: "add", recruiter: null })}
        totalCount={totalCount}
      />

      {/* Error alert */}
      {loadError && (
        <div className="jt-card flex items-center justify-between gap-3 border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">
          <span>{loadError}</span>
          <button
            type="button"
            className="jt-button-secondary cursor-pointer"
            onClick={() => loadRecruiters(searchQuery)}
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && recruiters.length === 0 ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="jt-card h-20 animate-pulse bg-app-soft/40" />
          ))}
        </div>
      ) : recruiters.length === 0 ? (
        /* Empty State */
        <div className="jt-card flex min-h-64 flex-col items-center justify-center gap-3 px-6 py-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-app-soft text-app-accent border border-app-line">
            <Users size={28} />
          </div>
          <div>
            <h3 className="text-base font-semibold text-white">
              {searchQuery ? "No matching recruiters" : "No recruiters added yet"}
            </h3>
            <p className="mt-1 text-sm text-zinc-400 max-w-sm">
              {searchQuery
                ? `No recruiters match "${searchQuery}". Try a different keyword.`
                : "Keep track of HR, agency recruiters, and talent acquisition contacts in one place."}
            </p>
          </div>
          {!searchQuery && (
            <button
              type="button"
              onClick={() => setDialog({ mode: "add", recruiter: null })}
              className="jt-button-primary mt-2 inline-flex items-center gap-2 cursor-pointer text-sm"
            >
              <UserPlus size={16} />
              <span>Add Your First Recruiter</span>
            </button>
          )}
        </div>
      ) : (
        /* Table (desktop) & Cards (mobile) */
        <>
          <RecruiterTable
            recruiters={recruiters}
            onEdit={(r) => setDialog({ mode: "edit", recruiter: r })}
            onDelete={(r) => setDeleteTarget(r)}
          />
          <div className="flex flex-col gap-3 md:hidden">
            {recruiters.map((r) => (
              <RecruiterCard
                key={r.id}
                recruiter={r}
                onEdit={(rec) => setDialog({ mode: "edit", recruiter: rec })}
                onDelete={(rec) => setDeleteTarget(rec)}
              />
            ))}
          </div>
        </>
      )}

      {/* Add / Edit Dialog */}
      {dialog && (
        <RecruiterDialog
          key={dialog.recruiter?.id ?? "add-recruiter"}
          open
          mode={dialog.mode}
          recruiter={dialog.recruiter}
          isSaving={isSaving}
          onClose={() => setDialog(null)}
          onSave={handleSave}
          onDelete={
            dialog.mode === "edit" && dialog.recruiter
              ? () => {
                  setDeleteTarget(dialog.recruiter);
                  setDialog(null);
                }
              : undefined
          }
        />
      )}

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <ConfirmDeleteDialog
          job={
            {
              id: deleteTarget.id,
              company: deleteTarget.company,
              role: `Recruiter: ${deleteTarget.name}`,
            } as any
          }
          onCancel={() => setDeleteTarget(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  );
}
