import { NextRequest, NextResponse } from "next/server";
import { decrypt } from "./lib/session";

const PUBLIC_ROUTES = ["/login", "/signup", "/forgot-password"];

/**
 * Proxy (Next.js 16 equivalent of middleware).
 *
 * Gating:
 * 1. Redirect unauthenticated users who try to access protected routes to /login.
 * 2. Redirect already-authenticated users away from /login and /signup back to /.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // API routes authenticate themselves per-request and return a JSON { error } body
  // (401, 404, etc.) instead of redirecting, since callers are fetch()/curl, not a browser.
  if (pathname.startsWith("/api/")) {
    return NextResponse.next({ request });
  }

  const sessionToken = request.cookies.get("session")?.value;
  const user = sessionToken ? await decrypt(sessionToken) : null;

  const isPublicRoute = PUBLIC_ROUTES.includes(pathname);

  // Docs are open to everyone, signed in or not.
  if (pathname === "/docs") {
    return NextResponse.next({ request });
  }

  // Signed-out visitors to the root see the landing page (URL stays "/").
  if (!user && pathname === "/") {
    return NextResponse.rewrite(new URL("/welcome", request.url));
  }

  // Unauthenticated user trying to reach a protected route → /login
  if (!user && !isPublicRoute && pathname !== "/welcome") {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Authenticated user hitting /login, /signup or the landing page → home
  if (user && (isPublicRoute || pathname === "/welcome")) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next({ request });
}

export const config = {
  matcher: [
    /*
     * Run on all routes except Next.js internals and static files.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
