"use client";

import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { computeCategoryTrend } from "@/lib/stats/aggregate";
import { CHART_COLORS } from "@/lib/stats/chartColors";
import type { ScoreCategoryDef } from "@/lib/constants/categories";
import type { ScoreDetailRow } from "@/lib/types/domain";
import { cn } from "@/lib/utils/cn";

interface Props {
  rows: ScoreDetailRow[];
  categories: ScoreCategoryDef[];
}

type Granularity = "year" | "month";

export function CategoryTrendChart({ rows, categories }: Props) {
  const t = useTranslations("stats");
  const tCategories = useTranslations("categories");
  const locale = useLocale();
  const [granularity, setGranularity] = useState<Granularity>("month");

  const points = useMemo(
    () =>
      computeCategoryTrend(
        rows,
        categories.map((c) => c.key),
        granularity,
      ),
    [rows, categories, granularity],
  );

  function formatLabel(year: number, month?: number) {
    if (month === undefined) return `${year}`;
    return new Intl.DateTimeFormat(locale, { year: "numeric", month: "short" }).format(
      new Date(year, month - 1, 1),
    );
  }

  const chartData = points.map((p) => ({
    label: formatLabel(p.year, p.month),
    ...p.values,
  }));

  return (
    <div>
      <div className="flex w-fit items-center gap-0.5 rounded-full border border-wood-300 bg-parchment p-0.5 text-xs font-medium">
        {(["year", "month"] as Granularity[]).map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGranularity(g)}
            className={cn(
              "rounded-full px-3 py-1.5 transition-colors",
              granularity === g ? "bg-forest-700 text-cream" : "text-ink-muted hover:text-ink",
            )}
          >
            {g === "year" ? t("byYear") : t("byMonth")}
          </button>
        ))}
      </div>

      {chartData.length < 2 ? (
        <p className="mt-4 text-sm text-ink-muted">{t("notEnoughTrendData")}</p>
      ) : (
        <div className="mt-4 h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-wood-300)" />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: "var(--color-ink-muted)" }} />
              <YAxis tick={{ fontSize: 12, fill: "var(--color-ink-muted)" }} />
              <Tooltip
                wrapperStyle={{ zIndex: 10 }}
                formatter={(value) =>
                  typeof value === "number" ? Math.round(value * 10) / 10 : value
                }
                contentStyle={{
                  backgroundColor: "var(--color-parchment)",
                  opacity: 1,
                  border: "1px solid var(--color-wood-300)",
                  borderRadius: 8,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12, color: "var(--color-ink-muted)" }} />
              {categories.map((cat, i) => (
                <Line
                  key={cat.key}
                  type="monotone"
                  dataKey={cat.key}
                  name={tCategories(cat.labelKey)}
                  stroke={CHART_COLORS[i % CHART_COLORS.length]}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  connectNulls={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
