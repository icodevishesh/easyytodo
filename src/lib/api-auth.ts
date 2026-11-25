import { getSession } from "@/lib/session";
import { ApiError } from "@/lib/api-error";

/** Resolves the current user's id for a route handler, or throws a 401 ApiError. */
export async function requireUserId(): Promise<string> {
  const session = await getSession();
  const userId = session?.userId;
  if (!userId || typeof userId !== "string") {
    throw new ApiError(401, "unauthorized", "Sign in required");
  }
  return userId;
}
