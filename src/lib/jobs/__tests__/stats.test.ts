import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeDb } from "./fake-mongo";
import { DAY_MS, FOLLOW_UP_AFTER_DAYS } from "../settings";

const { getDbMock } = vi.hoisted(() => ({ getDbMock: vi.fn() }));
vi.mock("@/lib/mongodb", () => ({ getDb: getDbMock }));
vi.mock("@/lib/queue/extraction-queue", () => ({ enqueueExtraction: vi.fn() }));

const { createJobManual, updateJob } = await import("../db");
const { computeStats } = await import("../stats");

let fakeDb: Awaited<ReturnType<typeof createFakeDb>>;
const USER = "user-a";

beforeEach(async () => {
  fakeDb = await createFakeDb();
  getDbMock.mockResolvedValue(fakeDb);
});

describe("computeStats", () => {
  it("computes rejected/no_response percentages against total_applied", async () => {
    await createJobManual(USER, { company: "A", role: "R1", status: "applied" });
    await createJobManual(USER, { company: "B", role: "R2", status: "rejected" });
    await createJobManual(USER, { company: "C", role: "R3", status: "rejected" });
    await createJobManual(USER, { company: "D", role: "R4", status: "no_response" });

    const stats = await computeStats(USER);
    expect(stats.total_applied).toBe(4);
    expect(stats.rejected).toBe(2);
    expect(stats.rejected_pct).toBe(50);
    expect(stats.no_response).toBe(1);
    expect(stats.no_response_pct).toBe(25);
  });

  it("returns zero percentages when there are no applications yet", async () => {
    const stats = await computeStats(USER);
    expect(stats.total_applied).toBe(0);
    expect(stats.rejected_pct).toBe(0);
    expect(stats.no_response_pct).toBe(0);
  });

  it("surfaces the nearest future offer deadline via next_step_at", async () => {
    const soon = await createJobManual(USER, { company: "A", role: "R1", status: "offered" });
    const later = await createJobManual(USER, { company: "B", role: "R2", status: "offered" });
    const past = await createJobManual(USER, { company: "C", role: "R3", status: "offered" });

    await updateJob(USER, soon.id, { next_step_at: Date.now() + 2 * DAY_MS });
    await updateJob(USER, later.id, { next_step_at: Date.now() + 10 * DAY_MS });
    await updateJob(USER, past.id, { next_step_at: Date.now() - DAY_MS });

    const stats = await computeStats(USER);
    const expected = new Date(Date.now() + 2 * DAY_MS).toISOString().slice(0, 10);
    expect(stats.nearest_offer_deadline).toBe(expected);
  });

  it("counts jobs needing follow-up: applied, unchanged for 10+ days, not yet followed up", async () => {
    const stale = await createJobManual(USER, { company: "A", role: "R1", status: "applied" });
    await createJobManual(USER, { company: "B", role: "R2", status: "applied" }); // fresh, not due

    await fakeDb.collection("jobs").updateOne(
      { _id: stale.id },
      { $set: { lastStatusChangeAt: Date.now() - (FOLLOW_UP_AFTER_DAYS + 1) * DAY_MS } }
    );

    const stats = await computeStats(USER);
    expect(stats.followups_due).toBe(1);
  });
});
