import { getDb } from "@/lib/mongodb";
import { computeCounts } from "./db";
import { FOLLOW_UP_AFTER_DAYS, DAY_MS } from "./settings";
import type { Stats } from "./types";

function pct(count: number, total: number): number {
  return total > 0 ? Math.round((count / total) * 100) : 0;
}

export async function computeStats(userId: string): Promise<Stats> {
  const db = await getDb();
  const counts = await computeCounts(userId);

  const nearestOffer = await db
    .collection("jobs")
    .find({
      userId,
      deletedAt: null,
      status: "offered",
      nextStepAt: { $ne: null, $gte: Date.now() },
    })
    .sort({ nextStepAt: 1 })
    .limit(1)
    .toArray();

  const nearestDeadlineMs = nearestOffer[0]?.nextStepAt ?? null;

  const followupCutoff = Date.now() - FOLLOW_UP_AFTER_DAYS * DAY_MS;
  const followups_due = await db.collection("jobs").countDocuments({
    userId,
    deletedAt: null,
    status: "applied",
    followedUpAt: null,
    lastStatusChangeAt: { $lte: followupCutoff },
  });

  return {
    total_applied: counts.all,
    active: counts.active,
    rejected: counts.rejected,
    no_response: counts.no_response,
    offered: counts.offered,
    rejected_pct: pct(counts.rejected, counts.all),
    no_response_pct: pct(counts.no_response, counts.all),
    nearest_offer_deadline: nearestDeadlineMs ? new Date(nearestDeadlineMs).toISOString().slice(0, 10) : null,
    followups_due,
  };
}
