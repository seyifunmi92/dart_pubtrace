export function AuroraBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div
        className="animate-aurora-a absolute -left-1/4 -top-1/3 h-[60vh] w-[60vh] rounded-full opacity-40 blur-3xl"
        style={{
          background: "radial-gradient(circle, var(--chart-gradient-from) 0%, transparent 70%)",
        }}
      />
      <div
        className="animate-aurora-b absolute -right-1/4 top-0 h-[55vh] w-[55vh] rounded-full opacity-30 blur-3xl"
        style={{
          background: "radial-gradient(circle, var(--chart-gradient-to) 0%, transparent 70%)",
        }}
      />
      <div
        className="animate-aurora-a-reverse absolute bottom-0 left-1/3 h-[45vh] w-[45vh] rounded-full opacity-25 blur-3xl"
        style={{ background: "radial-gradient(circle, var(--version-3) 0%, transparent 70%)" }}
      />
    </div>
  );
}
