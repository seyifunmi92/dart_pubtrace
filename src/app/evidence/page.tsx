import type { Metadata } from "next";
import Link from "next/link";
import { getPackageInfo, getRawMetrics, getRawPackageInfo, getMetrics } from "@/data/pubdev";
import { detectTruncatedHistory, formatThousands, parsePackageNames, toCumulative } from "@/domain/compute";
import { DownloadJsonButton } from "@/components/DownloadJsonButton";

export const metadata: Metadata = {
  title: "Evidence export | PubTrace",
  description: "A print-ready, source-linked record of pub.dev download data for one or more packages.",
};

interface EvidenceEntry {
  name: string;
  ok: boolean;
  errorMessage?: string;
  twelveMonthTotal?: number;
  thirtyDayDownloads?: number;
  likeCount?: number;
  points?: string;
  firstPublished?: string;
  truncated?: boolean;
  arithmetic?: string;
  newestDate?: string;
  rawMetrics?: unknown;
  rawPackageInfo?: unknown;
}

async function loadEntry(name: string): Promise<EvidenceEntry> {
  const [metricsResult, infoResult, rawMetricsResult, rawInfoResult] = await Promise.all([
    getMetrics(name),
    getPackageInfo(name),
    getRawMetrics(name),
    getRawPackageInfo(name),
  ]);

  if (!metricsResult.ok) {
    return {
      name,
      ok: false,
      errorMessage:
        metricsResult.error.type === "not-found" ? "Not found on pub.dev" : "Couldn't load from pub.dev",
    };
  }

  const { score, scorecard } = metricsResult.data;
  const weekly = scorecard?.weeklyVersionDownloads ?? null;
  const cumulativePoints = weekly ? toCumulative(weekly.totalWeeklyDownloads, weekly.newestDate) : [];
  const twelveMonthTotal = cumulativePoints.at(-1)?.cumulativeDownloads;
  const packageInfo = infoResult.ok ? infoResult.data : null;

  const truncation =
    weekly && packageInfo
      ? detectTruncatedHistory({ firstPublishedDate: packageInfo.firstPublished, newestDate: weekly.newestDate })
      : null;

  return {
    name,
    ok: true,
    twelveMonthTotal,
    thirtyDayDownloads: score.downloadCount30Days,
    likeCount: score.likeCount,
    points: `${score.grantedPoints}/${score.maxPoints}`,
    firstPublished: packageInfo?.firstPublished,
    truncated: truncation?.truncated,
    arithmetic: weekly ? weekly.totalWeeklyDownloads.slice().reverse().join(" + ") : undefined,
    newestDate: weekly?.newestDate,
    rawMetrics: rawMetricsResult.ok ? rawMetricsResult.data : { error: "unavailable" },
    rawPackageInfo: rawInfoResult.ok ? rawInfoResult.data : { error: "unavailable" },
  };
}

