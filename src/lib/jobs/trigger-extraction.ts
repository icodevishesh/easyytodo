import { after } from "next/server";
import { enqueueExtraction } from "@/lib/queue/extraction-queue";
import { logEvent } from "@/lib/logger";

/**
 * Kicks off extraction for a job created/retried from a link.
 *
 * Two modes, chosen by the `EXTRACTION_MODE` env var:
 *
 *  - "inline" (default): run the pipeline with `after()`, so it executes after the
 *    HTTP response is sent — within the same (serverless) invocation. This is what
 *    makes extraction work on Netlify/Vercel, where the standalone BullMQ worker
 *    (`npm run worker`) isn't running to drain the queue.
 *  - "queue": enqueue a BullMQ job for the standalone worker to process. Use this
 *    when you run a long-lived worker process (e.g. a VPS / container deployment).
 *
 * `next/server`'s `after` is only imported here (a route-only module), never from the
 * worker, so the standalone worker process never pulls in the Next.js runtime.
 */
export async function triggerExtraction(userId: string, jobId: string): Promise<void> {
  const mode = process.env.EXTRACTION_MODE ?? "inline";

  if (mode === "queue") {
    await enqueueExtraction(userId, jobId);
    return;
  }

  // Imported lazily so the (heavy) extraction pipeline is only loaded in inline mode.
  const { runExtraction } = await import("@/lib/extraction/pipeline");
  after(async () => {
    try {
      await runExtraction(userId, jobId);
    } catch (err) {
      void logEvent({
        level: "error",
        scope: "extraction.inline",
        message: `Inline extraction failed: ${err instanceof Error ? err.message : "unknown error"}`,
        userId,
        meta: { jobId },
      });
    }
  });
}
