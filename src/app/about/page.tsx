import type { Metadata } from "next";
import Link from "next/link";
import { getMetrics } from "@/data/pubdev";
import { formatThousands, toCumulative } from "@/domain/compute";
import { MiniComparisonChart } from "@/components/MiniComparisonChart";
import { CumulativeChart } from "@/components/charts/CumulativeChart";
import { CopyButton } from "@/components/CopyButton";
import { PackageSearch } from "@/components/PackageSearch";

export const metadata: Metadata = {
  title: "How PubTrace works | PubTrace",
  description:
    "PubTrace sums pub.dev's 52 weeks of public download data, live, so you can see your whole year instead of a rolling 30-day count.",
};

const DIO_CURL_COMMAND = "curl https://pub.dev/api/packages/dio/metrics";

// A fabricated "new package launch" pattern: a viral spike 11 weeks ago that has
// since aged out of pub.dev's rolling 30-day window, with nothing before launch.
// Illustrative only, not a real package's data.
const ILLUSTRATIVE_WEEKLY_NEWEST_FIRST = [
  58, 62, 54, 60, 180, 220, 280, 350, 420, 600, 4200,
  ...new Array(41).fill(0),
];
const ILLUSTRATIVE_THIRTY_DAY = ILLUSTRATIVE_WEEKLY_NEWEST_FIRST.slice(0, 4).reduce((a, b) => a + b, 0);
const ILLUSTRATIVE_TWELVE_MONTH = ILLUSTRATIVE_WEEKLY_NEWEST_FIRST.reduce((a, b) => a + b, 0);

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="font-display text-xl font-semibold" style={{ color: "var(--text-primary)" }}>
        {title}
      </h2>
      <div className="mt-3 space-y-3 text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
        {children}
      </div>
    </section>
  );
}

function FaqItem({ question, children }: { question: string; children: React.ReactNode }) {
  return (
    <details className="rounded-lg border p-4" style={{ borderColor: "var(--border)" }}>
      <summary className="cursor-pointer font-medium" style={{ color: "var(--text-primary)" }}>
        {question}
      </summary>
      <div className="mt-2 text-sm" style={{ color: "var(--text-secondary)" }}>
        {children}
      </div>
    </details>
  );
}

