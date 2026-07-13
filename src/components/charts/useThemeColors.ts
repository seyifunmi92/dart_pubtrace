"use client";

import { useSyncExternalStore } from "react";

const VAR_NAMES = [
  "--chart-gradient-from",
  "--chart-gradient-to",
  "--text-secondary",
  "--border",
  "--surface-raised",
  "--version-1",
  "--version-2",
  "--version-3",
  "--version-4",
  "--version-5",
] as const;

type ThemeColors = Record<(typeof VAR_NAMES)[number], string>;

const FALLBACK: ThemeColors = {
  "--chart-gradient-from": "#0175c2",
  "--chart-gradient-to": "#14b8a6",
  "--text-secondary": "#475569",
  "--border": "#e2e8f0",
  "--surface-raised": "#ffffff",
  "--version-1": "#0175c2",
  "--version-2": "#14b8a6",
  "--version-3": "#8b5cf6",
  "--version-4": "#f59e0b",
  "--version-5": "#ec4899",
};

let cachedKey = "";
let cachedSnapshot: ThemeColors = FALLBACK;

function getSnapshot(): ThemeColors {
  const styles = getComputedStyle(document.documentElement);
  const values = VAR_NAMES.map((name) => styles.getPropertyValue(name).trim());
  const key = values.join("|");
  if (key !== cachedKey) {
    cachedKey = key;
    cachedSnapshot = Object.fromEntries(VAR_NAMES.map((name, i) => [name, values[i]])) as ThemeColors;
  }
  return cachedSnapshot;
}

function getServerSnapshot(): ThemeColors {
  return FALLBACK;
}

function subscribe(callback: () => void): () => void {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

/** Re-reads chart CSS variables whenever the page's data-theme attribute changes. */
export function useThemeColors(): ThemeColors {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
