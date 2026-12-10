import type { Metadata } from "next";
import { GOAL_MARKET_COPY, GoalMarketPage } from "../../components/GoalMarketPage";

// See src/app/page.tsx for why this is dynamic rather than static+ISR
// (the Docker build has no database to prerender against).
export const dynamic = "force-dynamic";

const { title, description } = GOAL_MARKET_COPY.btts;

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/both-teams-to-score" },
  openGraph: { title, description },
  twitter: { card: "summary_large_image", title, description },
};

export default function BothTeamsToScorePage() {
  return <GoalMarketPage market="btts" />;
}
