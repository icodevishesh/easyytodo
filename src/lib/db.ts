"use server";

/**
 * Data layer — MongoDB collections.
 */

import { getDb } from "./mongodb";

const DAY_MS = 24 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * DAY_MS;

// ── Todo types ────────────────────────────────────────────────

export type TodoCategory = "study" | "fitness" | "household" | "other";

export interface Todo {
  id: string;
  weeklyGoalId?: string;
  title: string;
  description?: string;
  category: TodoCategory;
  createdAt: number;
  dueDate: number;
  completedAt?: number;
  completed: boolean;
  pomodoroCount?: number;
}

function todoFromDoc(doc: any): Todo {
  return {
    id: doc._id,
    weeklyGoalId: doc.weeklyGoalId ?? undefined,
    title: doc.title,
    description: doc.description ?? undefined,
    category: doc.category ?? "other",
    createdAt: doc.createdAt,
    dueDate: doc.dueDate,
    completedAt: doc.completedAt ?? undefined,
    completed: doc.completed,
    pomodoroCount: doc.pomodoroCount ?? 0,
  };
}

// ── Pomodoro session types ────────────────────────────────────

export type SessionType = "work" | "short_break" | "long_break";

export interface PomodoroSession {
  id: string;
  userId: string;
  todoId: string;
  weeklyGoalId?: string;
  type: SessionType;
  startedAt: number;
  endedAt?: number;
  durationMinutes?: number;
  interrupted: boolean;
}

function sessionFromDoc(doc: any): PomodoroSession {
  return {
    id: doc._id,
    userId: doc.userId,
    todoId: doc.todoId,
    weeklyGoalId: doc.weeklyGoalId ?? undefined,
    type: doc.type,
    startedAt: doc.startedAt,
    endedAt: doc.endedAt ?? undefined,
    durationMinutes: doc.durationMinutes ?? undefined,
    interrupted: doc.interrupted,
  };
}

// ── Weekly goal types ─────────────────────────────────────────

export type GoalStatus = "active" | "in_progress" | "achieved";

export interface WeeklyGoal {
  id: string;
  title: string;
  description?: string;
  startDate: number;
  endDate: number;
  totalHours: number;
  status: GoalStatus;
  completionPercentage: number;
  review?: string;
  createdAt: number;
  updatedAt: number;
}

