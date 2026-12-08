import { test } from "node:test";
import assert from "node:assert/strict";
import { isDateIndexable, isLeagueIndexable, isMatchIndexable } from "./indexing";

const good = { leagueName: "Premier League", hasPrediction: true, homePlayed: 10, awayPlayed: 10 };

test("placeholder-named leagues are not indexable", () => {
  assert.equal(isLeagueIndexable("League #138"), false);
  assert.equal(isLeagueIndexable("Premier League"), true);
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