export default async function AboutPage() {
  const dioResult = await getMetrics("dio");
  const dioWeekly = dioResult.ok ? dioResult.data.scorecard?.weeklyVersionDownloads : null;
  const dioCumulative = dioWeekly ? toCumulative(dioWeekly.totalWeeklyDownloads, dioWeekly.newestDate) : [];
  const dioTotal = dioCumulative.at(-1)?.cumulativeDownloads ?? null;
  const dioScore = dioResult.ok ? dioResult.data.score : null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl font-semibold tracking-tight" style={{ color: "var(--text-primary)" }}>
        What PubTrace does, and how
      </h1>

      <Section title="The problem, shown not told">
        <p>
          Here&apos;s an illustrative example of a common pattern: a package launches, gets a burst of
          attention, then settles into a quieter, steady rhythm. pub.dev&apos;s UI only shows a rolling
          30-day count. Once that launch spike ages out of the window, the number looks like it{" "}
          &quot;dropped&quot;. It didn&apos;t; the historical downloads still happened. Same package, two
          ways:
        </p>
        <MiniComparisonChart thirtyDayValue={ILLUSTRATIVE_THIRTY_DAY} twelveMonthValue={ILLUSTRATIVE_TWELVE_MONTH} />
        <p className="text-xs italic">Illustrative example, not a real package&apos;s data.</p>
      </Section>

      <Section title="What PubTrace does">
        <p>
          PubTrace fetches pub.dev&apos;s own public API, live, and sums the 52 weeks of download data it
          already publishes but doesn&apos;t surface in its UI. It shows you the whole year pub.dev is
          already tracking, not a new metric it invented.
        </p>
      </Section>

      <Section title="How it works: live, using dio">
        <ol className="list-decimal space-y-2 pl-5">
          <li>You search a package, say dio, the ecosystem&apos;s most recognizable HTTP client.</li>
          <li>
            PubTrace calls pub.dev&apos;s public API live; no caching layer hides where the numbers came
            from beyond a 1-hour refresh.
          </li>
          <li>It sums the 52 weekly values and charts them. This is that chart, right now:</li>
        </ol>

        {dioTotal !== null && dioScore ? (
          <div
            className="mt-4 rounded-xl border p-4 sm:p-6"
            style={{ borderColor: "var(--border)", background: "var(--surface-raised)" }}
          >
            <p className="font-display text-2xl font-semibold" style={{ color: "var(--accent)" }}>
              {formatThousands(dioTotal)} downloads
            </p>
            <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
              dio, past 12 months · {formatThousands(dioScore.likeCount)} likes · {dioScore.grantedPoints}/
              {dioScore.maxPoints} pub points
            </p>
            <div className="mt-4">
              <CumulativeChart points={dioCumulative} />
            </div>
          </div>
        ) : (
          <p className="rounded-md border px-3 py-2 text-xs" style={{ borderColor: "var(--warning)" }}>
            Couldn&apos;t load dio&apos;s live data right now. pub.dev may be briefly unreachable.
          </p>
        )}

        <div className="mt-4 flex items-start gap-2">
          <code
            className="flex-1 overflow-x-auto rounded-md border p-3 text-xs"
            style={{ borderColor: "var(--border)", background: "var(--surface-raised)" }}
          >
            {DIO_CURL_COMMAND}
          </code>
          <CopyButton text={DIO_CURL_COMMAND} />
        </div>
      </Section>

      <Section title="What it does NOT do">
        <ul className="list-disc space-y-1 pl-5">
          <li>No database of record. Nothing is stored between visits.</li>
          <li>No accounts, no signup, no tracking.</li>
          <li>
            No numbers older than 12 months. pub.dev&apos;s public API only exposes the trailing 52 weeks;
            anything before that genuinely isn&apos;t retrievable, by anyone, from this API.
          </li>
        </ul>
      </Section>

      <Section title="FAQ">
        <div className="space-y-3">
          <FaqItem question="Why did my pub.dev download count suddenly drop?">
            It almost certainly didn&apos;t. pub.dev&apos;s UI shows a rolling 30-day count. If you had a
            launch spike, it eventually ages out of that 30-day window and the number falls back to your
            steady-state rate. The historical downloads still happened.
          </FaqItem>
          <FaqItem question="Is this my all-time total?">
            No. It&apos;s your total for the past 12 months. pub.dev&apos;s public API only exposes 52
            trailing weeks of data, so that&apos;s the most PubTrace (or anyone) can honestly show. If your
            package is younger than 12 months, that total is also your lifetime total, and we say so.
          </FaqItem>
          <FaqItem question="How can I verify these numbers myself?">
            Every package page has a &quot;Verify these numbers yourself&quot; panel with the exact curl
            command, the raw JSON link, and the arithmetic. Run it yourself; you don&apos;t have to trust
            us.
          </FaqItem>
          <FaqItem question="Is this affiliated with Google?">
            No. PubTrace is an independent project and is not affiliated with Google or the Dart team.
            Flutter and Dart are trademarks of Google LLC.
          </FaqItem>
        </div>
      </Section>

      <Section title="Built by">
        <div
          className="rounded-xl border p-5"
          style={{ borderColor: "var(--border)", background: "var(--surface-raised)" }}
        >
          <p className="font-display font-semibold" style={{ color: "var(--text-primary)" }}>
            Oluwaseyi Fatunmole
          </p>
          <p className="mt-1 text-sm">
            Built by a Dart package author who watched his own download count &quot;vanish&quot;, and
            went digging.
          </p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <a
              href="https://oluwaseyifatunmole.dev"
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
              style={{ color: "var(--accent)" }}
            >
              oluwaseyifatunmole.dev
            </a>
            <a
              href="mailto:foluwaseyi.dev@gmail.com"
              className="underline"
              style={{ color: "var(--accent)" }}
            >
              Email
            </a>
            <a
              href="https://github.com/seyifunmi92"
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
              style={{ color: "var(--accent)" }}
            >
              GitHub
            </a>
          </div>
        </div>
      </Section>

      <section
        className="mt-16 rounded-2xl border p-8 text-center sm:p-10"
        style={{ borderColor: "var(--accent)", background: "var(--surface-raised)" }}
      >
        <h2 className="font-display text-2xl font-semibold" style={{ color: "var(--text-primary)" }}>
          Trace your package →
        </h2>
        <p className="mt-2 text-sm" style={{ color: "var(--text-secondary)" }}>
          See your whole year, not just the last 30 days.
        </p>
        <div className="mt-6 flex justify-center">
          <PackageSearch />
        </div>
        <Link
          href="/"
          className="mt-4 inline-block text-sm underline"
          style={{ color: "var(--accent)" }}
        >
          Or start from Home →
        </Link>
      </section>
    </div>
  );
}
