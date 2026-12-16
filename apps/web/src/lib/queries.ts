import { prisma } from "@scorelineiq/db";
import { summarizeCoverage, utcDay } from "./coverage";
import { applyPlan } from "./evaluation-plan";
import { buildProbabilityReport, type EvalRow } from "./scoring";
import { EXCLUDE_RETIRED_FIXTURES, EXCLUDE_RETIRED_LEAGUES } from "./retired-urls";
import { homeAwaySplit, isTeamPageEligible, modelRecord, predictedOneXTwo } from "./team-pages";
import { isPlaceholderLeagueName } from "./league-names";
import { applyForm, type FinishedMatch } from "./form";

const fixtureListSelect = {
  id: true,
  slug: true,
  kickoffAt: true,
  status: true,
  league: { select: { name: true, slug: true } },
  homeTeam: { select: { id: true, name: true, slug: true, form: true } },
  awayTeam: { select: { id: true, name: true, slug: true, form: true } },
  prediction: {
    select: {
      homeWinProbability: true,
      drawProbability: true,
      awayWinProbability: true,
      predictedScoreHome: true,
      predictedScoreAway: true,
      expectedGoals: true,
      over25Probability: true,
      bttsProbability: true,
      confidence: true,
      generatedAt: true,
    },
  },
  result: { select: { homeScore: true, awayScore: true } },
} as const;

// Finished matches for these teams before `before`, for working out recent
// form (see lib/form.ts). One query for a whole fixture list.
async function getFinishedMatchesForTeams(teamIds: string[], before: Date): Promise<FinishedMatch[]> {
  if (teamIds.length === 0) return [];
  const rows = await prisma.fixture.findMany({
    where: {
      kickoffAt: { lt: before },
      result: { isNot: null },
      OR: [{ homeTeamId: { in: teamIds } }, { awayTeamId: { in: teamIds } }],
      ...EXCLUDE_RETIRED_FIXTURES,
    },
    select: { kickoffAt: true, homeTeamId: true, awayTeamId: true, result: { select: { homeScore: true, awayScore: true } } },
    orderBy: { kickoffAt: "desc" },
    // Plenty for five per team; bounds the query on big lists.
    take: teamIds.length * 12,
  });
  return rows.flatMap((r) =>
    r.result
      ? [{ kickoffAt: r.kickoffAt, homeTeamId: r.homeTeamId, awayTeamId: r.awayTeamId, homeScore: r.result.homeScore, awayScore: r.result.awayScore }]
      : [],
  );
}

// Fills homeTeam.form / awayTeam.form with each team's form going into
// that fixture, computed from stored results.
async function withForm<F extends { kickoffAt: Date; homeTeam: { id: string; form: string | null }; awayTeam: { id: string; form: string | null } }>(
  fixtures: F[],
): Promise<F[]> {
  if (fixtures.length === 0) return fixtures;
  const teamIds = [...new Set(fixtures.flatMap((f) => [f.homeTeam.id, f.awayTeam.id]))];
  const latest = new Date(Math.max(...fixtures.map((f) => f.kickoffAt.getTime())));
  return applyForm(fixtures, await getFinishedMatchesForTeams(teamIds, latest));
}

export function dayRange(date: Date) {
  const start = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end };
}

export async function getUpcomingFixtures(days: number = 2) {
  const now = new Date();
  const end = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

  return withForm(
    await prisma.fixture.findMany({
    where: { kickoffAt: { gte: now, lt: end }, ...EXCLUDE_RETIRED_FIXTURES },
    select: fixtureListSelect,
    orderBy: { kickoffAt: "asc" },
    }),
  );
}

export async function getFixturesForDate(date: Date) {
  const { start, end } = dayRange(date);
  return withForm(
    await prisma.fixture.findMany({
    where: { kickoffAt: { gte: start, lt: end }, ...EXCLUDE_RETIRED_FIXTURES },
    select: fixtureListSelect,
    orderBy: { kickoffAt: "asc" },
    }),
  );
}

// The next fixtures after the given day, used to fill the home page when
// today is quiet. Real stored fixtures only; nothing is invented.
export async function getFixturesAfterDate(date: Date, limit: number) {
  const { end } = dayRange(date);
  return withForm(
    await prisma.fixture.findMany({
    where: { kickoffAt: { gte: end }, ...EXCLUDE_RETIRED_FIXTURES },
    select: fixtureListSelect,
    orderBy: { kickoffAt: "asc" },
    take: limit,
    }),
  );
}

