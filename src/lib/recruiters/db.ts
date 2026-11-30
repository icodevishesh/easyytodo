import { getDb } from "@/lib/mongodb";
import { ApiError, notFound } from "@/lib/api-error";
import { logEvent } from "@/lib/logger";
import {
  type RecruiterDetail,
  type CreateRecruiterInput,
  type PatchRecruiterInput,
  type ListRecruitersQuery,
} from "./types";

const COLLECTION_NAME = "recruiter_details";
const NOT_DELETED = { deletedAt: null };

function docToRecruiter(doc: any): RecruiterDetail {
  return {
    id: doc._id,
    name: doc.name,
    company: doc.company,
    email: Array.isArray(doc.email) ? doc.email : [],
    phone: Array.isArray(doc.phone) ? doc.phone : [],
    notes: doc.notes ?? null,
    createdBy: doc.createdBy ?? doc.userId ?? null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    deletedAt: doc.deletedAt ?? null,
  };
}

/**
 * Lists all recruiter details across the system, with optional search query across name and company.
 * Note: recruiter_details is a shared global directory not scoped by userId.
 */
export async function listRecruiters(
  query: ListRecruitersQuery = { limit: 100 }
): Promise<{ recruiters: RecruiterDetail[]; count: number }> {
  const db = await getDb();
  const filter: any = { ...NOT_DELETED };

  if (query.q) {
    const escaped = query.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    filter.$or = [
      { name: regex },
      { company: regex },
    ];
  }

  const limit = Math.min(query.limit ?? 100, 200);

  const [docs, totalCount] = await Promise.all([
    db
      .collection(COLLECTION_NAME)
      .find(filter)
      .sort({ updatedAt: -1, createdAt: -1 })
      .limit(limit)
      .toArray(),
    db.collection(COLLECTION_NAME).countDocuments(NOT_DELETED),
  ]);

  return {
    recruiters: docs.map(docToRecruiter),
    count: totalCount,
  };
}

/**
 * Retrieves a single recruiter by ID (globally accessible).
 */
export async function getRecruiterById(id: string): Promise<RecruiterDetail | null> {
  const db = await getDb();
  const doc = await db.collection(COLLECTION_NAME).findOne({ _id: id, ...NOT_DELETED });
  return doc ? docToRecruiter(doc) : null;
}

/**
 * Creates a new recruiter detail record.
 * Creation requires an authenticated user (creatorUserId), but the record is stored globally.
 */
export async function createRecruiter(
  creatorUserId: string,
  input: CreateRecruiterInput
): Promise<RecruiterDetail> {
  const db = await getDb();
  const now = Date.now();
  const id = crypto.randomUUID();

  const doc = {
    _id: id,
    name: input.name.trim(),
    company: input.company.trim(),
    email: input.email,
    phone: input.phone,
    notes: input.notes?.trim() || null,
    createdBy: creatorUserId,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };

  await db.collection(COLLECTION_NAME).insertOne(doc);

  void logEvent({
    level: "info",
    scope: "recruiters.create",
    message: `Created recruiter detail for ${input.name} (${input.company}) by user ${creatorUserId}`,
    userId: creatorUserId,
    meta: { recruiterId: id, company: input.company },
  });

  return docToRecruiter(doc);
}

/**
 * Updates an existing recruiter record.
 */
export async function updateRecruiter(
  id: string,
  patch: PatchRecruiterInput,
  modifierUserId?: string
): Promise<RecruiterDetail> {
  const db = await getDb();
  const existing = await getRecruiterById(id);
  if (!existing) throw notFound("Recruiter not found");

  const now = Date.now();
  const setDoc: any = { updatedAt: now };
  if (patch.name !== undefined) setDoc.name = patch.name.trim();
  if (patch.company !== undefined) setDoc.company = patch.company.trim();
  if (patch.email !== undefined) setDoc.email = patch.email;
  if (patch.phone !== undefined) setDoc.phone = patch.phone;
  if (patch.notes !== undefined) setDoc.notes = patch.notes ? patch.notes.trim() : null;

  await db.collection(COLLECTION_NAME).updateOne(
    { _id: id, ...NOT_DELETED },
    { $set: setDoc }
  );

  const updated = await getRecruiterById(id);
  if (!updated) throw notFound("Recruiter not found");

  void logEvent({
    level: "info",
    scope: "recruiters.update",
    message: `Updated recruiter ${id}`,
    userId: modifierUserId,
    meta: { recruiterId: id },
  });

  return updated;
}

/**
 * Soft deletes a recruiter record.
 */
export async function deleteRecruiter(id: string, modifierUserId?: string): Promise<RecruiterDetail> {
  const db = await getDb();
  const existing = await getRecruiterById(id);
  if (!existing) throw notFound("Recruiter not found");

  const now = Date.now();
  await db.collection(COLLECTION_NAME).updateOne(
    { _id: id, ...NOT_DELETED },
    { $set: { deletedAt: now, updatedAt: now } }
  );

  void logEvent({
    level: "info",
    scope: "recruiters.delete",
    message: `Deleted recruiter ${id}`,
    userId: modifierUserId,
    meta: { recruiterId: id },
  });

  return existing;
}
