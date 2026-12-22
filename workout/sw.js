// Keeps a copy of every file so the notebook opens with no connection. Change VERSION whenever a file changes.
var VERSION = '2026.12.22-2';
var CACHE = 'workout-' + VERSION;
var FILES = ['./', 'index.html', 'app.js', 'manifest.webmanifest', 'fonts/patrick-hand.woff2', 'fonts/crayon.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('workout-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(e.request, { ignoreSearch: true }).then(function (hit) {
      return hit || fetch(e.request).catch(function () {
        return e.request.mode === 'navigate' ? c.match('index.html') : new Response('', { status: 504 });
      });
    });
  }));
});
