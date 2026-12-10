"use client";

import Link from "next/link";
import { formatKickoff } from "../lib/format";
import { useStarredMatches } from "./useStarredMatches";

// Home-page panel listing the visitor's starred matches. Renders nothing
// until something is starred, and nothing on the server.
export function StarredMatches() {
  const { list, toggle } = useStarredMatches();
  if (list.length === 0) return null;

  return (
    <section>
      <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-tertiary">Your starred matches</h2>
      <p className="mb-3 text-xs text-tertiary">Saved in this browser only. Open a match for its prediction.</p>
      <ul className="divide-y divide-border rounded-lg border border-border bg-surface">
        {list.map((m) => (
          <li key={m.slug} className="flex items-center gap-3 px-4 py-2 text-sm">
            <Link href={`/match/${m.slug}`} className="flex-1 hover:underline">
              <span className="font-medium text-neutral">
                {m.home} vs {m.away}
              </span>
              <span className="ml-2 text-xs text-tertiary">{formatKickoff(new Date(m.kickoffAt))}</span>
            </Link>
            <button
              type="button"
              onClick={() => toggle(m)}
              aria-label={`Unstar ${m.home} vs ${m.away}`}
              className="rounded-md px-2 py-0.5 text-xs text-tertiary hover:bg-border hover:text-neutral"
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
