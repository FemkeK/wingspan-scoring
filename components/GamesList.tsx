"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EXPANSIONS } from "@/lib/constants/categories";
import { filterGames } from "@/lib/games/filter";
import type { Expansion, GameSummary } from "@/lib/types/domain";
import { cn } from "@/lib/utils/cn";

export function GamesList({ games }: { games: GameSummary[] }) {
  const t = useTranslations("games");
  const tExpansions = useTranslations("expansions");
  const tCommon = useTranslations("common");
  const [playerId, setPlayerId] = useState("");
  const [expansions, setExpansions] = useState<Expansion[]>([]);

  const players = [
    ...new Map(games.flatMap((g) => g.players.map((p) => [p.id, p.name]))).entries(),
  ].sort((a, b) => a[1].localeCompare(b[1]));
  const shown = filterGames(games, playerId, expansions);
  const isFiltered = playerId !== "" || expansions.length > 0;

  function toggle(key: Expansion) {
    setExpansions((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <label className="flex items-center gap-2 text-sm text-ink">
          {t("filterPlayer")}
          <select
            value={playerId}
            onChange={(e) => setPlayerId(e.target.value)}
            className="min-h-10 rounded-md border border-wood-300 bg-cream px-2 text-sm"
          >
            <option value="">{t("filterAllPlayers")}</option>
            {players.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-ink">{t("filterExpansions")}</span>
          {EXPANSIONS.map((e) => (
            <button
              key={e.key}
              type="button"
              aria-pressed={expansions.includes(e.key)}
              onClick={() => toggle(e.key)}
              className={cn(
                "min-h-9 rounded-full border border-wood-300 px-3 text-xs",
                expansions.includes(e.key)
                  ? "bg-forest-700 text-cream"
                  : "bg-cream text-ink hover:bg-parchment",
              )}
            >
              {tExpansions(e.labelKey)}
            </button>
          ))}
        </div>
      </div>

      {isFiltered && (
        <div className="flex items-center gap-2 text-sm text-ink-muted">
          <span>{t("filterCount", { shown: shown.length, total: games.length })}</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setPlayerId("");
              setExpansions([]);
            }}
          >
            {t("filterClear")}
          </Button>
        </div>
      )}

      {shown.length === 0 ? (
        <p className="text-sm text-ink-muted">{t("filterNone")}</p>
      ) : (
        <ul className="divide-y divide-wood-300/40 rounded-lg border border-wood-300/50 bg-parchment shadow-sm">
          {shown.map((game) => (
            <li key={game.id}>
              <Link
                href={`/games/${game.id}`}
                className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-gold-200/20"
              >
                <div>
                  <p className="text-sm font-medium text-ink">{game.playedOn}</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {EXPANSIONS.filter((e) => game.expansions[e.key]).map((e) => (
                      <Badge key={e.key}>{tExpansions(e.labelKey)}</Badge>
                    ))}
                  </div>
                </div>
                <div className="text-right text-sm text-ink-muted">
                  <p>
                    {game.playerCount} {tCommon("players")}
                  </p>
                  <p className="font-semibold text-ink">{game.topTotal}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
