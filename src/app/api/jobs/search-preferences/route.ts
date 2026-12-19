import { NextRequest, NextResponse } from "next/server";
import { requireUserId } from "@/lib/api-auth";
import { readJsonBody, toErrorResponse } from "@/lib/api-error";
import { getSearchPreferences, saveSearchPreferences } from "@/lib/jobs/search-preferences";
import { searchPreferencesSchema } from "@/lib/jobs/search-types";

export async function GET() {
  try {
    const userId = await requireUserId();
    const preferences = await getSearchPreferences(userId);
    return NextResponse.json({ preferences });
  } catch (err) {
    return toErrorResponse(err, "api.jobs.search_preferences.get");
  }
}

export async function PUT(request: NextRequest) {
  try {
    const userId = await requireUserId();
    const prefs = searchPreferencesSchema.parse(await readJsonBody(request));
    const preferences = await saveSearchPreferences(userId, prefs);
    return NextResponse.json({ preferences });
  } catch (err) {
    return toErrorResponse(err, "api.jobs.search_preferences.put");
  }
}
