import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_STARRED, isStarred, parseStarred, tidyStarred, toggleStarred, type StarredMatch } from "./favourites";

const now = new Date("2026-12-10T12:00:00Z");
const match = (slug: string, kickoffAt: string): StarredMatch => ({ slug, home: "Home", away: "Away", kickoffAt });

test("parseStarred tolerates missing, broken and malformed storage", () => {
  assert.deepEqual(parseStarred(null), []);
  assert.deepEqual(parseStarred("not json"), []);
  assert.deepEqual(parseStarred('{"slug":"x"}'), []);
  const good = match("a", "2026-12-11T15:00:00Z");
  assert.deepEqual(parseStarred(JSON.stringify([good, { slug: 1 }, { ...good, kickoffAt: "nope" }])), [good]);
});

test("toggleStarred adds then removes", () => {
  const m = match("a", "2026-12-11T15:00:00Z");
  const added = toggleStarred([], m, now);
  assert.ok(isStarred(added, "a"));
  assert.deepEqual(toggleStarred(added, m, now), []);
});

test("tidyStarred drops old matches, duplicates, sorts and caps", () => {
  const list = [
    match("late", "2026-12-12T20:00:00Z"),
    match("old", "2026-12-06T12:00:00Z"), // more than 3 days before now
    match("early", "2026-12-11T12:00:00Z"),
    match("early", "2026-12-11T12:00:00Z"),
    match("recent", "2026-12-08T12:00:00Z"), // within 3 days: kept
  ];
  assert.deepEqual(
    tidyStarred(list, now).map((m) => m.slug),
    ["recent", "early", "late"],
  );
  const many = Array.from({ length: MAX_STARRED + 5 }, (_, i) =>
    match(`m${i}`, new Date(now.getTime() + i * 60_000).toISOString()),
  );
  assert.equal(tidyStarred(many, now).length, MAX_STARRED);
});
