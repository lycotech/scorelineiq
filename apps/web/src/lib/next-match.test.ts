import { test } from "node:test";
import assert from "node:assert/strict";
import { buildNextMatch, type NextMatchInput, type NextMatchPrediction } from "./next-match";

const prediction: NextMatchPrediction = {
  homeWinProbability: 0.5,
  drawProbability: 0.3,
  awayWinProbability: 0.2,
  predictedScoreHome: 2,
  predictedScoreAway: 1,
  expectedGoals: 2.84,
  over25Probability: 0.58,
  bttsProbability: 0.52,
};

const base: NextMatchInput = {
  teamName: "Alpha",
  teamElo: 1560,
  teamForm: "WDLWW",
  opponentName: "Beta",
  opponentElo: 1520,
  opponentForm: "LLDWL",
  isHome: true,
  leagueName: "Test League",
  sameLeague: true,
  kickoffAt: new Date("2026-12-19T15:00:00Z"),
  prediction,
};

test("a home fixture reads from the team's side, with the stored numbers", () => {
  const out = buildNextMatch(base);
  assert.match(out[0], /^Alpha host Beta in a Test League fixture on Saturday,? 19 December 2026 \(15:00 UTC\)\.$/);
  assert.equal(out[1], "Our model puts Alpha at 50% to win, 30% for a draw and 20% for Beta.");
  assert.equal(out[2], "The single most likely scoreline is Alpha 2–1 Beta from 2.8 expected goals in total.");
  assert.equal(out[3], "It rates the chance of over 2.5 goals at 58% and of both teams scoring at 52%.");
});

test("an away fixture swaps the win figures and keeps the scoreline home-first", () => {
  const out = buildNextMatch({ ...base, isHome: false });
  assert.match(out[0], /^Alpha travel to Beta in a Test League fixture on/);
  assert.equal(out[1], "Our model puts Alpha at 20% to win, 30% for a draw and 50% for Beta.");
  assert.match(out[2], /is Beta 2–1 Alpha/);
});

test("with no stored prediction it says pending and quotes no numbers", () => {
  const out = buildNextMatch({ ...base, prediction: null });
  assert.match(out[1], /pending/);
  assert.ok(!out.some((s) => /Our model puts|likely scoreline|over 2\.5/.test(s)));
});

test("expected goals are left out when none are stored", () => {
  const out = buildNextMatch({ ...base, prediction: { ...prediction, expectedGoals: null } });
  assert.equal(out[2], "The single most likely scoreline is Alpha 2–1 Beta.");
});

test("the shown percentages always add up to 100", () => {
  const out = buildNextMatch({
    ...base,
    prediction: { ...prediction, homeWinProbability: 0.335, drawProbability: 0.335, awayWinProbability: 0.33 },
  });
  const nums = [...out[1].matchAll(/(\d+)%/g)].map((m) => Number(m[1]));
  assert.equal(nums.reduce((a, b) => a + b, 0), 100);
});

test("Elo gap is named in favour of the higher-rated side", () => {
  const out = buildNextMatch(base).join(" ");
  assert.match(out, /Alpha are rated 1560 and Beta 1520: a gap of 40 points in favour of Alpha\./);
  const flipped = buildNextMatch({ ...base, teamElo: 1520, opponentElo: 1561 }).join(" ");
  assert.match(flipped, /a gap of 41 points in favour of Beta\./);
});

test("Elo is skipped across leagues, when unmoved, or when missing", () => {
  const has = (i: Partial<NextMatchInput>) => buildNextMatch({ ...base, ...i }).some((s) => /Elo-style/.test(s));
  assert.equal(has({ sameLeague: false }), false);
  assert.equal(has({ teamElo: 1500 }), false);
  assert.equal(has({ opponentElo: 1500 }), false);
  assert.equal(has({ opponentElo: null }), false);
  assert.equal(has({}), true);
});

test("equal ratings say the sides are level", () => {
  const out = buildNextMatch({ ...base, teamElo: 1540, opponentElo: 1540 }).join(" ");
  assert.match(out, /level on that scale/);
});

test("form names both sides when both have enough results", () => {
  const out = buildNextMatch(base).join(" ");
  assert.match(out, /stored form reads WDLWW for Alpha and LLDWL for Beta \(oldest to newest\)/);
});

test("form falls back to the team alone, and is dropped when too short", () => {
  const solo = buildNextMatch({ ...base, opponentForm: null }).join(" ");
  assert.match(solo, /Alpha's last 5 stored results read WDLWW/);
  const short = buildNextMatch({ ...base, teamForm: "W", opponentForm: "L" });
  assert.ok(!short.some((s) => /stored form|stored results/.test(s)));
  const none = buildNextMatch({ ...base, teamForm: null });
  assert.ok(!none.some((s) => /stored form|stored results/.test(s)));
});

test("no betting-incitement wording", () => {
  const text = buildNextMatch(base).join(" ").toLowerCase();
  for (const bad of ["guaranteed", "sure win", "bet now", "odds"]) assert.ok(!text.includes(bad), bad);
});
