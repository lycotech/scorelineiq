// Which pages are substantial enough to ask search engines to index. A page
// that fails stays reachable and linked ("noindex, follow"), but is left out
// of the sitemap. One place, so page metadata and the sitemap can't disagree.
import { isPlaceholderLeagueName } from "./league-names";

export const NOINDEX = { index: false, follow: true } as const;

export function isLeagueIndexable(leagueName: string): boolean {
  return !isPlaceholderLeagueName(leagueName);
}

// A match page needs a real league name, a stored prediction, and season
// stats for both teams; without them it is a near-empty template.
export function isMatchIndexable(match: {
  leagueName: string;
  hasPrediction: boolean;
  homePlayed: number | null;
  awayPlayed: number | null;
}): boolean {
  return (
    isLeagueIndexable(match.leagueName) &&
    match.hasPrediction &&
    (match.homePlayed ?? 0) > 0 &&
    (match.awayPlayed ?? 0) > 0
  );
}

// A date page is worth indexing only if it lists at least one prediction.
export function isDateIndexable(fixtures: Array<{ leagueName: string; hasPrediction: boolean }>): boolean {
  return fixtures.some((f) => f.hasPrediction && isLeagueIndexable(f.leagueName));
}
