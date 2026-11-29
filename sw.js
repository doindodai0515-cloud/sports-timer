
const CACHE = "sports-timer:/sports-timer/:e271b883b5fb3b51";
const PREFIX = "sports-timer:/sports-timer/:";
const BASE = "/sports-timer/";
const ASSETS = ["/sports-timer/","/sports-timer/assets/index-DSw19ez3.js","/sports-timer/assets/index-Dj_IvA0m.css","/sports-timer/favicon.svg","/sports-timer/icon-192.png","/sports-timer/icon-512.png","/sports-timer/manifest.webmanifest","/sports-timer/robots.txt"];
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    try { const cache = await caches.open(CACHE); await cache.addAll(ASSETS); }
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
