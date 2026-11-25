import { Queue } from "bullmq";
import { getRedis } from "./redis";

export const EXTRACTION_QUEUE_NAME = "job-extraction";

export interface ExtractionJobData {
  userId: string;
  jobId: string;
}

let queue: Queue<ExtractionJobData> | null = null;

function getQueue(): Queue<ExtractionJobData> {
  if (!queue) {
    queue = new Queue<ExtractionJobData>(EXTRACTION_QUEUE_NAME, { connection: getRedis() });
  }
  return queue;
}

/** Enqueues a background extraction job. Processed by the separate worker (src/lib/queue/worker.ts). */
export async function enqueueExtraction(userId: string, jobId: string): Promise<void> {
  await getQueue().add(
    "extract",
    { userId, jobId },
    {
      attempts: 2,
      backoff: { type: "exponential", delay: 2000 },
      removeOnComplete: { age: 3600 },
      removeOnFail: { age: 86400 },
    }
  );
}
