import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMetrics, getPackageInfo, getPublisher, type PubDevError } from "@/data/pubdev";
import { detectTruncatedHistory, formatThousands, resolveBuilder, toCumulative } from "@/domain/compute";
import { StatCard } from "@/components/StatCard";
import { CumulativeChart } from "@/components/charts/CumulativeChart";
import { VersionShareChart } from "@/components/charts/VersionShareChart";
import { VerifyPanel } from "@/components/VerifyPanel";
import { RetryButton } from "@/components/RetryButton";
import { BuilderBadge } from "@/components/BuilderBadge";
import { FadeIn } from "@/components/motion/FadeIn";

type PackagePageParams = { name: string };

const PLATFORM_LABELS: Record<string, string> = {
  android: "Android",
  ios: "iOS",
  web: "Web",
  windows: "Windows",
  macos: "macOS",
  linux: "Linux",
};

async function loadPackageData(name: string) {
  const [metricsResult, infoResult, publisherResult] = await Promise.all([
    getMetrics(name),
    getPackageInfo(name),
    getPublisher(name),
  ]);
  return { metricsResult, infoResult, publisherResult };
}

function describeError(error: PubDevError): string {
  switch (error.type) {
    case "server-error":
      return `pub.dev returned an error (status ${error.status}). Please try again in a moment.`;
    case "network-error":
      return "Couldn't reach pub.dev. Check your connection and try again.";
    case "malformed":
      return "pub.dev returned an unexpected response. Please try again in a moment.";
    case "not-found":
      return "This package couldn't be found on pub.dev.";
  }
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
      <h1 className="text-2xl font-semibold" style={{ color: "var(--text-primary)" }}>
        Couldn&apos;t load this package
      </h1>
      <p className="mt-3" style={{ color: "var(--text-secondary)" }}>
        {message}
      </p>
      <div className="mt-6">
        <RetryButton />
      </div>
    </div>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p
      className="mt-4 rounded-md border px-3 py-2 text-sm"
      style={{ borderColor: "var(--warning)", color: "var(--text-secondary)" }}
    >
      {children}
    </p>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<PackagePageParams>;
}): Promise<Metadata> {
  const { name } = await params;
  const { metricsResult } = await loadPackageData(name);

  const weekly = metricsResult.ok ? metricsResult.data.scorecard?.weeklyVersionDownloads : null;
  if (!weekly) {
    return { title: `${name} | PubTrace` };
  }

  const total = toCumulative(weekly.totalWeeklyDownloads, weekly.newestDate).at(-1)?.cumulativeDownloads ?? 0;
  const totalLabel = formatThousands(total);

  return {
    title: `${name}: ${totalLabel} downloads past 12 months | PubTrace`,
    description: `pub.dev shows 30 days. PubTrace shows ${name}'s whole year: ${totalLabel} downloads over the past 12 months, computed live from the public pub.dev API.`,
    openGraph: {
      title: `${name}: ${totalLabel} downloads past 12 months`,
      description:
        "pub.dev's UI hides this. PubTrace sums the last 52 weekly download counts, live from the public pub.dev API.",
    },
  };
}

