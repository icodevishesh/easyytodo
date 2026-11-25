import { NextResponse } from "next/server";
import { requireUserId } from "@/lib/api-auth";
import { toErrorResponse } from "@/lib/api-error";
import { computeStats } from "@/lib/jobs/stats";

export async function GET() {
  try {
    const userId = await requireUserId();
    const stats = await computeStats(userId);
    return NextResponse.json(stats);
  } catch (err) {
    return toErrorResponse(err, "api.stats");
  }
}
