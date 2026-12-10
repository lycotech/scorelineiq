import Link from "next/link";

// In-content links to the site's hub pages, so every match, team, league
// and date page links onward to them (the footer alone is a weak signal).
const HUBS = [
  { href: "/top-predictions", label: "Top predictions" },
  { href: "/over-2-5-goals", label: "Over 2.5 goals" },
  { href: "/both-teams-to-score", label: "Both teams to score" },
  { href: "/accuracy", label: "Accuracy record" },
  { href: "/history", label: "Prediction history" },
] as const;

export function ExploreLinks() {
  return (
    <nav aria-label="Explore predictions" className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-xs font-semibold uppercase tracking-wide text-tertiary">Explore</span>
      {HUBS.map((hub) => (
        <Link
          key={hub.href}
          href={hub.href}
          className="rounded-md border border-border px-3 py-1 text-tertiary hover:border-primary hover:text-primary"
        >
          {hub.label}
        </Link>
      ))}
    </nav>
  );
}
