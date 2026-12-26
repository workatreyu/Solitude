/* Film a job. He films a finished room, the phone makes the clips small and sends them to his PC through the private box. The PC makes the page.
   Nothing here talks to anything but api.gh and api.docs. How to plug it in: JOINTS.md */
const HERE = new URL('.', import.meta.url);
const PART = 4 * 1024 * 1024;          // one piece on the way to the PC. The box takes bigger ones, but a lost piece costs less this way
const LONG = 1920, FPS = 30, RATE = 8e6, FINE = 10e6, KEEP = 60, INBOX = 30;   // FINE: a clip under this many bits a second is small enough already. KEEP: seconds of one clip that are sent
const PHOTO = 3000;
const SHOTS = [
  { id: 'door', name: 'From the doorway', how: 'Stand in the doorway. Turn slowly from one wall to the other.', secs: 'Ten seconds.', art: [120, 146, -34, 34] },
  { id: 'best', name: 'The best part', how: 'The thing you would show a friend. Stand two steps back. Turn slowly across it.', secs: 'Ten seconds.', art: [92, 92, -26, 30] },
  { id: 'sink', name: 'The sink', how: 'Stand still, sink in the middle. Turn slowly from one side to the other.', secs: 'Ten seconds.', art: [168, 84, -24, 24] },
  { id: 'close', name: 'Close up', how: 'One detail: a handle, a joint, the tile. Get close and hold still. Don\'t turn.', secs: 'Five seconds.', art: [170, 58, 0, 0] },
  { id: 'back', name: 'Looking back out', how: 'Stand at the far end and film back to the door. Turn slowly.', secs: 'Ten seconds.', art: [120, 44, 150, 210] }];
const KINDS = { practice: 'Practice', ours: 'Our own job', customer: 'A customer\'s' };
const HDRC = { codec: 'hevc', full: 'hvc1.2.4.L153.B0',   // tests put another one here, because Chrome on a server can't read or write this one
  // a clip of 1.2 KB with 16 known greys in iPhone HDR. The phone draws it once, so it knows if its own HDR colours come out right (test/make_check.py)
  strip: 'AAAAHGZ0eXBpc29tAAACAGlzb21pc28ybXA0MQAAA+1tb292AAAAbG12aGQAAAAAAAAAAAAAAAAAAAPoAAAAyAABAAABAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAADF3RyYWsAAABcdGtoZAAAAAMAAAAAAAAAAAAAAAEAAAAAAAAAyAAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAEAAAAABAAAAAEAAAAAAACRlZHRzAAAAHGVsc3QAAAAAAAAAAQAAAMgAAAQAAAEAAAAAAo9tZGlhAAAAIG1kaGQAAAAAAAAAAAAAAAAAADwAAAAMAFXEAAAAAAAtaGRscgAAAAAAAAAAdmlkZQAAAAAAAAAAAAAAAFZpZGVvSGFuZGxlcgAAAAI6bWluZgAAABR2bWhkAAAAAQAAAAAAAAAAAAAAJGRpbmYAAAAcZHJlZgAAAAAAAAABAAAADHVybCAAAAABAAAB+nN0YmwAAAEgc3RzZAAAAAAAAAABAAABEGh2YzEAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAABAABAAEgAAABIAAAAAAAAAAEVTGF2YzYwLjMxLjEwMiBsaWJ4MjY1AAAAAAAAAAAAAAAY//8AAAB5aHZjQwECIAAAAJAAAAAAAB7wAPz9+voAAA8DoAABABhAAQwB//8CIAAAAwCQAAADAAADAB6VmAmhAAEALEIBAQIgAAADAJAAAAMAAAMAHqAICBBNllZpJMrwFqEiQSCAAAADAIAAAA8EogABAAdEAcFytCJAAAAACmZpZWwBAAAAABNjb2xybmNseAAJABIACQAAAAAQcGFzcAAAAAEAAAABAAAAFGJ0cnQAAAAAAAAbWAAAG1gAAAAYc3R0cwAAAAAAAAABAAAABgAAAgAAAAAUc3RzcwAAAAAAAAABAAAAAQAAABJzZHRwAAAAACAQEBgYGAAAADhjdHRzAAAAAAAAAAUAAAABAAAEAAAAAAEAAAwAAAAAAQAABgAAAAACAAAAAAAAAAEAAAIAAAAAHHN0c2MAAAAAAAAAAQAAAAEAAAAGAAAAAQAAACxzdHN6AAAAAAAAAAAAAAAGAAAAXwAAABEAAAAPAAAAEAAAABAAAAAQAAAAFHN0Y28AAAAAAAAAAQAABBkAAABidWR0YQAAAFptZXRhAAAAAAAAACFoZGxyAAAAAAAAAABtZGlyYXBwbAAAAAAAAAAAAAAAAC1pbHN0AAAAJal0b28AAAAdZGF0YQAAAAEAAAAATGF2ZjYwLjE2LjEwMQAAAAhmcmVlAAAAt21kYXQAAAAGTgGTARKAAAAAUSgBrw7gNS2cUf//FfKOhcfzXkAPJ/4kuQW4X/EHrWIR8dbbBM8kbKcn7QGu0/0SyDtP3kkQ7vQCm675gMEuehAeFf62WBp+cuotPVn1WnrDdwAAAA0CAdApS+EMYdQlrwzAAAAACwIB4GSdeGG0gw94AAAADAAB4CT1X6LDOIcPWAAAAAwAAeBE11+iwyiHD1gAAAAMAAHghrf9RhnAhw9Y' };

/* ---- small things */
const nap = ms => new Promise(f => setTimeout(f, ms));
const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, '0')).join('');
const hexOf = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const MB = n => n >= 1e7 ? Math.round(n / 1e6) + ' MB' : n >= 1e5 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1000)) + ' KB';
const secs = n => Math.round(n) + (Math.round(n) === 1 ? ' second' : ' seconds');
const gitsha = async buf => { const b = new Uint8Array(buf), h = new TextEncoder().encode('blob ' + b.length + '\0'), a = new Uint8Array(h.length + b.length); a.set(h); a.set(b, h.length); return hexOf(await crypto.subtle.digest('SHA-1', a)); };
const b64 = buf => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = () => no(r.error); r.readAsDataURL(new Blob([buf])); });
const isPhoto = f => /^image\//.test(f.type) || /\.(jpe?g|png|heic|heif|webp)$/i.test(f.name || '');

/* ---- what he says about money and weeks. app/jobs.py has the same rules */
const SMALL = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20 };
export function weeks(t) {
  t = String(t || '').trim().replace(/[.\s]+$/, ''); const m = /^(\d+(?:\.\d+)?|[a-z]+)(?:\s*weeks?)?$/i.exec(t); if (!m) return t;
  const n = SMALL[m[1].toLowerCase()]; return n ? String(n) : /^\d/.test(m[1]) ? String(Number(m[1])) : t;
}
export function money(low, high) {
  const L = [low, high].map(x => String(x || '').trim()), t = L.filter(Boolean).join(' to '); if (!t) return '';
  const sign = /£|\bpounds?\b/i.test(t) ? '£' : /€|\beuros?\b/i.test(t) ? '€' : /¥|\byen\b/i.test(t) ? '¥' : '$';
  const N = [...t.replace(/(\d),(?=\d{3})/g, '$1').matchAll(/(\d+(?:\.\d+)?)\s*(k\b|thousand|grand|million|m\b)?/gi)].map(m => [Number(m[1]), /^m/i.test(m[2] || '') ? 1e6 : m[2] ? 1e3 : 0]);
  if (!N.length || N.length > 2) return t;
  if (N.length === 2 && !N[0][1] && N[1][1] && N[0][0] < 1000) N[0][1] = N[1][1];        // "58 to 66 thousand"
  const V = N.map(([n, x]) => Math.round(n * (x || 1))).sort((a, b) => a - b), f = n => sign + String(n).replace(/\B(?=(\d{3})+$)/g, ',');
  return V.length === 2 && V[0] !== V[1] ? f(V[0]) + ' to ' + f(V[1]) : f(V[0]);
}

/* ---- this phone's own storage, so nothing is lost when iPhone stops the page */
let dbp = null;
const open = () => dbp || (dbp = new Promise((ok, no) => {
  const q = indexedDB.open('dash-film', 1); q.onupgradeneeded = () => { q.result.createObjectStore('jobs', { keyPath: 'id' }); q.result.createObjectStore('bits'); };
  q.onsuccess = () => { const d = q.result; d.onclose = () => { dbp = null; }; d.onversionchange = () => { d.close(); dbp = null; }; ok(d); }; q.onerror = () => no(q.error);
}).catch(e => { dbp = null; throw e; }));
const tx = async (store, mode, fn, again) => {
  try { const d = await open(); return await new Promise((ok, no) => { const t = d.transaction(store, mode), q = fn(t.objectStore(store)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error || Error('not saved')); }); }
  catch (e) { if (again || (e && e.name === 'QuotaExceededError')) throw e; dbp = null; return tx(store, mode, fn, true); }
};
const bit = { get: k => tx('bits', 'readonly', s => s.get(k)), put: (k, v) => tx('bits', 'readwrite', s => { s.put(v, k); }), del: p => tx('bits', 'readwrite', s => { s.delete(IDBKeyRange.bound(p, p + '\uffff')); }) };

