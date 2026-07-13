import type { Metadata } from "next";
import Link from "next/link";
import { getMetrics, getPublisher } from "@/data/pubdev";
import {
  formatThousands,
  parsePackageNames,
  resolveBuilder,
  summarizePortfolio,
  toCumulative,
} from "@/domain/compute";
import type { Builder, PortfolioPackageSummary, PortfolioSeriesInput } from "@/domain/types";
import { StatCard } from "@/components/StatCard";
import { PortfolioChipInput } from "@/components/PortfolioChipInput";
import { PortfolioChart } from "@/components/charts/PortfolioChart";
import { Sparkline } from "@/components/charts/Sparkline";
import { BuilderBadge } from "@/components/BuilderBadge";
import { FadeIn } from "@/components/motion/FadeIn";

export const metadata: Metadata = {
  title: "Portfolio | PubTrace",
  description: "Track download history across multiple pub.dev packages at once, live.",
};

const EXPLAINER =
  "Add any pub.dev packages, yours or anyone's, and PubTrace combines their download history, likes, and points into a single aggregated dashboard.";

interface PortfolioRow {
  name: string;
  ok: boolean;
  errorMessage?: string;
  summary?: PortfolioPackageSummary;
  sparkline: number[];
  seriesInput?: PortfolioSeriesInput;
  builder?: Builder;
}

async function loadRow(name: string): Promise<PortfolioRow> {
  const [result, publisherResult] = await Promise.all([getMetrics(name), getPublisher(name)]);
  if (!result.ok) {
    const message =
      result.error.type === "not-found"
        ? "Not found on pub.dev"
        : "Couldn't load from pub.dev right now";
    return { name, ok: false, errorMessage: message, sparkline: [] };
  }

  const { score, scorecard } = result.data;
  const weekly = scorecard?.weeklyVersionDownloads ?? null;
  const cumulativePoints = weekly ? toCumulative(weekly.totalWeeklyDownloads, weekly.newestDate) : [];
  const twelveMonthTotal = cumulativePoints.at(-1)?.cumulativeDownloads ?? 0;

  const builder = resolveBuilder({
    publisherId: publisherResult.ok ? publisherResult.data.publisherId : null,
    repositoryOwner: scorecard?.repository?.owner ?? null,
  });

  return {
    name,
    ok: true,
    sparkline: cumulativePoints.map((p) => p.cumulativeDownloads),
    summary: {
      name,
      twelveMonthDownloads: twelveMonthTotal,
      thirtyDayDownloads: score.downloadCount30Days,
      likeCount: score.likeCount,
      grantedPoints: score.grantedPoints,
      maxPoints: score.maxPoints,
    },
    seriesInput: weekly ? { name, weeklyNewestFirst: weekly.totalWeeklyDownloads, newestDate: weekly.newestDate } : undefined,
    builder,
  };
}

