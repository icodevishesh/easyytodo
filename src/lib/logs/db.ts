import { getDb } from "@/lib/mongodb";
import type { ListLogsQuery, LogRecord } from "./types";

function logFromDoc(doc: any): LogRecord {
  return {
    id: doc._id,
    level: doc.level,
    scope: doc.scope,
    message: doc.message,
    meta: doc.meta ?? null,
    userId: doc.userId ?? null,
    createdAt: doc.createdAt,
  };
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Logs with a userId show only to that user; logs with no userId (e.g. a background
 * worker not tied to a request) are visible to any signed-in user of this single-tenant app.
 */
export async function listLogs(userId: string, query: ListLogsQuery): Promise<LogRecord[]> {
  const db = await getDb();
  const and: Record<string, unknown>[] = [{ $or: [{ userId }, { userId: null }] }];

  if (query.level) and.push({ level: query.level });
  if (query.scope) and.push({ scope: { $regex: escapeRegExp(query.scope), $options: "i" } });
  if (query.q) {
    const pattern = { $regex: escapeRegExp(query.q), $options: "i" };
    and.push({ $or: [{ message: pattern }, { scope: pattern }] });
  }

  const docs = await db
    .collection("logs")
    .find({ $and: and })
    .sort({ createdAt: -1 })
    .limit(query.limit)
    .toArray();

  return docs.map(logFromDoc);
}
