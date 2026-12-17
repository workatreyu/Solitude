// Service worker for the stand-alone Solitude app. It keeps a copy of every file so the app opens with no connection.
// VERSION changes whenever any file changes, which makes the browser fetch a fresh copy of everything once.
var VERSION = '2026.12.17-8bf2d8';
var CACHE = 'solitude-' + VERSION;
var FILES = ["./", "index.html", "data.js", "app.js", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "quest/", "quest/index.html", "quest/data.js", "quest/videos.js", "quest/app.js", "quest/manifest.webmanifest", "icons/quest-180.png", "icons/quest-192.png", "icons/quest-512.png"];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('solitude-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// Cached copy first, network only for anything that was not cached. A page request that fails falls back to the app shell.
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  if (u.origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(r, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(r).catch(function () {
        if (r.mode === 'navigate') return c.match('index.html');
        return new Response('', { status: 504, statusText: 'Offline' });
      });
    });
  }));
});
