import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ cookies: vi.fn() }));

// The key is cached per module instance, so load a fresh copy for every case.
async function loadSession() {
  vi.resetModules();
  return import("../session");
}

describe("session secret handling", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("signs and verifies with a real secret in production", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("JWT_SECRET", "a-real-secret-that-only-this-deployment-knows");
    const { encrypt, decrypt } = await loadSession();

    const payload = await decrypt(await encrypt({ userId: "u1" }));
    expect(payload).toMatchObject({ userId: "u1" });
  });

  it("refuses to run in production without JWT_SECRET", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("JWT_SECRET", "");
    const { encrypt, decrypt } = await loadSession();

    await expect(encrypt({ userId: "u1" })).rejects.toThrow(/JWT_SECRET/);
    await expect(decrypt("anything")).rejects.toThrow(/JWT_SECRET/);
  });

  it.each([
    "default_jwt_secret_must_be_changed",
    "replace-with-a-long-random-secret",
    "insecure-dev-only-jwt-secret-do-not-deploy",
  ])("refuses the publicly known secret %s in production", async (secret) => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("JWT_SECRET", secret);
    const { encrypt } = await loadSession();

    await expect(encrypt({ userId: "u1" })).rejects.toThrow(/JWT_SECRET/);
  });

  it("falls back to a dev secret outside production, with a warning", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("JWT_SECRET", "");
    const { encrypt, decrypt } = await loadSession();

    const payload = await decrypt(await encrypt({ userId: "u1" }));
    expect(payload).toMatchObject({ userId: "u1" });
    expect(console.warn).toHaveBeenCalledOnce();
  });

  it("does not need the secret just to import the module (e.g. during next build)", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("JWT_SECRET", "");
    await expect(loadSession()).resolves.toBeDefined();
  });

  it("still returns null for a missing token without touching the secret", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("JWT_SECRET", "");
    const { decrypt } = await loadSession();

    await expect(decrypt(undefined)).resolves.toBeNull();
  });
});
