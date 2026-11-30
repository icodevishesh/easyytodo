import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/api-auth";
import { toErrorResponse } from "@/lib/api-error";
import { retryExtraction } from "@/lib/jobs/db";
import { triggerExtraction } from "@/lib/jobs/trigger-extraction";
import { toJobJson } from "@/lib/jobs/serialize";
import { checkRateLimit } from "@/lib/rate-limit";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: NextRequest, { params }: RouteContext) {
  try {
    const userId = await requireUserId();
    await checkRateLimit(`retry-extraction:${userId}`, 10, 3600);
    const { id } = await params;
    const job = await retryExtraction(userId, id);
    await triggerExtraction(userId, id);
    return NextResponse.json({ job: toJobJson(job) });
  } catch (err) {
    return toErrorResponse(err, "api.jobs.retry_extraction");
  }
}
