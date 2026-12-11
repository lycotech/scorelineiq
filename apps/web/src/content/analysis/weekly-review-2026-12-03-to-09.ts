import type { AnalysisPost } from "../../lib/analysis";

// Figures: stored pre-kickoff predictions and results for matches kicking off
// 3–9 December 2026 (UTC); weekend leans are the latest stored predictions,
// results pulled 10 December, weekend leans 11 December 2026.
export const weeklyReview20261203: AnalysisPost = {
  slug: "weekly-review-2026-12-03-to-09",
  title: "Weekly review: 3–9 December 2026",
  description:
    "How ScorelineIQ's model did across 119 matches from 3 to 9 December 2026, compared with simple always-pick rules, the calls that went wrong, and the strongest model leans for the weekend.",
  publishedAt: "2026-12-11",
  body: `**How the model did across 119 matches, the calls that went wrong, and the strongest model leans for this weekend.**

Every week we score each prediction we published before kickoff against the final result. Nothing is removed after the fact. Here is the week from Thursday 3 to Wednesday 9 December.

## The week in numbers

We recorded a pre-kickoff prediction for all 119 matches that finished in this period, across the leagues we track.

| Market | Model's pick was right | Simple rule on the same matches |
|---|---|---|
| Match result (1X2) | 50 of 119 (42%) | Always home win: 51 of 119 (43%) |
| Over/under 2.5 goals | 67 of 119 (56%) | Always over: 69 of 119 (58%) |
| Both teams to score | 69 of 119 (58%) | Always yes: 74 of 119 (62%) |
| Exact score | 9 of 119 (8%) | n/a |

This was not a good week for the model. On all three main markets, simply picking the same answer every time would have done as well or slightly better. Two things drove that:

- **Draws.** 38 of the 119 matches (32%) ended level, well above what the model expected. A draw is rarely any model's single most likely outcome, so a week heavy in draws pulls the match-result figure down.
- **Goals.** Matches averaged 3.09 goals, and both teams scored in 74 of them. When almost everything goes over, "always over" is hard to beat.

One week is a small sample, and results like this can be down to chance. The longer record, with the same comparison over every match we have scored, is on the [accuracy page](/accuracy).

## The most confident calls

Six predictions this week gave one result more than 80%. Four were right:

- Sporting CP 3–2 CS Marítimo (home win, 83%)
- AFC Ajax 4–0 FC Utrecht (home win, 83%)
- AC Milan 1–0 Parma (home win, 83%)
- Bayer Leverkusen 3–1 Borussia Mönchengladbach (home win, 80%)

And two were badly wrong.

## The ones that got away

**FC Bayern München 3–5 SK Slavia Praha (8 December).** The model's strongest call of the week: an 85% chance of a Bayern win, and just 10% for an away win. Slavia scored five in Munich. The model did expect goals (91% for over 2.5), just not at that end.

**CR Flamengo 0–0 Chapecoense (3 December).** Flamengo were given 83%, and the draw only 8%. It finished goalless.

Other results the model rated below 20%:

- SS Lazio 2–2 Atalanta (draw, 11%)
- RC Lens 0–1 Le Havre (away win, 11%)
- Middlesbrough 1–1 Derby County (draw, 12%)
- Manchester United 1–1 RB Leipzig (draw, 12%)

Four of those six were draws, the same pattern as the totals above.

## Exact scores

The model's single most likely scoreline came up 9 times. Six of the nine were 1–1, including Brentford 1–1 Manchester City and Athletic Club 1–1 Real Madrid. The others were SC Heerenveen 2–1 SC Cambuur, FC Schalke 04 0–1 Borussia Dortmund, and CA Paranaense 1–1 São Paulo.

## By league

Among leagues with at least eight matches this week:

- **Campeonato Brasileiro Série A:** the best match-result week, with 7 of 10 right.
- **Primera División:** 6 of 11 on the match result and 8 of 11 on over/under 2.5.
- **Premier League:** only 3 of 11 on the match result, but 9 of 11 on over/under 2.5.
- **Serie A:** 3 of 10 on both the match result and over/under.
- **Championship:** the busiest league with 24 matches, 9 right on the match result and 12 on over/under.

Two matches tested every goals forecast: Atlético de Madrid 5–6 Real Betis, where the model had over 2.5 at exactly 50%, and Frosinone 4–4 Inter.

## Looking ahead: strongest model leans this weekend

There are 66 matches with predictions on Saturday 12 and Sunday 13 December. These are the six where the model favours one result most strongly. A strong lean is a statistical estimate, not a certainty, as Bayern v Slavia showed.

| Kickoff (UTC) | Match | Home / draw / away | Most likely score |
|---|---|---|---|
| Sat 17:30 | Málaga CF v FC Barcelona | 10% / 3% / 87% | 0–6 |
| Sun 20:30 | FC Porto v Estrela da Amadora | 86% / 6% / 8% | 3–0 |
| Sun 11:15 | PSV v Telstar | 85% / 5% / 10% | 4–0 |
| Sun 20:00 | Real Madrid v CA Osasuna | 83% / 8% / 9% | 3–0 |
| Sun 19:00 | AFC Ajax v SC Cambuur | 78% / 9% / 13% | 3–1 |
| Sun 14:00 | Inter v Torino FC | 76% / 11% / 13% | 3–1 |

These figures are as of 11 December. Predictions are refreshed as new results come in, so the numbers on each match page can change before kickoff. Each match page has the full breakdown: both teams' recent form, over/under and both-teams-to-score probabilities, and previous meetings. See all of them on [top predictions](/top-predictions), or browse by [over 2.5 goals](/over-2-5-goals) and [both teams to score](/both-teams-to-score).

---

*ScorelineIQ publishes statistical predictions for analysis and interest. They are not betting advice. If you choose to gamble, you must be 18 or over (or the legal age where you live), and should only stake what you can afford to lose. See our [responsible gambling](/responsible-gambling) page.*
`,
};
