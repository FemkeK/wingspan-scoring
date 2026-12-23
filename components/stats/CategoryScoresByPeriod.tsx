"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { PeriodPicker } from "@/components/stats/PeriodPicker";
import type { ScoreCategoryDef } from "@/lib/constants/categories";
import {
  computeCategorySummaries,
  listPlayersByGames,
  rowsInPeriod,
  type CategorySummary,
  type StatsPeriod,
} from "@/lib/stats/aggregate";
import type { ScoreDetailRow } from "@/lib/types/domain";
import { cn } from "@/lib/utils/cn";

interface Props {
  rows: ScoreDetailRow[];
  categories: ScoreCategoryDef[];
  availableYears: number[];
  monthsByYear: Record<number, number[]>;
}

const METRICS = [
  { key: "high", label: "highest" },
  { key: "low", label: "lowest" },
  { key: "average", label: "averageScore" },
] as const;

type Metric = (typeof METRICS)[number]["key"];

const round = (value: number) => Math.round(value * 10) / 10;

export function CategoryScoresByPeriod({ rows, categories, availableYears, monthsByYear }: Props) {
  const t = useTranslations("stats");
  const tCategories = useTranslations("categories");
  const locale = useLocale();
  const router = useRouter();

  const [period, setPeriod] = useState<StatsPeriod>({ granularity: "all" });
  const [metric, setMetric] = useState<Metric>("high");

  const summaries = useMemo(
    () =>
      computeCategorySummaries(
        rows,
        categories.map((c) => c.key),
        period,
      ),
    [rows, categories, period],
  );
  const players = useMemo(() => listPlayersByGames(rowsInPeriod(rows, period)), [rows, period]);

  function label(key: CategorySummary["key"]) {
    if (key === "total") return tCategories("total");
    return tCategories(categories.find((c) => c.key === key)!.labelKey);
  }

  function formatDate(dateStr: string) {
    return new Intl.DateTimeFormat(locale, {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date(dateStr));
  }

  const nameCell = (key: CategorySummary["key"]) => (
    <td className={cn("px-3 py-2", key === "total" ? "font-semibold text-ink" : "text-ink-muted")}>
      {label(key)}
    </td>
  );

  return (
    <div>
      <PeriodPicker availableYears={availableYears} monthsByYear={monthsByYear} onChange={setPeriod} />

      <div className="mt-3 flex w-fit items-center gap-0.5 rounded-full border border-wood-300 bg-parchment p-0.5 text-xs font-medium">
        {METRICS.map((m) => (
          <button
            key={m.key}
            type="button"
            aria-pressed={metric === m.key}
            onClick={() => setMetric(m.key)}
            className={cn(
              "rounded-full px-3 py-1.5 transition-colors",
              metric === m.key ? "bg-forest-700 text-cream" : "text-ink-muted hover:text-ink",
            )}
          >
            {t(m.label)}
          </button>
        ))}
      </div>

      <div className="mt-4 overflow-x-auto rounded-lg border border-wood-300/50 bg-parchment shadow-sm">
        {summaries.length === 0 ? (
          <p className="p-4 text-sm text-ink-muted">{t("noDataForPeriod")}</p>
        ) : metric === "average" ? (
          <table className="min-w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-wood-300 text-ink-muted">
                <th className="px-3 py-2 text-left font-medium">{t("category")}</th>
                <th className="px-3 py-2 text-right font-medium">{t("everyone")}</th>
                {players.map((p) => (
                  <th key={p.id} className="px-3 py-2 text-right font-medium">
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-wood-300/40">
              {summaries.map((s) => (
                <tr key={s.key}>
                  {nameCell(s.key)}
                  <td className="px-3 py-2 text-right font-semibold text-gold-600">
                    {round(s.average)}
                  </td>
                  {players.map((p) => (
                    <td key={p.id} className="px-3 py-2 text-right text-ink">
                      {p.id in s.averageByPlayer ? round(s.averageByPlayer[p.id]) : "-"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="min-w-full border-collapse text-sm">
            <tbody className="divide-y divide-wood-300/40">
              {summaries.map((s) => {
                const record = s[metric];
                return (
                  <tr
                    key={s.key}
                    onClick={() => router.push(`/games/${record.gameId}`)}
                    className="cursor-pointer hover:bg-gold-200/20"
                  >
                    {nameCell(s.key)}
                    <td className="px-3 py-2 text-right font-semibold text-gold-600">
                      {record.value}
                    </td>
                    <td className="px-3 py-2 text-ink-muted">
                      {t("achievedBy", { name: record.playerName })} ·{" "}
                      {t("achievedOn", { date: formatDate(record.playedOn) })}
                      {record.times > 1 && ` (${t("times", { count: record.times })})`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