/* ---- what is in memory */
const jobs = new Map(), live = new Map(), stills = new Map(), sheets = new Map(), inbox = new Map(), ears = new Set(); let API = null, remote = {}, loaded = null, stopWatch = null;
const tell = () => { for (const f of [...ears]) try { f(); } catch (e) { console.error(e); } };
let slow = 0; const tick = () => { const n = performance.now(); if (n - slow > 200) { slow = n; tell(); } };
const save = j => tx('jobs', 'readwrite', s => { s.put(JSON.parse(JSON.stringify(j))); }).catch(e => { console.error(e); });
const list = j => SHOTS.map((_, i) => j.shots[i + 1]).filter(Boolean);
const toast = t => { try { API && API.toast && API.toast(t); } catch {} };
const load = () => loaded || (loaded = tx('jobs', 'readonly', s => s.getAll()).then(L => {
  for (const j of L || []) { if (j.step === 'inbox') { inbox.set(j.id, j); continue; } for (const s of Object.values(j.shots || {})) if (['look', 'shrink'].includes(s.state)) s.state = s.orig ? 'wait' : 'lost'; jobs.set(j.id, j); }
}).catch(e => { console.error(e); }));

/* ---- the screen stays on while it works */
let lamp = null, lighting = false;
async function hold() {
  const want = !document.hidden && (working || pushing.size > 0);
  if (!want) { if (lamp) { lamp.release().catch(() => {}); lamp = null; } return; }
  if (lamp || lighting || !navigator.wakeLock) return; lighting = true;
  try { lamp = await navigator.wakeLock.request('screen'); lamp.addEventListener('release', () => { lamp = null; }); } catch {} lighting = false;
}

/* ---- looking at a clip: how long, how big, a still, and what is wrong with it */
let libp = null; const lib = () => libp || (libp = import(new URL('mediabunny.min.mjs', HERE).href).catch(e => { libp = null; throw e; }));
const openClip = async file => { const m = await lib(), input = new m.Input({ source: new m.BlobSource(file), formats: m.ALL_FORMATS }), t = await input.getPrimaryVideoTrack(); if (!t) throw Error('no video in it'); return { m, input, t }; };
const pixels = c => c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data;
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const copy = (src, w, h) => { const c = canvas(w, h); c.getContext('2d', { willReadFrequently: true }).drawImage(src, 0, 0, w, h); return c; };
const jpeg = (c, q) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(Error('no picture')), 'image/jpeg', q));
const light = c => { const p = pixels(copy(c, 64, 36)), L = []; for (let i = 0; i < p.length; i += 4) L.push(.2126 * p[i] + .7152 * p[i + 1] + .0722 * p[i + 2]); L.sort((a, b) => a - b); return { mean: L.reduce((a, b) => a + b, 0) / L.length, top: L[Math.floor(L.length * .9)] }; };
// how far a line of brightness moved between two frames, in small pixels
const slide = (a, b) => {
  const n = a.length, R = Math.floor(n / 6), cost = []; let best = 0;
  for (let s = -R; s <= R; s++) { let d = 0, k = 0; for (let i = Math.max(0, s); i < Math.min(n, n + s); i++) { d += Math.abs(a[i] - b[i - s]); k++; } cost.push(d / k); if (d / k < cost[best]) best = cost.length - 1; }
  const l = cost[best - 1], m = cost[best], r = cost[best + 1]; return best - R + (l !== undefined && r !== undefined && l + r - 2 * m > 1e-6 ? (l - r) / (2 * (l + r - 2 * m)) : 0);
};
const lines = c => { const p = pixels(c), W = c.width, H = c.height, x = new Float64Array(W), y = new Float64Array(H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const v = p[(j * W + i) * 4 + 1]; x[i] += v / H; y[j] += v / W; } return [x, y].map(a => { const m = a.reduce((q, v) => q + v, 0) / a.length; return a.map(v => v - m); }); };
const shake = L => { // steady turning is fine. Jumping back and forth is not
  const M = []; for (let i = 1; i < L.length; i++) M.push([slide(L[i - 1][0], L[i][0]) / 160, slide(L[i - 1][1], L[i][1]) / 160]);
  let s = 0, n = 0; for (let i = 1; i < M.length; i++) { s += (M[i][0] - M[i - 1][0]) ** 2 + (M[i][1] - M[i - 1][1]) ** 2; n++; } return n > 4 ? Math.sqrt(s / n) : 0;
};
const even = (T, n) => Array.from({ length: n }, (_, i) => T * (i + .5) / n);
async function byPlayer(file, want, long) { // phones that can't take a clip apart can still play it
  const v = document.createElement('video'), u = URL.createObjectURL(file); v.muted = true; v.playsInline = true; v.preload = 'auto';
  const on = (e, ms) => new Promise((ok, no) => { v.addEventListener(e, ok, { once: true }); v.addEventListener('error', () => no(Error('will not play')), { once: true }); setTimeout(() => no(Error('too slow')), ms); });
  try {
    const a = on('loadeddata', 8000); v.src = u; v.load(); await a; if (!v.videoWidth) throw Error('no picture'); const T = Number.isFinite(v.duration) ? v.duration : 0, out = [], k = Math.min(1, long / Math.max(v.videoWidth, v.videoHeight));
    for (const t of want(T)) { const b = on('seeked', 8000); v.currentTime = Math.max(.01, t); await b; out.push({ c: copy(v, Math.round(v.videoWidth * k), Math.round(v.videoHeight * k)), t }); }
    return { secs: T, w: v.videoWidth, h: v.videoHeight, out };
  } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(u); }
}
/* HDR on a normal canvas comes out too dark or too bright, and every browser does it its own way. So draw the strip of known greys once, see how far off it is, and put every still right by that. */
const maps = {}; export const colours = way => maps[way] || (maps[way] = (async () => {
  const f = new Blob([Uint8Array.from(atob(HDRC.strip), c => c.charCodeAt(0))], { type: 'video/mp4' }); let c;
  if (way === 'player') c = (await byPlayer(f, () => [.05], 256)).out[0].c; else { const { m, input, t } = await openClip(f); c = copy((await new m.CanvasSink(t).getCanvas(0)).canvas, 256, 64); input.dispose && input.dispose(); }
  const p = pixels(c), got = [...Array(16)].map((_, i) => p[((16 + 32 * (i >> 3)) * 256 + 16 + 32 * (i % 8)) * 4 + 1]), off = Math.max(...got.map((g, i) => Math.abs(g - i * 17))); if (off < 5) return { off, map: null };
  if (got.filter(g => g > 252).length > 2 || got.some((g, i) => i && g < got[i - 1])) return { off, map: null, lost: true };       // bright parts are gone, nothing brings those back
  const map = new Uint8ClampedArray(256); for (let v = 0, i = 0; v < 256; v++) { while (i < 14 && v > got[i + 1]) i++; const a = got[i], b = got[i + 1]; map[v] = 17 * (i + (b > a ? Math.max(0, Math.min(1, (v - a) / (b - a))) : 0)); } return { off, map };
})().catch(e => { console.warn('colours:', e); return { off: 99, map: null }; }));
const right = (c, k) => { if (!k.map) return c; const x = c.getContext('2d', { willReadFrequently: true }), d = x.getImageData(0, 0, c.width, c.height), p = d.data; for (let i = 0; i < p.length; i += 4) { p[i] = k.map[p[i]]; p[i + 1] = k.map[p[i + 1]]; p[i + 2] = k.map[p[i + 2]]; } x.putImageData(d, 0, 0); return c; };
// stills from a clip, right way up and in the right colours
async function frames(file, want, long = 900, peek) { // peek gets the first one, so he sees something at once
  let bright = false;
  try {
    const { m, input, t } = await openClip(file), w = await t.getDisplayWidth(), hh = await t.getDisplayHeight(), T = await t.computeDuration(); bright = await t.hasHighDynamicRange();
    if (typeof VideoDecoder !== 'undefined' && await t.canDecode()) {
      const [W, H] = fit(w, hh, long), out = [], k = bright ? await colours('coder') : {};
      for await (const f of new m.CanvasSink(t, { width: W, height: H, fit: 'fill', poolSize: 1 }).canvasesAtTimestamps(want(T))) if (f) { out.push({ c: right(copy(f.canvas, W, H), k), t: f.timestamp }); if (peek && out.length === 1) peek(out[0].c); }
      input.dispose && input.dispose(); if (out.length) return { secs: T, w, h: hh, out };
    }
  } catch (e) { console.warn('frames:', e); }
  const r = await byPlayer(file, want, long); if (bright) { const k = await colours('player'); for (const f of r.out) right(f.c, k); } return r;
}
/* ---- one picture with 8 to 12 stills, so Claude can see a whole clip without getting the clip */
const clock = (t, fine) => Math.floor(t / 60) + ':' + (fine ? (t % 60).toFixed(1).padStart(4, '0') : String(Math.floor(t % 60)).padStart(2, '0'));
async function grid(cells) {
  const n = cells.length, tall = cells.filter(x => x.c.height > x.c.width).length * 2 > n, ref = (cells.find(x => (x.c.height > x.c.width) === tall) || cells[0]).c, r = ref.width / ref.height, G = 6; let cols = 1, best = 1e9;
  for (let k = 1; k <= n; k++) { const rows = Math.ceil(n / k), q = Math.abs(Math.log(k * r / rows / 1.4)) + (k * rows - n) * .2; if (q < best) { best = q; cols = k; } }
  const rows = Math.ceil(n / cols), cw = Math.floor(Math.min((LONG - G * (cols - 1)) / cols, (LONG - G * (rows - 1)) / rows * r)), ch = Math.round(cw / r), out = canvas(cols * cw + G * (cols - 1), rows * ch + G * (rows - 1)), x = out.getContext('2d'), px = Math.max(20, Math.round(Math.min(cw, 640) * .05));
  x.fillStyle = '#0d0e11'; x.fillRect(0, 0, out.width, out.height); x.imageSmoothingQuality = 'high'; x.font = '600 ' + px + 'px Instrument, system-ui, sans-serif'; x.textBaseline = 'middle';
  cells.forEach(({ c, say }, i) => { const X = i % cols * (cw + G), Y = Math.floor(i / cols) * (ch + G), k = Math.min(cw / c.width, ch / c.height), w = c.width * k, q = c.height * k; x.drawImage(c, X + (cw - w) / 2, Y + (ch - q) / 2, w, q); if (say) { const tw = Math.min(cw, x.measureText(say).width + px * .8); x.fillStyle = 'rgba(13,14,17,.78)'; x.fillRect(X, Y + ch - px * 1.6, tw, px * 1.6); x.fillStyle = '#f4f1e8'; x.fillText(say, X + px * .4, Y + ch - px * .78, cw - px * .8); } });
  return under(out);
}
async function under(c) { let b; for (const q of [.86, .8, .74, .66, .58, .5]) { b = await jpeg(c, q); if (b.size <= 390000) return b; } return under(copy(c, Math.round(c.width * .85), Math.round(c.height * .85))); }
const many = T => T < 4 ? 8 : T < 9 ? 9 : 12;
export async function sheet(items) { // [{file, name}]
  const cells = [], one = items.length === 1;
  for (const { file, name } of items.slice(0, 12)) {
    if (isPhoto(file)) { const im = await picture(file), c = copy(im.src, ...fit(im.w, im.h, one ? LONG : 900)); im.done(); if (one) return under(c); cells.push({ c, say: name }); continue; }
    const k = one ? 0 : Math.max(1, Math.floor(12 / items.length)), F = await frames(file, T => even(T, k || many(T)), one ? 900 : 640); for (const f of F.out) cells.push({ c: f.c, say: (name && !one ? name + ' ' : '') + clock(f.t, F.secs < 12) });
  }
  if (!cells.length) throw Error('nothing to show'); return grid(cells);
}
export async function look(file, peek) {
  const o = { warn: [] }; let still = null;
  if (isPhoto(file)) { const im = await picture(file), c = copy(im.src, ...fit(im.w, im.h, LONG)); o.w = im.w; o.h = im.h; im.done(); still = copy(c, ...fit(o.w, o.h, 480)); o.sheet = await under(c); }
  else {
    let steady = null;
    try {
      const { m, input, t } = await openClip(file);
      o.w = await t.getDisplayWidth(); o.h = await t.getDisplayHeight(); o.codec = await t.getCodec(); o.hdr = await t.hasHighDynamicRange(); o.secs = await t.computeDuration();
      const st = await t.computePacketStats(); o.fps = Math.round(st.averagePacketRate); o.rate = st.averageBitrate;
      if (typeof VideoDecoder !== 'undefined' && await t.canDecode()) steady = async () => {
        const mid = o.secs / 2, L = []; let last = -1;
        for await (const f of new m.CanvasSink(t, { width: 160, height: 90, fit: 'fill', poolSize: 1 }).canvases(Math.max(0, mid - .7), mid + .7)) if (f.timestamp - last > .06) { last = f.timestamp; L.push(lines(f.canvas)); }
        o.shake = shake(L); input.dispose && input.dispose();
      }; else input.dispose && input.dispose();
    } catch (e) { console.warn('look:', e); }
    try {
      const F = await frames(file, T => even(T, many(T)), 900, peek); o.w = o.w || F.w; o.h = o.h || F.h; o.secs = o.secs || F.secs; const c = F.out[Math.floor(F.out.length * .4)].c; still = copy(c, ...fit(c.width, c.height, 480));
      o.sheet = await grid(F.out.map(f => ({ c: f.c, say: clock(f.t, F.secs < 12) })));
    } catch (e) { console.warn('stills:', e); o.blind = true; }
    if (steady) await steady().catch(e => console.warn('steady:', e));
  }
  if (still) { const l = light(still); o.light = l.mean; o.top = l.top; o.still = await (await jpeg(still, .8)).arrayBuffer(); }
  o.warn = warnings(o, isPhoto(file)); return o;
}
function warnings(o, photo) {
  const w = [], small = Math.min(o.w || 9999, o.h || 9999);
  if (small < 700) w.push('small');
  if (o.w && o.h > o.w) w.push('upright');
  if (!photo && o.secs && o.secs < 4.8) w.push('short');
  if (!photo && o.secs > 30) w.push(o.secs > KEEP ? 'toolong' : 'long');
  if (o.light !== undefined && o.light < 45 && o.top < 95) w.push('dark');
  if (o.shake > .012) w.push('shaky');
  if (o.blind) w.push('blind');
  return w;
}
const SAY = {
  small: (s, close) => 'This one is small: ' + s.w + ' by ' + s.h + ' dots. It will look soft.' + (s.from === 'film' ? ' iPhone does that when a web app films. Film it in the Camera app, then tap Pick from Photos.' : ''),
  upright: () => 'This one is upright. Hold the phone sideways, or a big screen gets dark sides.',
  short: (s, close) => 'Only ' + secs(s.secs) + '.' + (close ? ' Five is right.' : ' Ten is right.'),
  long: s => secs(s.secs) + '. Ten is enough. The PC picks the best part.',
  toolong: s => secs(s.secs) + ' is long. Only the first minute is sent.',
  dark: () => 'It looks dark. Turn every light on and open the blinds.',
  shaky: () => 'It shakes. Stand still, elbows on your ribs, and turn slower.',
  blind: () => 'This phone can\'t show a picture of it here. Your PC can still use it.' };

