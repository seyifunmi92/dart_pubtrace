import { describe, expect, it, vi } from "vitest";
import {
  detectTruncatedHistory,
  formatDeltaSign,
  formatRelativeTime,
  formatThousands,
  formatCompact,
  parsePackageNames,
  prettyVersionRange,
  resolveBuilder,
  summarizePortfolio,
  thirtyDaySanityCheck,
  toCumulative,
  toPortfolioSeries,
  toVersionSeries,
  versionShare,
} from "@/domain/compute";
import dartExceptorFixture from "../fixtures/dart_exceptor.json";
import userInteractionDetectorFixture from "../fixtures/user_interaction_detector.json";

const dartWeekly = dartExceptorFixture.scorecard.weeklyVersionDownloads;
const uidWeekly = userInteractionDetectorFixture.scorecard.weeklyVersionDownloads;

describe("toCumulative", () => {
  it("converts dart_exceptor's newest-first series into an oldest-first cumulative series ending at 201", () => {
    const points = toCumulative(dartWeekly.totalWeeklyDownloads, dartWeekly.newestDate);

    expect(points).toHaveLength(52);
    expect(points[0].weekIndex).toBe(0);
    expect(points.at(-1)!.cumulativeDownloads).toBe(201);
    // oldest point (weekIndex 0) corresponds to the last, all-zero entry of the newest-first array
    expect(points[0].weeklyDownloads).toBe(0);
    // newest point (last, weekIndex 51) is anchored exactly at newestDate
    expect(points.at(-1)!.date).toBe(new Date(dartWeekly.newestDate).toISOString());
    expect(points.at(-1)!.weeklyDownloads).toBe(4);
  });

  it("handles a single-entry array", () => {
    const points = toCumulative([5], "2026-07-11T00:00:00.000Z");
    expect(points).toEqual([
      {
        weekIndex: 0,
        date: "2026-07-11T00:00:00.000Z",
        weeklyDownloads: 5,
        cumulativeDownloads: 5,
      },
    ]);
  });

  it("handles an all-zeros array", () => {
    const points = toCumulative(new Array(10).fill(0), "2026-07-11T00:00:00.000Z");
    expect(points).toHaveLength(10);
    expect(points.every((p) => p.cumulativeDownloads === 0)).toBe(true);
  });

  it("handles an empty array", () => {
    expect(toCumulative([], "2026-07-11T00:00:00.000Z")).toEqual([]);
  });
});

describe("thirtyDaySanityCheck", () => {
  it("confirms dart_exceptor's first 4 weekly entries sum to 55 and match downloadCount30Days", () => {
    const result = thirtyDaySanityCheck(
      dartWeekly.totalWeeklyDownloads,
      dartExceptorFixture.score.downloadCount30Days
    );
    expect(result).toEqual({
      ok: true,
      computedThirtyDay: 55,
      reportedThirtyDay: 55,
      difference: 0,
    });
  });

  it("confirms user_interaction_detector's first 4 weekly entries sum to 37 and match downloadCount30Days", () => {
    const result = thirtyDaySanityCheck(
      uidWeekly.totalWeeklyDownloads,
      userInteractionDetectorFixture.score.downloadCount30Days
    );
    expect(result.ok).toBe(true);
    expect(result.computedThirtyDay).toBe(37);
  });

  it("flags a mismatch without throwing, and logs a warning", () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const result = thirtyDaySanityCheck(dartWeekly.totalWeeklyDownloads, 5000);

    expect(result.ok).toBe(false);
    expect(result.computedThirtyDay).toBe(55);
    expect(result.difference).toBe(55 - 5000);
    expect(warnSpy).toHaveBeenCalledOnce();

    warnSpy.mockRestore();
  });
});

