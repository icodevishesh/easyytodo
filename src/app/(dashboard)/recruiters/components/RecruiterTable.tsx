"use client";

import React, { useState } from "react";
import { Building2, Mail, Phone, Pencil, Trash2, Copy, Check } from "lucide-react";
import toast from "react-hot-toast";
import { type RecruiterDetailJson } from "@/lib/recruiters/types";

export default function RecruiterTable({
  recruiters,
  onEdit,
  onDelete,
}: {
  recruiters: RecruiterDetailJson[];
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

  return (
    <div className="jt-card hidden overflow-x-auto md:block">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-app-line/60 bg-app-soft/40 text-xs uppercase tracking-wider text-zinc-400">
          <tr>
            <th className="px-4 py-3 font-medium">Recruiter</th>
            <th className="px-4 py-3 font-medium">Company</th>
            <th className="px-4 py-3 font-medium">Emails</th>
            <th className="px-4 py-3 font-medium">Phones</th>
            <th className="px-4 py-3 font-medium">Notes</th>
            <th className="px-4 py-3 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-app-line/30">
          {recruiters.map((r) => {
            const initials = r.name
              .split(" ")
              .map((w) => w[0])
              .slice(0, 2)
              .join("")
              .toUpperCase();

            return (
              <tr key={r.id} className="transition-colors hover:bg-app-soft/20">
                {/* Recruiter Name & Avatar */}
                <td className="px-4 py-3 align-top">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-app-soft font-bold text-app-accent text-xs border border-app-line">
                      {initials}
                    </div>
                    <span className="font-semibold text-white">{r.name}</span>
                  </div>
                </td>

                {/* Company */}
                <td className="px-4 py-3 align-top">
                  <div className="inline-flex items-center gap-1.5 text-zinc-300">
                    <Building2 size={14} className="text-app-accent shrink-0" />
                    <span>{r.company}</span>
                  </div>
                </td>

                {/* Emails (string[]) */}
                <td className="px-4 py-3 align-top">
                  {r.email && r.email.length > 0 ? (
                    <div className="flex flex-col gap-1">
                      {r.email.map((em) => (
                        <div key={em} className="inline-flex items-center gap-1 text-xs text-zinc-300">
                          <Mail size={12} className="text-zinc-500 shrink-0" />
                          <a href={`mailto:${em}`} className="hover:text-app-accent hover:underline">
                            {em}
                          </a>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(em, "email")}
                            className="text-zinc-500 hover:text-white cursor-pointer ml-0.5"
                            title="Copy email"
                          >
                            {copiedText === em ? <Check size={11} className="text-green-400" /> : <Copy size={11} />}
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="text-xs text-zinc-500">—</span>
                  )}
                </td>

                {/* Phones (number[]) */}
                <td className="px-4 py-3 align-top">
                  {r.phone && r.phone.length > 0 ? (
                    <div className="flex flex-col gap-1">
                      {r.phone.map((ph) => {
                        const str = String(ph);
                        return (
                          <div key={str} className="inline-flex items-center gap-1 text-xs text-zinc-300">
                            <Phone size={12} className="text-zinc-500 shrink-0" />
                            <a href={`tel:${str}`} className="hover:text-app-accent hover:underline">
                              {str}
                            </a>
                            <button
                              type="button"
                              onClick={() => copyToClipboard(str, "phone")}
                              className="text-zinc-500 hover:text-white cursor-pointer ml-0.5"
                              title="Copy phone"
                            >
                              {copiedText === str ? <Check size={11} className="text-green-400" /> : <Copy size={11} />}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <span className="text-xs text-zinc-500">—</span>
                  )}
                </td>

                {/* Notes */}
                <td className="px-4 py-3 align-top max-w-[200px]">
                  {r.notes ? (
                    <p className="truncate text-xs text-zinc-400" title={r.notes}>
                      {r.notes}
                    </p>
                  ) : (
                    <span className="text-xs text-zinc-500">—</span>
                  )}
                </td>

                {/* Actions */}
                <td className="px-4 py-3 align-top">
                  <div className="flex flex-col items-end">
                    <button
                      type="button"
                      onClick={() => onEdit(r)}
                      className="jt-button-secondary cursor-pointer text-xs"
                      title="Edit recruiter"
                    >
                      <Pencil size={13} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
