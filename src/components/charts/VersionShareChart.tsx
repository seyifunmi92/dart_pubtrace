"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { VersionRangeWeekly } from "@/domain/types";
import { formatThousands, prettyVersionRange, toVersionSeries, versionShare } from "@/domain/compute";
import { useThemeColors } from "./useThemeColors";

const PALETTE_KEYS = ["--version-1", "--version-2", "--version-3", "--version-4", "--version-5"] as const;

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function VersionShareChart({
  ranges,
  totalWeeklyDownloads,
  newestDate,
}: {
  ranges: VersionRangeWeekly[];
  totalWeeklyDownloads: number[];
  newestDate: string;
}) {
  const colors = useThemeColors();
  const series = toVersionSeries(ranges, newestDate);
  const shares = versionShare(ranges, totalWeeklyDownloads);

  if (series.length === 0 || shares.length === 0) return null;

  const topShare = shares.reduce((max, entry) => (entry.currentWeekShare > max.currentWeekShare ? entry : max));

  return (
    <div>
      <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
        {Math.round(topShare.currentWeekShare * 100)}% of installs this week are on{" "}
        <strong style={{ color: "var(--text-primary)" }}>{prettyVersionRange(topShare.versionRange)}</strong>.
      </p>

      <div className="mt-4 h-56 w-full sm:h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={series.map((point) => ({ date: point.date, ...point.values }))}>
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
              formatter={(value, name) => [formatThousands(Number(value)), prettyVersionRange(String(name))]}
              labelFormatter={(label) => formatShortDate(String(label))}
              contentStyle={{
                background: colors["--surface-raised"],
                borderColor: colors["--border"],
                color: colors["--text-secondary"],
                fontSize: 12,
              }}
            />
            {shares.map((share, i) => (
              <Bar
                key={share.versionRange}
                dataKey={share.versionRange}
                stackId="versions"
                fill={colors[PALETTE_KEYS[i % PALETTE_KEYS.length]]}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs" style={{ color: "var(--text-secondary)" }}>
        {shares.map((share, i) => (
          <span key={share.versionRange} className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ background: colors[PALETTE_KEYS[i % PALETTE_KEYS.length]] }}
            />
            {prettyVersionRange(share.versionRange)} · {Math.round(share.totalShare * 100)}%
          </span>
        ))}
      </div>
    </div>
  );
}
