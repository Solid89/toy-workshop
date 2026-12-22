// Relative scope keeps private installs separate, including different paths on one host.
const scope = self.registration.scope;
const prefix = 'toy-workshop-offline:' + scope + ':';
const cacheName = prefix + '__REVISION__';
const index = new URL('index.html', scope).href;
const files = ['index.html', 'manifest.webmanifest', 'icon.png', 'icon-192.png'].map(p => new URL(p, scope).href);
self.addEventListener('install', event => {
  // A failed download must not retire the previous working version.
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files.map(url => new Request(url, {cache:'reload'})))));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys())
      if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  // A practice board's #fragment must still match the cached page.
  const url = event.request.url.split('#')[0];
  const key = event.request.mode === 'navigate' && (url === scope || url === index) ? index : files.includes(url) ? url : null;
  if (!key) return;
  event.respondWith((async () => {
    const response = await (await caches.open(cacheName)).match(key);
    // Never silently mix versioned application resources.
    return response || new Response('Offline package incomplete. Reconnect and reinstall the test build.', {status:503});
  })());
});
self.addEventListener('message', event => {
  if (event.data !== 'workshop-offline-check' || !event.ports[0]) return;
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    const complete = (await Promise.all(files.map(url => cache.match(url)))).every(Boolean);
    event.ports[0].postMessage({complete});
  })().catch(() => event.ports[0].postMessage({complete:false})));
});
