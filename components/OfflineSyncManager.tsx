"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { flushOutbox, getPendingCount, OUTBOX_CHANGED_EVENT } from "@/lib/offline/outbox";

function subscribeToConnectivity(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getConnectivitySnapshot() {
  return navigator.onLine;
}

function getServerConnectivitySnapshot() {
  // Assume online during SSR; useSyncExternalStore reconciles this against
  // the real client value on hydration without a manual effect/setState.
  return true;
}

export function OfflineSyncManager() {
  const t = useTranslations("offline");
  const isOnline = useSyncExternalStore(
    subscribeToConnectivity,
    getConnectivitySnapshot,
    getServerConnectivitySnapshot,
  );
  const [pendingCount, setPendingCount] = useState(0);

  // Runs on mount and again on every offline -> online transition: flushes
  // any queued games when there's connectivity, then reads back however many
  // remain (0 if everything synced, or if we were offline the whole time,
  // however many are still queued).
  useEffect(() => {
    let cancelled = false;

    async function run() {
      if (isOnline) {
        try {
          await flushOutbox();
        } catch {
          // Retried on the next reconnect.
        }
      }
      try {
        const count = await getPendingCount();
        if (!cancelled) setPendingCount(count);
      } catch {
        // IndexedDB unavailable (e.g. private browsing) — nothing to track.
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, [isOnline]);

  // Reacts immediately when a game is queued or synced elsewhere (e.g. from
  // GameForm), instead of waiting for the next connectivity transition.
  useEffect(() => {
    function handleOutboxChanged() {
      getPendingCount()
        .then(setPendingCount)
        .catch(() => {});
    }

    window.addEventListener(OUTBOX_CHANGED_EVENT, handleOutboxChanged);
    return () => window.removeEventListener(OUTBOX_CHANGED_EVENT, handleOutboxChanged);
  }, []);

  if (isOnline && pendingCount === 0) {
    return null;
  }

  return (
    <div className="flex items-center justify-center gap-3 border-b border-gold-500 bg-gold-200/60 px-4 py-2 text-center text-sm text-ink">
      {!isOnline && <span>{t("youAreOffline")}</span>}
      {pendingCount > 0 && <span>{t("pending", { count: pendingCount })}</span>}
    </div>
  );
}
