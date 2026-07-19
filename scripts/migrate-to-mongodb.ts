import fs from "fs";
import path from "path";
import postgres from "postgres";
import { MongoClient } from "mongodb";

// ── Simple Env Loader ─────────────────────────────────────────
function loadEnv() {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) {
    console.error("❌  .env file not found.");
    process.exit(1);
  }
  const content = fs.readFileSync(envPath, "utf-8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const parts = trimmed.split("=");
    const key = parts[0].trim();
    let val = parts.slice(1).join("=").trim();
    if (val.startsWith('"') && val.endsWith('"')) {
      val = val.slice(1, -1);
    }
    process.env[key] = val;
  }
}

loadEnv();

const dbUrl = process.env.DATABASE_URL;
const mongoUri = process.env.MONGODB_URI;
const mongoDbName = process.env.MONGODB_DB || "easytodo";

if (!dbUrl) {
  console.error("❌  DATABASE_URL (PostgreSQL) is not set in .env");
  process.exit(1);
}
if (!mongoUri) {
  console.error("❌  MONGODB_URI is not set in .env");
  process.exit(1);
}

async function migrate() {
  console.log("🚀  Connecting to databases…");
  
  // Connect Postgres
  const sql = postgres(dbUrl!, { ssl: "require" });
  
  // Connect Mongo
  const mongoClient = new MongoClient(mongoUri!);
  await mongoClient.connect();
  const db = mongoClient.db(mongoDbName);
  
  console.log(`Connected to MongoDB database: "${mongoDbName}"`);

  // ── 1. Migrate Users ────────────────────────────────────────
  console.log("\n👤  Migrating users from auth.users…");
  try {
    const pUsers = await sql`SELECT id, email, encrypted_password, raw_user_meta_data, created_at FROM auth.users`;
    console.log(`Found ${pUsers.length} users in PostgreSQL.`);
    
    if (pUsers.length > 0) {
      const usersToInsert = pUsers.map(u => {
        let name = u.email;
        try {
          const meta = typeof u.raw_user_meta_data === "string" ? JSON.parse(u.raw_user_meta_data) : u.raw_user_meta_data;
          name = meta?.full_name || meta?.name || u.email;
        } catch { /* ignore */ }
        
        return {
          _id: u.id,
          email: u.email.toLowerCase(),
          password: u.encrypted_password || null,
          name,
          createdAt: u.created_at ? new Date(u.created_at).getTime() : Date.now(),
          updatedAt: Date.now()
        };
      });

      // Clear existing and insert
      await db.collection("users").deleteMany({});
      await db.collection("users").insertMany(usersToInsert);
      console.log(`✅  Successfully migrated ${usersToInsert.length} users.`);
    }
  } catch (err: any) {
    console.warn("⚠️  Could not migrate users (might lack permission on auth schema):", err.message);
  }

  // Create unique index on email
  await db.collection("users").createIndex({ email: 1 }, { unique: true });

  // ── 2. Migrate Todos ────────────────────────────────────────
  console.log("\n📋  Migrating todos…");
  try {
    const pTodos = await sql`SELECT id, user_id, weekly_goal_id, title, description, created_at, due_date, completed_at, completed, pomodoro_count FROM todos`;
    console.log(`Found ${pTodos.length} todos in PostgreSQL.`);

    if (pTodos.length > 0) {
      const todosToInsert = pTodos.map(t => ({
        _id: t.id,
        userId: t.user_id,
        weeklyGoalId: t.weekly_goal_id || null,
        title: t.title,
        description: t.description || null,
        createdAt: Number(t.created_at),
        dueDate: Number(t.due_date),
        completedAt: t.completed_at ? Number(t.completed_at) : null,
        completed: Boolean(t.completed),
        pomodoroCount: Number(t.pomodoro_count || 0)
      }));

      await db.collection("todos").deleteMany({});
      await db.collection("todos").insertMany(todosToInsert);
      console.log(`✅  Successfully migrated ${todosToInsert.length} todos.`);
    }
  } catch (err: any) {
    console.error("❌  Failed to migrate todos:", err.message);
  }
  
  // Create index
  await db.collection("todos").createIndex({ userId: 1, createdAt: 1 });

  // ── 3. Migrate Weekly Goals ──────────────────────────────────
  console.log("\n🎯  Migrating weekly goals…");
  try {
    const pGoals = await sql`SELECT id, user_id, title, description, start_date, end_date, total_hours, status, completion_percentage, review, created_at, updated_at FROM weekly_goals`;
    console.log(`Found ${pGoals.length} weekly goals in PostgreSQL.`);

    if (pGoals.length > 0) {
      const goalsToInsert = pGoals.map(g => ({
        _id: g.id,
        userId: g.user_id,
        title: g.title,
        description: g.description || null,
        startDate: Number(g.start_date),
        endDate: Number(g.end_date),
        totalHours: Number(g.total_hours || 0),
        status: g.status,
        completionPercentage: Number(g.completion_percentage || 0),
        review: g.review || null,
        createdAt: Number(g.created_at),
        updatedAt: Number(g.updated_at)
      }));

      await db.collection("weekly_goals").deleteMany({});
      await db.collection("weekly_goals").insertMany(goalsToInsert);
      console.log(`✅  Successfully migrated ${goalsToInsert.length} weekly goals.`);
    }
  } catch (err: any) {
    console.error("❌  Failed to migrate weekly goals:", err.message);
  }

  // Create index
  await db.collection("weekly_goals").createIndex({ userId: 1, startDate: -1 });

  // ── 4. Migrate Pomodoro Sessions ──────────────────────────────
  console.log("\n🍅  Migrating pomodoro sessions…");
  try {
    const pSessions = await sql`SELECT id, user_id, todo_id, weekly_goal_id, type, started_at, ended_at, duration_minutes, interrupted FROM pomodoro_sessions`;
    console.log(`Found ${pSessions.length} pomodoro sessions in PostgreSQL.`);

    if (pSessions.length > 0) {
      const sessionsToInsert = pSessions.map(s => ({
        _id: s.id,
        userId: s.user_id,
        todoId: s.todo_id,
        weeklyGoalId: s.weekly_goal_id || null,
        type: s.type,
        startedAt: Number(s.started_at),
        endedAt: s.ended_at ? Number(s.ended_at) : null,
        durationMinutes: s.duration_minutes ? Number(s.duration_minutes) : null,
        interrupted: Boolean(s.interrupted)
      }));

      await db.collection("pomodoro_sessions").deleteMany({});
      await db.collection("pomodoro_sessions").insertMany(sessionsToInsert);
      console.log(`✅  Successfully migrated ${sessionsToInsert.length} pomodoro sessions.`);
    }
  } catch (err: any) {
    console.warn("⚠️  Could not migrate pomodoro sessions (might not exist yet):", err.message);
  }

  // Create indexes
  await db.collection("pomodoro_sessions").createIndex({ userId: 1, startedAt: -1 });
  await db.collection("pomodoro_sessions").createIndex({ weeklyGoalId: 1 });

  console.log("\n🎉  Migration finished successfully!");
  
  await mongoClient.close();
  await sql.end();
  process.exit(0);
}

migrate().catch(err => {
  console.error("❌  Critical migration error:", err);
  process.exit(1);
});
