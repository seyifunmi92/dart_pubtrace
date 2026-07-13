export function Footer() {
  return (
    <footer className="border-t" style={{ borderColor: "var(--border)" }}>
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
          PubTrace is not affiliated with Google or the Dart team. Flutter and Dart are trademarks of
          Google LLC. All data is fetched live from the public pub.dev API.
        </p>
        <p className="mt-2 text-xs" style={{ color: "var(--text-secondary)" }}>
          Built by{" "}
          <a
            href="https://oluwaseyifatunmole.dev"
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
            style={{ color: "var(--accent)" }}
          >
            Oluwaseyi Fatunmole
          </a>
          {" · "}
          <a
            href="mailto:foluwaseyi.dev@gmail.com"
            className="underline"
            style={{ color: "var(--accent)" }}
          >
            Email
          </a>
          {" · "}
          <a
            href="https://github.com/seyifunmi92"
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
            style={{ color: "var(--accent)" }}
          >
            GitHub
          </a>
        </p>
      </div>
    </footer>
  );
}
