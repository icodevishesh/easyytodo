import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeDb } from "./fake-mongo";

const { getDbMock } = vi.hoisted(() => ({ getDbMock: vi.fn() }));
vi.mock("@/lib/mongodb", () => ({ getDb: getDbMock }));
vi.mock("@/lib/queue/extraction-queue", () => ({ enqueueExtraction: vi.fn() }));

const {
  createJobManual,
  createJobFromLink,
  markFollowedUp,
  getJobById,
  listJobs,
  updateJob,
  softDeleteJob,
  restoreJob,
  computeCounts,
} = await import("../db");

let fakeDb: Awaited<ReturnType<typeof createFakeDb>>;

beforeEach(async () => {
  fakeDb = await createFakeDb();
  getDbMock.mockResolvedValue(fakeDb);
});

const USER_A = "user-a";
const USER_B = "user-b";

describe("createJobManual", () => {
  it("creates a job scoped to the user with sensible defaults", async () => {
    const job = await createJobManual(USER_A, { company: "Acme", role: "Engineer" });

    expect(job.userId).toBe(USER_A);
    expect(job.status).toBe("applied");
    expect(job.extractionState).toBe("done");
    expect(job.fieldConfidence).toEqual({ company: 1, role: 1 });

    const events = fakeDb.collection("job_events").all();
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ jobId: job.id, type: "created", toValue: "applied" });
  });

  it("rejects a second job with the same link for the same user", async () => {
    await createJobManual(USER_A, { company: "Acme", role: "Engineer", url: "https://acme.com/careers/1" });

    await expect(
      createJobManual(USER_A, { company: "Acme", role: "Engineer (dup)", url: "https://acme.com/careers/1/" })
    ).rejects.toMatchObject({ status: 409, code: "duplicate" });
  });

  it("allows two different users to save the same link", async () => {
    await createJobManual(USER_A, { company: "Acme", role: "Engineer", url: "https://acme.com/careers/1" });
    await expect(
      createJobManual(USER_B, { company: "Acme", role: "Engineer", url: "https://acme.com/careers/1" })
    ).resolves.toBeDefined();
  });
});

describe("user scoping", () => {
  it("never returns another user's job", async () => {
    const job = await createJobManual(USER_A, { company: "Acme", role: "Engineer" });
    await expect(getJobById(USER_B, job.id)).resolves.toBeNull();
  });

  it("never updates or deletes another user's job", async () => {
    const job = await createJobManual(USER_A, { company: "Acme", role: "Engineer" });
    await expect(updateJob(USER_B, job.id, { status: "rejected" })).rejects.toMatchObject({ status: 404 });
    await expect(softDeleteJob(USER_B, job.id)).rejects.toMatchObject({ status: 404 });
  });
});

