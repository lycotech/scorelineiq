import type { NextConfig } from "next";
import path from "path";
import { RETIRED_LEAGUE_REDIRECTS, RETIRED_MATCH_REDIRECTS } from "./src/lib/retired-urls";

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, "../.."),
  // Duplicate pages from the secondary fixture source. See src/lib/retired-urls.ts.
  async redirects() {
    return [
      ...RETIRED_MATCH_REDIRECTS.map(([from, to]) => ({
        source: `/match/${from}`,
        destination: `/match/${to}`,
        permanent: true,
      })),
      ...RETIRED_LEAGUE_REDIRECTS.map(([from, to]) => ({
        source: `/league/${from}`,
        destination: `/league/${to}`,
        permanent: true,
      })),
    ];
  },
};

export default nextConfig;
