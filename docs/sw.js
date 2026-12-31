// Lets the planner open without internet. It keeps copies of the app's own files only, never anything a person writes.
const NAME = 'planner-99e7326098', OWN = ['./', 'planner.js', 'app.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'fonts/Marcellus-400.woff2', 'fonts/AlegreyaSans-400.woff2', 'fonts/AlegreyaSans-500.woff2', 'fonts/AlegreyaSans-400i.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(OWN.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
// other apps can live on the same address, so only this app's old copies are removed
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('planner-') && k !== NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return;
  // a new version arrives as a new NAME with all its files at once, so page and program always fit together
  e.respondWith(caches.open(NAME).then(c => c.match(r.mode === 'navigate' ? './' : r, { ignoreSearch: true })).then(x => x || fetch(r)));
});
