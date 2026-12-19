import { z } from "zod";

/**
 * Shared types for the Job Search (Apify Google Jobs) feature.
 * Kept free of server-only imports so both route handlers and client components can use it.
 */

/** A single scraped job, normalized down to the fields we actually show in the table. */
export interface ScrapedJob {
  id: string;
  title: string | null;
  company: string | null;
  location: string | null;
  /** The listing source, e.g. "via LinkedIn". */
  via: string | null;
  /** Human text, e.g. "3 days ago". */
  postedAt: string | null;
  salary: string | null;
  /** Employment type, e.g. "Full-time". */
  scheduleType: string | null;
  /** Best available external link to apply / view the posting. */
  applyLink: string | null;
}

export const POSTED_WITHIN = ["any", "today", "3days", "week", "month"] as const;
export type PostedWithin = (typeof POSTED_WITHIN)[number];

/**
 * Search inputs. Doubles as the saved-preferences shape so the user doesn't retype
 * the same queries every visit.
 */
export const searchPreferencesSchema = z.object({
  queries: z.array(z.string().trim().min(1)).min(1, "Add at least one role to search").max(20),
  locations: z.array(z.string().trim().min(1)).max(20),
  country: z.string().trim().min(2, "Use a country code like \"in\"").max(5),
  postedWithin: z.enum(POSTED_WITHIN).default("any"),
  maxJobsPerSearch: z.coerce.number().int().min(1).max(50).default(10),
});
export type SearchPreferences = z.infer<typeof searchPreferencesSchema>;

/** Sensible starting values, mirroring the example input the user provided. */
export const DEFAULT_PREFERENCES: SearchPreferences = {
  queries: ["React Developer, Full Stack Developer"],
  locations: ["Delhi, Noida, Gurgaon, Gurugram, Pune, Hyderabad", "Bangalore", "Remote"],
  country: "in",
  postedWithin: "any",
  maxJobsPerSearch: 10,
};
