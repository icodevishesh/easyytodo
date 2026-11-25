/**
 * Minimal in-memory stand-in for the MongoDB driver, covering only the operations
 * src/lib/jobs/{db,stats,events}.ts actually use. Lets Phase 1 behavior (dedup via
 * unique index, soft delete/restore, status-change events, per-user scoping, KPI
 * counts) be unit tested without a live MongoDB connection. Not a general-purpose
 * Mongo mock — extend deliberately if new query shapes are introduced.
 */

type Doc = Record<string, any>;

function matchesCondition(value: unknown, cond: unknown): boolean {
  if (cond instanceof RegExp) {
    return typeof value === "string" && cond.test(value);
  }
  if (cond !== null && typeof cond === "object" && !Array.isArray(cond)) {
    for (const [op, opVal] of Object.entries(cond as Doc)) {
      switch (op) {
        case "$exists":
          if (opVal === true && value === undefined) return false;
          if (opVal === false && value !== undefined) return false;
          break;
        case "$type":
          if (opVal === "string" && typeof value !== "string") return false;
          break;
        case "$ne":
          if (value === opVal) return false;
          break;
        case "$in":
          if (!(opVal as unknown[]).includes(value)) return false;
          break;
        case "$gte":
          if (!((value as number) >= (opVal as number))) return false;
          break;
        case "$lte":
          if (!((value as number) <= (opVal as number))) return false;
          break;
        case "$lt":
          if (!((value as number) < (opVal as number))) return false;
          break;
        default:
          throw new Error(`fake-mongo: unsupported operator ${op}`);
      }
    }
    return true;
  }
  // Mirrors real MongoDB: equality against null also matches a missing field.
  if (cond === null) return value === null || value === undefined;
  return value === cond;
}

function matchesFilter(doc: Doc, filter: Doc): boolean {
  for (const [key, cond] of Object.entries(filter)) {
    if (key === "$or") {
      if (!(cond as Doc[]).some((f) => matchesFilter(doc, f))) return false;
      continue;
    }
    if (key === "$and") {
      if (!(cond as Doc[]).every((f) => matchesFilter(doc, f))) return false;
      continue;
    }
    if (!matchesCondition(doc[key], cond)) return false;
  }
  return true;
}

function setPath(obj: Doc, path: string, value: unknown): void {
  const parts = path.split(".");
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    cur[parts[i]] = cur[parts[i]] ?? {};
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = value;
}

/**
 * Real MongoDB partial index filterExpressions only allow equality, $exists: true,
 * $gt/$gte/$lt/$lte, $type, and top-level $and — notably NOT $exists: false (it compiles
 * to an unsupported $not). This caught a real bug once (see src/lib/mongodb.ts); keep it
 * so a future partial index with the same mistake fails the test instead of silently
 * passing against a more permissive fake.
 */
function assertSupportedPartialFilter(expr: Doc): void {
  for (const [key, cond] of Object.entries(expr)) {
    if (key === "$and") {
      (cond as Doc[]).forEach(assertSupportedPartialFilter);
      continue;
    }
    if (cond !== null && typeof cond === "object" && !Array.isArray(cond)) {
      for (const [op, opVal] of Object.entries(cond as Doc)) {
        const allowed = ["$exists", "$gt", "$gte", "$lt", "$lte", "$type"];
        if (!allowed.includes(op) || (op === "$exists" && opVal !== true)) {
          throw new Error(
            `fake-mongo: partial index filter on "${key}" uses unsupported operator ${op}:${JSON.stringify(opVal)} ` +
              `(MongoDB partial filters reject $exists: false — use an equality check instead)`
          );
        }
      }
    }
  }
}

interface FakeIndex {
  keys: string[];
  unique: boolean;
  partialFilterExpression?: Doc;
}

export class FakeCollection {
  private docs = new Map<string, Doc>();
  private indexes: FakeIndex[] = [];

  async createIndex(keys: Record<string, unknown>, opts: { unique?: boolean; partialFilterExpression?: Doc } = {}) {
    if (opts.partialFilterExpression) assertSupportedPartialFilter(opts.partialFilterExpression);
    this.indexes.push({
      keys: Object.keys(keys),
      unique: Boolean(opts.unique),
      partialFilterExpression: opts.partialFilterExpression,
    });
    return "index_created";
  }

