import type {
  PackageInfo,
  PackageMetrics,
  PackageRepository,
  PackageScore,
  PackageScorecard,
  VersionRangeWeekly,
  WeeklyVersionDownloads,
} from "@/domain/types";

const PUBDEV_BASE_URL = "https://pub.dev/api";
const CACHE_REVALIDATE_SECONDS = 3600;
const MAX_VERSION_RANGES = 5;
const WEEKLY_SERIES_LENGTH = 52;

const USER_AGENT = `pubtrace.dev/1.0 (contact: ${process.env.PUBTRACE_CONTACT_EMAIL ?? "hello@pubtrace.dev"})`;

export type PubDevError =
  | { type: "not-found" }
  | { type: "server-error"; status: number }
  | { type: "network-error"; message: string }
  | { type: "malformed"; message: string };

export type FetchResult<T> = { ok: true; data: T } | { ok: false; error: PubDevError };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function fetchPubDevJson(
  path: string,
  extraHeaders?: Record<string, string>
): Promise<FetchResult<unknown>> {
  let response: Response;
  try {
    response = await fetch(`${PUBDEV_BASE_URL}${path}`, {
      headers: { "User-Agent": USER_AGENT, ...extraHeaders },
      next: { revalidate: CACHE_REVALIDATE_SECONDS },
    });
  } catch (err) {
    return {
      ok: false,
      error: { type: "network-error", message: err instanceof Error ? err.message : String(err) },
    };
  }

  if (response.status === 404) {
    return { ok: false, error: { type: "not-found" } };
  }
  if (!response.ok) {
    return { ok: false, error: { type: "server-error", status: response.status } };
  }

  try {
    const data: unknown = await response.json();
    return { ok: true, data };
  } catch {
    return { ok: false, error: { type: "malformed", message: "Response was not valid JSON" } };
  }
}

function parseScore(json: unknown): PackageScore | null {
  if (!isRecord(json)) return null;
  const { grantedPoints, maxPoints, likeCount, downloadCount30Days, tags } = json;
  if (
    typeof grantedPoints !== "number" ||
    typeof maxPoints !== "number" ||
    typeof likeCount !== "number" ||
    typeof downloadCount30Days !== "number" ||
    !Array.isArray(tags)
  ) {
    return null;
  }
  return {
    grantedPoints,
    maxPoints,
    likeCount,
    downloadCount30Days,
    tags: tags.filter((t): t is string => typeof t === "string"),
  };
}

function parseVersionRanges(json: unknown): VersionRangeWeekly[] {
  if (!Array.isArray(json)) return [];
  return json
    .filter(isRecord)
    .filter(
      (r): r is { versionRange: string; counts: unknown[] } =>
        typeof r.versionRange === "string" && Array.isArray(r.counts)
    )
    .slice(0, MAX_VERSION_RANGES)
    .map((r) => ({
      versionRange: r.versionRange,
      counts: r.counts.filter((c): c is number => typeof c === "number"),
    }));
}

function parseWeeklyVersionDownloads(json: unknown): WeeklyVersionDownloads | null {
  if (!isRecord(json)) return null;
  const { totalWeeklyDownloads, newestDate } = json;

  if (
    !Array.isArray(totalWeeklyDownloads) ||
    totalWeeklyDownloads.length !== WEEKLY_SERIES_LENGTH ||
    !totalWeeklyDownloads.every((v): v is number => typeof v === "number")
  ) {
    return null;
  }
  if (typeof newestDate !== "string" || Number.isNaN(new Date(newestDate).getTime())) {
    return null;
  }

  return {
    totalWeeklyDownloads,
    majorRangeWeeklyDownloads: parseVersionRanges(json.majorRangeWeeklyDownloads),
    minorRangeWeeklyDownloads: parseVersionRanges(json.minorRangeWeeklyDownloads),
    patchRangeWeeklyDownloads: parseVersionRanges(json.patchRangeWeeklyDownloads),
    newestDate,
  };
}

/**
 * Extracts the GitHub "owner/repo" pub.dev's pana analysis resolved for this
 * package, from `scorecard.panaReport.result.repository.repository`.
 */
function parseRepository(panaReport: unknown): PackageRepository | null {
  if (!isRecord(panaReport)) return null;
  const result = panaReport.result;
  if (!isRecord(result)) return null;
  const repository = result.repository;
  if (!isRecord(repository)) return null;

  const slug = repository.repository;
  if (typeof slug !== "string" || !slug.includes("/")) return null;

  const owner = slug.split("/")[0];
  if (!owner) return null;

  return { owner, slug };
}

function parseScorecard(json: unknown): PackageScorecard | null {
  if (!isRecord(json)) return null;
  const { packageName, packageVersion } = json;
  if (typeof packageName !== "string" || typeof packageVersion !== "string") return null;

  return {
    packageName,
    packageVersion,
    weeklyVersionDownloads: parseWeeklyVersionDownloads(json.weeklyVersionDownloads),
    repository: parseRepository(json.panaReport),
  };
}

