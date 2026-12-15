// Venue-specific form for the match narrative: how the home side has done AT
// HOME and the away side ON THE ROAD, plus goals over their last few
// matches. Built only from finished matches we store, and only matches that
// kicked off BEFORE this fixture, so a finished match's page shows the form
// going into it and never leaks its own result.
//
// Pure functions (no database access) so the thresholds and wording can be
// unit-tested. A statement is only made when there are enough matches behind
// it; with fewer, nothing is said rather than a thin sample dressed up.

import { homeAwaySplit, type SplitRecord, type TeamMatch } from "./team-pages";

// Fewer than this many matches at the venue: say nothing about that venue.
export const MIN_VENUE_MATCHES = 3;
// Recent-goals sentence needs this many matches per team, and looks at up to
// RECENT_WINDOW of them.
export const MIN_RECENT_MATCHES = 3;
export const RECENT_WINDOW = 5;

export interface VenueTeam {
  name: string;
  // Finished matches before this fixture, newest first.
  matches: TeamMatch[];
}

const perGame = (total: number, games: number) => (total / games).toFixed(1);

function venueSentence(name: string, venue: "home" | "away", r: SplitRecord): string {
  const where = venue === "home" ? "at home" : "away from home";
  const scored = perGame(r.goalsFor, r.played);
  const conceded = perGame(r.goalsAgainst, r.played);
  const matches = `${r.played} ${venue === "home" ? "home" : "away"} match${r.played === 1 ? "" : "es"}`;

  if (r.lost === 0) {
    return `${name} are unbeaten ${where} in the ${matches} we hold (${r.won} win${r.won === 1 ? "" : "s"}, ${r.drawn} draw${r.drawn === 1 ? "" : "s"}), scoring ${scored} and conceding ${conceded} a game.`;
  }
  if (r.won === 0) {
    return `${name} have not yet won ${where} in the ${matches} we hold (${r.drawn} draw${r.drawn === 1 ? "" : "s"}, ${r.lost} defeat${r.lost === 1 ? "" : "s"}), scoring ${scored} and conceding ${conceded} a game.`;
  }
  return `${where.charAt(0).toUpperCase()}${where.slice(1)}, ${name} have won ${r.won}, drawn ${r.drawn} and lost ${r.lost} of the ${matches} we hold, scoring ${scored} and conceding ${conceded} a game.`;
}

const points = (r: SplitRecord) => r.won * 3 + r.drawn;

export function venueFormSentences(home: VenueTeam, away: VenueTeam): string[] {
  const out: string[] = [];

  const homeAtHome = homeAwaySplit(home.matches).home;
  const awayOnRoad = homeAwaySplit(away.matches).away;
  const haveHome = homeAtHome.played >= MIN_VENUE_MATCHES;
  const haveAway = awayOnRoad.played >= MIN_VENUE_MATCHES;

  if (haveHome) out.push(venueSentence(home.name, "home", homeAtHome));
  if (haveAway) out.push(venueSentence(away.name, "away", awayOnRoad));

  // Which side has the better record at THIS venue, only when both are known.
  if (haveHome && haveAway) {
    const hp = points(homeAtHome) / homeAtHome.played;
    const ap = points(awayOnRoad) / awayOnRoad.played;
    const diff = Math.abs(hp - ap);
    if (diff < 0.3) {
      out.push(
        `On venue form there is little between them: ${home.name} average ${hp.toFixed(2)} points at home, ${away.name} ${ap.toFixed(2)} away.`,
      );
    } else {
      const homeBetter = hp > ap;
      out.push(
        `On venue form ${homeBetter ? home.name : away.name} come out ahead: ${home.name} average ${hp.toFixed(2)} points at home, ${away.name} ${ap.toFixed(2)} away.`,
      );
    }
  }

  // Goals over each side's last few matches, at any venue.
  const recent = (t: VenueTeam) => t.matches.slice(0, RECENT_WINDOW);
  const rh = recent(home);
  const ra = recent(away);
  if (rh.length >= MIN_RECENT_MATCHES && ra.length >= MIN_RECENT_MATCHES) {
    const sum = (ms: TeamMatch[], k: "scored" | "conceded") => ms.reduce((s, m) => s + m[k], 0);
    out.push(
      `In their latest recorded matches ${home.name} have scored ${perGame(sum(rh, "scored"), rh.length)} and conceded ${perGame(sum(rh, "conceded"), rh.length)} a game (last ${rh.length}), while ${away.name} are on ${perGame(sum(ra, "scored"), ra.length)} scored and ${perGame(sum(ra, "conceded"), ra.length)} conceded (last ${ra.length}).`,
    );
  }

  return out;
}