  async insertOne(doc: Doc) {
    this.assertUnique(doc);
    this.docs.set(doc._id, structuredClone(doc));
    return { insertedId: doc._id };
  }

  async findOne(filter: Doc) {
    for (const doc of this.docs.values()) {
      if (matchesFilter(doc, filter)) return structuredClone(doc);
    }
    return null;
  }

  find(filter: Doc) {
    const matched = Array.from(this.docs.values()).filter((d) => matchesFilter(d, filter));
    let sortSpec: Record<string, 1 | -1> | null = null;
    let limitN: number | null = null;
    const cursor = {
      sort(spec: Record<string, 1 | -1>) {
        sortSpec = spec;
        return cursor;
      },
      limit(n: number) {
        limitN = n;
        return cursor;
      },
      async toArray() {
        let rows = [...matched];
        if (sortSpec) {
          const entries = Object.entries(sortSpec);
          rows = rows.sort((a, b) => {
            for (const [field, dir] of entries) {
              if (a[field] < b[field]) return dir === 1 ? -1 : 1;
              if (a[field] > b[field]) return dir === 1 ? 1 : -1;
            }
            return 0;
          });
        }
        if (limitN != null) rows = rows.slice(0, limitN);
        return rows.map((d) => structuredClone(d));
      },
    };
    return cursor;
  }

  async updateOne(filter: Doc, update: { $set?: Doc; $unset?: Doc }) {
    const doc = Array.from(this.docs.values()).find((d) => matchesFilter(d, filter));
    if (!doc) return { matchedCount: 0 };
    if (update.$set) {
      for (const [path, value] of Object.entries(update.$set)) setPath(doc, path, value);
    }
    if (update.$unset) {
      for (const path of Object.keys(update.$unset)) delete doc[path];
    }
    this.assertUnique(doc, doc._id);
    this.docs.set(doc._id, doc);
    return { matchedCount: 1 };
  }

  async countDocuments(filter: Doc) {
    return Array.from(this.docs.values()).filter((d) => matchesFilter(d, filter)).length;
  }

  aggregate(pipeline: Doc[]) {
    let rows = Array.from(this.docs.values());
    for (const stage of pipeline) {
      if (stage.$match) {
        rows = rows.filter((d) => matchesFilter(d, stage.$match));
      } else if (stage.$group) {
        const field = String(stage.$group._id).replace(/^\$/, "");
        const counts = new Map<string, number>();
        for (const d of rows) counts.set(d[field], (counts.get(d[field]) ?? 0) + 1);
        rows = Array.from(counts.entries()).map(([_id, count]) => ({ _id, count }));
      } else {
        throw new Error("fake-mongo: unsupported aggregation stage");
      }
    }
    return { toArray: async () => rows };
  }

  /** Test helper: inspect raw stored documents directly. */
  all(): Doc[] {
    return Array.from(this.docs.values()).map((d) => structuredClone(d));
  }

  private assertUnique(doc: Doc, excludeId?: string) {
    for (const idx of this.indexes) {
      if (!idx.unique) continue;
      if (idx.partialFilterExpression && !matchesFilter(doc, idx.partialFilterExpression)) continue;
      for (const [id, existing] of this.docs) {
        if (id === excludeId) continue;
        if (idx.partialFilterExpression && !matchesFilter(existing, idx.partialFilterExpression)) continue;
        if (idx.keys.every((k) => existing[k] === doc[k])) {
          const err = new Error("E11000 duplicate key error") as Error & { code: number };
          err.code = 11000;
          throw err;
        }
      }
    }
  }
}

export class FakeDb {
  private collections = new Map<string, FakeCollection>();

  collection(name: string): FakeCollection {
    if (!this.collections.has(name)) this.collections.set(name, new FakeCollection());
    return this.collections.get(name)!;
  }
}

/** Builds a FakeDb with the same jobs unique-url partial index used in production (src/lib/mongodb.ts). */
export async function createFakeDb(): Promise<FakeDb> {
  const db = new FakeDb();
  await db.collection("jobs").createIndex(
    { userId: 1, urlNormalized: 1 },
    {
      unique: true,
      partialFilterExpression: {
        deletedAt: null,
        urlNormalized: { $exists: true, $type: "string" },
      },
    }
  );
  return db;
}