function parseMetrics(json: unknown): PackageMetrics | null {
  if (!isRecord(json)) return null;
  const score = parseScore(json.score);
  if (!score) return null;

  return { score, scorecard: parseScorecard(json.scorecard) };
}

function parsePackageInfo(json: unknown): PackageInfo | null {
  if (!isRecord(json)) return null;
  const { name, latest, versions: versionsRaw } = json;
  if (typeof name !== "string" || !isRecord(latest) || !Array.isArray(versionsRaw)) return null;

  const latestVersion = latest.version;
  const latestPublished = latest.published;
  if (typeof latestVersion !== "string" || typeof latestPublished !== "string") return null;

  const versions = versionsRaw
    .filter(isRecord)
    .filter(
      (v): v is { version: string; published: string } =>
        typeof v.version === "string" && typeof v.published === "string"
    )
    .map((v) => ({ version: v.version, published: v.published }));

  if (versions.length === 0) return null;

  const firstPublished = versions.reduce(
    (earliest, v) => (new Date(v.published).getTime() < new Date(earliest).getTime() ? v.published : earliest),
    versions[0].published
  );

  return { name, latestVersion, latestPublished, firstPublished, versions };
}

function parseNameCompletion(json: unknown): string[] | null {
  if (!isRecord(json) || !Array.isArray(json.packages)) return null;
  return json.packages.filter((p): p is string => typeof p === "string");
}

/** `publisherId` is `null` for a valid, well-formed response from an unverified package. */
function parsePublisherId(json: unknown): { publisherId: string | null } | null {
  if (!isRecord(json) || !("publisherId" in json)) return null;
  const { publisherId } = json;
  if (publisherId !== null && typeof publisherId !== "string") return null;
  return { publisherId };
}

export async function getMetrics(packageName: string): Promise<FetchResult<PackageMetrics>> {
  const result = await fetchPubDevJson(`/packages/${encodeURIComponent(packageName)}/metrics`);
  if (!result.ok) return result;

  const metrics = parseMetrics(result.data);
  if (!metrics) {
    return { ok: false, error: { type: "malformed", message: "Unexpected /metrics response shape" } };
  }
  return { ok: true, data: metrics };
}

export async function getScore(packageName: string): Promise<FetchResult<PackageScore>> {
  const result = await fetchPubDevJson(`/packages/${encodeURIComponent(packageName)}/score`);
  if (!result.ok) return result;

  const score = parseScore(result.data);
  if (!score) {
    return { ok: false, error: { type: "malformed", message: "Unexpected /score response shape" } };
  }
  return { ok: true, data: score };
}

export async function getPackageInfo(packageName: string): Promise<FetchResult<PackageInfo>> {
  const result = await fetchPubDevJson(`/packages/${encodeURIComponent(packageName)}`);
  if (!result.ok) return result;

  const info = parsePackageInfo(result.data);
  if (!info) {
    return { ok: false, error: { type: "malformed", message: "Unexpected package info response shape" } };
  }
  return { ok: true, data: info };
}

/**
 * Returns the exact, unparsed JSON pub.dev served for /metrics, used by the
 * evidence export's "download raw JSON" feature so what's downloaded is
 * byte-for-byte what the public API returned, not our parsed domain shape.
 */
export async function getRawMetrics(packageName: string): Promise<FetchResult<unknown>> {
  return fetchPubDevJson(`/packages/${encodeURIComponent(packageName)}/metrics`);
}

/** Raw, unparsed JSON for /packages/{name}. See getRawMetrics. */
export async function getRawPackageInfo(packageName: string): Promise<FetchResult<unknown>> {
  return fetchPubDevJson(`/packages/${encodeURIComponent(packageName)}`);
}

export async function getPublisher(packageName: string): Promise<FetchResult<{ publisherId: string | null }>> {
  const result = await fetchPubDevJson(`/packages/${encodeURIComponent(packageName)}/publisher`);
  if (!result.ok) return result;

  const publisher = parsePublisherId(result.data);
  if (!publisher) {
    return { ok: false, error: { type: "malformed", message: "Unexpected /publisher response shape" } };
  }
  return { ok: true, data: publisher };
}

export async function getNameCompletion(): Promise<FetchResult<string[]>> {
  const result = await fetchPubDevJson("/package-name-completion-data", {
    "Accept-Encoding": "gzip",
  });
  if (!result.ok) return result;

  const names = parseNameCompletion(result.data);
  if (!names) {
    return { ok: false, error: { type: "malformed", message: "Unexpected name-completion response shape" } };
  }
  return { ok: true, data: names };
}
