"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import {
  CHANGE_EVENT,
  STORAGE_KEY,
  isStarred,
  parseStarred,
  tidyStarred,
  toggleStarred,
  type StarredMatch,
} from "../lib/favourites";

function readRaw(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return ""; // storage blocked (private mode, settings): stars just don't persist
  }
}

function subscribe(onChange: () => void) {
  // "storage" fires for other tabs; CHANGE_EVENT for this one.
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

// The server and the first client render see no stars, so the HTML
// matches; stars appear right after hydration.
export function useStarredMatches() {
  const raw = useSyncExternalStore(subscribe, readRaw, () => "");
  const list = useMemo(() => tidyStarred(parseStarred(raw || null), new Date()), [raw]);

  const toggle = useCallback(
    (match: StarredMatch) => {
      const next = toggleStarred(list, match, new Date());
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        return;
      }
      window.dispatchEvent(new Event(CHANGE_EVENT));
    },
    [list],
  );

  return { list, toggle, isStarred: (slug: string) => isStarred(list, slug) };
}
