"use client";

import { useSyncExternalStore } from "react";

function subscribe(query: string, onChange: () => void) {
  const mql = window.matchMedia(query);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

/**
 * Tracks whether a media query currently matches. SSR-safe: returns `false`
 * on the server/first paint, then syncs to the real value and stays in sync on resize.
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => subscribe(query, onChange),
    () => window.matchMedia(query).matches,
    () => false
  );
}

/**
 * Below the editor's `tb` breakpoint (1280px, see globals.css) — the width under which
 * the carousel/post editor switches to its compact layout: side panels become overlay
 * drawers and the toolbar collapses secondary actions into a dropdown. Matches `--breakpoint-tb`.
 */
export function useIsCompactEditor(): boolean {
  return useMediaQuery("(max-width: 1279px)");
}
