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
    data: data.url || '/orders',
    tag: data.tag || 'notification',
    requireInteraction: false,
    vibrate: [200, 100, 200],
    actions: [] // Explicitly no action buttons
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

self.addEventListener('notificationclick', (event) => {
  console.log('Notification clicked:', event);
  event.notification.close();

  const raw = event.notification.data || '/orders';
  let urlToOpen;
  try {
    if (typeof raw === 'string') {
      if (/^https?:\/\//i.test(raw)) {
        // Absolute URL
        urlToOpen = raw;
      } else if (raw.startsWith('#')) {
        // Hash URL already
        urlToOpen = new URL(raw, self.location.origin).href;
      } else {
        // Convert relative path to HashRouter URL
        urlToOpen = `${self.location.origin}/#${raw.replace(/^\/+/, '')}`;
      }
    } else {
      urlToOpen = `${self.location.origin}/#/orders`;
    }
  } catch (e) {
    urlToOpen = `${self.location.origin}/#/orders`;
  }

  event.waitUntil(
    clients.openWindow(urlToOpen)
  );
});
