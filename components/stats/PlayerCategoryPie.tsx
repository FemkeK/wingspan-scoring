"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { PlayerBreakdownRow } from "@/lib/stats/aggregate";
import type { ScoreCategoryDef } from "@/lib/constants/categories";
import { CHART_COLORS } from "@/lib/stats/chartColors";
import { cn } from "@/lib/utils/cn";

interface Props {
  breakdown: PlayerBreakdownRow[];
  categories: ScoreCategoryDef[];
}

type Metric = "high" | "low" | "average";

export function PlayerCategoryPie({ breakdown, categories }: Props) {
  const t = useTranslations("players");
  const tCategories = useTranslations("categories");
  const [metric, setMetric] = useState<Metric>("average");

  const rows = breakdown.filter((b) => b.key !== "total" && b.sampleSize > 0);
  if (rows.length === 0) {
    return null;
  }

  const data = rows
    .map((b) => {
      const cat = categories.find((c) => c.key === b.key);
      return {
        name: cat ? tCategories(cat.labelKey) : b.key,
        value: Math.round(b[metric] * 10) / 10,
      };
    })
    .filter((d) => d.value > 0);

  return (
    <div>
      <div className="flex w-fit items-center gap-0.5 rounded-full border border-wood-300 bg-cream p-0.5 text-xs font-medium">
        {(["high", "low", "average"] as Metric[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMetric(m)}
            className={cn(
              "rounded-full px-2.5 py-1 transition-colors",
              metric === m ? "bg-forest-700 text-cream" : "text-ink-muted hover:text-ink",
            )}
          >
            {t(m)}
          </button>
        ))}
      </div>

      {data.length === 0 ? (
        <p className="mt-2 text-sm text-ink-muted">{t("noGamesYet")}</p>
      ) : (
        <div className="mt-2 h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                innerRadius="40%"
                outerRadius="75%"
                paddingAngle={2}
              >
                {data.map((entry, index) => (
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
              <Legend wrapperStyle={{ fontSize: 11, color: "var(--color-ink-muted)" }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
