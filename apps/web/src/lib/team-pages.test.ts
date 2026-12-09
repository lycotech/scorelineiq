import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildTeamSummary,
  homeAwaySplit,
  isTeamPageEligible,
  modelRecord,
  ordinal,
  predictedOneXTwo,
  resultLetter,
  type TeamSummaryInput,
} from "./team-pages";

const base: TeamSummaryInput = {
  name: "Alpha FC",
  leagueName: "Test League",
  played: 10,
  won: 6,
  draw: 2,
  lost: 2,
  goalsFor: 20,
  goalsAgainst: 9,
  points: 20,
  leagueRank: 2,
  leagueSize: 20,
  leagueAvgGoalsPerGame: 1.4,
  eloRating: 1560.4,
  eloRank: 3,
  recent: [
    { scored: 2, conceded: 0 },
    { scored: 1, conceded: 1 },
    { scored: 0, conceded: 3 },
  ],
};

test("eligibility needs standings data and a real league name", () => {
  assert.equal(isTeamPageEligible({ played: 5, leagueName: "Premier League" }), true);
  assert.equal(isTeamPageEligible({ played: null, leagueName: "Premier League" }), false);
  assert.equal(isTeamPageEligible({ played: 0, leagueName: "Premier League" }), false);
  assert.equal(isTeamPageEligible({ played: 5, leagueName: "League #110" }), false);
});

test("ordinals", () => {
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22, 101, 111].map(ordinal), [
    "1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "101st", "111th",
  ]);
});

test("result letters", () => {
  assert.equal(resultLetter({ scored: 2, conceded: 1 }), "W");
  assert.equal(resultLetter({ scored: 1, conceded: 1 }), "D");
  assert.equal(resultLetter({ scored: 0, conceded: 1 }), "L");
});

test("summary states only figures from the input", () => {
  const text = buildTeamSummary(base).join(" ");
  assert.match(text, /20 points from 10 Test League games \(6 wins, 2 draws and 2 defeats\)/);
  assert.match(text, /2nd of 20 in the upper part of the standings/);
  assert.match(text, /2\.00 goals per game and conceding 0\.90/);
  assert.match(text, /above the league average of 1\.40/);
  assert.match(text, /last 3 recorded matches \(newest first: W D L\) they took 4 points, scoring 3 and conceding 4/);
  assert.match(text, /rating for Alpha FC is 1560, 3rd of 20/);
});

test("sentences are skipped when their data is missing", () => {
  const sparse = buildTeamSummary({
    ...base,
    won: null, draw: null, lost: null, points: null,
    goalsFor: null, goalsAgainst: null, recent: [{ scored: 1, conceded: 0 }], eloRating: 1500, eloRank: 1,
  });
  assert.deepEqual(sparse, []);
});

test("rank wording follows position and the summary never uses betting language", () => {
  const top = buildTeamSummary({ ...base, leagueRank: 1 }).join(" ");
  assert.match(top, /top of the standings/);
  const bottom = buildTeamSummary({ ...base, leagueRank: 19 }).join(" ");
  assert.match(bottom, /19th of 20 in the lower part of/);
  const mid = buildTeamSummary({ ...base, leagueRank: 10 }).join(" ");
  assert.match(mid, /10th of 20 in the middle of/);
  for (const t of [top, bottom, mid]) assert.doesNotMatch(t, /guarantee|sure win|bet now|tip/i);
});

test("an Elo rating still at the 1500 start is not reported", () => {
  const text = buildTeamSummary({ ...base, eloRating: 1500.2 }).join(" ");
  assert.doesNotMatch(text, /Elo/);
});

test("homeAwaySplit separates home and away and counts W/D/L and goals", () => {
  const split = homeAwaySplit([
    { isHome: true, scored: 2, conceded: 0 },
    { isHome: true, scored: 1, conceded: 1 },
    { isHome: false, scored: 0, conceded: 3 },
  ]);
  assert.deepEqual(split.home, { played: 2, won: 1, drawn: 1, lost: 0, goalsFor: 3, goalsAgainst: 1 });
  assert.deepEqual(split.away, { played: 1, won: 0, drawn: 0, lost: 1, goalsFor: 0, goalsAgainst: 3 });
});

test("predictedOneXTwo picks the largest probability", () => {
  assert.equal(predictedOneXTwo({ home: 0.5, draw: 0.3, away: 0.2 }), "HOME_WIN");
  assert.equal(predictedOneXTwo({ home: 0.2, draw: 0.5, away: 0.3 }), "DRAW");
  assert.equal(predictedOneXTwo({ home: 0.2, draw: 0.3, away: 0.5 }), "AWAY_WIN");
});

test("modelRecord is hidden below the minimum sample and counts matches above it", () => {
  assert.equal(modelRecord([{ predicted: "DRAW", actual: "DRAW" }]), null);
  const r = modelRecord([
    { predicted: "HOME_WIN", actual: "HOME_WIN" },
    { predicted: "DRAW", actual: "AWAY_WIN" },
    { predicted: "AWAY_WIN", actual: "AWAY_WIN" },
  ]);
  assert.deepEqual(r, { total: 3, matched: 2 });
});
