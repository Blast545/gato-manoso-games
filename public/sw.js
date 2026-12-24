// App-shell service worker. Two strategies:
//   - Navigations (the HTML shell) are network-first: a new deploy — and the
//     fresh content-hashed asset URLs its index.html points at — is always
//     picked up when online, with the cached shell as the offline fallback.
//   - Every other same-origin GET (Vite's /assets/* bundles, icons, manifest)
//     is cache-first: those URLs change whenever their content does, so a
//     cached copy is never stale.
// A cache-first shell (the previous version) froze the installed PWA on its
// first-cached build forever — the static cache name meant `activate` never
// evicted it. Bump CACHE whenever this logic changes to purge old entries.
const CACHE = 'games-shell-v12';
// The main page and each game's page; every one works offline.
const PAGES = ['/', '/smallworld/', '/brass/', '/sierra/', '/moonwrack/', '/tickingpost/', '/strandline/'];

/** Keep a page together with the scripts and styles its HTML names. */
async function keepPage(cache, page) {
  const res = await fetch(page, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${page}: ${res.status}`);
  const html = await res.clone().text();
  const files = [...html.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map((m) => m[1]);
  await cache.addAll([...new Set(files)]);
  await cache.put(page, res);
}

/** The page an address belongs to: `/smallworld/?room=X` is `/smallworld/`. */
function pageOf(url) {
  const path = url.pathname.replace(/index\.html$/, '').replace(/\/?$/, '/');
  return PAGES.includes(path) ? path : null;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => Promise.all(PAGES.map((page) => keepPage(cache, page))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;

  // Network-first for navigations: always try the network so new builds load,
  // and keep the cached shell fresh for offline use.
  if (req.mode === 'navigate') {
    const page = pageOf(url);
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok && page) {
            const copy = res.clone();
            event.waitUntil(caches.open(CACHE).then((cache) => cache.put(page, copy)));
          }
          return res;
        })
        .catch(async () => (page && (await caches.match(page))) || Response.error()),
    );
    return;
  }

  // Cache-first for content-hashed assets, icons and the manifest.
  event.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => Response.error());
    }),
  );
});
