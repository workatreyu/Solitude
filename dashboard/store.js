'use strict';
/* Everything is saved on this phone first, then traded with the private box. Nothing personal is written in this file. */
const Store = (() => {
  const DB = 'dash-phone', KEY = /^[a-z]+(\/[\w.:-]{1,80}){1,4}$/, REPO = /^[\w.-]+\/[\w.-]+$/;
  const TAP = 2000, WRITE = 10000, READ = 20000, APPS = 60000;
  let API = 'https://api.github.com';
  // tests only: another address works on this computer itself and nowhere else
  if (/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) try {
    const q = new URLSearchParams(location.search).get('api'); if (q) localStorage.setItem('dash-api', q);
    const a = localStorage.getItem('dash-api'); if (a && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(a)) API = a;
  } catch {}
  class Err extends Error { constructor(kind, msg, until) { super(msg || kind); this.kind = kind; this.until = until; } }

  /* ---- the phone's own storage */
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((ok, no) => {
    const q = indexedDB.open(DB, 1), late = setTimeout(() => no(Error('storage is slow')), 6000);
    q.onupgradeneeded = () => { for (const s of ['kv', 'docs', 'apps']) if (!q.result.objectStoreNames.contains(s)) q.result.createObjectStore(s); };
    q.onsuccess = () => { clearTimeout(late); const d = q.result; d.onversionchange = () => { d.close(); dbp = null; }; d.onclose = () => { dbp = null; }; ok(d); };
    q.onerror = () => { clearTimeout(late); no(q.error); };
  }).catch(e => { dbp = null; throw e; }));
  const tx = async (stores, mode, fn, again) => {
    try {
      const d = await open();
      return await new Promise((ok, no) => { const t = d.transaction(stores, mode), out = fn(t); t.oncomplete = () => ok(out); t.onerror = t.onabort = () => no(t.error || Error('not saved')); });
    } catch (e) { if (again) throw e; dbp = null; return tx(stores, mode, fn, true); } // an iPhone sometimes drops the connection after sleeping
  };
  const kv = (k, v) => tx(['kv'], 'readwrite', t => { v === undefined ? t.objectStore('kv').delete(k) : t.objectStore('kv').put(v, k); });

  /* ---- what is in memory */
  const docs = new Map(), subs = new Set();
  const s = { cfg: null, me: '', sy: {}, plan: null, words: null, apps: [], have: {}, undo: [], net: true, stop: '', readonly: false, disk: true, bad: [], badApps: [], checked: false, limited: 0 };
  const emit = keys => { for (const f of [...subs]) try { f(keys || new Set()); } catch (e) { console.error(e); } };
  const wins = (t, d, c) => !c || t > c.t || (t === c.t && d > c.d);
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const parse = x => { try { const o = JSON.parse(x); return isObj(o) ? o : null; } catch { return null; } };
  const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, '0')).join('');
  const saveDocs = (keys, more) => tx(['docs', 'kv'], 'readwrite', t => { const o = t.objectStore('docs'); for (const k of keys) { const r = docs.get(k); if (r) o.put(r, k); } for (const k in more || {}) t.objectStore('kv').put(more[k], k); });
  let bc = null; try { bc = new BroadcastChannel('dash-docs'); bc.onmessage = () => loadDocs().then(() => emit()); } catch {}
  const told = () => { try { bc && bc.postMessage(1); } catch {} };
  const loadDocs = async () => {
    const got = await tx(['docs'], 'readonly', t => { const o = t.objectStore('docs'); return [o.getAllKeys(), o.getAll()]; });
    got[0].result.forEach((k, i) => { const r = got[1].result[i], c = docs.get(k); if (isObj(r) && Number.isSafeInteger(r.t) && (!c || wins(r.t, r.d, c) || (r.t === c.t && r.d === c.d))) docs.set(k, r); });
  };
  const load = async () => {
    const g = await tx(['kv', 'apps'], 'readonly', t => { const o = t.objectStore('kv'), a = t.objectStore('apps'), r = {}; for (const k of ['cfg', 'me', 'sync', 'plan', 'words', 'apps', 'undo']) r[k] = o.get(k); r.ids = a.getAllKeys(); r.all = a.getAll(); return r; });
    s.cfg = g.cfg.result || null; s.sy = g.sync.result || {}; s.plan = g.plan.result || null; s.words = g.words.result || null; s.apps = g.apps.result || []; s.undo = g.undo.result || [];
    s.have = {}; g.ids.result.forEach((k, i) => { s.have[k] = g.all.result[i].sha; });
    s.me = g.me.result; if (!s.me) { s.me = 'iphone-' + hex(2); await kv('me', s.me); }
    await loadDocs();
  };

  /* ---- changing things. In memory and on the phone at once, in the box a moment later */
  let tapped = 0;
  const same = (a, b) => a === b || (!!a && !!b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b) && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => same(a[k], b[k])));
  const change = async list => {
    const now = Date.now(), keys = new Set();
    for (const [k, v] of list) { if (typeof k !== 'string' || !KEY.test(k)) throw Error('That name can\'t be saved.'); if (v !== null && !isObj(v)) throw Error('Only an object can be saved.'); if (v !== null && enc(JSON.stringify(v)).length >= 65536) throw Error('That is too big to save.'); }
    list = list.filter(([k, v]) => { const c = docs.get(k); return !same(c ? c.v : null, v === null ? null : JSON.parse(JSON.stringify(v))); }); if (!list.length) return keys;
    for (const [k, v] of list) { const c = docs.get(k); docs.set(k, { t: Math.max(now, (c ? c.t : 0) + 1), v: v === null ? null : JSON.parse(JSON.stringify(v)), d: s.me, p: 1 }); keys.add(k); }
    tapped = now; emit(keys);
    try { await saveDocs(keys); s.disk = true; told(); } catch (e) { s.disk = false; console.error(e); }
    emit(); return keys;
  };
  // a file from another device (or our own, read back). Broken entries are skipped
  const take = async (dev, o, more) => {
    const keys = new Set(), quiet = new Set();
    if (o && isObj(o.docs)) for (const [k, e] of Object.entries(o.docs)) {
      if (!KEY.test(k) || !isObj(e) || !Number.isInteger(e.t) || e.t < 1 || e.t > 4102444800000 || !(e.v === null || isObj(e.v))) continue;
      if (dev === 'claude' && !/^((tasks|notes)\/c-[a-z0-9]{4,20}|app\/claude\/.+)$/.test(k)) continue; // a Claude session may only leave tasks and notes
      const c = docs.get(k);
      if (wins(e.t, dev, c)) { docs.set(k, { t: e.t, v: e.v, d: dev }); keys.add(k); }
      else if (c && c.p && c.d === dev && c.t === e.t) { delete c.p; quiet.add(k); } // it did arrive, the answer got lost
    }
    if (keys.size || quiet.size || more) { await saveDocs([...keys, ...quiet], more); told(); }
    if (keys.size) emit(keys);
  };

  /* ---- talking to GitHub */
  const gh = async (path, o = {}) => {
    const c = o.cfg || s.cfg, head = { Authorization: 'Bearer ' + c.k, Accept: o.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json' };
    if (!s.sy.plainHead) head['X-GitHub-Api-Version'] = '2022-11-28';
    if (o.etag) head['If-None-Match'] = o.etag;
    const body = o.body && JSON.stringify(o.body); if (body) head['Content-Type'] = 'application/json';
    const stop = new AbortController(), late = setTimeout(() => stop.abort(), o.slow ? 150000 : 25000);
    let r, text;
    try {
      r = await fetch(API + '/repos/' + c.r + (path ? '/' + path : ''), { method: o.method || 'GET', headers: head, body, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: stop.signal, keepalive: !!(o.keep && body && body.length < 60000) });
      text = r.status === 304 ? null : new Uint8Array(await r.arrayBuffer());
    } catch (e) { throw new Err('net', 'No internet'); } finally { clearTimeout(late); }
    const out = { status: r.status, etag: r.headers.get('ETag'), headers: r.headers, bytes: text, text: () => new TextDecoder().decode(text), json: () => parse(new TextDecoder().decode(text)) || {} };
    if (r.ok || r.status === 304 || (o.ok || []).includes(r.status)) return out;
    if (r.status === 401) throw new Err('auth');
    if (r.status === 403 || r.status === 429) {
      const w = Number(r.headers.get('Retry-After')), left = r.headers.get('X-RateLimit-Remaining'), back = Number(r.headers.get('X-RateLimit-Reset'));
      if (w > 0) throw new Err('limit', '', Date.now() + w * 1000);
      if (left === '0' && back) throw new Err('limit', '', back * 1000);
      if (r.status === 429 || /rate limit/i.test(out.text())) throw new Err('limit', '', Date.now() + 60000);
      throw new Err('denied');
    }
    if (r.status === 404) throw new Err('gone');
    throw new Err('odd', 'GitHub answered ' + r.status);
  };
  const enc = x => new TextEncoder().encode(x);
  const b64 = x => { const b = enc(x); let o = ''; for (let i = 0; i < b.length; i += 32768) o += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(o); };
  const nap = ms => new Promise(f => setTimeout(f, ms));
  const pending = () => { let n = 0; for (const r of docs.values()) if (r.p) n++; return n; };
  const mine = () => { const o = {}; for (const [k, r] of docs) if (r.d === s.me) o[k] = { t: r.t, v: r.v }; return o; };
  const myFile = () => 'contents/data/' + s.me + '.json';

  const check = async cfg => {
    let r; const c = cfg || s.cfg;
    try { r = await gh('', { cfg: c }); }
    catch (e) { // some networks and browsers refuse the version line. Try once without it
      if (e.kind !== 'net' || s.sy.plainHead || navigator.onLine === false) throw e;
      s.sy.plainHead = true; try { r = await gh('', { cfg: c }); } catch (e2) { s.sy.plainHead = false; throw e2; }
    }
    const j = r.json(); if (j.private !== true) throw new Err('open');
    s.readonly = !!(j.permissions && j.permissions.push === false);
  };
  const reread = async () => { // our own file changed in the box: take what is in it, then write on top of that
    const m = await gh(myFile(), { ok: [404] }); if (m.status === 404) { s.sy.sha = null; return; }
    const sha = m.json().sha; if (sha === s.sy.sha) return;
    const r = await gh(myFile(), { raw: 1, slow: 1 }); s.sy.sha = sha; await take(s.me, parse(r.text()), { sync: s.sy });
  };
  let pushing = null;
  const push = keep => pushing || (pushing = (async () => {
    for (let i = 0; i < 7; i++) {
      const sent = []; for (const [k, r] of docs) if (r.p) sent.push([k, r.t]);
      if (!sent.length) return;
      const body = { message: s.me, content: b64(JSON.stringify({ device: s.me, v: 1, docs: mine() })) }; if (s.sy.sha) body.sha = s.sy.sha;
      const r = await gh(myFile(), { method: 'PUT', body, keep, slow: 1, ok: [409, 422] });
      if (r.status < 300) {
        s.sy.sha = (r.json().content || {}).sha; s.sy.wrote = Date.now(); const up = [];
        for (const [k, t] of sent) { const c = docs.get(k); if (c && c.p && c.t === t) { delete c.p; up.push(k); } }
        await saveDocs(up, { sync: s.sy }); told(); return;
      }
      if (i) await nap(150 * 2 ** i * (1 + Math.random())); // another device wrote at the same moment
      await reread();
    }
    throw new Err('odd', 'The box was busy');
  })().finally(() => { pushing = null; }));

  const pull = async () => {
    const l = await gh('contents/data', { etag: s.sy.list, ok: [404] }); if (l.status === 304) return;
    let files = []; if (l.status === 200) try { files = JSON.parse(l.text()); } catch {}
    const seen = s.sy.seen || (s.sy.seen = {}); if (!Array.isArray(files)) files = [];
    s.bad = s.bad.filter(n => files.some(f => f.name === n));
    for (const f of files) {
      if (!f || f.type !== 'file' || !/^[\w-]+\.json$/.test(f.name)) continue;
      if (f.name === s.me + '.json') { if (f.sha !== s.sy.sha && !pushing) await reread(); continue; }
      if (seen[f.name] === f.sha) continue;
      const r = await gh('contents/data/' + f.name, { raw: 1, slow: 1, ok: [404] }); if (r.status === 404) continue;
      const o = parse(r.text()), dev = f.name.slice(0, -5); s.bad = s.bad.filter(n => n !== f.name);
      if (!o || !isObj(o.docs)) s.bad.push(f.name); // broken file: keep what we have, look again when it changes
      seen[f.name] = f.sha; await take(dev, o, { sync: s.sy });
    }
    s.sy.list = l.status === 200 ? l.etag : null; await kv('sync', s.sy);
  };

  const text = (x, n) => typeof x === 'string' ? x.slice(0, n) : '';
  const clean = a => (Array.isArray(a) ? a : []).filter(x => isObj(x) && /^[\w-]{1,40}$/.test(x.id) && typeof x.name === 'string').map(x => {
    const url = x.kind === 'link' && /^https:\/\//.test(x.url) ? x.url : '', file = !url && x.phone !== false && /^[\w.-]+\.html$/.test(x.file) && /^[0-9a-f]{64}$/.test(x.sha) ? x.file : '';
    return { id: x.id, name: x.name.slice(0, 40), file, sha: file && x.sha, url, icon: text(x.icon, 20000), phone: x.phone !== false && !!(file || url) };
  });
  let looked = 0;
  const pullApps = async () => {
    looked = Date.now();
    const p = await gh('contents/apps/plan.json', { raw: 1, etag: s.plan && s.sy.plan, ok: [404] });
    if (p.status === 200) { const o = parse(p.text()); s.bad = s.bad.filter(n => n !== 'plan.json'); if (o) { s.plan = o; await kv('plan', o); s.sy.plan = p.etag; await kv('sync', s.sy); emit(); } else s.bad.push('plan.json'); }
    const w = await gh('contents/apps/words.json', { raw: 1, etag: s.words && s.sy.words, ok: [404] }); // the words he says and sends, if the PC put them there
    if (w.status === 200) { const o = parse(w.text()); if (o) { s.words = o; await kv('words', o); s.sy.words = w.etag; await kv('sync', s.sy); emit(); } }
    const a = await gh('contents/apps/apps.json', { raw: 1, etag: s.apps.length && s.sy.apps, ok: [404] });
    if (a.status === 200) {
      const o = parse(a.text()); s.bad = s.bad.filter(n => n !== 'apps.json');
      if (o && Array.isArray(o.apps)) {
        s.apps = clean(o.apps); s.sy.apps = a.etag; const gone = Object.keys(s.have).filter(id => !s.apps.some(x => x.id === id && x.file));
        await tx(['kv', 'apps'], 'readwrite', t => { t.objectStore('kv').put(s.apps, 'apps'); t.objectStore('kv').put(s.sy, 'sync'); for (const id of gone) t.objectStore('apps').delete(id); });
        for (const id of gone) delete s.have[id]; emit();
      } else s.bad.push('apps.json');
    }
    const bad = [];
    for (const x of s.apps) if (x.file && s.have[x.id] !== x.sha) {
      const r = await gh('contents/apps/' + x.file, { raw: 1, slow: 1, ok: [404] }); let sum = '';
      if (r.status === 200) sum = [...new Uint8Array(await crypto.subtle.digest('SHA-256', r.bytes))].map(b => b.toString(16).padStart(2, '0')).join('');
      if (sum !== x.sha) { bad.push(x.name); continue; } // half sent up: the copy we have stays, look again in a minute
      await tx(['apps'], 'readwrite', t => { t.objectStore('apps').put({ sha: sum, html: r.text() }, x.id); }); s.have[x.id] = sum; emit();
    }
    s.badApps = bad;
  };

  /* ---- when to talk: 2 s after the last tap, 10 s between writes, a look every 20 s while the app is in front */
  let busy = false, wait = 0, fails = 0, read = 0;
  const trouble = e => {
    const k = e.kind || 'odd'; if (!e.kind) console.error(e);
    if (k === 'net') { s.net = false; wait = Date.now() + Math.min(60000, 4000 * 2 ** Math.min(fails++, 4)); }
    else if (k === 'limit') { s.limited = e.until; wait = e.until; }
    else if (k === 'denied') s.readonly = true;
    else if (k === 'odd') wait = Date.now() + 30000;
    else s.stop = k;
  };
  // a question is out: look every 5 seconds until the answer is there
  const hot = () => { const old = Date.now() / 1000 - 900; for (const [k, x] of docs) if (k.startsWith('ask/') && x.v && x.v.state === 'waiting' && x.v.at > old) return true; return false; };
  const beat = async force => {
    if (!s.cfg || busy || (s.stop && !force) || document.hidden) return;
    const now = Date.now(); if (now < wait && !force) return;
    const out = pending() && !s.readonly && (force || (now >= tapped + TAP && now >= (s.sy.wrote || 0) + WRITE)), look = force || now >= read + (hot() ? 5000 : READ);
    if (!out && !look) return;
    busy = true;
    try {
      if (!s.checked || force) { await check(); s.checked = true; s.stop = ''; }
      if (out && !s.readonly) await push();
      if (look) { await pull(); read = Date.now(); if (force || read >= looked + APPS) await pullApps(); }
      s.net = true; s.limited = 0; fails = 0; s.sy.ok = Date.now(); kv('sync', s.sy).catch(() => {});
    } catch (e) { trouble(e); }
    busy = false; emit();
  };
  // leaving the app: send now. If a send is already on its way it may not have the last tap, so send once more behind it
  const flush = () => { const go = () => s.cfg && s.checked && !s.stop && !s.readonly && pending() ? push(true) : null; (pushing ? pushing.catch(() => {}).then(go) : Promise.resolve(go())).catch(trouble); };
  const wake = () => { if (document.hidden) { flush(); return; } read = 0; looked = 0; if (!s.limited || Date.now() > s.limited) wait = 0; if (s.stop) { s.stop = ''; s.checked = false; } beat(); };
  const start = () => {
    setInterval(beat, 1000); document.addEventListener('visibilitychange', wake); addEventListener('pagehide', () => { flush(); });
    addEventListener('online', () => { s.net = true; wait = 0; read = 0; beat(); emit(); }); addEventListener('offline', () => { s.net = false; emit(); }); beat();
  };

  /* ---- pairing */
  const readCode = x => {
    try {
      const t = String(x).trim(), m = /(?:^|[#?&])p=([\w-]+)/.exec(t), b = (m ? m[1] : t.replace(/[\s=]/g, '')).replace(/-/g, '+').replace(/_/g, '/');
      const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b), c => c.charCodeAt(0))));
      return REPO.test(o.r) && typeof o.k === 'string' && /^[\x21-\x7e]+$/.test(o.k) ? { r: o.r, k: o.k } : null;
    } catch { return null; }
  };
  const code = () => 'p=' + b64(JSON.stringify({ r: s.cfg.r, k: s.cfg.k })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const pair = async text => {
    const c = readCode(text); if (!c) return { ok: false, why: 'code' };
    let later = false;
    try { await check(c); } catch (e) { if (e.kind !== 'net' || s.cfg || navigator.onLine !== false) return { ok: false, why: e.kind || 'odd' }; later = true; }
    if (!s.cfg || s.cfg.r !== c.r) { s.sy = { plainHead: s.sy.plainHead }; for (const r of docs.values()) if (r.d === s.me) r.p = 1; await saveDocs(docs.keys()); }
    s.cfg = c; s.checked = !later; s.stop = ''; s.net = !later; wait = 0; read = 0; looked = 0;
    await tx(['kv'], 'readwrite', t => { t.objectStore('kv').put(c, 'cfg'); t.objectStore('kv').put(s.sy, 'sync'); });
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch {}
    emit(); beat(); return { ok: true, later };
  };
  const forget = async () => {
    s.cfg = null; const d = await open().catch(() => null); if (d) d.close(); dbp = null;
    await new Promise(f => { const q = indexedDB.deleteDatabase(DB); q.onsuccess = q.onerror = q.onblocked = f; });
    for (const st of [localStorage, sessionStorage]) try { for (const k of Object.keys(st)) if (k.startsWith('dash-') && k !== 'dash-api') st.removeItem(k); } catch {}
  };

  return {
    s, hex, load, start, change, pair, code, forget, pending, KEY,
    // for the Film screen: the same line to GitHub, with the same manners. json is ready to use
    call: async (method, path, body, o = {}) => { if (!s.cfg) throw new Err('auth'); const r = await gh(path, { method: method || 'GET', body, ...o }); let json = null; try { json = JSON.parse(r.text()); } catch {} return { status: r.status, ok: r.status < 300, json, headers: r.headers, text: r.text }; },
    now: () => beat(true), quick: () => beat(),
    send: () => { tapped = 0; s.sy.wrote = 0; read = 0; return beat(); }, // now, without the ten seconds between two saves
    get: k => { const r = docs.get(k); return r ? r.v : null; }, stamp: k => { const r = docs.get(k); return r ? r.d + ' ' + r.t : ''; },
    all: p => { const o = {}; for (const [k, r] of docs) if (r.v !== null && k.startsWith(p)) o[k] = r.v; return o; },
    on: f => { subs.add(f); return () => subs.delete(f); },
    app: id => tx(['apps'], 'readonly', t => t.objectStore('apps').get(id)).then(q => q.result),
    saveUndo: () => kv('undo', s.undo.slice(-20)).catch(() => {}),
  };
})();