describe("detectTruncatedHistory", () => {
  it("flags a package older than 52 weeks with a full 52-slot array as truncated (user_interaction_detector)", () => {
    const result = detectTruncatedHistory({
      firstPublishedDate: "2023-03-15T09:00:00.000Z",
      newestDate: uidWeekly.newestDate,
    });
    expect(result.truncated).toBe(true);
    expect(result.reason).toBe("truncated");
  });

  it("does not flag a young package with trailing zeros as truncated (dart_exceptor)", () => {
    const result = detectTruncatedHistory({
      firstPublishedDate: "2026-01-10T12:00:00.000Z",
      newestDate: dartWeekly.newestDate,
    });
    expect(result.truncated).toBe(false);
    expect(result.reason).toBe("young-package");
  });

  it("treats exactly 52 weeks since publish as a boundary case, not truncated", () => {
    const newestDate = "2026-07-11T00:00:00.000Z";
    const firstPublishedDate = new Date(
      new Date(newestDate).getTime() - 52 * 7 * 24 * 60 * 60 * 1000
    ).toISOString();

    const result = detectTruncatedHistory({ firstPublishedDate, newestDate });
    expect(result.truncated).toBe(false);
    expect(result.reason).toBe("boundary");
    expect(result.weeksSincePublish).toBe(52);
  });
});

describe("versionShare", () => {
  it("computes correct current-week and total percentages from dart_exceptor's minor ranges", () => {
    const shares = versionShare(
      dartWeekly.minorRangeWeeklyDownloads,
      dartWeekly.totalWeeklyDownloads
    );

    expect(shares).toHaveLength(2);
    const [minorA, minorB] = shares;

    expect(minorA.versionRange).toBe(">=1.1.0-0 <1.2.0");
    expect(minorA.currentWeekDownloads).toBe(4);
    expect(minorA.currentWeekShare).toBe(1);
    expect(minorA.totalDownloads).toBe(55);
    expect(minorA.totalShare).toBeCloseTo(55 / 201, 10);

    expect(minorB.versionRange).toBe(">=1.0.0-0 <1.1.0");
    expect(minorB.currentWeekDownloads).toBe(0);
    expect(minorB.currentWeekShare).toBe(0);
    expect(minorB.totalDownloads).toBe(146);
    expect(minorB.totalShare).toBeCloseTo(146 / 201, 10);

    expect(minorA.totalShare + minorB.totalShare).toBeCloseTo(1, 10);
  });

  it("caps at 5 ranges even if more are provided", () => {
    const manyRanges = Array.from({ length: 7 }, (_, i) => ({
      versionRange: `>=${i}.0.0 <${i + 1}.0.0`,
      counts: new Array(52).fill(1),
    }));

    const shares = versionShare(manyRanges, new Array(52).fill(7));
    expect(shares).toHaveLength(5);
  });

  it("returns an empty array for missing ranges", () => {
    expect(versionShare([], dartWeekly.totalWeeklyDownloads)).toEqual([]);
  });

  it("guards against division by zero when totals are zero", () => {
    const shares = versionShare(
      [{ versionRange: ">=1.0.0 <2.0.0", counts: new Array(5).fill(0) }],
      new Array(5).fill(0)
    );
    expect(shares[0].currentWeekShare).toBe(0);
    expect(shares[0].totalShare).toBe(0);
  });

  it("defaults to 0 when totals or per-range counts arrays are empty", () => {
    const shares = versionShare([{ versionRange: ">=1.0.0 <2.0.0", counts: [] }], []);
    expect(shares[0].currentWeekDownloads).toBe(0);
    expect(shares[0].currentWeekShare).toBe(0);
    expect(shares[0].totalDownloads).toBe(0);
    expect(shares[0].totalShare).toBe(0);
  });
});

