import Link from "next/link";
import { AuroraBackground } from "@/components/AuroraBackground";
import { ChartLinesBackground } from "@/components/ChartLinesBackground";
import { PackageSearch } from "@/components/PackageSearch";
import { FadeIn } from "@/components/motion/FadeIn";

const EXAMPLE_PACKAGES = ["dio", "riverpod", "flutter_bloc", "dart_exceptor"];

export function Hero() {
  return (
    <section className="relative flex min-h-[90vh] flex-col items-center justify-center overflow-hidden px-4 py-24 text-center sm:px-6">
      <AuroraBackground />
      <ChartLinesBackground />

      <div className="relative z-10 mx-auto max-w-3xl">
        <FadeIn>
          <h1 className="font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl md:text-6xl">
            <span style={{ color: "var(--text-primary)" }}>pub.dev shows you 30 days.</span>
            <br />
            <span className="gradient-text">See your whole year.</span>
          </h1>
        </FadeIn>

        <FadeIn delay={0.08}>
          <p className="mx-auto mt-5 max-w-xl text-lg" style={{ color: "var(--text-secondary)" }}>
            Your downloads didn&apos;t drop; the window moved.
          </p>
        </FadeIn>

        <FadeIn delay={0.16}>
          <div className="mt-10 flex justify-center">
            <PackageSearch size="hero" autoFocus />
          </div>
        </FadeIn>

        <FadeIn delay={0.22}>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <span className="text-sm" style={{ color: "var(--text-secondary)" }}>
              Try:
            </span>
            {EXAMPLE_PACKAGES.map((name) => (
              <Link
                key={name}
                href={`/packages/${name}`}
                className="rounded-full border px-3 py-1 text-sm backdrop-blur-sm transition-colors"
                style={{
                  borderColor: "color-mix(in srgb, var(--border) 70%, transparent)",
                  background: "color-mix(in srgb, var(--surface-raised) 60%, transparent)",
                  color: "var(--text-primary)",
                }}
              >
                {name}
              </Link>
            ))}
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
