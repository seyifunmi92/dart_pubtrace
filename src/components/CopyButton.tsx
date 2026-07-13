"use client";

import { useState } from "react";

export function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="shrink-0 rounded-md border px-2.5 py-1 text-xs font-medium"
      style={{ borderColor: "var(--border)", color: "var(--text-secondary)" }}
    >
      {copied ? "Copied!" : "Copy"}
    </button>
  );
}