/* ---- making it small */
const fit = (w, h, long) => { const k = Math.min(1, long / Math.max(w, h)); return [w, h].map(x => Math.max(2, Math.round(x * k / 2) * 2)); };
async function picture(file) {
  try { const b = await createImageBitmap(file, { imageOrientation: 'from-image' }); return { src: b, w: b.width, h: b.height, done: () => b.close() }; } catch {}
  const im = new Image(), u = URL.createObjectURL(file); im.src = u; try { await im.decode(); } catch (e) { URL.revokeObjectURL(u); throw e; }
  return { src: im, w: im.naturalWidth, h: im.naturalHeight, done: () => URL.revokeObjectURL(u) };
}
async function photo(file) { // drawn again from the dots, so the place, the time and the phone's name are gone
  const im = await picture(file), [w, h] = fit(im.w, im.h, PHOTO), c = copy(im.src, w, h); im.done(); const blob = await jpeg(c, .92); c.width = c.height = 1; return { blob, how: 'shrunk', w, h };
}
// the two clips side by side at three moments. A coder that fails on a phone gives black or green frames, and nobody would know
export async function apart(a, b) {
  const A = await openClip(a), B = await openClip(b), T = Math.min(await A.t.computeDuration(), await B.t.computeDuration()), at = [.15, .5, .85].map(x => x * T); let worst = 0;
  const [x, y] = [A, B].map(q => new q.m.CanvasSink(q.t, { width: 64, height: 36, fit: 'fill' }));
  for (const t of at) { // one frame early or late is the same clip: when he swings the phone, two neighbours look nothing alike
    const p = await x.getCanvas(t); if (!p) return 255; const P = pixels(copy(p.canvas, 64, 36)); let near = 255;
    for (const o of [0, -1 / FPS, 1 / FPS]) { const q = await y.getCanvas(Math.max(0, t + o)); if (!q) continue; const Q = pixels(copy(q.canvas, 64, 36)); let d = 0; for (let i = 0; i < P.length; i += 4) d += Math.abs(P[i] - Q[i]) + Math.abs(P[i + 1] - Q[i + 1]) + Math.abs(P[i + 2] - Q[i + 2]); near = Math.min(near, d / (P.length / 4 * 3)); if (near < 4) break; }
    worst = Math.max(worst, near);
  }
  for (const q of [A, B]) q.input.dispose && q.input.dispose(); return worst;
}
const target = m => { const t = new m.BufferTarget(); return [t, new m.Output({ format: new m.Mp4OutputFormat({ fastStart: 'in-memory' }), target: t })]; };
const done = (t, how, o) => ({ blob: new Blob([t.buffer], { type: 'video/mp4' }), how, ...o });
async function convert(file, video, end, onp) { // goes through the picture part only: no sound, no place, no notes the phone wrote
  const { m, input, t } = await openClip(file), [tg, output] = target(m), first = t.id;
  const c = await m.Conversion.init({ input, output, showWarnings: false, tags: {}, trim: end ? { start: 0, end } : undefined, audio: { discard: true }, video: v => v.id === first ? video : { discard: true }, ...(video.copy ? { copy: { mode: 'forced', shiftTolerance: Infinity } } : {}) });
  if (!c.isValid) throw Error('can\'t: ' + c.discardedTracks.map(x => x.reason).join());
  if (onp) c.onProgress = onp; await c.execute(); input.dispose && input.dispose(); if (!tg.buffer || tg.buffer.byteLength < 2000) throw Error('came out empty'); return tg;
}
async function hdr(file, end, onp) { // 10-bit in, 10-bit out, colours untouched. No canvas in between, that would grey them
  const { m, input, t } = await openClip(file); const w = await t.getCodedWidth(), h = await t.getCodedHeight(), rate = Math.max(w, h) > LONG ? 2 * RATE : RATE;
  if (typeof VideoEncoder === 'undefined' || !(await VideoEncoder.isConfigSupported({ codec: HDRC.full, width: w, height: h, bitrate: rate, framerate: FPS })).supported) throw Error('no 10-bit coder');
  const [tg, out] = target(m), src = new m.VideoSampleSource({ codec: HDRC.codec, fullCodecString: HDRC.full, quality: new m.Quality({ bitrate: rate }), keyFrameInterval: 1, transform: { frameRate: FPS } });
  out.addVideoTrack(src, { rotation: await t.getRotation() }); await out.start(); const T = Math.min(end || 1e9, await t.computeDuration());
  try { for await (const s of new m.VideoSampleSink(t).samples(0, end || Infinity)) { s.setRotation(0); await src.add(s); s.close(); if (onp) onp(s.timestamp / T); } await out.finalize(); } catch (e) { out.cancel().catch(() => {}); throw e; }
  input.dispose && input.dispose(); const blob = new Blob([tg.buffer]); const z = await openClip(blob); if (!await z.t.hasHighDynamicRange()) throw Error('lost its colours'); return tg;
}
export async function small(file, onp = () => {}) {
  const { t, input } = await openClip(file), w = await t.getDisplayWidth(), h = await t.getDisplayHeight(), codec = await t.getCodec(), bright = await t.hasHighDynamicRange(), T = await t.computeDuration(), st = await t.computePacketStats();
  input.dispose && input.dispose(); const end = T > KEEP + 1 ? KEEP : 0, plain = codec === 'avc' || codec === 'hevc', fine = st.averageBitrate <= FINE && Math.max(w, h) <= LONG && plain;
  const same = async how => done(await convert(file, { copy: 1 }, end), how, { w, h, hdr: bright }); // same picture, only the sound and the hidden notes left out
  if (fine) return same('copied');
  if (typeof VideoEncoder === 'undefined' || typeof VideoDecoder === 'undefined') return same('copied');
  try {
    const [W, H] = fit(w, h, LONG), rate = Math.round(RATE * Math.min(1, W * H / (1920 * 1080))), m = await lib();
    let ten = null; if (bright) try { ten = await hdr(file, end, onp); } catch (e) { if (hidden) throw e; console.warn('10-bit:', e); if ((await colours('coder')).off > 8) throw e; }
    const tg = ten || await convert(file, { codec: 'avc', width: W, height: H, fit: 'fill', frameRate: FPS, allowTransformationMetadata: false, forceTranscode: true, quality: new m.Quality({ bitrate: rate }), keyFrameInterval: 1 }, end, onp);
    const r = done(tg, 'shrunk', ten ? { w, h, hdr: true } : { w: W, h: H }), body = st.averageBitrate / 8 * (end || T);
    if (r.blob.size > body * .9) { if (plain) return same('copied'); }
    r.off = await apart(file, r.blob); if (r.off > 14) throw Error('came out wrong: ' + r.off.toFixed(1));
    return r;
  } catch (e) { if (hidden) throw e; console.warn('shrink:', e); const r = await same('copied'); r.why = String(e && e.message || e).slice(0, 120); return r; }
}