describe("toVersionSeries", () => {
  it("builds an oldest-first per-week series from dart_exceptor's minor ranges", () => {
    const series = toVersionSeries(dartWeekly.minorRangeWeeklyDownloads, dartWeekly.newestDate);

    expect(series).toHaveLength(52);
    expect(series[0].weekIndex).toBe(0);
    // newest point (last, weekIndex 51) matches each range's current-week count (index 0 of newest-first counts)
    const newestPoint = series.at(-1)!;
    expect(newestPoint.date).toBe(new Date(dartWeekly.newestDate).toISOString());
    expect(newestPoint.values[">=1.1.0-0 <1.2.0"]).toBe(4);
    expect(newestPoint.values[">=1.0.0-0 <1.1.0"]).toBe(0);
    // oldest point (first, weekIndex 0) is all zero for both ranges
    expect(series[0].values[">=1.1.0-0 <1.2.0"]).toBe(0);
    expect(series[0].values[">=1.0.0-0 <1.1.0"]).toBe(0);
  });

  it("caps at 5 ranges even if more are provided", () => {
    const manyRanges = Array.from({ length: 7 }, (_, i) => ({
      versionRange: `>=${i}.0.0 <${i + 1}.0.0`,
      counts: new Array(52).fill(1),
    }));

    const series = toVersionSeries(manyRanges, "2026-07-11T00:00:00.000Z");
    expect(Object.keys(series[0].values)).toHaveLength(5);
  });

  it("returns an empty array for missing ranges", () => {
    expect(toVersionSeries([], "2026-07-11T00:00:00.000Z")).toEqual([]);
  });

  it("defaults to 0 for weeks a shorter range doesn't cover", () => {
    const series = toVersionSeries(
      [
        { versionRange: ">=2.0.0 <3.0.0", counts: [1, 2, 3] },
        { versionRange: ">=1.0.0 <2.0.0", counts: [1] },
      ],
      "2026-07-11T00:00:00.000Z"
    );
    expect(series[1].values[">=1.0.0 <2.0.0"]).toBe(0);
  });
});

describe("prettyVersionRange", () => {
  it("labels a minor range as N.N.x", () => {
    expect(prettyVersionRange(">=1.1.0-0 <1.2.0")).toBe("1.1.x");
    expect(prettyVersionRange(">=1.0.0-0 <1.1.0")).toBe("1.0.x");
  });

  it("labels a major range as N.x", () => {
    expect(prettyVersionRange(">=1.0.0-0 <2.0.0")).toBe("1.x");
  });

  it("labels a patch range as the exact version", () => {
    expect(prettyVersionRange(">=1.1.2-0 <1.1.3")).toBe("1.1.2");
  });

  it("falls back to the raw range when unparseable", () => {
    expect(prettyVersionRange("not-a-range")).toBe("not-a-range");
  });
});

describe("formatThousands", () => {
  it("adds thousands separators", () => {
    expect(formatThousands(1124)).toBe("1,124");
    expect(formatThousands(201)).toBe("201");
    expect(formatThousands(0)).toBe("0");
    expect(formatThousands(1000000)).toBe("1,000,000");
  });
});

describe("formatCompact", () => {
  it("abbreviates large numbers with one decimal", () => {
    expect(formatCompact(3377151)).toBe("3.4M");
    expect(formatCompact(28789004)).toBe("28.8M");
  });

  it("leaves small numbers as-is", () => {
    expect(formatCompact(999)).toBe("999");
    expect(formatCompact(0)).toBe("0");
  });
});

describe("formatDeltaSign", () => {
  it("signs positive, negative, and zero deltas", () => {
    expect(formatDeltaSign(12)).toBe("+12");
    expect(formatDeltaSign(-5)).toBe("-5");
    expect(formatDeltaSign(0)).toBe("0");
    expect(formatDeltaSign(1500)).toBe("+1,500");
  });
});

describe("formatRelativeTime", () => {
  const now = "2026-07-13T12:00:00.000Z";

  it("formats hours, days, and just-now", () => {
    expect(formatRelativeTime("2026-07-12T21:00:00.000Z", now)).toBe("15 hours ago");
    expect(formatRelativeTime("2026-07-11T12:00:00.000Z", now)).toBe("2 days ago");
    expect(formatRelativeTime(now, now)).toBe("just now");
  });

  it("uses singular units for a value of 1", () => {
    expect(formatRelativeTime("2026-07-13T11:00:00.000Z", now)).toBe("1 hour ago");
    expect(formatRelativeTime("2026-07-13T11:59:00.000Z", now)).toBe("1 minute ago");
  });

  it("formats weeks, months, and years", () => {
    expect(formatRelativeTime("2026-07-05T12:00:00.000Z", now)).toBe("1 week ago");
    expect(formatRelativeTime("2026-06-01T12:00:00.000Z", now)).toBe("1 month ago");
    expect(formatRelativeTime("2025-07-13T12:00:00.000Z", now)).toBe("1 year ago");
  });
});