function goalFromDoc(doc: any): WeeklyGoal {
  return {
    id: doc._id,
    title: doc.title,
    description: doc.description ?? undefined,
    startDate: doc.startDate,
    endDate: doc.endDate,
    totalHours: doc.totalHours ?? 0,
    status: doc.status,
    completionPercentage: doc.completionPercentage,
    review: doc.review ?? undefined,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

// ── Todo CRUD ─────────────────────────────────────────────────

/** Todos created within the last 7 days (shown on the main Tasks view). */
export async function getRecentTodos(userId: string): Promise<Todo[]> {
  const db = await getDb();
  const since = Date.now() - SEVEN_DAYS_MS;
  const docs = await db
    .collection("todos")
    .find({ userId, createdAt: { $gte: since } })
    .sort({ createdAt: 1 })
    .toArray();

  return docs.map(todoFromDoc);
}

/** Todos older than 7 days (shown on the History page). */
export async function getHistoryTodos(userId: string): Promise<Todo[]> {
  const db = await getDb();
  const cutoff = Date.now() - SEVEN_DAYS_MS;
  const docs = await db
    .collection("todos")
    .find({ userId, createdAt: { $lt: cutoff } })
    .sort({ createdAt: -1 })
    .toArray();

  return docs.map(todoFromDoc);
}

export async function addTodo(userId: string, todo: Todo): Promise<void> {
  const db = await getDb();
  await db.collection("todos").insertOne({
    _id: todo.id,
    userId,
    weeklyGoalId: todo.weeklyGoalId ?? null,
    title: todo.title,
    description: todo.description ?? null,
    category: todo.category ?? "other",
    createdAt: todo.createdAt,
    dueDate: todo.dueDate,
    completedAt: todo.completedAt ?? null,
    completed: todo.completed,
    pomodoroCount: todo.pomodoroCount ?? 0,
  });
}

export async function updateTodo(
  userId: string,
  id: string,
  patch: Partial<Omit<Todo, "id">>
): Promise<void> {
  const db = await getDb();
  const updateDoc: any = {};
  if (patch.weeklyGoalId !== undefined) updateDoc.weeklyGoalId = patch.weeklyGoalId ?? null;
  if (patch.title !== undefined) updateDoc.title = patch.title;
  if (patch.description !== undefined) updateDoc.description = patch.description ?? null;
  if (patch.category !== undefined) updateDoc.category = patch.category;
  if (patch.createdAt !== undefined) updateDoc.createdAt = patch.createdAt;
  if (patch.dueDate !== undefined) updateDoc.dueDate = patch.dueDate;
  if (patch.completedAt !== undefined) updateDoc.completedAt = patch.completedAt ?? null;
  if (patch.completed !== undefined) updateDoc.completed = patch.completed;
  if (patch.pomodoroCount !== undefined) updateDoc.pomodoroCount = patch.pomodoroCount;

  await db.collection("todos").updateOne({ _id: id, userId }, { $set: updateDoc });
}

export async function deleteTodo(userId: string, id: string): Promise<void> {
  const db = await getDb();
  await db.collection("todos").deleteOne({ _id: id, userId });
}

// ── Weekly goal CRUD ──────────────────────────────────────────

export async function getWeeklyGoals(userId: string): Promise<WeeklyGoal[]> {
  const db = await getDb();
  const docs = await db
    .collection("weekly_goals")
    .find({ userId })
    .sort({ startDate: -1 })
    .toArray();

  return docs.map(goalFromDoc);
}

export async function addWeeklyGoal(userId: string, goal: WeeklyGoal): Promise<void> {
  const db = await getDb();
  await db.collection("weekly_goals").insertOne({
    _id: goal.id,
    userId,
    title: goal.title,
    description: goal.description ?? null,
    startDate: goal.startDate,
    endDate: goal.endDate,
    totalHours: goal.totalHours ?? 0,
    status: goal.status,
    completionPercentage: goal.completionPercentage,
    review: goal.review ?? null,
    createdAt: goal.createdAt,
    updatedAt: goal.updatedAt,
  });
}

export async function updateWeeklyGoal(
  userId: string,
  id: string,
  patch: Partial<Omit<WeeklyGoal, "id" | "createdAt">>
): Promise<void> {
  const db = await getDb();
  const updateDoc: any = { updatedAt: Date.now() };
  if (patch.title !== undefined) updateDoc.title = patch.title;
  if (patch.description !== undefined) updateDoc.description = patch.description ?? null;
  if (patch.startDate !== undefined) updateDoc.startDate = patch.startDate;
  if (patch.endDate !== undefined) updateDoc.endDate = patch.endDate;
  if (patch.totalHours !== undefined) updateDoc.totalHours = patch.totalHours;
  if (patch.status !== undefined) updateDoc.status = patch.status;
  if (patch.completionPercentage !== undefined) updateDoc.completionPercentage = patch.completionPercentage;
  if (patch.review !== undefined) updateDoc.review = patch.review ?? null;

  await db.collection("weekly_goals").updateOne({ _id: id, userId }, { $set: updateDoc });
}

export async function deleteWeeklyGoal(userId: string, id: string): Promise<void> {
  const db = await getDb();
  await db.collection("weekly_goals").deleteOne({ _id: id, userId });
}

/**
 * Recalculates completion_percentage for a goal based on its linked todos.
 * completed / total * 100, rounded to nearest integer.
 */
export async function recalcGoalCompletion(userId: string, goalId: string): Promise<number> {
  const db = await getDb();
  const todosList = await db
    .collection("todos")
    .find({ userId, weeklyGoalId: goalId })
    .toArray();

  if (todosList.length === 0) {
    await updateWeeklyGoal(userId, goalId, { completionPercentage: 0 });
    return 0;
  }
  const done = todosList.filter((t: any) => t.completed).length;
  const pct = Math.round((done / todosList.length) * 100);
  await updateWeeklyGoal(userId, goalId, { completionPercentage: pct });
  return pct;
}

// ── Pomodoro session CRUD ─────────────────────────────────────

export async function startPomodoroSession(
  userId: string,
  todoId: string,
  weeklyGoalId?: string
): Promise<PomodoroSession> {
  const db = await getDb();
  const sessionDoc = {
    _id: crypto.randomUUID(),
    userId,
    todoId,
    weeklyGoalId: weeklyGoalId ?? null,
    type: "work" as const,
    startedAt: Date.now(),
    endedAt: null,
    durationMinutes: null,
    interrupted: false,
  };
  await db.collection("pomodoro_sessions").insertOne(sessionDoc);
  return sessionFromDoc(sessionDoc);
}

export async function endPomodoroSession(
  userId: string,
  sessionId: string,
  interrupted: boolean
): Promise<PomodoroSession> {
  const db = await getDb();
  const endedAt = Date.now();

  const row = await db.collection("pomodoro_sessions").findOne({ _id: sessionId, userId });
  if (!row) throw new Error("Pomodoro session not found");

  const durationMinutes = Math.round((endedAt - row.startedAt) / 60_000);

  await db.collection("pomodoro_sessions").updateOne(
    { _id: sessionId, userId },
    { $set: { endedAt, durationMinutes, interrupted } }
  );

  // Increment pomodoro_count on the todo (only for completed, non-interrupted sessions)
  if (!interrupted) {
    await db.collection("todos").updateOne(
      { _id: row.todoId, userId },
      { $inc: { pomodoroCount: 1 } }
    );
  }

  return sessionFromDoc({ ...row, endedAt, durationMinutes, interrupted });
}

/** Returns all pomodoro sessions for a user (recent, for the Pomodoro view). */
export async function getRecentPomodoroSessions(userId: string): Promise<PomodoroSession[]> {
  const db = await getDb();
  const since = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const docs = await db
    .collection("pomodoro_sessions")
    .find({
      userId,
      startedAt: { $gte: since },
      endedAt: { $ne: null },
    })
    .sort({ startedAt: -1 })
    .toArray();

  return docs.map(sessionFromDoc);
}

/**
 * Completed, non-interrupted work sessions started within the last `days` days.
 * Used by the Analytics page for focus trends — the dashboard provider only loads
 * the last 7 days of sessions, which isn't enough for a 30-day view. Returns a
 * minimal shape (the page buckets by local day on the client).
 */
export async function getFocusSessionsSince(
  userId: string,
  days: number
): Promise<{ startedAt: number; durationMinutes: number }[]> {
  const db = await getDb();
  const since = Date.now() - days * DAY_MS;
  const docs = await db
    .collection("pomodoro_sessions")
    .find({
      userId,
      type: "work",
      interrupted: { $ne: true },
      startedAt: { $gte: since },
      endedAt: { $ne: null },
    })
    .project({ _id: 0, startedAt: 1, durationMinutes: 1 })
    .sort({ startedAt: 1 })
    .toArray();

  return docs.map((d: { startedAt: number; durationMinutes?: number }) => ({
    startedAt: d.startedAt,
    durationMinutes: d.durationMinutes ?? 0,
  }));
}

// ── User settings ─────────────────────────────────────────────
// `autoDeleteDays` controls automatic removal of old tasks. null = never.

export type AutoDeleteDays = 7 | 30 | null;

export interface UserSettings {
  autoDeleteDays: AutoDeleteDays;
}

function normalizeAutoDeleteDays(raw: unknown): AutoDeleteDays {
  return raw === 7 || raw === 30 ? raw : null;
}

export async function getUserSettings(userId: string): Promise<UserSettings> {
  const db = await getDb();
  const user = await db.collection("users").findOne({ _id: userId });
  return { autoDeleteDays: normalizeAutoDeleteDays(user?.autoDeleteDays) };
}

export async function updateUserSettings(
  userId: string,
  patch: Partial<UserSettings>
): Promise<void> {
  const db = await getDb();
  const updateDoc: any = { updatedAt: Date.now() };
  if (patch.autoDeleteDays !== undefined) {
    updateDoc.autoDeleteDays = normalizeAutoDeleteDays(patch.autoDeleteDays);
  }
  await db.collection("users").updateOne({ _id: userId }, { $set: updateDoc });
}

/** Deletes every todo created before the user's auto-delete window. Returns the count removed. */
export async function runAutoDeleteCleanup(
  userId: string,
  autoDeleteDays: AutoDeleteDays
): Promise<number> {
  if (autoDeleteDays !== 7 && autoDeleteDays !== 30) return 0;
  const db = await getDb();
  const cutoff = Date.now() - autoDeleteDays * DAY_MS;
  const res = await db.collection("todos").deleteMany({ userId, createdAt: { $lt: cutoff } });
  return res.deletedCount ?? 0;
}

// ── Timer lap sessions ────────────────────────────────────────
// Saved stopwatch runs. `laps` holds cumulative lap times in ms, newest first
// (matching the in-memory shape used by the Timer page).

export interface TimerLapSession {
  id: string;
  userId: string;
  name: string;
  laps: number[];
  createdAt: number;
}

function timerLapFromDoc(doc: any): TimerLapSession {
  return {
    id: doc._id,
    userId: doc.userId,
    name: doc.name,
    laps: Array.isArray(doc.laps) ? doc.laps : [],
    createdAt: doc.createdAt,
  };
}

export async function getTimerLapSessions(userId: string): Promise<TimerLapSession[]> {
  const db = await getDb();
  const docs = await db
    .collection("timer_laps")
    .find({ userId })
    .sort({ createdAt: -1 })
    .limit(20)
    .toArray();

  return docs.map(timerLapFromDoc);
}

export async function saveTimerLapSession(
  userId: string,
  name: string,
  laps: number[]
): Promise<TimerLapSession> {
  const db = await getDb();
  const doc = {
    _id: crypto.randomUUID(),
    userId,
    name,
    laps,
    createdAt: Date.now(),
  };
  await db.collection("timer_laps").insertOne(doc);
  return timerLapFromDoc(doc);
}

export async function deleteTimerLapSession(userId: string, id: string): Promise<void> {
  const db = await getDb();
  await db.collection("timer_laps").deleteOne({ _id: id, userId });
}

export interface DashboardData {
  todos: Todo[];
  historyTodos: Todo[];
  goals: WeeklyGoal[];
  pomodoroSessions: PomodoroSession[];
  goalWorkedMinutes: Record<string, number>;
  autoDeleteDays: AutoDeleteDays;
}

/** Consolidates data loading for the entire dashboard in a single roundtrip, avoiding waterfalls. */
export async function getDashboardData(userId: string): Promise<DashboardData> {
  const db = await getDb();

  // Apply the user's auto-delete preference before loading, so removed tasks
  // never surface in the returned lists.
  const settings = await getUserSettings(userId);
  await runAutoDeleteCleanup(userId, settings.autoDeleteDays);

  const [todos, historyTodos, goals] = await Promise.all([
    getRecentTodos(userId),
    getHistoryTodos(userId),
    getWeeklyGoals(userId),
  ]);

  let pomodoroSessions: PomodoroSession[] = [];
  const goalWorkedMinutes: Record<string, number> = {};

  try {
    pomodoroSessions = await getRecentPomodoroSessions(userId);
    
    const workedMinutesDocs = await db.collection("pomodoro_sessions").aggregate([
      {
        $match: {
          userId,
          type: "work",
          endedAt: { $ne: null },
          weeklyGoalId: { $ne: null }
        }
      },
      {
        $group: {
          _id: "$weeklyGoalId",
          totalMinutes: { $sum: "$durationMinutes" }
        }
      }
    ]).toArray();

    for (const doc of workedMinutesDocs) {
      if (doc._id) {
        goalWorkedMinutes[String(doc._id)] = doc.totalMinutes || 0;
      }
    }
  } catch (e) {
    console.error("Failed to query pomodoro sessions in getDashboardData:", e);
  }

  // Ensure every goal has at least a default of 0 in the map
  for (const g of goals) {
    if (!goalWorkedMinutes[g.id]) {
      goalWorkedMinutes[g.id] = 0;
    }
  }

  return {
    todos,
    historyTodos,
    goals,
    pomodoroSessions,
    goalWorkedMinutes,
    autoDeleteDays: settings.autoDeleteDays,
  };
}
