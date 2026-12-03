
const CACHE = "sports-timer:/sports-timer/:68bbbb1e1b5d8557";
const PREFIX = "sports-timer:/sports-timer/:";
const VERSION = "68bbbb1e1b5d8557";
const BASE = "/sports-timer/";
const ASSETS = ["/sports-timer/","/sports-timer/assets/index-BC4FZliR.css","/sports-timer/assets/index-CjzA_4pS.js","/sports-timer/audio/CREDITS.txt","/sports-timer/audio/boxing-bell-final-strike.wav","/sports-timer/audio/boxing-gong-round-end-candidate.wav","/sports-timer/audio/original-boxing-bell-benboncan.wav","/sports-timer/audio/original-boxing-gong.wav","/sports-timer/audio/original-clapper.wav","/sports-timer/audio/original-fog-horn.wav","/sports-timer/audio/original-simple-clap.mp3","/sports-timer/audio/otologic/CREDITS.txt","/sports-timer/audio/otologic/countdown06-1.mp3","/sports-timer/favicon.svg","/sports-timer/icon-192.png","/sports-timer/icon-512.png","/sports-timer/manifest.webmanifest","/sports-timer/robots.txt"];
const withAudioRange = async (response, range) => {
  const type = response.headers.get('Content-Type') || '';
  if (!type.startsWith('audio/') || response.status !== 200) return response;
  const headers = new Headers(response.headers);
  headers.set('Accept-Ranges', 'bytes');
  if (!range) return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  const body = await response.arrayBuffer();
  const size = body.byteLength;
  const match = /^bytes=(\d*)-(\d*)$/i.exec(range.trim());
  if (!match || (!match[1] && !match[2]) || size === 0) {
    return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size, 'Accept-Ranges': 'bytes' } });
  }
  let start;
  let end;
  if (!match[1]) {
    const suffix = Number(match[2]);
    if (!Number.isSafeInteger(suffix) || suffix <= 0) {
      return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size, 'Accept-Ranges': 'bytes' } });
    }
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] ? Number(match[2]) : size - 1;
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end < start || start >= size) {
      return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size, 'Accept-Ranges': 'bytes' } });
    }
    end = Math.min(end, size - 1);
  }
  headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + size);
  headers.set('Content-Length', String(end - start + 1));
  return new Response(body.slice(start, end + 1), { status: 206, statusText: 'Partial Content', headers });
};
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
    // Retired audio must not remain in an old release cache. Never touch IndexedDB or other apps.
    const keys = (await caches.keys()).filter(k => k.startsWith(PREFIX));
    const old = keys.filter(k => k !== CACHE);
    await Promise.all(old.map(k => caches.delete(k)));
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
    event.respondWith(caches.open(CACHE).then(async cache => {
      const response = (await cache.match(url.pathname)) || await fetch(event.request);
      return withAudioRange(response, event.request.headers.get('Range'));
    }));
  }
});
