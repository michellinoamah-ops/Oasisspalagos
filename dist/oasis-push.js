// Background notifications work independently of the staff sign-in session.
self.addEventListener('push', event => {
  const data = event.data?.json()?.data;
  if (!data || !['booking', 'test'].includes(data.kind)) return;
  const test = data.kind === 'test';
  event.waitUntil(self.registration.showNotification(
    test ? 'Oasis Spa • Test alert' : 'Oasis Spa • New booking request',
    {
      body: test ? 'This device can receive booking alerts.' : 'Sign in to review the request.',
      tag: 'oasis-' + data.alertId,
      icon: '/assets/oasis-tab.png',
      vibrate: [150, 80, 150],
      silent: false
    }
  ));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(clients.openWindow('/admin#bookings'));
});
