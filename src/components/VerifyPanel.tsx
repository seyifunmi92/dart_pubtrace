import { formatThousands } from "@/domain/compute";
import { CopyButton } from "@/components/CopyButton";

export function VerifyPanel({
  packageName,
  weeklyDownloadsNewestFirst,
  newestDate,
  total,
  fetchedAt,
}: {
  packageName: string;
  weeklyDownloadsNewestFirst: number[];
  newestDate: string;
  total: number;
  fetchedAt: string;
}) {
  const metricsUrl = `https://pub.dev/api/packages/${encodeURIComponent(packageName)}/metrics`;
  const curlCommand = `curl -H "User-Agent: pubtrace.dev/1.0 (contact: hello@pubtrace.dev)" ${metricsUrl}`;
  const arithmetic = weeklyDownloadsNewestFirst.slice().reverse().join(" + ");

  return (
    <details className="mt-8 rounded-xl border p-4 sm:p-6" style={{ borderColor: "var(--border)" }}>
      <summary
        className="cursor-pointer text-sm font-medium"
        style={{ color: "var(--text-primary)" }}
      >
        Verify these numbers yourself
      </summary>

      <div className="mt-4 space-y-4 text-sm" style={{ color: "var(--text-secondary)" }}>
        <p>
          Every number on this page comes straight from pub.dev&apos;s public API. Run this yourself,
          right now, to reproduce it:
        </p>

        <div className="flex items-start gap-2">
          <code
            className="flex-1 overflow-x-auto rounded-md border p-3 font-mono text-xs"
            style={{ borderColor: "var(--border)", background: "var(--surface)" }}
          >
            {curlCommand}
          </code>
          <CopyButton text={curlCommand} />
        </div>

        <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase tracking-wide">Anchored at (newestDate)</dt>
            <dd style={{ color: "var(--text-primary)" }}>{new Date(newestDate).toUTCString()}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide">Fetched at</dt>
            <dd style={{ color: "var(--text-primary)" }}>{new Date(fetchedAt).toUTCString()}</dd>
          </div>
        </dl>

        <div>
          <p className="text-xs uppercase tracking-wide">The arithmetic</p>
          <code
            className="mt-1 block max-h-32 overflow-y-auto rounded-md border p-3 font-mono text-xs leading-relaxed"
            style={{ borderColor: "var(--border)", background: "var(--surface)" }}
          >
            {arithmetic} = {formatThousands(total)}
          </code>
          <p className="mt-1 text-xs">
            Sum of all 52 entries in <code>totalWeeklyDownloads</code>, oldest to newest.
          </p>
        </div>

        <a
          href={metricsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block text-sm underline"
          style={{ color: "var(--accent)" }}
        >
          View raw JSON on pub.dev ↗
        </a>
      </div>
    </details>
  );
}
