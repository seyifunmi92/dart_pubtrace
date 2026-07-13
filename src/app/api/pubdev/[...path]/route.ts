import { NextResponse } from "next/server";
import { getMetrics, getNameCompletion, getPackageInfo, getScore, type PubDevError } from "@/data/pubdev";

type ProxyRoute =
  | { kind: "name-completion" }
  | { kind: "package-info"; name: string }
  | { kind: "metrics"; name: string }
  | { kind: "score"; name: string };

/**
 * Whitelists exactly the pub.dev shapes this app proxies for client
 * components. Any other path (including traversal attempts) falls through
 * to null and is rejected with 404.
 */
export function matchProxyPath(segments: string[]): ProxyRoute | null {
  if (segments.length === 1 && segments[0] === "package-name-completion-data") {
    return { kind: "name-completion" };
  }
  if (segments[0] === "packages" && segments.length === 2 && segments[1]) {
    return { kind: "package-info", name: segments[1] };
  }
  if (segments[0] === "packages" && segments.length === 3 && segments[2] === "metrics" && segments[1]) {
    return { kind: "metrics", name: segments[1] };
  }
  if (segments[0] === "packages" && segments.length === 3 && segments[2] === "score" && segments[1]) {
    return { kind: "score", name: segments[1] };
  }
  return null;
}

function statusForError(error: PubDevError): number {
  switch (error.type) {
    case "not-found":
      return 404;
    case "server-error":
      return error.status;
    case "network-error":
    case "malformed":
      return 502;
  }
}

const CACHE_HEADERS = { "Cache-Control": "public, max-age=3600" };

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  const route = matchProxyPath(path);

  if (!route) {
    return NextResponse.json({ error: "not-found" }, { status: 404 });
  }

  const result = await (route.kind === "name-completion"
    ? getNameCompletion()
    : route.kind === "package-info"
      ? getPackageInfo(route.name)
      : route.kind === "metrics"
        ? getMetrics(route.name)
        : getScore(route.name));

  if (!result.ok) {
    return NextResponse.json({ error: result.error.type }, { status: statusForError(result.error) });
  }

  const data = route.kind === "name-completion" ? { packages: result.data } : result.data;
  return NextResponse.json(data, { headers: CACHE_HEADERS });
}