describe("parsePackageNames", () => {
  it("trims, dedupes, and preserves order", () => {
    expect(parsePackageNames("dio, riverpod ,dio,provider")).toEqual(["dio", "riverpod", "provider"]);
  });

  it("returns an empty array for undefined, null, or empty input", () => {
    expect(parsePackageNames(undefined)).toEqual([]);
    expect(parsePackageNames(null)).toEqual([]);
    expect(parsePackageNames("")).toEqual([]);
  });

  it("drops empty segments from stray commas", () => {
    expect(parsePackageNames("dio,,riverpod,")).toEqual(["dio", "riverpod"]);
  });
});

describe("summarizePortfolio", () => {
  it("aggregates per-package summaries", () => {
    const summary = summarizePortfolio([
      {
        name: "dart_exceptor",
        twelveMonthDownloads: 201,
        thirtyDayDownloads: 55,
        likeCount: 5,
        grantedPoints: 150,
        maxPoints: 160,
      },
      {
        name: "user_interaction_detector",
        twelveMonthDownloads: 694,
        thirtyDayDownloads: 37,
        likeCount: 42,
        grantedPoints: 140,
        maxPoints: 160,
      },
    ]);

    expect(summary).toEqual({
      packageCount: 2,
      totalTwelveMonthDownloads: 895,
      totalThirtyDayDownloads: 92,
      totalLikes: 47,
      totalGrantedPoints: 290,
      totalMaxPoints: 320,
      packages: expect.any(Array),
    });
  });

  it("handles an empty portfolio", () => {
    expect(summarizePortfolio([])).toEqual({
      packageCount: 0,
      totalTwelveMonthDownloads: 0,
      totalThirtyDayDownloads: 0,
      totalLikes: 0,
      totalGrantedPoints: 0,
      totalMaxPoints: 0,
      packages: [],
    });
  });
});

describe("toPortfolioSeries", () => {
  it("merges two packages' cumulative series by week index", () => {
    const series = toPortfolioSeries([
      { name: "dart_exceptor", weeklyNewestFirst: dartWeekly.totalWeeklyDownloads, newestDate: dartWeekly.newestDate },
      {
        name: "user_interaction_detector",
        weeklyNewestFirst: uidWeekly.totalWeeklyDownloads,
        newestDate: uidWeekly.newestDate,
      },
    ]);

    expect(series).toHaveLength(52);
    expect(series[0].weekIndex).toBe(0);
    const newestPoint = series.at(-1)!;
    expect(newestPoint.values.dart_exceptor).toBe(201);
    expect(newestPoint.values.user_interaction_detector).toBe(694);
    expect(series[0].values.dart_exceptor).toBe(0);
  });

  it("returns an empty array for an empty package list", () => {
    expect(toPortfolioSeries([])).toEqual([]);
  });

  it("defaults to 0 for weeks a shorter package's series doesn't cover", () => {
    const series = toPortfolioSeries([
      { name: "a", weeklyNewestFirst: [1, 2, 3], newestDate: "2026-07-11T00:00:00.000Z" },
      { name: "b", weeklyNewestFirst: [1], newestDate: "2026-07-11T00:00:00.000Z" },
    ]);
    expect(series[1].values.b).toBe(0);
  });
});

describe("resolveBuilder", () => {
  it("prefers a verified publisher over a GitHub owner (dio -> flutter.cn)", () => {
    const builder = resolveBuilder({ publisherId: "flutter.cn", repositoryOwner: "cfug" });
    expect(builder).toEqual({
      kind: "verified-publisher",
      label: "flutter.cn",
      url: "https://pub.dev/publishers/flutter.cn",
    });
  });

  it("falls back to the GitHub owner when there's no verified publisher (dart_exceptor -> seyifunmi92)", () => {
    const builder = resolveBuilder({ publisherId: null, repositoryOwner: "seyifunmi92" });
    expect(builder).toEqual({
      kind: "github-owner",
      label: "seyifunmi92",
      url: "https://github.com/seyifunmi92",
    });
  });

  it("returns unknown when neither is available, never guessing", () => {
    const builder = resolveBuilder({ publisherId: null, repositoryOwner: null });
    expect(builder).toEqual({ kind: "unknown", label: "", url: null });
  });
});
