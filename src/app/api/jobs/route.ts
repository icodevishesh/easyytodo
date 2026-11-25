import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/api-auth";
import { readJsonBody, toErrorResponse } from "@/lib/api-error";
import { createJobManual, listJobs } from "@/lib/jobs/db";
import { toJobJson } from "@/lib/jobs/serialize";
import { createJobManualSchema, listJobsQuerySchema } from "@/lib/jobs/types";

export async function GET(request: NextRequest) {
  try {
    const userId = await requireUserId();
    const query = listJobsQuerySchema.parse(Object.fromEntries(request.nextUrl.searchParams));
    const { jobs, nextCursor, counts } = await listJobs(userId, query);
    return NextResponse.json({ jobs: jobs.map(toJobJson), next_cursor: nextCursor, counts });
  } catch (err) {
    return toErrorResponse(err, "api.jobs.list");
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await requireUserId();
    const body = createJobManualSchema.parse(await readJsonBody(request));
    const job = await createJobManual(userId, body);
    return NextResponse.json({ job: toJobJson(job) }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err, "api.jobs.create");
  }
}
