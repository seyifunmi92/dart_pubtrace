import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { server } from "../msw/server";
import { GET, matchProxyPath } from "@/app/api/pubdev/[...path]/route";
import dartExceptorFixture from "../fixtures/dart_exceptor.json";
import dartExceptorScoreFixture from "../fixtures/dart_exceptor.score.json";
import dartExceptorPackageFixture from "../fixtures/dart_exceptor.package.json";
import nameCompletionFixture from "../fixtures/name-completion.json";

const PUBDEV = "https://pub.dev/api";

function callRoute(path: string[]) {
  return GET(new Request("http://localhost/api/pubdev/" + path.join("/")), {
    params: Promise.resolve({ path }),
  });
}

describe("matchProxyPath", () => {
  it("matches the four whitelisted shapes", () => {
    expect(matchProxyPath(["package-name-completion-data"])).toEqual({ kind: "name-completion" });
    expect(matchProxyPath(["packages", "dio"])).toEqual({ kind: "package-info", name: "dio" });
    expect(matchProxyPath(["packages", "dio", "metrics"])).toEqual({ kind: "metrics", name: "dio" });
    expect(matchProxyPath(["packages", "dio", "score"])).toEqual({ kind: "score", name: "dio" });
  });

  it("rejects anything else, including traversal-shaped and malformed paths", () => {
    expect(matchProxyPath([])).toBeNull();
    expect(matchProxyPath(["..", "etc", "passwd"])).toBeNull();
    expect(matchProxyPath(["packages"])).toBeNull();
    expect(matchProxyPath(["packages", "dio", "unknown"])).toBeNull();
    expect(matchProxyPath(["packages", "", "metrics"])).toBeNull();
    expect(matchProxyPath(["something-else"])).toBeNull();
  });
});

describe("GET /api/pubdev/[...path]", () => {
  it("proxies package-name-completion-data with correct JSON and cache headers", async () => {
    server.use(
      http.get(`${PUBDEV}/package-name-completion-data`, () => HttpResponse.json(nameCompletionFixture))
    );

    const res = await callRoute(["package-name-completion-data"]);
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("public, max-age=3600");
    expect(await res.json()).toEqual({ packages: nameCompletionFixture.packages });
  });

  it("proxies package info", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/dart_exceptor`, () => HttpResponse.json(dartExceptorPackageFixture))
    );

    const res = await callRoute(["packages", "dart_exceptor"]);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.latestVersion).toBe("1.1.2");
  });

  it("proxies metrics", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/dart_exceptor/metrics`, () => HttpResponse.json(dartExceptorFixture))
    );

    const res = await callRoute(["packages", "dart_exceptor", "metrics"]);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.score.downloadCount30Days).toBe(55);
  });

  it("proxies score", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/dart_exceptor/score`, () => HttpResponse.json(dartExceptorScoreFixture))
    );

    const res = await callRoute(["packages", "dart_exceptor", "score"]);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(dartExceptorScoreFixture);
  });

  it("maps a 404 from pub.dev to a clean JSON 404", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/does_not_exist/metrics`, () => new HttpResponse(null, { status: 404 }))
    );

    const res = await callRoute(["packages", "does_not_exist", "metrics"]);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "not-found" });
  });

  it("maps a 5xx from pub.dev to a clean JSON error with the same status", async () => {
    server.use(
      http.get(`${PUBDEV}/packages/dart_exceptor/metrics`, () => new HttpResponse(null, { status: 503 }))
    );

    const res = await callRoute(["packages", "dart_exceptor", "metrics"]);
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "server-error" });
  });

  it("rejects any non-whitelisted path with a clean 404, not a passthrough proxy", async () => {
    const res = await callRoute(["..", "etc", "passwd"]);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "not-found" });
  });
});
