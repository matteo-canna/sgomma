// Il browser attiva il nuovo worker solo dopo la chiusura delle finestre della versione precedente.
self.addEventListener('install', e => e.waitUntil(caches.open(cacheName).then(cache =>
  cache.addAll(files.map(path => new Request(path,{cache:'reload'}))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys =>
  Promise.all(keys.filter(k=>k.startsWith('ff-pad-') && k!==cacheName).map(k=>caches.delete(k))))));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin!==location.origin || e.request.method!=='GET') return;
  const path = u.pathname==='/pad.html' ? '/pad' : u.pathname;
  if (!files.includes(path)) return;
  e.respondWith(caches.open(cacheName).then(async cache => (await cache.match(path)) || fetch(e.request)));
});
