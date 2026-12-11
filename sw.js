/* G OffSec service worker — offline app shell + runtime cache for chapters & audio */
const VER = 'goffsec-v2';
const SHELL = [
  './', './index.html', './styles.css', './app.js',
  './manifest.webmanifest', './content/library.json',
  './icon/icon-192.png', './icon/icon-512.png', './icon/favicon.png'
];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(VER).then(c => Promise.allSettled(SHELL.map(u => c.add(u)))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  // the download library (/books/) and range requests go straight to the network
  if (url.pathname.indexOf('/books/') !== -1 || req.headers.has('range')) return;
  // cache-first: content (chapters, audio, icons) persists offline after first view
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res && res.ok) { const copy = res.clone(); caches.open(VER).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => hit))
  );
});