// A team's finished matches that kicked off before `before`, newest first,
// from the team's own point of view. Used for venue form on the match page;
// "before" keeps a finished match's page from counting its own result.
export async function getTeamMatchesBefore(teamId: string, before: Date) {
  const fixtures = await prisma.fixture.findMany({
    where: {
      OR: [{ homeTeamId: teamId }, { awayTeamId: teamId }],
      kickoffAt: { lt: before },
      result: { isNot: null },
      ...EXCLUDE_RETIRED_FIXTURES,
    },
    select: { homeTeamId: true, result: { select: { homeScore: true, awayScore: true } } },
    orderBy: { kickoffAt: "desc" },
    take: 60,
  });
  return fixtures.flatMap((f) => {
    if (!f.result) return [];
    const isHome = f.homeTeamId === teamId;
    return [
      {
        isHome,
        scored: isHome ? f.result.homeScore : f.result.awayScore,
        conceded: isHome ? f.result.awayScore : f.result.homeScore,
      },
    ];
  });
}

// The last snapshot recorded BEFORE kickoff, for the post-match recap. The
// database guarantees snapshots are pre-kickoff and immutable; the extra
// filter is belt and braces. Null means no verifiable pre-kickoff prediction
// exists, and the page then shows no recap.
export async function getPreKickoffSnapshot(fixtureId: string, kickoffAt: Date) {
  return prisma.predictionSnapshot.findFirst({
    where: { fixtureId, createdAt: { lt: kickoffAt } },
    orderBy: { createdAt: "desc" },
    select: {
      createdAt: true,
      homeWinProbability: true,
      drawProbability: true,
      awayWinProbability: true,
      predictedScoreHome: true,
      predictedScoreAway: true,
      over25Probability: true,
      bttsProbability: true,
      expectedGoals: true,
    },
  });
}

export async function getLeagueBySlug(slug: string) {
  const league = await prisma.league.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      country: true,
    },
  });
  if (!league) return null;

  const [teams, fixtures, accuracy] = await Promise.all([
    prisma.team.findMany({
      where: { leagueId: league.id, played: { not: null } },
      orderBy: [{ points: "desc" }, { goalsFor: "desc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        played: true,
        won: true,
        draw: true,
        lost: true,
        goalsFor: true,
        goalsAgainst: true,
        points: true,
      },
    }),
    prisma.fixture.findMany({
      where: { leagueId: league.id, kickoffAt: { gte: new Date() }, ...EXCLUDE_RETIRED_FIXTURES },
      select: fixtureListSelect,
      orderBy: { kickoffAt: "asc" },
      take: 20,
    }),
    prisma.accuracyStat.findMany({
      where: { leagueId: league.id, windowLabel: "ALL_TIME" },
      select: { market: true, totalCount: true, hitCount: true, hitRate: true },
    }),
  ]);

  return { league, teams, fixtures: await withForm(fixtures), accuracy };
}

