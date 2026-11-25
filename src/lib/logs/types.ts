import { z } from "zod";

export const LOG_LEVELS = ["info", "warn", "error"] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

export interface LogRecord {
  id: string;
  level: LogLevel;
  scope: string;
  message: string;
  meta: Record<string, unknown> | null;
  userId: string | null;
  createdAt: number;
}

export const listLogsQuerySchema = z.object({
  level: z.enum(LOG_LEVELS).optional(),
  scope: z.string().trim().max(100).optional(),
  q: z.string().trim().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(100),
});
export type ListLogsQuery = z.infer<typeof listLogsQuerySchema>;
