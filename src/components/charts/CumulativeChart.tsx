"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CumulativePoint } from "@/domain/types";
import { formatThousands } from "@/domain/compute";
import { useThemeColors } from "./useThemeColors";

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function CumulativeTooltip({
  active,
  payload,
  colors,
}: {
  active?: boolean;
  payload?: { payload: CumulativePoint }[];
  colors: { "--surface-raised": string; "--border": string; "--text-secondary": string };
}) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div
      className="rounded-lg border px-3 py-2 text-xs shadow-sm"
      style={{
        background: colors["--surface-raised"],
        borderColor: colors["--border"],
        color: colors["--text-secondary"],
      }}
    >
      <div>{formatShortDate(point.date)}</div>
      <div className="mt-1 font-semibold" style={{ color: "inherit" }}>
        {formatThousands(point.cumulativeDownloads)} total
      </div>
      <div>{formatThousands(point.weeklyDownloads)} that week</div>
    </div>
  );
}

export function CumulativeChart({ points }: { points: CumulativePoint[] }) {
  const colors = useThemeColors();

  return (
    <div className="h-64 w-full sm:h-80">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="cumulativeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={colors["--chart-gradient-from"]} stopOpacity={0.35} />
              <stop offset="100%" stopColor={colors["--chart-gradient-to"]} stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="cumulativeStroke" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor={colors["--chart-gradient-from"]} />
              <stop offset="100%" stopColor={colors["--chart-gradient-to"]} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={colors["--border"]} strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={formatShortDate}
            stroke={colors["--text-secondary"]}
            tick={{ fill: colors["--text-secondary"], fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: colors["--border"] }}
            minTickGap={40}
          />
          <YAxis
            tickFormatter={formatThousands}
            stroke={colors["--text-secondary"]}
            tick={{ fill: colors["--text-secondary"], fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            width={56}
          />
          <Tooltip content={<CumulativeTooltip colors={colors} />} />
          <Area
            type="monotone"
            dataKey="cumulativeDownloads"
            stroke="url(#cumulativeStroke)"
            strokeWidth={2}
            fill="url(#cumulativeFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
