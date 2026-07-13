import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { server } from "../msw/server";
import {
  getMetrics,
  getNameCompletion,
  getPackageInfo,
  getPublisher,
  getRawMetrics,
  getRawPackageInfo,
  getScore,
} from "@/data/pubdev";
import dartExceptorFixture from "../fixtures/dart_exceptor.json";
import dartExceptorScoreFixture from "../fixtures/dart_exceptor.score.json";
import dartExceptorPackageFixture from "../fixtures/dart_exceptor.package.json";
import dartExceptorPublisherFixture from "../fixtures/dart_exceptor.publisher.json";
import userInteractionDetectorFixture from "../fixtures/user_interaction_detector.json";
import userInteractionDetectorPackageFixture from "../fixtures/user_interaction_detector.package.json";
import dioFixture from "../fixtures/dio.json";
import dioPublisherFixture from "../fixtures/dio.publisher.json";
import nameCompletionFixture from "../fixtures/name-completion.json";

const PUBDEV = "https://pub.dev/api";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("getMetrics", () => {
  it("parses the dart_exceptor fixture into a typed PackageMetrics without loss", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/dart_exceptor/metrics`, () => HttpResponse.json(dartExceptorFixture))
    );

    const result = await getMetrics("dart_exceptor");
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("expected ok result");

    expect(result.data.score.downloadCount30Days).toBe(55);
    expect(result.data.score.grantedPoints).toBe(150);
    expect(result.data.scorecard?.packageName).toBe("dart_exceptor");
    expect(result.data.scorecard?.packageVersion).toBe("1.1.2");
    expect(result.data.scorecard?.weeklyVersionDownloads?.totalWeeklyDownloads).toHaveLength(52);
    expect(result.data.scorecard?.weeklyVersionDownloads?.totalWeeklyDownloads[4]).toBe(146);
    expect(result.data.scorecard?.weeklyVersionDownloads?.minorRangeWeeklyDownloads).toHaveLength(2);
    expect(result.data.scorecard?.repository).toEqual({
      owner: "seyifunmi92",
      slug: "seyifunmi92/Dart-Exceptor-Plugin",
    });
  });

  it("parses the user_interaction_detector fixture (truncated-history package) without loss", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/user_interaction_detector/metrics`, () =>
        HttpResponse.json(userInteractionDetectorFixture)
      )
    );

    const result = await getMetrics("user_interaction_detector");
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("expected ok result");

    expect(result.data.score.downloadCount30Days).toBe(37);
    expect(result.data.scorecard?.weeklyVersionDownloads?.totalWeeklyDownloads).toHaveLength(52);
    const sum = result.data.scorecard!.weeklyVersionDownloads!.totalWeeklyDownloads.reduce(
      (a, b) => a + b,
      0
    );
    expect(sum).toBe(694);
    expect(result.data.scorecard?.repository).toBeNull();
  });

  it("parses the real dio fixture (high-volume, full 52-slot, verified-publisher package)", async () => {
    server.use(http.get(`${PUBDEV}/packages/dio/metrics`, () => HttpResponse.json(dioFixture)));

    const result = await getMetrics("dio");
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("expected ok result");

    expect(result.data.scorecard?.weeklyVersionDownloads?.totalWeeklyDownloads).toHaveLength(52);
    expect(result.data.scorecard?.weeklyVersionDownloads?.minorRangeWeeklyDownloads).toHaveLength(5);
    expect(result.data.scorecard?.repository).toEqual({ owner: "cfug", slug: "cfug/dio" });
    expect(result.data.score.likeCount).toBeGreaterThan(1000);
  });

  it("returns a typed not-found error on 404, without throwing", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/does_not_exist/metrics`, () => new HttpResponse(null, { status: 404 }))
    );

    const result = await getMetrics("does_not_exist");
    expect(result).toEqual({ ok: false, error: { type: "not-found" } });
  });

  it("returns a typed server-error result on 5xx, without throwing", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/dart_exceptor/metrics`, () => new HttpResponse(null, { status: 503 }))
    );

    const result = await getMetrics("dart_exceptor");
    expect(result).toEqual({ ok: false, error: { type: "server-error", status: 503 } });
  });

  it("returns a typed network-error result on network failure, without an unhandled rejection", async () => {
    server.use(http.get(`${PUBDEV}/packages/dart_exceptor/metrics`, () => HttpResponse.error()));

    const result = await getMetrics("dart_exceptor");
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error("expected error result");
    expect(result.error.type).toBe("network-error");
  });

  it("degrades to score-only mode when weeklyVersionDownloads is missing entirely", async () => {
    const scorecardWithoutWeekly = {
      packageName: dartExceptorFixture.scorecard.packageName,
      packageVersion: dartExceptorFixture.scorecard.packageVersion,
    };
    server.use(
      http.get(`${PUBDEV}/packages/dart_exceptor/metrics`, () =>
        HttpResponse.json({ ...dartExceptorFixture, scorecard: scorecardWithoutWeekly })
      )
    );

    const result = await getMetrics("dart_exceptor");
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("expected ok result");
    expect(result.data.score.downloadCount30Days).toBe(55);
    expect(result.data.scorecard?.packageName).toBe("dart_exceptor");
    expect(result.data.scorecard?.weeklyVersionDownloads).toBeNull();
  });

  it("degrades to score-only mode when scorecard is null", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/dart_exceptor/metrics`, () =>
        HttpResponse.json({ ...dartExceptorFixture, scorecard: null })
      )
    );

    const result = await getMetrics("dart_exceptor");
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("expected ok result");
    expect(result.data.score.downloadCount30Days).toBe(55);
    expect(result.data.scorecard).toBeNull();
  });

  it("degrades to score-only mode when totalWeeklyDownloads has != 52 entries", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/dart_exceptor/metrics`, () =>
        HttpResponse.json({
          ...dartExceptorFixture,
          scorecard: {
            ...dartExceptorFixture.scorecard,
            weeklyVersionDownloads: {
              ...dartExceptorFixture.scorecard.weeklyVersionDownloads,
              totalWeeklyDownloads: [1, 2, 3],
            },
          },
        })
      )
    );

    const result = await getMetrics("dart_exceptor");
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("expected ok result");
    expect(result.data.scorecard?.packageName).toBe("dart_exceptor");
    expect(result.data.scorecard?.weeklyVersionDownloads).toBeNull();
  });

  it("tolerates unexpected extra fields without crashing", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/dart_exceptor/metrics`, () =>
        HttpResponse.json({
          ...dartExceptorFixture,
          somethingPubDevAddedLater: { nested: true },
          scorecard: { ...dartExceptorFixture.scorecard, anotherNewField: 42 },
        })
      )
    );

    const result = await getMetrics("dart_exceptor");
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("expected ok result");
    expect(result.data.score.downloadCount30Days).toBe(55);
    expect(result.data.scorecard?.weeklyVersionDownloads?.totalWeeklyDownloads).toHaveLength(52);
  });

  it("returns a malformed error when the response body is not valid JSON", async () => {
    server.use(
      http.get(
        `${PUBDEV}/packages/dart_exceptor/metrics`,
        () => new HttpResponse("not json {{{", { headers: { "Content-Type": "application/json" } })
      )
    );

    const result = await getMetrics("dart_exceptor");
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error("expected error result");
    expect(result.error.type).toBe("malformed");
  });

  it("degrades to score-only mode when newestDate is missing or unparseable", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/dart_exceptor/metrics`, () =>
        HttpResponse.json({
          ...dartExceptorFixture,
          scorecard: {
            ...dartExceptorFixture.scorecard,
            weeklyVersionDownloads: {
              ...dartExceptorFixture.scorecard.weeklyVersionDownloads,
              newestDate: "not-a-date",
            },
          },
        })
      )
    );

    const result = await getMetrics("dart_exceptor");
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("expected ok result");
    expect(result.data.scorecard?.weeklyVersionDownloads).toBeNull();
  });

  it("returns a malformed error when the score section itself is unusable", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/dart_exceptor/metrics`, () => HttpResponse.json({ scorecard: null }))
    );

    const result = await getMetrics("dart_exceptor");
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error("expected error result");
    expect(result.error.type).toBe("malformed");
  });

  it("sends a descriptive User-Agent header and configures revalidate on every request", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/dart_exceptor/metrics`, () => HttpResponse.json(dartExceptorFixture))
    );
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    await getMetrics("dart_exceptor");

    expect(fetchSpy).toHaveBeenCalledOnce();
    const [, init] = fetchSpy.mock.calls[0];
    const headers = new Headers(init?.headers);
    expect(headers.get("User-Agent")).toMatch(/^pubtrace\.dev\//);
    expect((init as { next?: { revalidate?: number } })?.next?.revalidate).toBe(3600);
  });
});

