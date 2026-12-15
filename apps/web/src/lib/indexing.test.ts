import { test } from "node:test";
import assert from "node:assert/strict";
import { isDateIndexable, isLeagueIndexable, isLeaguePageIndexable, isMatchIndexable } from "./indexing";

const good = { leagueName: "Premier League", hasPrediction: true, homePlayed: 10, awayPlayed: 10 };

test("placeholder-named leagues are not indexable", () => {
  assert.equal(isLeagueIndexable("League #138"), false);
  assert.equal(isLeagueIndexable("Premier League"), true);
});

test("a league page needs a real name and standings or upcoming fixtures", () => {
  const ok = { name: "Ligue 2", teamsWithStats: 20, upcomingFixtures: 10 };
  assert.equal(isLeaguePageIndexable(ok), true);
  // Winter break: standings alone are enough.
  assert.equal(isLeaguePageIndexable({ ...ok, upcomingFixtures: 0 }), true);
  // Fixtures alone are enough too.
  assert.equal(isLeaguePageIndexable({ ...ok, teamsWithStats: 0 }), true);
  // Nothing to show: not indexable.
  assert.equal(isLeaguePageIndexable({ ...ok, teamsWithStats: 0, upcomingFixtures: 0 }), false);
  // A placeholder name is never indexable, whatever it shows.
  assert.equal(isLeaguePageIndexable({ ...ok, name: "League #138" }), false);
});

test("a match needs a real league, a prediction and stats for both teams", () => {
  assert.equal(isMatchIndexable(good), true);
  assert.equal(isMatchIndexable({ ...good, leagueName: "League #5" }), false);
  assert.equal(isMatchIndexable({ ...good, hasPrediction: false }), false);
  assert.equal(isMatchIndexable({ ...good, homePlayed: null }), false);
  assert.equal(isMatchIndexable({ ...good, awayPlayed: 0 }), false);
});

test("a date page needs at least one real prediction", () => {
  assert.equal(isDateIndexable([]), false);
  assert.equal(isDateIndexable([{ leagueName: "Serie A", hasPrediction: false }]), false);
  assert.equal(isDateIndexable([{ leagueName: "Serie A", hasPrediction: true }]), true);
});
