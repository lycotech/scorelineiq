import { test } from "node:test";
import assert from "node:assert/strict";
import { summarizeHeadToHead } from "./head-to-head";

test("counts wins for each side regardless of which ground the meeting was on", () => {
  const h = summarizeHeadToHead("A", [
    { homeTeamId: "A", homeScore: 2, awayScore: 0 }, // A win
    { homeTeamId: "B", homeScore: 1, awayScore: 3 }, // A win (away)
    { homeTeamId: "B", homeScore: 2, awayScore: 1 }, // B win
    { homeTeamId: "A", homeScore: 1, awayScore: 1 }, // draw
  ]);
  assert.deepEqual(h, { total: 4, homeSideWins: 2, awaySideWins: 1, draws: 1 });
});

test("no meetings gives zeros", () => {
  assert.deepEqual(summarizeHeadToHead("A", []), { total: 0, homeSideWins: 0, awaySideWins: 0, draws: 0 });
});
