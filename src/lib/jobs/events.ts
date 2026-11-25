import { getDb } from "@/lib/mongodb";
import type { JobEvent, JobEventType } from "./types";

export async function recordJobEvent(
  userId: string,
  jobId: string,
  type: JobEventType,
  fromValue?: string | null,
  toValue?: string | null
): Promise<void> {
  const db = await getDb();
  const event: Omit<JobEvent, "id"> & { _id: string } = {
    _id: crypto.randomUUID(),
    jobId,
    userId,
    type,
    fromValue: fromValue ?? null,
    toValue: toValue ?? null,
    createdAt: Date.now(),
  };
  await db.collection("job_events").insertOne(event);
}
