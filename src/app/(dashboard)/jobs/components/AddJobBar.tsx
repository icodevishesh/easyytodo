"use client";

import { useCallback, useState } from "react";
import { Link2, Smartphone } from "lucide-react";

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export default function AddJobBar({
  onAddLink,
  onAddManual,
  isSubmitting,
}: {
  onAddLink: (url: string) => Promise<void>;
  onAddManual: () => void;
  isSubmitting: boolean;
}) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = useCallback(
    async (rawUrl: string) => {
      const trimmed = rawUrl.trim();
      if (!trimmed) return;
      if (!isValidHttpUrl(trimmed)) {
        setError("Enter a valid job link (starting with http:// or https://)");
        return;
      }
      setError(null);
      try {
        await onAddLink(trimmed);
        setValue("");
      } catch {
        // Parent shows an error toast; leave the link in the box so the user can retry.
      }
    },
    [onAddLink]
  );

  return (
    <div className="jt-card p-5">
      <form
        className="flex flex-col gap-3 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          submit(value);
        }}
      >
        <label className="sr-only" htmlFor="job-link-input">
          Job link
        </label>
        <div className="relative flex-1">
          <Link2
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"
            aria-hidden
          />
          <input
            id="job-link-input"
            type="url"
            inputMode="url"
            className="jt-input pl-9"
            placeholder="Paste a job link, e.g. https://company.com/careers/..."
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              if (error) setError(null);
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "job-link-error" : undefined}
            disabled={isSubmitting}
          />
        </div>
        <div className="flex gap-2">
          <button type="submit" className="jt-button-primary cursor-pointer" disabled={isSubmitting}>
            Add job
          </button>
          <button
            type="button"
            className="jt-button-secondary cursor-pointer"
            onClick={onAddManual}
            disabled={isSubmitting}
          >
            Add manually
          </button>
        </div>
      </form>

      {error && (
        <p id="job-link-error" className="mt-2 text-sm text-red-400">
          {error}
        </p>
      )}

      <p className="mt-3 flex items-center gap-2 text-xs text-zinc-500">
        <Smartphone size={14} aria-hidden />
        Applying on your phone? Use Share on any job page and pick easyytodo.
      </p>
    </div>
  );
}
