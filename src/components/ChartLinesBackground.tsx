export function ChartLinesBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <svg
        width="200%"
        height="100%"
        viewBox="0 0 2400 600"
        preserveAspectRatio="none"
        className="animate-chart-lines absolute inset-y-0 left-0 opacity-[0.08]"
      >
        <path
          d="M0 400 L100 380 L200 420 L300 320 L400 350 L500 260 L600 300 L700 200 L800 240 L900 150 L1000 190 L1100 100 L1200 140 L1300 380 L1400 360 L1500 400 L1600 320 L1700 350 L1800 260 L1900 300 L2000 200 L2100 240 L2200 150 L2300 190 L2400 100"
          stroke="var(--chart-gradient-from)"
          strokeWidth="3"
          fill="none"
        />
        <path
          d="M0 500 L120 480 L240 500 L360 460 L480 470 L600 420 L720 440 L840 380 L960 400 L1080 340 L1200 360 L1320 500 L1440 480 L1560 500 L1680 460 L1800 470 L1920 420 L2040 440 L2160 380 L2280 400 L2400 340"
          stroke="var(--chart-gradient-to)"
          strokeWidth="3"
          fill="none"
        />
      </svg>
    </div>
  );
}
