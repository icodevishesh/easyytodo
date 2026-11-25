/** Today's date as an ISO "YYYY-MM-DD" string (UTC). */
export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}
