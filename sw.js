
const CACHE = "sports-timer:/sports-timer/:6a62a6b9621709f5";
const PREFIX = "sports-timer:/sports-timer/:";
const VERSION = "6a62a6b9621709f5";
const BASE = "/sports-timer/";
const ASSETS = ["/sports-timer/","/sports-timer/assets/index-CFqlvxO3.css","/sports-timer/assets/index-CHK9k6xv.js","/sports-timer/favicon.svg","/sports-timer/icon-192.png","/sports-timer/icon-512.png","/sports-timer/manifest.webmanifest","/sports-timer/robots.txt"];
const freshUrl = asset => {
  const suffix = asset === BASE ? 'index.html' : asset.slice(BASE.length);
  const path = BASE + '%' + suffix.charCodeAt(0).toString(16).padStart(2, '0') + suffix.slice(1);
  const url = new URL(path, self.location.origin);
  url.searchParams.set('__sports_timer_release', VERSION);
  return url.href;
};
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    try {
      // Encoded paths bypass an older active worker's exact-path cache handler while
      // still resolving to the same static files on GitHub Pages.
      const responses = await Promise.all(ASSETS.map(async asset => {
        const response = await fetch(freshUrl(asset), { cache: 'reload' });
        if (!response.ok) throw new Error('Could not fetch release asset: ' + asset);
        return [asset, response];
      }));
      await Promise.all(responses.map(([asset, response]) => cache.put(asset, response)));
    }
    catch (error) { await caches.delete(CACHE); throw error; }
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Preserve the previous complete release; never touch other apps' caches or IndexedDB.
    const keys = (await caches.keys()).filter(k => k.startsWith(PREFIX));
    const old = keys.filter(k => k !== CACHE);
    await Promise.all(old.slice(0, -1).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if (event.data?.type === 'ACTIVATE_UPDATE') self.skipWaiting();
  if (event.data?.type === 'VERIFY_CACHE') event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const hits = await Promise.all(ASSETS.map(url => cache.match(url)));
    event.ports[0]?.postMessage({ ready: hits.every(Boolean), version: CACHE });
  })());
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;
  if (event.request.mode === 'navigate' && (url.pathname === BASE || url.pathname === BASE + 'index.html')) {
    event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(BASE)) || fetch(event.request)));
  } else if (ASSETS.includes(url.pathname)) {
    event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(url.pathname)) || fetch(event.request)));
  }
});