export default async function PortfolioPage({
  searchParams,
}: {
  searchParams: Promise<{ p?: string }>;
}) {
  const { p } = await searchParams;
  const names = parsePackageNames(p);
  const rows = await Promise.all(names.map(loadRow));

  const summaries = rows.filter((r): r is PortfolioRow & { summary: PortfolioPackageSummary } => !!r.summary);
  const aggregate = summarizePortfolio(summaries.map((r) => r.summary));
  const chartPackages = rows.filter((r): r is PortfolioRow & { seriesInput: PortfolioSeriesInput } => !!r.seriesInput);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1
            className="font-display text-3xl font-semibold tracking-tight"
            style={{ color: "var(--text-primary)" }}
          >
            Portfolio
          </h1>
          <p className="mt-1 max-w-2xl text-sm" style={{ color: "var(--text-secondary)" }}>
            Track multiple packages in one view. {EXPLAINER}
          </p>
          <p className="mt-1 text-xs" style={{ color: "var(--text-secondary)" }}>
            Bookmark this page: your package list lives in the URL, not an account.
          </p>
        </div>
        {names.length > 0 && (
          <Link
            href={`/evidence?p=${encodeURIComponent(names.join(","))}`}
            className="rounded-md border px-3 py-1.5 text-sm"
            style={{ borderColor: "var(--border)", color: "var(--text-primary)" }}
          >
            Export evidence
          </Link>
        )}
      </div>

      <div className="mt-6">
        <PortfolioChipInput names={names} />
      </div>

      {names.length === 0 && (
        <div
          className="mt-10 rounded-xl border p-10 text-center"
          style={{ borderColor: "var(--border)", background: "var(--surface-raised)" }}
        >
          <svg
            width="72"
            height="72"
            viewBox="0 0 72 72"
            fill="none"
            aria-hidden="true"
            className="mx-auto"
          >
            <rect x="8" y="40" width="12" height="24" rx="2" fill="var(--version-1)" opacity="0.5" />
            <rect x="26" y="28" width="12" height="36" rx="2" fill="var(--version-2)" opacity="0.6" />
            <rect x="44" y="16" width="12" height="48" rx="2" fill="var(--version-4)" opacity="0.7" />
            <circle cx="50" cy="12" r="6" fill="var(--accent)" />
          </svg>
          <p className="mt-4 font-medium" style={{ color: "var(--text-primary)" }}>
            Add your first package
          </p>
          <p className="mx-auto mt-1 max-w-sm text-sm" style={{ color: "var(--text-secondary)" }}>
            {EXPLAINER}
          </p>
        </div>
      )}

      {names.length > 0 && (
        <>
          <FadeIn className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total downloads: 12 months"
              value={formatThousands(aggregate.totalTwelveMonthDownloads)}
              numericValue={aggregate.totalTwelveMonthDownloads}
              hint="Sum of each package's past-12-months downloads."
              accent
            />
            <StatCard
              label="Total likes"
              value={formatThousands(aggregate.totalLikes)}
              numericValue={aggregate.totalLikes}
              hint="Sum of pub.dev likes across all packages in this portfolio."
            />
            <StatCard
              label="Packages"
              value={String(aggregate.packageCount)}
              hint="Number of packages successfully loaded into this portfolio."
            />
            <StatCard
              label="Combined pub points"
              value={`${aggregate.totalGrantedPoints}/${aggregate.totalMaxPoints}`}
              hint="Sum of granted and maximum pub points across all packages."
            />
          </FadeIn>

          {chartPackages.length > 0 && (
            <FadeIn
              delay={0.05}
              className="mt-8 rounded-xl border p-4 sm:p-6"
              style={{ borderColor: "var(--border)", background: "var(--surface-raised)" }}
            >
              <h2 className="text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
                Combined cumulative downloads: last 12 months
              </h2>
              <div className="mt-4">
                <PortfolioChart packages={chartPackages.map((r) => r.seriesInput)} />
              </div>
            </FadeIn>
          )}

          <FadeIn delay={0.1} className="mt-8 overflow-x-auto rounded-xl border" style={{ borderColor: "var(--border)" }}>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left" style={{ borderColor: "var(--border)" }}>
                  <th className="p-3 font-medium" style={{ color: "var(--text-secondary)" }}>
                    Package
                  </th>
                  <th className="p-3 font-medium" style={{ color: "var(--text-secondary)" }}>
                    12 months
                  </th>
                  <th className="p-3 font-medium" style={{ color: "var(--text-secondary)" }}>
                    30 days
                  </th>
                  <th className="p-3 font-medium" style={{ color: "var(--text-secondary)" }}>
                    Likes
                  </th>
                  <th className="p-3 font-medium" style={{ color: "var(--text-secondary)" }}>
                    Points
                  </th>
                  <th className="p-3 font-medium" style={{ color: "var(--text-secondary)" }}>
                    Trend
                  </th>
                  <th className="p-3 font-medium" style={{ color: "var(--text-secondary)" }}>
                    Built by
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.name} className="border-b last:border-b-0" style={{ borderColor: "var(--border)" }}>
                    <td className="p-3">
                      <Link
                        href={`/packages/${encodeURIComponent(row.name)}`}
                        className="font-medium underline"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {row.name}
                      </Link>
                    </td>
                    {row.ok && row.summary ? (
                      <>
                        <td className="font-mono p-3" style={{ color: "var(--text-primary)" }}>
                          {formatThousands(row.summary.twelveMonthDownloads)}
                        </td>
                        <td className="font-mono p-3" style={{ color: "var(--text-primary)" }}>
                          {formatThousands(row.summary.thirtyDayDownloads)}
                        </td>
                        <td className="font-mono p-3" style={{ color: "var(--text-primary)" }}>
                          {formatThousands(row.summary.likeCount)}
                        </td>
                        <td className="font-mono p-3" style={{ color: "var(--text-primary)" }}>
                          {row.summary.grantedPoints}/{row.summary.maxPoints}
                        </td>
                        <td className="p-3">
                          {row.sparkline.length > 1 ? (
                            <Sparkline values={row.sparkline} />
                          ) : (
                            <span style={{ color: "var(--text-secondary)" }}>—</span>
                          )}
                        </td>
                        <td className="p-3 text-sm">
                          {row.builder ? <BuilderBadge builder={row.builder} /> : "—"}
                        </td>
                      </>
                    ) : (
                      <td className="p-3" colSpan={6} style={{ color: "var(--warning)" }}>
                        {row.errorMessage}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </FadeIn>
        </>
      )}
    </div>
  );
}
