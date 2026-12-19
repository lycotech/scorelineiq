import { test } from "node:test";
import assert from "node:assert/strict";
import { formatLocalKickoff } from "./local-time";

const kickoff = new Date("2026-12-18T20:00:00Z"); // Friday 20:00 UTC

test("a zone ahead of UTC shows its own clock time", () => {
  assert.match(formatLocalKickoff(kickoff, "Africa/Lagos")!, /^Fri,? 18 Dec,? 21:00$/);
  assert.match(formatLocalKickoff(kickoff, "Asia/Kolkata")!, /^Sat,? 19 Dec,? 01:30$/); // half-hour zone, next day
});

test("a zone behind UTC shows its own clock time", () => {
  assert.match(formatLocalKickoff(kickoff, "America/Sao_Paulo")!, /^Fri,? 18 Dec,? 17:00$/);
});

test("the date follows the zone across midnight", () => {
  assert.match(formatLocalKickoff(new Date("2026-12-18T23:30:00Z"), "Africa/Lagos")!, /^Sat,? 19 Dec,? 00:30$/);
});

test("daylight saving is applied for the match date, not today", () => {
  // London is UTC+0 in winter and UTC+1 in summer.
  assert.equal(formatLocalKickoff(new Date("2026-12-18T20:00:00Z"), "Europe/London"), null);
  assert.match(formatLocalKickoff(new Date("2026-07-18T20:00:00Z"), "Europe/London")!, /21:00$/);
});

test("UTC itself, a missing zone and an unknown zone all fall back to the UTC text", () => {
  assert.equal(formatLocalKickoff(kickoff, "UTC"), null);
  assert.equal(formatLocalKickoff(kickoff, "Etc/UTC"), null);
  assert.equal(formatLocalKickoff(kickoff, undefined), null);
  assert.equal(formatLocalKickoff(kickoff, "Not/AZone"), null);
});
