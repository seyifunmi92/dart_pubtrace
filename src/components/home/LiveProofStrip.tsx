import type { CumulativePoint } from "@/domain/types";
import { formatCompact } from "@/domain/compute";
import { CumulativeChart } from "@/components/charts/CumulativeChart";
import { CountUp } from "@/components/motion/CountUp";
import { FadeIn } from "@/components/motion/FadeIn";

export function LiveProofStrip({
  cumulativePoints,
  thirtyDayDownloads,
}: {
  cumulativePoints: CumulativePoint[];
  thirtyDayDownloads: number | null;
}) {
  if (cumulativePoints.length === 0 || thirtyDayDownloads === null) return null;

  return (
    <section className="mx-auto max-w-4xl px-4 pb-16 sm:px-6">
      <FadeIn
        className="rounded-2xl border p-6 backdrop-blur-md sm:p-8"
        style={{
          borderColor: "color-mix(in srgb, var(--border) 70%, transparent)",
          background: "color-mix(in srgb, var(--surface-raised) 70%, transparent)",
        }}
      >
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          Traced live, right now
        </p>
        <p className="font-display mt-1 text-3xl font-semibold sm:text-4xl" style={{ color: "var(--accent)" }}>
          <CountUp value={thirtyDayDownloads} /> downloads last month
        </p>
        <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
          dio&apos;s real cumulative growth over the past 12 months, fetched from pub.dev as you loaded
          this page. That curve is {formatCompact(cumulativePoints.at(-1)?.cumulativeDownloads ?? 0)}{" "}
          downloads and counting.
        </p>
        <div className="relative mt-6">
          <div
            className="absolute inset-x-8 bottom-4 h-16 rounded-full opacity-30 blur-2xl"
            style={{ background: "var(--chart-gradient-from)" }}
            aria-hidden="true"
          />
          <div className="relative">
            <CumulativeChart points={cumulativePoints} />
          </div>
        </div>
      </FadeIn>
    </section>
  );
}
