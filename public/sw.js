// BuildIt service worker — makes the builder available offline.
// Navigations: network first (always fresh when online), cached app shell when offline.
// Assets & fonts: served from cache instantly, refreshed in the background.
// The build replaces these with the real asset list and a content hash (see vite.config.js)
const PRECACHE = [];
const CACHE = 'buildit-dev';
const SHELL = ['/', '/manifest.json', '/favicon.svg', ...PRECACHE];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
      await self.clients.claim();
    })()
  );
});

const cacheable = (url) => url.origin === self.location.origin || /(^|\.)fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(async (res) => {
          // Every page is the same single-page app. Only cache the real shell, and if a host
          // without rewrite rules answers a deep link (/preview/…, /view) with 404, serve the shell.
          if (res.ok && url.pathname === '/') caches.open(CACHE).then((c) => c.put('/', res.clone()));
          if (res.status === 404) return (await caches.match('/', { ignoreVary: true })) || res;
          return res;
        })
        .catch(() => caches.match('/', { ignoreVary: true }))
    );
    return;
  }

  if (!cacheable(url)) return;
  e.respondWith(
    caches.open(CACHE).then(async (c) => {
      // ignoreVary: module/font requests carry an Origin header the precached copies don't
      const hit = await c.match(req, { ignoreVary: true });
      const net = fetch(req)
        .then((res) => {
          // Never store opaque responses, or the app's HTML sent in place of a file that no longer exists
          if (res.ok && !res.headers.get('content-type')?.includes('text/html')) c.put(req, res.clone());
          return res;
        })
        .catch(() => hit);
      return hit || net;
    })
  );
});
