// Bump CACHE_NAME whenever a file in ASSETS changes so iPads pick up the new version.
// The prefix must not start with 'carpark-' or 'sudoku-': those apps share this site and clear their own caches.
const PREFIX = 'parkpro-';
const CACHE_NAME = PREFIX + 'v2';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon.png', './icon-180.png'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(k => k.startsWith(PREFIX) && k !== CACHE_NAME).map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.open(CACHE_NAME).then(cache =>
      cache.match(event.request, { ignoreSearch: true }).then(cached => {
        const network = fetch(event.request)
          .then(res => {
            if (res.ok) cache.put(event.request, res.clone());
            return res;
          })
          .catch(err => { if (cached) return cached; throw err; });
        return cached || network;
      })
    )
  );
});
