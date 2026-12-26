/* Keeps the whole app on the phone, so it opens with no internet. dev/stamp.py writes the next two lines: a new version = a new list. */
const VERSION = '776fc8a0';
const FILES = {"app.js": "997d77943d21a575", "film/film.css": "92e3ccf06d1786e9", "film/film.js": "3a0ee10f4af119f9", "film/mediabunny.LICENSE.txt": "3f3d9e0024b1921b", "film/mediabunny.min.mjs": "e3792bdb58f6ea8d", "fonts/big-shoulders-800.woff2": "088f423f09136bc9", "fonts/instrument-sans.woff2": "2ee17598a98d8a59", "host.js": "df9c353edd9402d6", "icons/icon-180.png": "47783d78a563b76f", "icons/icon-192.png": "ec410159b23d37e4", "icons/icon-512.png": "cdcf9d5d5c998e00", "index.html": "ca7d46e1e0e8b45e", "manifest.webmanifest": "1ec2da16844e9665", "moment.js": "87ab3773336a524a", "plan.js": "1ddd5218204c9c8a", "run.html": "53a303d4e8485b36", "store.js": "27a394292e4f8389", "style.css": "970a90d334cffa95"};
const NAME = 'dash-shell-' + VERSION, ROOT = new URL('./', location).pathname;
const type = f => ({ html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', txt: 'text/plain; charset=utf-8', css: 'text/css; charset=utf-8', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json', wasm: 'application/wasm', json: 'application/json', svg: 'image/svg+xml' })[f.split('.').pop()] || 'application/octet-stream';
const fresh = f => fetch(new Request(ROOT + f, { cache: 'reload', credentials: 'omit' })).then(r => { if (!r.ok || r.redirected) throw Error(f + ' ' + r.status); return r.arrayBuffer(); });
const keep = (c, f, b) => c.put(ROOT + f, new Response(b, { headers: { 'Content-Type': type(f) } }));
const sum = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join('');

// A new version only counts when every single file arrived and is the right one. Otherwise the old version just stays, and the browser tries again later
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(NAME), names = Object.keys(FILES);
  try {
    for (let i = 0; i < names.length; i += 4) await Promise.all(names.slice(i, i + 4).map(async f => { const had = await c.match(ROOT + f); if (had && await sum(await had.arrayBuffer()) === FILES[f]) return; const b = await fresh(f); if (await sum(b) !== FILES[f]) throw Error(f + ' is not the new one yet'); await keep(c, f, b); }));
  } catch (x) { if (!self.registration.active) await caches.delete(NAME); throw x; }
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('dash-shell-') && k !== NAME) await caches.delete(k);
  await self.clients.claim();
})()));
const whole = async () => { const c = await caches.open(NAME); return (await Promise.all(Object.keys(FILES).map(f => c.match(ROOT + f)))).every(Boolean); };
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); if (e.data === 'version') e.waitUntil(whole().then(w => e.source.postMessage({ version: VERSION, whole: w }))); });

const SORRY = '<!doctype html><meta name=viewport content="width=device-width"><title>Dashboard</title><body style="background:#0d0e11;color:#f4f1e8;font:18px system-ui;padding:20vh 24px"><p>No internet, and this phone lost its copy of the app. What you saved is still here.</p><p><a style="color:#ffc629" href="./">Try again</a></p>';
const give = async (f, page, again) => {
  const c = await caches.open(NAME);
  if (again) try { const all = await Promise.all(Object.keys(FILES).map(async n => [n, await fresh(n)])); for (const [n, b] of all) await keep(c, n, b); self.registration.update().catch(() => {}); } catch {} // "Tap to try again": everything new from the net, or nothing
  const hit = await c.match(ROOT + f); if (hit) return hit;
  try { const b = await fresh(f); await keep(c, f, b); return await c.match(ROOT + f); } catch {
    return page ? new Response(SORRY, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }) : new Response('', { status: 504 });
  }
};
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(ROOT)) return;
  let f = u.pathname.slice(ROOT.length) || 'index.html'; const page = r.mode === 'navigate' && r.destination !== 'iframe';
  if (page && !(f in FILES)) { if (/\.\w+$/.test(f)) return; f = 'index.html'; }
  if (f in FILES) e.respondWith(give(f, page, page && /[?&]fresh/.test(u.search)));
});
