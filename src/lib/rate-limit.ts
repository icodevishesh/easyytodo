import { getRedis } from "./queue/redis";
import { ApiError } from "./api-error";

/** Fixed-window counter in Redis. Throws a 429 ApiError once `limit` is exceeded within `windowSeconds`. */
export async function checkRateLimit(key: string, limit: number, windowSeconds: number): Promise<void> {
  const redis = getRedis();
  const fullKey = `ratelimit:${key}`;
  const count = await redis.incr(fullKey);
  if (count === 1) {
    await redis.expire(fullKey, windowSeconds);
  }
  if (count > limit) {
    throw new ApiError(429, "rate_limited", "Too many requests — please try again later.");
  }
}
