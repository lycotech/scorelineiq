// Head-to-head summary for a match page, from finished matches we hold.
// Pure so it can be tested without a database. Nothing is invented: with no
// stored meetings the section is simply not shown.

export interface Meeting {
  homeTeamId: string;
  homeScore: number;
  awayScore: number;
}

export interface HeadToHead {
  total: number;
  homeSideWins: number; // wins for the team that is at home in the upcoming match
  awaySideWins: number;
  draws: number;
}

export function summarizeHeadToHead(upcomingHomeTeamId: string, meetings: Meeting[]): HeadToHead {
  const out: HeadToHead = { total: meetings.length, homeSideWins: 0, awaySideWins: 0, draws: 0 };
  for (const m of meetings) {
    if (m.homeScore === m.awayScore) {
      out.draws += 1;
      continue;
    }
    const meetingHomeWon = m.homeScore > m.awayScore;
    const homeSideWon = meetingHomeWon ? m.homeTeamId === upcomingHomeTeamId : m.homeTeamId !== upcomingHomeTeamId;
    if (homeSideWon) out.homeSideWins += 1;
    else out.awaySideWins += 1;
  }
  return out;
}
