import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/api-auth";
import { readJsonBody, toErrorResponse } from "@/lib/api-error";
import { createRecruiter, listRecruiters } from "@/lib/recruiters/db";
import {
  createRecruiterSchema,
  listRecruitersQuerySchema,
  toRecruiterJson,
} from "@/lib/recruiters/types";

export async function GET(request: NextRequest) {
  try {
    await requireUserId();
    const query = listRecruitersQuerySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams)
    );
    const { recruiters, count } = await listRecruiters(query);
    return NextResponse.json({
      recruiters: recruiters.map(toRecruiterJson),
      total: count,
    });
  } catch (err) {
    return toErrorResponse(err, "api.recruiters.list");
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await requireUserId();
    const body = createRecruiterSchema.parse(await readJsonBody(request));
    const recruiter = await createRecruiter(userId, body);
    return NextResponse.json(
      { recruiter: toRecruiterJson(recruiter) },
      { status: 201 }
    );
  } catch (err) {
    return toErrorResponse(err, "api.recruiters.create");
  }
}
