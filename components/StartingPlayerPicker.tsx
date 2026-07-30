"use client";

import { useTranslations } from "next-intl";

interface Props {
  players: { id: string; name: string }[];
  value: string | null;
  onChange: (playerId: string | null) => void;
}

export function StartingPlayerPicker({ players, value, onChange }: Props) {
  const t = useTranslations("games");

  return (
    <div className="flex flex-wrap gap-4">
      {players.map((player) => (
        <label key={player.id} className="flex items-center gap-2 text-sm text-ink">
          <input
            type="radio"
            name="startingPlayer"
            checked={value === player.id}
            onChange={() => onChange(player.id)}
            className="h-5 w-5 border-wood-300 accent-forest-700"
          />
          {player.name}
        </label>
      ))}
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
    </div>
  );
}
