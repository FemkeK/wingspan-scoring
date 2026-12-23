"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { GameForm } from "@/components/GameForm";
import { OfflineSyncManager } from "@/components/OfflineSyncManager";
import { ScoreTable } from "@/components/ScoreTable";
import { BirdIcon } from "@/components/icons/BirdIcon";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EXPANSIONS, visibleCategories } from "@/lib/constants/categories";
import type { MirrorSnapshot } from "@/lib/offline/db";
import { OFFLINE_GAME_LIMIT, readMirror } from "@/lib/offline/mirror";
import { computePlayerStats } from "@/lib/stats/aggregate";
import type { ScoreDetailRow, ScoreValues } from "@/lib/types/domain";
import { cn } from "@/lib/utils/cn";

type Tab = "games" | "newGame" | "players";

export function OfflineApp() {
  const t = useTranslations("offlineApp");
  const locale = useLocale();
  const [tab, setTab] = useState<Tab>("games");
  // undefined: still reading. null: nothing stored on this device.
  const [snapshot, setSnapshot] = useState<MirrorSnapshot | null | undefined>(undefined);

  useEffect(() => {
    readMirror()
      .then((stored) => setSnapshot(stored ?? null))
      .catch(() => setSnapshot(null));
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <OfflineSyncManager />
      <header className="border-b border-wood-300 bg-cream">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <span className="flex items-center gap-2">
            <BirdIcon className="h-7 w-7 text-forest-700" />
            <span className="font-display text-lg font-semibold text-forest-900">{t("title")}</span>
          </span>
          {/* A full page load on purpose: it checks the connection again. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/" className="text-sm text-forest-700 underline">
            {t("openApp")}
          </a>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 px-4 py-6">
        <div className="flex gap-2">
          {(["games", "newGame", "players"] as Tab[]).map((key) => (
            <Button
              key={key}
              type="button"
              size="sm"
              variant={tab === key ? "primary" : "secondary"}
              onClick={() => setTab(key)}
            >
              {t(key)}
            </Button>
          ))}
        </div>

        {snapshot === null && <p className="text-sm text-ink-muted">{t("noCopy")}</p>}

        {snapshot && (
          <>
            {tab === "games" && <OfflineGames snapshot={snapshot} />}
            {tab === "newGame" && <OfflineNewGame snapshot={snapshot} />}
            {tab === "players" && <OfflinePlayers rows={snapshot.rows} />}
            <p className="text-xs text-ink-muted">
              {t("lastSynced", {
                date: new Date(snapshot.syncedAt).toLocaleString(locale),
                limit: OFFLINE_GAME_LIMIT,
              })}
            </p>
          </>
        )}
      </main>
    </div>
  );
}

function OfflineGames({ snapshot }: { snapshot: MirrorSnapshot }) {
  const t = useTranslations("games");
  const tExpansions = useTranslations("expansions");
  const [openId, setOpenId] = useState<string | null>(null);

  const byGame = new Map<string, ScoreDetailRow[]>();
  for (const row of snapshot.rows) {
    byGame.set(row.gameId, [...(byGame.get(row.gameId) ?? []), row]);
  }
  const games = [...byGame.values()].sort((a, b) => b[0].playedOn.localeCompare(a[0].playedOn));

  if (games.length === 0) {
    return <p className="text-sm text-ink-muted">{t("noGames")}</p>;
  }

  return (
    <ul className="flex flex-col gap-2">
      {games.map((rows) => {
        const first = rows[0];
        const isOpen = openId === first.gameId;
        const starter = rows.find((r) => r.playerId === first.startingPlayerId);
        const values: Record<string, ScoreValues> = {};
        const totals: Record<string, number> = {};
        for (const row of rows) {
          values[row.playerId] = row.values;
          totals[row.playerId] = row.total;
        }

        return (
          <li key={first.gameId} className="rounded-lg border border-wood-300/50 bg-parchment">
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenId(isOpen ? null : first.gameId)}
              className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left"
            >
              <span>
                <span className="block text-sm font-medium text-ink">{first.playedOn}</span>
                <span className="mt-1 flex flex-wrap gap-1">
                  {EXPANSIONS.filter((e) => first.expansions[e.key]).map((e) => (
                    <Badge key={e.key}>{tExpansions(e.labelKey)}</Badge>
                  ))}
                </span>
              </span>
              <span className="text-right text-sm text-ink-muted">
                {rows.map((r) => (
                  <span key={r.playerId} className="block">
                    {r.playerName}: <span className="font-semibold text-ink">{r.total}</span>
                  </span>
                ))}
              </span>
            </button>

            {isOpen && (
              <div className="flex flex-col gap-2 px-2 pb-3">
                <ScoreTable
                  categories={visibleCategories(first.expansions)}
                  players={rows.map((r) => ({ id: r.playerId, name: r.playerName }))}
                  values={values}
                  totals={totals}
                />
                {starter && (
                  <p className="px-2 text-sm text-ink-muted">
                    {t("startedBy", { name: starter.playerName })}
                  </p>
                )}
                {snapshot.notes[first.gameId] && (
                  <p className="px-2 text-sm text-ink-muted">{snapshot.notes[first.gameId]}</p>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function OfflineNewGame({ snapshot }: { snapshot: MirrorSnapshot }) {
  const t = useTranslations("offlineApp");
  const [queued, setQueued] = useState(false);
  const players = snapshot.players.filter((p) => p.isActive);

  if (players.length === 0) {
    return <p className="text-sm text-ink-muted">{t("noPlayers")}</p>;
  }

  if (queued) {
    return (
      <div className="rounded-lg border border-wood-300/50 bg-parchment p-4">
        <p className="text-sm text-ink">{t("queued")}</p>
        <Button type="button" variant="secondary" className="mt-4" onClick={() => setQueued(false)}>
          {t("another")}
        </Button>
      </div>
    );
  }

  return <GameForm players={players} mode="create" onQueued={() => setQueued(true)} />;
}

function OfflinePlayers({ rows }: { rows: ScoreDetailRow[] }) {
  const t = useTranslations("stats");
  const tCommon = useTranslations("common");
  const headers = [tCommon("players"), t("gamesPlayed"), t("wins"), t("avgTotal"), t("highTotal")];

  return (
    <div className="overflow-x-auto rounded-lg border border-wood-300/50 bg-parchment">
      <table className="min-w-full text-sm">
        <thead>
          <tr className="text-left text-ink-muted">
            {headers.map((header, i) => (
              <th key={header} className={cn("px-3 py-2 font-medium", i > 0 && "text-right")}>
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-wood-300/40">
          {computePlayerStats(rows).map((p) => (
            <tr key={p.playerId}>
              <td className="px-3 py-2 text-ink">{p.playerName}</td>
              <td className="px-3 py-2 text-right">{p.gamesPlayed}</td>
              <td className="px-3 py-2 text-right">{p.wins}</td>
              <td className="px-3 py-2 text-right">{Math.round(p.avgTotal * 10) / 10}</td>
              <td className="px-3 py-2 text-right">{p.highTotal}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
