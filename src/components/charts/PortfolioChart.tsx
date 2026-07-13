"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { PortfolioSeriesInput } from "@/domain/types";
import { formatThousands, toPortfolioSeries } from "@/domain/compute";
import { useThemeColors } from "./useThemeColors";

const PALETTE_KEYS = ["--version-1", "--version-2", "--version-3", "--version-4", "--version-5"] as const;

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function PortfolioChart({ packages }: { packages: PortfolioSeriesInput[] }) {
  const colors = useThemeColors();
  const series = toPortfolioSeries(packages);

  if (series.length === 0) return null;

  return (
    <div className="h-64 w-full sm:h-80">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={series.map((point) => ({ date: point.date, ...point.values }))}>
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
          <Tooltip
            formatter={(value, name) => [formatThousands(Number(value)), String(name)]}
            labelFormatter={(label) => formatShortDate(String(label))}
            contentStyle={{
              background: colors["--surface-raised"],
              borderColor: colors["--border"],
              color: colors["--text-secondary"],
              fontSize: 12,
            }}
          />
          {packages.map((pkg, i) => (
            <Area
              key={pkg.name}
              type="monotone"
              dataKey={pkg.name}
              stackId="portfolio"
              stroke={colors[PALETTE_KEYS[i % PALETTE_KEYS.length]]}
              fill={colors[PALETTE_KEYS[i % PALETTE_KEYS.length]]}
              fillOpacity={0.4}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
