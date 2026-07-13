"use client";

import { useRouter } from "next/navigation";

export function RetryButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => router.refresh()}
      className="rounded-md px-4 py-2 text-sm font-medium"
      style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}
    >
      Retry
    </button>
  );
}
