import Link from "next/link";
import { getPredictionHistory, getUpcomingFixtures } from "../lib/queries";
import { marketHappened, marketLeansYes, marketProbability, marketRecord, rankByMarket, type GoalMarket } from "../lib/goal-markets";
import { formatPercent, formatShortDate } from "../lib/format";
import { FixtureTable } from "./FixtureTable";
import { AdSlot } from "./AdSlot";

const DAY_MS = 24 * 60 * 60 * 1000;
const UPCOMING_LIMIT = 15;
const RECENT_LIMIT = 10;

export const GOAL_MARKET_COPY: Record<
  GoalMarket,
  {
    title: string;
    description: string;
    intro: string;
    yes: string;
    no: string;
    // How the record sentence names the lean, and what counts as a "yes".
    lean: string;
    leanYes: string;
    upcomingHeading: string;
    other: { href: string; label: string };
  }
> = {
  over25: {
    title: "Over 2.5 goals predictions",
    description:
      "Upcoming football matches ranked by the model's probability of three or more goals, and how its over/under 2.5 leans fared in the last 7 days, hits and misses included.",
    intro:
      "Matches in the next three days ranked by the model's probability of three or more goals in total. A high figure is a statistical estimate, not a certainty.",
    yes: "Over 2.5",
    no: "Under 2.5",
    lean: "over / under 2.5 lean",
    leanYes: "over",
    upcomingHeading: "Highest over 2.5 probability, next 3 days",
    other: { href: "/both-teams-to-score", label: "both teams to score" },
  },
  btts: {
    title: "Both teams to score predictions",
    description:
      "Upcoming football matches ranked by the model's probability that both teams score, and how its BTTS leans fared in the last 7 days, hits and misses included.",
    intro:
      "Matches in the next three days ranked by the model's probability that both teams score. A high figure is a statistical estimate, not a certainty.",
    yes: "Both scored",
    no: "Not both",
    lean: "yes / no lean on both teams scoring",
    leanYes: "yes",
    upcomingHeading: "Highest both-teams-to-score probability, next 3 days",
    other: { href: "/over-2-5-goals", label: "over 2.5 goals" },
  },
};

export async function GoalMarketPage({ market }: { market: GoalMarket }) {
  const copy = GOAL_MARKET_COPY[market];
  const now = new Date();
  const [upcoming, history] = await Promise.all([
    getUpcomingFixtures(3),
    getPredictionHistory(new Date(now.getTime() - 7 * DAY_MS), now),
  ]);

  const ranked = rankByMarket(upcoming, market, UPCOMING_LIMIT);
  const record = marketRecord(market, history.rows);
  const recent = history.rows
    .flatMap((r) => (r.result ? [{ r, result: r.result, p: marketProbability(market, r) }] : []))
    .sort((a, b) => b.p - a.p)
    .slice(0, RECENT_LIMIT);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{copy.title}</h1>
        <p className="mt-1 max-w-2xl text-sm text-zinc-500">
          {copy.intro} Football is unpredictable and the model is often wrong. This is statistical analysis,
          not betting advice.
        </p>
      </div>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-primary">{copy.upcomingHeading}</h2>
        {ranked.length === 0 ? (
          <p className="text-sm text-zinc-500">No upcoming predictions yet. Check back after the next update.</p>
        ) : (
          <FixtureTable fixtures={ranked} />
        )}
      </section>

      <section>
        <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-primary">How recent leans went</h2>
        {record.total === 0 ? (
          <p className="text-sm text-zinc-500">
            No finished matches with a recorded pre-kickoff prediction in the last 7 days.
          </p>
        ) : (
          <>
            <p className="mb-3 text-sm text-zinc-700">
              Across {record.total} finished matches from the last 7 days, the model&apos;s {copy.lean} (50% or more
              counts as {copy.leanYes})
              matched the result {record.matched} times and missed {record.total - record.matched} times. Below are
              the {recent.length} matches it rated most likely; every prediction was recorded before kickoff (see the
              full{" "}
              <Link href="/history" className="underline">
                prediction history
              </Link>
              ).
            </p>
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full min-w-[480px] text-sm">
                <tbody>
                  {recent.map(({ r, result, p }) => {
                    const happened = marketHappened(market, result.homeScore, result.awayScore);
                    const matched = marketLeansYes(p) === happened;
                    return (
                      <tr key={r.fixtureSlug} className="border-t border-border first:border-t-0">
                        <td className="py-2 pl-4 pr-2 text-xs text-zinc-500">{formatShortDate(r.kickoffAt)}</td>
                        <td className="px-2 py-2">
                          <Link href={`/match/${r.fixtureSlug}`} className="hover:underline">
                            {r.homeTeam} vs {r.awayTeam}
                          </Link>
                        </td>
                        <td className="px-2 py-2 text-xs text-zinc-500">{formatPercent(p)}</td>
                        <td className="px-2 py-2 text-right font-medium">
                          {result.homeScore}–{result.awayScore}
                        </td>
                        <td className="py-2 pl-2 pr-4 text-right text-xs font-semibold text-zinc-500">
                          {happened ? copy.yes : copy.no} &middot; {matched ? "matched" : "missed"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <p className="text-xs text-zinc-500">
        See also{" "}
        <Link href={copy.other.href} className="underline">
          {copy.other.label}
        </Link>
        ,{" "}
        <Link href="/top-predictions" className="underline">
          top predictions
        </Link>
        , the{" "}
        <Link href="/accuracy" className="underline">
          accuracy record
        </Link>{" "}
        and{" "}
        <Link href="/how-it-works" className="underline">
          how predictions are made
        </Link>
        .
      </p>

      <AdSlot height={250} />
    </div>
  );
}