export default async function PackagePage({ params }: { params: Promise<PackagePageParams> }) {
  const { name } = await params;
  const { metricsResult, infoResult, publisherResult } = await loadPackageData(name);

  if (!metricsResult.ok && metricsResult.error.type === "not-found") {
    notFound();
  }
  if (!infoResult.ok && infoResult.error.type === "not-found") {
    notFound();
  }
  if (!metricsResult.ok) {
    return <ErrorState message={describeError(metricsResult.error)} />;
  }

  const { score, scorecard } = metricsResult.data;
  const weekly = scorecard?.weeklyVersionDownloads ?? null;
  const packageInfo = infoResult.ok ? infoResult.data : null;

  const cumulativePoints = weekly ? toCumulative(weekly.totalWeeklyDownloads, weekly.newestDate) : [];
  const twelveMonthTotal = cumulativePoints.at(-1)?.cumulativeDownloads ?? null;

  const truncation =
    weekly && packageInfo
      ? detectTruncatedHistory({
          firstPublishedDate: packageInfo.firstPublished,
          newestDate: weekly.newestDate,
        })
      : null;

  const platforms = score.tags
    .filter((tag) => tag.startsWith("platform:"))
    .map((tag) => tag.replace("platform:", ""))
    .map((platform) => PLATFORM_LABELS[platform] ?? platform);

  const heroLabel =
    truncation && !truncation.truncated ? "Downloads: lifetime" : "Downloads: past 12 months";

  const builder = resolveBuilder({
    publisherId: publisherResult.ok ? publisherResult.data.publisherId : null,
    repositoryOwner: scorecard?.repository?.owner ?? null,
  });

  const versionRanges = weekly
    ? weekly.minorRangeWeeklyDownloads.length > 0
      ? weekly.minorRangeWeeklyDownloads
      : weekly.patchRangeWeeklyDownloads.length > 0
        ? weekly.patchRangeWeeklyDownloads
        : weekly.majorRangeWeeklyDownloads
    : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1
            className="font-display text-3xl font-semibold tracking-tight"
            style={{ color: "var(--text-primary)" }}
          >
            {scorecard?.packageName ?? name}
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
            {scorecard?.packageVersion && <>v{scorecard.packageVersion}</>}
            {packageInfo && (
              <>
                {" "}
                · first published{" "}
                {new Date(packageInfo.firstPublished).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </>
            )}
            {builder.kind !== "unknown" && (
              <>
                {" "}
                · built by <BuilderBadge builder={builder} />
              </>
            )}
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Link
            href={`/evidence?p=${encodeURIComponent(name)}`}
            className="rounded-md border px-3 py-1.5 text-sm"
            style={{ borderColor: "var(--border)", color: "var(--text-primary)" }}
          >
            Export evidence
          </Link>
          <a
            href={`https://pub.dev/packages/${encodeURIComponent(name)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm underline"
            style={{ color: "var(--accent)" }}
          >
            View on pub.dev ↗
          </a>
        </div>
      </div>

      {!infoResult.ok && (
        <Notice>
          Couldn&apos;t load publish-date info from pub.dev right now, so first-published date and
          history-truncation checks are unavailable.
        </Notice>
      )}

      {!weekly && (
        <Notice>
          pub.dev didn&apos;t return weekly download history for this package, so we&apos;re showing
          score data only.
        </Notice>
      )}

      {truncation?.truncated && (
        <Notice>
          This package is older than 12 months. pub.dev&apos;s public API only provides the trailing 52
          weeks; earlier downloads are not retrievable.
        </Notice>
      )}

      <FadeIn className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label={heroLabel}
          value={twelveMonthTotal !== null ? formatThousands(twelveMonthTotal) : "—"}
          numericValue={twelveMonthTotal ?? undefined}
          hint="Sum of the last 52 weekly download counts reported by pub.dev."
          accent
        />
        <StatCard
          label="Downloads: last 30 days"
          value={formatThousands(score.downloadCount30Days)}
          numericValue={score.downloadCount30Days}
          hint="What pub.dev's own package page shows you."
        />
        <StatCard
          label="Likes"
          value={formatThousands(score.likeCount)}
          numericValue={score.likeCount}
          hint="Pub.dev likes from signed-in developers."
        />
        <StatCard
          label="Pub points"
          value={`${score.grantedPoints}/${score.maxPoints}`}
          hint="Points granted by pub.dev's static analysis and quality checks."
        />
        <StatCard
          label="Platforms"
          value={platforms.length > 0 ? platforms.join(", ") : "—"}
          hint="Platforms this package declares support for."
        />
      </FadeIn>

      {weekly && cumulativePoints.length > 0 && (
        <FadeIn
          delay={0.05}
          className="mt-8 rounded-xl border p-4 sm:p-6"
          style={{ borderColor: "var(--border)", background: "var(--surface-raised)" }}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
              Cumulative downloads: last 12 months
            </h2>
            <Link href="/about" className="text-xs underline" style={{ color: "var(--accent)" }}>
              How is this calculated?
            </Link>
          </div>
          <div className="relative mt-4">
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
      )}

      {weekly && versionRanges.length > 0 && (
        <FadeIn
          delay={0.1}
          className="mt-8 rounded-xl border p-4 sm:p-6"
          style={{ borderColor: "var(--border)", background: "var(--surface-raised)" }}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
              Top version ranges
            </h2>
            <Link href="/about" className="text-xs underline" style={{ color: "var(--accent)" }}>
              How is this calculated?
            </Link>
          </div>
          <div className="mt-4">
            <VersionShareChart
              ranges={versionRanges}
              totalWeeklyDownloads={weekly.totalWeeklyDownloads}
              newestDate={weekly.newestDate}
            />
          </div>
        </FadeIn>
      )}

      {weekly && twelveMonthTotal !== null && (
        <FadeIn delay={0.15}>
          <VerifyPanel
            packageName={scorecard?.packageName ?? name}
            weeklyDownloadsNewestFirst={weekly.totalWeeklyDownloads}
            newestDate={weekly.newestDate}
            total={twelveMonthTotal}
            fetchedAt={new Date().toISOString()}
          />
        </FadeIn>
      )}
    </div>
  );
}
