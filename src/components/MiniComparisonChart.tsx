export function MiniComparisonChart({
  thirtyDayValue,
  twelveMonthValue,
}: {
  thirtyDayValue: number;
  twelveMonthValue: number;
}) {
  const max = Math.max(thirtyDayValue, twelveMonthValue);
  const thirtyDayPct = Math.max(4, Math.round((thirtyDayValue / max) * 100));
  const twelveMonthPct = Math.max(4, Math.round((twelveMonthValue / max) * 100));

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="rounded-lg border p-4" style={{ borderColor: "var(--border)" }}>
        <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
          What pub.dev shows you
        </p>
        <p className="mt-1 text-2xl font-semibold" style={{ color: "var(--text-primary)" }}>
          {thirtyDayValue}
        </p>
        <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
          downloads, last 30 days
        </p>
        <div className="mt-3 h-3 rounded-full" style={{ background: "var(--border)" }}>
          <div
            className="h-3 rounded-full"
            style={{ width: `${thirtyDayPct}%`, background: "var(--warning)" }}
          />
        </div>
      </div>

      <div
        className="rounded-lg border p-4"
        style={{ borderColor: "var(--accent)", background: "var(--surface-raised)" }}
      >
        <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
          What PubTrace shows you
        </p>
        <p className="mt-1 text-2xl font-semibold" style={{ color: "var(--accent)" }}>
          {twelveMonthValue}
        </p>
        <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
          downloads, past 12 months
        </p>
        <div className="mt-3 h-3 rounded-full" style={{ background: "var(--border)" }}>
          <div
            className="h-3 rounded-full"
            style={{ width: `${twelveMonthPct}%`, background: "var(--accent)" }}
          />
        </div>
      </div>
    </div>
  );
}
