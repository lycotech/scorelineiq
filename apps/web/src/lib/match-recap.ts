// "Prediction vs result" for a finished match. Built only from the last
// snapshot recorded BEFORE kickoff (immutable, enforced by the database) and
// the stored result — never from a prediction made after the fact. A match
// with no such snapshot gets no recap at all, so nothing is claimed that we
// cannot prove.
//
// Pure functions: no database access, so the wording and the matching rules
// can be unit-tested. The matching rules are the same ones the accuracy page
// uses (1X2 pick = highest probability with ties to home then draw; yes/no
// markets lean yes at 50% or more), so a "matched" here can never disagree
// with the published record.

import { favouriteOutcome, leanTier, splitPercents, type Outcome } from "./prediction-display";

export interface RecapSnapshot {
  homeWinProbability: number;
  drawProbability: number;
  awayWinProbability: number;
  predictedScoreHome: number;
  predictedScoreAway: number;
  over25Probability: number;
  bttsProbability: number;
  expectedGoals: number | null;
}

export interface RecapInput {
  home: string;
  away: string;
  snapshot: RecapSnapshot;
  homeScore: number;
  awayScore: number;
}

export interface RecapRow {
  market: string;
  forecast: string;
  actual: string;
  matched: boolean;
}

export interface MatchRecap {
  rows: RecapRow[];
  // Out of the three scored markets: 1X2, over/under 2.5 and BTTS.
  matchedCount: number;
  totalCount: 3;
  sentences: string[];
}

function actualOutcome(homeScore: number, awayScore: number): Outcome {
  return homeScore > awayScore ? "1" : homeScore < awayScore ? "2" : "X";
}

export function buildMatchRecap(input: RecapInput): MatchRecap {
  const { home, away, snapshot: s, homeScore, awayScore } = input;
  const label = (o: Outcome) => (o === "1" ? `${home} win` : o === "2" ? `${away} win` : "a draw");

  const [ph, pd, pa] = splitPercents(s.homeWinProbability, s.drawProbability, s.awayWinProbability);
  const percentOf = (o: Outcome) => (o === "1" ? ph : o === "2" ? pa : pd);

  const pick = favouriteOutcome(s.homeWinProbability, s.drawProbability, s.awayWinProbability);
  const actual = actualOutcome(homeScore, awayScore);
  const oneXTwoMatched = pick === actual;

  const total = homeScore + awayScore;
  const wasOver = total > 2.5;
  const leansOver = s.over25Probability >= 0.5;
  const overMatched = leansOver === wasOver;
  const overPct = Math.round(s.over25Probability * 100);

  const bothScored = homeScore > 0 && awayScore > 0;
  const leansBtts = s.bttsProbability >= 0.5;
  const bttsMatched = leansBtts === bothScored;
  const bttsPct = Math.round(s.bttsProbability * 100);

  const exactScore = s.predictedScoreHome === homeScore && s.predictedScoreAway === awayScore;

  const rows: RecapRow[] = [
    {
      market: "Match result (1X2)",
      forecast: `${label(pick)} ${percentOf(pick)}%`,
      actual: label(actual),
      matched: oneXTwoMatched,
    },
    {
      market: "Over/under 2.5 goals",
      forecast: leansOver ? `Over ${overPct}%` : `Under ${100 - overPct}%`,
      actual: `${total} goal${total === 1 ? "" : "s"} (${wasOver ? "over" : "under"})`,
      matched: overMatched,
    },
    {
      market: "Both teams to score",
      forecast: leansBtts ? `Yes ${bttsPct}%` : `No ${100 - bttsPct}%`,
      actual: bothScored ? "Yes" : "No",
      matched: bttsMatched,
    },
    {
      market: "Most likely score",
      forecast: `${s.predictedScoreHome}–${s.predictedScoreAway}`,
      actual: `${homeScore}–${awayScore}`,
      matched: exactScore,
    },
  ];

  const matchedCount = [oneXTwoMatched, overMatched, bttsMatched].filter(Boolean).length;

  const sentences: string[] = [];

  // 1X2: wording depends on whether the lean was right and how strong it was.
  const tier = leanTier(percentOf(pick) / 100);
  if (oneXTwoMatched) {
    sentences.push(
      tier === "high"
        ? `The model's strongest lean before kickoff, ${label(pick)} at ${percentOf(pick)}%, matched the result.`
        : `The model's lean before kickoff, ${label(pick)} at ${percentOf(pick)}%, matched the result, though it was never a decisive one.`,
    );
  } else {
    const actualPct = percentOf(actual);
    sentences.push(
      `The model's lean before kickoff, ${label(pick)} at ${percentOf(pick)}%, did not match: the match ended with ${label(actual)}, an outcome it had given ${actualPct}%.` +
        (actualPct <= 20 ? " That was one of the less likely results in the model's view." : ""),
    );
  }

  // Goals: compare the real total with the stored expectation, if there was one.
  if (s.expectedGoals !== null) {
    const gap = total - s.expectedGoals;
    const where = gap > 1 ? "well above" : gap < -1 ? "well below" : "close to";
    sentences.push(
      `${total} goal${total === 1 ? " was" : "s were"} scored, ${where} the model's expectation of about ${s.expectedGoals.toFixed(1)}.`,
    );
  }

  sentences.push(
    exactScore
      ? `The most likely scoreline, ${s.predictedScoreHome}–${s.predictedScoreAway}, is exactly what happened.`
      : `The most likely scoreline was ${s.predictedScoreHome}–${s.predictedScoreAway}; the final score was ${homeScore}–${awayScore}.`,
  );

  return { rows, matchedCount, totalCount: 3, sentences };
}
