/** A job in "applied" with no status change for this many days is flagged for follow-up. */
export const FOLLOW_UP_AFTER_DAYS = 10;

/** A job in "applied" with no status change for this many days is auto-marked "no_response" (daily cron, Phase 5). */
export const AUTO_NO_RESPONSE_AFTER_DAYS = 30;

export const DAY_MS = 24 * 60 * 60 * 1000;
