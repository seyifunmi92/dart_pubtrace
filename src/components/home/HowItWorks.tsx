import Link from "next/link";
import { FadeIn } from "@/components/motion/FadeIn";

const STEPS = [
  {
    title: "Search a package",
    body: "Yours, or anyone else's. Any package published on pub.dev works.",
  },
  {
    title: "We call pub.dev's public API, live",
    body: "No database of record, every fetch happens at view time, server-side.",
  },
  {
    title: "You see the full 52-week story",
    body: "Not just the rolling 30 days pub.dev's own UI shows you.",
  },
];

export function HowItWorks() {
  return (
    <section className="mx-auto max-w-4xl px-4 pb-24 sm:px-6">
      <FadeIn>
        <h2 className="font-display text-center text-2xl font-semibold" style={{ color: "var(--text-primary)" }}>
          How it works
        </h2>
      </FadeIn>

      <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-3">
        {STEPS.map((step, i) => (
          <FadeIn key={step.title} delay={i * 0.1}>
            <div
              className="h-full rounded-xl border p-5"
              style={{ borderColor: "var(--border)", background: "var(--surface-raised)" }}
            >
              <div
                className="font-display flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold"
                style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}
              >
                {i + 1}
              </div>
              <p className="mt-3 font-medium" style={{ color: "var(--text-primary)" }}>
                {step.title}
              </p>
              <p className="mt-1 text-sm" style={{ color: "var(--text-secondary)" }}>
                {step.body}
              </p>
            </div>
          </FadeIn>
        ))}
      </div>

      <FadeIn delay={0.3}>
        <div className="mt-8 text-center">
          <Link href="/about" className="text-sm underline" style={{ color: "var(--accent)" }}>
            See how it works in detail →
          </Link>
        </div>
      </FadeIn>
    </section>
  );
}
