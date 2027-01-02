// Bump CACHE_NAME whenever a file in ASSETS changes so iPads pick up the new version.
// Each app on this site clears only caches that start with its own prefix, so keep prefixes different.
const PREFIX = 'play-';
const CACHE_NAME = PREFIX + 'v1';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icon.png', './icon-180.png', './phuket-bg.jpg'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting())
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

// Newest version first, so updates show the next time the game is opened.
// With no internet, or a slow connection, the saved copy opens instead.
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const saved = await cache.match(event.request, { ignoreSearch: true });
    const fresh = fetch(event.request.url, { cache: 'no-cache' }).then(res => {
      if (res.ok) cache.put(event.request, res.clone());
      return res;
    });
    if (!saved) return fresh;
    const slow = new Promise(done => setTimeout(done, 2500, saved));
    return Promise.race([fresh.then(res => (res.ok ? res : saved), () => saved), slow]);
  })());
});
