/*
 * DENOOR bildirim calisani (service worker).
 *
 * YALNIZCA bildirim gosterir. Bilerek `fetch` dinleyicisi YOK: uygulamayi
 * onbellege almaz, istekleri araya girip degistirmez. Kasa ekraninin eski
 * surumde takili kalmasi, bildirim ozelliginin bedeli olamaz.
 *
 * Mesaj sekli sunucudaki PushMessage ile aynidir: { title, body, tag, url }.
 */

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  let message = { title: 'DENOOR', body: '' };
  try {
    if (event.data) message = { ...message, ...event.data.json() };
  } catch (_error) {
    if (event.data) message.body = event.data.text();
  }

  event.waitUntil(
    self.registration.showNotification(message.title, {
      body: message.body,
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      lang: 'tr',
      // Ayni kasanin yeni bildirimi eskisinin yerine gecer ama yine titrer
      tag: message.tag,
      renotify: Boolean(message.tag),
      data: { url: message.url || '/' },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || '/', self.location.origin).href;

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      // Uygulama zaten aciksa yeni sekme acma; o pencereyi one getir
      for (const client of windows) {
        if (new URL(client.url).origin === self.location.origin && 'focus' in client) {
          await client.focus();
          if ('navigate' in client) await client.navigate(target).catch(() => undefined);
          return;
        }
      }
      await self.clients.openWindow(target);
    })(),
  );
});
