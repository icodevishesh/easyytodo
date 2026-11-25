import { beforeEach, describe, expect, it, vi } from "vitest";

const { fakeRedis } = vi.hoisted(() => {
  const store = new Map<string, number>();
  return {
    fakeRedis: {
      store,
      incr: vi.fn(async (key: string) => {
        const next = (store.get(key) ?? 0) + 1;
        store.set(key, next);
        return next;
      }),
      expire: vi.fn(async () => 1),
    },
  };
});

vi.mock("@/lib/queue/redis", () => ({ getRedis: () => fakeRedis }));
// api-error.ts -> logger.ts -> mongodb.ts, which needs MONGODB_URI; not relevant to rate limiting itself.
vi.mock("@/lib/logger", () => ({ logEvent: vi.fn() }));

const { checkRateLimit } = await import("../rate-limit");

beforeEach(() => {
  fakeRedis.store.clear();
  fakeRedis.incr.mockClear();
  fakeRedis.expire.mockClear();
});

describe("checkRateLimit", () => {
  it("allows requests under the limit", async () => {
    for (let i = 0; i < 3; i++) {
      await expect(checkRateLimit("user-a", 3, 3600)).resolves.toBeUndefined();
    }
  });

  it("throws a 429 once the limit is exceeded", async () => {
    for (let i = 0; i < 3; i++) await checkRateLimit("user-a", 3, 3600);
    await expect(checkRateLimit("user-a", 3, 3600)).rejects.toMatchObject({ status: 429, code: "rate_limited" });
  });

  it("sets an expiry only on the first increment in a window", async () => {
    await checkRateLimit("user-b", 5, 3600);
    await checkRateLimit("user-b", 5, 3600);
    expect(fakeRedis.expire).toHaveBeenCalledTimes(1);
  });

  it("tracks separate keys independently", async () => {
    for (let i = 0; i < 3; i++) await checkRateLimit("user-c", 3, 3600);
    await expect(checkRateLimit("user-d", 3, 3600)).resolves.toBeUndefined();
  });
});
