import { DAY_MS, FOLLOW_UP_AFTER_DAYS } from "@/lib/jobs/settings";
import type { JobJson } from "@/lib/jobs/serialize";

/** "2026-11-14" -> "14 Nov" (adds the year when it isn't the current year). */
export function formatIsoDate(iso: string, now: Date = new Date()): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", timeZone: "UTC" };
  if (y !== now.getUTCFullYear()) options.year = "numeric";
  return new Intl.DateTimeFormat(undefined, options).format(date);
}

/** Mirrors the server's follow-up rule (src/lib/jobs/stats.ts) so the table can flag rows client-side. */
export function needsFollowUp(
  job: Pick<JobJson, "status" | "last_status_change_at" | "followed_up_at">,
  now: number = Date.now()
): boolean {
  if (job.status !== "applied") return false;
  if (job.followed_up_at != null) return false;
  return now - job.last_status_change_at >= FOLLOW_UP_AFTER_DAYS * DAY_MS;
}
