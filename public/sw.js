// Hand-written service worker. It makes one page work without a connection:
// /offline, which reads the local copy of the games from IndexedDB (see
// lib/offline). Everything else is live data and always goes to the network.
// Offline game entry is queued from the page itself (lib/offline/outbox.ts).

const CACHE_NAME = "wingspan-shell-v2";
const SHELL_URL = "/offline";
const FALLBACK_URL = "/offline.html";
const STATIC_PREFIX = "/_next/static/";

/** Stores /offline with every script, style and font it needs. Run again after
 * each visit, so a new deploy or another language is picked up. */
async function cacheShell() {
  const response = await fetch(SHELL_URL, { credentials: "same-origin" });
  if (!response.ok || response.redirected) return;

  const html = await response.clone().text();
  const assets = new Set(html.match(/\/_next\/static\/[^"'\\\s)<>]+/g) ?? []);
  const cache = await caches.open(CACHE_NAME);

  for (const asset of [...assets]) {
    let cached = await cache.match(asset);
    if (!cached) {
      cached = await fetch(asset);
      if (!cached.ok) throw new Error(`Could not cache ${asset}`);
      await cache.put(asset, cached.clone());
    }
    if (!asset.split("?")[0].endsWith(".css")) continue;

    // Fonts are only mentioned inside the stylesheet.
    const css = await cached.clone().text();
    for (const [, reference] of css.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
      if (reference.startsWith("data:")) continue;
      const url = new URL(reference, new URL(asset, self.location.origin));
      const path = url.pathname + url.search;
      assets.add(path);
      if (!(await cache.match(path))) await cache.add(path);
    }
  }

  await cache.put(SHELL_URL, response);

  // Drop files from older deploys.
  for (const request of await cache.keys()) {
    const url = new URL(request.url);
    if (url.pathname.startsWith(STATIC_PREFIX) && !assets.has(url.pathname + url.search)) {
      await cache.delete(request);
    }
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.add(FALLBACK_URL))
      .then(() => cacheShell().catch(() => {}))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "cache-shell") {
    event.waitUntil(cacheShell().catch(() => {}));
  }
});

async function handleNavigation(request) {
  try {
    return await fetch(request);
  } catch {
    const cache = await caches.open(CACHE_NAME);
    if (new URL(request.url).pathname === SHELL_URL) {
      return (await cache.match(SHELL_URL)) ?? cache.match(FALLBACK_URL);
    }
    // Redirect, so the address matches the page that is shown.
    if (await cache.match(SHELL_URL)) return Response.redirect(SHELL_URL, 302);
    return cache.match(FALLBACK_URL);
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.mode === "navigate") {
    event.respondWith(handleNavigation(request));
    return;
  }

  // File names under _next/static contain a content hash, so a cached copy is
  // never outdated.
  const url = new URL(request.url);
  if (request.method === "GET" && url.pathname.startsWith(STATIC_PREFIX)) {
    event.respondWith(caches.match(request).then((cached) => cached ?? fetch(request)));
  }
});
