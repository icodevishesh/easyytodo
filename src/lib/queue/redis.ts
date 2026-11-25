import IORedis from "ioredis";

if (!process.env.REDIS_URL) {
  throw new Error('Invalid/Missing environment variable: "REDIS_URL"');
}

const globalWithRedis = global as typeof globalThis & { _redisClient?: IORedis };

/** Shared connection for BullMQ and rate limiting. maxRetriesPerRequest: null is required by BullMQ. */
export function getRedis(): IORedis {
  if (!globalWithRedis._redisClient) {
    globalWithRedis._redisClient = new IORedis(process.env.REDIS_URL!, { maxRetriesPerRequest: null });
  }
  return globalWithRedis._redisClient;
}