describe("getScore", () => {
  it("parses the lightweight score fixture", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/dart_exceptor/score`, () => HttpResponse.json(dartExceptorScoreFixture))
    );

    const result = await getScore("dart_exceptor");
    expect(result).toEqual({ ok: true, data: dartExceptorScoreFixture });
  });

  it("returns a typed not-found error on 404", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/does_not_exist/score`, () => new HttpResponse(null, { status: 404 }))
    );

    const result = await getScore("does_not_exist");
    expect(result).toEqual({ ok: false, error: { type: "not-found" } });
  });

  it("returns a malformed error when required numeric fields are missing", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/dart_exceptor/score`, () => HttpResponse.json({ tags: [] }))
    );

    const result = await getScore("dart_exceptor");
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error("expected error result");
    expect(result.error.type).toBe("malformed");
  });
});

describe("getPackageInfo", () => {
  it("parses versions and published dates, deriving firstPublished", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/dart_exceptor`, () => HttpResponse.json(dartExceptorPackageFixture))
    );

    const result = await getPackageInfo("dart_exceptor");
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("expected ok result");
    expect(result.data.latestVersion).toBe("1.1.2");
    expect(result.data.firstPublished).toBe("2026-01-10T12:00:00.000Z");
    expect(result.data.versions).toHaveLength(4);
  });

  it("derives an early-2023 firstPublished for user_interaction_detector (triggers truncated-history)", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/user_interaction_detector`, () =>
        HttpResponse.json(userInteractionDetectorPackageFixture)
      )
    );

    const result = await getPackageInfo("user_interaction_detector");
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error("expected ok result");
    expect(result.data.firstPublished).toBe("2023-03-15T09:00:00.000Z");
  });

  it("returns a typed not-found error on 404", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/does_not_exist`, () => new HttpResponse(null, { status: 404 }))
    );

    const result = await getPackageInfo("does_not_exist");
    expect(result).toEqual({ ok: false, error: { type: "not-found" } });
  });

  it("returns a malformed error when versions is missing", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/dart_exceptor`, () =>
        HttpResponse.json({ name: "dart_exceptor", latest: { version: "1.0.0", published: "2026-01-01" } })
      )
    );

    const result = await getPackageInfo("dart_exceptor");
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error("expected error result");
    expect(result.error.type).toBe("malformed");
  });

  it("returns a malformed error when the response body is not a JSON object", async () => {
    server.use(http.get(`${PUBDEV}/packages/dart_exceptor`, () => HttpResponse.json(null)));

    const result = await getPackageInfo("dart_exceptor");
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error("expected error result");
    expect(result.error.type).toBe("malformed");
  });

  it("returns a malformed error when latest.version or latest.published is not a string", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/dart_exceptor`, () =>
        HttpResponse.json({
          name: "dart_exceptor",
          latest: { version: 112, published: "2026-07-01T00:00:00.000Z" },
          versions: [{ version: "1.1.2", published: "2026-07-01T00:00:00.000Z" }],
        })
      )
    );

    const result = await getPackageInfo("dart_exceptor");
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error("expected error result");
    expect(result.error.type).toBe("malformed");
  });

  it("returns a malformed error when no version entries have usable version/published fields", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/dart_exceptor`, () =>
        HttpResponse.json({
          name: "dart_exceptor",
          latest: { version: "1.1.2", published: "2026-07-01T00:00:00.000Z" },
          versions: [{ version: "1.1.2" }],
        })
      )
    );

    const result = await getPackageInfo("dart_exceptor");
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error("expected error result");
    expect(result.error.type).toBe("malformed");
  });
});

describe("getNameCompletion", () => {
  it("parses the package name list and sends Accept-Encoding: gzip", async () => {
    server.use(
      http.get(`${PUBDEV}/package-name-completion-data`, () => HttpResponse.json(nameCompletionFixture))
    );
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const result = await getNameCompletion();
    expect(result).toEqual({ ok: true, data: nameCompletionFixture.packages });

    const [, init] = fetchSpy.mock.calls[0];
    const headers = new Headers(init?.headers);
    expect(headers.get("Accept-Encoding")).toBe("gzip");
  });

  it("returns a malformed error when the packages field is missing", async () => {
    server.use(
      http.get(`${PUBDEV}/package-name-completion-data`, () => HttpResponse.json({ notPackages: [] }))
    );

    const result = await getNameCompletion();
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error("expected error result");
    expect(result.error.type).toBe("malformed");
  });

  it("returns a typed server-error result on 5xx", async () => {
    server.use(
      http.get(`${PUBDEV}/package-name-completion-data`, () => new HttpResponse(null, { status: 502 }))
    );

    const result = await getNameCompletion();
    expect(result).toEqual({ ok: false, error: { type: "server-error", status: 502 } });
  });
});

describe("getRawMetrics", () => {
  it("returns the exact unparsed JSON pub.dev served, extra fields included", async () => {
    const extra = { ...dartExceptorFixture, somePubDevFieldWeDontModel: 42 };
    server.use(http.get(`${PUBDEV}/packages/dart_exceptor/metrics`, () => HttpResponse.json(extra)));

    const result = await getRawMetrics("dart_exceptor");
    expect(result).toEqual({ ok: true, data: extra });
  });

  it("returns a typed not-found error on 404", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/does_not_exist/metrics`, () => new HttpResponse(null, { status: 404 }))
    );

    const result = await getRawMetrics("does_not_exist");
    expect(result).toEqual({ ok: false, error: { type: "not-found" } });
  });
});

