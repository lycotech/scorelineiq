import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { findPublishedPost, publishedPosts, renderPostBody } from "../../../lib/analysis";
import { ALL_POSTS } from "../../../content/analysis";
import { formatDateHeading } from "../../../lib/format";
import { ExploreLinks } from "../../../components/ExploreLinks";

// Posts are bundled modules (no database), so pages render at build time.
// Drafts get no page: unknown or unpublished slugs are a 404.
export const revalidate = 3600;
export const dynamicParams = false;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return publishedPosts(ALL_POSTS, new Date()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = findPublishedPost(ALL_POSTS, slug, new Date());
  if (!post) return {};
  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: `/analysis/${post.slug}` },
    openGraph: { title: post.title, description: post.description, type: "article", publishedTime: post.publishedAt ?? undefined },
    twitter: { card: "summary_large_image", title: post.title, description: post.description },
  };
}

// Article typography without a plugin: style the rendered Markdown's elements.
const PROSE =
  "max-w-2xl text-sm leading-relaxed text-zinc-700 [&_a]:text-primary [&_a]:underline [&_h2]:mb-2 [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-zinc-950 [&_hr]:my-6 [&_hr]:border-border [&_li]:mt-1 [&_p]:mt-3 [&_table]:mt-3 [&_table]:w-full [&_table]:text-sm [&_td]:border-t [&_td]:border-border [&_td]:px-2 [&_td]:py-1.5 [&_th]:px-2 [&_th]:py-1.5 [&_th]:text-left [&_th]:font-semibold [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5";

export default async function AnalysisPostPage({ params }: PageProps) {
  const { slug } = await params;
  const post = findPublishedPost(ALL_POSTS, slug, new Date());
  if (!post) notFound();

  const siteUrl = process.env.SITE_URL ?? "https://scorelineiq.com";
  const url = `${siteUrl}/analysis/${post.slug}`;
  const articleLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.description,
    datePublished: post.publishedAt,
    mainEntityOfPage: url,
    author: { "@type": "Organization", name: "ScorelineIQ", url: siteUrl },
    publisher: { "@type": "Organization", name: "ScorelineIQ", url: siteUrl },
  };
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
      { "@type": "ListItem", position: 2, name: "Analysis", item: `${siteUrl}/analysis` },
      { "@type": "ListItem", position: 3, name: post.title },
    ],
  };

  return (
    <article className="flex flex-col gap-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />

      <nav className="text-xs text-zinc-500">
        <Link href="/" className="hover:underline">Home</Link>
        <span className="mx-1.5">/</span>
        <Link href="/analysis" className="hover:underline">Analysis</Link>
      </nav>

      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{post.title}</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {formatDateHeading(new Date(`${post.publishedAt}T00:00:00Z`))} &middot; ScorelineIQ
        </p>
      </div>

      <div className={PROSE} dangerouslySetInnerHTML={{ __html: renderPostBody(post.body) }} />

      <ExploreLinks />
    </article>
  );
}
