import { test } from "node:test";
import assert from "node:assert/strict";
import { averageGoalsPerGame } from "./league-average";

test("is total goals over total games, not an average of per-team rates", () => {
  // 30 goals in 10 games and 2 goals in 1 game: 32 / 11, not (3 + 2) / 2.
  assert.equal(averageGoalsPerGame([{ goalsFor: 30, played: 10 }, { goalsFor: 2, played: 1 }]), 32 / 11);
});

test("ignores teams without usable stats", () => {
  const teams = [
    { goalsFor: 20, played: 10 },
    { goalsFor: null, played: 8 },
    { goalsFor: 5, played: null },
    { goalsFor: 5, played: 0 },
  ];
  assert.equal(averageGoalsPerGame(teams), 2);
});

test("is null when no team has usable stats", () => {
  assert.equal(averageGoalsPerGame([]), null);
  assert.equal(averageGoalsPerGame([{ goalsFor: null, played: null }]), null);
});
