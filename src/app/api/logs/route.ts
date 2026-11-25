import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/api-auth";
import { toErrorResponse } from "@/lib/api-error";
import { listLogs } from "@/lib/logs/db";
import { toLogJson } from "@/lib/logs/serialize";
import { listLogsQuerySchema } from "@/lib/logs/types";

export async function GET(request: NextRequest) {
  try {
    const userId = await requireUserId();
    const query = listLogsQuerySchema.parse(Object.fromEntries(request.nextUrl.searchParams));
    const logs = await listLogs(userId, query);
    return NextResponse.json({ logs: logs.map(toLogJson) });
  } catch (err) {
    return toErrorResponse(err, "api.logs");
  }
}
