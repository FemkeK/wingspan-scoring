"use client";

import { useState, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { useTranslations } from "next-intl";
import { createGame, updateGame } from "@/lib/actions/games";
import { queueGame } from "@/lib/offline/outbox";
import { visibleCategories } from "@/lib/constants/categories";
import type { ExpansionFlags, ScoreCategoryKey, ScoreValues } from "@/lib/types/domain";
import { newClientId } from "@/lib/utils/ids";
import { newGameSchema } from "@/lib/validation/gameInput";
import { ExpansionToggles } from "@/components/ExpansionToggles";
import { PlayerMultiSelect } from "@/components/PlayerMultiSelect";
import { StartingPlayerPicker } from "@/components/StartingPlayerPicker";
import { ScoreTable } from "@/components/ScoreTable";
import { Input, Textarea } from "@/components/ui/Input";
import { Button, LinkButton } from "@/components/ui/Button";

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
  /** Called instead of showing the confirmation when a game is queued. */
  onQueued?: () => void;
}

/** Today in the device's own time zone; toISOString would give yesterday
 * shortly after midnight. */
function todayIso() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function GameForm({ players, mode, gameId, initial, onQueued }: Props) {
  const t = useTranslations("games");
  const [playedOn, setPlayedOn] = useState(initial?.playedOn ?? todayIso());
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [expansions, setExpansions] = useState<ExpansionFlags>(initial?.expansions ?? NO_EXPANSIONS);
  const [selectedIds, setSelectedIds] = useState<string[]>(initial?.playerOrder ?? []);
  const [values, setValues] = useState<Record<string, ScoreValues>>(initial?.values ?? {});
  const [startingPlayerId, setStartingPlayerId] = useState<string | null>(
    initial?.startingPlayerId ?? null,
  );
  // One id per filled-in form: sending it twice creates only one game.
  const [clientId] = useState(newClientId);
  const [error, setError] = useState<string | null>(null);
  const [queuedOffline, setQueuedOffline] = useState(false);
  const [isPending, startTransition] = useTransition();

  const categories = visibleCategories(expansions);
  const selectedPlayers = selectedIds
    .map((id) => players.find((p) => p.id === id))
    .filter((p): p is { id: string; name: string } => Boolean(p));

  const hasExpansion = expansions.europe || expansions.oceania || expansions.asia || expansions.americas;
  // Required for new games, and when the game being edited already has one.
  const needsStarter = mode === "create" || Boolean(initial?.startingPlayerId);
  const hasStarter = !needsStarter || startingPlayerId !== null;
  const canSubmit = hasExpansion && selectedIds.length >= 2 && hasStarter;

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
        try {
          const result = await updateGame(gameId, input);
          if (result?.error) {
            setError(result.error);
          }
        } catch (err) {
          // Lets Next.js carry out the redirect after a successful save.
          unstable_rethrow(err);
          setError("editOffline");
        }
        return;
      }

      const newGame = { ...input, clientId };
      try {
        const result = await createGame(newGame);
        if (result?.error) {
          setError(result.error);
        }
      } catch (err) {
        unstable_rethrow(err);
        // The request couldn't reach our server — most likely no connectivity.
        // Check it first, since the server never got to do that.
        const parsed = newGameSchema.safeParse(newGame);
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? "invalid");
          return;
        }
        try {
          await queueGame(parsed.data);
        } catch {
          setError("saveFailed");
          return;
        }
        if (onQueued) onQueued();
        else setQueuedOffline(true);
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
              allowUnknown={!needsStarter}
            />
          </div>
          {!hasStarter && (
            <p className="mt-1 text-sm text-gold-600">{t("startingPlayerRequired")}</p>
          )}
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
