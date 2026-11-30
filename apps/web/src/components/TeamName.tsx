import Link from "next/link";
import { isTeamPageEligible } from "../lib/team-pages";

// A team name that links to its page only when that page exists, so a
// match page never links to a 404.
export function TeamName({
  team,
  leagueName,
}: {
  team: { name: string; slug: string; played: number | null };
  leagueName: string;
}) {
  if (!isTeamPageEligible({ played: team.played, leagueName })) return <>{team.name}</>;
  return (
    <Link href={`/team/${team.slug}`} className="hover:underline">
      {team.name}
    </Link>
  );
}
