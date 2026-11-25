import { getDb } from "@/lib/mongodb";

export type LogLevel = "info" | "warn" | "error";

export interface LogEntry {
  level: LogLevel;
  /** Dotted scope for filtering, e.g. "api.jobs.create", "extraction.fetch". */
  scope: string;
  message: string;
  meta?: Record<string, unknown>;
  userId?: string;
}

/**
 * Records an event both to the terminal (for local dev) and to the "logs" collection
 * (so it's visible from the in-app /logs page without terminal access). Never throws —
 * a logging failure must not break the request it's describing.
 */
export async function logEvent(entry: LogEntry): Promise<void> {
  const line = `[${entry.scope}] ${entry.message}`;
  if (entry.level === "error") console.error(line, entry.meta ?? "");
  else if (entry.level === "warn") console.warn(line, entry.meta ?? "");
  else console.log(line, entry.meta ?? "");

  try {
    const db = await getDb();
    await db.collection("logs").insertOne({
      _id: crypto.randomUUID(),
      level: entry.level,
      scope: entry.scope,
      message: entry.message,
      meta: entry.meta ?? null,
      userId: entry.userId ?? null,
      createdAt: Date.now(),
    });
  } catch (err) {
    console.error("Failed to persist log entry:", err);
  }
}
