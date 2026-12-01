// A day with fewer fixtures than this is "quiet": the home page then adds
// a "Coming up next" list so visitors aren't left with a near-empty page.
export const QUIET_DAY_THRESHOLD = 5;
export const NEXT_MATCHES_LIMIT = 10;

export function isQuietDay(fixtureCount: number): boolean {
  return fixtureCount < QUIET_DAY_THRESHOLD;
}
