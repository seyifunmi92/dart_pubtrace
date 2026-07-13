"use client";

import { useEffect, useState } from "react";

/** Fetches pub.dev's package name list once (via our cached proxy route) for autocomplete. */
export function usePackageNameCompletion(): string[] {
  const [names, setNames] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/pubdev/package-name-completion-data")
      .then((res) => (res.ok ? res.json() : { packages: [] }))
      .then((data: { packages?: string[] }) => {
        if (!cancelled) setNames(data.packages ?? []);
      })
      .catch(() => {
        if (!cancelled) setNames([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return names;
}
