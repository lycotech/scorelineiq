import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTeamBySlug } from "../../../lib/queries";
import { formatShortDate } from "../../../lib/format";
import { buildTeamSummary, resultLetter } from "../../../lib/team-pages";
import { buildNextMatch } from "../../../lib/next-match";
import { FixtureTable } from "../../../components/FixtureTable";
import { AdSlot } from "../../../components/AdSlot";
import { ExploreLinks } from "../../../components/ExploreLinks";

export const revalidate = 3600;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getTeamBySlug(slug);
  if (!data) return {};
  const { team } = data;
  const title = `${team.name} form, results & predictions`;
  const description = `${team.name} (${team.league.name}): season record, recent results, upcoming fixtures and statistical match predictions.`;
  return {
    title,
    description,
    alternates: { canonical: `/team/${slug}` },
    openGraph: { title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function TeamPage({ params }: PageProps) {
  const { slug } = await params;
  const data = await getTeamBySlug(slug);
  if (!data) notFound();

  const { team, upcoming, opponentElo, recent, split, splitMatchCount, modelRecord, leagueRank, eloRank, leagueSize, leagueAvgGoalsPerGame } = data;

  const next = upcoming[0] ?? null;
  const nextIsHome = next ? next.homeTeam.slug === team.slug : false;
  const nextMatch =
    next &&
    buildNextMatch({
      teamName: team.name,
      teamElo: team.eloRating,
      teamForm: nextIsHome ? next.homeTeam.form : next.awayTeam.form,
      opponentName: nextIsHome ? next.awayTeam.name : next.homeTeam.name,
      opponentElo,
      opponentForm: nextIsHome ? next.awayTeam.form : next.homeTeam.form,
      isHome: nextIsHome,
      leagueName: next.league.name,
      sameLeague: next.league.slug === team.league.slug,
      kickoffAt: next.kickoffAt,
      prediction: next.prediction,
    });

  const summary = buildTeamSummary({
    name: team.name,
    leagueName: team.league.name,
    played: team.played ?? 0,
    won: team.won,
    draw: team.draw,
    lost: team.lost,
    goalsFor: team.goalsFor,
    goalsAgainst: team.goalsAgainst,
    points: team.points,
    leagueRank,
    leagueSize,
    leagueAvgGoalsPerGame,
    eloRating: team.eloRating,
    eloRank,
    recent: recent.map((r) => ({ scored: r.scored, conceded: r.conceded })),
  });

  const teamLd = {
    "@context": "https://schema.org",
    "@type": "SportsTeam",
    name: team.name,
    sport: "Soccer",
    memberOf: { "@type": "SportsOrganization", name: team.league.name },
  };
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "/" },
      { "@type": "ListItem", position: 2, name: team.league.name, item: `/league/${team.league.slug}` },
      { "@type": "ListItem", position: 3, name: team.name, item: `/team/${team.slug}` },
    ],
  };

  return (
    <div className="flex flex-col gap-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(teamLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />

      <nav className="text-xs text-zinc-500">
        <Link href="/" className="hover:underline">Home</Link>
        <span className="mx-1.5">/</span>
        <Link href={`/league/${team.league.slug}`} className="hover:underline">{team.league.name}</Link>
      </nav>

      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{team.name}</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {team.league.name}
          {team.league.country && team.league.country !== "Unknown" ? ` · ${team.league.country}` : ""}
        </p>
      </div>

      {summary.length > 0 && (
        <section className="flex flex-col gap-2 text-sm text-zinc-700">
          {summary.map((sentence) => (
            <p key={sentence}>{sentence}</p>
          ))}
        </section>
      )}

      {next && nextMatch && (
        <section className="rounded-lg border border-border bg-primary-soft/40 p-4">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-primary">Next match</h2>
          <div className="flex flex-col gap-2 text-sm text-zinc-700">
            {nextMatch.map((sentence) => (
              <p key={sentence}>{sentence}</p>
            ))}
          </div>
          <p className="mt-3 text-sm">
            <Link href={`/match/${next.slug}`} className="font-medium underline">
              Full prediction: {next.homeTeam.name} v {next.awayTeam.name}
            </Link>
          </p>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-primary">Season record</h2>
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-7">
          {[
            ["Played", team.played],
            ["Won", team.won],
            ["Drawn", team.draw],
            ["Lost", team.lost],
            ["GF", team.goalsFor],
            ["GA", team.goalsAgainst],
            ["Points", team.points],
          ].map(([label, value]) => (
            <div key={label as string} className="rounded-lg border border-border p-3 text-center">
              <div className="text-xs text-zinc-500">{label}</div>
              <div className="mt-1 text-lg font-semibold text-primary">{value ?? "–"}</div>
            </div>
          ))}
        </div>
      </section>

      {splitMatchCount >= 2 && (
        <section>
          <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-primary">Home and away</h2>
          <p className="mb-3 text-xs text-zinc-500">
            From the {splitMatchCount} finished matches we hold for {team.name}, across all competitions.
          </p>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[420px] text-sm">
              <thead>
                <tr className="text-left text-xs text-zinc-500">
                  <th className="py-2 pl-4 pr-2 font-medium"></th>
                  <th className="px-2 py-2 font-medium">P</th>
                  <th className="px-2 py-2 font-medium">W</th>
                  <th className="px-2 py-2 font-medium">D</th>
                  <th className="px-2 py-2 font-medium">L</th>
                  <th className="px-2 py-2 font-medium">GF</th>
                  <th className="py-2 pl-2 pr-4 font-medium">GA</th>
                </tr>
              </thead>
              <tbody>
                {(
                  [
                    ["Home", split.home],
                    ["Away", split.away],
                  ] as const
                ).map(([label, r]) => (
                  <tr key={label} className="border-t border-border">
                    <td className="py-2 pl-4 pr-2 font-medium">{label}</td>
                    <td className="px-2 py-2">{r.played}</td>
                    <td className="px-2 py-2">{r.won}</td>
                    <td className="px-2 py-2">{r.drawn}</td>
                    <td className="px-2 py-2">{r.lost}</td>
                    <td className="px-2 py-2">{r.goalsFor}</td>
                    <td className="py-2 pl-2 pr-4">{r.goalsAgainst}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {modelRecord && (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-primary">Model record</h2>
          <p className="text-sm text-zinc-700">
            Our recorded pre-kickoff 1X2 call matched the result in {modelRecord.matched} of {modelRecord.total}{" "}
            {team.name} matches since the prediction record began. A small sample, so treat it as context, not a
            trend. See the full{" "}
            <Link href="/history" className="underline">prediction history</Link>.
          </p>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-primary">Recent results</h2>
        {recent.length === 0 ? (
          <p className="text-sm text-zinc-500">No finished matches recorded for this team yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[420px] text-sm">
              <tbody>
                {recent.map((r) => (
                  <tr key={r.slug} className="border-t border-border first:border-t-0">
                    <td className="py-2 pl-4 pr-2 text-xs text-zinc-500">{formatShortDate(r.kickoffAt)}</td>
                    <td className="px-2 py-2">
                      <Link href={`/match/${r.slug}`} className="hover:underline">
                        {r.isHome ? "vs" : "at"} {r.opponent}
                      </Link>
                    </td>
                    <td className="px-2 py-2 text-right font-medium">
                      {r.scored}–{r.conceded}
                    </td>
                    <td className="py-2 pl-2 pr-4 text-right text-xs font-semibold text-zinc-500">
                      {resultLetter({ scored: r.scored, conceded: r.conceded })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-primary">Upcoming fixtures</h2>
        {upcoming.length === 0 ? (
          <p className="text-sm text-zinc-500">No upcoming fixtures ingested for this team yet.</p>
        ) : (
          <FixtureTable fixtures={upcoming} showLeague={false} />
        )}
      </section>

      <p className="text-xs text-zinc-500">
        Figures come from the data we store for each match and the standings we last synced. Predictions are
        statistical estimates, not advice.{" "}
        <Link href="/how-it-works" className="underline">How predictions are made</Link>.
      </p>

      <ExploreLinks />

      <AdSlot height={250} />
    </div>
  );
}
