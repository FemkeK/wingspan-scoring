"use client";

import { useMemo, useState } from "react";
import { computeWinCounts, rowsInPeriod, type StatsPeriod } from "@/lib/stats/aggregate";
import type { ScoreDetailRow } from "@/lib/types/domain";
import { PlayerWinsChart } from "@/components/stats/PlayerWinsChart";
import { PeriodPicker } from "@/components/stats/PeriodPicker";

interface Props {
  rows: ScoreDetailRow[];
  availableYears: number[];
  monthsByYear: Record<number, number[]>;
}

export function PlayerWinsByPeriod({ rows, availableYears, monthsByYear }: Props) {
  const [period, setPeriod] = useState<StatsPeriod>({ granularity: "all" });

  const winsData = useMemo(() => {
    const periodRows = rowsInPeriod(rows, period);
    const winCounts = computeWinCounts(periodRows);
    const namesByPlayer = new Map<string, string>();
    for (const row of periodRows) {
      namesByPlayer.set(row.playerId, row.playerName);
    }
    return Array.from(namesByPlayer.entries()).map(([playerId, name]) => ({
      name,
      wins: winCounts.get(playerId) ?? 0,
    }));
  }, [rows, period]);

  return (
    <div>
      <PeriodPicker availableYears={availableYears} monthsByYear={monthsByYear} onChange={setPeriod} />
      <div className="mt-4">
        <PlayerWinsChart data={winsData} />
      </div>
    </div>
  );
}
