import Link from "next/link";
import { formatShortDate, toDateParam } from "../lib/format";
import { dayHref, relativeDayLabel, utcMidnight, weekendSaturday } from "../lib/day-links";

// Matches ingest-fixtures' own 9-day forward window (see that job) —
// confirmed live: fixtures imported for +6/+9 days out were already in
// the sitemap and fully functional, just unreachable through normal
// browsing because this tab row stopped at +4, silently hiding real
// content that existed a click away via direct URL only.
const DAYS_BEFORE = 1;
const DAYS_AFTER = 9;

const tabClass = (active: boolean) =>
  `flex-shrink-0 rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
    active ? "bg-primary text-white" : "bg-background text-tertiary hover:bg-border hover:text-neutral"
  }`;

export function DayTabs({ activeDate }: { activeDate: Date }) {
  const today = new Date();
  const activeParam = toDateParam(activeDate);
  const start = utcMidnight(today);

  const days = [];
  for (let offset = -DAYS_BEFORE; offset <= DAYS_AFTER; offset++) {
    days.push(new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + offset)));
  }

  // Links to Saturday's existing date page; Sunday is the tab after it.
  const saturday = weekendSaturday(today);

  return (
    <nav className="flex gap-2 overflow-x-auto pb-1" aria-label="Predictions by day">
      <Link
        href={dayHref(saturday, today)}
        className={tabClass(false) + " border border-border"}
        title={`Saturday ${formatShortDate(saturday)}; Sunday is the next tab`}
      >
        This weekend
      </Link>
      {days.map((date) => {
        const dateParam = toDateParam(date);
        const relative = relativeDayLabel(date, today);
        return (
          <Link key={dateParam} href={dayHref(date, today)} className={tabClass(dateParam === activeParam)}>
            {relative ? `${relative} (${formatShortDate(date)})` : formatShortDate(date)}
          </Link>
        );
      })}
    </nav>
  );
}
