"use client";

import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setLocale } from "@/lib/actions/locale";
import type { Locale } from "@/lib/i18n/request";
import { cn } from "@/lib/utils/cn";

export function LocaleSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleChange(next: Locale) {
    if (next === locale) return;
    startTransition(async () => {
      await setLocale(next);
      router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-0.5 rounded-full border border-wood-300 bg-parchment p-0.5 text-xs font-medium">
      <button
        type="button"
        disabled={isPending}
        onClick={() => handleChange("nl")}
        className={cn(
          "rounded-full px-2 py-1 transition-colors",
          locale === "nl" ? "bg-forest-700 text-cream" : "text-ink-muted hover:text-ink",
        )}
      >
        NL
      </button>
      <button
        type="button"
        disabled={isPending}
        onClick={() => handleChange("en")}
        className={cn(
          "rounded-full px-2 py-1 transition-colors",
          locale === "en" ? "bg-forest-700 text-cream" : "text-ink-muted hover:text-ink",
        )}
      >
        EN
      </button>
    </div>
  );
}
