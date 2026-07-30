// Minimal, hand-written service worker. Scope is intentionally narrow: make
// the app shell resilient to a dropped connection by falling back to a
// friendly offline page for navigation requests. It does NOT cache or
// intercept Supabase API calls or _next/static assets — this is a live-data
// app, so those must always go to the network when available. Offline
// creation of new games is handled separately by lib/offline/outbox.ts,
// which writes to IndexedDB directly from the page (not via this worker).

const CACHE_NAME = "wingspan-shell-v1";
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll([OFFLINE_URL]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;

  event.respondWith(
    fetch(event.request).catch(() => caches.match(OFFLINE_URL)),
  );
});
