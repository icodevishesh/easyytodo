import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/api-auth";
import { readJsonBody, toErrorResponse } from "@/lib/api-error";
import { createJobFromLink } from "@/lib/jobs/db";
import { triggerExtraction } from "@/lib/jobs/trigger-extraction";
import { toJobJson } from "@/lib/jobs/serialize";
import { createJobFromLinkSchema } from "@/lib/jobs/types";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  try {
    const userId = await requireUserId();
    await checkRateLimit(`from-link:${userId}`, 30, 3600);
    const body = createJobFromLinkSchema.parse(await readJsonBody(request));
    const { job, duplicate } = await createJobFromLink(userId, body);
    if (!duplicate) await triggerExtraction(userId, job.id);
    return NextResponse.json({ job: toJobJson(job), duplicate }, { status: duplicate ? 200 : 201 });
  } catch (err) {
    return toErrorResponse(err, "api.jobs.from_link");
  }
}
