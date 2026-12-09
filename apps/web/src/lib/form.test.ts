import { test } from "node:test";
import assert from "node:assert/strict";
import { applyForm, formBefore, type FinishedMatch } from "./form";

const d = (day: number) => new Date(Date.UTC(2026, 10, day, 15));
const m = (day: number, home: string, away: string, hs: number, as: number): FinishedMatch => ({
  kickoffAt: d(day),
  homeTeamId: home,
  awayTeamId: away,
  homeScore: hs,
  awayScore: as,
});

const matches = [
  m(1, "a", "b", 2, 0), // a W
  m(3, "c", "a", 1, 1), // a D
  m(5, "a", "c", 0, 3), // a L
  m(7, "b", "a", 0, 1), // a W
  m(9, "a", "b", 2, 2), // a D
  m(11, "c", "a", 2, 1), // a L
];

test("formBefore is oldest to newest and scored from the team's side", () => {
  assert.equal(formBefore(matches, "a", d(8)), "WDLW");
  assert.equal(formBefore(matches, "b", d(8)), "LL");
});

test("formBefore keeps only the last five before kickoff", () => {
  assert.equal(formBefore(matches, "a", d(12)), "DLWDL");
  // A match at the same kickoff time is not 'before' it.
  assert.equal(formBefore(matches, "a", d(11)), "WDLWD");
});

test("formBefore is null when nothing is stored", () => {
  assert.equal(formBefore(matches, "a", d(1)), null);
  assert.equal(formBefore(matches, "z", d(30)), null);
});

test("applyForm replaces each team's form as of that fixture", () => {
  const fixtures = [
    { kickoffAt: d(8), homeTeam: { id: "a", form: null, name: "A" }, awayTeam: { id: "z", form: "WWWWW", name: "Z" } },
  ];
  const [f] = applyForm(fixtures, matches);
  assert.equal(f.homeTeam.form, "WDLW");
  assert.equal(f.homeTeam.name, "A");
  assert.equal(f.awayTeam.form, null);
});
