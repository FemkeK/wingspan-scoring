"use client";

import { useTranslations } from "next-intl";

interface Props {
  players: { id: string; name: string }[];
  value: string | null;
  onChange: (playerId: string | null) => void;
  /** Offer "unknown", for older games without a starting player. */
  allowUnknown: boolean;
}

export function StartingPlayerPicker({ players, value, onChange, allowUnknown }: Props) {
  const t = useTranslations("games");

  return (
    <div className="flex flex-wrap gap-4">
      {players.map((player) => (
        <label key={player.id} className="flex items-center gap-2 text-sm text-ink">
          <input
            type="radio"
            name="startingPlayer"
            required={!allowUnknown}
            checked={value === player.id}
            onChange={() => onChange(player.id)}
            className="h-5 w-5 border-wood-300 accent-forest-700"
          />
          {player.name}
        </label>
      ))}
      {allowUnknown && (
        <label className="flex items-center gap-2 text-sm text-ink-muted">
          <input
            type="radio"
            name="startingPlayer"
            checked={value === null}
            onChange={() => onChange(null)}
            className="h-5 w-5 border-wood-300 accent-forest-700"
          />
          {t("startingPlayerNone")}
        </label>
      )}
    </div>
  );
}
