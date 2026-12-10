"use client";

import { useStarredMatches } from "./useStarredMatches";

export function StarButton({
  slug,
  home,
  away,
  kickoffAt,
}: {
  slug: string;
  home: string;
  away: string;
  kickoffAt: string; // ISO
}) {
  const { isStarred, toggle } = useStarredMatches();
  const starred = isStarred(slug);
  const label = starred ? `Unstar ${home} vs ${away}` : `Star ${home} vs ${away}`;

  return (
    <button
      type="button"
      onClick={() => toggle({ slug, home, away, kickoffAt })}
      aria-pressed={starred}
      aria-label={label}
      title={starred ? "Starred — saved in this browser only" : "Star this match (saved in this browser only)"}
      className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md text-lg leading-none transition-colors hover:bg-border ${
        starred ? "text-primary" : "text-border-strong"
      }`}
    >
      {starred ? "★" : "☆"}
    </button>
  );
}
