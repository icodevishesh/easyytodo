"use client";

import React, { useState } from "react";
import { Building2, Mail, Phone, Pencil, Trash2, Copy, Check } from "lucide-react";
import toast from "react-hot-toast";
import { type RecruiterDetailJson } from "@/lib/recruiters/types";

export default function RecruiterCard({
  recruiter,
  onEdit,
  onDelete,
}: {
  recruiter: RecruiterDetailJson;
  onEdit: (recruiter: RecruiterDetailJson) => void;
  onDelete: (recruiter: RecruiterDetailJson) => void;
}) {
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    toast.success(`Copied ${label}`);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const initials = recruiter.name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="jt-card flex flex-col justify-between p-4 transition-all hover:border-zinc-500/50">
      <div className="space-y-3">
        {/* Header: Name, Initials, Company */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-app-soft font-bold text-app-accent text-sm border border-app-line">
              {initials}
            </div>
            <div className="min-w-0">
              <h3 className="truncate font-semibold text-white">{recruiter.name}</h3>
              <p className="flex items-center gap-1.5 text-xs text-zinc-400">
                <Building2 size={13} className="shrink-0 text-app-accent" />
                <span className="truncate">{recruiter.company}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onEdit(recruiter)}
              className="jt-button-ghost p-1.5 text-zinc-400 hover:text-white cursor-pointer"
              title="Edit recruiter"
              aria-label="Edit recruiter"
            >
              <Pencil size={15} />
            </button>
            <button
              type="button"
              onClick={() => onDelete(recruiter)}
              className="jt-button-ghost p-1.5 text-zinc-400 hover:text-red-400 cursor-pointer"
              title="Delete recruiter"
              aria-label="Delete recruiter"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>

        {/* Emails */}
        {recruiter.email && recruiter.email.length > 0 && (
          <div className="space-y-1.5 pt-1">
            <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">Emails</span>
            <div className="flex flex-wrap gap-1.5">
              {recruiter.email.map((em) => (
                <div
                  key={em}
                  className="inline-flex items-center gap-1.5 rounded-md border border-app-line bg-app-soft/60 px-2.5 py-1 text-xs text-zinc-300"
                >
                  <Mail size={12} className="text-zinc-400" />
                  <a href={`mailto:${em}`} className="hover:text-app-accent hover:underline">
                    {em}
                  </a>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(em, "email")}
                    className="ml-1 text-zinc-500 hover:text-white cursor-pointer"
                    title="Copy email"
                  >
                    {copiedText === em ? <Check size={12} className="text-green-400" /> : <Copy size={12} />}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Phone numbers */}
        {recruiter.phone && recruiter.phone.length > 0 && (
          <div className="space-y-1.5">
            <span className="text-[11px] font-medium uppercase tracking-wider text-zinc-500">Phones</span>
            <div className="flex flex-wrap gap-1.5">
              {recruiter.phone.map((ph) => {
                const str = String(ph);
                return (
                  <div
                    key={str}
                    className="inline-flex items-center gap-1.5 rounded-md border border-app-line bg-app-soft/60 px-2.5 py-1 text-xs text-zinc-300"
                  >
                    <Phone size={12} className="text-zinc-400" />
                    <a href={`tel:${str}`} className="hover:text-app-accent hover:underline">
                      {str}
                    </a>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(str, "phone")}
                      className="ml-1 text-zinc-500 hover:text-white cursor-pointer"
                      title="Copy phone"
                    >
                      {copiedText === str ? <Check size={12} className="text-green-400" /> : <Copy size={12} />}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Notes */}
        {recruiter.notes && (
          <p className="text-xs text-zinc-400 bg-app-soft/30 p-2 rounded border border-app-line/40 italic">
            &ldquo;{recruiter.notes}&rdquo;
          </p>
        )}
      </div>
    </div>
  );
}
