import { getDb } from "@/lib/mongodb";
import { ApiError, conflict, notFound } from "@/lib/api-error";
import { logEvent } from "@/lib/logger";
import { enqueueExtraction } from "@/lib/queue/extraction-queue";
import { detectJobSite, normalizeUrl } from "./normalize-url";
import { recordJobEvent } from "./events";
import { todayIsoDate } from "./dates";
import { EXTRACTABLE_PATCH_FIELDS, EXTRACTABLE_RESULT_FIELDS, PATCH_FIELD_MAP } from "./types";
import type {
  CreateJobFromLinkInput,
  CreateJobManualInput,
  ExtractionResult,
  ExtractionState,
  Job,
  JobCounts,
  ListJobsQuery,
  PatchJobInput,
} from "./types";

const DUPLICATE_KEY_ERROR = 11000;

/**
 * "Not deleted" filter, as equality rather than $exists: false.
 * MongoDB partial index filterExpressions reject $exists: false (it compiles to $not,
 * which isn't a supported partial-index operator) — see src/lib/mongodb.ts. Using the
 * same equality shape everywhere keeps query filters consistent with the index definition.
 */
const NOT_DELETED = { deletedAt: null };

function jobFromDoc(doc: any): Job {
  return {
    id: doc._id,
    userId: doc.userId,
    url: doc.url ?? undefined,
    urlNormalized: doc.urlNormalized ?? undefined,
    company: doc.company ?? null,
    role: doc.role ?? null,
    location: doc.location ?? null,
    workMode: doc.workMode ?? null,
    employmentType: doc.employmentType ?? null,
    salaryText: doc.salaryText ?? null,
    status: doc.status,
    appliedAt: doc.appliedAt,
    source: doc.source,
    jobSite: doc.jobSite ?? null,
    nextStepText: doc.nextStepText ?? null,
    nextStepAt: doc.nextStepAt ?? null,
    notes: doc.notes ?? null,
    descriptionSnapshot: doc.descriptionSnapshot ?? null,
    extractionState: doc.extractionState,
    fieldConfidence: doc.fieldConfidence ?? {},
    lastStatusChangeAt: doc.lastStatusChangeAt,
    followedUpAt: doc.followedUpAt ?? null,
    deletedAt: doc.deletedAt ?? null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

function isDuplicateKeyError(err: unknown): boolean {
  return Boolean(err && typeof err === "object" && (err as { code?: number }).code === DUPLICATE_KEY_ERROR);
}

async function findLiveDuplicate(userId: string, urlNormalized: string, excludeId?: string) {
  const db = await getDb();
  return db.collection("jobs").findOne({
    userId,
    urlNormalized,
    ...NOT_DELETED,
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  });
}

export async function createJobManual(userId: string, input: CreateJobManualInput): Promise<Job> {
  const db = await getDb();
  const now = Date.now();
  const id = crypto.randomUUID();
  const status = input.status ?? "applied";

  let urlNormalized: string | undefined;
  if (input.url) {
    const normalized = normalizeUrl(input.url);
    if (!normalized) {
      throw new ApiError(400, "validation_error", "Invalid job link", { url: "Must be a valid http(s) URL" });
    }
    urlNormalized = normalized;
  }

  const doc = {
    _id: id,
    userId,
    url: input.url ?? null,
    urlNormalized: urlNormalized ?? null,
    company: input.company,
    role: input.role,
    location: null,
    workMode: null,
    employmentType: null,
    salaryText: null,
    status,
    appliedAt: input.applied_at ?? todayIsoDate(),
    source: "manual" as const,
    jobSite: input.job_site ?? null,
    nextStepText: input.next_step_text ?? null,
    nextStepAt: null,
    notes: input.notes ?? null,
    descriptionSnapshot: null,
    extractionState: "done" as const,
    fieldConfidence: { company: 1, role: 1 },
    lastStatusChangeAt: now,
    followedUpAt: null,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  };

  try {
    await db.collection("jobs").insertOne(doc);
  } catch (err) {
    if (isDuplicateKeyError(err)) {
      throw conflict("You already added a job with this link");
    }
    throw err;
  }

  await recordJobEvent(userId, id, "created", null, status);
  return jobFromDoc(doc);
}

/**
 * Creates a job from a pasted/shared link, deduped on url_normalized. The row is created
 * immediately with extraction_state "pending" so it's visible right away; a background
 * worker (Phase 3) fills in company/role/etc. and flips extraction_state to done/failed.
 */
export async function createJobFromLink(
  userId: string,
  input: CreateJobFromLinkInput
): Promise<{ job: Job; duplicate: boolean }> {
  const db = await getDb();
  const normalized = normalizeUrl(input.url);
  if (!normalized) {
    throw new ApiError(400, "validation_error", "Invalid job link", { url: "Must be a valid http(s) URL" });
  }

  const existing = await findLiveDuplicate(userId, normalized);
  if (existing) {
    void logEvent({
      level: "info",
      scope: "jobs.from_link",
      message: "Duplicate link, reusing existing job",
      userId,
      meta: { jobId: existing._id, urlNormalized: normalized },
    });
    return { job: jobFromDoc(existing), duplicate: true };
  }

  const now = Date.now();
  const id = crypto.randomUUID();
  const status = "applied" as const;
  const source = input.source ?? "link";

  const doc = {
    _id: id,
    userId,
    url: input.url,
    urlNormalized: normalized,
    company: null,
    role: null,
    location: null,
    workMode: null,
    employmentType: null,
    salaryText: null,
    status,
    appliedAt: todayIsoDate(),
    source,
    jobSite: detectJobSite(input.url),
    nextStepText: null,
    nextStepAt: null,
    notes: null,
    descriptionSnapshot: null,
    extractionState: "pending" as const,
    fieldConfidence: {},
    lastStatusChangeAt: now,
    followedUpAt: null,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  };

  try {
    await db.collection("jobs").insertOne(doc);
  } catch (err) {
    if (isDuplicateKeyError(err)) {
      // Another request created the same link between our check and this insert.
      const race = await findLiveDuplicate(userId, normalized);
      if (race) return { job: jobFromDoc(race), duplicate: true };
    }
    throw err;
  }

  await recordJobEvent(userId, id, "created", null, status);
  await enqueueExtraction(userId, id);
  void logEvent({
    level: "info",
    scope: "jobs.from_link",
    message: "Created job from link, queued for extraction",
    userId,
    meta: { jobId: id, url: input.url, jobSite: doc.jobSite },
  });
  return { job: jobFromDoc(doc), duplicate: false };
}

export async function markFollowedUp(userId: string, id: string): Promise<Job> {
  const existing = await getJobById(userId, id);
  if (!existing) throw notFound("Job not found");

  const db = await getDb();
  const now = Date.now();
  await db.collection("jobs").updateOne({ _id: id, userId, ...NOT_DELETED }, { $set: { followedUpAt: now, updatedAt: now } });
  await recordJobEvent(userId, id, "followed_up");

  const updated = await getJobById(userId, id);
  if (!updated) throw notFound("Job not found");
  return updated;
}

export async function retryExtraction(userId: string, id: string): Promise<Job> {
  const existing = await getJobById(userId, id);
  if (!existing) throw notFound("Job not found");
  if (!existing.url) {
    throw new ApiError(400, "validation_error", "This job has no link to re-extract from");
  }

  const db = await getDb();
  await db
    .collection("jobs")
    .updateOne({ _id: id, userId, ...NOT_DELETED }, { $set: { extractionState: "pending", updatedAt: Date.now() } });
  await enqueueExtraction(userId, id);

  const updated = await getJobById(userId, id);
  if (!updated) throw notFound("Job not found");
  return updated;
}

/**
 * Writes an extraction pipeline result onto a job. Never overwrites a field the user has
 * already edited (fieldConfidence === 1 for that field) — extraction only fills gaps.
 */
export async function applyExtractionResult(
  jobId: string,
  result: ExtractionResult,
  state: ExtractionState
): Promise<void> {
  const db = await getDb();
  const existing = await db.collection("jobs").findOne({ _id: jobId });
  if (!existing) return;

  const existingConfidence: Record<string, number> = existing.fieldConfidence ?? {};
  const set: Record<string, unknown> = { extractionState: state, updatedAt: Date.now() };

  for (const field of EXTRACTABLE_RESULT_FIELDS) {
    if (existingConfidence[field] === 1) continue; // user already edited this field
    const value = result[field];
    if (value === null || value === undefined) continue;
    set[field] = value;
    const confidence = result.fieldConfidence[field];
    if (confidence !== undefined) set[`fieldConfidence.${field}`] = confidence;
  }

  if (result.descriptionSnapshot) set.descriptionSnapshot = result.descriptionSnapshot;

  await db.collection("jobs").updateOne({ _id: jobId }, { $set: set });
}

export async function getJobById(userId: string, id: string, { includeDeleted = false } = {}): Promise<Job | null> {
  const db = await getDb();
  const filter: Record<string, unknown> = { _id: id, userId };
  if (!includeDeleted) filter.deletedAt = null;
  const doc = await db.collection("jobs").findOne(filter);
  return doc ? jobFromDoc(doc) : null;
}

export async function listJobs(
  userId: string,
  query: ListJobsQuery
): Promise<{ jobs: Job[]; nextCursor: string | null; counts: JobCounts }> {
  const db = await getDb();
  const filter: Record<string, unknown> = { userId, ...NOT_DELETED };

  if (query.status === "all") {
    filter.status = { $ne: "saved" };
  } else if (query.status === "active") {
    filter.status = { $in: ["applied", "interview"] };
  } else {
    filter.status = query.status;
  }

  if (query.q) {
    const escaped = query.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(escaped, "i");
    filter.$or = [{ company: pattern }, { role: pattern }];
  }

  if (query.cursor) {
    const cursor = decodeCursor(query.cursor);
    if (cursor) {
      filter.$and = [
        ...(Array.isArray(filter.$and) ? filter.$and : []),
        {
          $or: [
            { appliedAt: { $lt: cursor.appliedAt } },
            { appliedAt: cursor.appliedAt, createdAt: { $lt: cursor.createdAt } },
          ],
        },
      ];
    }
  }

  const docs = await db
    .collection("jobs")
    .find(filter)
    .sort({ appliedAt: -1, createdAt: -1 })
    .limit(query.limit + 1)
    .toArray();

  const hasMore = docs.length > query.limit;
  const page = hasMore ? docs.slice(0, query.limit) : docs;
  const jobs = page.map(jobFromDoc);
  const nextCursor = hasMore ? encodeCursor(page[page.length - 1]) : null;

  const counts = await computeCounts(userId);
  return { jobs, nextCursor, counts };
}

export async function computeCounts(userId: string): Promise<JobCounts> {
  const db = await getDb();
  const baseMatch = { userId, ...NOT_DELETED };
  const rows = await db
    .collection("jobs")
    .aggregate([{ $match: baseMatch }, { $group: { _id: "$status", count: { $sum: 1 } } }])
    .toArray();

  const byStatus: Record<string, number> = {};
  for (const row of rows) byStatus[row._id] = row.count;

  const offered = byStatus["offered"] ?? 0;
  const rejected = byStatus["rejected"] ?? 0;
  const no_response = byStatus["no_response"] ?? 0;
  const applied = byStatus["applied"] ?? 0;
  const interview = byStatus["interview"] ?? 0;

  return {
    all: offered + rejected + no_response + applied + interview,
    active: applied + interview,
    offered,
    rejected,
    no_response,
  };
}

export async function updateJob(userId: string, id: string, patch: PatchJobInput): Promise<Job> {
  const db = await getDb();
  const existing = await getJobById(userId, id);
  if (!existing) throw notFound("Job not found");

  const now = Date.now();
  const set: Record<string, unknown> = { updatedAt: now };
  const statusChanged = patch.status !== undefined && patch.status !== existing.status;

  for (const [key, value] of Object.entries(patch) as [keyof PatchJobInput, unknown][]) {
    if (key === "url") continue;
    if (value !== undefined) set[PATCH_FIELD_MAP[key]] = value;
  }

  if (patch.url !== undefined) {
    if (patch.url === null) {
      set.url = null;
      set.urlNormalized = null;
    } else {
      const normalized = normalizeUrl(patch.url);
      if (!normalized) {
        throw new ApiError(400, "validation_error", "Invalid job link", { url: "Must be a valid http(s) URL" });
      }
      if (normalized !== existing.urlNormalized) {
        const duplicate = await findLiveDuplicate(userId, normalized, id);
        if (duplicate) throw conflict("Another job already uses this link");
      }
      set.url = patch.url;
      set.urlNormalized = normalized;
    }
  }

  if (statusChanged) {
    set.lastStatusChangeAt = now;
  }

  for (const field of EXTRACTABLE_PATCH_FIELDS) {
    if (patch[field] !== undefined) {
      set[`fieldConfidence.${PATCH_FIELD_MAP[field]}`] = 1;
    }
  }

  await db.collection("jobs").updateOne({ _id: id, userId, ...NOT_DELETED }, { $set: set });

  if (statusChanged) {
    await recordJobEvent(userId, id, "status_changed", existing.status, patch.status ?? null);
  }

  const updated = await getJobById(userId, id);
  if (!updated) throw notFound("Job not found");
  return updated;
}

export async function softDeleteJob(userId: string, id: string): Promise<Job> {
  const db = await getDb();
  const existing = await getJobById(userId, id);
  if (!existing) throw notFound("Job not found");

  const now = Date.now();
  await db.collection("jobs").updateOne({ _id: id, userId }, { $set: { deletedAt: now, updatedAt: now } });
  await recordJobEvent(userId, id, "deleted");

  return { ...existing, deletedAt: now, updatedAt: now };
}

export async function restoreJob(userId: string, id: string): Promise<Job> {
  const existing = await getJobById(userId, id, { includeDeleted: true });
  if (!existing) throw notFound("Job not found");
  if (!existing.deletedAt) return existing;

  if (existing.urlNormalized) {
    const duplicate = await findLiveDuplicate(userId, existing.urlNormalized, id);
    if (duplicate) throw conflict("A live job with this link already exists");
  }

  const db = await getDb();
  const now = Date.now();
  await db.collection("jobs").updateOne({ _id: id, userId }, { $set: { updatedAt: now, deletedAt: null } });
  await recordJobEvent(userId, id, "restored");

  return { ...existing, deletedAt: null, updatedAt: now };
}

// ── Cursor encoding ───────────────────────────────────────────

function encodeCursor(doc: { appliedAt: string; createdAt: number }): string {
  return Buffer.from(`${doc.appliedAt}|${doc.createdAt}`, "utf8").toString("base64url");
}

function decodeCursor(cursor: string): { appliedAt: string; createdAt: number } | null {
  try {
    const [appliedAt, createdAt] = Buffer.from(cursor, "base64url").toString("utf8").split("|");
    if (!appliedAt || !createdAt) return null;
    return { appliedAt, createdAt: Number(createdAt) };
  } catch {
    return null;
  }
}
