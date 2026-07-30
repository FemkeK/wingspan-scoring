"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { StatsPeriod } from "@/lib/stats/aggregate";
import { cn } from "@/lib/utils/cn";

interface Props {
  availableYears: number[];
  monthsByYear: Record<number, number[]>;
  onChange: (period: StatsPeriod) => void;
}

type Granularity = "all" | "year" | "month";

export function PeriodPicker({ availableYears, monthsByYear, onChange }: Props) {
  const t = useTranslations("stats");
  const locale = useLocale();

  const [granularity, setGranularity] = useState<Granularity>("all");
  const [year, setYear] = useState<number | undefined>(availableYears[0]);
  const [month, setMonth] = useState<number | undefined>(
    availableYears[0] ? monthsByYear[availableYears[0]]?.[0] : undefined,
  );

  function emit(g: Granularity, y: number | undefined, m: number | undefined) {
    if (g === "year" && y !== undefined) onChange({ granularity: "year", year: y });
    else if (g === "month" && y !== undefined && m !== undefined) {
      onChange({ granularity: "month", year: y, month: m });
    } else {
      onChange({ granularity: "all" });
    }
  }

  function handleGranularityChange(g: Granularity) {
    setGranularity(g);
    emit(g, year, month);
  }

  function handleYearChange(newYear: number) {
    setYear(newYear);
    const firstMonth = (monthsByYear[newYear] ?? [])[0];
    setMonth(firstMonth);
    emit(granularity, newYear, firstMonth);
  }

  function handleMonthChange(newMonth: number) {
    setMonth(newMonth);
    emit(granularity, year, newMonth);
  }

  function monthLabel(m: number) {
    return new Intl.DateTimeFormat(locale, { month: "long" }).format(new Date(2000, m - 1, 1));
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-0.5 rounded-full border border-wood-300 bg-parchment p-0.5 text-xs font-medium">
        {(["all", "year", "month"] as Granularity[]).map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => handleGranularityChange(g)}
            className={cn(
              "rounded-full px-3 py-1.5 transition-colors",
              granularity === g ? "bg-forest-700 text-cream" : "text-ink-muted hover:text-ink",
            )}
          >
            {g === "all" ? t("allTime") : g === "year" ? t("byYear") : t("byMonth")}
          </button>
        ))}
      </div>

      {granularity !== "all" && year !== undefined && (
        <select
          value={year}
          onChange={(e) => handleYearChange(Number(e.target.value))}
          className="rounded-md border border-wood-300 bg-cream px-2 py-1.5 text-sm text-ink"
        >
          {availableYears.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
      )}

      {granularity === "month" && year !== undefined && (
        <select
          value={month}
          onChange={(e) => handleMonthChange(Number(e.target.value))}
          className="rounded-md border border-wood-300 bg-cream px-2 py-1.5 text-sm text-ink"
        >
          {(monthsByYear[year] ?? []).map((m) => (
            <option key={m} value={m}>
              {monthLabel(m)}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