/* ---- the line of work: one clip at a time, on its own, while he films the next one */
let working = false, hidden = false;   // hidden: iPhone put the page to sleep while a clip was being made. Then the coder dies and the clip starts over
const whole = async (j, s) => {
  const f = live.get(s.t); if (f) return f; if (!s.orig) return null;
  const L = []; for (let i = 0; i < s.orig; i++) { const b = await bit.get(j.id + '/' + s.t + '/orig/' + i); if (!b) return null; L.push(b); } return new File(L, s.name || 'clip.mov', { type: s.mime || '' });
};
export async function take(j, n, file, from) {
  const old = j.shots[n], s = j.shots[n] = { n, t: hex(4), name: String(file.name || '').slice(-60), mime: file.type, from, type: isPhoto(file) ? 'photo' : 'video', was: file.size, state: 'look', warn: [] };
  if (old) forget(j, old); live.set(s.t, file); tell(); save(j);
  const seen = look(file, c => jpeg(copy(c, ...fit(c.width, c.height, 480)), .7).then(b => { if (s.state === 'look' && !stills.has(s.t)) { stills.set(s.t, URL.createObjectURL(b)); tell(); } }).catch(() => {})).then(o => { if (o.still) { stills.set(s.t, URL.createObjectURL(new Blob([o.still], { type: 'image/jpeg' }))); bit.put(j.id + '/' + s.t + '/still', o.still).catch(() => {}); } if (o.sheet) { sheets.set(s.t, o.sheet); o.sheet.arrayBuffer().then(b => bit.put(j.id + '/' + s.t + '/sheet', b)).catch(() => {}); s.seen = true; } delete o.still; delete o.sheet; Object.assign(s, o); }, e => { console.warn(e); s.warn = ['blind']; });
  try { let i = 0; for (let p = 0; p < file.size; p += 2 * PART) await bit.put(j.id + '/' + s.t + '/orig/' + i++, await file.slice(p, p + 2 * PART).arrayBuffer()); s.orig = i; }
  catch (e) { console.warn(e); s.loose = true; toast('This phone is almost full. Keep Dashboard open until this job is on your PC.'); }
  await seen; if (j.shots[n] !== s && !list(j).includes(s)) return s; s.state = 'wait'; await save(j); tell(); work(); return s;
}
const forget = (j, s) => { live.delete(s.t); sheets.delete(s.t); const u = stills.get(s.t); if (u) { URL.revokeObjectURL(u); stills.delete(s.t); } return bit.del(j.id + '/' + s.t + '/').catch(() => {}); };
async function work() {
  if (working) return; working = true; hold();
  try { for (;;) { let j, s; for (j of jobs.values()) if ((s = list(j).find(x => x.state === 'wait'))) break; if (!s) break; await one(j, s); } } finally { working = false; hold(); tell(); }
}
async function one(j, s) {
  s.state = 'shrink'; s.p = 0; hidden = document.hidden; tell(); const t0 = performance.now(), mine = () => jobs.get(j.id) === j && list(j).includes(s); let r;
  try {
    const f = await whole(j, s); if (!f) { s.state = 'lost'; await save(j); return; }
    try { r = s.type === 'photo' ? await photo(f) : await small(f, p => { s.p = p; tick(); }); }
    catch (e) { console.warn(e); if (hidden && (s.tries = (s.tries || 0) + 1) < 5) { s.state = 'wait'; if (document.hidden) await new Promise(ok => document.addEventListener('visibilitychange', ok, { once: true })); return; } r = { blob: f, how: 'raw', why: String(e && e.message || e).slice(0, 120) }; }
    if (!mine()) return;
    const all = await r.blob.arrayBuffer(); s.sha = hexOf(await crypto.subtle.digest('SHA-256', all)); s.bytes = all.byteLength; s.parts = [];
    for (let i = 0; i * PART < all.byteLength; i++) { const b = all.slice(i * PART, (i + 1) * PART); s.parts.push({ sha: await gitsha(b), size: b.byteLength }); try { await bit.put(j.id + '/' + s.t + '/out/' + i, b); } catch { s.loose = true; live.set(s.t + '/out', r.blob); } }
    s.how = r.how; s.why = r.why; s.raw = r.how === 'raw' || undefined; s.ext = r.how === 'raw' ? (/\.(\w{2,4})$/.exec(f.name || '') || [0, s.type === 'photo' ? 'jpg' : 'mov'])[1].toLowerCase() : s.type === 'photo' ? 'jpg' : 'mp4'; if (r.w) { s.ow = r.w; s.oh = r.h; }
    s.took = Math.round(performance.now() - t0); s.state = 'ready'; if (s.type === 'video' && !s.counted) { s.counted = true; Promise.resolve(API.docs.set('app/clips/' + j.id + s.n, { at: Date.now() / 1000, day: tokyo.format(new Date()) })).catch(() => {}); } live.delete(s.t); if (!s.loose) { await bit.del(j.id + '/' + s.t + '/orig/').catch(() => {}); s.orig = 0; } await save(j);
  } catch (e) { console.error(e); s.state = 'lost'; await save(j); } finally { tell(); }
}

/* ---- sending: one throwaway branch per job, small pieces, one after the other. A piece that is already there is never sent again */
const pushing = new Set();
class Halt extends Error { constructor(kind, until) { super(kind); this.kind = kind; this.until = until; } }
const TROUBLE = {
  auth: 'The code from your PC ran out. Connect again in Settings, then tap Send.', denied: 'This phone may read the box but not write in it. Make a new code on your PC, then tap Send.',
  open: 'The box is not private, so nothing was sent. Make it private on GitHub first.', empty: 'The box is empty. Open Dashboard on your PC once, then tap Send.' };
