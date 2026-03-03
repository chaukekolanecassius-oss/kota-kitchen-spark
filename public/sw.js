const CACHE_NAME = 'kota-kings-v1';
const ASSETS_TO_CACHE = [
  '/',
  '/index.html',
  '/offline.html',
  '/app-icon.png',
  '/splash-screen.png',
  '/og-image.jpg'
];

self.addEventListener('install', (event) => {
  console.log('Service Worker installing.');
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  console.log('Service Worker activating.');
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => (k !== CACHE_NAME ? caches.delete(k) : undefined)));
      await self.clients.claim();
    })()
  );
});

// Offline-first fallback to prevent Android's default error page
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  event.respondWith(
    (async () => {
      try {
        const networkResponse = await fetch(request);
        // Cache successful same-origin responses
        const cache = await caches.open(CACHE_NAME);
        if (request.url.startsWith(self.location.origin)) {
          cache.put(request, networkResponse.clone()).catch(() => {});
        }
        return networkResponse;
      } catch (err) {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(request);
        if (cached) return cached;
        // For navigation requests, return the app shell so the app loads instead of error page
        if (request.mode === 'navigate') {
          return (
            (await cache.match('/index.html')) ||
            (await cache.match('/offline.html'))
          );
        }
        return (await cache.match('/offline.html')) || new Response('Offline', { status: 503 });
      }
    })()
  );
});

// Listen for skip waiting message from the app
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Push notifications disabled - using OneSignal for native apps only
