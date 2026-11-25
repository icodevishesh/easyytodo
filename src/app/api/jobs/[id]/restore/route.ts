import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/api-auth";
import { toErrorResponse } from "@/lib/api-error";
import { restoreJob } from "@/lib/jobs/db";
import { toJobJson } from "@/lib/jobs/serialize";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(_request: NextRequest, { params }: RouteContext) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const job = await restoreJob(userId, id);
    return NextResponse.json({ job: toJobJson(job) });
  } catch (err) {
    return toErrorResponse(err, "api.jobs.restore");
  }
}
