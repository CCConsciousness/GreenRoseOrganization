const CACHE_PREFIX = "green-rose-cosmic-jukebox-";
const CACHE = CACHE_PREFIX + "v2";
const SHELL = ["./", "./index.html", "./manifest.webmanifest"];
const scope = self.registration.scope;

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE).map(key => caches.delete(key)))
  ).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || !url.href.startsWith(scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request);
      if (response.ok) {
        try { await cache.put(request, response.clone()); } catch (_) { /* Online response still works. */ }
      }
      return response;
    } catch (error) {
      const cached = await cache.match(request);
      if (cached) return cached;
      if (request.mode === "navigate" && (url.pathname === new URL(scope).pathname || url.pathname === new URL("./index.html", scope).pathname)) {
        const fallback = await cache.match(new URL("./index.html", scope).href);
        if (fallback) return fallback;
      }
      throw error;
    }
  })());
});
