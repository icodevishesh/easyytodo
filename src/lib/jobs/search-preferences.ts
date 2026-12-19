import { getDb } from "@/lib/mongodb";
import type { SearchPreferences } from "./search-types";
import { DEFAULT_PREFERENCES } from "./search-types";

const COLLECTION = "jobSearchPreferences";

/** Returns the user's saved search preferences, or null if they've never saved any. */
export async function getSearchPreferences(userId: string): Promise<SearchPreferences | null> {
  const db = await getDb();
  const doc = await db.collection(COLLECTION).findOne({ _id: userId });
  if (!doc) return null;
  return {
    queries: doc.queries ?? DEFAULT_PREFERENCES.queries,
    locations: doc.locations ?? DEFAULT_PREFERENCES.locations,
    country: doc.country ?? DEFAULT_PREFERENCES.country,
    postedWithin: doc.postedWithin ?? DEFAULT_PREFERENCES.postedWithin,
    maxJobsPerSearch: doc.maxJobsPerSearch ?? DEFAULT_PREFERENCES.maxJobsPerSearch,
  };
}

/** Upserts the user's search preferences (one document per user). */
export async function saveSearchPreferences(userId: string, prefs: SearchPreferences): Promise<SearchPreferences> {
  const db = await getDb();
  await db
    .collection(COLLECTION)
    .updateOne({ _id: userId }, { $set: { ...prefs, updatedAt: Date.now() } }, { upsert: true });
  return prefs;
}
