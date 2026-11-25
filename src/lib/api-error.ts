import { NextResponse } from "next/server";
import type { ZodError } from "zod";
import { logEvent } from "@/lib/logger";

/** Thrown by the data layer and caught at the route handler boundary. */
export class ApiError extends Error {
  status: number;
  code: string;
  fields?: Record<string, string>;

  constructor(status: number, code: string, message: string, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export function notFound(message = "Not found"): ApiError {
  return new ApiError(404, "not_found", message);
}

export function conflict(message: string): ApiError {
  return new ApiError(409, "duplicate", message);
}

/** Parses a request's JSON body, converting a malformed body into a 400 ApiError. */
export async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ApiError(400, "validation_error", "Request body must be valid JSON");
  }
}

export function errorResponse(status: number, code: string, message: string, fields?: Record<string, string>) {
  return NextResponse.json({ error: { code, message, ...(fields ? { fields } : {}) } }, { status });
}

function fieldsFromZodError(error: ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_root";
    if (!fields[key]) fields[key] = issue.message;
  }
  return fields;
}

/**
 * Maps any thrown error to a JSON error response in the project's standard shape,
 * and records it to the "logs" collection (visible at /logs) under the given scope.
 */
export function toErrorResponse(err: unknown, scope = "api") {
  if (err instanceof ApiError) {
    void logEvent({
      level: err.status >= 500 ? "error" : "warn",
      scope,
      message: err.message,
      meta: { code: err.code, status: err.status, fields: err.fields },
    });
    return errorResponse(err.status, err.code, err.message, err.fields);
  }
  if (err && typeof err === "object" && "issues" in err) {
    const zodError = err as ZodError;
    const fields = fieldsFromZodError(zodError);
    void logEvent({ level: "warn", scope, message: "Invalid request", meta: { fields } });
    return errorResponse(400, "validation_error", "Invalid request", fields);
  }
  console.error("Unhandled API error:", err);
  void logEvent({
    level: "error",
    scope,
    message: err instanceof Error ? err.message : "Unhandled error",
    meta: { stack: err instanceof Error ? err.stack : undefined },
  });
  return errorResponse(500, "internal_error", "Something went wrong");
}
