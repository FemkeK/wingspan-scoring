"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { SCORE_CATEGORIES } from "@/lib/constants/categories";
import { computeHeadToHead, listPlayersByGames } from "@/lib/stats/aggregate";
import type { ScoreDetailRow } from "@/lib/types/domain";

const round = (value: number) => Math.round(value * 10) / 10;

export function HeadToHead({ rows }: { rows: ScoreDetailRow[] }) {
  const t = useTranslations("stats");
  const tCategories = useTranslations("categories");
  // Most games first, so the usual two are preselected.
  const players = listPlayersByGames(rows);
  const [idA, setIdA] = useState(players[0]?.id ?? "");
  const [idB, setIdB] = useState(players[1]?.id ?? "");

  if (players.length < 2) return null;

  const nameA = players.find((p) => p.id === idA)?.name ?? "";
  const nameB = players.find((p) => p.id === idB)?.name ?? "";
  const result = computeHeadToHead(
    rows,
    idA,
    idB,
    SCORE_CATEGORIES.map((c) => c.key),
  );

  function select(label: string, value: string, other: string, onChange: (id: string) => void) {
    return (
      <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm text-ink-muted">
        {label}
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="min-h-10 rounded-md border border-wood-300 bg-cream px-2 text-sm text-ink"
        >
          {players
            .filter((p) => p.id !== other)
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
        </select>
      </label>
    );
  }

  const tableRows = [
    { label: tCategories("total"), a: result.a.averageTotal, b: result.b.averageTotal },
    ...result.categories.map((c) => ({
      label: tCategories(SCORE_CATEGORIES.find((s) => s.key === c.key)!.labelKey),
      a: c.averageA,
      b: c.averageB,
    })),
  ];

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-wood-300/50 bg-parchment p-4 shadow-sm">
      <div className="flex gap-3">
        {select(t("headToHeadPlayerA"), idA, idB, setIdA)}
        {select(t("headToHeadPlayerB"), idB, idA, setIdB)}
      </div>

      {result.games === 0 ? (
        <p className="text-sm text-ink-muted">{t("headToHeadNone")}</p>
      ) : (
        <>
          <div>
            <div className="flex justify-between gap-2 text-sm">
              <span className="text-forest-700">
                <strong>{nameA}</strong> · {t("headToHeadWins", { count: result.a.wins })}
              </span>
              <span className="text-right text-gold-600">
                <strong>{nameB}</strong> · {t("headToHeadWins", { count: result.b.wins })}
              </span>
            </div>
            <div className="mt-1 flex h-3 overflow-hidden rounded-full bg-wood-300/40" aria-hidden>
              <div
                className="bg-forest-700"
                style={{ width: `${(result.a.wins / result.games) * 100}%` }}
              />
              <div className="flex-1" />
              <div
                className="bg-gold-600"
                style={{ width: `${(result.b.wins / result.games) * 100}%` }}
              />
            </div>
            <p className="mt-1 text-center text-xs text-ink-muted">
              {t("headToHeadGames", { count: result.games })}
              {result.ties > 0 && ` · ${t("headToHeadTies", { count: result.ties })}`}
            </p>
          </div>

          <table className="w-full text-sm">
            <caption className="pb-1 text-left text-ink-muted">{t("headToHeadAverages")}</caption>
            <thead>
              <tr className="text-ink-muted">
                <th />
                <th className="py-1 text-right font-medium">{nameA}</th>
                <th className="py-1 text-right font-medium">{nameB}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-wood-300/40">
              {tableRows.map((row) => (
                <tr key={row.label}>
                  <td className="py-1 pr-2 text-ink-muted">{row.label}</td>
                  <td className={`py-1 text-right ${row.a > row.b ? "font-semibold" : ""}`}>
                    {round(row.a)}
                  </td>
                  <td className={`py-1 text-right ${row.b > row.a ? "font-semibold" : ""}`}>
                    {round(row.b)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
