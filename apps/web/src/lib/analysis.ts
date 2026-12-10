// Written analysis posts. Each post lives in src/content/analysis as a
// TypeScript module holding Markdown, so it is bundled at build time (the
// standalone Docker image has no loose content files to read at runtime).
//
// A post is hidden until `publishedAt` is set: drafts can be committed and
// reviewed without appearing on the site, in the sitemap or in links.

import { marked } from "marked";

export interface AnalysisPost {
  slug: string;
  title: string;
  // Used for the meta description and the index card.
  description: string;
  // ISO date (YYYY-MM-DD). null = draft, never shown.
  publishedAt: string | null;
  // Markdown. Every figure must come from stored predictions and results.
  body: string;
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isValidPost(post: AnalysisPost): boolean {
  return (
    SLUG_PATTERN.test(post.slug) &&
    post.title.trim().length > 0 &&
    post.description.trim().length > 0 &&
    post.body.trim().length > 0 &&
    (post.publishedAt === null || (/^\d{4}-\d{2}-\d{2}$/.test(post.publishedAt) && !Number.isNaN(Date.parse(post.publishedAt))))
  );
}

// Published, valid posts, newest first. A post dated in the future stays
// hidden until that date.
export function publishedPosts(posts: AnalysisPost[], now: Date): AnalysisPost[] {
  return posts
    .filter((p) => isValidPost(p) && p.publishedAt !== null && Date.parse(p.publishedAt) <= now.getTime())
    .sort((a, b) => (b.publishedAt as string).localeCompare(a.publishedAt as string) || a.slug.localeCompare(b.slug));
}

export function findPublishedPost(posts: AnalysisPost[], slug: string, now: Date): AnalysisPost | null {
  return publishedPosts(posts, now).find((p) => p.slug === slug) ?? null;
}

// Markdown to HTML. Bodies are written by us and committed to the repo,
// not user input, so the HTML is rendered as-is.
export function renderPostBody(body: string): string {
  return marked.parse(body, { async: false, gfm: true });
}
