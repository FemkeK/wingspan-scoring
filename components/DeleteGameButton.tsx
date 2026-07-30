"use client";

import { useTransition } from "react";
import { useTranslations } from "next-intl";
import { deleteGame } from "@/lib/actions/games";
import { Button } from "@/components/ui/Button";

export function DeleteGameButton({ gameId }: { gameId: string }) {
  const t = useTranslations("games");
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    if (!window.confirm(t("confirmDelete"))) return;
    startTransition(() => {
      deleteGame(gameId);
    });
  }

  return (
    <Button type="button" variant="danger" size="sm" onClick={handleClick} disabled={isPending}>
      {t("deleteGame")}
    </Button>
  );
}