describe("getRawPackageInfo", () => {
  it("returns the exact unparsed JSON pub.dev served", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/dart_exceptor`, () => HttpResponse.json(dartExceptorPackageFixture))
    );

    const result = await getRawPackageInfo("dart_exceptor");
    expect(result).toEqual({ ok: true, data: dartExceptorPackageFixture });
  });

  it("returns a typed not-found error on 404", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/does_not_exist`, () => new HttpResponse(null, { status: 404 }))
    );

    const result = await getRawPackageInfo("does_not_exist");
    expect(result).toEqual({ ok: false, error: { type: "not-found" } });
  });
});

describe("getPublisher", () => {
  it("parses a verified publisher (dio -> flutter.cn)", async () => {
    server.use(http.get(`${PUBDEV}/packages/dio/publisher`, () => HttpResponse.json(dioPublisherFixture)));

    const result = await getPublisher("dio");
    expect(result).toEqual({ ok: true, data: { publisherId: "flutter.cn" } });
  });

  it("parses an unverified package's null publisherId (dart_exceptor)", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/dart_exceptor/publisher`, () =>
        HttpResponse.json(dartExceptorPublisherFixture)
      )
    );

    const result = await getPublisher("dart_exceptor");
    expect(result).toEqual({ ok: true, data: { publisherId: null } });
  });

  it("returns a typed not-found error on 404", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/does_not_exist/publisher`, () => new HttpResponse(null, { status: 404 }))
    );

    const result = await getPublisher("does_not_exist");
    expect(result).toEqual({ ok: false, error: { type: "not-found" } });
  });

  it("returns a malformed error when publisherId is missing or the wrong type", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/dio/publisher`, () => HttpResponse.json({ publisherId: 42 }))
    );

    const result = await getPublisher("dio");
    expect(result.ok).toBe(false);
    if (result.ok) throw new Error("expected error result");
    expect(result.error.type).toBe("malformed");
  });
});
