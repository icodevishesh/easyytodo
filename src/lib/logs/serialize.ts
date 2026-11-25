import type { LogLevel, LogRecord } from "./types";

export interface LogJson {
  id: string;
  level: LogLevel;
  scope: string;
  message: string;
  meta: Record<string, unknown> | null;
  user_id: string | null;
  created_at: number;
}

export function toLogJson(log: LogRecord): LogJson {
  return {
    id: log.id,
    level: log.level,
    scope: log.scope,
    message: log.message,
    meta: log.meta,
    user_id: log.userId,
    created_at: log.createdAt,
  };
}