// Everything a /team/<slug> page needs. Returns null if the team doesn't
// exist or isn't eligible for a page (see isTeamPageEligible), which the
// page turns into a 404 rather than rendering a thin page.
export async function getTeamBySlug(slug: string) {
  const team = await prisma.team.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      played: true,
      won: true,
      draw: true,
      lost: true,
      goalsFor: true,
      goalsAgainst: true,
      points: true,
      eloRating: true,
      league: { select: { id: true, name: true, slug: true, country: true } },
    },
  });
  if (!team || !isTeamPageEligible({ played: team.played, leagueName: team.league.name })) return null;

  const involvesTeam = { OR: [{ homeTeamId: team.id }, { awayTeamId: team.id }] };
  const now = new Date();

  const [leagueTeams, upcoming, recentRaw] = await Promise.all([
    prisma.team.findMany({
      where: { leagueId: team.league.id, played: { not: null } },
      orderBy: [{ points: "desc" }, { goalsFor: "desc" }],
      select: { id: true, played: true, goalsFor: true, eloRating: true },
    }),
    prisma.fixture.findMany({
      where: { ...involvesTeam, kickoffAt: { gte: now }, ...EXCLUDE_RETIRED_FIXTURES },
      select: fixtureListSelect,
      orderBy: { kickoffAt: "asc" },
      take: 5,
    }),
    prisma.fixture.findMany({
      where: { ...involvesTeam, kickoffAt: { lt: now }, result: { isNot: null }, ...EXCLUDE_RETIRED_FIXTURES },
      select: {
        slug: true,
        kickoffAt: true,
        homeTeamId: true,
        homeTeam: { select: { name: true } },
        awayTeam: { select: { name: true } },
        result: { select: { homeScore: true, awayScore: true, outcome: true } },
        // Latest pre-kickoff prediction on record, for the model-record figure.
        predictionSnapshots: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { homeWinProbability: true, drawProbability: true, awayWinProbability: true },
        },
      },
      orderBy: { kickoffAt: "desc" },
      take: 80,
    }),
  ]);

  const leagueRank = leagueTeams.findIndex((t) => t.id === team.id);
  const byElo = [...leagueTeams].sort((a, b) => b.eloRating - a.eloRating);
  const eloRank = byElo.findIndex((t) => t.id === team.id);
  const goalRates = leagueTeams
    .filter((t) => t.played && t.goalsFor !== null)
    .map((t) => (t.goalsFor as number) / (t.played as number));

  const allMatches = recentRaw.flatMap((f) => {
    if (!f.result) return [];
    const isHome = f.homeTeamId === team.id;
    return [
      {
        slug: f.slug,
        kickoffAt: f.kickoffAt,
        isHome,
        opponent: isHome ? f.awayTeam.name : f.homeTeam.name,
        scored: isHome ? f.result.homeScore : f.result.awayScore,
        conceded: isHome ? f.result.awayScore : f.result.homeScore,
      },
    ];
  });
  const recent = allMatches.slice(0, 8);
  const split = homeAwaySplit(allMatches);

  const scoredCalls = recentRaw.flatMap((f) => {
    const snap = f.predictionSnapshots[0];
    if (!f.result || !snap) return [];
    return [
      {
        predicted: predictedOneXTwo({
          home: snap.homeWinProbability,
          draw: snap.drawProbability,
          away: snap.awayWinProbability,
        }),
        actual: f.result.outcome,
      },
    ];
  });

  const upcomingWithForm = await withForm(upcoming);

  // The next fixture's opponent, for the "Next match" block. Elo is not in the
  // fixture list select, so it is fetched on its own.
  const nextFixture = upcomingWithForm[0];
  const opponentRef = nextFixture
    ? nextFixture.homeTeam.id === team.id
      ? nextFixture.awayTeam
      : nextFixture.homeTeam
    : null;
  const opponentElo = opponentRef
    ? ((await prisma.team.findUnique({ where: { id: opponentRef.id }, select: { eloRating: true } }))?.eloRating ?? null)
    : null;

  return {
    team,
    upcoming: upcomingWithForm,
    opponentElo,
    recent,
    split,
    splitMatchCount: allMatches.length,
    modelRecord: modelRecord(scoredCalls),
    leagueRank: leagueRank >= 0 ? leagueRank + 1 : null,
    eloRank: eloRank >= 0 ? eloRank + 1 : null,
    leagueSize: leagueTeams.length,
    leagueAvgGoalsPerGame: goalRates.length > 0 ? goalRates.reduce((a, b) => a + b, 0) / goalRates.length : null,
  };
}

// Team pages that exist, for the sitemap.
export async function getAllTeamSlugsForSitemap() {
  const teams = await prisma.team.findMany({
    where: { played: { gte: 1 }, league: EXCLUDE_RETIRED_LEAGUES },
    select: { slug: true, updatedAt: true, played: true, league: { select: { name: true } } },
  });
  return teams
    .filter((t) => isTeamPageEligible({ played: t.played, leagueName: t.league.name }))
    .map((t) => ({ slug: t.slug, updatedAt: t.updatedAt }));
}

export async function getFixtureBySlug(slug: string) {
  const fixture = await prisma.fixture.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      kickoffAt: true,
      status: true,
      league: { select: { id: true, name: true, slug: true, country: true } },
      homeTeam: {
        select: {
          id: true,
          name: true,
          slug: true,
          played: true,
          won: true,
          draw: true,
          lost: true,
          goalsFor: true,
          goalsAgainst: true,
          points: true,
          eloRating: true,
          form: true,
        },
      },
      awayTeam: {
        select: {
          id: true,
          name: true,
          slug: true,
          played: true,
          won: true,
          draw: true,
          lost: true,
          goalsFor: true,
          goalsAgainst: true,
          points: true,
          eloRating: true,
          form: true,
        },
      },
      prediction: true,
      result: true,
    },
  });
  if (!fixture) return null;
  const [withRecentForm] = await withForm([fixture]);
  return withRecentForm;
}

