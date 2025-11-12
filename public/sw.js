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

// Push notifications remain unchanged
self.addEventListener('push', (event) => {
  console.log('Push notification received:', event);

  const data = event.data ? event.data.json() : {};
  const title = data.title || 'Kota Kings';
  const options = {
    body: data.body || 'You have a new notification',
    icon: '/app-icon.png',
    badge: '/app-icon.png',
    image: data.image || null,
    data: data.url || '/orders',
    tag: data.tag || 'notification',
    requireInteraction: data.requireInteraction || false,
    vibrate: [200, 100, 200, 100, 200],
    silent: false,
    renotify: true,
    timestamp: Date.now(),
    dir: 'auto',
    actions: []
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  console.log('Notification clicked:', event);
  event.notification.close();

  const urlToOpen = `${self.location.origin}/#/orders`;

  event.waitUntil((async () => {
    const allClients = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of allClients) {
      try {
        if ('navigate' in client) {
          await client.navigate(urlToOpen);
        }
        if ('focus' in client) {
          return client.focus();
        }
      } catch (_) {}
    }
    return clients.openWindow(urlToOpen);
  })());
});
