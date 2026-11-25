import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/api-auth";
import { notFound, readJsonBody, toErrorResponse } from "@/lib/api-error";
import { getJobById, softDeleteJob, updateJob } from "@/lib/jobs/db";
import { toJobJson } from "@/lib/jobs/serialize";
import { patchJobSchema } from "@/lib/jobs/types";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const job = await getJobById(userId, id);
    if (!job) throw notFound("Job not found");
    return NextResponse.json({ job: toJobJson(job) });
  } catch (err) {
    return toErrorResponse(err, "api.jobs.get");
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const body = patchJobSchema.parse(await readJsonBody(request));
    const job = await updateJob(userId, id, body);
    return NextResponse.json({ job: toJobJson(job) });
  } catch (err) {
    return toErrorResponse(err, "api.jobs.update");
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const job = await softDeleteJob(userId, id);
    return NextResponse.json({ job: toJobJson(job) });
  } catch (err) {
    return toErrorResponse(err, "api.jobs.delete");
  }
}
