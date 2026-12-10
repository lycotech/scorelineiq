import { test } from "node:test";
import assert from "node:assert/strict";
import { marketHappened, marketLeansYes, marketRecord, rankByMarket } from "./goal-markets";

test("marketHappened counts goals correctly", () => {
  assert.equal(marketHappened("over25", 2, 1), true);
  assert.equal(marketHappened("over25", 2, 0), false);
  assert.equal(marketHappened("btts", 1, 1), true);
  assert.equal(marketHappened("btts", 3, 0), false);
});

test("marketLeansYes is 50% and above", () => {
  assert.equal(marketLeansYes(0.5), true);
  assert.equal(marketLeansYes(0.499), false);
});

const fx = (slug: string, over: number, btts: number, hour = 12) => ({
  slug,
  kickoffAt: new Date(Date.UTC(2026, 11, 12, hour)),
  prediction: { over25Probability: over, bttsProbability: btts },
});

test("rankByMarket orders by the chosen market and skips pending predictions", () => {
  const list = [fx("a", 0.4, 0.7), fx("b", 0.8, 0.3), { slug: "c", kickoffAt: new Date(), prediction: null }, fx("d", 0.8, 0.5, 9)];
  assert.deepEqual(rankByMarket(list, "over25", 10).map((f) => f.slug), ["d", "b", "a"]);
  assert.deepEqual(rankByMarket(list, "btts", 2).map((f) => f.slug), ["a", "d"]);
});

test("marketRecord counts matched leans over finished matches only", () => {
  const rows = [
    { over25Probability: 0.7, bttsProbability: 0.6, result: { homeScore: 2, awayScore: 1 } }, // over yes/yes, btts yes/yes
    { over25Probability: 0.6, bttsProbability: 0.4, result: { homeScore: 1, awayScore: 0 } }, // over yes/no, btts no/no
    { over25Probability: 0.3, bttsProbability: 0.7, result: { homeScore: 0, awayScore: 0 } }, // over no/no, btts yes/no
    { over25Probability: 0.9, bttsProbability: 0.9, result: null }, // not finished
  ];
  assert.deepEqual(marketRecord("over25", rows), { total: 3, matched: 2 });
  assert.deepEqual(marketRecord("btts", rows), { total: 3, matched: 2 });
});
