self.addEventListener('install', (event) => {
  console.log('Service Worker installing.');
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  console.log('Service Worker activating.');
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  console.log('Push notification received:', event);
  
  const data = event.data ? event.data.json() : {};
  const title = data.title || 'Kota Kings';
  const options = {
    body: data.body || 'You have a new notification',
    icon: '/kota-kings-icon.png',
    badge: '/kota-kings-icon.png',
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

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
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
