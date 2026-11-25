import { Worker, type Job } from "bullmq";
import { runExtraction } from "@/lib/extraction/pipeline";
import { logEvent } from "@/lib/logger";
import { EXTRACTION_QUEUE_NAME, type ExtractionJobData } from "./extraction-queue";
import { getRedis } from "./redis";

const worker = new Worker<ExtractionJobData>(
  EXTRACTION_QUEUE_NAME,
  async (job: Job<ExtractionJobData>) => {
    await runExtraction(job.data.userId, job.data.jobId);
  },
  { connection: getRedis(), concurrency: 3 }
);

worker.on("completed", (job) => {
  console.log(`[worker] completed (jobId=${job.data.jobId})`);
});

worker.on("failed", (job, err) => {
  void logEvent({
    level: "error",
    scope: "extraction.worker",
    message: `Extraction job failed after retries: ${err.message}`,
    userId: job?.data.userId,
    meta: { jobId: job?.data.jobId, attemptsMade: job?.attemptsMade },
  });
});

console.log(`[worker] extraction worker started, queue="${EXTRACTION_QUEUE_NAME}"`);
