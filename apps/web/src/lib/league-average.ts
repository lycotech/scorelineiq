// Average goals scored per team per game across a set of teams: the
// baseline the prediction model compares each team's scoring against.
export interface TeamGoalTotals {
  goalsFor: number | null;
  played: number | null;
}

export function averageGoalsPerGame(teams: TeamGoalTotals[]): number | null {
  let goals = 0;
  let played = 0;
  for (const t of teams) {
    if (!t.played || t.played <= 0 || t.goalsFor === null) continue;
    goals += t.goalsFor;
    played += t.played;
  }
  return played > 0 ? goals / played : null;
}
