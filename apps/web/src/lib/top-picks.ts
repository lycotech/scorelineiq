// Ranks fixtures by how strongly the model favours one result. Pure and
// deterministic (ties broken by kickoff, then slug) so it can be tested
// without a database. Only fixtures with a stored prediction are ranked.
import { topPercent } from "./prediction-display";

interface Rankable {
  slug: string;
  kickoffAt: Date;
  prediction: { homeWinProbability: number; drawProbability: number; awayWinProbability: number } | null;
}

export function pickTopFixtures<T extends Rankable>(fixtures: T[], limit: number): T[] {
  return fixtures
    .flatMap((f) =>
      f.prediction
        ? [
            {
              f,
              top: topPercent(f.prediction.homeWinProbability, f.prediction.drawProbability, f.prediction.awayWinProbability),
            },
          ]
        : [],
    )
    .sort(
      (a, b) =>
        b.top - a.top || a.f.kickoffAt.getTime() - b.f.kickoffAt.getTime() || a.f.slug.localeCompare(b.f.slug),
    )
    .slice(0, limit)
    .map((x) => x.f);
}