// A handful of other upcoming fixtures in the same league — gives match
// pages (the large majority of the site's URLs) somewhere to link
// onward instead of dead-ending at a breadcrumb, which otherwise leaves
// Google with no path to discover adjacent fixtures from there.
export async function getOtherUpcomingFixturesInLeague(leagueId: string, excludeFixtureId: string, limit = 4) {
  return withForm(
    await prisma.fixture.findMany({
    where: {
      leagueId,
      id: { not: excludeFixtureId },
      status: "SCHEDULED",
      kickoffAt: { gte: new Date() },
      ...EXCLUDE_RETIRED_FIXTURES,
    },
    select: fixtureListSelect,
    orderBy: { kickoffAt: "asc" },
    take: limit,
    }),
  );
}

export async function getAllLeaguesWithUpcomingCounts() {
  const leagues = await prisma.league.findMany({
    where: EXCLUDE_RETIRED_LEAGUES,
    select: {
      id: true,
      name: true,
      slug: true,
      country: true,
      _count: { select: { fixtures: true } },
    },
    orderBy: { name: "asc" },
  });
  // Leagues still carrying a placeholder name ("League #110") are kept out of
  // the footer and home-page league lists. Their pages still work; they just
  // aren't advertised until someone gives them a real name (see name-leagues).
  return leagues.filter((league) => !isPlaceholderLeagueName(league.name));
}

export async function getAccuracyOverview() {
  const stats = await prisma.accuracyStat.findMany({
    where: { windowLabel: "ALL_TIME" },
    select: {
      market: true,
      totalCount: true,
      hitCount: true,
      hitRate: true,
      league: { select: { name: true, slug: true } },
    },
    orderBy: [{ league: { name: "asc" } }, { market: "asc" }],
  });

  const overallByMarket = new Map<string, { total: number; hits: number }>();
  for (const stat of stats) {
    const entry = overallByMarket.get(stat.market) ?? { total: 0, hits: 0 };
    entry.total += stat.totalCount;
    entry.hits += stat.hitCount;
    overallByMarket.set(stat.market, entry);
  }

  return {
    byLeague: stats,
    overall: Array.from(overallByMarket.entries()).map(([market, { total, hits }]) => ({
      market,
      totalCount: total,
      hitCount: hits,
      hitRate: total > 0 ? hits / total : 0,
    })),
  };
}

// Finished meetings between two teams before a given kickoff, newest first.
export async function getPreviousMeetings(teamAId: string, teamBId: string, before: Date, limit = 5) {
  const rows = await prisma.fixture.findMany({
    where: {
      kickoffAt: { lt: before },
      result: { isNot: null },
      OR: [
        { homeTeamId: teamAId, awayTeamId: teamBId },
        { homeTeamId: teamBId, awayTeamId: teamAId },
      ],
      ...EXCLUDE_RETIRED_FIXTURES,
    },
    select: {
      slug: true,
      kickoffAt: true,
      homeTeamId: true,
      homeTeam: { select: { name: true } },
      awayTeam: { select: { name: true } },
      result: { select: { homeScore: true, awayScore: true } },
    },
    orderBy: { kickoffAt: "desc" },
    take: limit,
  });
  return rows.flatMap((r) => (r.result ? [{ ...r, result: r.result }] : []));
}

// The published all-time 1X2 figure for one league (same source as /accuracy).
export async function getLeagueOneXTwoAccuracy(leagueId: string) {
  return prisma.accuracyStat.findFirst({
    where: { leagueId, market: "1X2", windowLabel: "ALL_TIME" },
    select: { totalCount: true, hitCount: true, hitRate: true },
  });
}

export async function getAdminFixtures() {
  const now = new Date();
  const start = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
  const end = new Date(now.getTime() + 9 * 24 * 60 * 60 * 1000);

  return prisma.fixture.findMany({
    where: { kickoffAt: { gte: start, lt: end } },
    select: {
      id: true,
      slug: true,
      kickoffAt: true,
      status: true,
      league: { select: { name: true } },
      homeTeam: { select: { name: true } },
      awayTeam: { select: { name: true } },
      prediction: { select: { modelVersion: true, confidence: true, generatedAt: true } },
      result: { select: { homeScore: true, awayScore: true } },
    },
    orderBy: { kickoffAt: "asc" },
  });
}

