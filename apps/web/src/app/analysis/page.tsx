import Link from "next/link";
import type { Metadata } from "next";
import { publishedPosts } from "../../lib/analysis";
import { ALL_POSTS } from "../../content/analysis";
import { formatDateHeading } from "../../lib/format";
import { NOINDEX } from "../../lib/indexing";

// No database: posts are bundled modules, so this renders at build time.
export const revalidate = 3600;

const TITLE = "Football analysis";
const DESCRIPTION =
  "Written reviews of how ScorelineIQ's prediction model performed, including the calls it got wrong, based on predictions recorded before kickoff.";

export function generateMetadata(): Metadata {
  const hasPosts = publishedPosts(ALL_POSTS, new Date()).length > 0;
  return {
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: "/analysis" },
    // An empty index is a thin page: keep it out of search until a post exists.
    ...(hasPosts ? {} : { robots: NOINDEX }),
    openGraph: { title: TITLE, description: DESCRIPTION },
    twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
  };
}

export default function AnalysisIndexPage() {
  const posts = publishedPosts(ALL_POSTS, new Date());

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{TITLE}</h1>
        <p className="mt-1 max-w-2xl text-sm text-zinc-500">{DESCRIPTION}</p>
      </div>

      {posts.length === 0 ? (
        <p className="text-sm text-zinc-500">No analysis published yet.</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {posts.map((post) => (
            <li key={post.slug} className="rounded-lg border border-border p-4">
              <div className="text-xs text-zinc-500">{formatDateHeading(new Date(`${post.publishedAt}T00:00:00Z`))}</div>
              <Link href={`/analysis/${post.slug}`} className="mt-1 block text-lg font-semibold text-primary hover:underline">
                {post.title}
              </Link>
              <p className="mt-1 text-sm text-zinc-700">{post.description}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
