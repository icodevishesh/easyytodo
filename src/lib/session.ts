import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

// Used only outside production so contributors can run the app without extra setup.
const DEV_FALLBACK_SECRET = "insecure-dev-only-jwt-secret-do-not-deploy";

// This code is open source, so every string below is public knowledge. A deployment that
// signs sessions with one of them lets anyone forge a login cookie.
const PUBLIC_SECRETS = new Set([
  DEV_FALLBACK_SECRET,
  "default_jwt_secret_must_be_changed", // the old built-in fallback
  "replace-with-a-long-random-secret", // the placeholder in .env.example
]);

let cachedKey: Uint8Array | undefined;
let warnedAboutDevSecret = false;

/**
 * Resolved on first use, not at import, so `next build` doesn't need the secret.
 * In production a missing or publicly known JWT_SECRET throws instead of silently
 * signing sessions with a guessable key.
 */
function getKey(): Uint8Array {
  if (cachedKey) return cachedKey;

  const secret = process.env.JWT_SECRET;
  const usable = !!secret && !PUBLIC_SECRETS.has(secret);

  if (!usable) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "JWT_SECRET is missing or still a placeholder. Set it to a long random value, " +
          "e.g. `openssl rand -base64 32`, before running in production."
      );
    }
    if (!warnedAboutDevSecret) {
      warnedAboutDevSecret = true;
      console.warn("[session] JWT_SECRET is not set; using an insecure development secret.");
    }
  }

  cachedKey = new TextEncoder().encode(usable ? secret : DEV_FALLBACK_SECRET);
  return cachedKey;
}

export async function encrypt(payload: any) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getKey());
}

export async function decrypt(token: string | undefined): Promise<any> {
  if (!token) return null;
  // Outside the try on purpose: a misconfigured secret must fail loudly, not look like a bad token.
  const key = getKey();
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"],
    });
    return payload;
  } catch (error) {
    return null;
  }
}

export async function createSession(userId: string, email: string, name: string) {
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const sessionToken = await encrypt({ userId, email, name, expires: expiresAt.getTime() });
  
  const cookieStore = await cookies();
  cookieStore.set("session", sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires: expiresAt,
    path: "/",
  });
}

export async function getSession() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get("session")?.value;
  if (!sessionToken) return null;
  return decrypt(sessionToken);
}

export async function deleteSession() {
  const cookieStore = await cookies();
  cookieStore.delete("session");
}
