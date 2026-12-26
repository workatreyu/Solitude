'use strict';
/* Runs the apps. Each one sits in a closed frame: it can't see this page, its storage or the code, and can't load anything from outside. It can only ask through a private line. */

/* This function is put into every app before its own scripts. It runs inside the closed frame */
function dashInApp(ID, SPOT) {
  const line = new MessageChannel(), port = line.port1, wait = new Map(), watch = new Map(), ears = new Set(); let n = 0;
  const up = (m, more) => top.postMessage({ dash: ID, ...m }, '*', more || []); // carries his tap with it, which sound and copying need on an iPhone
  const ask = (m, tap) => new Promise((ok, no) => { const i = ++n; wait.set(i, [ok, no]); tap ? up({ ...m, i }) : port.postMessage({ ...m, i }); });
  const go = s => {
    if (!s) return; let id = s; try { id = decodeURIComponent(s); } catch {}
    const was = location.hash; try { location.hash = s; } catch {}
    if (location.hash === was) try { dispatchEvent(new Event('hashchange')); } catch {}
    const t = document.getElementById(id); if (t) t.scrollIntoView();
  };
  port.onmessage = e => {
    const m = e.data;
    if (m.re) { const w = wait.get(m.re); wait.delete(m.re); if (w) m.no ? w[1](Error(m.no)) : w[0](m.ok); }
    else if (m.w) { const f = watch.get(m.w); if (f) f(m.map); }
    else if (m.say) for (const f of [...ears]) f(m.say);
    else if (m.go) go(m.go);
  };
  up({ hello: 1 }, [line.port2]);
  addEventListener('error', e => { if (e.message) port.postMessage({ err: String(e.message).slice(0, 200) }); });
  addEventListener('unhandledrejection', e => port.postMessage({ err: String(e.reason && e.reason.message || e.reason).slice(0, 200) }));
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit' });
  const host = {
    kind: 'phone', app: ID, today: () => day.format(new Date()),
    docs: {
      all: p => ask({ all: String(p || '') }), set: (k, v) => ask({ set: k, v: v === undefined ? null : v }).then(() => {}),
      watch(p, f) { const w = ++n; watch.set(w, f); port.postMessage({ watch: w, p: String(p || '') }); return () => { watch.delete(w); port.postMessage({ stop: w }); }; }
    },
    say: t => up({ read: [String(t)], from: 0 }), read: (l, from) => up({ read: Array.from(l || [], String), from: from || 0 }), hush: () => up({ hush: 1 }),
    onsay(f) { ears.add(f); return () => ears.delete(f); },
    open: w => up({ open: String(w) }),
    copy: t => ask({ copy: String(t) }, true).then(ok => {
      if (ok) return true; t = String(t); // the page could not. Try here, then let the page show a Copy button
      const a = document.createElement('textarea'), had = document.activeElement; a.value = t; a.readOnly = true; a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(a); a.select(); a.setSelectionRange(0, t.length);
      let good = false; try { good = document.execCommand('copy'); } catch {} a.remove(); if (had && had.focus && had !== document.body) had.focus();
      return good || ask({ copy: t, show: 1 }, true);
    }).catch(() => false)
  };
  window.host = host;
  const one = (k, v) => ({ id: k.split('/').pop(), exists: v != null, data: () => v });
  const db = {
    collection: c => ({ onSnapshot: f => host.docs.watch('desk/' + c + '/', m => { const docs = Object.keys(m).map(k => one(k, m[k])); f({ docs, empty: !docs.length, size: docs.length, metadata: { fromCache: false } }); }) }),
    doc: p => ({ set: o => host.docs.set('desk/' + p, o), delete: () => host.docs.set('desk/' + p, null), get: () => host.docs.all('desk/' + p).then(m => one('desk/' + p, m['desk/' + p])) })
  };
  window.claude = { use: async x => x === 'db' ? db : null };
  // a closed frame has no storage of its own. These stand-ins stop an app from falling over when it asks
  for (const s of ['localStorage', 'sessionStorage']) { const m = new Map(); try { Object.defineProperty(window, s, { configurable: true, value: { getItem: k => m.has(String(k)) ? m.get(String(k)) : null, setItem: (k, v) => { m.set(String(k), String(v)); }, removeItem: k => { m.delete(String(k)); }, clear: () => m.clear(), key: i => [...m.keys()][i] ?? null, get length() { return m.size; } } }); } catch {} }
  try { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: t => host.copy(t).then(ok => { if (!ok) throw Error('Not copied'); }) } }); } catch {}
  addEventListener('click', e => {
    const a = !e.defaultPrevented && e.target.closest && e.target.closest('a[href]'); if (!a) return; const h = a.getAttribute('href').trim();
    if (h[0] === '#') { e.preventDefault(); go(h.slice(1)); }
    else if (/^https?:/i.test(h)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    else { e.preventDefault(); if (/^(tel|sms|mailto):/i.test(h)) up({ link: h }); }
  });
  if (SPOT) { const first = () => setTimeout(() => go(SPOT), 0); document.readyState === 'loading' ? addEventListener('DOMContentLoaded', first) : first(); }
}

