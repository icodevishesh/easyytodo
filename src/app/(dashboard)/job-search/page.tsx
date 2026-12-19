"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, Save, Loader2, SlidersHorizontal } from "lucide-react";
import toast from "react-hot-toast";
import { roboto } from "../fonts";
import {
  DEFAULT_PREFERENCES,
  POSTED_WITHIN,
  type PostedWithin,
  type ScrapedJob,
  type SearchPreferences,
} from "@/lib/jobs/search-types";
import * as api from "./lib/api-client";
import { ApiClientError } from "./lib/api-client";
import ResultsTable from "./components/ResultsTable";

const POSTED_LABELS: Record<PostedWithin, string> = {
  any: "Any time",
  today: "Today",
  "3days": "Last 3 days",
  week: "Last week",
  month: "Last month",
};

function errorMessage(e: unknown): string {
  if (e instanceof ApiClientError || e instanceof Error) return e.message;
  return "Something went wrong";
}

/** Textarea text (one entry per line) <-> string[]. */
function linesToArray(text: string): string[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
}

export default function JobSearchPage() {
  const [queriesText, setQueriesText] = useState(DEFAULT_PREFERENCES.queries.join("\n"));
  const [locationsText, setLocationsText] = useState(DEFAULT_PREFERENCES.locations.join("\n"));
  const [country, setCountry] = useState(DEFAULT_PREFERENCES.country);
  const [postedWithin, setPostedWithin] = useState<PostedWithin>(DEFAULT_PREFERENCES.postedWithin);
  const [maxJobsPerSearch, setMaxJobsPerSearch] = useState(DEFAULT_PREFERENCES.maxJobsPerSearch);

  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [results, setResults] = useState<ScrapedJob[] | null>(null);

  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());
  const [applyingId, setApplyingId] = useState<string | null>(null);

  // Prefill from saved preferences on mount.
  useEffect(() => {
    api
      .getPreferences()
      .then(({ preferences }) => {
        if (!preferences) return;
        setQueriesText(preferences.queries.join("\n"));
        setLocationsText(preferences.locations.join("\n"));
        setCountry(preferences.country);
        setPostedWithin(preferences.postedWithin);
        setMaxJobsPerSearch(preferences.maxJobsPerSearch);
      })
      .catch(() => {
        /* Fall back to defaults already in state. */
      });
  }, []);

  const currentPrefs = useMemo<SearchPreferences>(
    () => ({
      queries: linesToArray(queriesText),
      locations: linesToArray(locationsText),
      country: country.trim(),
      postedWithin,
      maxJobsPerSearch,
    }),
    [queriesText, locationsText, country, postedWithin, maxJobsPerSearch]
  );

  const handleSearch = useCallback(async () => {
    if (currentPrefs.queries.length === 0) {
      toast.error("Add at least one role to search for");
      return;
    }
    setSearching(true);
    setResults(null);
    try {
      const { jobs } = await api.scrapeJobs(currentPrefs);
      setResults(jobs);
      if (jobs.length === 0) toast("No jobs found — try broadening your search.");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSearching(false);
    }
  }, [currentPrefs]);

  const handleSavePreferences = useCallback(async () => {
    setSaving(true);
    try {
      await api.savePreferences(currentPrefs);
      toast.success("Preferences saved");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  }, [currentPrefs]);

  const handleApply = useCallback(async (job: ScrapedJob) => {
    // Open the source listing immediately (synchronously, so the browser doesn't block the popup).
    if (job.applyLink) window.open(job.applyLink, "_blank", "noopener,noreferrer");

    setApplyingId(job.id);
    try {
      await api.addToTracker({
        company: job.company || job.via || "Unknown company",
        role: job.title || "Unknown role",
        url: job.applyLink ?? undefined,
        job_site: job.via ?? undefined,
      });
      setAddedIds((prev) => new Set(prev).add(job.id));
      toast.success("Added to Job Tracker");
    } catch (e) {
      // A duplicate link means it's effectively already in the tracker — treat as success.
      if (e instanceof ApiClientError && e.status === 409) {
        setAddedIds((prev) => new Set(prev).add(job.id));
        toast("Already in your Job Tracker");
      } else {
        toast.error(errorMessage(e));
      }
    } finally {
      setApplyingId(null);
    }
  }, []);

  return (
    <div className={`${roboto.className} flex flex-1 flex-col gap-5 py-6`}>
      <p className="text-sm text-zinc-500">
        Search jobs across Google. Save your preferences once, then apply with one click — applied jobs land
        straight in your Job Tracker.
      </p>

      {/* ── Search form ─────────────────────────────────────── */}
      <div className="jt-card flex flex-col gap-4 p-5">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="jt-label" htmlFor="queries">
              Roles / queries <span className="font-normal text-zinc-500">(one per line)</span>
            </label>
            <textarea
              id="queries"
              className="jt-textarea min-h-24"
              value={queriesText}
              onChange={(e) => setQueriesText(e.target.value)}
              placeholder={"React Developer, Full Stack Developer"}
            />
          </div>
          <div>
            <label className="jt-label" htmlFor="locations">
              Locations <span className="font-normal text-zinc-500">(one per line)</span>
            </label>
            <textarea
              id="locations"
              className="jt-textarea min-h-24"
              value={locationsText}
              onChange={(e) => setLocationsText(e.target.value)}
              placeholder={"Delhi, Noida, Gurgaon\nBangalore\nRemote"}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="jt-label" htmlFor="country">
              Country code
            </label>
            <input
              id="country"
              className="jt-input"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="in"
            />
          </div>
          <div>
            <label className="jt-label" htmlFor="postedWithin">
              <SlidersHorizontal size={13} className="mb-0.5 mr-1 inline" /> Posted within
            </label>
            <select
              id="postedWithin"
              className="jt-select"
              value={postedWithin}
              onChange={(e) => setPostedWithin(e.target.value as PostedWithin)}
            >
              {POSTED_WITHIN.map((v) => (
                <option key={v} value={v}>
                  {POSTED_LABELS[v]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="jt-label" htmlFor="maxJobs">
              Max jobs / search
            </label>
            <input
              id="maxJobs"
              type="number"
              min={1}
              max={50}
              className="jt-input"
              value={maxJobsPerSearch}
              onChange={(e) => setMaxJobsPerSearch(Number(e.target.value) || 1)}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            className="jt-button-primary cursor-pointer"
            disabled={searching}
            onClick={handleSearch}
          >
            {searching ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
            {searching ? "Searching…" : "Search jobs"}
          </button>
          <button
            type="button"
            className="jt-button-secondary cursor-pointer"
            disabled={saving}
            onClick={handleSavePreferences}
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            Save preferences
          </button>
        </div>
      </div>

      {/* ── Results ─────────────────────────────────────────── */}
      {searching && (
        <div className="jt-card flex items-center justify-center gap-2 p-10 text-sm text-zinc-400">
          <Loader2 size={18} className="animate-spin" />
          Running the scraper — this can take a minute…
        </div>
      )}

      {!searching && results && results.length > 0 && (
        <ResultsTable jobs={results} addedIds={addedIds} applyingId={applyingId} onApply={handleApply} />
      )}

      {!searching && results && results.length === 0 && (
        <div className="empty-state">No jobs found. Try different roles, locations, or a wider date range.</div>
      )}
    </div>
  );
}
