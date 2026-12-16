/* Rota service worker (placeholder).
 * Step 1: minimal shell so the app is PWA-installable.
 * Step 14: add offline shell and safe static-asset caching (never cache personal data).
 */
const VERSION = "rota-shell-v1";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => key !== VERSION).map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

// Network-first pass-through by default. No personal/API data is cached.
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(fetch(event.request));
});
