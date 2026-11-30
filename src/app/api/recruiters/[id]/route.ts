import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/api-auth";
import { notFound, readJsonBody, toErrorResponse } from "@/lib/api-error";
import {
  deleteRecruiter,
  getRecruiterById,
  updateRecruiter,
} from "@/lib/recruiters/db";
import { patchRecruiterSchema, toRecruiterJson } from "@/lib/recruiters/types";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    await requireUserId();
    const { id } = await params;
    const recruiter = await getRecruiterById(id);
    if (!recruiter) throw notFound("Recruiter not found");
    return NextResponse.json({ recruiter: toRecruiterJson(recruiter) });
  } catch (err) {
    return toErrorResponse(err, "api.recruiters.get");
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const body = patchRecruiterSchema.parse(await readJsonBody(request));
    const recruiter = await updateRecruiter(id, body, userId);
    return NextResponse.json({ recruiter: toRecruiterJson(recruiter) });
  } catch (err) {
    return toErrorResponse(err, "api.recruiters.update");
  }
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    const userId = await requireUserId();
    const { id } = await params;
    const recruiter = await deleteRecruiter(id, userId);
    return NextResponse.json({ recruiter: toRecruiterJson(recruiter) });
  } catch (err) {
    return toErrorResponse(err, "api.recruiters.delete");
  }
}
