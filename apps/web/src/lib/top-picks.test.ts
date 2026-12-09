import { test } from "node:test";
import assert from "node:assert/strict";
import { pickTopFixtures } from "./top-picks";

const p = (h: number, d: number, a: number) => ({ homeWinProbability: h, drawProbability: d, awayWinProbability: a });
const fx = (slug: string, day: number, prediction: ReturnType<typeof p> | null) => ({
  slug,
  kickoffAt: new Date(Date.UTC(2026, 11, day)),
  prediction,
});

test("ranks by strongest single-result probability and skips fixtures with no prediction", () => {
  const out = pickTopFixtures(
    [fx("close", 1, p(0.36, 0.3, 0.34)), fx("none", 1, null), fx("strong", 2, p(0.1, 0.1, 0.8)), fx("mid", 1, p(0.5, 0.3, 0.2))],
    10,
  );
  assert.deepEqual(out.map((f) => f.slug), ["strong", "mid", "close"]);
});

test("respects the limit and breaks ties by kickoff then slug", () => {
  const out = pickTopFixtures(
    [fx("b", 3, p(0.6, 0.2, 0.2)), fx("a", 3, p(0.6, 0.2, 0.2)), fx("early", 2, p(0.6, 0.2, 0.2))],
    2,
  );
  assert.deepEqual(out.map((f) => f.slug), ["early", "a"]);
});
