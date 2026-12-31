// Kill switch for the removed offline cache. Old installs fetch this file and clean up after themselves.
// Keep it at this URL long term. It has no fetch handler, and it never touches localStorage (saved progress).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const prefix = 'detective-' + self.registration.scope + '|';
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix)).map(key => caches.delete(key)));
    await self.registration.unregister();
  })());
});
