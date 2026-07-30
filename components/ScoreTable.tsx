"use client";

import { useTranslations } from "next-intl";
import type { ScoreCategoryDef } from "@/lib/constants/categories";
import type { ScoreCategoryKey, ScoreValues } from "@/lib/types/domain";
import { Input } from "@/components/ui/Input";
import { cn } from "@/lib/utils/cn";

interface ScoreTableProps {
  categories: ScoreCategoryDef[];
  players: { id: string; name: string }[];
  values: Record<string, ScoreValues>;
  editable?: boolean;
  onChange?: (playerId: string, key: ScoreCategoryKey, value: number | undefined) => void;
  totals?: Record<string, number>;
}

export function ScoreTable({
  categories,
  players,
  values,
  editable = false,
  onChange,
  totals,
}: ScoreTableProps) {
  const t = useTranslations("categories");

  if (players.length === 0) {
    return null;
  }

  function computedTotal(playerId: string) {
    if (totals) return totals[playerId] ?? 0;
    const playerValues = values[playerId] ?? {};
    return categories.reduce((sum, cat) => sum + (playerValues[cat.key] ?? 0), 0);
  }

  const playerTotals = Object.fromEntries(players.map((p) => [p.id, computedTotal(p.id)]));
  const maxTotal = Math.max(...Object.values(playerTotals));

  return (
    <div className="rounded-lg border border-wood-300/50 bg-cream p-4 shadow-sm">
      <div className="-mx-4 overflow-x-auto px-4">
        <table className="min-w-full border-collapse text-xs sm:text-sm">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 border-b border-wood-300 bg-cream px-2 py-2 text-left font-medium text-ink-muted sm:px-3" />
              {players.map((player) => (
                <th
                  key={player.id}
                  className="border-b border-wood-300 px-2 py-2 text-left font-medium text-ink sm:px-3"
                >
                  {player.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {categories.map((cat) => (
              <tr key={cat.key}>
                <td className="sticky left-0 z-10 whitespace-nowrap bg-cream px-2 py-1.5 text-ink-muted shadow-[2px_0_4px_rgba(43,36,32,0.06)] sm:px-3 sm:py-2">
                  {t(cat.labelKey)}
                </td>
                {players.map((player) => {
                  const value = values[player.id]?.[cat.key];
                  return (
                    <td key={player.id} className="px-2 py-1.5 sm:px-3 sm:py-2">
                      {editable ? (
                        <Input
                          type="number"
                          min={0}
                          max={999}
                          value={value ?? ""}
                          onChange={(e) =>
                            onChange?.(
                              player.id,
                              cat.key,
                              e.target.value === "" ? undefined : Number(e.target.value),
                            )
                          }
                          className="h-10 w-14 min-h-0 px-2 py-1 text-center sm:w-16"
                        />
                      ) : (
                        <span className="text-ink">{value ?? "-"}</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
            <tr>
              <td className="sticky left-0 z-10 whitespace-nowrap bg-cream px-2 py-2 font-semibold text-ink shadow-[2px_0_4px_rgba(43,36,32,0.06)] sm:px-3">
                {t("total")}
              </td>
              {players.map((player) => {
                const total = playerTotals[player.id];
                const isWinner = total === maxTotal;
                return (
                  <td
                    key={player.id}
                    className={cn(
                      "px-2 py-2 font-semibold sm:px-3",
                      isWinner ? "bg-gold-200/40 text-gold-600" : "text-ink",
                    )}
                  >
                    {total}
                    {isWinner && <span className="ml-1 text-xs font-normal">🏆</span>}
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