export async function getAdminFixtureDetail(id: string) {
  return prisma.fixture.findUnique({
    where: { id },
    select: {
      id: true,
      slug: true,
      kickoffAt: true,
      status: true,
      league: { select: { name: true, slug: true } },
      homeTeam: {
        select: {
          id: true,
          name: true,
          played: true,
          won: true,
          draw: true,
          lost: true,
          goalsFor: true,
          goalsAgainst: true,
          eloRating: true,
          form: true,
        },
      },
      awayTeam: {
        select: {
          id: true,
          name: true,
          played: true,
          won: true,
          draw: true,
          lost: true,
          goalsFor: true,
          goalsAgainst: true,
          eloRating: true,
          form: true,
        },
      },
      prediction: true,
      result: { select: { homeScore: true, awayScore: true } },
    },
  });
}

export async function getImportedExternalLeagues() {
  const leagues = await prisma.league.findMany({
    where: { externalId: { startsWith: "rapidapi:" } },
    select: { id: true, externalId: true, name: true },
  });
  return new Map(leagues.map((l) => [l.externalId.replace("rapidapi:", ""), l]));
}

export async function getImportedExternalFixtures() {
  const fixtures = await prisma.fixture.findMany({
    where: { externalId: { startsWith: "rapidapi:" } },
    select: { id: true, externalId: true },
  });
  return new Map(fixtures.map((f) => [f.externalId.replace("rapidapi:", ""), f.id]));
}

export async function getAllFixtureSlugsForSitemap() {
  return prisma.fixture.findMany({
    select: {
      slug: true,
      updatedAt: true,
      kickoffAt: true,
      league: { select: { name: true } },
      homeTeam: { select: { played: true } },
      awayTeam: { select: { played: true } },
      prediction: { select: { id: true } },
    },
  });
}

// Counts match what the league page itself shows (standings rows and
// upcoming fixtures), so the sitemap and the page's robots tag agree.
export async function getAllLeagueSlugsForSitemap() {
  const leagues = await prisma.league.findMany({
    select: {
      slug: true,
      updatedAt: true,
      name: true,
      _count: {
        select: {
          teams: { where: { played: { not: null } } },
          fixtures: { where: { kickoffAt: { gte: new Date() }, ...EXCLUDE_RETIRED_FIXTURES } },
        },
      },
    },
  });
  return leagues.map(({ _count, ...league }) => ({
    ...league,
    teamsWithStats: _count.teams,
    upcomingFixtures: _count.fixtures,
  }));
}

// Brier score / calibration over the verifiable record: for every
// finished match, the LAST snapshot recorded before kickoff (the DB
// guarantees it is pre-kickoff and immutable) against the real result.
// Deliberately does not read the overwritable Prediction table.
//
// If a pre-registered EvaluationPlan exists, only the matches it defines
// count (kickoff inside its period, first `targetMatches` in kickoff
// order) and matches played without a prediction are disclosed. With no
// plan the report covers every scored match and is labelled exploratory.
export async function getProbabilityReport() {
  const [plan, planCount] = await Promise.all([
    prisma.evaluationPlan.findFirst({ orderBy: { createdAt: "desc" } }),
    prisma.evaluationPlan.count(),
  ]);

  const fixtures = await prisma.fixture.findMany({
    where: {
      result: { isNot: null },
      ...(plan
        ? { kickoffAt: { gte: plan.startsAt, lt: plan.endsAt } }
        : { predictionSnapshots: { some: {} } }),
    },
    orderBy: [{ kickoffAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      kickoffAt: true,
      result: { select: { homeScore: true, awayScore: true } },
      predictionSnapshots: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          homeWinProbability: true,
          drawProbability: true,
          awayWinProbability: true,
          over25Probability: true,
          bttsProbability: true,
        },
      },
    },
  });

  const withFlag = fixtures.map((f) => ({ ...f, hasPrediction: f.predictionSnapshots.length > 0 }));
  const applied = plan
    ? applyPlan(plan, withFlag, new Date())
    : { included: withFlag.filter((f) => f.hasPrediction), withoutPrediction: 0, status: null };

  const rows: EvalRow[] = [];
  let firstKickoff: Date | null = null;
  let lastKickoff: Date | null = null;
  for (const f of applied.included) {
    const snap = f.predictionSnapshots[0];
    if (!snap || !f.result) continue;
    rows.push({
      pHome: snap.homeWinProbability,
      pDraw: snap.drawProbability,
      pAway: snap.awayWinProbability,
      pOver25: snap.over25Probability,
      pBtts: snap.bttsProbability,
      homeScore: f.result.homeScore,
      awayScore: f.result.awayScore,
    });
    if (!firstKickoff || f.kickoffAt < firstKickoff) firstKickoff = f.kickoffAt;
    if (!lastKickoff || f.kickoffAt > lastKickoff) lastKickoff = f.kickoffAt;
  }

  return {
    plan,
    earlierPlans: Math.max(0, planCount - 1),
    planStatus: applied.status,
    withoutPrediction: applied.withoutPrediction,
    scoredMatches: rows.length,
    report: buildProbabilityReport(rows),
    firstKickoff,
    lastKickoff,
  };
}

