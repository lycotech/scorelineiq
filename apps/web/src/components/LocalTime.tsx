"use client";

import { useEffect, useState } from "react";
import { formatLocalKickoff } from "../lib/local-time";

// Shows a kick-off time. The server renders `utcText` (e.g. "Fri, 18 Dec,
// 20:00 UTC") and so does the first browser render, which keeps the page HTML
// identical for everyone including search engines and avoids a hydration
// mismatch. Once mounted, a visitor outside UTC sees their own time with the
// UTC time in the tooltip.
export function LocalTime({ iso, utcText }: { iso: string; utcText: string }) {
  const [local, setLocal] = useState<string | null>(null);

  useEffect(() => {
    setLocal(formatLocalKickoff(new Date(iso), Intl.DateTimeFormat().resolvedOptions().timeZone));
  }, [iso]);

  return (
    <time dateTime={iso} title={local ? utcText : undefined}>
      {local ? `${local} (your time)` : utcText}
    </time>
  );
}
