// URLs that were created by the secondary-source import (rapidapi:*) for
// leagues and matches the main pipeline already covers. Each is a duplicate
// of an existing page, so it 301-redirects to the canonical one and is left
// out of the sitemap. Rows are kept in the database; nothing is deleted.
//
// Plain data only (no imports): next.config.ts and the sitemap both read it.

export const RETIRED_MATCH_REDIRECTS: ReadonlyArray<readonly [from: string, to: string]> = [
  ["le-mans-8682-vs-toulouse-9941-2026-10-16", "le-mans-fc-vs-toulouse-fc-2026-10-16"],
  ["lille-8639-vs-lens-8588-2026-10-30", "lille-osc-vs-racing-club-de-lens-2026-10-30"],
  ["eintracht-frankfurt-9810-vs-1-fc-koln-8722-2026-10-16", "eintracht-frankfurt-vs-1-fc-koln-2026-10-16"],
  ["augsburg-8406-vs-union-berlin-8149-2026-10-24", "fc-augsburg-vs-1-fc-union-berlin-2026-10-24"],
  ["elversberg-8232-vs-mainz-05-9905-2026-10-30", "sv-07-elversberg-vs-1-fsv-mainz-05-2026-10-30"],
  ["frosinone-9891-vs-sassuolo-7943-2026-10-16", "frosinone-calcio-vs-us-sassuolo-calcio-2026-10-16"],
  ["parma-10167-vs-torino-9804-2026-10-19", "parma-calcio-1913-vs-torino-fc-2026-10-19"],
];

export const RETIRED_LEAGUE_REDIRECTS: ReadonlyArray<readonly [from: string, to: string]> = [
  ["league-53-53", "ligue-1"],
  ["league-54-54", "bundesliga"],
  ["league-55-55", "serie-a"],
];

export const RETIRED_MATCH_SLUGS: ReadonlySet<string> = new Set(RETIRED_MATCH_REDIRECTS.map(([from]) => from));
export const RETIRED_LEAGUE_SLUGS: ReadonlySet<string> = new Set(RETIRED_LEAGUE_REDIRECTS.map(([from]) => from));

// Prisma `where` fragments that keep retired duplicates out of public lists,
// the coverage figures and the audit (they would double-count real matches).
export const EXCLUDE_RETIRED_FIXTURES = { slug: { notIn: [...RETIRED_MATCH_SLUGS] } };
export const EXCLUDE_RETIRED_LEAGUES = { slug: { notIn: [...RETIRED_LEAGUE_SLUGS] } };
