export interface VersionRangeWeekly {
  versionRange: string;
  /** Newest-first weekly download counts for this version range. */
  counts: number[];
}

export interface WeeklyVersionDownloads {
  /** Newest-first weekly download counts, index 0 = most recent week. */
  totalWeeklyDownloads: number[];
  majorRangeWeeklyDownloads: VersionRangeWeekly[];
  minorRangeWeeklyDownloads: VersionRangeWeekly[];
  patchRangeWeeklyDownloads: VersionRangeWeekly[];
  /** ISO timestamp that index 0 of every weekly array is anchored to. */
  newestDate: string;
}

export interface PackageScore {
  grantedPoints: number;
  maxPoints: number;
  likeCount: number;
  downloadCount30Days: number;
  tags: string[];
}

export interface PackageRepository {
  owner: string;
  /** "owner/repo" as reported by pub.dev's pana analysis. */
  slug: string;
}

export interface PackageScorecard {
  packageName: string;
  packageVersion: string;
  weeklyVersionDownloads: WeeklyVersionDownloads | null;
  /** Null when pub.dev's pana report didn't resolve a source repository. */
  repository: PackageRepository | null;
}

export interface PackageMetrics {
  score: PackageScore;
  /** Null when pub.dev returned no usable scorecard (score-only mode). */
  scorecard: PackageScorecard | null;
}

export interface PackageVersionInfo {
  version: string;
  published: string;
}

export interface PackageInfo {
  name: string;
  latestVersion: string;
  latestPublished: string;
  firstPublished: string;
  versions: PackageVersionInfo[];
}

export interface CumulativePoint {
  /** 0 = oldest week, increasing toward the most recent week. */
  weekIndex: number;
  /** ISO date this week's period ends. */
  date: string;
  weeklyDownloads: number;
  cumulativeDownloads: number;
}

export interface SanityCheckResult {
  ok: boolean;
  computedThirtyDay: number;
  reportedThirtyDay: number;
  difference: number;
}

export type TruncatedHistoryReason = "young-package" | "boundary" | "truncated";

export interface TruncatedHistoryResult {
  truncated: boolean;
  reason: TruncatedHistoryReason;
  /** Whole weeks between firstPublishedDate and newestDate. */
  weeksSincePublish: number;
}

export interface VersionShareEntry {
  versionRange: string;
  currentWeekDownloads: number;
  /** 0..1 share of the most recent week's total downloads. */
  currentWeekShare: number;
  totalDownloads: number;
  /** 0..1 share of the series' total downloads. */
  totalShare: number;
}

export interface VersionSeriesPoint {
  weekIndex: number;
  date: string;
  /** versionRange -> that week's download count for this range. */
  values: Record<string, number>;
}

export interface PortfolioPackageSummary {
  name: string;
  twelveMonthDownloads: number;
  thirtyDayDownloads: number;
  likeCount: number;
  grantedPoints: number;
  maxPoints: number;
}

export interface PortfolioSummary {
  packageCount: number;
  totalTwelveMonthDownloads: number;
  totalThirtyDayDownloads: number;
  totalLikes: number;
  totalGrantedPoints: number;
  totalMaxPoints: number;
  packages: PortfolioPackageSummary[];
}

export interface PortfolioSeriesInput {
  name: string;
  weeklyNewestFirst: number[];
  newestDate: string;
}

export interface PortfolioSeriesPoint {
  weekIndex: number;
  date: string;
  /** package name -> cumulative downloads as of that week. */
  values: Record<string, number>;
}

export type BuilderKind = "verified-publisher" | "github-owner" | "unknown";

export interface Builder {
  kind: BuilderKind;
  /** Display label, e.g. "flutter.cn" or "seyifunmi92". Empty when unknown. */
  label: string;
  /** Link to the publisher's pub.dev page or GitHub profile. Null when unknown. */
  url: string | null;
}
