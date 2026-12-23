"use client";

import { useEffect } from "react";

/** Registers the service worker and asks it to refresh its offline copy. The
 * locale is a dependency so switching language updates that copy too. */
export function ServiceWorkerRegister({ locale }: { locale: string }) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;

    navigator.serviceWorker
      .register("/sw.js")
      .then(() => navigator.serviceWorker.ready)
      .then((registration) => registration.active?.postMessage({ type: "cache-shell" }))
      .catch((error) => {
        console.error("Service worker registration failed:", error);
      });
  }, [locale]);

  return null;
}
