import { test } from "node:test";
import assert from "node:assert/strict";
import { findPublishedPost, isValidPost, publishedPosts, renderPostBody, type AnalysisPost } from "./analysis";
import { ALL_POSTS } from "../content/analysis";

const now = new Date("2026-12-10T12:00:00Z");
const post = (slug: string, publishedAt: string | null): AnalysisPost => ({
  slug,
  title: "Title",
  description: "Description",
  publishedAt,
  body: "Body",
});

test("drafts and future-dated posts stay hidden", () => {
  const posts = [post("draft", null), post("future", "2026-12-11"), post("old", "2026-12-01"), post("new", "2026-12-10")];
  assert.deepEqual(publishedPosts(posts, now).map((p) => p.slug), ["new", "old"]);
  assert.equal(findPublishedPost(posts, "draft", now), null);
  assert.equal(findPublishedPost(posts, "old", now)?.slug, "old");
});

test("isValidPost rejects bad slugs, empty fields and bad dates", () => {
  assert.equal(isValidPost(post("ok-slug-2026", "2026-12-10")), true);
  assert.equal(isValidPost(post("Bad Slug", null)), false);
  assert.equal(isValidPost({ ...post("x", null), title: " " }), false);
  assert.equal(isValidPost(post("x", "10/12/2026")), false);
});

test("renderPostBody handles headings, links and tables", () => {
  const html = renderPostBody("## Heading\n\nSee [accuracy](/accuracy).\n\n| a | b |\n|---|---|\n| 1 | 2 |\n");
  assert.match(html, /<h2>Heading<\/h2>/);
  assert.match(html, /<a href="\/accuracy">accuracy<\/a>/);
  assert.match(html, /<table>/);
});

test("every committed post is valid and slugs are unique", () => {
  for (const p of ALL_POSTS) assert.ok(isValidPost(p), `invalid post: ${p.slug}`);
  assert.equal(new Set(ALL_POSTS.map((p) => p.slug)).size, ALL_POSTS.length);
});
