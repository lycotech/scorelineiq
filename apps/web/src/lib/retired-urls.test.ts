import { test } from "node:test";
import assert from "node:assert/strict";
import { RETIRED_LEAGUE_REDIRECTS, RETIRED_MATCH_REDIRECTS, RETIRED_LEAGUE_SLUGS, RETIRED_MATCH_SLUGS } from "./retired-urls";

test("no redirect points at another retired URL (no chains or loops)", () => {
  for (const [from, to] of RETIRED_MATCH_REDIRECTS) {
    assert.notEqual(from, to);
    assert.equal(RETIRED_MATCH_SLUGS.has(to), false, to);
  }
  for (const [from, to] of RETIRED_LEAGUE_REDIRECTS) {
    assert.notEqual(from, to);
    assert.equal(RETIRED_LEAGUE_SLUGS.has(to), false, to);
  }
});

test("sources are unique", () => {
  assert.equal(RETIRED_MATCH_SLUGS.size, RETIRED_MATCH_REDIRECTS.length);
  assert.equal(RETIRED_LEAGUE_SLUGS.size, RETIRED_LEAGUE_REDIRECTS.length);
});
