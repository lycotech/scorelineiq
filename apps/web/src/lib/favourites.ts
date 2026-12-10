// Starred matches, kept only in the visitor's own browser (localStorage).
// Nothing is sent to the server. Each entry holds just what is needed to
// list and link the match; the prediction is always read from the match
// page itself, never copied here.

export const STORAGE_KEY = "scorelineiq:starred-matches:v1";
export const CHANGE_EVENT = "scorelineiq:starred-matches-change";
export const MAX_STARRED = 50;
// Starred matches drop off this long after kickoff.
export const KEEP_AFTER_KICKOFF_MS = 3 * 24 * 60 * 60 * 1000;

export interface StarredMatch {
  slug: string;
  home: string;
  away: string;
  kickoffAt: string; // ISO
}

function isStarredMatch(v: unknown): v is StarredMatch {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.slug === "string" &&
    typeof o.home === "string" &&
    typeof o.away === "string" &&
    typeof o.kickoffAt === "string" &&
    !Number.isNaN(Date.parse(o.kickoffAt))
  );
}

// Tolerates anything in storage: bad JSON or bad entries give an empty or
// filtered list, never an error.
export function parseStarred(raw: string | null): StarredMatch[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isStarredMatch) : [];
  } catch {
    return [];
  }
}

// Drops matches long finished, sorts by kickoff, caps the list.
export function tidyStarred(list: StarredMatch[], now: Date): StarredMatch[] {
  const cutoff = now.getTime() - KEEP_AFTER_KICKOFF_MS;
  const seen = new Set<string>();
  return list
    .filter((m) => Date.parse(m.kickoffAt) >= cutoff)
    .filter((m) => (seen.has(m.slug) ? false : (seen.add(m.slug), true)))
    .sort((a, b) => Date.parse(a.kickoffAt) - Date.parse(b.kickoffAt))
    .slice(0, MAX_STARRED);
}

export function isStarred(list: StarredMatch[], slug: string): boolean {
  return list.some((m) => m.slug === slug);
}

export function toggleStarred(list: StarredMatch[], match: StarredMatch, now: Date): StarredMatch[] {
  return isStarred(list, match.slug)
    ? list.filter((m) => m.slug !== match.slug)
    : tidyStarred([...list, match], now);
}
