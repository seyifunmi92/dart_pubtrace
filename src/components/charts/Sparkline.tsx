"use client";

import { Line, LineChart, ResponsiveContainer } from "recharts";
import { useThemeColors } from "./useThemeColors";

export function Sparkline({ values }: { values: number[] }) {
  const colors = useThemeColors();
  const data = values.map((value, i) => ({ i, value }));

  return (
    <div className="h-8 w-20">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <Line
            type="monotone"
            dataKey="value"
            stroke={colors["--chart-gradient-from"]}
            strokeWidth={1.5}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
