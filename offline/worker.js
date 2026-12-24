// Keeps the whole game on the phone. The program and its art are stored before this version takes over; music, toys, clothes and scenes follow while
// she plays, each under its own fingerprint, so an update only fetches what changed. Everything is relative, so separate copies stay separate.
const scope = self.registration.scope, prefix = 'toy-workshop-offline:' + scope + ':';
// The page itself, what it cannot open without, and the rest. path: fingerprint, filled in by tools/build.py
const CORE = /*CORE*/{}, NEED = /*NEED*/{}, EXTRA = /*EXTRA*/{};
const FILES = {...NEED, ...EXTRA};
const coreName = prefix + 'core:__REVISION__', filesName = prefix + 'files';
const at = path => new URL(path, scope).href, keyed = path => at(path) + '?' + FILES[path];
const print = async data => [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);

// Exactly the file this version expects, or an error: first as the browser has it, then fresh from the network.
async function sure(path, mark) {
  for (const cache of ['no-cache', 'reload']) {
    const got = await fetch(new Request(at(path), {cache})); if (!got.ok) continue; const data = await got.arrayBuffer();
    if (await print(data) === mark) return new Response(data, {headers:{'content-type':got.headers.get('content-type') || 'application/octet-stream'}});
  }
  throw Error('not the file this version expects: ' + path);
}
self.addEventListener('install', event => {
  // A failed download must not retire the previous working version. Files that did not change are already here and are not fetched again.
  event.waitUntil((async () => {
    const cache = await caches.open(coreName), files = await caches.open(filesName), todo = Object.keys(NEED);
    await Promise.all([0,1,2,3,4,5].map(async () => { while (todo.length) { const path = todo.shift(); if (!await files.match(keyed(path))) await files.put(keyed(path), await sure(path, NEED[path])); } }));
    for (const path of Object.keys(CORE)) await cache.put(at(path), await sure(path, CORE[path]));
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith(prefix) && name !== coreName && name !== filesName) await caches.delete(name);
    const files = await caches.open(filesName), wanted = new Set(Object.keys(FILES).map(keyed));
    for (const request of await files.keys()) if (!wanted.has(request.url)) await files.delete(request);
    await self.clients.claim();
  })());
});
async function core(path) {
  return await (await caches.open(coreName)).match(at(path)) || new Response('Part of the game is missing. Connect to the internet and open it again.', {status:503});
}
// From the phone if it is there; otherwise from the network, and kept if it is exactly the file this version expects.
async function extra(path) {
  const cache = await caches.open(filesName), kept = await cache.match(keyed(path)); if (kept) return kept;
  const got = await fetch(new Request(at(path), {cache:'no-cache'})); if (!got.ok) return got;
  const data = await got.arrayBuffer(), headers = {'content-type':got.headers.get('content-type') || 'application/octet-stream'};
  if (await print(data) === FILES[path]) try { await cache.put(keyed(path), new Response(data, {headers})); } catch { /* no room left: it still plays while online */ }
  return new Response(data, {headers});
}
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = event.request.url.split(/[?#]/)[0]; if (!url.startsWith(scope)) return;
  const path = decodeURIComponent(url.slice(scope.length)), page = event.request.mode === 'navigate' && (path === '' || path === 'index.html');
  if (page || Object.hasOwn(CORE, path)) event.respondWith(core(page ? 'index.html' : path));
  else if (Object.hasOwn(FILES, path)) event.respondWith(extra(path));
});
// The page asks what is still missing, then fetches those files itself; asking for a file is what stores it.
self.addEventListener('message', event => {
  if (event.data !== 'workshop-offline-check' || !event.ports[0]) return;
  event.waitUntil((async () => {
    const cache = await caches.open(coreName), files = await caches.open(filesName), here = new Set((await files.keys()).map(r => r.url));
    const whole = (await Promise.all(Object.keys(CORE).map(path => cache.match(at(path))))).every(Boolean);   // a missing picture is simply among the missing ones, and comes back
    event.ports[0].postMessage({core:whole, total:Object.keys(FILES).length, missing:Object.keys(FILES).filter(path => !here.has(keyed(path)))});
  })().catch(() => event.ports[0].postMessage({core:false, total:0, missing:[]})));
});
