import { test } from "node:test";
import assert from "node:assert/strict";
import { dayHref, dayOffset, relativeDayLabel, weekendSaturday } from "./day-links";

// Thursday 10 December 2026, mid-afternoon UTC.
const today = new Date("2026-12-10T15:30:00Z");
const day = (iso: string) => new Date(`${iso}T00:00:00Z`);

test("dayOffset ignores the time of day", () => {
  assert.equal(dayOffset(day("2026-12-10"), today), 0);
  assert.equal(dayOffset(day("2026-12-09"), today), -1);
  assert.equal(dayOffset(day("2026-12-19"), today), 9);
});

test("relativeDayLabel names only yesterday, today and tomorrow", () => {
  assert.equal(relativeDayLabel(day("2026-12-09"), today), "Yesterday");
  assert.equal(relativeDayLabel(day("2026-12-10"), today), "Today");
  assert.equal(relativeDayLabel(day("2026-12-11"), today), "Tomorrow");
  assert.equal(relativeDayLabel(day("2026-12-12"), today), null);
});

test("weekendSaturday is this weekend's Saturday", () => {
  assert.equal(weekendSaturday(today).toISOString(), "2026-12-12T00:00:00.000Z"); // Thu -> Sat
  assert.equal(weekendSaturday(new Date("2026-12-12T09:00:00Z")).toISOString(), "2026-12-12T00:00:00.000Z"); // Sat
  assert.equal(weekendSaturday(new Date("2026-12-13T22:00:00Z")).toISOString(), "2026-12-12T00:00:00.000Z"); // Sun
  assert.equal(weekendSaturday(new Date("2026-12-14T09:00:00Z")).toISOString(), "2026-12-19T00:00:00.000Z"); // Mon
});

test("dayHref sends today to the home page and other days to their date page", () => {
  assert.equal(dayHref(day("2026-12-10"), today), "/");
  assert.equal(dayHref(day("2026-12-12"), today), "/predictions/2026-12-12");
});
