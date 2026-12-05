/*
 * Buy-vs-Rent calculator service worker.
 * - Navigations: network-first (updates arrive immediately), cached shell as
 *   the offline fallback (works with GitHub Pages subpaths & ?s= share links).
 * - Immutable Vite hashed assets (/assets/): cache-first without redundant re-fetch.
 * - Unhashed shell files: stale-while-revalidate wrapped in waitUntil.
 */
const CACHE = 'buyvsrent-v2';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon.svg'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // page loads: network first so a new deploy is picked up; offline → shell
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            e.waitUntil(caches.open(CACHE).then((c) => c.put('./index.html', copy)));
          }
          return res;
        })
        .catch(() => caches.match('./index.html').then((hit) => hit || Response.error()))
    );
    return;
  }

  // immutable hashed assets: serve from cache if present; otherwise fetch and cache
  if (url.pathname.includes('/assets/')) {
    e.respondWith(
      caches.match(req).then((hit) => {
        if (hit) return hit;
        return fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            e.waitUntil(caches.open(CACHE).then((c) => c.put(req, copy)));
          }
          return res;
        });
      })
    );
    return;
  }

  // unhashed assets (manifest, icon): stale-while-revalidate
  e.respondWith(
    caches.match(req).then((hit) => {
      const refresh = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            return caches.open(CACHE).then((c) => c.put(req, copy)).then(() => res);
          }
          return res;
        })
        .catch(() => hit);
      if (hit) {
        e.waitUntil(refresh);
        return hit;
      }
      return refresh;
    })
  );
});
