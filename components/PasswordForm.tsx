"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

const MIN_LENGTH = 8;

const ERROR_KEYS: Record<string, string> = {
  weak_password: "weak",
  same_password: "same",
  reauthentication_needed: "reauth",
};

export function PasswordForm({ email }: { email: string }) {
  const t = useTranslations("account");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaved(false);
    if (password !== repeat) {
      setError("mismatch");
      return;
    }
    setError(null);
    setIsBusy(true);
    const { error } = await createClient().auth.updateUser({ password });
    setIsBusy(false);
    if (error) {
      setError(ERROR_KEYS[error.code ?? ""] ?? "failed");
      return;
    }
    setSaved(true);
    setPassword("");
    setRepeat("");
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {/* Tells password managers which account the new password belongs to. */}
      <input type="email" autoComplete="username" value={email} readOnly hidden />
      {(
        [
          ["new-password", "newPassword", password, setPassword],
          ["repeat-password", "repeatPassword", repeat, setRepeat],
        ] as const
      ).map(([id, label, value, onChange]) => (
        <div key={id}>
          <label htmlFor={id} className="block text-sm font-medium text-ink">
            {t(label)}
          </label>
          <Input
            id={id}
            type="password"
            autoComplete="new-password"
            minLength={MIN_LENGTH}
            required
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="mt-1"
          />
        </div>
      ))}
      <p className="text-xs text-ink-muted">{t("minLength", { count: MIN_LENGTH })}</p>
      {error && <p className="text-sm text-danger">{t(error)}</p>}
      {saved && <p className="text-sm text-forest-700">{t("saved")}</p>}
      <Button type="submit" disabled={isBusy} className="self-start">
        {t(isBusy ? "saving" : "save")}
      </Button>
    </form>
  );
}
