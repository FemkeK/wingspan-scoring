"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { renamePlayer, setPlayerActive } from "@/lib/actions/players";

export function PlayerListItem({
  player,
}: {
  player: { id: string; name: string; isActive: boolean };
}) {
  const t = useTranslations("players");
  const tCommon = useTranslations("common");
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleRename(formData: FormData) {
    startTransition(async () => {
      const result = await renamePlayer(player.id, formData);
      if (result.error) {
        setError(result.error);
        return;
      }
      setError(null);
      setIsEditing(false);
    });
  }

  if (isEditing) {
    return (
      <li className="px-4 py-3">
        <form action={handleRename} className="flex flex-wrap items-center gap-2">
          <Input
            name="name"
            defaultValue={player.name}
            aria-label={t("namePlaceholder")}
            required
            autoFocus
            maxLength={100}
            className="min-w-0 flex-1"
          />
          <Button type="submit" size="sm" disabled={isPending}>
            {t("saveName")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setError(null);
              setIsEditing(false);
            }}
          >
            {t("cancel")}
          </Button>
        </form>
        {error && <p className="mt-1 text-sm text-danger">{t(error)}</p>}
      </li>
    );
  }

  return (
    <li className="flex items-center justify-between gap-2 px-4 py-3">
      <span className={player.isActive ? "text-sm text-ink" : "text-sm text-ink-muted"}>
        {player.name}
      </span>
      <div className="flex items-center">
        <Button type="button" variant="ghost" size="sm" onClick={() => setIsEditing(true)}>
          {t("rename")}
        </Button>
        <form action={setPlayerActive.bind(null, player.id, !player.isActive)}>
          <Button type="submit" variant="ghost" size="sm">
            {player.isActive ? tCommon("archive") : tCommon("unarchive")}
          </Button>
        </form>
      </div>
    </li>
  );
}
