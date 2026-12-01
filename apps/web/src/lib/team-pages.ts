// Rules and text for /team/<slug> pages. Pure functions so they can be tested
// without a database.
//
// Every sentence is derived from stored stats and is only emitted when the
// stat it needs exists (AGENTS.md rules 1 and 3): no placeholders, no invented
// numbers. Wording is statistical, never advice (rule 2).
import { isPlaceholderLeagueName } from "./league-names";

// A team page is only generated for teams the main pipeline has standings
// for. Teams that only came from the manual secondary import have no stats,
// and a page for them would be thin, near-duplicate content. Leagues still
// carrying a placeholder name are excluded too, so "League #123" never
// appears in a title.
export function isTeamPageEligible(team: { played: number | null; leagueName: string }): boolean {
  return team.played !== null && team.played >= 1 && !isPlaceholderLeagueName(team.leagueName);
}

export function ordinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export type FormLetter = "W" | "D" | "L";

export interface RecentResult {
  scored: number;
  conceded: number;
}

export function resultLetter(r: RecentResult): FormLetter {
  return r.scored > r.conceded ? "W" : r.scored < r.conceded ? "L" : "D";
}

export interface TeamSummaryInput {
  name: string;
  leagueName: string;
  played: number;
  won: number | null;
  draw: number | null;
  lost: number | null;
  goalsFor: number | null;
  goalsAgainst: number | null;
  points: number | null;
  // 1-based position in the standings we hold, and how many teams are in it.
  leagueRank: number | null;
  leagueSize: number;
  // Goals scored per game, averaged over the teams in the same standings.
  leagueAvgGoalsPerGame: number | null;
  eloRating: number | null;
  eloRank: number | null;
  // Most recent finished matches, newest first.
  recent: RecentResult[];
}

const fixed = (n: number, digits = 2) => n.toFixed(digits);

export function buildTeamSummary(t: TeamSummaryInput): string[] {
  const out: string[] = [];

  // 1. Record and table position.
  if (t.points !== null && t.won !== null && t.draw !== null && t.lost !== null) {
    const record = `${t.won} win${t.won === 1 ? "" : "s"}, ${t.draw} draw${t.draw === 1 ? "" : "s"} and ${t.lost} defeat${t.lost === 1 ? "" : "s"}`;
    const base = `${t.name} have ${t.points} point${t.points === 1 ? "" : "s"} from ${t.played} ${t.leagueName} game${t.played === 1 ? "" : "s"} (${record})`;
    if (t.leagueRank !== null && t.leagueSize >= 3) {
      const third = t.leagueSize / 3;
      const where =
        t.leagueRank === 1
          ? "top of"
          : t.leagueRank <= third
            ? `${ordinal(t.leagueRank)} of ${t.leagueSize} in the upper part of`
            : t.leagueRank > t.leagueSize - third
              ? `${ordinal(t.leagueRank)} of ${t.leagueSize} in the lower part of`
              : `${ordinal(t.leagueRank)} of ${t.leagueSize} in the middle of`;
      out.push(`${base}, which places them ${where} the standings we hold.`);
    } else {
      out.push(`${base}.`);
    }
  }

  // 2. Scoring and conceding rates, against the league average when known.
  if (t.goalsFor !== null && t.goalsAgainst !== null && t.played > 0) {
    const gf = t.goalsFor / t.played;
    const ga = t.goalsAgainst / t.played;
    let sentence = `They are scoring ${fixed(gf)} goals per game and conceding ${fixed(ga)}`;
    if (t.leagueAvgGoalsPerGame !== null) {
      const diff = gf - t.leagueAvgGoalsPerGame;
      const avg = fixed(t.leagueAvgGoalsPerGame);
      if (Math.abs(diff) < 0.1) sentence += `; the league average for scoring is ${avg}`;
      else if (diff > 0) sentence += `, with their scoring rate above the league average of ${avg}`;
      else sentence += `, with their scoring rate below the league average of ${avg}`;
    }
    out.push(`${sentence}.`);
  }

  // 3. Recent form from the finished matches stored for this team.
  if (t.recent.length >= 2) {
    const letters = t.recent.map(resultLetter);
    const pts = letters.reduce((sum, l) => sum + (l === "W" ? 3 : l === "D" ? 1 : 0), 0);
    const scored = t.recent.reduce((s, r) => s + r.scored, 0);
    const conceded = t.recent.reduce((s, r) => s + r.conceded, 0);
    out.push(
      `In their last ${t.recent.length} recorded match${t.recent.length === 1 ? "" : "es"} (newest first: ${letters.join(" ")}) they took ${pts} point${pts === 1 ? "" : "s"}, scoring ${scored} and conceding ${conceded}.`,
    );
  }

  // 4. Elo, only when it has moved off the 1500 starting value (otherwise
  // every team ties and the rank says nothing).
  if (t.eloRating !== null && t.eloRank !== null && Math.round(t.eloRating) !== 1500 && t.leagueSize >= 3) {
    out.push(
      `Our Elo-style strength rating for ${t.name} is ${Math.round(t.eloRating)}, ${ordinal(t.eloRank)} of ${t.leagueSize} teams in this league. The rating feeds into the match predictions and updates after each scored result.`,
    );
  }

  return out;
}

// ---- Home / away split and model record (computed from stored matches) ----

export interface TeamMatch {
  isHome: boolean;
  scored: number;
  conceded: number;
}

export interface SplitRecord {
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
}

export function homeAwaySplit(matches: TeamMatch[]): { home: SplitRecord; away: SplitRecord } {
  const blank = (): SplitRecord => ({ played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0 });
  const out = { home: blank(), away: blank() };
  for (const m of matches) {
    const r = m.isHome ? out.home : out.away;
    r.played += 1;
    r.goalsFor += m.scored;
    r.goalsAgainst += m.conceded;
    if (m.scored > m.conceded) r.won += 1;
    else if (m.scored === m.conceded) r.drawn += 1;
    else r.lost += 1;
  }
  return out;
}

// Below this many scored matches the share is noise, so no model-record
// section is shown for the team at all.
export const MIN_MODEL_RECORD_MATCHES = 3;

export type OneXTwo = "HOME_WIN" | "DRAW" | "AWAY_WIN";

export function predictedOneXTwo(p: { home: number; draw: number; away: number }): OneXTwo {
  const max = Math.max(p.home, p.draw, p.away);
  if (max === p.home) return "HOME_WIN";
  if (max === p.draw) return "DRAW";
  return "AWAY_WIN";
}

// Counts how often the pre-kickoff 1X2 call matched the real result, over
// matches that have both a recorded pre-kickoff prediction and a result.
// Returns null when the sample is too small to show.
export function modelRecord(
  items: Array<{ predicted: OneXTwo; actual: OneXTwo }>,
): { total: number; matched: number } | null {
  if (items.length < MIN_MODEL_RECORD_MATCHES) return null;
  return { total: items.length, matched: items.filter((i) => i.predicted === i.actual).length };
}
