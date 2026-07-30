"use client";

import { useTranslations } from "next-intl";

interface Props {
  players: { id: string; name: string }[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}

export function PlayerMultiSelect({ players, selectedIds, onChange }: Props) {
  const t = useTranslations("games");

  function toggle(id: string) {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((existing) => existing !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-4">
        {players.map((player) => (
          <label key={player.id} className="flex items-center gap-2 text-sm text-ink">
            <input
              type="checkbox"
              checked={selectedIds.includes(player.id)}
              onChange={() => toggle(player.id)}
              className="h-5 w-5 rounded border-wood-300 accent-forest-700"
            />
            {player.name}
          </label>
        ))}
      </div>
      {selectedIds.length < 2 && (
        <p className="mt-1 text-sm text-gold-600">{t("selectPlayers")}</p>
      )}
    </div>
  );
}
