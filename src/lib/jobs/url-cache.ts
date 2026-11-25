import { getDb } from "@/lib/mongodb";
import type { ExtractionResult } from "./types";

const FRESH_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Caches extraction results by normalized URL to save LLM quota across users/re-adds.
 * Deliberately holds only the generic extracted fields — never userId, notes, or status.
 */
export async function getCachedExtraction(urlNormalized: string): Promise<ExtractionResult | null> {
  const db = await getDb();
  const doc = await db.collection("url_cache").findOne({ _id: urlNormalized });
  if (!doc) return null;
  if (Date.now() - doc.fetchedAt > FRESH_MS) return null;
  return doc.extracted;
}

export async function setCachedExtraction(urlNormalized: string, extracted: ExtractionResult): Promise<void> {
  const db = await getDb();
  await db
    .collection("url_cache")
    .updateOne({ _id: urlNormalized }, { $set: { extracted, fetchedAt: Date.now() } }, { upsert: true });
}
