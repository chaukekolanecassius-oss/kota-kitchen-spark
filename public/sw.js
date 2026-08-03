const CACHE_NAME = 'kota-kings-v3';
const ASSETS_TO_CACHE = [
  '/offline.html',
  '/app-icon.png',
  '/splash-screen.png',
  '/og-image.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => (k !== CACHE_NAME ? caches.delete(k) : undefined)));
      await self.clients.claim();
    })()
  );
});

const isImmutableAsset = (url) =>
  url.origin === self.location.origin &&
  (/\/assets\/.*\.[0-9a-f]{6,}\.(js|css|woff2?|png|jpg|jpeg|svg|webp|avif)$/i.test(url.pathname));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  // Never intercept cross-origin (API, storage, CDN) requests
  if (url.origin !== self.location.origin) return;

  // Hashed build assets are immutable: cache-first is safe and fast
  if (isImmutableAsset(url)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(request, copy)).catch(() => {});
            return res;
          })
      )
    );
    return;
  }

  // Navigations & everything else: always go to the network first so new
  // deploys are picked up immediately. Only fall back to cache when offline.
  event.respondWith(
    (async () => {
      try {
        const networkResponse = await fetch(request, { cache: 'no-store' });
        if (request.mode !== 'navigate' && networkResponse.ok) {
          const copy = networkResponse.clone();
          caches.open(CACHE_NAME).then((c) => c.put(request, copy)).catch(() => {});
        }
        return networkResponse;
      } catch (err) {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(request);
        if (cached) return cached;
        if (request.mode === 'navigate') {
          return (await cache.match('/offline.html')) || new Response('Offline', { status: 503 });
        }
        return new Response('Offline', { status: 503 });
      }
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
