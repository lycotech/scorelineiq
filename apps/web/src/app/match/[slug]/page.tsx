import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import {
  getFixtureBySlug,
  getOtherUpcomingFixturesInLeague,
  getPreviousMeetings,
  getLeagueOneXTwoAccuracy,
  getPreKickoffSnapshot,
  getTeamMatchesBefore,
} from "../../../lib/queries";
import { venueFormSentences } from "../../../lib/venue-form";
import { buildMatchRecap } from "../../../lib/match-recap";
import { summarizeHeadToHead } from "../../../lib/head-to-head";
import { generateMatchNarrative } from "../../../lib/narrative";
import { formatKickoff, formatPercent, formatShortDate, toDateParam, formatDateHeading } from "../../../lib/format";
import { isMatchIndexable, NOINDEX } from "../../../lib/indexing";
import { AdSlot } from "../../../components/AdSlot";
import { ExploreLinks } from "../../../components/ExploreLinks";
import { FixtureTable } from "../../../components/FixtureTable";
import { TeamName } from "../../../components/TeamName";
import { FormBadge } from "../../../components/FormBadge";
import { StarButton } from "../../../components/StarButton";
import { LocalTime } from "../../../components/LocalTime";
import { doubleChance, hasLeagueAccuracySample, splitPercents } from "../../../lib/prediction-display";