export default async function EvidencePage({
  searchParams,
}: {
  searchParams: Promise<{ p?: string }>;
}) {
  const { p } = await searchParams;
  const names = parsePackageNames(p);
  const generatedAt = new Date().toISOString();
  const entries = await Promise.all(names.map(loadEntry));

  const bundle = {
    generatedAt,
    source: "https://pub.dev/api",
    packages: entries.map((e) => ({
      name: e.name,
      metrics: e.rawMetrics,
      packageInfo: e.rawPackageInfo,
    })),
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 print:max-w-full print:px-0">
      <div className="flex flex-wrap items-start justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-semibold" style={{ color: "var(--text-primary)" }}>
            Evidence export
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
            Print this page (browser Save as PDF) or download the raw JSON payloads below.
          </p>
        </div>
        {entries.length > 0 && (
          <DownloadJsonButton data={bundle} filename={`pubtrace-evidence-${generatedAt.replace(/[:.]/g, "-")}.json`} />
        )}
      </div>

      <p className="mt-4 text-xs" style={{ color: "var(--text-secondary)" }}>
        Generated {generatedAt} (UTC)
      </p>

      {entries.length === 0 && (
        <p className="mt-8" style={{ color: "var(--text-secondary)" }}>
          No packages specified. Add <code>?p=package_name</code> to the URL, or export evidence from a
          package or portfolio page.
        </p>
      )}

      <div
        className="mt-6 rounded-md border p-4 text-sm"
        style={{ borderColor: "var(--border)", color: "var(--text-secondary)" }}
      >
        Every number below is reproducible by anyone from pub.dev&apos;s public API, live. PubTrace stores
        no database of record; this report is computed at the moment you generated it.
      </div>

      {entries.map((entry) => (
        <section key={entry.name} className="mt-8 break-inside-avoid rounded-xl border p-5" style={{ borderColor: "var(--border)" }}>
          <h2 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
            {entry.name}
          </h2>

          {!entry.ok ? (
            <p className="mt-2 text-sm" style={{ color: "var(--warning)" }}>
              {entry.errorMessage}
            </p>
          ) : (
            <>
              <table className="mt-3 w-full text-sm">
                <tbody>
                  <tr>
                    <td className="py-1 pr-4" style={{ color: "var(--text-secondary)" }}>
                      Downloads {entry.truncated === false ? "(lifetime)" : "(past 12 months)"}
                    </td>
                    <td className="py-1 font-medium" style={{ color: "var(--text-primary)" }}>
                      {entry.twelveMonthTotal !== undefined ? formatThousands(entry.twelveMonthTotal) : "—"}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 pr-4" style={{ color: "var(--text-secondary)" }}>
                      Downloads (last 30 days)
                    </td>
                    <td className="py-1 font-medium" style={{ color: "var(--text-primary)" }}>
                      {formatThousands(entry.thirtyDayDownloads ?? 0)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 pr-4" style={{ color: "var(--text-secondary)" }}>
                      Likes
                    </td>
                    <td className="py-1 font-medium" style={{ color: "var(--text-primary)" }}>
                      {formatThousands(entry.likeCount ?? 0)}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-1 pr-4" style={{ color: "var(--text-secondary)" }}>
                      Pub points
                    </td>
                    <td className="py-1 font-medium" style={{ color: "var(--text-primary)" }}>
                      {entry.points}
                    </td>
                  </tr>
                  {entry.firstPublished && (
                    <tr>
                      <td className="py-1 pr-4" style={{ color: "var(--text-secondary)" }}>
                        First published
                      </td>
                      <td className="py-1 font-medium" style={{ color: "var(--text-primary)" }}>
                        {new Date(entry.firstPublished).toUTCString()}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              {entry.arithmetic && (
                <div className="mt-4">
                  <p className="text-xs uppercase tracking-wide" style={{ color: "var(--text-secondary)" }}>
                    The arithmetic (oldest to newest)
                  </p>
                  <code
                    className="mt-1 block overflow-x-auto rounded-md border p-3 font-mono text-xs leading-relaxed"
                    style={{ borderColor: "var(--border)" }}
                  >
                    {entry.arithmetic} = {formatThousands(entry.twelveMonthTotal ?? 0)}
                  </code>
                </div>
              )}

              <p className="mt-4 text-xs" style={{ color: "var(--text-secondary)" }}>
                Verify: <code>curl https://pub.dev/api/packages/{entry.name}/metrics</code>
              </p>
            </>
          )}
        </section>
      ))}

      {entries.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold" style={{ color: "var(--text-primary)" }}>
            Appendix: reproduce this report
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            {entries.map((entry) => (
              <li key={entry.name}>
                <code className="break-all" style={{ color: "var(--text-secondary)" }}>
                  curl https://pub.dev/api/packages/{entry.name}/metrics
                </code>
                <span style={{ color: "var(--text-secondary)" }}>
                  {" "}
                  then sum the 52 values in <code>totalWeeklyDownloads</code>.
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-10 print:hidden">
        <Link href="/" className="text-sm underline" style={{ color: "var(--accent)" }}>
          ← Back to search
        </Link>
      </div>
    </div>
  );
}
