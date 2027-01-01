// BASOUL OS service worker — installability and an offline notice only.
//
// Safety contract for an authenticated app:
// - Network-first for every navigation; pages are never cached.
// - API, auth and organization data are never intercepted or stored.
// - The single cached asset is the public offline notice page.
// - A new worker activates immediately so no stale shell is trapped.
const CACHE_NAME = "basoul-os-public-v1";
const OFFLINE_URL = "/offline.html";
const PUBLIC_ASSETS = [OFFLINE_URL];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PUBLIC_ASSETS))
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

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Only navigations are handled, and only to show the public offline
  // notice when the network is unreachable. Everything else — API calls,
  // auth, data, assets — goes straight to the network untouched.
  if (request.mode !== "navigate") return;
  event.respondWith(
    fetch(request).catch(async () => {
      const cache = await caches.open(CACHE_NAME);
      const offline = await cache.match(OFFLINE_URL);
      return offline ?? Response.error();
    }),
  );
});
