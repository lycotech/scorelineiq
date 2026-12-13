import { prisma } from "@scorelineiq/db";
import { runJob } from "../lib/job-runner";
import { chooseStandingsRows, type StandingsRow, type StandingsTable } from "../lib/standings-sync";

const FOOTBALL_DATA_BASE_URL = "https://api.football-data.org/v4";

// Football-Data.org's free tier allows 10 requests/minute; this keeps
// us comfortably under that across an arbitrary number of leagues.
const REQUEST_INTERVAL_MS = 6_500;

interface StandingsResponse {
  competition?: { type?: string };
  standings: { type: string; table: StandingsRow[] }[];
}

class StandingsRequestError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

// 400/404 mean the provider has no standings for this competition (cups,
// leagues outside the free tier). They fail the same way every day, so they
// say nothing about whether today's data is complete.
const isPermanentFailure = (error: unknown) =>
  error instanceof StandingsRequestError && (error.status === 400 || error.status === 404);

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchStandings(competitionExternalId: string): Promise<{ type: string; rows: StandingsRow[] }> {
  const token = process.env.FOOTBALL_DATA_API_TOKEN;
  if (!token) {
    throw new Error("FOOTBALL_DATA_API_TOKEN is not set");
  }

  const response = await fetch(
    `${FOOTBALL_DATA_BASE_URL}/competitions/${competitionExternalId}/standings`,
    { headers: { "X-Auth-Token": token } },
  );

  if (!response.ok) {
    throw new StandingsRequestError(
      `Football-Data.org standings request failed for competition ${competitionExternalId}: ${response.status} ${response.statusText}`,
      response.status,
    );
  }

  const data = (await response.json()) as StandingsResponse;
  const total = data.standings.find((s) => s.type === "TOTAL");
  // An unknown type is treated as a cup so it can never override a league table.
  return { type: data.competition?.type ?? "CUP", rows: total?.table ?? [] };
}

async function main() {
  // Fixed order, so a team in two equal-type tables always resolves the same way.
  const leagues = (
    await prisma.league.findMany({ select: { id: true, externalId: true, name: true } })
  ).sort((x, y) => x.externalId.localeCompare(y.externalId) || x.name.localeCompare(y.name));

  console.log(`[sync-teams-and-form] syncing standings for ${leagues.length} league(s)`);

  const tables: StandingsTable[] = [];
  let transientFailures = 0;

  for (let i = 0; i < leagues.length; i++) {
    const league = leagues[i];
    try {
      const { type, rows } = await fetchStandings(league.externalId);
      tables.push({ leagueId: league.id, competitionName: league.name, type, rows });
      console.log(`[sync-teams-and-form] "${league.name}": ${rows.length} rows (${type})`);
    } catch (error) {
      if (!isPermanentFailure(error)) transientFailures += 1;
      console.error(`[sync-teams-and-form] failed to fetch standings for "${league.name}":`, error);
    }

    if (i < leagues.length - 1) {
      await sleep(REQUEST_INTERVAL_MS);
    }
  }

  // If a table failed for a reason that may be temporary, a team's league
  // table could be missing today, so cup tables are not allowed to stand in.
  const includeCups = transientFailures === 0;
  if (!includeCups) {
    console.warn(
      `[sync-teams-and-form] ${transientFailures} standings request(s) failed; ignoring cup tables this run so they cannot overwrite league stats`,
    );
  }

  const chosen = chooseStandingsRows(tables, includeCups);
  const now = new Date();
  let updated = 0;
  let skipped = 0;

  for (const { row, leagueId, type, competitionName } of chosen.values()) {
    const result = await prisma.team.updateMany({
      where: { externalId: String(row.team.id) },
      data: {
        played: row.playedGames,
        won: row.won,
        draw: row.draw,
        lost: row.lost,
        points: row.points,
        goalsFor: row.goalsFor,
        goalsAgainst: row.goalsAgainst,
        form: row.form,
        standingsUpdatedAt: now,
        // A club's league is its league table, never a cup it also plays in.
        ...(type === "LEAGUE" ? { leagueId } : {}),
      },
    });

    if (result.count > 0) {
      updated += 1;
    } else {
      // The team appears in a standings table but hasn't been created by
      // ingest-fixtures yet: skip rather than fabricate a team record.
      skipped += 1;
      console.log(`[sync-teams-and-form] no team record for provider id ${row.team.id} (${competitionName})`);
    }
  }

  console.log(
    `[sync-teams-and-form] done: ${updated} teams updated, ${skipped} skipped, from ${tables.length} of ${leagues.length} table(s)`,
  );
}

runJob("sync-teams-and-form", main);
