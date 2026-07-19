"use client";

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import {
  updateTodo,
  deleteTodo,
  deleteWeeklyGoal,
  recalcGoalCompletion,
  getDashboardData,
  type Todo,
  type WeeklyGoal,
  type PomodoroSession,
} from "@/lib/db";
import toast from "react-hot-toast";

export type Draft = Pick<Todo, "title" | "description" | "dueDate" | "weeklyGoalId">;
export type GoalDraft = Pick<WeeklyGoal, "title" | "description" | "startDate" | "endDate" | "totalHours" | "status" | "review">;

export const startOfToday = () => { const d = new Date(); d.setHours(0,0,0,0); return d.getTime(); };
export const endOfWeek = () => startOfToday() + 7 * 24 * 60 * 60 * 1000 - 1;

export const fmt = (ts?: number) => ts
  ? new Intl.DateTimeFormat(undefined, { month:"short", day:"numeric", hour:"2-digit", minute:"2-digit" }).format(ts)
  : "Not set";

export const fmtDate = (ts: number) =>
  new Intl.DateTimeFormat(undefined, { month:"short", day:"numeric", year:"numeric" }).format(ts);

export const toDatetimeLocal = (ts: number) => {
  const d = new Date(ts);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
};
export const toDateLocal = (ts: number) => {
  const d = new Date(ts);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};
export const fromDatetimeLocal = (v: string) => new Date(v).getTime();
export const fromDateLocal = (v: string) => new Date(v).getTime();

export const blankDraft = (): Draft => ({ title:"", description:"", dueDate: Date.now(), weeklyGoalId: undefined });
export const blankGoalDraft = (): GoalDraft => ({
  title:"", description:"", startDate: startOfToday(), endDate: endOfWeek(),
  totalHours: 0, status:"active", review:"",
});

interface DashboardContextType {
  userId: string;
  userEmail: string;
  userName: string;
  theme: "dark" | "light";
  setTheme: React.Dispatch<React.SetStateAction<"dark" | "light">>;
  toggleTheme: () => void;
  profileIcon: string;
  setProfileIcon: (icon: string) => void;
  todos: Todo[];
  setTodos: React.Dispatch<React.SetStateAction<Todo[]>>;
  historyTodos: Todo[];
  goals: WeeklyGoal[];
  pomodoroSessions: PomodoroSession[];
  goalWorkedMinutes: Record<string, number>;
  loading: boolean;
  error: string | null;
  setError: (err: string | null) => void;
  fetchAll: () => Promise<void>;
  
  // Handlers
  moveTodo: (id: string, completed: boolean) => Promise<void>;
  removeTodo: (id: string) => Promise<void>;
  removeGoal: (id: string) => Promise<void>;
}

const DashboardContext = createContext<DashboardContextType | undefined>(undefined);

export default function DashboardProvider({
  children,
  userId,
  userEmail,
  userName,
}: {
  children: React.ReactNode;
  userId: string;
  userEmail: string;
  userName: string;
}) {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [profileIcon, setProfileIconRaw] = useState<string>("cat");
  const [todos, setTodos] = useState<Todo[]>([]);
  const [historyTodos, setHistoryTodos] = useState<Todo[]>([]);
  const [goals, setGoals] = useState<WeeklyGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pomodoroSessions, setPomodoroSessions] = useState<PomodoroSession[]>([]);
  const [goalWorkedMinutes, setGoalWorkedMinutes] = useState<Record<string, number>>({});

  // Load theme and profile-icon from localStorage
  useEffect(() => {
    const savedTheme = window.localStorage.getItem("app-theme");
    if (savedTheme === "light") {
      setTheme("light");
    }
    const savedIcon = window.localStorage.getItem("profile-icon");
    if (savedIcon) {
      setProfileIconRaw(savedIcon);
    }
  }, []);

  // Update document theme on change
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    window.localStorage.setItem("app-theme", theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme(prev => (prev === "dark" ? "light" : "dark"));
  }, []);

  const setProfileIcon = useCallback((icon: string) => {
    setProfileIconRaw(icon);
    window.localStorage.setItem("profile-icon", icon);
  }, []);

  // Consolidated server actions fetch
  const fetchAll = useCallback(async () => {
    try {
      const data = await getDashboardData(userId);
      setTodos(data.todos);
      setHistoryTodos(data.historyTodos);
      setGoals(data.goals);
      setPomodoroSessions(data.pomodoroSessions);
      setGoalWorkedMinutes(data.goalWorkedMinutes);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // Tasks handlers
  const moveTodo = useCallback(async (id: string, completed: boolean) => {
    const originalTodos = [...todos];
    // Optimistic update
    setTodos(prev => prev.map(t => t.id === id ? { ...t, completed, completedAt: completed ? Date.now() : undefined } : t));
    const label = completed ? "Task completed!" : "Task marked incomplete";
    toast.success(label);

    try {
      const todo = originalTodos.find(t => t.id === id);
      await updateTodo(userId, id, {
        completed,
        completedAt: completed ? Date.now() : undefined,
      });
      if (todo?.weeklyGoalId) await recalcGoalCompletion(userId, todo.weeklyGoalId);
      await fetchAll();
    } catch (e) {
      setTodos(originalTodos);
      setError(e instanceof Error ? e.message : "Failed to update task status");
      toast.error("Failed to update task status");
    }
  }, [userId, todos, setTodos, fetchAll]);

  const removeTodo = useCallback(async (id: string) => {
    const originalTodos = [...todos];
    setTodos(prev => prev.filter(t => t.id !== id));
    toast.success("Task deleted");

    try {
      const todo = originalTodos.find(t => t.id === id);
      await deleteTodo(userId, id);
      if (todo?.weeklyGoalId) await recalcGoalCompletion(userId, todo.weeklyGoalId);
      await fetchAll();
    } catch (e) {
      setTodos(originalTodos);
      setError(e instanceof Error ? e.message : "Failed to delete task");
      toast.error("Failed to delete task");
    }
  }, [userId, todos, setTodos, fetchAll]);

  // Goals handlers
  const removeGoal = useCallback(async (id: string) => {
    const originalGoals = [...goals];
    setGoals(prev => prev.filter(g => g.id !== id));
    toast.success("Goal deleted");

    try {
      await deleteWeeklyGoal(userId, id);
      await fetchAll();
    } catch (e) {
      setGoals(originalGoals);
      setError(e instanceof Error ? e.message : "Failed to delete goal");
      toast.error("Failed to delete goal");
    }
  }, [userId, goals, setGoals, fetchAll]);

  const contextValue = useMemo(() => ({
    userId,
    userEmail,
    userName,
    theme,
    setTheme,
    toggleTheme,
    profileIcon,
    setProfileIcon,
    todos,
    setTodos,
    historyTodos,
    goals,
    pomodoroSessions,
    goalWorkedMinutes,
    loading,
    error,
    setError,
    fetchAll,
    moveTodo,
    removeTodo,
    removeGoal,
  }), [
    userId,
    userEmail,
    userName,
    theme,
    toggleTheme,
    profileIcon,
    setProfileIcon,
    todos,
    historyTodos,
    goals,
    pomodoroSessions,
    goalWorkedMinutes,
    loading,
    error,
    fetchAll,
    moveTodo,
    removeTodo,
    removeGoal,
  ]);

  return (
    <DashboardContext.Provider value={contextValue}>
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const context = useContext(DashboardContext);
  if (context === undefined) {
    throw new Error("useDashboard must be used within a DashboardProvider");
  }
  return context;
}
