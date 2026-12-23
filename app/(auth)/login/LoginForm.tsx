"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { createClient } from "@/lib/supabase/client";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

export function LoginForm() {
  const t = useTranslations("auth");
  const [method, setMethod] = useState<"password" | "link">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [linkSent, setLinkSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsBusy(true);
    setError(null);
    const supabase = createClient();

    if (method === "password") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (!error) {
        // A full load, so the server sees the new session cookie.
        window.location.assign("/");
        return;
      }
      setError(error.code === "invalid_credentials" ? "wrongPassword" : "loginFailed");
    } else {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          // Accounts are added by hand in Supabase, never from this page.
          shouldCreateUser: false,
        },
      });
      if (!error) setLinkSent(true);
      else setError(error.code === "email_address_not_authorized" ? "mailNotAllowed" : "error");
    }
    setIsBusy(false);
  }

  if (linkSent) {
    return (
      <p className="rounded-md border border-forest-500/30 bg-forest-700/10 p-4 text-sm text-forest-900">
        {t("linkSent", { email })}
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <p className="text-sm text-ink-muted">
        {t(method === "password" ? "loginSubtitle" : "linkSubtitle")}
      </p>
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-ink">
          {t("emailLabel")}
        </label>
        <Input
          id="email"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1"
        />
      </div>
      {method === "password" && (
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-ink">
            {t("passwordLabel")}
          </label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1"
          />
        </div>
      )}
      {error && <p className="text-sm text-danger">{t(error)}</p>}
      <Button type="submit" disabled={isBusy}>
        {method === "password"
          ? t(isBusy ? "loggingIn" : "logIn")
          : t(isBusy ? "sending" : "sendLink")}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => {
          setError(null);
          setMethod(method === "password" ? "link" : "password");
        }}
      >
        {t(method === "password" ? "useLink" : "usePassword")}
      </Button>
    </form>
  );
}