async function call(how, path, body) {
  let r; try { r = await Promise.race([API.gh(how, path, body, { ok: [404, 409, 422], slow: true }), nap(150000).then(() => { throw new Halt('net'); })]); }
  catch (e) { const k = e && e.kind; if (k === 'gone') return { status: 404 }; if (k === 'limit') throw new Halt(k, e.until); if (TROUBLE[k]) throw new Halt(k); if (k && k !== 'net') throw new Halt('odd'); throw new Halt('net'); }
  if (r.status === 401) throw new Halt('auth');
  if (r.status === 403 || r.status === 429) { const h = k => r.headers && r.headers.get(k), a = Number(h('Retry-After')), t = String(typeof r.text === 'function' ? await r.text() : r.text || ''); if (a > 0) throw new Halt('limit', Date.now() + a * 1000); if (h('X-RateLimit-Remaining') === '0' && Number(h('X-RateLimit-Reset'))) throw new Halt('limit', Number(h('X-RateLimit-Reset')) * 1000); if (r.status === 429 || /rate limit/i.test(t)) throw new Halt('limit', Date.now() + 60000); throw new Halt('denied'); }
  if (r.status >= 500) throw new Halt('net');
  let json = null; if (r.status !== 204) try { json = typeof r.json === 'function' ? await r.json() : r.json; } catch {} return { status: r.status, json };
}
const branch = j => 'job-' + j.id;
const until = (j, s) => new Promise(ok => { const f = () => { if (!list(j).includes(s) || !['look', 'wait', 'shrink'].includes(s.state) || !jobs.has(j.id)) { ears.delete(f); ok(); } }; ears.add(f); f(); });
async function listing(j) {
  const r = await call('GET', 'contents/clips/' + j.id + '?ref=' + branch(j)); if (r.status === 404) return {}; if (!Array.isArray(r.json)) throw new Halt('odd');
  return Object.fromEntries(r.json.map(x => [x.name, x.sha]));
}
async function putOne(j, have, name, buf, sha) {
  for (let i = 0; i < 5; i++) {
    if (have[name] === sha) return false;
    const body = { message: 'clip', content: await b64(buf), branch: branch(j) }; if (have[name]) body.sha = have[name];
    const r = await call('PUT', 'contents/clips/' + j.id + '/' + name, body); if (r.status === 200 || r.status === 201) { have[name] = sha; return true; }
    if (r.status === 404) throw new Halt('odd'); await nap(300 * 2 ** i); Object.assign(have, await listing(j));
  }
  throw new Halt('odd');
}
async function push(j) {
  const me = await call('GET', ''); if (me.status !== 200 || !me.json || me.json.private !== true) throw new Halt(me.status === 200 ? 'open' : 'denied');
  const there = await call('GET', 'git/ref/heads/' + branch(j));
  if (there.status === 404) {
    if (j.whole) return; // it all went up before and the answer got lost. The branch is gone because the PC took it
    const main = await call('GET', 'git/ref/heads/main'); if (main.status !== 200) throw new Halt('empty');
    const r = await call('POST', 'git/refs', { ref: 'refs/heads/' + branch(j), sha: main.json.object.sha }); if (r.status !== 201 && !/exists/i.test(r.json && r.json.message)) throw new Halt('odd');
  }
  j.branch = true; await save(j); const have = await listing(j), out = [];
  for (let n = 1; n <= SHOTS.length; n++) {
    const s = j.shots[n]; if (!s) continue; await until(j, s); if (!jobs.has(j.id)) return; if (s.state !== 'ready') continue;
    const file = n + '.' + s.ext, all = live.get(s.t + '/out'); j.at_shot = n; tell();
    for (let i = 0; i < s.parts.length; i++) {
      const p = s.parts[i], name = file + '.part' + String(i).padStart(2, '0'); if (have[name] !== p.sha) { const b = all ? await all.slice(i * PART, (i + 1) * PART).arrayBuffer() : await bit.get(j.id + '/' + s.t + '/out/' + i); if (!b) { s.state = 'lost'; await save(j); throw new Halt('odd'); } await putOne(j, have, name, b, p.sha); }
      s.sent = i + 1; j.note = ''; tell(); if (!jobs.has(j.id)) return;
    }
    s.up = true; await save(j);
    out.push({ n, shot: SHOTS[n - 1].id, name: SHOTS[n - 1].name, file, type: s.type, bytes: s.bytes, sha256: s.sha, parts: s.parts.length, secs: s.secs ? Math.round(s.secs * 10) / 10 : undefined, raw: s.raw });
  }
  if (!out.length) throw new Halt('none');
  const said = {}; if (j.kind !== 'practice') for (const [k, v] of Object.entries(j.words || {})) if (String(v).trim()) said[k] = String(v).trim();
  const b = new TextEncoder().encode(JSON.stringify({ v: 1, id: j.id, name: j.name, kind: j.kind, at: Math.round(j.at / 1000), shots: out, answers: said }, null, 1));
  j.whole = true; await save(j); await putOne(j, have, 'job.json', b.buffer, await gitsha(b.buffer));
}
/* The picture for Claude also goes into the private box, in inbox/, so Claude can open it there later. The newest 30 stay. */
const tokyo = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit' });
const slug = t => String(t || '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'clip';
export async function keepCopy(name, blob, note) {
  const g = { id: hex(4), step: 'inbox', name: String(name).slice(0, 60), at: Date.now(), note: note || '' }; inbox.set(g.id, g); await bit.put(g.id + '/sheet', await blob.arrayBuffer()).catch(() => { live.set(g.id, blob); }); await save(g); post(); return g;
}
let posting = null, retry = 0; const post = () => posting || (posting = (async () => {
  for (const g of [...inbox.values()].filter(x => !x.up)) try {
    const me = await call('GET', ''); if (me.status !== 200 || !me.json || me.json.private !== true) throw new Halt('open');
    const buf = live.has(g.id) ? await live.get(g.id).arrayBuffer() : await bit.get(g.id + '/sheet'); if (!buf) { inbox.delete(g.id); await tx('jobs', 'readwrite', s => { s.delete(g.id); }); continue; }
    const sha = await gitsha(buf), base = 'inbox/' + tokyo.format(g.at) + '-' + slug(g.name), content = await b64(buf);
    for (let i = 0; ; i++) { // the PC may be writing in the box at the same moment
      if (i > 6) throw new Halt('odd'); const l = await call('GET', 'contents/inbox'), have = Object.fromEntries((Array.isArray(l.json) ? l.json : []).map(x => [x.path, x.sha]));
      g.path = [base + '.jpg', ...[2, 3, 4, 5, 6, 7, 8, 9].map(k => base + '-' + k + '.jpg'), base + '-' + g.id + '.jpg'].find(p => !have[p] || have[p] === sha); if (have[g.path] === sha) break;
      const r = await call('PUT', 'contents/' + g.path, { message: 'picture', content }); if (r.status === 200 || r.status === 201) break; await nap(200 * 2 ** i * (1 + Math.random()));
    }
    g.up = true; g.trouble = ''; await API.docs.set('inbox/' + g.id, { name: g.name, at: Math.round(g.at / 1000), path: g.path, note: g.note || '' });
    await tx('jobs', 'readwrite', s => { s.delete(g.id); }).catch(() => {}); await bit.del(g.id + '/').catch(() => {}); tell(); await prune();
  } catch (e) { if (!(e instanceof Halt)) console.error(e); g.trouble = e.kind || 'odd'; tell(); clearTimeout(retry); if (!TROUBLE[g.trouble]) retry = setTimeout(post, 30000); break; }
})().finally(() => { posting = null; }));
async function prune() {
  const L = Object.entries(await API.docs.all('inbox/')).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).slice(INBOX); if (!L.length) return;
  const l = await call('GET', 'contents/inbox'), have = Object.fromEntries((Array.isArray(l.json) ? l.json : []).map(x => [x.path, x.sha]));
  for (const [k, v] of L) { if (have[v.path]) { const r = await call('DELETE', 'contents/' + v.path, { message: 'old picture', sha: have[v.path] }); if (r.status === 409) return; } await API.docs.set(k, null); }
}
const wakeUp = new Set();
export async function send(j) {
  if (pushing.has(j.id)) return; pushing.add(j.id); j.step = 'sending'; j.note = ''; await save(j); hold(); tell(); let miss = 0;
  while (jobs.get(j.id) === j && j.step === 'sending') {
    try { await push(j); if (jobs.get(j.id) !== j) break; j.step = 'sent'; j.sent_at = Date.now(); j.note = ''; }
    catch (e) {
      if (!(e instanceof Halt)) console.error(e); const k = e.kind || 'odd';
      if (TROUBLE[k] || k === 'none') { j.step = 'send'; j.note = TROUBLE[k] || 'There is no clip to send yet.'; break; }
      const w = k === 'limit' ? Math.max(1000, Math.min(36e5, (e.until || 0) - Date.now())) : Math.min(30000, 2000 * 2 ** Math.min(miss++, 4));
      j.note = k === 'net' ? 'No internet. It carries on by itself when it\'s back.' : k === 'limit' ? 'GitHub asked for a short break. It carries on by itself.' : 'That did not go through. Trying again.'; tell();
      await new Promise(ok => { const f = () => { wakeUp.delete(f); clearTimeout(t); ok(); }, t = setTimeout(f, w); if (k !== 'limit') wakeUp.add(f); });
    }
  }
  pushing.delete(j.id); if (jobs.get(j.id) === j) await save(j); hold(); tell();
}
// the PC says a clip came through damaged: count it all again from what is kept here, then send what differs
async function again(j) {
  for (const s of list(j)) { if (!s.parts) continue; const L = []; for (let i = 0; i < s.parts.length; i++) { const b = await bit.get(j.id + '/' + s.t + '/out/' + i); if (!b) { s.state = 'lost'; break; } L.push(b); s.parts[i] = { sha: await gitsha(b), size: b.byteLength }; } if (s.state === 'ready') s.sha = hexOf(await crypto.subtle.digest('SHA-256', await new Blob(L).arrayBuffer())); s.up = false; s.sent = 0; }
  j.whole = false; return send(j);
}
async function remove(j) {
  jobs.delete(j.id); for (const s of list(j)) { live.delete(s.t); stills.delete(s.t); } await bit.del(j.id + '/').catch(() => {});
  if (remote['jobs/' + j.id]) API.docs.set('jobs/' + j.id, null).catch(() => {});
  if (j.branch && !remote['jobs/' + j.id]) { const g = { id: j.id, step: 'gone', shots: {} }; await save(g); clean(g); } else await tx('jobs', 'readwrite', s => { s.delete(j.id); }).catch(() => {});
  tell();
}
const clean = async g => { try { const r = await call('DELETE', 'git/refs/heads/' + branch(g)); if ([204, 404, 422].includes(r.status)) await tx('jobs', 'readwrite', s => { s.delete(g.id); }); } catch {} };
// the PC has it: the clips on this phone can go. The still stays
function heard(map) {
  remote = map || {};
  for (const j of jobs.values()) if (remote['jobs/' + j.id] && !remote['jobs/' + j.id].again && j.step !== 'gone' && !j.freed && ['sent', 'sending', 'send'].includes(j.step)) { j.step = 'sent'; j.freed = true; j.note = ''; for (const s of list(j)) { live.delete(s.t); live.delete(s.t + '/out'); bit.del(j.id + '/' + s.t + '/o').catch(() => {}); } save(j); }
  tell();
}
/* The shell may call this once when it opens, so a job that was cut off carries on without him opening this screen. */
let started = null;
export const resume = api => { API = api; return started || (started = (async () => {
  await load(); if (api.docs && api.docs.watch) stopWatch = api.docs.watch('jobs/', heard);
  const up = () => { if (document.hidden) hidden = true; hold(); if (!document.hidden) { for (const f of [...wakeUp]) f(); work(); post(); } };
  document.addEventListener('visibilitychange', up); addEventListener('online', up);
  for (const j of [...jobs.values()]) if (j.step === 'gone') { jobs.delete(j.id); clean(j); } else if (j.step === 'sending') send(j);
  work(); post(); tell();
})()); };
/* One line for the shell's home screen. */
export const status = () => { const a = [...jobs.values()].find(j => pushing.has(j.id)); return { busy: working || pushing.size > 0, text: a ? a.name + ': ' + stage(a).text : working ? 'Making a clip smaller' : '', jobs: jobs.size }; };
export const onchange = f => { ears.add(f); return () => ears.delete(f); };
/* When he disconnects the phone: everything this tool kept is wiped. */
export async function wipe() { jobs.clear(); live.clear(); stills.clear(); sheets.clear(); inbox.clear(); started = loaded = null; if (stopWatch) stopWatch(); const d = await open().catch(() => null); if (d) d.close(); dbp = null; await new Promise(f => { const q = indexedDB.deleteDatabase('dash-film'); q.onsuccess = q.onerror = q.onblocked = f; }); tell(); }

