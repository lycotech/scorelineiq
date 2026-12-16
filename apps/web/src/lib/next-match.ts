// Text for the "Next match" block on /team/<slug> pages. Pure functions so they
// can be tested without a database.
//
// Every sentence comes from stored data and is only emitted when the data it
// needs exists (AGENTS.md rules 1 and 3): a fixture with no stored prediction
// says "prediction pending", never a placeholder number. Wording is
// statistical, never advice (rule 2).
import { formatDateHeading } from "./format";
import { splitPercents } from "./prediction-display";

export interface NextMatchPrediction {
  // Probabilities exactly as stored, from the fixture's home/away point of view.
  homeWinProbability: number;
  drawProbability: number;
  awayWinProbability: number;
  predictedScoreHome: number;
  predictedScoreAway: number;
  expectedGoals: number | null;
  over25Probability: number;
  bttsProbability: number;
}

export interface NextMatchInput {
  teamName: string;
  teamElo: number | null;
  teamForm: string | null;
  opponentName: string;
  opponentElo: number | null;
  opponentForm: string | null;
  // True when the team is the fixture's home side.
  isHome: boolean;
  leagueName: string;
  // Elo ratings only mean something against each other inside one league.
  sameLeague: boolean;
  kickoffAt: Date;
  prediction: NextMatchPrediction | null;
}

// A form string shorter than this says too little to quote.
export const MIN_FORM_LETTERS = 2;

const STARTING_ELO = 1500;

const pad = (n: number) => String(n).padStart(2, "0");

function kickoffText(d: Date): string {
  return `${formatDateHeading(d)} (${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC)`;
}

export function buildNextMatch(m: NextMatchInput): string[] {
  const out: string[] = [];

  // 1. The fixture itself.
  out.push(
    m.isHome
      ? `${m.teamName} host ${m.opponentName} in a ${m.leagueName} fixture on ${kickoffText(m.kickoffAt)}.`
      : `${m.teamName} travel to ${m.opponentName} in a ${m.leagueName} fixture on ${kickoffText(m.kickoffAt)}.`,
  );

  // 2. The model's numbers, or an honest "pending".
  const p = m.prediction;
  if (!p) {
    out.push("The prediction for this fixture is pending: the model has not produced numbers for it yet.");
  } else {
    const [h, d, a] = splitPercents(p.homeWinProbability, p.drawProbability, p.awayWinProbability);
    const [win, lose] = m.isHome ? [h, a] : [a, h];
    out.push(
      `Our model puts ${m.teamName} at ${win}% to win, ${d}% for a draw and ${lose}% for ${m.opponentName}.`,
    );
    const home = m.isHome ? m.teamName : m.opponentName;
    const away = m.isHome ? m.opponentName : m.teamName;
    let line = `The single most likely scoreline is ${home} ${p.predictedScoreHome}–${p.predictedScoreAway} ${away}`;
    if (p.expectedGoals !== null) line += ` from ${p.expectedGoals.toFixed(1)} expected goals in total`;
    out.push(`${line}.`);
    out.push(
      `It rates the chance of over 2.5 goals at ${Math.round(p.over25Probability * 100)}% and of both teams scoring at ${Math.round(p.bttsProbability * 100)}%.`,
    );
  }

  // 3. Strength ratings, only inside one league and only once both have moved
  // off the 1500 starting value (otherwise the gap says nothing).
  if (
    m.sameLeague &&
    m.teamElo !== null &&
    m.opponentElo !== null &&
    Math.round(m.teamElo) !== STARTING_ELO &&
    Math.round(m.opponentElo) !== STARTING_ELO
  ) {
    const a = Math.round(m.teamElo);
    const b = Math.round(m.opponentElo);
    const gap = Math.abs(a - b);
    const tail =
      gap === 0
        ? "the two sides are level on that scale"
        : `a gap of ${gap} point${gap === 1 ? "" : "s"} in favour of ${a > b ? m.teamName : m.opponentName}`;
    out.push(`On our Elo-style strength scale ${m.teamName} are rated ${a} and ${m.opponentName} ${b}: ${tail}.`);
  }

  // 4. Form going into the match, from stored results (oldest to newest).
  const own = m.teamForm && m.teamForm.length >= MIN_FORM_LETTERS ? m.teamForm : null;
  const opp = m.opponentForm && m.opponentForm.length >= MIN_FORM_LETTERS ? m.opponentForm : null;
  if (own && opp) {
    out.push(
      `Going in, the stored form reads ${own} for ${m.teamName} and ${opp} for ${m.opponentName} (oldest to newest).`,
    );
  } else if (own) {
    out.push(`Going in, ${m.teamName}'s last ${own.length} stored results read ${own} (oldest to newest).`);
  }

  return out;
}
