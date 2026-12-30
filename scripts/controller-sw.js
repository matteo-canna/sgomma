// Prima la rete, poi la memoria: chi apre il controller con internet ha sempre la versione che c'è online, uguale a quella del Mac.
// La memoria serve quando internet non c'è, o non risponde in fretta. I file in /assets hanno l'impronta nel nome: quelli in memoria sono sempre giusti.
const WAIT = 2500;
self.addEventListener('install', e => e.waitUntil(caches.open(cacheName).then(cache =>
  cache.addAll(files.map(path => new Request(path,{cache:'reload'}))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys =>
  Promise.all(keys.filter(k=>k.startsWith('ff-pad-') && k!==cacheName).map(k=>caches.delete(k))))));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin!==location.origin || e.request.method!=='GET') return;
  const path = u.pathname==='/pad.html' ? '/pad' : u.pathname;
  if (!files.includes(path)) return;
  const kept = () => caches.open(cacheName).then(cache => cache.match(path));
  if (path.startsWith('/assets/')) return e.respondWith(kept().then(r => r || fetch(e.request)));
  const live = fetch(e.request).then(r => { if (!r.ok) throw new Error(r.status); return r; });
  const late = new Promise(ok => setTimeout(ok,WAIT)).then(kept).then(r => r || live);
  e.respondWith(Promise.race([live,late]).catch(() => kept().then(r => r || fetch(e.request))));
});
