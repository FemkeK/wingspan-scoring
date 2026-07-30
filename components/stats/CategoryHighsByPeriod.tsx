"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import {
  computeCategoryHighsForPeriod,
  computeTotalHighForPeriod,
  type StatsPeriod,
} from "@/lib/stats/aggregate";
import type { ScoreCategoryDef } from "@/lib/constants/categories";
import type { ScoreDetailRow } from "@/lib/types/domain";
import { PeriodPicker } from "@/components/stats/PeriodPicker";
import { cn } from "@/lib/utils/cn";

interface Props {
  rows: ScoreDetailRow[];
  categories: ScoreCategoryDef[];
  availableYears: number[];
  monthsByYear: Record<number, number[]>;
}

export function CategoryHighsByPeriod({
  rows,
  categories,
  availableYears,
  monthsByYear,
}: Props) {
  const t = useTranslations("stats");
  const tCategories = useTranslations("categories");
  const locale = useLocale();
  const router = useRouter();

  const [period, setPeriod] = useState<StatsPeriod>({ granularity: "all" });

  const highs = useMemo(
    () =>
      computeCategoryHighsForPeriod(
        rows,
        categories.map((c) => c.key),
        period,
      ).filter((h) => h.sampleSize > 0),
    [rows, categories, period],
  );

  const totalHigh = useMemo(() => computeTotalHighForPeriod(rows, period), [rows, period]);

  function formatDate(dateStr: string) {
    return new Intl.DateTimeFormat(locale, {
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date(dateStr));
  }

  function goToGame(gameId: string | null) {
    if (gameId) router.push(`/games/${gameId}`);
  }

  return (
    <div>
      <PeriodPicker availableYears={availableYears} monthsByYear={monthsByYear} onChange={setPeriod} />

      <div className="mt-4 overflow-x-auto rounded-lg border border-wood-300/50 bg-parchment shadow-sm">
        {totalHigh.sampleSize === 0 ? (
          <p className="p-4 text-sm text-ink-muted">{t("noDataForPeriod")}</p>
        ) : (
          <table className="min-w-full border-collapse text-sm">
            <tbody className="divide-y divide-wood-300/40">
              <tr
                onClick={() => goToGame(totalHigh.gameId)}
                className={cn(totalHigh.gameId && "cursor-pointer hover:bg-gold-200/20")}
              >
                <td className="px-3 py-2 font-semibold text-ink">{tCategories("total")}</td>
                <td className="px-3 py-2 text-right font-semibold text-gold-600">
                  {totalHigh.high}
                </td>
                <td className="px-3 py-2 text-ink-muted">
                  {totalHigh.playerName && t("achievedBy", { name: totalHigh.playerName })}
                  {totalHigh.playedOn &&
                    ` · ${t("achievedOn", { date: formatDate(totalHigh.playedOn) })}`}
                </td>
              </tr>
              {highs.map((h) => {
                const cat = categories.find((c) => c.key === h.key);
                return (
                  <tr
                    key={h.key}
                    onClick={() => goToGame(h.gameId)}
                    className={cn(h.gameId && "cursor-pointer hover:bg-gold-200/20")}
                  >
                    <td className="px-3 py-2 text-ink-muted">
                      {cat ? tCategories(cat.labelKey) : h.key}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold text-gold-600">{h.high}</td>
                    <td className="px-3 py-2 text-ink-muted">
                      {h.playerName && t("achievedBy", { name: h.playerName })}
                      {h.playedOn && ` · ${t("achievedOn", { date: formatDate(h.playedOn) })}`}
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
