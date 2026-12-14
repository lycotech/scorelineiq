import { test } from "node:test";
import assert from "node:assert/strict";
import { chooseStandingsRows, type StandingsRow, type StandingsTable } from "./standings-sync";

const row = (teamId: number, played: number, goalsFor = played * 2): StandingsRow => ({
  team: { id: teamId },
  playedGames: played,
  won: 0,
  draw: 0,
  lost: 0,
  points: 0,
  goalsFor,
  goalsAgainst: played,
  form: null,
});

const league: StandingsTable = { leagueId: "pl", competitionName: "Primeira Liga", type: "LEAGUE", rows: [row(1, 13), row(2, 13)] };
const cup: StandingsTable = { leagueId: "cl", competitionName: "UEFA Champions League", type: "CUP", rows: [row(1, 6), row(3, 6)] };

test("a league table wins over a cup table whichever is loaded last", () => {
  for (const tables of [[league, cup], [cup, league]]) {
    const chosen = chooseStandingsRows(tables, true);
    assert.equal(chosen.get(1)?.row.playedGames, 13);
    assert.equal(chosen.get(1)?.competitionName, "Primeira Liga");
  }
});

test("a team only in a cup table keeps its cup stats", () => {
  const chosen = chooseStandingsRows([league, cup], true);
  assert.equal(chosen.get(3)?.row.playedGames, 6);
  assert.equal(chosen.get(3)?.type, "CUP");
});

test("every team gets exactly one row", () => {
  assert.deepEqual([...chooseStandingsRows([cup, league], true).keys()].sort(), [1, 2, 3]);
});

test("with cups excluded, cup-only teams are left untouched", () => {
  const chosen = chooseStandingsRows([cup, league], false);
  assert.deepEqual([...chosen.keys()].sort(), [1, 2]);
});

test("between two tables of the same type the first one wins, every run", () => {
  const second: StandingsTable = { leagueId: "ol", competitionName: "Other League", type: "LEAGUE", rows: [row(1, 20)] };
  assert.equal(chooseStandingsRows([league, second], true).get(1)?.row.playedGames, 13);
  assert.equal(chooseStandingsRows([second, league], true).get(1)?.row.playedGames, 20);
});

test("each chosen row remembers which league it came from", () => {
  const chosen = chooseStandingsRows([cup, league], true);
  assert.equal(chosen.get(1)?.leagueId, "pl");
  assert.equal(chosen.get(3)?.leagueId, "cl");
});
