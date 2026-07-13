import Link from "next/link";

export default function PackageNotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
      <h1 className="text-2xl font-semibold" style={{ color: "var(--text-primary)" }}>
        Package not found on pub.dev
      </h1>
      <p className="mt-3" style={{ color: "var(--text-secondary)" }}>
        We couldn&apos;t find that package name on pub.dev. Check the spelling, or head back and search
        again.
      </p>
      <Link
        href="/"
        className="mt-6 inline-block rounded-md px-4 py-2 text-sm font-medium"
        style={{ background: "var(--accent)", color: "var(--accent-foreground)" }}
      >
        Back to search
      </Link>
    </div>
  );
}
