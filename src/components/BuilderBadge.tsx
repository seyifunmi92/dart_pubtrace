import type { Builder } from "@/domain/types";

export function BuilderBadge({ builder }: { builder: Builder }) {
  if (builder.kind === "unknown") {
    return <span style={{ color: "var(--text-secondary)" }}>—</span>;
  }

  return (
    <a
      href={builder.url ?? undefined}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 underline"
      style={{ color: "var(--text-primary)" }}
    >
      {builder.kind === "verified-publisher" && (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 2l2.4 2.2 3.2-.6.6 3.2L20.4 9l-1.6 2.8L20.4 15l-2.2 2.2-.6 3.2-3.2-.6L12 22l-2.4-2.2-3.2.6-.6-3.2L3.6 15l1.6-2.8L3.6 9l2.2-2.2.6-3.2 3.2.6L12 2z"
            fill="var(--accent)"
          />
          <path
            d="M8.5 12.5l2.2 2.2 4.8-4.8"
            stroke="white"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
      {builder.label}
    </a>
  );
}
