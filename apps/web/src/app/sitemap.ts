import type { MetadataRoute } from "next";
import { getAllFixtureSlugsForSitemap, getAllLeagueSlugsForSitemap, getAllTeamSlugsForSitemap } from "../lib/queries";
import { toDateParam } from "../lib/format";
import { isDateIndexable, isLeaguePageIndexable, isMatchIndexable } from "../lib/indexing";
import { RETIRED_LEAGUE_SLUGS, RETIRED_MATCH_SLUGS } from "../lib/retired-urls";
import { publishedPosts } from "../lib/analysis";
import { ALL_POSTS } from "../content/analysis";

// A single sitemap file is enough at current volume (dozens of URLs).
// Next.js supports generateSitemaps() to split into multiple files once
// this approaches the ~50k-URL-per-file limit search engines expect —
// revisit once real fixture volume (per docs/IMPLEMENTATION_PLAN.md's
// "30-40 games/day" target) makes that necessary.
//
// Rendered per-request rather than at build time — see
// src/app/page.tsx for why (no live database reachable from inside the
// Docker build).
export const dynamic = "force-dynamic";

function analysisRoutes(baseUrl: string): MetadataRoute.Sitemap {
  const posts = publishedPosts(ALL_POSTS, new Date());
  if (posts.length === 0) return [];
  return [
    { url: `${baseUrl}/analysis`, changeFrequency: "weekly", priority: 0.6 },
    ...posts.map((p) => ({
      url: `${baseUrl}/analysis/${p.slug}`,
      lastModified: new Date(`${p.publishedAt}T00:00:00Z`),
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })),
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.SITE_URL ?? "https://scorelineiq.com";

  const [allFixtures, allLeagues, teams] = await Promise.all([
    getAllFixtureSlugsForSitemap(),
    getAllLeagueSlugsForSitemap(),
    getAllTeamSlugsForSitemap(),
  ]);
  // Retired duplicates redirect elsewhere, so they must not be listed.
  const liveFixtures = allFixtures.filter((f) => !RETIRED_MATCH_SLUGS.has(f.slug));
  // Pages marked noindex (see lib/indexing) are not listed either.
  const fixtures = liveFixtures.filter((f) =>
    isMatchIndexable({
      leagueName: f.league.name,
      hasPrediction: f.prediction !== null,
      homePlayed: f.homeTeam.played,
      awayPlayed: f.awayTeam.played,
    }),
  );
  const leagues = allLeagues.filter((l) => !RETIRED_LEAGUE_SLUGS.has(l.slug) && isLeaguePageIndexable(l));

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: baseUrl, changeFrequency: "hourly", priority: 1 },
    { url: `${baseUrl}/accuracy`, changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/top-predictions`, changeFrequency: "hourly", priority: 0.7 },
    { url: `${baseUrl}/over-2-5-goals`, changeFrequency: "hourly", priority: 0.6 },
    { url: `${baseUrl}/both-teams-to-score`, changeFrequency: "hourly", priority: 0.6 },
    // Analysis: listed only once a post is published (drafts never are).
    ...analysisRoutes(baseUrl),
    { url: `${baseUrl}/how-it-works`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/about`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${baseUrl}/responsible-gambling`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${baseUrl}/privacy`, changeFrequency: "monthly", priority: 0.2 },
    { url: `${baseUrl}/terms`, changeFrequency: "monthly", priority: 0.2 },
  ];

  const leagueRoutes: MetadataRoute.Sitemap = leagues.map((league) => ({
    url: `${baseUrl}/league/${league.slug}`,
    lastModified: league.updatedAt,
    changeFrequency: "daily",
    priority: 0.7,
  }));

  const teamRoutes: MetadataRoute.Sitemap = teams.map((team) => ({
    url: `${baseUrl}/team/${team.slug}`,
    lastModified: team.updatedAt,
    changeFrequency: "daily",
    priority: 0.6,
  }));

  const matchRoutes: MetadataRoute.Sitemap = fixtures.map((fixture) => ({
    url: `${baseUrl}/match/${fixture.slug}`,
    lastModified: fixture.updatedAt,
    changeFrequency: "daily",
    priority: 0.6,
  }));

  const dayArchiveDates = [
    ...new Set(
      liveFixtures
        .filter((f) => isDateIndexable([{ leagueName: f.league.name, hasPrediction: f.prediction !== null }]))
        .map((f) => toDateParam(f.kickoffAt)),
    ),
  ];
  const dayArchiveRoutes: MetadataRoute.Sitemap = dayArchiveDates.map((date) => ({
    url: `${baseUrl}/predictions/${date}`,
    changeFrequency: "daily",
    priority: 0.6,
  }));

  return [...staticRoutes, ...leagueRoutes, ...teamRoutes, ...matchRoutes, ...dayArchiveRoutes];
}
