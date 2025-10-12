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
    data: data.url || '/',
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

  const urlToOpen = new URL(event.notification.data || '/', self.location.origin).href;
  
  event.waitUntil(
    clients.openWindow(urlToOpen)
  );
});
