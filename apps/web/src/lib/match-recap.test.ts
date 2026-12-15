import { test } from "node:test";
import assert from "node:assert/strict";
import { buildMatchRecap, type RecapSnapshot } from "./match-recap";

const snap = (over: Partial<RecapSnapshot> = {}): RecapSnapshot => ({
  homeWinProbability: 0.62,
  drawProbability: 0.2,
  awayWinProbability: 0.18,
  predictedScoreHome: 2,
  predictedScoreAway: 0,
  over25Probability: 0.55,
  bttsProbability: 0.4,
  expectedGoals: 2.6,
  ...over,
});

const recap = (s: RecapSnapshot, homeScore: number, awayScore: number) =>
  buildMatchRecap({ home: "Alpha", away: "Beta", snapshot: s, homeScore, awayScore });

test("markets are matched one by one, and an exact score gets its own sentence", () => {
  const r = recap(snap(), 2, 0);
  // 1X2 home win, 2 goals is under 2.5 but the model leaned over: over/under misses.
  assert.equal(r.rows[0].matched, true);
  assert.equal(r.rows[1].matched, false);
  assert.equal(r.rows[2].matched, true); // leaned no, away did not score
  assert.equal(r.matchedCount, 2);
  assert.equal(r.rows[3].matched, true);
  assert.ok(r.sentences.some((t) => t.includes("exactly what happened")));
});

test("a strong lean that was right says so; a weak one is not oversold", () => {
  assert.match(recap(snap(), 1, 0).sentences[0], /strongest lean.*Alpha win at 62%/);
  const close = snap({ homeWinProbability: 0.4, drawProbability: 0.32, awayWinProbability: 0.28 });
  assert.match(recap(close, 1, 0).sentences[0], /never a decisive one/);
});

test("a miss names the real outcome and the chance the model gave it", () => {
  const r = recap(snap(), 0, 1);
  assert.equal(r.rows[0].matched, false);
  assert.match(r.sentences[0], /did not match.*Beta win, an outcome it had given 18%/);
  assert.match(r.sentences[0], /less likely results/);
});

test("a draw is described as a draw, and ties in 1X2 go to home as on the accuracy page", () => {
  const r = recap(snap({ homeWinProbability: 0.2, drawProbability: 0.6, awayWinProbability: 0.2 }), 1, 1);
  assert.equal(r.rows[0].forecast, "a draw 60%");
  assert.equal(r.rows[0].matched, true);
  const tie = recap(snap({ homeWinProbability: 0.4, drawProbability: 0.2, awayWinProbability: 0.4 }), 0, 0);
  assert.equal(tie.rows[0].forecast, "Alpha win 40%");
});

test("over/under and BTTS use the same 50% rule as the accuracy page", () => {
  const r = recap(snap({ over25Probability: 0.5, bttsProbability: 0.5 }), 2, 1);
  assert.equal(r.rows[1].forecast, "Over 50%");
  assert.equal(r.rows[1].matched, true); // 3 goals
  assert.equal(r.rows[2].forecast, "Yes 50%");
  assert.equal(r.rows[2].matched, true);
});

test("goals sentence compares the real total with the stored expectation, and is skipped without one", () => {
  assert.ok(recap(snap({ expectedGoals: 2.6 }), 5, 1).sentences.some((t) => /6 goals were scored, well above.*2\.6/.test(t)));
  assert.ok(recap(snap({ expectedGoals: 2.6 }), 1, 1).sentences.some((t) => /close to/.test(t)));
  assert.ok(recap(snap({ expectedGoals: 3.9 }), 0, 1).sentences.some((t) => /1 goal was scored, well below/.test(t)));
  assert.ok(!recap(snap({ expectedGoals: null }), 1, 1).sentences.some((t) => /expectation/.test(t)));
});

test("no betting language anywhere in the recap", () => {
  const r = recap(snap(), 0, 3);
  const text = [...r.sentences, ...r.rows.flatMap((x) => [x.market, x.forecast, x.actual])].join(" ").toLowerCase();
  for (const word of ["guarantee", "sure win", "bet now", "bet on", "tips"]) assert.ok(!text.includes(word), word);
});