/* ---- where a job is, in his words */
function stage(j) {
  const r = remote['jobs/' + j.id];
  if (r && r.again && j.step === 'sending') return going(j); if (r && r.state === 'made') return { at: 3, text: 'Page made', note: r.note, good: true };
  if (r) return { at: 2, text: r.state === 'needs' ? 'Your PC needs one free program first' : r.state === 'bad' ? 'Your PC could not make the page' : r.state === 'making' ? 'Your PC is making the page' : 'On your PC', note: r.state === 'needs' ? 'On your PC, open Dashboard, then Film a job, and press Install.' : r.note, bad: r.state === 'bad' };
  if (j.step === 'sent') return { at: 1.5, text: 'Sent', note: 'It gets there when your PC is on with Dashboard open.' };
  if (j.step === 'sending') return going(j);
  return { at: 0, text: 'On this phone', note: j.note };
}
function going(j) {
  const L = list(j), up = L.filter(s => s.up).length, s = j.shots[j.at_shot], n = L.indexOf(s) + 1; return { at: 1, text: s && s.state === 'shrink' ? 'Making clip ' + n + ' smaller' : n ? 'Sending ' + n + ' of ' + L.length : 'Getting ready to send', note: j.note || 'Keep this open until it says Sent.', p: L.length ? (up + (s && s.parts && !s.up ? (s.sent || 0) / s.parts.length : 0)) / L.length : 0 };
}