export const revalidate = 300;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const fixture = await getFixtureBySlug(slug);
  if (!fixture) return {};

  const title = `${fixture.homeTeam.name} vs ${fixture.awayTeam.name} prediction`;
  const description = `${title} — 1X2, correct score, over/under 2.5 and BTTS predictions for this ${fixture.league.name} fixture.`;
  const indexable = isMatchIndexable({
    leagueName: fixture.league.name,
    hasPrediction: fixture.prediction !== null,
    homePlayed: fixture.homeTeam.played,
    awayPlayed: fixture.awayTeam.played,
  });
  return {
    title,
    description,
    alternates: { canonical: `/match/${slug}` },
    ...(indexable ? {} : { robots: NOINDEX }),
    openGraph: { title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

// schema.org's EventStatusType has no distinct "in progress" or
// "finished" value — EventScheduled covers both, since it just means
// the event happened/happens as planned (as opposed to cancelled,
// postponed, or rescheduled).
function eventStatusLd(status: string): string {
  if (status === "POSTPONED") return "https://schema.org/EventPostponed";
  if (status === "CANCELLED") return "https://schema.org/EventCancelled";
  return "https://schema.org/EventScheduled";
}

function ProbabilityBar({ label, percent }: { label: string; percent: number }) {
  return (
    <div>
      <div className="flex justify-between text-xs text-zinc-500">
        <span>{label}</span>
        <span>{percent}%</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-primary-soft">
        <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

export default async function MatchPage({ params }: PageProps) {
  const { slug } = await params;
  const fixture = await getFixtureBySlug(slug);
  if (!fixture) notFound();

  const matchPercents: [number, number, number] = fixture.prediction
    ? splitPercents(
        fixture.prediction.homeWinProbability,
        fixture.prediction.drawProbability,
        fixture.prediction.awayWinProbability,
      )
    : [0, 0, 0];
  const doubleChanceFigures = doubleChance(fixture.prediction?.homeWinProbability ?? 0, fixture.prediction?.drawProbability ?? 0, fixture.prediction?.awayWinProbability ?? 0);
  const [otherFixtures, meetings, leagueAccuracy, preKickoffSnapshot, homeMatches, awayMatches] = await Promise.all([
    getOtherUpcomingFixturesInLeague(fixture.league.id, fixture.id),
    getPreviousMeetings(fixture.homeTeam.id, fixture.awayTeam.id, fixture.kickoffAt),
    getLeagueOneXTwoAccuracy(fixture.league.id),
    fixture.result ? getPreKickoffSnapshot(fixture.id, fixture.kickoffAt) : Promise.resolve(null),
    getTeamMatchesBefore(fixture.homeTeam.id, fixture.kickoffAt),
    getTeamMatchesBefore(fixture.awayTeam.id, fixture.kickoffAt),
  ]);
  // Venue form comes from matches before this fixture only, so a finished
  // match's page shows the form going into it, never its own result.
  const narrative = generateMatchNarrative(
    fixture.homeTeam,
    fixture.awayTeam,
    fixture.prediction,
    venueFormSentences(
      { name: fixture.homeTeam.name, matches: homeMatches },
      { name: fixture.awayTeam.name, matches: awayMatches },
    ),
  );
  // Only a finished match with a snapshot recorded before kickoff gets a recap.
  const recap =
    fixture.result && preKickoffSnapshot
      ? buildMatchRecap({
          home: fixture.homeTeam.name,
          away: fixture.awayTeam.name,
          snapshot: preKickoffSnapshot,
          homeScore: fixture.result.homeScore,
          awayScore: fixture.result.awayScore,
        })
      : null;
  const headToHead = summarizeHeadToHead(
    fixture.homeTeam.id,
    meetings.map((m) => ({ homeTeamId: m.homeTeamId, homeScore: m.result.homeScore, awayScore: m.result.awayScore })),
  );
  const kickoffDateParam = toDateParam(fixture.kickoffAt);

  // Google's BreadcrumbList treats itemListElement[].item as the
  // entry's @id and rejects a relative path ("Invalid URL in field
  // id") — every item needs to be absolute, same convention as
  // layout.tsx/sitemap.ts.
  const siteUrl = process.env.SITE_URL ?? "https://scorelineiq.com";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SportsEvent",
    name: `${fixture.homeTeam.name} vs ${fixture.awayTeam.name}`,
    startDate: fixture.kickoffAt.toISOString(),
    sport: "Football",
    eventStatus: eventStatusLd(fixture.status),
    // Football-Data.org's free tier doesn't return venue/stadium data,
    // so this is deliberately coarse (country only) rather than
    // guessing at a specific ground — real data, not a fabricated
    // address. See the league.country field already captured by
    // ingest-fixtures.ts.
    location: {
      "@type": "Place",
      name: fixture.league.country,
      address: { "@type": "PostalAddress", addressCountry: fixture.league.country },
    },
    description: narrative.slice(0, 2).join(" "),
    image: `${siteUrl}/match/${fixture.slug}/opengraph-image`,
    organizer: { "@type": "SportsOrganization", name: fixture.league.name },
    homeTeam: { "@type": "SportsTeam", name: fixture.homeTeam.name },
    awayTeam: { "@type": "SportsTeam", name: fixture.awayTeam.name },
  };

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
      {
        "@type": "ListItem",
        position: 2,
        name: fixture.league.name,
        item: `${siteUrl}/league/${fixture.league.slug}`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: `${fixture.homeTeam.name} vs ${fixture.awayTeam.name}`,
      },
    ],
  };

  return (
    <div className="flex flex-col gap-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />

      <nav className="text-xs text-zinc-500">
        <Link href="/" className="hover:underline">Home</Link>
        <span className="mx-1.5">/</span>
        <Link href={`/league/${fixture.league.slug}`} className="hover:underline">{fixture.league.name}</Link>
      </nav>

      <div>
        <div className="flex items-start gap-2">
          <h1 className="flex-1 text-2xl font-semibold tracking-tight">
            <TeamName team={fixture.homeTeam} leagueName={fixture.league.name} /> vs{" "}
            <TeamName team={fixture.awayTeam} leagueName={fixture.league.name} />
          </h1>
          <StarButton
            slug={fixture.slug}
            home={fixture.homeTeam.name}
            away={fixture.awayTeam.name}
            kickoffAt={fixture.kickoffAt.toISOString()}
          />
        </div>
        <p className="mt-1 text-sm text-zinc-500">
          {fixture.league.name} &middot;{" "}
          <LocalTime iso={fixture.kickoffAt.toISOString()} utcText={formatKickoff(fixture.kickoffAt)} />
        </p>
      </div>

      {(fixture.homeTeam.form || fixture.awayTeam.form) && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-zinc-700">
          {fixture.homeTeam.form && (
            <div className="flex items-center gap-2">
              <span>{fixture.homeTeam.name}</span>
              <FormBadge form={fixture.homeTeam.form} />
            </div>
          )}
          {fixture.awayTeam.form && (
            <div className="flex items-center gap-2">
              <span>{fixture.awayTeam.name}</span>
              <FormBadge form={fixture.awayTeam.form} />
            </div>
          )}
          <span className="text-xs text-zinc-500">Last five results, newest on the right</span>
        </div>
      )}

      {fixture.result && (
        <div className="rounded-lg border border-zinc-200 p-4 text-center">
          <div className="text-xs uppercase text-zinc-500">Full time</div>
          <div className="mt-1 text-3xl font-semibold">
            {fixture.result.homeScore} – {fixture.result.awayScore}
          </div>
        </div>
      )}

      {fixture.prediction ? (
        <section className="flex flex-col gap-6">
          <div>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-primary">
              Match result (1X2)
            </h2>
            <div className="flex flex-col gap-3">
              <ProbabilityBar label={`${fixture.homeTeam.name} win`} percent={matchPercents[0]} />
              <ProbabilityBar label="Draw" percent={matchPercents[1]} />
              <ProbabilityBar label={`${fixture.awayTeam.name} win`} percent={matchPercents[2]} />
            </div>
          </div>

          <div>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-primary">Double chance</h2>
            <div className="grid grid-cols-3 gap-4">
              <div className="rounded-lg border border-border p-3">
                <div className="text-xs text-zinc-500">{fixture.homeTeam.name} win or draw</div>
                <div className="mt-1 text-xl font-semibold text-primary">{doubleChanceFigures.homeOrDraw}%</div>
              </div>
              <div className="rounded-lg border border-border p-3">
                <div className="text-xs text-zinc-500">Either side wins (no draw)</div>
                <div className="mt-1 text-xl font-semibold text-primary">{doubleChanceFigures.homeOrAway}%</div>
              </div>
              <div className="rounded-lg border border-border p-3">
                <div className="text-xs text-zinc-500">{fixture.awayTeam.name} win or draw</div>
                <div className="mt-1 text-xl font-semibold text-primary">{doubleChanceFigures.drawOrAway}%</div>
              </div>
            </div>
            <p className="mt-2 text-xs text-zinc-500">
              Each figure is two of the three results above added together, so it is never lower than either one.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            <div className="rounded-lg border border-border p-3">
              <div className="text-xs text-zinc-500">Most likely score</div>
              <div className="mt-1 text-xl font-semibold text-primary">
                {fixture.prediction.predictedScoreHome}-{fixture.prediction.predictedScoreAway}
              </div>
            </div>
            <div className="rounded-lg border border-border p-3">
              <div className="text-xs text-zinc-500">Expected goals</div>
              <div className="mt-1 text-xl font-semibold text-primary">
                {fixture.prediction.expectedGoals !== null ? fixture.prediction.expectedGoals.toFixed(2) : "–"}
              </div>
            </div>
            <div className="rounded-lg border border-border p-3">
              <div className="text-xs text-zinc-500">Over 2.5 goals</div>
              <div className="mt-1 text-xl font-semibold text-primary">{formatPercent(fixture.prediction.over25Probability)}</div>
            </div>
            <div className="rounded-lg border border-border p-3">
              <div className="text-xs text-zinc-500">BTTS</div>
              <div className="mt-1 text-xl font-semibold text-primary">{formatPercent(fixture.prediction.bttsProbability)}</div>
            </div>
            <div className="rounded-lg border border-border p-3">
              <div className="text-xs text-zinc-500">Confidence</div>
              <div className="mt-1 text-xl font-semibold text-primary">{Math.max(...matchPercents)}%</div>
            </div>
          </div>
          <p className="text-xs text-zinc-500">
            <strong>Confidence</strong> is the probability the model gives its most likely result
            above. <strong>Most likely score</strong> is the single most probable scoreline, and
            <strong> expected goals</strong> is the average number of goals across every scoreline
            the model considers — so they can differ, and the most likely score can even be a draw
            when one side is favoured, because a draw is just one scoreline among many. Score,
            goals, over/under and BTTS come from the goal model alone; only the 1X2 split is
            adjusted by team Elo ratings.
          </p>
        </section>
      ) : (
        <div className="rounded-lg border border-dashed border-border-strong p-6 text-center text-zinc-500">
          Prediction pending — check back closer to kickoff.
        </div>
      )}

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-primary">Match analysis</h2>
        <div className="flex flex-col gap-2 text-sm text-zinc-700">
          {narrative.map((sentence, i) => (
            <p key={i}>{sentence}</p>
          ))}
        </div>
      </section>

      {recap && preKickoffSnapshot && (
        <section>
          <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-primary">Prediction vs result</h2>
          <p className="mb-3 text-xs text-zinc-500">
            Compared with the prediction recorded before kickoff on {formatShortDate(preKickoffSnapshot.createdAt)}.
            Matched {recap.matchedCount} of {recap.totalCount} markets (result, over/under 2.5, both teams to score).
          </p>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[420px] text-sm">
              <thead>
                <tr className="text-left text-xs text-zinc-500">
                  <th className="py-2 pl-4 pr-2 font-medium">Market</th>
                  <th className="px-2 py-2 font-medium">Before kickoff</th>
                  <th className="px-2 py-2 font-medium">Final</th>
                  <th className="py-2 pl-2 pr-4 text-right font-medium">Matched</th>
                </tr>
              </thead>
              <tbody>
                {recap.rows.map((row) => (
                  <tr key={row.market} className="border-t border-border">
                    <td className="py-2 pl-4 pr-2">{row.market}</td>
                    <td className="px-2 py-2">{row.forecast}</td>
                    <td className="px-2 py-2">{row.actual}</td>
                    <td className="py-2 pl-2 pr-4 text-right font-medium">{row.matched ? "Yes" : "No"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-col gap-2 text-sm text-zinc-700">
            {recap.sentences.map((sentence) => (
              <p key={sentence}>{sentence}</p>
            ))}
          </div>
        </section>
      )}

      {meetings.length > 0 && (
        <section>
          <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-primary">Previous meetings</h2>
          <p className="mb-3 text-sm text-zinc-700">
            In the {headToHead.total === 1 ? "one meeting" : `${headToHead.total} meetings`} we hold,{" "}
            {fixture.homeTeam.name} won {headToHead.homeSideWins}, {fixture.awayTeam.name} won{" "}
            {headToHead.awaySideWins} and {headToHead.draws} {headToHead.draws === 1 ? "was" : "were"} drawn.
          </p>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[420px] text-sm">
              <tbody>
                {meetings.map((m) => (
                  <tr key={m.slug} className="border-t border-border first:border-t-0">
                    <td className="py-2 pl-4 pr-2 text-xs text-zinc-500">{formatShortDate(m.kickoffAt)}</td>
                    <td className="px-2 py-2">
                      <Link href={`/match/${m.slug}`} className="hover:underline">
                        {m.homeTeam.name} {m.result.homeScore}–{m.result.awayScore} {m.awayTeam.name}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {leagueAccuracy && hasLeagueAccuracySample(leagueAccuracy.totalCount) && (
        <p className="text-sm text-zinc-700">
          In {fixture.league.name}, the model&apos;s 1X2 pick has matched {leagueAccuracy.hitCount} of{" "}
          {leagueAccuracy.totalCount} recorded results ({Math.round(leagueAccuracy.hitRate * 100)}%). See the full{" "}
          <Link href="/accuracy" className="text-primary underline">
            accuracy record
          </Link>
          .
        </p>
      )}

      <p className="text-sm text-zinc-500">
        See all{" "}
        <Link href={`/predictions/${kickoffDateParam}`} className="text-primary underline">
          predictions for {formatDateHeading(fixture.kickoffAt)}
        </Link>
        .
      </p>

      {otherFixtures.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-primary">
            More {fixture.league.name} fixtures
          </h2>
          <FixtureTable fixtures={otherFixtures} showLeague={false} />
        </section>
      )}

      <ExploreLinks />

      <AdSlot height={250} />

      {fixture.prediction && (
        <p className="text-xs text-zinc-400">
          Model version {fixture.prediction.modelVersion}. See{" "}
          <Link href="/how-it-works" className="underline">
            how predictions are made
          </Link>
          .
        </p>
      )}
    </div>
  );
}
