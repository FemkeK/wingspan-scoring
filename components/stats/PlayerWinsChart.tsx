"use client";

import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { CHART_COLORS } from "@/lib/stats/chartColors";

interface Props {
  data: { name: string; wins: number }[];
}

export function PlayerWinsChart({ data }: Props) {
  const chartData = data.filter((d) => d.wins > 0);

  if (chartData.length === 0) {
    return null;
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={chartData}
            dataKey="wins"
            nameKey="name"
            innerRadius="50%"
            outerRadius="80%"
            paddingAngle={chartData.length > 1 ? 3 : 0}
            label={({ name, percent }) => `${name} ${Math.round((percent ?? 0) * 100)}%`}
          >
            {chartData.map((entry, index) => (
              <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            wrapperStyle={{ zIndex: 10 }}
            contentStyle={{
              backgroundColor: "var(--color-parchment)",
              opacity: 1,
              border: "1px solid var(--color-wood-300)",
              borderRadius: 8,
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12, color: "var(--color-ink-muted)" }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
