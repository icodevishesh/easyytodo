/**
 * Standalone extraction worker process entry point. Run separately from the Next.js server:
 *   npm run worker
 * (Next's request lifecycle can't host a long-running BullMQ worker.)
 *
 * This file must load .env BEFORE any module that reads process.env at import time
 * (src/lib/mongodb.ts, src/lib/queue/redis.ts). Static `import` statements are hoisted
 * above all other code, so loading env vars here and dynamically importing the real
 * worker is what makes the ordering actually work.
 */
process.loadEnvFile(".env");

await import("./worker-main");
