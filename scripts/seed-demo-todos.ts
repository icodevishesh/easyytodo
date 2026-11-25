/**
 * Seeds 20 demo todos for a given user — a mix of recent/history and
 * open/completed tasks across all categories, for exercising pagination
 * on the Tasks and History pages.
 *
 * Usage:
 *   npx tsx scripts/seed-demo-todos.ts <email>
 */
import fs from "fs";
import path from "path";
import { MongoClient } from "mongodb";

function loadEnv() {
  const envPath = path.resolve(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf-8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const parts = trimmed.split("=");
    const key = parts[0].trim();
    let val = parts.slice(1).join("=").trim();
    if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
    process.env[key] = val;
  }
}

loadEnv();

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error("Usage: npx tsx scripts/seed-demo-todos.ts <email>");
  process.exit(1);
}

const mongoUri = process.env.MONGODB_URI;
const mongoDbName = process.env.MONGODB_DB || "easytodo";
if (!mongoUri) {
  console.error("❌  MONGODB_URI is not set in .env");
  process.exit(1);
}

type Category = "study" | "fitness" | "household" | "other";
const CATEGORIES: Category[] = ["study", "fitness", "household", "other"];

const DAY_MS = 24 * 60 * 60 * 1000;

interface DemoSpec {
  title: string;
  description: string;
  ageDays: number; // how many days ago it was created
  completed: boolean;
}

// 20 tasks total:
// - 10 "recent" (created within last 7 days): 7 open + 3 completed
// - 10 "history" (created 8-20 days ago): 4 completed + 6 incomplete
const SPECS: DemoSpec[] = [
  // Recent — open (7)
  { title: "Finish React hooks course module", description: "Cover useEffect and custom hooks", ageDays: 0, completed: false },
  { title: "Morning run", description: "5km around the park", ageDays: 1, completed: false },
  { title: "Water the plants", description: "Balcony + living room", ageDays: 1, completed: false },
  { title: "Read 20 pages of current book", description: "", ageDays: 2, completed: false },
  { title: "Gym leg day", description: "Squats, lunges, leg press", ageDays: 2, completed: false },
  { title: "Clean the kitchen", description: "Wipe counters, load dishwasher", ageDays: 3, completed: false },
  { title: "Plan weekend trip", description: "Book tickets and hotel", ageDays: 3, completed: false },
  // Recent — completed (3)
  { title: "Submit assignment #3", description: "Database systems coursework", ageDays: 1, completed: true },
  { title: "Yoga session", description: "30 min morning flow", ageDays: 2, completed: true },
  { title: "Grocery shopping", description: "Weekly essentials", ageDays: 4, completed: true },

  // History — completed (4)
  { title: "Study for midterm exam", description: "Chapters 4-7", ageDays: 10, completed: true },
  { title: "Laundry", description: "Wash and fold", ageDays: 11, completed: true },
  { title: "Evening swim", description: "30 laps", ageDays: 14, completed: true },
  { title: "Fix leaking faucet", description: "Kitchen sink", ageDays: 16, completed: true },

  // History — incomplete (6)
  { title: "Write research paper draft", description: "Intro + literature review", ageDays: 9, completed: false },
  { title: "Deep clean bathroom", description: "", ageDays: 12, completed: false },
  { title: "Sign up for marathon", description: "Register before deadline", ageDays: 13, completed: false },
  { title: "Organize garage", description: "Sort tools and donate old items", ageDays: 15, completed: false },
  { title: "Review flashcards", description: "Spanish vocabulary set 2", ageDays: 18, completed: false },
  { title: "Replace air filter", description: "HVAC maintenance", ageDays: 20, completed: false },
];

async function run() {
  const client = new MongoClient(mongoUri!);
  await client.connect();
  const db = client.db(mongoDbName) as any;

  const user = await db.collection("users").findOne({ email });
  if (!user) {
    console.error(`❌  No user found with email ${email}`);
    await client.close();
    process.exit(1);
  }

  const now = Date.now();
  const docs = SPECS.map((spec, i) => {
    const createdAt = now - spec.ageDays * DAY_MS - i * 1000; // stagger within the same day
    const category = CATEGORIES[i % CATEGORIES.length];
    return {
      _id: crypto.randomUUID(),
      userId: user._id,
      weeklyGoalId: null,
      title: spec.title,
      description: spec.description || null,
      category,
      createdAt,
      dueDate: createdAt + 2 * DAY_MS,
      completedAt: spec.completed ? createdAt + DAY_MS / 2 : null,
      completed: spec.completed,
      pomodoroCount: 0,
    };
  });

  await db.collection("todos").insertMany(docs);
  console.log(`✅  Inserted ${docs.length} demo todos for ${email} (user ${user._id}).`);

  await client.close();
  process.exit(0);
}

run().catch(err => {
  console.error("❌  Seed failed:", err);
  process.exit(1);
});