/* ---- the screen */
// what a tap does is kept on the element, so a redraw can change it without taking the element away
const listen = (e, on) => { e._on = on; e._has = e._has || new Set(); for (const k in on) if (!e._has.has(k)) { e._has.add(k); e.addEventListener(k, ev => { if (e._on[k]) e._on[k](ev); }); } };
/* Redrawing while a clip is being made happens a few times a second. A button that is swapped under his finger loses the tap, so everything that is still right stays where it is. */
const same = (o, n) => o.nodeName === n.nodeName && (!/^(BUTTON|A)$/.test(o.nodeName) || o.textContent === n.textContent || o.className === 'row' && n.className === 'row');
function patch(o, n) {
  if (o.nodeType === 3) { if (o.data !== n.data) o.data = n.data; return; } if (o.className === 'art' && n.className === 'art') return;
  for (const { name } of [...o.attributes]) if (!n.hasAttribute(name)) o.removeAttribute(name); for (const { name, value } of [...n.attributes]) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
  if (n._on || o._on) listen(o, n._on || {}); if (o.nodeName === 'INPUT' && o !== document.activeElement && o.type === 'text') o.value = n.value; kids(o, [...n.childNodes]);
}
function kids(box, L) {
  const old = [...box.childNodes], used = new Set(); let at = box.firstChild;
  for (const n of L) { const o = old.find(x => !used.has(x) && same(x, n)); if (!o) { box.insertBefore(n, at); continue; } used.add(o); patch(o, n); if (o === at) at = at.nextSibling; else box.insertBefore(o, at); while (at && used.has(at)) at = at.nextSibling; }
  for (const x of old) if (!used.has(x)) x.remove();
}
const h = (tag, a, ...kids) => { const e = document.createElement(tag); for (const k in a || {}) { const v = a[k]; if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) listen(e, { ...e._on, [k.slice(2)]: v }); else if (k === 'cls') e.className = v; else if (k in e && k !== 'list' && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); } e.append(...kids.flat().filter(x => x !== null && x !== undefined && x !== false)); return e; };
const btn = (t, f, cls, more) => h('button', { type: 'button', cls, onclick: f, ...more }, t);
// a room from above: door at the bottom, sink on the far wall, the phone and what it sees
function art(i) {
  const [x, y, a, b] = SHOTS[i].art, R = 64, p = (g, r) => [x + r * Math.sin(g * Math.PI / 180), y - r * Math.cos(g * Math.PI / 180)].map(v => v.toFixed(1)).join(' '), w = i === 3 ? 13 : 20, cone = g => 'M' + x + ' ' + y + 'L' + p(g - w, R) + 'A' + R + ' ' + R + ' 0 0 1 ' + p(g + w, R) + 'Z', d = h('div', { cls: 'art', 'aria-hidden': 'true' });
  d.innerHTML = '<svg viewBox="0 0 240 176" fill="none" stroke="#a3a49f" stroke-width="2"><path d="M98 160H20V16H220V160H142"/><path d="M98 160A44 44 0 0 1 142 160" stroke-dasharray="3 5"/><path d="M20 40H220" stroke="#2a2c33"/><rect x="152" y="21" width="36" height="14" rx="3"/><path d="M20 128H44V76H20" stroke="#2a2c33"/>'
    + '<path class="cone' + (a === b ? '' : ' turn') + '" d="' + cone((a + b) / 2) + '" fill="#ffc629" fill-opacity=".28" stroke="#ffc629"/>'
    + (a === b ? '' : '<path d="M' + p(a, R + 9) + 'A' + (R + 9) + ' ' + (R + 9) + ' 0 0 1 ' + p(b, R + 9) + '" stroke="#ffc629" marker-end="url(#ah)"/><defs><marker id="ah" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L8 4L0 8Z" fill="#ffc629" stroke="none"/></marker></defs>')
    + '<rect x="' + (x - 9) + '" y="' + (y - 5) + '" width="18" height="10" rx="2.5" fill="#f4f1e8" stroke="none"/></svg>';
  const c = d.querySelector('.turn'); if (c) { c.style.transformOrigin = x + 'px ' + y + 'px'; c.style.setProperty('--a', (a - b) / 2 + 'deg'); c.style.setProperty('--b', (b - a) / 2 + 'deg'); }
  return d;
}
export function mount(el, api) {
  API = api; const root = h('div', { cls: 'film' }), css = document.querySelector('link[data-film]') || h('link', { rel: 'stylesheet', href: new URL('film.css', HERE).href, 'data-film': '1' }); if (!css.isConnected) document.head.append(css);
  let view = { at: 'list' }, typing = false, aim = null, sure = null, big = false, dead = false;
  // these three stay on the page the whole time. iPhone drops the clip if the button that opened the camera is gone when he comes back
  const got = from => e => { const F = [...e.target.files]; e.target.value = ''; if (!F.length || !aim) return; aim.show ? showFiles(F) : from === 'all' ? five(aim.j, F) : (take(aim.j, aim.n, F[0], from), view = { at: 'shot', id: aim.j.id, n: aim.n }, draw(true)); };
  const film = h('input', { type: 'file', accept: 'video/*', capture: 'environment', cls: 'file', 'aria-hidden': 'true', tabindex: '-1', onchange: got('film') }), pick = h('input', { type: 'file', accept: 'video/*,image/*', cls: 'file', 'aria-hidden': 'true', tabindex: '-1', onchange: got('pick') }), all = h('input', { type: 'file', accept: 'video/*,image/*', multiple: true, cls: 'file', 'aria-hidden': 'true', tabindex: '-1', onchange: got('all') });
  const box = h('div', { cls: 'box' }); root.append(film, pick, all, box); el.replaceChildren(root);
  async function five(j, F) { // all five at once: in the order they were filmed when the files say so, or in the order he tapped them
    F = F.slice(0, SHOTS.length); const T = await Promise.all(F.map(async f => { try { const m = await openClip(f), d = +((await m.input.getMetadataTags()).date || 0); m.input.dispose && m.input.dispose(); return d; } catch { return 0; } }));
    if (T.every(Boolean) && new Set(T).size === T.length) F = F.map((f, i) => [T[i], f]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    view = { at: 'review', id: j.id }; const free = SHOTS.map((_, i) => i + 1).filter(n => !j.shots[n]), to = free.length >= F.length ? free : SHOTS.map((_, i) => i + 1); draw(true); for (let i = 0; i < F.length; i++) await take(j, to[i], F[i], 'pick');
  }
  const go = v => { view = v; sure = null; big = false; draw(true); };
  /* Show Claude. The picture is made before he taps, so the share sheet can open straight from his tap: iPhone only allows it then */
  let shown = null;
  const share = async x => {
    const f = new File([x.blob], slug(x.name) + '.jpg', { type: 'image/jpeg' }); if (!navigator.canShare || !navigator.canShare({ files: [f] })) { x.say = 'This phone can\'t share from here. Copy or save the picture, then give it to Claude.'; draw(); return; }
    try { await navigator.share({ files: [f] }); x.say = 'Handed over.'; } catch (e) { x.say = e && e.name === 'AbortError' ? '' : 'Tap Share with Claude.'; } draw();
  };
  const present = (name, blob, back) => { shown = { name, blob, back, url: URL.createObjectURL(blob), say: '' }; share(shown); keepCopy(name, blob, '').then(g => { if (shown) shown.copy = g; draw(); }); go({ at: 'claude' }); };
  const showFiles = async F => { shown = { name: F.length > 1 ? F.length + ' clips' : String(F[0].name || 'clip').replace(/\.\w+$/, ''), wait: true, back: { at: 'list' } }; const mine = shown; go({ at: 'claude' }); try { const b = await sheet(F.map((f, i) => ({ file: f, name: String(i + 1) }))); if (shown === mine) present(mine.name, b, mine.back); } catch (e) { console.warn(e); mine.wait = false; mine.say = 'This phone could not open that one. Try another, or drop it in the Show Claude folder on your PC.'; draw(true); } };
  const showJob = async j => { const L = list(j); if (L.length === 1 && sheets.get(L[0].t)) return present(j.name, sheets.get(L[0].t), view); const back = view; shown = { name: j.name, wait: true, back }; const mine = shown; go({ at: 'claude' }); try { const I = []; for (const s of L) { let f = await whole(j, s); if (!f && s.parts) { const P = []; for (let i = 0; i < s.parts.length; i++) P.push(await bit.get(j.id + '/' + s.t + '/out/' + i)); if (P.every(Boolean)) f = new File(P, s.n + '.' + s.ext, { type: s.type === 'photo' ? 'image/jpeg' : 'video/mp4' }); } if (f) I.push({ file: f, name: s.n + ' ' + SHOTS[s.n - 1].name }); } const b = await sheet(I); if (shown === mine) present(j.name, b, back); } catch (e) { console.warn(e); mine.wait = false; mine.say = 'The clips are not on this phone any more.'; draw(true); } };
  const claudeBtn = (j, s) => { if (s && !sheets.get(s.t) && s.seen && !s.asking) { s.asking = true; bit.get(j.id + '/' + s.t + '/sheet').then(b => { s.asking = false; if (b) { sheets.set(s.t, new Blob([b], { type: 'image/jpeg' })); tell(); } }).catch(() => {}); } const b = s && sheets.get(s.t); return !s ? btn('Show Claude the whole job', () => showJob(j), 'wide') : b ? btn('Show Claude', () => present(j.name + ', ' + SHOTS[s.n - 1].name.toLowerCase(), b, view), 'wide') : null; };
  const pic = s => { const u = stills.get(s.t); if (u) return h('img', { cls: 'still', src: u, alt: '' }); if (s.state !== 'look' && !s.asked) { s.asked = true; bit.get(jobId(s) + '/' + s.t + '/still').then(b => { if (b) { stills.set(s.t, URL.createObjectURL(new Blob([b], { type: 'image/jpeg' }))); tell(); } }).catch(() => {}); } return h('div', { cls: 'still none' }, s.state === 'look' ? 'Looking at it' : (s.warn || []).includes('blind') ? 'No picture' : ''); };
  const jobId = s => { for (const j of jobs.values()) if (list(j).includes(s)) return j.id; return ''; };
  const facts = s => [s.secs ? secs(s.secs) : s.type === 'photo' ? 'Photo' : '', s.state === 'ready' ? (s.how === 'shrunk' && s.bytes < s.was ? MB(s.was) + ' became ' + MB(s.bytes) : MB(s.bytes)) : s.state === 'shrink' ? 'Making it smaller' + (s.p ? ', ' + Math.round(s.p * 100) + '%' : '') : s.state === 'lost' ? 'This one got lost. Film or pick it again.' : MB(s.was)].filter(Boolean).join(' · ');
  const warns = s => (s.warn || []).map(k => h('p', { cls: k === 'blind' ? 'soft' : 'warn' }, SAY[k](s, s.n === 4)));
  const fresh = n => { for (let i = 1; i <= SHOTS.length; i++) { const k = (n - 1 + i) % SHOTS.length + 1; if (!cur().shots[k]) return k; } return 0; };
  const cur = () => jobs.get(view.id);
  const back = () => btn('‹ All jobs', () => go({ at: 'list' }), 'quiet');
  const next = j => j.kind === 'practice' ? { at: 'job', id: j.id } : { at: 'words', id: j.id };
  const views = {
    list() {
      const J = [...jobs.values()].filter(j => j.step !== 'gone').sort((a, b) => b.at - a.at), R = Object.keys(remote).map(k => k.slice(5)).filter(id => !jobs.has(id));
      const row = (id, name, st, img) => h('li', {}, h('button', { type: 'button', cls: 'row', onclick: () => { const j = jobs.get(id); go(!j || ['sending', 'sent', 'send'].includes(j.step) ? { at: 'job', id } : { at: list(j).length ? 'review' : 'shot', id, n: 1 }); } }, img, h('span', {}, h('b', {}, name), h('small', { cls: st.good ? 'good' : st.bad ? 'bad' : '' }, st.text))));
      return [h('h1', {}, 'Five clips, one page'), h('p', {}, 'Film a finished room. Your PC turns the clips into the page. It uses none of your Claude.'), btn('Start a new one', () => go({ at: 'new' }), 'go wide'), btn('Show Claude a video or photo', () => { aim = { show: 1 }; all.click(); }, 'wide'),
        J.length + R.length ? h('ul', { cls: 'jobs' }, J.map(j => row(j.id, j.name, stage(j), list(j)[0] ? pic(list(j)[0]) : h('div', { cls: 'still none' }))), R.map(id => row(id, remote['jobs/' + id].name || 'A job', stage({ id, shots: {} }), remote['jobs/' + id].thumb ? h('img', { cls: 'still', src: remote['jobs/' + id].thumb, alt: '' }) : h('div', { cls: 'still none' })))) : null];
    },
    new() {
      const name = h('input', { type: 'text', id: 'film-name', maxlength: '50', placeholder: 'Upstairs bathroom', autocomplete: 'off', enterkeyhint: 'done' }); let kind = '';
      const ok = btn('Next', () => { const n = name.value.trim(); if (!n) { name.focus(); return; } const j = { id: hex(4), name: n, kind: kind || 'practice', at: Date.now(), step: 'shots', shots: {}, words: {} }; jobs.set(j.id, j); save(j); try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch {} go({ at: 'shot', id: j.id, n: 1 }); }, 'go wide');
      const K = Object.entries(KINDS).map(([k, t]) => btn(t, e => { kind = k; for (const b of K) b.setAttribute('aria-pressed', b === e.currentTarget); }, 'kind', { 'aria-pressed': String(k === 'practice') }));
      return [back(), h('h1', {}, 'What is it?'), h('label', { cls: 'f' }, h('b', {}, 'Name'), h('span', {}, 'The town and the room. No street, no last name.'), name), h('div', { cls: 'f' }, h('b', {}, 'Whose job is it?'), h('div', { cls: 'kinds' }, K)), ok];
    },
    shot() {
      const j = cur(), n = view.n, S = SHOTS[n - 1], s = j.shots[n], after = fresh(n), camSmall = localStorage.getItem('dash-film-cam') === 'small', camGood = localStorage.getItem('dash-film-cam') === 'good';
      if (s && s.from === 'film' && s.w) localStorage.setItem('dash-film-cam', Math.min(s.w, s.h) < 700 ? 'small' : 'good');
      const ways = first => { const a = btn('Film it', () => { aim = { j, n }; film.click(); }, camGood ? 'go' : ''), b = btn('Pick from Photos', () => { aim = { j, n }; pick.click(); }, camGood ? '' : 'go'); return h('div', { cls: 'two' }, camGood ? [a, b] : [b, a]); };
      const tabs = h('div', { cls: 'tabs' }, SHOTS.map((x, i) => btn(String(i + 1), () => go({ at: 'shot', id: j.id, n: i + 1 }), j.shots[i + 1] ? 'has' : '', { 'aria-label': 'Shot ' + (i + 1) + ', ' + x.name + (j.shots[i + 1] ? ', done' : ''), 'aria-current': i + 1 === n ? 'step' : null })));
      const top = [h('div', { cls: 'bar' }, back(), h('span', { cls: 'soft' }, j.name)), tabs, h('h1', {}, S.name)], skip = after ? () => go({ at: 'shot', id: j.id, n: after }) : () => go({ at: 'review', id: j.id });
      if (s && !view.redo) return [...top, h('div', { cls: 'shown' }, pic(s)), h('p', { cls: 'soft' }, facts(s)), ...warns(s),
        btn(after ? 'Keep it. Next: ' + SHOTS[after - 1].name.replace(/^The /, 'the ').replace(/^(From|Close|Looking)/, x => x.toLowerCase()) : 'Keep it. That was the last one', skip, (s.warn || []).some(k => k !== 'blind') ? 'wide' : 'go wide', { disabled: s.state === 'look' && !stills.has(s.t) }), btn('Film it again', () => { view = { ...view, redo: true }; draw(true); }, (s.warn || []).some(k => k !== 'blind') ? 'go wide' : 'wide'), claudeBtn(j, s)];
      return [...top, art(n - 1), h('p', { cls: 'how' }, S.how + ' ', h('b', {}, S.secs)), h('p', { cls: 'soft' }, 'Phone sideways. Lights on. Stand still.'), ways(),
        camGood ? null : h('p', { cls: 'soft' }, camSmall ? 'Film it in the Camera app, then pick it here. "Film it" makes small, soft clips on your iPhone.' : 'Best picture: film it in the Camera app, then pick it here. "Film it" can come out small on an iPhone.'),
        list(j).length < 3 ? btn('Filmed them all already? Pick all five', () => { aim = { j }; all.click(); }, 'wide') : null, btn(list(j).length ? 'Skip this one' : 'Skip', skip, 'quiet mid')];
    },
    review() {
      const j = cur(), L = list(j), was = L.reduce((a, s) => a + (s.was || 0), 0), swap = n => { let m = n - 1; const a = j.shots[n], b = j.shots[m]; if (b) { j.shots[n] = b; b.n = n; } else delete j.shots[n]; j.shots[m] = a; a.n = m; save(j); draw(); };
      return [h('div', { cls: 'bar' }, back(), h('span', { cls: 'soft' }, j.name)), h('h1', {}, L.length + (L.length === 1 ? ' clip' : ' clips')),
        h('ol', { cls: 'clips' }, SHOTS.map((S, i) => { const n = i + 1, s = j.shots[n]; return h('li', {}, h('button', { type: 'button', cls: 'row', onclick: () => go({ at: 'shot', id: j.id, n }) }, s ? pic(s) : h('div', { cls: 'still none' }, 'Empty'), h('span', {}, h('b', {}, n + '. ' + S.name), h('small', {}, s ? facts(s) : 'Tap to film it'), ...(s ? warns(s).slice(0, 2).map(w => { w.className = (w.className === 'soft' ? 'soft' : 'warn') + ' tiny'; return w; }) : []))), s && n > 1 ? btn('↑', () => swap(n), 'up', { 'aria-label': 'Move ' + S.name + ' up' }) : null); })),
        h('p', { cls: 'soft' }, 'Tap one to change it. Wrong place? Move it up with the arrow.'), btn(j.kind === 'practice' ? 'Next: send it' : 'Next: a few questions', () => { if (j.kind === 'practice') { j.step = 'send'; save(j); } go(next(j)); }, 'go wide', { disabled: !L.length }), L.length ? claudeBtn(j) : null];
    },
    claude() {
      const x = shown, g = x.copy, leave = btn('‹ Film a job', () => { if (x.url) URL.revokeObjectURL(x.url); shown = null; go(x.back || { at: 'list' }); }, 'quiet'); if (!x.blob) return [leave, h('h1', {}, 'Show Claude'), h('p', { cls: x.wait ? 'soft' : 'warn' }, x.wait ? 'Making one picture out of it.' : x.say)];
      const note = h('input', { type: 'text', maxlength: '300', autocomplete: 'off', enterkeyhint: 'done', 'aria-label': 'What do you want to know?', placeholder: 'What do you want to know? (optional)', onchange: e => { const t = e.target.value.trim(); x.note = t; if (g) { g.note = t; if (g.up) API.docs.set('inbox/' + g.id, { name: g.name, at: Math.round(g.at / 1000), path: g.path, note: t }).catch(() => {}); else save(g); } } }); note.value = x.note || '';
      return [leave, h('h1', {}, 'Show Claude'), h('p', { cls: 'soft' }, 'One small picture instead of the whole video: ' + MB(x.blob.size) + '. No location in it.'), h('img', { cls: 'thumb hold', src: x.url, alt: 'Stills from the clip, in order' }), btn('Share with Claude', () => share(x), 'go wide'), x.say ? h('p', { cls: 'soft' }, x.say) : null,
        h('div', { cls: 'two' }, btn('Copy picture', async () => { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': createImageBitmap(x.blob).then(b => { const c = copy(b, b.width, b.height); return new Promise(ok => c.toBlob(ok, 'image/png')); }) })]); x.say = 'Copied. Paste it to Claude.'; } catch { x.say = 'Copying didn\'t work. Hold your finger on the picture and tap Copy.'; } draw(); }), h('a', { cls: 'btn', href: x.url, download: slug(x.name) + '.jpg' }, 'Save picture')), h('p', { cls: 'soft' }, 'For Photos: hold your finger on the picture, then Save to Photos.'), note,
        g ? h('p', { cls: 'soft' }, g.up ? 'A copy is in your private box too: ' + g.path : g.trouble ? TROUBLE[g.trouble] ? 'No copy in your box: this phone isn\'t connected right now.' : 'The copy for your box goes up when the internet is back.' : 'Putting a copy in your private box.') : null];
    },
    words() {
      const j = cur(), w = j.words || (j.words = {}), line = h('p', { cls: 'soft' }), show = () => { const m = money(w.low, w.high), k = weeks(w.weeks); line.textContent = [k ? (/^\d/.test(k) && !/[a-z]/i.test(k) ? k + (k === '1' ? ' week' : ' weeks') : k) : '', m ? m + ' to do it today' : ''].filter(Boolean).map(x => x + '.').join(' '); if (line.textContent) line.textContent = 'The page will say: ' + line.textContent; };
      let t = 0; const put = k => e => { w[k] = e.target.value.slice(0, 1500); show(); clearTimeout(t); t = setTimeout(() => save(j), 400); }, area = (k, ph) => h('textarea', { rows: '3', oninput: put(k), 'aria-label': ph, value: 1 && undefined }, w[k] || ''), one = (k, more) => { const i = h('input', { type: 'text', autocomplete: 'off', oninput: put(k), ...more }); i.value = w[k] || ''; return i; };
      show(); const send = () => { clearTimeout(t); j.step = 'send'; save(j); go({ at: 'job', id: j.id }); };
      return [h('div', { cls: 'bar' }, btn('‹ Clips', () => go({ at: 'review', id: j.id }), 'quiet'), h('span', { cls: 'soft' }, j.name)), h('h1', {}, 'Say it out loud'), h('p', { cls: 'soft' }, 'Tap a box, tap the microphone on the keyboard, talk. Leave out what you don\'t know. No last names, no street.'),
        h('label', { cls: 'f' }, h('b', {}, 'What was it like before, and what did they want?'), area('before', 'Before')), h('label', { cls: 'f' }, h('b', {}, 'What was done?'), area('done', 'Done')),
        h('label', { cls: 'f' }, h('b', {}, 'How many weeks did it take?'), one('weeks', { 'aria-label': 'Weeks' })), h('div', { cls: 'f' }, h('b', {}, 'Roughly what would it cost today?'), h('div', { cls: 'two' }, one('low', { 'aria-label': 'Lowest', placeholder: 'Lowest' }), one('high', { 'aria-label': 'Highest', placeholder: 'Highest' }))),
        h('label', { cls: 'f' }, h('b', {}, 'Who made the cabinets or the counters?'), one('makers', { 'aria-label': 'Makers' })), line, btn('Next: send it', send, 'go wide')];
    },
    job() {
      const j = jobs.get(view.id) || { id: view.id, shots: {}, name: (remote['jobs/' + view.id] || {}).name || 'A job', step: 'sent', none: true }, st = stage(j), r = remote['jobs/' + j.id], L = list(j), was = L.reduce((a, s) => a + (s.was || 0), 0), now = L.reduce((a, s) => a + (s.bytes || 0), 0), ready = L.every(s => s.state === 'ready');
      const steps = ['On this phone', st.at === 1 ? st.text : 'Sent', st.at === 2 ? st.text : 'On your PC', 'Page made'].map((t, i) => h('li', { cls: i < st.at || st.at === 3 ? 'did' : Math.floor(st.at) === i ? (st.at === 1.5 ? 'did' : 'now') : '' }, t));
      return [back(), h('h1', {}, j.name), h('ol', { cls: 'steps' }, steps), st.at === 1 ? h('progress', { max: '100', value: String(Math.round((st.p || 0) * 100)), 'aria-label': 'Sent so far' }) : null, st.note ? h('p', { cls: st.bad || (st.at === 0 && j.note) ? 'warn' : 'soft' }, st.note) : null,
        L.length ? h('p', { cls: 'soft' }, L.length + (L.length === 1 ? ' clip. ' : ' clips. ') + (ready ? now < was ? MB(was) + ' became ' + MB(now) + '.' : MB(now) + '.' : 'Making them smaller. You can send now, it carries on.')) : null,
        r && r.thumb ? (big ? h('img', { cls: 'thumb', src: r.thumb, alt: 'The first picture on the page' }) : btn('Look at it', () => { big = true; draw(); }, 'go wide')) : null, r && r.state === 'made' ? h('p', { cls: 'soft' }, 'The page itself is on your PC. Nobody else can see it.') : null,
        st.at === 0 && !j.none ? [btn('Send to my PC', () => { send(j); draw(true); }, 'go wide', { disabled: !L.length }), h('p', { cls: 'soft' }, ready && now > 3e7 ? 'It\'s ' + MB(now) + '. Wi-Fi is better.' : 'It goes through your own private box. Your PC takes it out again.'), btn('Change the clips', () => { j.step = 'shots'; save(j); go({ at: 'review', id: j.id }); }, 'wide'), j.kind !== 'practice' ? btn('Change the words', () => go({ at: 'words', id: j.id }), 'wide') : null] : null,
        st.at === 1.5 && Date.now() - (j.sent_at || 0) > 9e5 ? btn('Send it again', () => { again(j); draw(true); }, 'wide') : null, r && r.again && j.step !== 'sending' && L.some(s => s.parts) && !j.freed ? btn('Send it again', () => { again(j); draw(true); }, 'go wide') : null,
        btn(sure === j.id ? 'Tap again to throw it away' : r ? 'Take it off this list' : 'Throw it away', () => { if (sure !== j.id) { sure = j.id; draw(); return; } j.none ? API.docs.set('jobs/' + j.id, null) : remove(j); go({ at: 'list' }); }, 'quiet mid' + (sure === j.id ? ' bad' : ''))];
    } };
  function draw(fresh) {
    if (dead) return; if (view.id && !jobs.has(view.id) && !(view.at === 'job' && remote['jobs/' + view.id])) view = { at: 'list' };
    if (view.at === 'claude' && !shown) view = { at: 'list' };
    if (!fresh && (view.at === 'words' || view.at === 'new' || (document.activeElement && document.activeElement.tagName === 'INPUT' && box.contains(document.activeElement)))) return; // he is typing
    const L = views[view.at]().flat().filter(Boolean); fresh ? box.replaceChildren(...L) : kids(box, L);
    if (fresh) { let p = el; while (p && p !== document.body && p.scrollHeight <= p.clientHeight) p = p.parentElement; if (p) p.scrollTop = 0; }
  }
  ears.add(onEvent); function onEvent() { draw(false); }
  draw(true); resume(api).then(() => draw(true));
  return { unmount() { dead = true; ears.delete(onEvent); root.remove(); }, back() { if (view.at === 'list') return false; go(view.at === 'claude' && shown ? shown.back || { at: 'list' } : view.at === 'words' ? { at: 'review', id: view.id } : { at: 'list' }); return true; } };
}
export const _test = { hdr, inbox, sheets, maps, jobs, HDRC, list, stage, KEEP, PART, bit, live, remote: () => remote };
