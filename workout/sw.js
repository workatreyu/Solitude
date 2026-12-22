// Keeps a copy of every file so the notebook opens with no connection. Change VERSION whenever a file changes.
var VERSION = '2026.12.22-30';
var CACHE = 'workout-' + VERSION;
var FILES = ['./', 'index.html', 'style.css', 'plan.js', 'brain.js', 'crayon.js', 'pen.js', 'turn.js', 'sound.js', 'app.js', 'manifest.webmanifest', 'fonts/patrick-hand.woff2', 'fonts/marker.woff2', 'fonts/crayon.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
var MOVES = 'abd body bss calf calf1 cgpu conc cru csr cu cur dbp dcsr dlu dohe drdl ext fly gob half ham hang hero0 hero1 hero2 hero3 hero4 hero5 hero6 hero7 hero8 hero9 icu iip inc iso lat lean leg lu nap nba neu nfr ohe pec pray pre pu pull push rdl rear rfly row shr sla slc walk wcr wide yra ytb'.split(' '); /* moves */
var DRAWINGS = MOVES.map(function (m) { return 'moves/' + m + '.bin'; });
function fresh(f) { return new Request(f, { cache: 'reload' }); }
// drawings that didn't make it the first time are picked up later, one bad download never stops the notebook
function fill(c) {
  return Promise.all(DRAWINGS.map(function (f) {
    return c.match(f).then(function (hit) { return hit || c.add(fresh(f)).catch(function () {}); });
  }));
}
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(FILES.map(fresh)).then(function () { return fill(c); });
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    var old = ks.filter(function (k) { return k.indexOf('workout-') === 0 && k !== CACHE; });
    return Promise.all(old.map(function (k) { return caches.delete(k); })).then(function () { return self.clients.claim(); }).then(function () {
      // the first notebook can't tell anyone a new one is here, so open it for them (everything typed is already saved)
      if (!old.some(function (k) { return /^workout-2026\.12\.22-[12]$/.test(k); })) return;
      // not waited for: the reload needs this worker to be finished starting first
      return self.clients.matchAll({ type: 'window' }).then(function (cs) { cs.forEach(function (c) { if (c.navigate) c.navigate(c.url).catch(function () {}); }); });
    });
  }));
});
self.addEventListener('message', function (e) {
  if (e.data === 'fill') e.waitUntil(caches.open(CACHE).then(fill));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(e.request, { ignoreSearch: true }).then(function (hit) {
      return hit || fetch(e.request).then(function (r) {
        if (r.ok && /\/moves\/\w+\.bin$/.test(u.pathname)) c.put(e.request, r.clone());
        return r;
      }).catch(function () {
        return e.request.mode === 'navigate' ? c.match('index.html') : new Response('', { status: 504 });
      });
    });
  }));
});
