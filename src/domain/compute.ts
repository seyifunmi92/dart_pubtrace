import type {
  Builder,
  CumulativePoint,
  PortfolioPackageSummary,
  PortfolioSeriesInput,
  PortfolioSeriesPoint,
  PortfolioSummary,
  SanityCheckResult,
  TruncatedHistoryReason,
  TruncatedHistoryResult,
  VersionRangeWeekly,
  VersionSeriesPoint,
  VersionShareEntry,
} from "./types";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MAX_VERSION_RANGES = 5;

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * MS_PER_DAY);
}

/**
 * Converts a newest-first weekly download series into an oldest-first
 * cumulative series anchored at `newestDate`. Index i of the input covers
 * the 7-day period ending at `newestDate - 7*i days`.
 */
export function toCumulative(
  weeklyNewestFirst: number[],
  newestDate: string | Date
): CumulativePoint[] {
  const n = weeklyNewestFirst.length;
  if (n === 0) return [];

  const anchor = new Date(newestDate);
  const points: CumulativePoint[] = [];
  let running = 0;

  for (let i = 0; i < n; i++) {
    const originalIndex = n - 1 - i;
    const weeklyDownloads = weeklyNewestFirst[originalIndex];
    running += weeklyDownloads;
    points.push({
      weekIndex: i,
      date: addDays(anchor, -7 * originalIndex).toISOString(),
      weeklyDownloads,
      cumulativeDownloads: running,
    });
  }

  return points;
}

/**
 * Validates that the sum of the trailing 4 weekly entries (~28 days)
 * approximates pub.dev's displayed 30-day download count. A mismatch
 * returns a warning flag rather than throwing, since the two metrics are
 * computed by pub.dev over slightly different windows.
 */
export function thirtyDaySanityCheck(
  weeklyNewestFirst: number[],
  reportedThirtyDay: number,
  toleranceRatio = 0.1
): SanityCheckResult {
  const computedThirtyDay = weeklyNewestFirst
    .slice(0, 4)
    .reduce((sum, value) => sum + value, 0);
  const difference = computedThirtyDay - reportedThirtyDay;
  const tolerance = Math.max(1, reportedThirtyDay * toleranceRatio);
  const ok = Math.abs(difference) <= tolerance;

  if (!ok) {
    console.warn(
      `thirtyDaySanityCheck: computed ${computedThirtyDay} vs reported ${reportedThirtyDay} (diff ${difference})`
    );
  }

  return { ok, computedThirtyDay, reportedThirtyDay, difference };
}

/**
 * Determines whether pub.dev's 52-week window is long enough to cover a
 * package's entire lifetime. If the package is younger than the series
 * length, the 12-month total already IS the lifetime total.
 */
export function detectTruncatedHistory(params: {
  firstPublishedDate: string | Date;
  newestDate: string | Date;
  seriesLengthWeeks?: number;
}): TruncatedHistoryResult {
  const { firstPublishedDate, newestDate, seriesLengthWeeks = 52 } = params;
  const firstPublishedMs = new Date(firstPublishedDate).getTime();
  const newestMs = new Date(newestDate).getTime();
  const daysSincePublish = Math.floor((newestMs - firstPublishedMs) / MS_PER_DAY);
  const weeksSincePublish = Math.floor(daysSincePublish / 7);

  let reason: TruncatedHistoryReason;
  let truncated: boolean;
  if (weeksSincePublish > seriesLengthWeeks) {
    reason = "truncated";
    truncated = true;
  } else if (weeksSincePublish === seriesLengthWeeks) {
    reason = "boundary";
    truncated = false;
  } else {
    reason = "young-package";
    truncated = false;
  }

  return { truncated, reason, weeksSincePublish };
}

/**
 * Computes each version range's share of current-week and total downloads.
 * pub.dev provides at most 5 ranges per level; any extra are dropped.
 */
export function versionShare(
  ranges: VersionRangeWeekly[],
  totalWeeklyDownloads: number[]
): VersionShareEntry[] {
  const capped = ranges.slice(0, MAX_VERSION_RANGES);
  const currentWeekTotal = totalWeeklyDownloads[0] ?? 0;
  const seriesTotal = totalWeeklyDownloads.reduce((sum, value) => sum + value, 0);

  return capped.map((range) => {
    const currentWeekDownloads = range.counts[0] ?? 0;
    const totalDownloads = range.counts.reduce((sum, value) => sum + value, 0);
    return {
      versionRange: range.versionRange,
      currentWeekDownloads,
      currentWeekShare: currentWeekTotal > 0 ? currentWeekDownloads / currentWeekTotal : 0,
      totalDownloads,
      totalShare: seriesTotal > 0 ? totalDownloads / seriesTotal : 0,
    };
  });
}

/**
 * Builds an oldest-first, per-week series of each version range's downloads,
 * suitable for a stacked area/bar chart. pub.dev provides at most 5 ranges;
 * any extra are dropped.
 */
export function toVersionSeries(
  ranges: VersionRangeWeekly[],
  newestDate: string | Date
): VersionSeriesPoint[] {
  const capped = ranges.slice(0, MAX_VERSION_RANGES);
  if (capped.length === 0) return [];

  const perRangePoints = capped.map((range) => toCumulative(range.counts, newestDate));
  const length = perRangePoints[0].length;

  return Array.from({ length }, (_, i) => ({
    weekIndex: i,
    date: perRangePoints[0][i].date,
    values: Object.fromEntries(
      capped.map((range, rangeIndex) => [range.versionRange, perRangePoints[rangeIndex][i]?.weeklyDownloads ?? 0])
    ),
  }));
}

