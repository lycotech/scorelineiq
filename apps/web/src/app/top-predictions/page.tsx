import Link from "next/link";
import type { Metadata } from "next";
import { getUpcomingFixtures, getPredictionHistory } from "../../lib/queries";
import { pickTopFixtures } from "../../lib/top-picks";
import { topPercent } from "../../lib/prediction-display";
import { formatShortDate } from "../../lib/format";
import { FixtureTable } from "../../components/FixtureTable";
import { AdSlot } from "../../components/AdSlot";

// See src/app/page.tsx for why this is dynamic rather than static+ISR
// (the Docker build has no database to prerender against).
export const dynamic = "force-dynamic";

const TITLE = "Highest-confidence football predictions";
const DESCRIPTION =
  "The upcoming matches where our statistical model favours one result most strongly, and how its most confident recent calls turned out, hits and misses included.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/top-predictions" },
  openGraph: { title: TITLE, description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

const DAY_MS = 24 * 60 * 60 * 1000;

type Side = "HOME" | "DRAW" | "AWAY";

function leanOf(r: { homeWinProbability: number; drawProbability: number; awayWinProbability: number }): Side {
  const max = Math.max(r.homeWinProbability, r.drawProbability, r.awayWinProbability);
  if (max === r.homeWinProbability) return "HOME";
  if (max === r.drawProbability) return "DRAW";
  return "AWAY";
}

export default async function TopPredictionsPage() {
  const now = new Date();
  const [upcoming, history] = await Promise.all([
    getUpcomingFixtures(3),
    getPredictionHistory(new Date(now.getTime() - 7 * DAY_MS), now),
  ]);

  const top = pickTopFixtures(upcoming, 10);

  const recentCalls = history.rows
    .flatMap((r) => {
      if (!r.result) return [];
      const lean = leanOf(r);
      const actual: Side =
        r.result.homeScore > r.result.awayScore ? "HOME" : r.result.homeScore < r.result.awayScore ? "AWAY" : "DRAW";
      return [
        {
          r,
          result: r.result,
          matched: lean === actual,
          top: topPercent(r.homeWinProbability, r.drawProbability, r.awayWinProbability),
        },
      ];
    })
    .sort((a, b) => b.top - a.top)
    .slice(0, 10);
  const matched = recentCalls.filter((c) => c.matched).length;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{TITLE}</h1>
        <p className="mt-1 max-w-2xl text-sm text-zinc-500">
          Matches in the next three days where the model gives one result its highest probability. High
          confidence is not a certainty: football is unpredictable and the model is often wrong. This is
          statistical analysis, not betting advice.
        </p>
      </div>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-primary">
          Strongest model leans, next 3 days
        </h2>
        {top.length === 0 ? (
          <p className="text-sm text-zinc-500">No upcoming predictions yet. Check back after the next update.</p>
        ) : (
          <FixtureTable fixtures={top} />
        )}
      </section>

      <section>
        <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-primary">
          How the most confident recent calls went
        </h2>
        {recentCalls.length === 0 ? (
          <p className="text-sm text-zinc-500">
            No finished matches with a recorded pre-kickoff prediction in the last 7 days.
          </p>
        ) : (
          <>
            <p className="mb-3 text-sm text-zinc-700">
              Of the {recentCalls.length} most confident calls from the last 7 days, {matched} matched the result
              and {recentCalls.length - matched} did not. Every prediction was recorded before kickoff; see the
              full{" "}
              <Link href="/history" className="underline">
                prediction history
              </Link>
              .
            </p>
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full min-w-[480px] text-sm">
                <tbody>
                  {recentCalls.map(({ r, result, matched: ok, top: pct }) => (
                    <tr key={r.fixtureSlug} className="border-t border-border first:border-t-0">
                      <td className="py-2 pl-4 pr-2 text-xs text-zinc-500">{formatShortDate(r.kickoffAt)}</td>
                      <td className="px-2 py-2">
                        <Link href={`/match/${r.fixtureSlug}`} className="hover:underline">
                          {r.homeTeam} vs {r.awayTeam}
                        </Link>
                      </td>
                      <td className="px-2 py-2 text-xs text-zinc-500">{pct}%</td>
                      <td className="px-2 py-2 text-right font-medium">
                        {result.homeScore}–{result.awayScore}
                      </td>
                      <td className="py-2 pl-2 pr-4 text-right text-xs font-semibold text-zinc-500">
                        {ok ? "1X2 matched" : "1X2 missed"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <p className="text-xs text-zinc-500">
        See the overall{" "}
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
