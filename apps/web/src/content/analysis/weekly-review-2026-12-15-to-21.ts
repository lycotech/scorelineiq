import type { AnalysisPost } from "../../lib/analysis";

// DRAFT (publishedAt null): hidden until a date is set.
// Figures: the last stored pre-kickoff prediction and the final result for
// every match that kicked off 15–21 December 2026 (UTC), pulled 22 December
// 2026 (67 matches, all graded; the first kicked off on 18 December). The
// holiday leans are the latest stored predictions as of 22 December.
// Re-check them before publishing later.
export const weeklyReview20261215: AnalysisPost = {
  slug: "weekly-review-2026-12-15-to-21",
  title: "Weekly review: 15–21 December 2026",
  description:
    "How ScorelineIQ's model did across 67 matches from 15 to 21 December 2026, compared with simple always-pick rules, the calls that went wrong, how last week's strongest leans turned out, and the strongest model leans for the holiday fixtures.",
  publishedAt: null,
  body: `**How the model did across 67 matches, the calls that went wrong, how last week's strongest leans turned out, and the strongest model leans for the holiday fixtures.**

Every week we score each prediction we published before kickoff against the final result. Nothing is removed after the fact. This review covers Tuesday 15 to Monday 21 December. There were no matches in the leagues we track until Friday 18, so every match here was played between Friday 18 and Monday 21 December. Our [previous review](/analysis/weekly-review-2026-12-08-to-14) ended on the 14th, so no match appears in both.

## The week in numbers

We recorded a pre-kickoff prediction for all 67 matches that finished in this period, across the leagues we track.

| Market | Model's pick was right | Simple rule on the same matches |
|---|---|---|
| Match result (1X2) | 40 of 67 (60%) | Always home win: 29 of 67 (43%) |
| Over/under 2.5 goals | 43 of 67 (64%) | Always over: 40 of 67 (60%) |
| Both teams to score | 40 of 67 (60%) | Always yes: 43 of 67 (64%) |
| Exact score | 8 of 67 (12%) | n/a |

A strong week for the match result, a modest one on goals, and a miss on both teams to score:

- **Match result.** The model beat "always home win" by eleven matches and was well ahead of the 42% and 41% it managed in the previous two reviews. Home teams won 29 matches, 16 ended level and 22 went to the away side. The model's single most likely result was a home win 48 times, an away win 18 times and a draw once.
- **Goals.** Matches averaged 3.22 goals, and 40 of the 67 finished over 2.5. The model's over/under pick was right 43 times, three more than "always over" would have scored.
- **Both teams to score.** Both sides scored in 43 matches. Saying "yes" every time would have beaten the model's 40, so on this market the model did slightly worse than the simplest rule this week.

One week is a small sample, and results like this can be down to chance. The longer record, with the same comparison over every match we have scored, is on the [accuracy page](/accuracy).

## How confident picks fared

Grouping each match by how strongly the model favoured its top pick:

| Model's top pick rated at | Matches | Right |
|---|---|---|
| 70% or more | 6 | 6 |
| 60–69% | 18 | 9 |
| 50–59% | 11 | 8 |
| Under 50% | 32 | 17 |

The strongest calls all came through, but the 60–69% group got only half right, which is lower than those percentages suggest. Groups this small can swing either way, so we watch this over many weeks rather than reading much into one.

## The most confident calls

Three predictions this week gave one result 80% or more, and all three were right:

- FC Barcelona 3–0 Real Sociedad (home win, 89%), the strongest call of the week
- PSV 1–0 PEC Zwolle (home win, 83%)
- Brighton & Hove Albion 4–0 Ipswich Town (home win, 80%)

Three more at 70% or more were also right: Rio Ave 2–5 Benfica (away win, 78%), Arsenal 3–2 Manchester United (home win, 78%) and Bayern München 2–0 Werder Bremen (home win, 70%).

## The ones that got away

Nine results this week had been rated at 20% or less. Six were draws:

- SV Elversberg 1–1 Hamburger SV (16%)
- Go Ahead Eagles 0–0 AFC Ajax (17%)
- AFC Bournemouth 1–1 Coventry City (18%)
- CF Estrela da Amadora 1–1 CS Marítimo (18%)
- Swansea City 1–1 Preston North End (19%)
- FC Utrecht 0–0 SC Heerenveen (19%)

The other three were away wins that the model thought unlikely: **AS Roma 0–3 Juventus (16%)**, **Brentford 1–4 Newcastle United (16%)** and Fortuna Sittard 1–2 Sparta Rotterdam (19%). The model had Roma as the favourite at 64% and Brentford at 62%.

## Exact scores

The model's single most likely scoreline came up eight times. Four were 1–1: Millwall v Charlton Athletic, Derby County v Lincoln City, AC Milan v Como and CD Nacional v Moreirense. Two were 1–0 (Middlesbrough v Portsmouth and Torino v Cagliari) and two were 2–0 (Telstar v Willem II and Bayern München v Werder Bremen).

## Goals

The week's biggest scorelines were Frosinone 2–6 Lazio, Rio Ave 2–5 Benfica and Famalicão 3–4 Porto. The model had over 2.5 at 71% for Frosinone v Lazio and 79% for Rio Ave v Benfica, but only 59% for Famalicão v Porto.

Five matches went over 2.5 although the model had that at 40% or less: Leeds United 3–0 Fulham (29%), Liverpool 2–1 Tottenham Hotspur (27%), Wrexham 2–1 Queens Park Rangers (33%), Nottingham Forest 2–1 Everton (34%) and Schalke 04 2–1 Borussia Mönchengladbach (40%). In the other direction, three matches finished under 2.5 after the model had over at 75% or more: FC Utrecht 0–0 Heerenveen (76%), PSV 1–0 PEC Zwolle (79%) and Chelsea 0–2 Aston Villa (82%).

## By league

Every league with at least seven matches this week:

- **Primera División:** the best week, 8 of 10 right on the match result and 8 of 10 on over/under 2.5.
- **Bundesliga:** 7 of 9 on the match result, but 5 of 9 on over/under.
- **Championship:** the busiest league with 12 matches, 6 right on the match result and 9 on over/under.
- **Serie A:** 6 of 10 on the match result and 7 of 10 on over/under.
- **Premier League:** 6 of 10 on the match result, but only 4 of 10 on over/under 2.5.
- **Eredivisie:** 5 of 9 on the match result and 5 of 9 on over/under.
- **Primeira Liga:** the hardest week for the match result, 2 of 7, though 5 of 7 on over/under.

## How last week's strongest leans turned out

In our previous review we listed the six matches where the model favoured one result most strongly this past weekend. Five went the way of the lean:

| Match | Lean at kickoff | Result |
|---|---|---|
| FC Barcelona v Real Sociedad | Home win, 89% | 3–0, as leaned |
| PSV v PEC Zwolle | Home win, 83% | 1–0, as leaned |
| Brighton & Hove Albion v Ipswich Town | Home win, 80% | 4–0, as leaned |
| Arsenal v Manchester United | Home win, 78% | 3–2, as leaned |
| Bayer Leverkusen v Eintracht Frankfurt | Home win, 69% | 4–1, as leaned |
| SV Elversberg v Hamburger SV | Home win, 68% | 1–1, a draw |

The percentages are the last figures stored before kickoff, and they matched the ones in that review. Five of six is a good result for a small group, and a reminder that a strong lean is an estimate: the sixth was a draw the model gave 16%.

## Looking ahead: strongest model leans for the holiday fixtures

There are 26 matches with predictions so far from Saturday 26 to Monday 28 December, with more to be added. These are the six where the model favours one result most strongly. It is a thinner list than usual: only one lean is above 70%, and a strong lean is a statistical estimate, not a certainty, as Elversberg v Hamburger SV showed.

| Kickoff (UTC) | Match | Home / draw / away | Most likely score |
|---|---|---|---|
| Mon 28 Dec, 20:45 | FC Porto v CD Nacional | 83% / 8% / 9% | 3–0 |
| Sat 26 Dec, 15:00 | Queens Park Rangers v Bristol City | 67% / 20% / 13% | 2–0 |
| Sun 27 Dec, 19:00 | Crystal Palace v Arsenal | 18% / 19% / 63% | 0–2 |
| Sun 27 Dec, 15:30 | CD Santa Clara v CF Estrela da Amadora | 62% / 22% / 16% | 2–0 |
| Sat 26 Dec, 15:00 | Ipswich Town v Brentford | 19% / 20% / 61% | 0–2 |
| Sat 26 Dec, 15:00 | Fulham v Brighton & Hove Albion | 17% / 25% / 58% | 0–1 |

These figures are as of 22 December. Predictions are refreshed as new results come in, so the numbers on each match page can change before kickoff. Each match page has the full breakdown: both teams' recent form, over/under and both-teams-to-score probabilities, and previous meetings. See all of them on [top predictions](/top-predictions), or browse by [over 2.5 goals](/over-2-5-goals) and [both teams to score](/both-teams-to-score).

---

*ScorelineIQ publishes statistical predictions for analysis and interest. They are not betting advice. If you choose to gamble, you must be 18 or over (or the legal age where you live), and should only stake what you can afford to lose. See our [responsible gambling](/responsible-gambling) page.*
`,
};
