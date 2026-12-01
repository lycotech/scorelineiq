import { test } from "node:test";
import assert from "node:assert/strict";
import { isQuietDay, QUIET_DAY_THRESHOLD } from "./quiet-day";

test("a day with fewer fixtures than the threshold is quiet", () => {
  assert.equal(isQuietDay(0), true);
  assert.equal(isQuietDay(1), true);
  assert.equal(isQuietDay(QUIET_DAY_THRESHOLD - 1), true);
});

test("a day at or above the threshold is not quiet", () => {
  assert.equal(isQuietDay(QUIET_DAY_THRESHOLD), false);
  assert.equal(isQuietDay(40), false);
});