// Per-day coverage for fixtures kicking off in [from, to): how many were
// played, predicted before kickoff, graded, and how many the data
// provider listed that we never had (from the daily coverage-audit job).
export async function getCoverage(from: Date, to: Date) {
  const [fixtures, providerRows] = await Promise.all([
    prisma.fixture.findMany({
      where: { kickoffAt: { gte: from, lt: to }, ...EXCLUDE_RETIRED_FIXTURES },
      select: {
        kickoffAt: true,
        status: true,
        result: { select: { id: true } },
        predictionSnapshots: { take: 1, select: { id: true } },
      },
    }),
    prisma.coverageDay.findMany({ where: { day: { gte: from, lt: to } } }),
  ]);

  return summarizeCoverage(
    fixtures.map((f) => ({
      kickoffAt: f.kickoffAt,
      status: f.status,
      hasSnapshot: f.predictionSnapshots.length > 0,
      hasResult: f.result !== null,
    })),
    providerRows.map((r) => ({
      day: utcDay(r.day),
      providerFinished: r.providerFinished,
      missingFromDb: r.missingFromDb,
      checkedAt: r.checkedAt,
    })),
    new Date(),
  );
}

// ---------------------------------------------------------------------------
// Public prediction history (append-only PredictionSnapshot record)
// ---------------------------------------------------------------------------

export const HISTORY_ROW_LIMIT = 500;

export interface HistoryRow {
  fixtureSlug: string;
  leagueName: string;
  homeTeam: string;
  awayTeam: string;
  kickoffAt: Date;
  lockedAt: Date;
  versions: number;
  homeWinProbability: number;
  drawProbability: number;
  awayWinProbability: number;
  predictedScoreHome: number;
  predictedScoreAway: number;
  over25Probability: number;
  bttsProbability: number;
  modelVersion: string;
  result: { homeScore: number; awayScore: number } | null;
}

// One row per fixture kicking off in [from, to): the LAST snapshot
// recorded before kickoff (the DB guarantees every snapshot is), plus how
// many versions were recorded in total.
export async function getPredictionHistory(from: Date, to: Date) {
  const [fixtures, bounds, totalSnapshots] = await Promise.all([
    prisma.fixture.findMany({
      where: { kickoffAt: { gte: from, lt: to }, predictionSnapshots: { some: {} } },
      orderBy: { kickoffAt: "desc" },
      take: HISTORY_ROW_LIMIT + 1,
      select: {
        slug: true,
        kickoffAt: true,
        league: { select: { name: true } },
        homeTeam: { select: { name: true } },
        awayTeam: { select: { name: true } },
        result: { select: { homeScore: true, awayScore: true } },
        predictionSnapshots: { orderBy: { createdAt: "desc" } },
      },
    }),
    prisma.predictionSnapshot.aggregate({ _min: { createdAt: true }, _max: { createdAt: true } }),
    prisma.predictionSnapshot.count(),
  ]);

  const truncated = fixtures.length > HISTORY_ROW_LIMIT;
  const rows: HistoryRow[] = fixtures.slice(0, HISTORY_ROW_LIMIT).map((f) => {
    const latest = f.predictionSnapshots[0];
    return {
      fixtureSlug: f.slug,
      leagueName: f.league.name,
      homeTeam: f.homeTeam.name,
      awayTeam: f.awayTeam.name,
      kickoffAt: f.kickoffAt,
      lockedAt: latest.createdAt,
      versions: f.predictionSnapshots.length,
      homeWinProbability: latest.homeWinProbability,
      drawProbability: latest.drawProbability,
      awayWinProbability: latest.awayWinProbability,
      predictedScoreHome: latest.predictedScoreHome,
      predictedScoreAway: latest.predictedScoreAway,
      over25Probability: latest.over25Probability,
      bttsProbability: latest.bttsProbability,
      modelVersion: latest.modelVersion,
      result: f.result,
    };
  });

  return {
    rows,
    truncated,
    recordStartedAt: bounds._min.createdAt,
    lastRecordedAt: bounds._max.createdAt,
    totalSnapshots,
  };
}
