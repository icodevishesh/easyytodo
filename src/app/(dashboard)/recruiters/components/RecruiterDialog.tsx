"use client";

import React, { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import Dialog from "@/app/(dashboard)/jobs/components/Dialog";
import { type RecruiterDetailJson } from "@/lib/recruiters/types";

export interface RecruiterFormValues {
  name: string;
  company: string;
  email: string[];
  phone: number[];
  notes?: string;
}

export default function RecruiterDialog({
  open,
  mode,
  recruiter,
  isSaving,
  onClose,
  onSave,
  onDelete,
}: {
  open: boolean;
  mode: "add" | "edit";
  recruiter: RecruiterDetailJson | null;
  isSaving: boolean;
  onClose: () => void;
  onSave: (values: RecruiterFormValues) => void;
  onDelete?: () => void;
}) {
  const [name, setName] = useState(recruiter?.name ?? "");
  const [company, setCompany] = useState(recruiter?.company ?? "");
  const [emails, setEmails] = useState<string[]>(
    recruiter?.email && recruiter.email.length > 0 ? recruiter.email : [""]
  );
  // Store raw strings in form state for easy editing, parse to numbers on save
  const [phoneInputs, setPhoneInputs] = useState<string[]>(
    recruiter?.phone && recruiter.phone.length > 0
      ? recruiter.phone.map(String)
      : [""]
  );
  const [notes, setNotes] = useState(recruiter?.notes ?? "");
  const [validationError, setValidationError] = useState<string | null>(null);

  const titleId = "recruiter-dialog-title";

  // Email list modifiers
  const handleEmailChange = (index: number, val: string) => {
    setEmails((prev) => {
      const next = [...prev];
      next[index] = val;
      return next;
    });
  };

  const addEmailField = () => {
    setEmails((prev) => [...prev, ""]);
  };

  const removeEmailField = (index: number) => {
    setEmails((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : [""]));
  };

  // Phone list modifiers
  const handlePhoneChange = (index: number, val: string) => {
    setPhoneInputs((prev) => {
      const next = [...prev];
      next[index] = val;
      return next;
    });
  };

  const addPhoneField = () => {
    setPhoneInputs((prev) => [...prev, ""]);
  };

  const removePhoneField = (index: number) => {
    setPhoneInputs((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : [""]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    const trimmedName = name.trim();
    const trimmedCompany = company.trim();

    if (!trimmedName) {
      setValidationError("Recruiter name is required.");
      return;
    }
    if (!trimmedCompany) {
      setValidationError("Company name is required.");
      return;
    }

    // Process emails: filter non-empty, validate format
    const cleanedEmails = emails
      .map((e) => e.trim())
      .filter((e) => e.length > 0);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    for (const em of cleanedEmails) {
      if (!emailRegex.test(em)) {
        setValidationError(`Invalid email address: "${em}"`);
        return;
      }
    }

    // Process phones: strip formatting, parse to number[]
    const cleanedPhones: number[] = [];
    for (const raw of phoneInputs) {
      const trimmed = raw.trim();
      if (!trimmed) continue;
      const digitsOnly = trimmed.replace(/\D/g, "");
      if (!digitsOnly) {
        setValidationError(`Invalid phone number: "${trimmed}"`);
        return;
      }
      const num = Number(digitsOnly);
      if (!Number.isFinite(num) || num <= 0) {
        setValidationError(`Invalid phone number: "${trimmed}"`);
        return;
      }
      cleanedPhones.push(num);
    }

    onSave({
      name: trimmedName,
      company: trimmedCompany,
      email: cleanedEmails,
      phone: cleanedPhones,
      notes: notes.trim() || undefined,
    });
  };

  return (
    <Dialog open={open} onClose={onClose} titleId={titleId}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center justify-between border-b border-app-line/40 pb-3">
          <h2 id={titleId} className="text-lg font-semibold text-white">
            {mode === "add" ? "Add Recruiter Contact" : "Edit Recruiter Contact"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-zinc-400 hover:text-white transition cursor-pointer"
            aria-label="Close dialog"
          >
            <X size={20} />
          </button>
        </div>

        {validationError && (
          <div className="rounded-md border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
            {validationError}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Recruiter Name */}
          <label className="block">
            <span className="jt-label">Name *</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sarah Jenkins"
              className="jt-input w-full"
            />
          </label>

          {/* Company */}
          <label className="block">
            <span className="jt-label">Company *</span>
            <input
              type="text"
              required
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="e.g. Stripe, Google, Meta"
              className="jt-input w-full"
            />
          </label>
        </div>

        {/* Emails (string[]) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="jt-label">Email Addresses</span>
            <button
              type="button"
              onClick={addEmailField}
              className="inline-flex items-center gap-1 text-xs text-app-accent hover:underline cursor-pointer"
            >
              <Plus size={13} />
              <span>Add Email</span>
            </button>
          </div>
          {emails.map((em, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="email"
                value={em}
                onChange={(e) => handleEmailChange(idx, e.target.value)}
                placeholder="recruiter@company.com"
                className="jt-input flex-1"
              />
              {emails.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeEmailField(idx)}
                  className="jt-button-ghost p-2 text-zinc-400 hover:text-red-400 cursor-pointer"
                  title="Remove email"
                  aria-label="Remove email"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Phone numbers (number[]) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="jt-label">Phone Numbers</span>
            <button
              type="button"
              onClick={addPhoneField}
              className="inline-flex items-center gap-1 text-xs text-app-accent hover:underline cursor-pointer"
            >
              <Plus size={13} />
              <span>Add Phone</span>
            </button>
          </div>
          {phoneInputs.map((ph, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="tel"
                value={ph}
                onChange={(e) => handlePhoneChange(idx, e.target.value)}
                placeholder="e.g. +1 (555) 019-2834 or 9876543210"
                className="jt-input flex-1"
              />
              {phoneInputs.length > 1 && (
                <button
                  type="button"
                  onClick={() => removePhoneField(idx)}
                  className="jt-button-ghost p-2 text-zinc-400 hover:text-red-400 cursor-pointer"
                  title="Remove phone"
                  aria-label="Remove phone"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          ))}
          <p className="text-[11px] text-zinc-500">Digits will be parsed and stored as numbers.</p>
        </div>

        {/* Notes */}
        <label className="block">
          <span className="jt-label">Notes (Optional)</span>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="e.g. Reached out on LinkedIn for Senior Frontend role"
            className="jt-textarea w-full"
          />
        </label>

        {/* Actions */}
        <div className="flex items-center justify-between border-t border-app-line/40 pt-4">
          <div>
            {mode === "edit" && onDelete && (
              <button
                type="button"
                onClick={onDelete}
                disabled={isSaving}
                className="jt-button-danger cursor-pointer text-xs"
              >
                Delete
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="jt-button-ghost cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="jt-button-primary cursor-pointer"
            >
              {isSaving ? "Saving..." : mode === "add" ? "Save Recruiter" : "Update Recruiter"}
            </button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}
