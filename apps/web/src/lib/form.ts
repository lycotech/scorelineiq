// Recent form (W/D/L) worked out from finished matches stored in our own
// database. The data provider's free tier never fills Team.form, so this
// is the only source: every letter comes from a stored Result.

export const FORM_LENGTH = 5;

export interface FinishedMatch {
  kickoffAt: Date;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
}

// The team's last `length` results before `before`, as a string ordered
// oldest to newest (e.g. "WDLWW"). Null when no finished match is stored,
// so callers show nothing rather than a placeholder.
export function formBefore(
  matches: FinishedMatch[],
  teamId: string,
  before: Date,
  length = FORM_LENGTH,
): string | null {
  const letters = matches
    .filter((m) => m.kickoffAt < before && (m.homeTeamId === teamId || m.awayTeamId === teamId))
    .sort((a, b) => b.kickoffAt.getTime() - a.kickoffAt.getTime())
    .slice(0, length)
    .map((m) => {
      const scored = m.homeTeamId === teamId ? m.homeScore : m.awayScore;
      const conceded = m.homeTeamId === teamId ? m.awayScore : m.homeScore;
      return scored > conceded ? "W" : scored < conceded ? "L" : "D";
    })
    .reverse();
  return letters.length > 0 ? letters.join("") : null;
}

interface TeamRef {
  id: string;
  form: string | null;
}

interface FixtureWithTeams<T extends TeamRef> {
  kickoffAt: Date;
  homeTeam: T;
  awayTeam: T;
}

// Replaces each team's `form` with the form it had going into that
// fixture, computed from `matches`.
export function applyForm<T extends TeamRef, F extends FixtureWithTeams<T>>(
  fixtures: F[],
  matches: FinishedMatch[],
): F[] {
  return fixtures.map((f) => ({
    ...f,
    homeTeam: { ...f.homeTeam, form: formBefore(matches, f.homeTeam.id, f.kickoffAt) },
    awayTeam: { ...f.awayTeam, form: formBefore(matches, f.awayTeam.id, f.kickoffAt) },
  }));
}
