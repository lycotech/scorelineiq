// Which pages are substantial enough to ask search engines to index. A page
// that fails stays reachable and linked ("noindex, follow"), but is left out
// of the sitemap. One place, so page metadata and the sitemap can't disagree.
import { isPlaceholderLeagueName } from "./league-names";

export const NOINDEX = { index: false, follow: true } as const;

export function isLeagueIndexable(leagueName: string): boolean {
  return !isPlaceholderLeagueName(leagueName);
}

// A league hub page is worth indexing only if it has a real name AND shows
// something: a standings table (teams with season stats) or upcoming
// fixtures. Otherwise it is a heading, a one-line "no fixtures" message and
// boilerplate. It stays reachable and linked, and drops out of the sitemap;
// it is indexable again as soon as it has standings or fixtures.
export function isLeaguePageIndexable(league: {
  name: string;
  teamsWithStats: number;
  upcomingFixtures: number;
}): boolean {
  return isLeagueIndexable(league.name) && (league.teamsWithStats > 0 || league.upcomingFixtures > 0);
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