describe("updateJob", () => {
  it("records a status_changed event and bumps last_status_change_at", async () => {
    const job = await createJobManual(USER_A, { company: "Acme", role: "Engineer" });
    const updated = await updateJob(USER_A, job.id, { status: "interview" });

    expect(updated.status).toBe("interview");
    expect(updated.lastStatusChangeAt).toBeGreaterThanOrEqual(job.lastStatusChangeAt);

    const events = fakeDb.collection("job_events").all();
    expect(events.at(-1)).toMatchObject({ type: "status_changed", fromValue: "applied", toValue: "interview" });
  });

  it("pins a field's confidence to 1 once the user edits it", async () => {
    await fakeDb.collection("jobs").insertOne({
      _id: "pending-job",
      userId: USER_A,
      company: "Acme (unverified)",
      role: "Engineer",
      status: "applied",
      appliedAt: "2026-11-01",
      source: "link",
      extractionState: "pending",
      fieldConfidence: { company: 0.4, role: 0.9 },
      lastStatusChangeAt: Date.now(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });

    const updated = await updateJob(USER_A, "pending-job", { company: "Acme Inc" });
    expect(updated.company).toBe("Acme Inc");
    expect(updated.fieldConfidence.company).toBe(1);
    expect(updated.fieldConfidence.role).toBe(0.9);
  });

  it("rejects a patch that duplicates another live job's link", async () => {
    await createJobManual(USER_A, { company: "Acme", role: "Engineer", url: "https://acme.com/careers/1" });
    const other = await createJobManual(USER_A, { company: "Globex", role: "PM" });

    await expect(updateJob(USER_A, other.id, { url: "https://acme.com/careers/1" })).rejects.toMatchObject({
      status: 409,
    });
  });
});

describe("delete and restore", () => {
  it("soft deletes, hides the job, then restores it", async () => {
    const job = await createJobManual(USER_A, { company: "Acme", role: "Engineer" });

    const deleted = await softDeleteJob(USER_A, job.id);
    expect(deleted.deletedAt).not.toBeNull();
    await expect(getJobById(USER_A, job.id)).resolves.toBeNull();

    const restored = await restoreJob(USER_A, job.id);
    expect(restored.deletedAt).toBeNull();
    await expect(getJobById(USER_A, job.id)).resolves.toMatchObject({ id: job.id });

    const events = fakeDb.collection("job_events").all().map((e) => e.type);
    expect(events).toEqual(["created", "deleted", "restored"]);
  });

  it("blocks restore if a live duplicate now exists for the same link", async () => {
    const job = await createJobManual(USER_A, { company: "Acme", role: "Engineer", url: "https://acme.com/careers/1" });
    await softDeleteJob(USER_A, job.id);
    await createJobManual(USER_A, { company: "Acme", role: "Engineer (reposted)", url: "https://acme.com/careers/1" });

    await expect(restoreJob(USER_A, job.id)).rejects.toMatchObject({ status: 409 });
  });
});

describe("counts and listing", () => {
  it("excludes status 'saved' and deleted jobs from the 'all' count", async () => {
    await createJobManual(USER_A, { company: "A", role: "R1", status: "applied" });
    await createJobManual(USER_A, { company: "B", role: "R2", status: "interview" });
    await createJobManual(USER_A, { company: "C", role: "R3", status: "offered" });
    await createJobManual(USER_A, { company: "D", role: "R4", status: "rejected" });
    await createJobManual(USER_A, { company: "E", role: "R5", status: "no_response" });
    await createJobManual(USER_A, { company: "F", role: "R6", status: "saved" });
    const deleted = await createJobManual(USER_A, { company: "G", role: "R7", status: "applied" });
    await softDeleteJob(USER_A, deleted.id);

    const counts = await computeCounts(USER_A);
    expect(counts).toEqual({ all: 5, active: 2, offered: 1, rejected: 1, no_response: 1 });
  });

  it("filters by search term across company and role, case-insensitively", async () => {
    await createJobManual(USER_A, { company: "Acme Corp", role: "Backend Engineer" });
    await createJobManual(USER_A, { company: "Globex", role: "Frontend Engineer" });

    const { jobs } = await listJobs(USER_A, { status: "all", sort: "applied_at_desc", limit: 50, q: "acme" });
    expect(jobs).toHaveLength(1);
    expect(jobs[0].company).toBe("Acme Corp");
  });

  it("never lists another user's jobs", async () => {
    await createJobManual(USER_A, { company: "Acme", role: "Engineer" });
    const { jobs, counts } = await listJobs(USER_B, { status: "all", sort: "applied_at_desc", limit: 50 });
    expect(jobs).toHaveLength(0);
    expect(counts.all).toBe(0);
  });
});

describe("createJobFromLink", () => {
  it("creates a pending row immediately, detecting the job site from the host", async () => {
    const { job, duplicate } = await createJobFromLink(USER_A, { url: "https://www.linkedin.com/jobs/view/123" });

    expect(duplicate).toBe(false);
    expect(job.extractionState).toBe("pending");
    expect(job.company).toBeNull();
    expect(job.jobSite).toBe("LinkedIn");
    expect(job.source).toBe("link");
  });

  it("returns the existing job with duplicate: true instead of creating a second row", async () => {
    const { job: first } = await createJobFromLink(USER_A, { url: "https://acme.com/careers/9" });
    const { job: second, duplicate } = await createJobFromLink(USER_A, { url: "https://acme.com/careers/9/" });

    expect(duplicate).toBe(true);
    expect(second.id).toBe(first.id);

    const { jobs } = await listJobs(USER_A, { status: "all", sort: "applied_at_desc", limit: 50 });
    expect(jobs).toHaveLength(1);
  });
});

describe("markFollowedUp", () => {
  it("sets followed_up_at and records an event", async () => {
    const job = await createJobManual(USER_A, { company: "Acme", role: "Engineer" });
    const updated = await markFollowedUp(USER_A, job.id);

    expect(updated.followedUpAt).not.toBeNull();
    const events = fakeDb.collection("job_events").all().map((e) => e.type);
    expect(events).toEqual(["created", "followed_up"]);
  });

  it("never marks another user's job as followed up", async () => {
    const job = await createJobManual(USER_A, { company: "Acme", role: "Engineer" });
    await expect(markFollowedUp(USER_B, job.id)).rejects.toMatchObject({ status: 404 });
  });
});
