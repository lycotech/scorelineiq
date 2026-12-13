import { prisma } from "@scorelineiq/db";
import { averageGoalsPerGame } from "./league-average";
import { triggerRevalidate } from "./revalidate";
import { KickoffPassedError, savePredictionWithSnapshot } from "./snapshots";
import {
  derivedConfidence,
  validateManualPrediction,
  type ManualPredictionFields,
} from "./prediction-display";

export interface PredictResponse {
  home_win_probability: number;
  draw_probability: number;
  away_win_probability: number;
  predicted_score_home: number;
  predicted_score_away: number;
  over_2_5_probability: number;
  btts_probability: number;
  expected_total_goals: number;
  confidence: number;
  model_version: string;
}

export interface TeamWithStats {
  id: string;
  goalsFor: number | null;
  goalsAgainst: number | null;
  played: number | null;
  eloRating: number;
}

export function hasUsableStats(team: TeamWithStats): boolean {
  return team.played !== null && team.played > 0 && team.goalsFor !== null && team.goalsAgainst !== null;
}

export async function callPredict(
  homeTeam: TeamWithStats,
  awayTeam: TeamWithStats,
  leagueAvgGoals: number,
): Promise<PredictResponse> {
  const baseUrl = process.env.PREDICTION_API_URL;
  if (!baseUrl) {
    throw new Error("PREDICTION_API_URL is not set");
  }

  const response = await fetch(`${baseUrl}/predict`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      home_team: {
        goals_for_avg: homeTeam.goalsFor! / homeTeam.played!,
        goals_against_avg: homeTeam.goalsAgainst! / homeTeam.played!,
        elo_rating: homeTeam.eloRating,
      },
      away_team: {
        goals_for_avg: awayTeam.goalsFor! / awayTeam.played!,
        goals_against_avg: awayTeam.goalsAgainst! / awayTeam.played!,
        elo_rating: awayTeam.eloRating,
      },
      league_avg_goals: leagueAvgGoals,
    }),
  });

  if (!response.ok) {
    throw new Error(`prediction-api /predict failed: ${response.status} ${response.statusText}`);
  }

  return (await response.json()) as PredictResponse;
}

// The baseline is taken from the teams that actually play in this
// competition's fixtures, not from Team.leagueId: a team has only one
// leagueId, so a club in both its domestic league and the Champions League
// would be missing from one of them.
export async function leagueAverageGoals(leagueId: string): Promise<number | null> {
  const teams = await prisma.team.findMany({
    where: {
      played: { gt: 0 },
      OR: [{ homeFixtures: { some: { leagueId } } }, { awayFixtures: { some: { leagueId } } }],
    },
    select: { goalsFor: true, played: true },
  });

  return averageGoalsPerGame(teams);
}

export type GeneratePredictionResult =
  | { status: "generated"; prediction: PredictResponse }
  | { status: "pending"; reason: string };

// The single-fixture path used by both the nightly cron job and the
// admin "generate with model" button — one code path so the admin
// tool can never drift from what the automated pipeline actually
// does.
export async function generatePredictionForFixture(fixtureId: string): Promise<GeneratePredictionResult> {
  const fixture = await prisma.fixture.findUniqueOrThrow({
    where: { id: fixtureId },
    select: {
      id: true,
      slug: true,
      leagueId: true,
      homeTeam: { select: { id: true, goalsFor: true, goalsAgainst: true, played: true, eloRating: true } },
      awayTeam: { select: { id: true, goalsFor: true, goalsAgainst: true, played: true, eloRating: true } },
    },
  });

  if (!hasUsableStats(fixture.homeTeam) || !hasUsableStats(fixture.awayTeam)) {
    return { status: "pending", reason: "One or both teams have no season stats synced yet" };
  }

  const leagueAvgGoals = await leagueAverageGoals(fixture.leagueId);
  if (!leagueAvgGoals || leagueAvgGoals <= 0) {
    return { status: "pending", reason: "No league-average-goals baseline available yet" };
  }

  const prediction = await callPredict(fixture.homeTeam, fixture.awayTeam, leagueAvgGoals);

  try {
    await prisma.$transaction((tx) =>
      savePredictionWithSnapshot(tx, fixture.id, {
        homeWinProbability: prediction.home_win_probability,
        drawProbability: prediction.draw_probability,
        awayWinProbability: prediction.away_win_probability,
        predictedScoreHome: prediction.predicted_score_home,
        predictedScoreAway: prediction.predicted_score_away,
        over25Probability: prediction.over_2_5_probability,
        bttsProbability: prediction.btts_probability,
        expectedGoals: prediction.expected_total_goals,
        confidence: prediction.confidence,
        modelVersion: prediction.model_version,
      }),
    );
  } catch (error) {
    if (error instanceof KickoffPassedError) {
      return { status: "pending", reason: error.message };
    }
    throw error;
  }

  await triggerRevalidate(["/", `/match/${fixture.slug}`]);

  return { status: "generated", prediction };
}

// `confidence` is deliberately absent: it is derived from the 1X2 numbers
// so a manual entry can never claim a confidence its own probabilities
// don't support.
export type ManualPredictionInput = ManualPredictionFields;

export class InvalidManualPredictionError extends Error {
  constructor(public problems: string[]) {
    super(problems.join("; "));
    this.name = "InvalidManualPredictionError";
  }
}

// Manual entries are tagged with a distinct modelVersion so the public
// site's "Model version" disclosure on every match page stays honest —
// it will literally say "manual-override" rather than implying the
// Poisson/Elo model produced this number.
export async function saveManualPrediction(fixtureId: string, input: ManualPredictionInput) {
  const problems = validateManualPrediction(input);
  if (problems.length > 0) throw new InvalidManualPredictionError(problems);

  const fixture = await prisma.fixture.findUniqueOrThrow({
    where: { id: fixtureId },
    select: { id: true, slug: true },
  });

  // Throws KickoffPassedError after kickoff; the admin route surfaces it.
  await prisma.$transaction((tx) =>
    savePredictionWithSnapshot(tx, fixture.id, {
      ...input,
      confidence: derivedConfidence(input.homeWinProbability, input.drawProbability, input.awayWinProbability),
      modelVersion: "manual-override",
    }),
  );

  await triggerRevalidate(["/", `/match/${fixture.slug}`]);
}
