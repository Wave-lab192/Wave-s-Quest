/* Wave's Quest service worker: network first, so updates arrive right away; falls back to the cache when offline. */
const CACHE = 'wq-v43';
const CORE = ['./', 'index.html', 'css/style.css', 'js/art.js', 'js/art_hd.js', 'js/art_gem.js', 'js/camp_art.js', 'js/cloud.js', 'js/sync.js', 'js/study_data.js', 'js/game.js', 'js/os.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
