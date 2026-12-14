// Chooses which standings row feeds each team's stored season stats.
//
// A Team record holds one set of season stats, but a club can appear in
// several standings tables (its domestic league and the Champions League).
// Writing every table in turn made the last one win, and the order changed
// from day to day, so predictions flipped between a team's league record and
// its (much shorter, tougher) Champions League record. The rule here: a
// league table always beats a cup table, and ties go to the first table in
// the order given, so the result is the same on every run.

export interface StandingsRow {
  team: { id: number };
  playedGames: number;
  won: number;
  draw: number;
  lost: number;
  points: number;
  goalsFor: number;
  goalsAgainst: number;
  form: string | null;
}

export interface StandingsTable {
  leagueId: string;
  competitionName: string;
  // Football-Data.org's competition type: "LEAGUE" or "CUP".
  type: string;
  rows: StandingsRow[];
}

export interface ChosenStandingsRow {
  row: StandingsRow;
  leagueId: string;
  competitionName: string;
  type: string;
}

const isLeague = (type: string) => type === "LEAGUE";

// Returns one row per team, keyed by the provider's team id. When
// `includeCups` is false (some table could not be fetched, so a team's league
// table may be missing today), cup tables are ignored: better to leave
// yesterday's league stats in place than to overwrite them with cup stats.
export function chooseStandingsRows(
  tables: StandingsTable[],
  includeCups: boolean,
): Map<number, ChosenStandingsRow> {
  const chosen = new Map<number, ChosenStandingsRow>();

  for (const table of tables) {
    if (!isLeague(table.type) && !includeCups) continue;

    for (const row of table.rows) {
      const existing = chosen.get(row.team.id);
      if (existing && (isLeague(existing.type) || !isLeague(table.type))) continue;
      chosen.set(row.team.id, { row, leagueId: table.leagueId, competitionName: table.competitionName, type: table.type });
    }
  }

  return chosen;
}
