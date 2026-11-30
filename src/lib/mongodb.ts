import { MongoClient } from "mongodb";

if (!process.env.MONGODB_URI) {
  throw new Error('Invalid/Missing environment variable: "MONGODB_URI"');
}

const uri = process.env.MONGODB_URI;
const options = {};

let client: MongoClient;
let clientPromise: Promise<MongoClient>;

if (process.env.NODE_ENV === "development") {
  // In development mode, use a global variable so that the value
  // is preserved across module reloads caused by HMR (Hot Module Replacement).
  const globalWithMongo = global as typeof globalThis & {
    _mongoClientPromise?: Promise<MongoClient>;
  };

  if (!globalWithMongo._mongoClientPromise) {
    client = new MongoClient(uri, options);
    globalWithMongo._mongoClientPromise = client.connect();
  }
  clientPromise = globalWithMongo._mongoClientPromise;
} else {
  // In production mode, it's best to not use a global variable.
  client = new MongoClient(uri, options);
  clientPromise = client.connect();
}

// Export a module-scoped MongoClient promise.
export default clientPromise;

let indexesPromise: Promise<void> | null = null;

async function ensureIndexes(conn: MongoClient): Promise<void> {
  const db = conn.db(process.env.MONGODB_DB || "easytodo");
  // Note: a partial index filterExpression only supports equality, $exists: true, $gt/$gte/$lt/$lte,
  // $type, and top-level $and — NOT $exists: false (it compiles to an unsupported $not). We rely on
  // every job doc explicitly storing deletedAt: null when not deleted (see src/lib/jobs/db.ts), so a
  // plain equality check works here (Mongo's null-equality also matches a missing field).
  const notDeleted = { deletedAt: null };

  const results = await Promise.allSettled([
    db.collection("todos").createIndex({ userId: 1, createdAt: 1 }, { background: true }),
    db.collection("todos").createIndex({ userId: 1, weeklyGoalId: 1 }, { background: true }),
    db.collection("weekly_goals").createIndex({ userId: 1, startDate: -1 }, { background: true }),
    db.collection("pomodoro_sessions").createIndex({ userId: 1, startedAt: -1 }, { background: true }),
    db.collection("pomodoro_sessions").createIndex({ userId: 1, weeklyGoalId: 1, type: 1 }, { background: true }),
    db.collection("timer_laps").createIndex({ userId: 1, createdAt: -1 }, { background: true }),
    db.collection("users").createIndex({ email: 1 }, { unique: true, background: true }),
    db.collection("jobs").createIndex(
      { userId: 1, urlNormalized: 1 },
      {
        unique: true,
        background: true,
        partialFilterExpression: { ...notDeleted, urlNormalized: { $exists: true, $type: "string" } },
      }
    ),
    db.collection("jobs").createIndex(
      { userId: 1, status: 1 },
      { background: true, partialFilterExpression: notDeleted }
    ),
    db.collection("jobs").createIndex(
      { userId: 1, appliedAt: -1 },
      { background: true, partialFilterExpression: notDeleted }
    ),
    db.collection("jobs").createIndex(
      { company: "text", role: "text" },
      { background: true, name: "jobs_company_role_text" }
    ),
    db.collection("job_events").createIndex({ jobId: 1, createdAt: -1 }, { background: true }),
    db.collection("job_events").createIndex({ userId: 1, createdAt: -1 }, { background: true }),
    db.collection("url_cache").createIndex({ fetchedAt: 1 }, { background: true }),
    db.collection("logs").createIndex({ createdAt: -1 }, { background: true }),
    db.collection("logs").createIndex({ level: 1, createdAt: -1 }, { background: true }),
    db.collection("recruiter_details").createIndex(
      { updatedAt: -1 },
      { background: true, partialFilterExpression: notDeleted }
    ),
    db.collection("recruiter_details").createIndex(
      { company: 1 },
      { background: true, partialFilterExpression: notDeleted }
    ),
    db.collection("recruiter_details").createIndex(
      { createdBy: 1 },
      { background: true, partialFilterExpression: notDeleted }
    ),
    db.collection("recruiter_details").createIndex(
      { name: "text", company: "text" },
      { background: true, name: "recruiters_name_company_text" }
    ),
  ]);

  for (const result of results) {
    if (result.status === "rejected") {
      console.error("Failed to create an index:", result.reason);
    }
  }
}

export async function getDb(): Promise<any> {
  const conn = await clientPromise;
  if (!indexesPromise) {
    indexesPromise = ensureIndexes(conn).catch((e) => {
      console.error("Failed to ensure indexes:", e);
    });
  }
  await indexesPromise;
  return conn.db(process.env.MONGODB_DB || "easytodo");
}