/* The phone's own voice */
const Voice = (() => {
  const syn = window.speechSynthesis; let r = null, k = 0, last = 0;
  const pick = () => {
    const v = (syn.getVoices() || []).filter(x => /^en[-_](US|GB|AU|CA|IE)/i.test(x.lang)), good = ['Ava', 'Zoe', 'Evan', 'Nathan', 'Allison', 'Samantha', 'Susan', 'Tom', 'Daniel', 'Karen', 'Moira'];
    const mark = x => (/premium/i.test(x.name + x.voiceURI) ? 60 : /enhanced/i.test(x.name + x.voiceURI) ? 40 : 0) + (/^en[-_]US/i.test(x.lang) ? 8 : 0) + (i => i < 0 ? -30 : 20 - i)(good.findIndex(g => x.name.startsWith(g))) + (x.default ? 1 : 0);
    return v.sort((a, b) => mark(b) - mark(a))[0] || null;
  };
  const bits = t => { const o = []; for (const s of t.replace(/\s+/g, ' ').trim().match(/[^.!?]+[.!?]*["”’)]*\s*/g) || [t]) if (o.length && (o[o.length - 1] + s).length < 200) o[o.length - 1] += s; else o.push(s); return o; };
  const tell = m => { const f = r && r.tell; if (f) try { f(m); } catch {} };
  const off = why => { if (!r) return; const i = r.i; k++; syn.cancel(); tell({ state: 'off', i, why: why || '' }); r = null; };
  const go = () => {
    const id = ++k; while (r.i < r.list.length && !r.list[r.i].trim()) r.i++;
    if (r.i >= r.list.length) { tell({ state: 'end', i: Math.max(0, r.list.length - 1) }); r = null; return; }
    const b = bits(r.list[r.i]), v = pick(); let started = false; last = Date.now();
    b.forEach((t, j) => {
      const u = new SpeechSynthesisUtterance(t); u.lang = v ? v.lang : 'en-US'; if (v) u.voice = v; r.keep = (r.keep || []).slice(-30).concat(u); // Safari forgets the ones nobody holds
      u.onstart = () => { if (id !== k) return; last = Date.now(); if (!started) { started = true; tell({ state: 'start', i: r.i }); } };
      u.onend = () => { if (id !== k) return; last = Date.now(); if (j === b.length - 1) { r.i++; go(); } };
      u.onerror = e => { if (id === k && !/interrupted|canceled/.test(e.error)) off(e.error === 'not-allowed' ? 'The phone wants a tap first. Tap play again.' : 'The phone\'s voice stopped. Tap play again.'); };
      syn.speak(u);
    });
  };
  setInterval(() => { if (r && !document.hidden && !syn.speaking && !syn.pending && Date.now() - last > 4000) off('The phone\'s voice stopped. Tap play again.'); }, 1000);
  let awake = false;
  return {
    wake() { if (awake || !syn) return; awake = true; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; syn.speak(u); } catch {} }, // his tap on the app lets sound out later
    read(list, from, who, f) { if (!syn) return f({ state: 'off', i: from, why: 'This phone can\'t read aloud.' }); if (r && r.who !== who) off(); k++; syn.cancel(); r = { list, i: Math.max(0, from | 0), who, tell: f }; go(); },
    hush(who) { if (r && (!who || r.who === who)) off(); }
  };
})();

/* One app at a time, full screen */
const Runner = (() => {
  let cur = null;
  const put = (html, id, spot) => {
    const lit = x => JSON.stringify(x).replace(/</g, '\\u003c'), tag = '<style>@media(pointer:coarse){input:not([type=checkbox],[type=radio],[type=range]),select,textarea{font-size:max(16px,1em)!important}}</style><script>(' + dashInApp + ')(' + lit(id) + ',' + lit(spot || '') + ')</' + 'script>';
    const head = /<head(\s[^>]*)?>/i.exec(html), type = /^\s*(<!--[\s\S]*?-->\s*)*<!doctype[^>]*>(\s*<html[^>]*>)?/i.exec(html), at = head ? head.index + head[0].length : type ? type[0].length : 0;
    return (head || type ? '' : '<!doctype html>') + html.slice(0, at) + tag + html.slice(at);
  };
  const close = () => { if (!cur) return; Voice.hush(cur); for (const f of cur.stops.values()) f(); cur.off(); if (cur.port) cur.port.close(); clearTimeout(cur.late); cur.box.replaceChildren(); cur = null; };
  /* on = {open(where), copy(text), offer(text), link(url), snag(text), ready()} */
  const start = (box, id, html, spot, on) => {
    close(); const me = cur = { id, box, stops: new Map(), port: null, off: () => {}, late: 0 }, outer = document.createElement('iframe'); let inner = null;
    outer.src = 'run.html'; outer.title = id; me.late = setTimeout(() => { if (cur === me && !me.port) on.snag('It did not start'); }, 8000);
    const send = m => { try { me.port && me.port.postMessage(m); } catch (e) { console.error(e); } };
    const heard = e => {
      const m = e.data; if (cur !== me || !m || typeof m !== 'object') return; const back = m.i ? (ok, no) => send({ re: m.i, ok, no }) : () => {};
      if (m.err) return on.snag(String(m.err));
      if ('all' in m) return back(Store.all(String(m.all)));
      if ('set' in m) return Store.change([[m.set, m.v]]).then(() => back(true), x => back(null, x.message));
      if (m.watch) { let t = 0; const p = String(m.p), say = () => { t = 0; send({ w: m.watch, map: Store.all(p) }); }; say(); me.stops.set(m.watch, Store.on(keys => { if (!t && [...keys].some(k => k.startsWith(p))) t = setTimeout(say, 0); })); }
      if (m.stop) { const f = me.stops.get(m.stop); if (f) f(); me.stops.delete(m.stop); }
    };
    const called = e => { // only this app's own window is listened to
      if (cur !== me || !inner || e.source !== inner.contentWindow) return; const m = e.data; if (!m || m.dash !== id) return;
      if (m.hello && e.ports[0] && !me.port) { me.port = e.ports[0]; me.port.onmessage = heard; clearTimeout(me.late); on.ready(); }
      else if (Array.isArray(m.read)) Voice.read(m.read.map(String), m.from, me, x => send({ say: x }));
      else if (m.hush) Voice.hush(me);
      else if (m.open) on.open(String(m.open));
      else if (m.link && /^(tel|sms|mailto):/i.test(m.link)) on.link(m.link);
      else if (typeof m.copy === 'string') (m.show ? on.offer(m.copy) : on.copy(m.copy)).then(ok => send({ re: m.i, ok }));
    };
    addEventListener('message', called); me.off = () => removeEventListener('message', called);
    outer.onload = () => {
      if (cur !== me || inner) return; const d = outer.contentDocument; if (!d || !d.getElementById('stage')) return on.snag('It did not start');
      inner = d.createElement('iframe'); inner.title = id; inner.setAttribute('sandbox', 'allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox'); inner.srcdoc = put(html, id, spot); d.getElementById('stage').append(inner);
    };
    box.replaceChildren(outer);
  };
  return { start, close, get id() { return cur && cur.id; }, go: spot => { if (cur && cur.port && spot) cur.port.postMessage({ go: spot }); } };
})();
