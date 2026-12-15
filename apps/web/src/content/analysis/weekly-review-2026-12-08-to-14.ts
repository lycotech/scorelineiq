import type { AnalysisPost } from "../../lib/analysis";

// DRAFT (publishedAt: null): not shown on the site until a date is set.
// Figures: the last stored pre-kickoff prediction and the final result for
// every match that kicked off 8–14 December 2026 (UTC), pulled 15 December
// 2026 (108 matches, all graded). The weekend leans are the latest stored
// predictions on that date. Re-check them before publishing later.
export const weeklyReview20261208: AnalysisPost = {
  slug: "weekly-review-2026-12-08-to-14",
  title: "Weekly review: 8–14 December 2026",
  description:
    "How ScorelineIQ's model did across 108 matches from 8 to 14 December 2026, compared with simple always-pick rules, the calls that went wrong, how last week's strongest leans turned out, and the strongest model leans for the weekend.",
  publishedAt: null,
  body: `**How the model did across 108 matches, the calls that went wrong, how last week's strongest leans turned out, and the strongest model leans for this weekend.**

Every week we score each prediction we published before kickoff against the final result. Nothing is removed after the fact. This review covers Tuesday 8 to Monday 14 December. Our [previous review](/analysis/weekly-review-2026-12-03-to-09) ended on the 9th, so matches played on the 8th and 9th appear in both.

## The week in numbers

We recorded a pre-kickoff prediction for all 108 matches that finished in this period, across the leagues we track.

| Market | Model's pick was right | Simple rule on the same matches |
|---|---|---|
| Match result (1X2) | 44 of 108 (41%) | Always home win: 44 of 108 (41%) |
| Over/under 2.5 goals | 72 of 108 (67%) | Always over: 62 of 108 (57%) |
| Both teams to score | 64 of 108 (59%) | Always yes: 62 of 108 (57%) |
| Exact score | 11 of 108 (10%) | n/a |

A better week than the last one on the goals markets, and a level one on the match result:

- **Goals.** The model's over/under pick beat "always over" by ten matches. Matches averaged 3.12 goals, and 62 of the 108 finished over 2.5, while the model got 72 of the 108 over/under calls right.
- **Match result.** Picking the home team every time would have scored exactly the same 44. Home teams won 44 matches, 32 ended level and 32 went to the away side. Draws were 30% of results again, and a draw is rarely any model's single most likely outcome.

One week is a small sample, and results like this can be down to chance. The longer record, with the same comparison over every match we have scored, is on the [accuracy page](/accuracy).

## The most confident calls

Five predictions this week gave one result 80% or more. Four were right:

- Málaga CF 0–6 FC Barcelona (away win, 87%), the strongest call of the week
- PSV 4–1 Telstar (home win, 84%)
- FC Porto 3–2 Estrela da Amadora (home win, 84%)
- Real Madrid 5–0 CA Osasuna (home win, 80%)

And one was badly wrong.

## The ones that got away

**FC Bayern München 3–5 SK Slavia Praha (8 December).** An 85% chance of a Bayern win and 10% for Slavia, who scored five in Munich. The model did expect goals (91% for over 2.5), just not at that end. It also features in our previous review. Five days later Bayern lost again, 3–1 at TSG Hoffenheim, a result the model had rated at 18%.

Twenty-four results this week had been rated at 20% or less. Fourteen of them were draws:

- Manchester United 1–1 RB Leipzig (12%)
- FC Internazionale 3–3 Torino (12%)
- Aston Villa 1–1 Paris Saint-Germain (15%)
- Southampton 1–1 Burnley (15%)
- Manchester City 3–3 Chelsea (18%)

The other ten were wins for a side the model thought unlikely to win, such as Stade Brestois 0–1 ES Troyes (12%), GD Estoril Praia 2–0 CD Santa Clara (14%) and Juventus 1–2 AC Monza (16%).

## Exact scores

The model's single most likely scoreline came up 11 times. Five were 1–1: AJ Auxerre v Toulouse, Académico de Viseu v Arouca, Charlton Athletic v Swansea City, Deportivo La Coruña v Athletic Club and SSC Napoli v AC Milan. Two were goalless (Cagliari v Venezia and Liverpool v Leeds United), three were 2–0 (West Ham United v Bristol City, Villarreal v Rayo Vallecano and Real Sociedad v Getafe), and one was Crystal Palace 2–1 Manchester United.

## Goals

The week's biggest scorelines were FC Groningen 6–5 Feyenoord, Málaga 0–6 Barcelona and Coventry City 0–6 Aston Villa. The model had over 2.5 at 83% for Groningen v Feyenoord and 94% for Málaga v Barcelona, but only 65% for Coventry v Aston Villa. Arsenal 2–4 Real Madrid went over 2.5 even though the model had given that only 37%.

## By league

Among leagues with at least eight matches this week:

- **Premier League:** the best match-result week, 8 of 10 right, and 7 of 10 on over/under 2.5.
- **Championship:** the busiest league with 24 matches, 9 right on the match result and 15 on over/under.
- **UEFA Champions League:** 18 matches, 7 on the match result and 11 on over/under.
- **Primera División:** 5 of 11 on the match result and 7 of 11 on over/under.
- **Serie A:** 4 of 10 on the match result and 8 of 10 on over/under.
- **Bundesliga:** 3 of 9 on the match result, but 8 of 9 on over/under.
- **Primeira Liga:** 3 of 9 on the match result and 7 of 9 on over/under.
- **Ligue 1:** the hardest week, 2 of 9 on the match result and 5 of 9 on over/under.
- **Eredivisie:** 3 of 8 on the match result and 4 of 8 on over/under.

## How last week's strongest leans turned out

In our previous review we listed the six matches where the model favoured one result most strongly this past weekend. Five went the way of the lean:

| Match | Lean at kickoff | Result |
|---|---|---|
| Málaga CF v FC Barcelona | Away win, 87% | 0–6, as leaned |
| FC Porto v Estrela da Amadora | Home win, 84% | 3–2, as leaned |
| PSV v Telstar | Home win, 84% | 4–1, as leaned |
| Real Madrid v CA Osasuna | Home win, 80% | 5–0, as leaned |
| AFC Ajax v SC Cambuur | Home win, 77% | 2–1, as leaned |
| Inter v Torino FC | Home win, 75% | 3–3, a draw |

The percentages are the last figures stored before kickoff, which moved a little from the ones in that review as predictions refreshed. Five of six is a good result for a small group, and a reminder that a strong lean is an estimate: the sixth was a draw the model gave 12%.

## Looking ahead: strongest model leans this weekend

There are 58 matches with predictions so far on Saturday 19 and Sunday 20 December, with more to be added. These are the six where the model favours one result most strongly. A strong lean is a statistical estimate, not a certainty, as Bayern v Slavia showed.

| Kickoff (UTC) | Match | Home / draw / away | Most likely score |
|---|---|---|---|
| Sat 20:00 | FC Barcelona v Real Sociedad | 89% / 3% / 8% | 6–0 |
| Sun 19:00 | PSV v PEC Zwolle | 83% / 7% / 10% | 3–0 |
| Sun 14:00 | Brighton & Hove Albion v Ipswich Town | 80% / 10% / 10% | 3–0 |
| Sun 16:30 | Arsenal v Manchester United | 78% / 12% / 10% | 2–0 |
| Sat 14:30 | Bayer Leverkusen v Eintracht Frankfurt | 69% / 15% / 16% | 3–1 |
| Sat 14:30 | SV Elversberg v Hamburger SV | 68% / 16% / 16% | 2–1 |

These figures are as of 15 December. Predictions are refreshed as new results come in, so the numbers on each match page can change before kickoff. Each match page has the full breakdown: both teams' recent form, over/under and both-teams-to-score probabilities, and previous meetings. See all of them on [top predictions](/top-predictions), or browse by [over 2.5 goals](/over-2-5-goals) and [both teams to score](/both-teams-to-score).

---

*ScorelineIQ publishes statistical predictions for analysis and interest. They are not betting advice. If you choose to gamble, you must be 18 or over (or the legal age where you live), and should only stake what you can afford to lose. See our [responsible gambling](/responsible-gambling) page.*
`,
};
