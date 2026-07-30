"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { createPlayer } from "@/lib/actions/players";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

const initialState: { error?: string } = {};

export function AddPlayerForm() {
  const t = useTranslations("players");
  const [state, formAction, isPending] = useActionState(
    async (_prevState: { error?: string }, formData: FormData) => createPlayer(formData),
    initialState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-2 sm:flex-row sm:items-start">
      <div className="flex-1">
        <Input name="name" placeholder={t("namePlaceholder")} required />
        {state?.error && <p className="mt-1 text-sm text-danger">{t(state.error)}</p>}
      </div>
      <Button type="submit" disabled={isPending}>
        {t("addPlayer")}
      </Button>
    </form>
  );
}
