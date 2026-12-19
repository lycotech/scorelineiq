// Kick-off time in the visitor's own time zone. Pure function so it can be
// tested without a browser; the LocalTime component supplies the zone.
//
// Pages are rendered on the server in UTC (see format.ts) and that HTML never
// changes: this only runs in the browser after the page has loaded.

const dayAndTime = (timeZone: string) =>
  new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
    hour12: false,
  });

// "Fri, 18 Dec, 21:00" for the given zone, or null when the zone is unknown
// or is no different from UTC at that moment (the UTC text already says it).
export function formatLocalKickoff(date: Date, timeZone: string | undefined): string | null {
  if (!timeZone) return null;
  let local: string;
  try {
    local = dayAndTime(timeZone).format(date);
  } catch {
    return null; // not a zone this browser knows
  }
  return local === dayAndTime("UTC").format(date) ? null : local;
}
