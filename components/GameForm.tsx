"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { createGame, updateGame } from "@/lib/actions/games";
import { queueGame } from "@/lib/offline/outbox";
import { visibleCategories } from "@/lib/constants/categories";
import type { ExpansionFlags, ScoreCategoryKey, ScoreValues } from "@/lib/types/domain";
import { ExpansionToggles } from "@/components/ExpansionToggles";
import { PlayerMultiSelect } from "@/components/PlayerMultiSelect";
import { StartingPlayerPicker } from "@/components/StartingPlayerPicker";
import { ScoreTable } from "@/components/ScoreTable";
import { Input, Textarea } from "@/components/ui/Input";
import { Button, LinkButton } from "@/components/ui/Button";

/** Next.js Server Actions perform redirects by throwing a special tagged
 * error; a try/catch around a redirecting action must let this specific
 * error escape so Next.js can still complete the navigation, and only treat
 * anything else as a real (likely offline) failure. */
function isRedirectSignal(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof (error as { digest?: unknown }).digest === "string" &&
    (error as { digest: string }).digest.startsWith("NEXT_REDIRECT")
  );
}

const NO_EXPANSIONS: ExpansionFlags = {
  europe: false,
  oceania: false,
  asia: false,
  americas: false,
};

interface Props {
  players: { id: string; name: string }[];
  mode: "create" | "edit";
  gameId?: string;
  initial?: {
    playedOn: string;
    notes: string | null;
    expansions: ExpansionFlags;
    playerOrder: string[];
    values: Record<string, ScoreValues>;
    startingPlayerId: string | null;
  };
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function GameForm({ players, mode, gameId, initial }: Props) {
  const t = useTranslations("games");
  const [playedOn, setPlayedOn] = useState(initial?.playedOn ?? todayIso());
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [expansions, setExpansions] = useState<ExpansionFlags>(initial?.expansions ?? NO_EXPANSIONS);
  const [selectedIds, setSelectedIds] = useState<string[]>(initial?.playerOrder ?? []);
  const [values, setValues] = useState<Record<string, ScoreValues>>(initial?.values ?? {});
  const [startingPlayerId, setStartingPlayerId] = useState<string | null>(
    initial?.startingPlayerId ?? null,
  );
  const [error, setError] = useState<string | null>(null);
  const [queuedOffline, setQueuedOffline] = useState(false);
  const [isPending, startTransition] = useTransition();

  const categories = visibleCategories(expansions);
  const selectedPlayers = selectedIds
    .map((id) => players.find((p) => p.id === id))
    .filter((p): p is { id: string; name: string } => Boolean(p));

  const hasExpansion = expansions.europe || expansions.oceania || expansions.asia || expansions.americas;
  const canSubmit = hasExpansion && selectedIds.length >= 2;

  if (startingPlayerId !== null && !selectedIds.includes(startingPlayerId)) {
    setStartingPlayerId(null);
  }

  function handleValueChange(playerId: string, key: ScoreCategoryKey, value: number | undefined) {
    setValues((prev) => ({
      ...prev,
      [playerId]: { ...prev[playerId], [key]: value },
    }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const categoryKeys = new Set(categories.map((c) => c.key));
    const scores = selectedIds.map((playerId) => {
      const playerValues = values[playerId] ?? {};
      const filtered: ScoreValues = {};
      for (const key of Object.keys(playerValues) as ScoreCategoryKey[]) {
        if (categoryKeys.has(key) && playerValues[key] !== undefined) {
          filtered[key] = playerValues[key];
        }
      }
      return { playerId, values: filtered };
    });

    startTransition(async () => {
      const input = {
        playedOn,
        expansions,
        notes: notes.trim() === "" ? null : notes.trim(),
        startingPlayerId,
        scores,
      };

      if (mode === "edit" && gameId) {
        const result = await updateGame(gameId, input);
        if (result?.error) {
          setError(result.error);
        }
        return;
      }

      if (typeof navigator !== "undefined" && !navigator.onLine) {
        await queueGame(input);
        setQueuedOffline(true);
        return;
      }

      try {
        const result = await createGame(input);
        if (result?.error) {
          setError(result.error);
        }
      } catch (err) {
        if (isRedirectSignal(err)) {
          throw err;
        }
        // The Server Action's request couldn't reach our server at all —
        // most likely no connectivity. Queue it locally instead of losing it.
        await queueGame(input);
        setQueuedOffline(true);
      }
    });
  }

  if (queuedOffline) {
    return (
      <div className="rounded-lg border border-wood-300/50 bg-parchment p-4">
        <p className="text-sm text-ink">{t("queuedOffline")}</p>
        <LinkButton href="/" variant="secondary" className="mt-4">
          {t("backToDashboard")}
        </LinkButton>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <div>
        <label htmlFor="playedOn" className="block text-sm font-medium text-ink">
          {t("date")}
        </label>
        <Input
          id="playedOn"
          type="date"
          required
          value={playedOn}
          onChange={(e) => setPlayedOn(e.target.value)}
          className="mt-1 w-auto"
        />
      </div>

      <div>
        <span className="block text-sm font-medium text-ink">{t("expansionsLabel")}</span>
        <div className="mt-1">
          <ExpansionToggles value={expansions} onChange={setExpansions} />
        </div>
        {!hasExpansion && <p className="mt-1 text-sm text-gold-600">{t("expansionsRequired")}</p>}
      </div>

      <div>
        <span className="block text-sm font-medium text-ink">{t("playersLabel")}</span>
        <div className="mt-1">
          <PlayerMultiSelect players={players} selectedIds={selectedIds} onChange={setSelectedIds} />
        </div>
      </div>

      {selectedPlayers.length >= 2 && (
        <div>
          <span className="block text-sm font-medium text-ink">{t("startingPlayerLabel")}</span>
          <div className="mt-1">
            <StartingPlayerPicker
              players={selectedPlayers}
              value={startingPlayerId}
              onChange={setStartingPlayerId}
            />
          </div>
        </div>
      )}

      {selectedPlayers.length >= 2 && categories.length > 0 && (
        <ScoreTable
          categories={categories}
          players={selectedPlayers}
          values={values}
          editable
          onChange={handleValueChange}
        />
      )}

      <div>
        <label htmlFor="notes" className="block text-sm font-medium text-ink">
          {t("notes")}
        </label>
        <Textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          className="mt-1"
        />
      </div>

      {error && <p className="text-sm text-danger">{t(error)}</p>}

      <Button type="submit" disabled={!canSubmit || isPending} className="self-start">
        {isPending ? t("saving") : t("save")}
      </Button>
    </form>
  );
}
