const CACHE_NAME = "ea-dojo-v4";

const APP_SHELL = [
  "./",
  "./index.html",
  "./dojo.jsx"
];

const STATIC_ASSETS = [
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png"
];

const ALL_ASSETS = [...APP_SHELL, ...STATIC_ASSETS];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ALL_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = event.request.url;

  // Never intercept API calls.
  if (url.includes("api.anthropic.com")) return;

  // Stale-while-revalidate for everything in this app: respond instantly
  // from cache (critical on slow/2G-class connections), then fetch a
  // fresh copy in the background and store it for the *next* visit.
  // This avoids ever blocking the page load on a slow network round-trip,
  // while still keeping the cache from going permanently stale.
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(event.request).then((cached) => {
        const networkFetch = fetch(event.request)
          .then((response) => {
            if (response && response.ok) {
              cache.put(event.request, response.clone());
            }
            return response;
          })
          .catch(() => cached);

        // Serve cache immediately if we have it; otherwise wait on network.
        return cached || networkFetch;
      })
    )
  );
});