const SEMVER_RANGE_PATTERN =
  /^>=(\d+)\.(\d+)\.(\d+)(?:-\d+)?\s+<(\d+)\.(\d+)\.(\d+)(?:-\d+)?$/;

/**
 * Prettifies a pub.dev semver range into a short adoption label, e.g.
 * ">=1.1.0-0 <1.2.0" -> "1.1.x", ">=1.0.0-0 <2.0.0" -> "1.x",
 * ">=1.1.2-0 <1.1.3" -> "1.1.2". Falls back to the raw range if unparseable.
 */
export function prettyVersionRange(range: string): string {
  const match = range.match(SEMVER_RANGE_PATTERN);
  if (!match) return range;

  const [loMajor, loMinor, loPatch, hiMajor, hiMinor] = match.slice(1, 6).map(Number);

  if (hiMajor === loMajor + 1 && hiMinor === 0) {
    return `${loMajor}.x`;
  }
  if (hiMajor === loMajor && hiMinor === loMinor + 1) {
    return `${loMajor}.${loMinor}.x`;
  }
  return `${loMajor}.${loMinor}.${loPatch}`;
}

/** Formats a number with thousands separators, e.g. 1124 -> "1,124". */
export function formatThousands(value: number): string {
  return value.toLocaleString("en-US");
}

/** Abbreviates a large number, e.g. 3377151 -> "3.4M", 999 -> "999". */
export function formatCompact(value: number): string {
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

/** Formats a signed delta, e.g. 12 -> "+12", -5 -> "-5", 0 -> "0". */
export function formatDeltaSign(value: number): string {
  if (value > 0) return `+${formatThousands(value)}`;
  if (value < 0) return `-${formatThousands(Math.abs(value))}`;
  return "0";
}

/** Formats a past date as a coarse relative time, e.g. "15 hours ago". */
export function formatRelativeTime(date: string | Date, now: string | Date = new Date()): string {
  const then = new Date(date).getTime();
  const nowMs = new Date(now).getTime();
  const diffSeconds = Math.max(0, Math.floor((nowMs - then) / 1000));

  const units: [string, number][] = [
    ["year", 365 * 24 * 60 * 60],
    ["month", 30 * 24 * 60 * 60],
    ["week", 7 * 24 * 60 * 60],
    ["day", 24 * 60 * 60],
    ["hour", 60 * 60],
    ["minute", 60],
  ];

  for (const [label, secondsInUnit] of units) {
    const amount = Math.floor(diffSeconds / secondsInUnit);
    if (amount >= 1) {
      return `${amount} ${label}${amount === 1 ? "" : "s"} ago`;
    }
  }

  return "just now";
}

/**
 * Parses the portfolio/evidence `?p=` query param into a deduplicated,
 * trimmed, order-preserving list of package names.
 */
export function parsePackageNames(raw: string | undefined | null): string[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const names: string[] = [];
  for (const part of raw.split(",")) {
    const trimmed = part.trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      names.push(trimmed);
    }
  }
  return names;
}

/** Aggregates per-package summaries into a portfolio-level rollup. */
export function summarizePortfolio(packages: PortfolioPackageSummary[]): PortfolioSummary {
  return {
    packageCount: packages.length,
    totalTwelveMonthDownloads: packages.reduce((sum, p) => sum + p.twelveMonthDownloads, 0),
    totalThirtyDayDownloads: packages.reduce((sum, p) => sum + p.thirtyDayDownloads, 0),
    totalLikes: packages.reduce((sum, p) => sum + p.likeCount, 0),
    totalGrantedPoints: packages.reduce((sum, p) => sum + p.grantedPoints, 0),
    totalMaxPoints: packages.reduce((sum, p) => sum + p.maxPoints, 0),
    packages,
  };
}

/**
 * Merges each package's cumulative download series into one oldest-first
 * series per week, suitable for a stacked-by-package chart. Packages are
 * aligned by week index (not calendar date), since pub.dev anchors each
 * package's 52-week series to its own `newestDate`.
 */
export function toPortfolioSeries(packages: PortfolioSeriesInput[]): PortfolioSeriesPoint[] {
  if (packages.length === 0) return [];

  const perPackagePoints = packages.map((pkg) => toCumulative(pkg.weeklyNewestFirst, pkg.newestDate));
  const length = perPackagePoints[0].length;

  return Array.from({ length }, (_, i) => ({
    weekIndex: i,
    date: perPackagePoints[0][i].date,
    values: Object.fromEntries(
      packages.map((pkg, idx) => [pkg.name, perPackagePoints[idx][i]?.cumulativeDownloads ?? 0])
    ),
  }));
}

/**
 * Resolves "who built this" with a strict priority: a verified pub.dev
 * publisher always wins; otherwise fall back to the GitHub repository
 * owner pub.dev's analysis discovered; otherwise unknown. Never guesses.
 */
export function resolveBuilder(params: {
  publisherId: string | null;
  repositoryOwner: string | null;
}): Builder {
  const { publisherId, repositoryOwner } = params;

  if (publisherId) {
    return {
      kind: "verified-publisher",
      label: publisherId,
      url: `https://pub.dev/publishers/${publisherId}`,
    };
  }

  if (repositoryOwner) {
    return {
      kind: "github-owner",
      label: repositoryOwner,
      url: `https://github.com/${repositoryOwner}`,
    };
  }

  return { kind: "unknown", label: "", url: null };
}
