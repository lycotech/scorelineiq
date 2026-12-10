// The two goal markets the model outputs besides 1X2: over 2.5 goals and
// both teams to score. Pure helpers shared by /over-2-5-goals and
// /both-teams-to-score; every figure comes from a stored prediction.

export type GoalMarket = "over25" | "btts";

interface GoalProbabilities {
  over25Probability: number;
  bttsProbability: number;
}

export function marketProbability(market: GoalMarket, p: GoalProbabilities): number {
  return market === "over25" ? p.over25Probability : p.bttsProbability;
}

// Whether the market happened in a finished match.
export function marketHappened(market: GoalMarket, homeScore: number, awayScore: number): boolean {
  return market === "over25" ? homeScore + awayScore > 2 : homeScore > 0 && awayScore > 0;
}

// The model's lean is "yes" at 50% or above, matching the Over/Under
// label the fixture table already shows.
export function marketLeansYes(probability: number): boolean {
  return probability >= 0.5;
}

interface Rankable {
  slug: string;
  kickoffAt: Date;
  prediction: GoalProbabilities | null;
}

// Fixtures with a prediction, highest probability first; ties broken by
// kickoff then slug so the order is stable.
export function rankByMarket<T extends Rankable>(fixtures: T[], market: GoalMarket, limit: number): T[] {
  return fixtures
    .flatMap((f) => (f.prediction ? [{ f, p: marketProbability(market, f.prediction) }] : []))
    .sort((a, b) => b.p - a.p || a.f.kickoffAt.getTime() - b.f.kickoffAt.getTime() || a.f.slug.localeCompare(b.f.slug))
    .slice(0, limit)
    .map((x) => x.f);
}

interface RecordRow extends GoalProbabilities {
  result: { homeScore: number; awayScore: number } | null;
}

// How the model's yes/no lean fared over finished matches.
export function marketRecord(market: GoalMarket, rows: RecordRow[]): { total: number; matched: number } {
  let total = 0;
  let matched = 0;
  for (const r of rows) {
    if (!r.result) continue;
    total += 1;
    const leanYes = marketLeansYes(marketProbability(market, r));
    if (leanYes === marketHappened(market, r.result.homeScore, r.result.awayScore)) matched += 1;
  }
  return { total, matched };
}
