"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import type { OutboxEntry } from "@/lib/offline/db";
import { refreshMirror } from "@/lib/offline/mirror";
import {
  flushOutbox,
  getPendingEntries,
  OUTBOX_CHANGED_EVENT,
  removeFromOutbox,
} from "@/lib/offline/outbox";

// navigator.onLine and the online/offline events are unreliable in practice
// (notably in iOS home-screen/standalone PWAs, where they can get stuck
// reporting a stale value and never fire again until a full reload). Rather
// than trust that signal to decide what to show, this component only shows
// what it can verify directly from IndexedDB (which games are queued) and
// simply keeps retrying the actual sync on a few different triggers.
const RETRY_INTERVAL_MS = 20_000;

function errorKey(code: string | undefined) {
  // 42501: row level security refused it, PGRST301: the login token expired.
  if (code === "42501" || code === "PGRST301") return "errorAuth";
  // 23503: refers to a row that is gone, for example a deleted player.
  if (code === "23503") return "errorPlayer";
  return "errorOther";
}

export function OfflineSyncManager() {
  const t = useTranslations("offline");
  const router = useRouter();
  const pathname = usePathname();
  const [entries, setEntries] = useState<OutboxEntry[]>([]);
  const [showDetails, setShowDetails] = useState(false);

  async function trySync() {
    try {
      const { synced } = await flushOutbox();
      if (synced > 0) {
        router.refresh();
        await refreshMirror();
      }
    } catch {
      // Still offline (or Supabase unreachable) — try again on the next trigger.
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function reload() {
      try {
        const pending = await getPendingEntries();
        if (!cancelled) setEntries(pending);
      } catch {
        // IndexedDB unavailable (e.g. private browsing) — nothing to track.
      }
    }

    async function syncAndReload() {
      await trySync();
      await reload();
    }

    syncAndReload();

    const interval = setInterval(syncAndReload, RETRY_INTERVAL_MS);
    window.addEventListener("online", syncAndReload);
    document.addEventListener("visibilitychange", syncAndReload);
    window.addEventListener(OUTBOX_CHANGED_EVENT, reload);

    return () => {
      cancelled = true;
      clearInterval(interval);
      window.removeEventListener("online", syncAndReload);
      document.removeEventListener("visibilitychange", syncAndReload);
      window.removeEventListener(OUTBOX_CHANGED_EVENT, reload);
    };
    // trySync only uses the router, which is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the offline copy current: every change in the app ends in a navigation.
  useEffect(() => {
    refreshMirror().catch(() => {});
  }, [pathname]);

  if (entries.length === 0) {
    return null;
  }

  function handleDelete(id: number) {
    if (!window.confirm(t("confirmDelete"))) return;
    removeFromOutbox(id).catch(() => {});
  }

  const hasErrors = entries.some((entry) => entry.lastError);

  return (
    <div className="border-b border-gold-500 bg-gold-200/60 px-4 py-2 text-sm text-ink">
      <div className="flex flex-wrap items-center justify-center gap-x-3 text-center">
        <span>{t("pending", { count: entries.length })}</span>
        {hasErrors && <span className="font-medium text-danger">{t("hasErrors")}</span>}
        <button
          type="button"
          className="min-h-9 underline"
          aria-expanded={showDetails}
          onClick={() => setShowDetails((open) => !open)}
        >
          {showDetails ? t("hideDetails") : t("showDetails")}
        </button>
      </div>

      {showDetails && (
        <ul className="mx-auto mt-2 max-w-xl divide-y divide-wood-300/60">
          {entries.map((entry) => (
            <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <div>
                <p className="font-medium">
                  {t("queuedGame", {
                    date: entry.input.playedOn,
                    count: entry.input.scores.length,
                  })}
                </p>
                <p className="text-ink-muted">
                  {entry.lastError
                    ? t(errorKey(entry.lastErrorCode), { message: entry.lastError })
                    : t("waiting")}
                </p>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="secondary" size="sm" onClick={trySync}>
                  {t("retry")}
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={() => handleDelete(entry.id!)}
                >
                  {t("delete")}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
