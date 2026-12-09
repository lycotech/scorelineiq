// Labels and targets for the day tabs. Every link points at an existing
// page: "/" for today and /predictions/<date> for any other day — no new
// routes.

import { toDateParam } from "./format";

const DAY_MS = 24 * 60 * 60 * 1000;

export function utcMidnight(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

// Whole days from today to `date` (both taken at UTC midnight).
export function dayOffset(date: Date, today: Date): number {
  return Math.round((utcMidnight(date).getTime() - utcMidnight(today).getTime()) / DAY_MS);
}

// "Yesterday" / "Today" / "Tomorrow" for the three nearest days, null
// otherwise (the tab then shows its date alone).
export function relativeDayLabel(date: Date, today: Date): string | null {
  switch (dayOffset(date, today)) {
    case -1:
      return "Yesterday";
    case 0:
      return "Today";
    case 1:
      return "Tomorrow";
    default:
      return null;
  }
}

// The Saturday of this weekend: today on a Saturday, yesterday on a
// Sunday, otherwise the coming Saturday.
export function weekendSaturday(today: Date): Date {
  const day = utcMidnight(today);
  const weekday = day.getUTCDay(); // 0 = Sunday, 6 = Saturday
  const offset = weekday === 0 ? -1 : 6 - weekday;
  return new Date(day.getTime() + offset * DAY_MS);
}

export function dayHref(date: Date, today: Date): string {
  return dayOffset(date, today) === 0 ? "/" : `/predictions/${toDateParam(date)}`;
}
