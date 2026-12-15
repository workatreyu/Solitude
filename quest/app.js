// Sec+ Quest app logic. Content lives in data.js (window.SQ). Saved progress is keyed by question and card ids: keep them stable.
(function () {
'use strict';
var SQ = window.SQ || {}, D = SQ.D || [], L = SQ.L || [], P = SQ.P || [], C = SQ.C || [];
var MESSER = 'https://www.professormesser.com/security-plus/sy0-701/sy0-701-video/sy0-701-comptia-security-plus-course/';
var MESSER_BASE = 'https://www.professormesser.com/security-plus/sy0-701/sy0-701-video/';
var KEY = 'secplus-quest-v1';
// Device-only extras: an in-progress mission or practice exam, and where the app was when the page went away.
var SNAP = { mission: KEY + '-mission', mock: KEY + '-mock' }, AT_KEY = KEY + '-at';
var IV = [0, 1, 3, 7, 14, 30, 60];
var RANKS = [[0, 'Recruit'], [150, 'Deckhand'], [400, 'Watchstander'], [800, 'Operator'], [1400, 'Analyst'], [2200, 'Threat hunter'], [3200, 'Sentinel'], [4500, 'Architect'], [6000, 'Watch officer'], [8000, 'Exam ready']];
// S.m.st indexes STAGES: keep this order. The shore-night Watch step lives inside the brief stage (S.m.w, S.m.wl).
var STAGES = ['warm', 'brief', 'drill', 'mixed', 'teach', 'done'];
var STEP_NAMES = { warm: 'Warm-up review', watch: 'Watch', brief: 'Brief', drill: 'Drill', mixed: 'Mixed ops', teach: 'Teach-back' };
var DECKS = [['ports', 'Ports and protocols'], ['acr', 'Acronyms'], ['vs', 'Know the difference']];
var MOCK_MIX = { 1: 9, 2: 16, 3: 13, 4: 20, 5: 14 };
var GOAL = 3600, STREAK_SEC = 1200, STREAK_ITEMS = 10, IDLE = 120000, CUTOFF_H = 4;
var WATCH_CAP = 2700, WATCH_SLACK = 300, RESUME_MS = 30 * 60000, MOCK_MS = 75 * 60000;
var WEAK_N = 15, WEAK_MIN_ANS = 20, WEAK_MIN = 3;
var GUARD = 350;

// ---------- indexes ----------
var QI = {}, LV = {}, LIX = {}, LIDS = {}, DOMQ = {}, PI = {}, CI = {}, deckN = {};
L.forEach(function (lv, ix) {
  if (!Array.isArray(lv.q)) lv.q = [];
  if (!Array.isArray(lv.b)) lv.b = [];
  LV[lv.id] = lv; LIX[lv.id] = ix; LIDS[lv.id] = [];
  var dq = DOMQ[lv.d] || (DOMQ[lv.d] = []);
  lv.q.forEach(function (q, i) {
    if (!Array.isArray(q) || q.length < 3) return;
    var id = lv.id + '#' + i; QI[id] = { lv: lv, q: q }; LIDS[lv.id].push(id); dq.push(id);
  });
});
P = P.filter(function (p) { return p && p.id && (p.k === 'order' ? Array.isArray(p.items) && p.items.length : Array.isArray(p.pairs) && p.pairs.length); });
P.forEach(function (p) { PI[p.id] = p; });
C.forEach(function (c) {
  if (!Array.isArray(c) || c.length < 3) return;
  deckN[c[0]] = (deckN[c[0]] || 0) + 1; c.id = c[0] + deckN[c[0]]; CI[c.id] = c;
  if (!DECKS.some(function (d) { return d[0] === c[0]; })) DECKS.push([c[0], String(c[0])]);
});
C = C.filter(function (c) { return c && c.id; });
var QIDS = Object.keys(QI);
function lvIds(lv) { return LIDS[lv.id] || []; }
function domName(n) { for (var i = 0; i < D.length; i++) if (D[i].n === n) return D[i].t; return ''; }
function deckName(k) { for (var i = 0; i < DECKS.length; i++) if (DECKS[i][0] === k) return DECKS[i][1]; return String(k); }

// Videos: [objective, title, duration, YouTube id, page slug]. The slug is the saved-progress key: keep it stable.
var VID = (SQ.V || []).filter(function (v) { return Array.isArray(v) && v.length >= 5; }), VS = {}, VSLUG = {};
VID.forEach(function (v) { (VS[v[0]] = VS[v[0]] || []).push(v); VSLUG[v[4]] = v; });
function vidsFor(s) { return VS[s] || []; }
function vidSecs(v) { var s = 0; String(v[2]).split(':').forEach(function (x) { s = s * 60 + (+x || 0); }); return s; }
function vidMins(list) { var t = 0; list.forEach(function (v) { t += vidSecs(v); }); return Math.round(t / 60); }
function vidHref(v) { return v[3] ? 'https://www.youtube.com/watch?v=' + v[3] : MESSER_BASE + v[4] + '/'; }
function vidSeen(v) { return S.vw[v[4]] === 1; }
function vidCount(list) { return list.length + (list.length === 1 ? ' video' : ' videos'); }
function vidSum(list) { var w = list.filter(vidSeen).length; return vidCount(list) + ' · ' + vidMins(list) + ' min' + (w ? ' · ' + w + ' watched' : ''); }
function vidList(list) {
  return '<ul class="vids">' + list.map(function (v) {
    var seen = vidSeen(v);
    return '<li class="vid' + (seen ? ' seen' : '') + '"><a class="vlink" href="' + esc(vidHref(v)) + '" data-act="vopen" data-v="' + esc(v[4]) + '"><span class="vplay"></span><span class="vt">' + esc(v[1]) + '</span><span class="vd">' + esc(v[2]) + '</span></a><button class="vcheck" data-act="vseen" data-v="' + esc(v[4]) + '" aria-pressed="' + seen + '" aria-label="Watched: ' + esc(v[1]) + '"></button></li>';
  }).join('') + '</ul>';
}
function markVid(id, on) {
  if (!VSLUG[id]) return;
  if (on && !(id in S.vw)) { addXP(5); var t = today(); S.sec[t] = (S.sec[t] || 0) + vidSecs(VSLUG[id]); }
  S.vw[id] = on ? 1 : 0; save();
}
function unwatched(list) { return list.filter(function (v) { return !vidSeen(v); }); }
// Shore-night watch list: unwatched videos for the given level first, then the levels after it, capped near 45 minutes.
function shoreList(lv) {
  var out = [], tot = 0, lists = [vidsFor('0.1')];
  if (lv) for (var i = LIX[lv.id]; i < L.length; i++) if (L[i] === lv || !isDone(L[i])) lists.push(vidsFor(L[i].id));
  for (var a = 0; a < lists.length; a++) for (var b = 0; b < lists[a].length; b++) {
    var v = lists[a][b]; if (vidSeen(v)) continue;
    var s = vidSecs(v); if (out.length && (tot >= WATCH_CAP || tot + s > WATCH_CAP + WATCH_SLACK)) return out;
    out.push(v); tot += s;
  }
  return out;
}
function reached(lv) { return isDone(lv) || lv === curLevel() || lvIds(lv).some(function (id) { return S.q[id] && S.q[id].n > 0; }); }
function watchBacklog() { return memo('backlog', function () { var out = unwatched(vidsFor('0.1')); L.forEach(function (lv) { if (reached(lv)) out = out.concat(unwatched(vidsFor(lv.id))); }); return out; }); }

// ---------- helpers ----------
function $(s) { return document.querySelector(s); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function dayNum(d) { return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); }
// A study night runs until 4 am, so a mission started before midnight is still tonight's after it. Review due dates,
// the daily ring and the streak use the same night, so a miss at 00:30 is back in the next evening's warm-up.
function night() { return dayNum(new Date(Date.now() - CUTOFF_H * 36e5)); }
function today() { return night(); }
function dayDate(n) { var u = new Date(n * 864e5); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate(), 12); }
function ymd(n) { var u = new Date(n * 864e5), m = u.getUTCMonth() + 1, d = u.getUTCDate(); return u.getUTCFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d; }
function dayFromYmd(s) { var a = s.split('-'); return Math.round(Date.UTC(+a[0], +a[1] - 1, +a[2]) / 864e5); }
function fmtClock(ms) { var s = Math.max(0, Math.round(ms / 1000)); var m = Math.floor(s / 60); s = s % 60; return m + ':' + (s < 10 ? '0' : '') + s; }
function pct(x) { return Math.round(x * 100); }
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function isObj(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }
function num(x, d) { x = +x; return isFinite(x) ? x : d; }
function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
function lsGet(k) { try { var r = localStorage.getItem(k); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
function lsSet(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

// ---------- state ----------
function fresh() { return { v: 1, ts: 0, xp: 0, q: {}, c: {}, p: {}, lv: {}, days: {}, t0: null, exam: null, m: null, mock: [], rate: 1, sfx: true, free: false, teach: {}, vw: {}, mode: 'aboard', sec: {}, hist: {} }; }
var S = fresh(), bootTs = 0, REV = 0, HOLD = false;
var V = { tab: 'home', run: false, screen: null };
var R = null;
var cloud = { doc: null, ref: null, ok: false, busy: false, dirty: false, again: false, tm: 0, reading: false };

// Coerces types only, so a damaged save or backup code cannot break rendering. Field meanings never change here.
function sanitize(s) {
  var f = fresh();
  ['q', 'c', 'p', 'lv', 'days', 'teach', 'vw', 'sec', 'hist'].forEach(function (k) { if (!isObj(s[k])) s[k] = f[k]; });
  ['q', 'c', 'p'].forEach(function (k) {
    var st = s[k];
    for (var id in st) {
      var r = st[id]; if (!isObj(r)) { delete st[id]; continue; }
      r.b = Math.max(0, Math.min(6, Math.round(num(r.b, 0)))); r.d = num(r.d, 0); r.n = Math.max(0, num(r.n, 0)); r.k = Math.max(0, num(r.k, 0));
    }
  });
  ['days', 'sec', 'teach'].forEach(function (k) { var o = s[k]; for (var x in o) { if (!isFinite(+o[x])) delete o[x]; else o[x] = +o[x]; } });
  for (var l in s.lv) if (!isObj(s.lv[l])) delete s.lv[l];
  for (var hd in s.hist) s.hist[hd] = s.hist[hd] ? 1 : 0;
  for (var v in s.vw) s.vw[v] = s.vw[v] === 1 ? 1 : 0;
  s.xp = Math.max(0, num(s.xp, 0)); s.ts = num(s.ts, 0);
  s.t0 = s.t0 === null || s.t0 === undefined ? null : num(s.t0, null);
  if (typeof s.exam !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s.exam)) s.exam = null;
  s.mock = Array.isArray(s.mock) ? s.mock.filter(function (x) { return isObj(x) && isFinite(+x.d) && isFinite(+x.pct); }) : [];
  s.mock.forEach(function (x) { x.d = +x.d; x.pct = +x.pct; x.n = num(x.n, 0); });
  s.rate = Math.max(0.8, Math.min(1.4, num(s.rate, 1)));
  s.sfx = s.sfx !== false; s.free = s.free === true;
  s.mode = s.mode === 'ashore' ? 'ashore' : 'aboard';
  var m = s.m;
  if (m !== null) {
    if (!isObj(m) || !isFinite(+m.day) || !isFinite(+m.st)) s.m = null;
    else {
      m.day = +m.day; m.st = Math.max(0, Math.round(+m.st));
      m.el = num(m.el, 0); m.ok = num(m.ok, 0); m.n = num(m.n, 0); m.xp = num(m.xp, s.xp);
      if (typeof m.lv !== 'string' || !LV[m.lv]) m.lv = null;
      m.fin = !!m.fin; if (!Array.isArray(m.cl)) m.cl = []; m.w = m.w ? 1 : 0;
      if (m.wl !== undefined && !Array.isArray(m.wl)) delete m.wl;
    }
  }
  s.v = 1;
  return s;
}
function adopt(o) { var s = fresh(); for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) s[k] = o[k]; return sanitize(s); }
function loadLocal() { var o = lsGet(KEY); if (o && o.v === 1) S = adopt(o); bootTs = S.ts || 0; REV++; }
function saveLocal() { lsSet(KEY, S); }
function save() { REV++; if (HOLD) return; S.ts = Date.now(); saveLocal(); cloudSave(); }

// Progress also syncs to the viewer's private space in the artifact database, when that is available.
// Nothing is written until the first read has answered. Remote wins when it is newer than what this device had at boot.
function cloudInit() {
  var c = window.claude; if (!c || typeof c.use !== 'function') return;
  var pr; try { pr = Promise.all([c.use('db'), c.use('user')]); } catch (e) { return; }
  pr.then(function (r) {
    var db = r[0], user = r[1]; if (!db || !user || typeof user.id !== 'function' || typeof db.doc !== 'function') return;
    return Promise.resolve(user.id()).then(function (id) {
      if (!id) return;
      cloud.doc = db.doc('data/users/' + id + '/progress'); cloudRead();
    });
  }).catch(function () {});
}
// Reads the cloud copy: at boot, and again when the page comes back after being hidden or idle, since another device
// may have saved in between. Writes wait while a read is out. After the first read, remote wins when it is newer than
// this device was when the read started, so a phone left open in the background cannot write its old progress over new.
function cloudRead() {
  var ref = cloud.doc; if (!ref || cloud.reading) return;
  cloud.reading = true; var base = cloud.ok ? S.ts : bootTs;
  var p; try { p = Promise.resolve(ref.get()); } catch (e) { p = Promise.reject(e); }
  p.then(function (snap) {
    var first = !cloud.ok, adopted = false, remote = null;
    if (snap && snap.exists) {
      var d = typeof snap.data === 'function' ? snap.data() : null;
      try { remote = d && typeof d.json === 'string' ? JSON.parse(d.json) : null; } catch (e) {}
      cloud.ok = true;
    } else if (snap && !(snap.metadata && snap.metadata.fromCache)) { cloud.ok = true; }
    if (!cloud.ok) return;
    cloud.ref = ref; cloud.reading = false; cloud.at = Date.now();
    if (remote && remote.v === 1 && num(remote.ts, 0) > base) { cloud.dirty = false; adoptRemote(remote); adopted = true; }
    if (!adopted && (cloud.dirty || (first && S.ts > 0))) cloudSave();
    if (first && V.screen && V.screen.k === 'settings') render(true);
  }).catch(function () {}).then(function () { if (cloud.reading) { cloud.reading = false; if (cloud.ok && cloud.dirty) cloudSave(); } });
}
function adoptRemote(remote) {
  S = adopt(remote); REV++; saveLocal();
  if (V.run || (V.screen && V.screen.mission)) { stopAudio(); R = null; V.run = false; V.screen = null; V.tab = 'home'; render(); }
  else render(true);
  toast('Progress loaded from your account');
}
// At most one write in flight, at most one every 2 seconds, and it always sends the latest state.
// now: the page is going away, so write in this task rather than on a timer that may never run.
function cloudSave(now) {
  if (!cloud.ok || !cloud.ref || cloud.reading) { cloud.dirty = true; return; }
  if (now) { clearTimeout(cloud.tm); return cloudFlush(); }
  if (!cloud.tm) cloud.tm = setTimeout(cloudFlush, 2000);
}
function cloudFlush() {
  clearTimeout(cloud.tm); cloud.tm = 0;
  if (cloud.reading) { cloud.dirty = true; return; }
  if (cloud.busy) { cloud.again = true; return; }
  cloud.busy = true; cloud.dirty = false;
  var p; try { p = Promise.resolve(cloud.ref.set({ json: JSON.stringify(S), ts: S.ts })); } catch (e) { p = Promise.resolve(); }
  p.then(function () { cloud.at = Date.now(); cloud.err = false; }, function () { cloud.dirty = true; cloud.err = true; }).then(function () { cloud.busy = false; paintSave(); if (cloud.again) { cloud.again = false; cloudSave(); } });
}

// ---------- derived values (cached per state revision and day) ----------
var MEMO = { rev: -1, s: null, day: -1, v: {} };
function memo(k, fn) { var t = today(); if (MEMO.rev !== REV || MEMO.s !== S || MEMO.day !== t) MEMO = { rev: REV, s: S, day: t, v: {} }; if (!(k in MEMO.v)) MEMO.v[k] = fn(); return MEMO.v[k]; }

// ---------- progress model ----------
function rec(store, id) { return store[id] || { b: 0, d: 0, n: 0, k: 0 }; }
// A question counts toward clearing its level once answered right, first try (k) or second try (c).
function cleared(r) { return r.k >= 1 || r.c === 1; }
function srs(store, id, ok, easy) {
  var r = store[id] || (store[id] = { b: 0, d: 0, n: 0, k: 0 });
  r.n++;
  if (ok) { r.k++; r.b = Math.min(6, r.b + (easy ? 2 : 1)); r.d = today() + IV[r.b]; }
  else { r.b = 0; r.d = today() + 1; }
  REV++;
}
function tick() { var t = today(); S.days[t] = (S.days[t] || 0) + 1; }
function dayOK(t) { return (S.days[t] || 0) >= STREAK_ITEMS || (S.sec[t] || 0) >= STREAK_SEC; }
function streak() { var t = today(), n = 0; if (!dayOK(t)) t--; while (dayOK(t)) { n++; t--; } return n; }
function rankOf(xp) { var i = 0; for (var j = 0; j < RANKS.length; j++) if (xp >= RANKS[j][0]) i = j; return i; }
function addXP(n) {
  if (!n) return; var a = rankOf(S.xp); S.xp += n; var b = rankOf(S.xp);
  if (b > a) toast('Promoted to ' + RANKS[b][1]);
}
function isDone(lv) { return !!(lv && S.lv[lv.id] && S.lv[lv.id].done); }
function mastery(ids) { if (!ids.length) return 0; var s = 0; ids.forEach(function (id) { s += Math.min(rec(S.q, id).b, 4) / 4; }); return s / ids.length; }
function stars(lv) { if (!isDone(lv)) return 0; var m = mastery(lvIds(lv)); return m >= 0.75 ? 3 : m >= 0.4 ? 2 : 1; }
function domMastery(n) { return memo('dom' + n, function () { return mastery(DOMQ[n] || []); }); }
function readiness() { return memo('ready', function () { var s = 0, w = 0; D.forEach(function (d) { s += d.w * domMastery(d.n); w += d.w; }); return w ? s / w : 0; }); }
// A level with no questions yet (content mid-rewrite) is skipped so it cannot block the mission.
function passable(lv) { return isDone(lv) || !lvIds(lv).length; }
function curLevel() { return memo('cur', function () { for (var i = 0; i < L.length; i++) if (!passable(L[i])) return L[i]; return null; }); }
function leftToClear(lv) { return lvIds(lv).filter(function (id) { return !cleared(rec(S.q, id)); }).length; }
function checkLevel(lv) {
  if (isDone(lv)) return;
  var ids = lvIds(lv);
  if (ids.length && ids.every(function (id) { return cleared(rec(S.q, id)); })) {
    S.lv[lv.id] = { done: today() }; REV++; addXP(40); toast('Compartment ' + lv.id + ' cleared');
    if (R) R.cl.push(lv.id);
    if (missionActive() && S.m.cl.indexOf(lv.id) < 0) S.m.cl.push(lv.id);
  }
}
function locked(lv) {
  if (S.free) return false; var i = L.indexOf(lv); if (i <= 0 || isDone(lv)) return false;
  if (passable(L[i - 1])) return false;
  return !lvIds(lv).some(function (id) { return rec(S.q, id).n > 0; });
}
function dueQ() { return memo('dueQ', function () { var t = today(); return QIDS.filter(function (id) { var r = S.q[id]; return r && r.d <= t; }); }); }
function dueCount() { return memo('dueN', function () { return dueCards().length + dueQ().length; }); }
function answeredN() { return memo('ans', function () { var n = 0; QIDS.forEach(function (id) { if (S.q[id] && S.q[id].n) n++; }); return n; }); }
// Weak spots: answered questions with the most misses, then the lowest box. Mastered ones (box 3 and up) drop out.
function weakIds() {
  return memo('weak', function () {
    var out = [];
    QIDS.forEach(function (id) { var r = S.q[id]; if (!r || !r.n) return; var miss = Math.max(0, r.n - r.k); if (r.b >= 3 || (!miss && r.b > 0)) return; out.push([miss, r.b, r.d, id]); });
    out.sort(function (a, b) { return b[0] - a[0] || a[1] - b[1] || a[2] - b[2]; });
    return out.map(function (x) { return x[3]; });
  });
}

// ---------- item builders ----------
function qItem(id) { return { k: 'q', id: id }; }
function dueCards(deck) { var t = today(); return C.filter(function (c) { var r = S.c[c.id]; return r && r.d <= t && (!deck || c[0] === deck); }); }
function newCards(deck, n) {
  var out = [];
  if (deck) { C.forEach(function (c) { if (c[0] === deck && !S.c[c.id] && out.length < n) out.push(c); }); return out; }
  var pools = DECKS.map(function (d) { return C.filter(function (c) { return c[0] === d[0] && !S.c[c.id]; }); });
  var i = 0; while (out.length < n && pools.some(function (p) { return p.length; })) { var p = pools[i % pools.length]; if (p.length) out.push(p.shift()); i++; }
  return out;
}
function cardItems(list) { return list.map(function (c) { return { k: 'c', id: c.id }; }); }
function warmItems() {
  var t = today();
  var cards = shuffle(dueCards()).slice(0, 12).concat(newCards(null, 8));
  var qs = shuffle(dueQ()).sort(function (a, b) { return S.q[a].b - S.q[b].b; }).slice(0, 10);
  var ps = P.filter(function (p) { var r = S.p[p.id]; return r && r.d <= t; }).slice(0, 2);
  return cardItems(cards).concat(shuffle(qs).map(qItem), ps.map(function (p) { return { k: 'p', id: p.id }; }));
}
// Uncleared questions first. A compartment with up to 20 left clears in one drill; bigger ones take 16 a night.
function drillItems(lv, replay) {
  var ids = shuffle(lvIds(lv)), un = leftToClear(lv);
  ids.sort(function (a, b) { var x = rec(S.q, a), y = rec(S.q, b); return (cleared(x) ? 1 : 0) - (cleared(y) ? 1 : 0) || x.b - y.b; });
  var items = shuffle(ids.slice(0, un <= 20 ? Math.max(12, un) : 16)).map(qItem);
  P.forEach(function (p) { if (p.lv === lv.id && (replay || rec(S.p, p.id).k < 1)) items.push({ k: 'p', id: p.id }); });
  return items;
}
function mixedItems(skipLv, n) {
  var pool = QIDS.filter(function (id) { var x = QI[id]; return x.lv.id !== skipLv && (isDone(x.lv) || rec(S.q, id).n > 0); });
  pool = pool.map(function (id) { return [rec(S.q, id).b + Math.random() * 2, id]; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, n).map(function (x) { return qItem(x[1]); });
  var pb = P.filter(function (p) { return p.lv !== skipLv && LV[p.lv] && isDone(LV[p.lv]) && rec(S.p, p.id).b < 2; });
  if (pb.length && pool.length) pool.unshift({ k: 'p', id: shuffle(pb)[0].id });
  return shuffle(pool);
}
function mockItems() {
  var items = shuffle(P).slice(0, 3).map(function (p) { return { k: 'p', id: p.id }; });
  var qs = [];
  D.forEach(function (d) { qs = qs.concat(shuffle(DOMQ[d.n] || []).slice(0, MOCK_MIX[d.n] || 10)); });
  return items.concat(shuffle(qs).map(qItem));
}
function itemDomain(it) { return it.k === 'q' ? QI[it.id].lv.d : it.k === 'p' ? PI[it.id].d : 0; }

// ---------- run engine ----------
function prep(it) {
  if (it.ready) return; it.ready = true;
  if (it.k === 'q') {
    var q = QI[it.id].q, corr = Array.isArray(q[1]) ? q[1] : [q[1]];
    it.need = corr.length; it.text = q[0]; it.e = q[q.length - 1]; it.sel = [];
    it.opts = shuffle(corr.map(function (t) { return { t: t, ok: true }; }).concat(q.slice(2, q.length - 1).map(function (t) { return { t: t, ok: false }; })));
  } else if (it.k === 'p') {
    var p = PI[it.id];
    if (p.k === 'order') {
      var idx = p.items.map(function (x, i) { return i; }); it.sh = shuffle(idx);
      for (var g = 0; g < 20 && idx.length > 1 && it.sh.every(function (v, i) { return v === i; }); g++) it.sh = shuffle(idx);
      it.seq = [];
    } else {
      var seen = {};
      it.rights = shuffle(p.pairs.map(function (x) { return x[1]; }).filter(function (r) { if (seen[r]) return false; seen[r] = 1; return true; }));
      it.sel = {};
    }
  }
}
function itemValid(it) { return it && (it.k === 'q' ? !!QI[it.id] : it.k === 'p' ? !!PI[it.id] : it.k === 'c' ? !!CI[it.id] : it.k === 't' ? !!(LV[it.lv] && LV[it.lv].r) : false); }
function startRun(o) {
  var items = (o.items || []).filter(itemValid);
  if (!items.length) { if (!o.quiet) toast('Nothing to study here right now.'); return false; }
  stopAudio();
  R = { label: o.label, items: items, i: 0, defer: !!o.defer, done: o.done, ok: 0, n: 0, combo: 0, limit: o.limit || 0, t0: Date.now(), requeue: !!o.requeue, missed: [], mission: !!o.mission, xp: 0, kind: o.kind || null, cl: [] };
  prep(R.items[0]); V.run = true; V.screen = null; render(); return true;
}
function evalItem(it) {
  if (it.k === 'q') { var okN = 0; for (var i = 0; i < it.sel.length; i++) { if (!it.opts[it.sel[i]].ok) return false; okN++; } return okN === it.need; }
  var p = PI[it.id];
  if (p.k === 'order') return it.seq.length === p.items.length && it.seq.every(function (v, i) { return p.items[v] === p.items[i]; });
  return p.pairs.every(function (pr, i) { return it.sel[i] === pr[1]; });
}
function answered(it) {
  if (!it.ready) return false;
  if (it.k === 'q') return it.sel.length > 0;
  if (it.k === 'p') return it.seq ? it.seq.length > 0 : Object.keys(it.sel).some(function (k) { return it.sel[k]; });
  return true;
}
function complete(it) {
  if (it.k === 'q') return it.sel.length === it.need;
  var p = PI[it.id];
  if (p.k === 'order') return it.seq.length === p.items.length;
  return p.pairs.every(function (pr, i) { return !!it.sel[i]; });
}
// Accuracy and XP count first attempts only. A re-queued second try earns a small bonus and marks the question
// cleared for its level, but its review box stays at 0 so it returns tomorrow.
function grade(it, ok) {
  if (it.graded) return;
  it.graded = true; it.ok = ok;
  var first = !it.again, st = it.k === 'q' ? S.q : S.p, xp = 0;
  if (first) {
    R.n++; if (ok) { R.ok++; R.combo++; } else { R.combo = 0; R.missed.push(it); }
    srs(st, it.id, ok); tick();
    if (ok) xp = (it.k === 'p' ? 15 : 10) + (R.combo >= 5 ? 5 : R.combo >= 3 ? 2 : 0);
  } else if (ok) { xp = 4; if (st[it.id]) st[it.id].c = 1; }
  if (ok && it.k === 'q') checkLevel(QI[it.id].lv);
  it.xp = xp; R.xp += xp; addXP(xp);
  if (!ok && R.requeue && first) R.items.push({ k: it.k, id: it.id, again: true });
  save();
}
function submit() {
  if (!R || R.defer) return; var it = R.items[R.i];
  if (!it || it.graded || !(it.k === 'q' || it.k === 'p') || !complete(it)) return;
  var ok = evalItem(it); grade(it, ok); beep(ok); render(true);
  var fb = $('#fb'); if (fb) { try { fb.focus({ preventScroll: true }); } catch (e) {} if (fb.scrollIntoView) fb.scrollIntoView({ block: 'nearest' }); }
}
function next() {
  if (!R) return; var it = R.items[R.i];
  if (!R.defer && it && (it.k === 'q' || it.k === 'p') && !it.graded) return;
  R.i++; if (R.i >= R.items.length) return finishRun();
  prep(R.items[R.i]); render();
}
function finishRun() {
  if (!R) return; var r = R;
  // Scoring a 75-item exam writes the save once, not once per item.
  // A blank counts as wrong in the score, but it is not an attempt: no review reset and no streak item.
  if (r.defer) { HOLD = true; try { r.items.forEach(function (it) { prep(it); if (it.graded) return; if (answered(it)) grade(it, evalItem(it)); else { it.graded = true; it.ok = false; r.n++; r.combo = 0; r.missed.push(it); } }); } finally { HOLD = false; } save(); }
  if (r.kind) lsSet(SNAP[r.kind], null);
  var res = { ok: r.ok, n: r.n, missed: r.missed, items: r.items, label: r.label, xp: r.xp, ms: Date.now() - r.t0, cl: r.cl }, done = r.done;
  R = null; V.run = false; done(res);
}

// In-progress missions and practice exams survive a page reload: a compact snapshot is kept on this device.
function serItem(it) {
  var o = { k: it.k, id: it.id };
  if (it.lv) o.lv = it.lv; if (it.again) o.a = 1;
  if (it.graded) { o.g = 1; o.ok = it.ok ? 1 : 0; }
  else if (it.ready && answered(it)) {
    if (it.k === 'q') { o.s = it.sel.map(function (i) { return it.opts[i].t; }); o.o = it.opts.map(function (x) { return x.t; }); }
    else if (it.seq) o.s = it.seq.slice(); else o.s = it.sel;
  }
  return o;
}
function snapRun() {
  if (!R || !R.kind) return;
  lsSet(SNAP[R.kind], { day: S.m ? S.m.day : null, st: S.m ? S.m.st : null, lv: S.m ? S.m.lv : null, label: R.label, i: R.i, ok: R.ok, n: R.n, xp: R.xp, combo: R.combo, t0: R.t0, limit: R.limit, defer: R.defer, requeue: R.requeue, cl: R.cl, items: R.items.map(serItem) });
}
function restoreRun(kind, done) {
  var o = lsGet(SNAP[kind]);
  if (!isObj(o) || !Array.isArray(o.items)) { lsSet(SNAP[kind], null); return false; }
  var items = [], at = 0;
  o.items.forEach(function (x, ix) {
    if (!isObj(x)) return;
    var it = { k: x.k, id: x.id }; if (x.lv) it.lv = x.lv; if (x.a) it.again = true;
    if (!itemValid(it)) return;
    if (ix < num(o.i, 0)) at++;
    if (x.g) { it.graded = true; it.ok = !!x.ok; }
    else if (x.s) {
      prep(it);
      // Put the options back in the order he saw them before the reload.
      if (it.k === 'q' && Array.isArray(x.o) && x.o.length === it.opts.length) { var byT = {}; it.opts.forEach(function (op) { byT[op.t] = op; }); var re = x.o.map(function (t) { return byT[t]; }); if (re.every(Boolean)) it.opts = re; }
      if (it.k === 'q' && Array.isArray(x.s)) it.sel = x.s.map(function (t) { for (var i = 0; i < it.opts.length; i++) if (it.opts[i].t === t) return i; return -1; }).filter(function (i, j, a) { return i >= 0 && a.indexOf(i) === j; }).slice(0, it.need);
      else if (it.seq && Array.isArray(x.s)) it.seq = x.s.filter(function (v, j, a) { return v >= 0 && v < PI[it.id].items.length && a.indexOf(v) === j; });
      else if (!it.seq && isObj(x.s)) PI[it.id].pairs.forEach(function (pr, i) { var v = x.s[i]; if (typeof v === 'string' && it.rights.indexOf(v) >= 0) it.sel[i] = v; });
    }
    items.push(it);
  });
  lsSet(SNAP[kind], null);
  if (!items.length) return false;
  stopAudio();
  R = { label: String(o.label || ''), items: items, i: at, defer: !!o.defer, done: done, ok: num(o.ok, 0), n: num(o.n, 0), combo: num(o.combo, 0), limit: num(o.limit, 0), t0: num(o.t0, Date.now()), requeue: !!o.requeue, missed: [], mission: kind === 'mission', xp: num(o.xp, 0), kind: kind, cl: Array.isArray(o.cl) ? o.cl : [] };
  R.missed = items.filter(function (it) { return it.graded && !it.ok && !it.again; });
  if (!R.defer) while (R.i < R.items.length && R.items[R.i].graded) R.i++;
  V.run = true; V.screen = null;
  if (R.i >= R.items.length || (R.limit && Date.now() - R.t0 >= R.limit)) {
    if (R.limit && Date.now() - R.t0 >= R.limit) toast('Time ran out. Your exam was scored.');
    finishRun(); return true;
  }
  prep(R.items[R.i]); render(); return true;
}
function mockLeft() { var o = lsGet(SNAP.mock); return isObj(o) && Array.isArray(o.items) ? num(o.limit, MOCK_MS) - (Date.now() - num(o.t0, 0)) : null; }

// ---------- mission ----------
function missionActive() { return !!(S.m && S.m.day === night() && !S.m.fin); }
function startMission() {
  if (S.t0 === null) S.t0 = today();
  if (!missionActive()) {
    lsSet(SNAP.mission, null); var lv = curLevel();
    S.m = { day: night(), st: 0, el: 0, xp: S.xp, ok: 0, n: 0, lv: lv ? lv.id : null, fin: false, cl: [], w: 0 };
  }
  save(); runStage();
}
function resumeStage() {
  var o = lsGet(SNAP.mission), m = S.m;
  if (isObj(o) && o.day === m.day && o.st === m.st && o.lv === m.lv) return restoreRun('mission', stageDone);
  lsSet(SNAP.mission, null); return false;
}
function runStage() {
  var m = S.m; if (!m) return go('home');
  var lv = m.lv && LV[m.lv], st = STAGES[m.st], items;
  if ((st === 'warm' || st === 'drill' || st === 'mixed' || st === 'teach') && resumeStage()) return;
  if (st === 'warm') { items = warmItems(); if (!startRun({ kind: 'mission', quiet: true, label: STEP_NAMES.warm, items: items, requeue: true, done: stageDone, mission: true })) return stageDone(); }
  else if (st === 'brief') {
    if (!lv) return stageDone();
    if (S.mode === 'ashore' && !m.w) {
      if (!m.wl) { m.wl = shoreList(lv).map(function (v) { return v[4]; }); save(); }
      if (wlList(m).length) { V.run = false; V.screen = { k: 'watch', mission: true }; return render(); }
    }
    V.run = false; V.screen = { k: 'brief', lv: lv.id, mission: true }; render();
  }
  else if (st === 'drill') { if (!lv || !startRun({ kind: 'mission', quiet: true, label: 'Drill ' + lv.id, items: drillItems(lv), requeue: true, done: stageDone, mission: true })) return stageDone(); }
  else if (st === 'mixed') { items = mixedItems(m.lv, lv ? 8 : 20); if (!startRun({ kind: 'mission', quiet: true, label: STEP_NAMES.mixed, items: items, done: stageDone, mission: true })) return stageDone(); }
  else if (st === 'teach') { if (!lv || !lv.r || !startRun({ kind: 'mission', quiet: true, label: STEP_NAMES.teach, items: [{ k: 't', lv: lv.id }], done: stageDone, mission: true })) return stageDone(); }
  else { lsSet(SNAP.mission, null); if (!m.fin) { m.fin = true; S.hist[m.day] = 1; if (!m.paid) { m.paid = 1; addXP(50); } save(); } V.run = false; V.screen = { k: 'debrief' }; render(); }
}
// After the drill, pause only when there is news: a compartment cleared, or misses that come back tomorrow.
function stageDone(res) {
  var m = S.m; if (!m) return go('home');
  var st = STAGES[m.st], lv = m.lv && LV[m.lv];
  if (res) { m.ok += res.ok; m.n += res.n; }
  m.st++; save();
  if (st === 'drill' && lv && res) {
    var cl = (res.cl || []).indexOf(lv.id) >= 0, miss = res.missed.length;
    if (cl || miss) { V.run = false; V.screen = { k: 'inter', lv: lv.id, ok: res.ok, n: res.n, miss: miss, cl: cl, mission: true }; return render(); }
    toast('Drill ' + lv.id + ': ' + res.ok + ' of ' + res.n + ' right');
  }
  runStage();
}
function wlList(m) { return (m.wl || []).map(function (s) { return VSLUG[s]; }).filter(Boolean); }
// Plan steps for display. The Watch step shows on shore nights while there is something to watch.
function stepKeys(m) {
  var lvId = m ? m.lv : (curLevel() || {}).id;
  if (!lvId) return ['warm', 'mixed'];
  var keys = ['warm'];
  if (S.mode === 'ashore') {
    var has = m && m.wl ? wlList(m).length > 0 : m && m.st > 1 ? false : shoreList(LV[lvId]).length > 0;
    if (has) keys.push('watch');
  }
  return keys.concat(['brief', 'drill', 'mixed', 'teach']);
}
function curKey(m) {
  var st = STAGES[m.st] || 'done';
  if (st === 'brief' && S.mode === 'ashore' && !m.w && (m.wl ? wlList(m).length : m.lv && shoreList(LV[m.lv]).length)) return 'watch';
  return st;
}
function stepInfo(m) { var keys = stepKeys(m), i = keys.indexOf(curKey(m)); if (i < 0) i = STAGES[m.st] === 'done' ? keys.length : 0; return { keys: keys, i: i, n: keys.length }; }
function planLabel(k, lv, m) {
  if (k === 'warm') { var due = dueCount(); return STEP_NAMES.warm + (due ? ' · ' + due + ' due' : ''); }
  if (k === 'watch') { var list = m && m.wl ? wlList(m) : shoreList(lv); return 'Watch ' + vidCount(list) + ' (' + vidMins(list) + ' min)'; }
  if (k === 'brief') return S.mode === 'aboard' && unwatched(vidsFor(lv.id)).length ? 'Brief (videos saved for a shore night)' : 'Brief';
  if (k === 'drill') return 'Drill ' + lv.id;
  return STEP_NAMES[k];
}

// ---------- study time ----------
// Real study seconds per local day: counted on study screens while the page is visible and touched in the last 2 minutes.
var ACTV = { last: Date.now(), tick: Date.now(), ms: 0, sinceSave: 0, day: today() };
function noteInput() { var now = Date.now(); if (now - ACTV.last > IDLE) cloudRead(); ACTV.last = now; }
function studyScreen() {
  if (V.run) return true;
  if (V.screen) return V.screen.k === 'brief' || V.screen.k === 'watch' || V.screen.k === 'inter';
  return V.tab === 'cards' || V.tab === 'exam' || V.tab === 'listen';
}
function missionScreen() { return !!((R && R.mission) || (V.screen && V.screen.mission)); }
function counting() { if (document.hidden) return false; if (AU.now) return true; return studyScreen() && Date.now() - ACTV.last < IDLE; }
function tickSecond() {
  var now = Date.now(), dt = now - ACTV.tick, t = today(); ACTV.tick = now;
  if (dt < 0 || dt > 5000) dt = 0;
  if (t !== ACTV.day) { ACTV.day = t; if (!V.run) render(true); }
  if (R && R.limit && now - R.t0 >= R.limit) { toast('Time is up. Your exam was scored.'); finishRun(); return; }
  if (counting()) {
    ACTV.ms += dt;
    while (ACTV.ms >= 1000) {
      ACTV.ms -= 1000; S.sec[t] = (S.sec[t] || 0) + 1;
      if (S.m && !S.m.fin && missionScreen()) S.m.el++;
      if (++ACTV.sinceSave >= 20) { ACTV.sinceSave = 0; save(); markAt(true); }
    }
  }
  paintClock();
}

// ---------- audio ----------
var AU = { tts: null, synth: ('speechSynthesis' in window) ? window.speechSynthesis : null, tok: 0, now: null, u: null };
function audioOK() { return !!(AU.tts || AU.synth); }
function ttsInit() {
  try { if (window.claude && typeof window.claude.use === 'function') Promise.resolve(window.claude.use('tts')).then(function (t) { if (t && typeof t.speak === 'function') { AU.tts = t; if (!V.run) render(true); } }).catch(function () {}); } catch (e) {}
}
// Each line ends on its own end event or a watchdog, so a lost end event cannot stall the player.
function speakOne(text) {
  var wd = 6000 + text.length * 110 / S.rate;
  if (AU.tts) return Promise.race([Promise.resolve().then(function () { return AU.tts.speak(text, { rate: S.rate }); }), sleep(wd)]);
  if (AU.synth) return new Promise(function (res, rej) {
    var u = new SpeechSynthesisUtterance(text), done = false, tm;
    function fin(f, a) { if (done) return; done = true; clearTimeout(tm); f(a); }
    u.rate = S.rate; u.lang = 'en-US'; u.onend = function () { fin(res); }; u.onerror = function (e) { fin(rej, e); };
    AU.u = u; AU.synth.speak(u); tm = setTimeout(function () { fin(res); }, wd);
  });
  return Promise.reject(new Error('none'));
}
function play(title, lines) {
  if (!lines.length) return toast('Nothing to play yet.');
  var was = !!AU.now, stopping = stopAudio(), tok = ++AU.tok; AU.now = { title: title, line: '', i: 0, n: lines.length }; paintPlayer();
  var i = 0;
  function step() {
    if (tok !== AU.tok) return;
    if (i >= lines.length) { AU.now = null; paintPlayer(); return; }
    AU.now.line = lines[i].t; AU.now.i = i + 1; paintPlayer();
    var p; try { p = speakOne(lines[i].t); } catch (e) { p = Promise.reject(e); }
    p.then(function () { if (tok !== AU.tok) return; var g = lines[i].gap || 250; i++; return sleep(g).then(step); })
      .catch(function (e) { if (tok !== AU.tok) return; AU.now = null; paintPlayer(); var c = e && e.code; if (c === 'not_granted') AU.tts = null; if (c !== 'viewer_stopped' && e && e.error !== 'interrupted' && e.error !== 'canceled') toast(c === 'rate_limited' ? 'Audio is busy. Try again in a moment.' : 'Audio stopped.'); });
  }
  // The first line is spoken inside the tap (iOS needs that). After a stop, wait for it to land so it cannot cut off the new
  // line: the capability's stop() promise (capped), or a beat for speechSynthesis, where Safari drops a speak right after cancel.
  if (stopping) Promise.race([stopping, sleep(400)]).then(step);
  else if (was && !AU.tts) setTimeout(step, 120); else step();
}
function stopAudio() {
  AU.tok++; var out = null;
  try { if (AU.tts && AU.now && typeof AU.tts.stop === 'function') { var p = AU.tts.stop(); if (p && p.then) out = p.then(null, function () {}); } } catch (e) {}
  try { if (AU.synth && (AU.now || AU.synth.speaking || AU.synth.pending)) AU.synth.cancel(); } catch (e) {}
  AU.now = null; paintPlayer(); return out;
}
function paintPlayer() {
  var el = $('#player'); if (!el) return;
  if (!AU.now) { el.hidden = true; return; }
  el.hidden = false; $('#pl-title').textContent = AU.now.title + ' · ' + AU.now.i + ' of ' + AU.now.n; $('#pl-line').textContent = AU.now.line;
}
function briefLines(lv) { return [{ t: 'Objective ' + lv.id + '. ' + lv.t + '.', gap: 500 }].concat(lv.b.map(function (b) { return { t: b, gap: 450 }; })); }
function cardLines(deck) { var out = []; C.forEach(function (c) { if (c[0] === deck) { out.push({ t: String(c[1]).replace(' / ', ' and ') + '?', gap: 2600 }); out.push({ t: c[2], gap: 900 }); } }); return out; }
function missedLines() {
  var out = [];
  QIDS.forEach(function (id) { var r = S.q[id]; if (r && r.n > r.k && r.b < 2) { var q = QI[id].q; out.push({ t: q[0], gap: 2500 }); out.push({ t: 'Answer: ' + (Array.isArray(q[1]) ? q[1].join(' and ') : q[1]) + '. ' + q[q.length - 1], gap: 900 }); } });
  return out;
}
var AC = null;
function beep(ok) {
  if (!S.sfx) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended' && AC.resume) AC.resume().catch(function () {});
    var o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
    o.type = 'triangle';
    if (ok) { o.frequency.setValueAtTime(660, t); o.frequency.setValueAtTime(990, t + 0.09); } else { o.frequency.setValueAtTime(196, t); }
    g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + (ok ? 0.24 : 0.32));
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + 0.34);
  } catch (e) {}
}

// ---------- two-tap confirm ----------
// The second tap must come at least a moment after the first, so a fast double tap cannot confirm by accident.
var ARM = { k: null, t: 0, tm: 0 };
function isArmed(k) { return ARM.k === k && Date.now() - ARM.t < 5000; }
function armed(k) {
  var now = Date.now();
  if (ARM.k === k && now - ARM.t < GUARD) return false;
  if (isArmed(k)) { ARM.k = null; return true; }
  ARM.k = k; ARM.t = now; clearTimeout(ARM.tm);
  ARM.tm = setTimeout(function () { if (ARM.k === k) { ARM.k = null; render(true); } }, 5100);
  return false;
}

// ---------- views ----------
function starsHtml(n) { return '<span class="stars" role="img" aria-label="' + n + ' of 3 stars">' + [1, 2, 3].map(function (i) { return '<i aria-hidden="true" class="' + (i <= n ? 'on' : '') + '">★</i>'; }).join('') + '</span>'; }
function bar(x, cls) { return '<div class="bar ' + (cls || '') + '"><i style="width:' + pct(Math.max(0, Math.min(1, x))) + '%"></i></div>'; }
function listenBtn(act, extra) { return audioOK() ? '<button class="btn ghost sm" data-act="' + act + '"' + (extra || '') + '>Listen</button>' : ''; }
function word(n) { return ['zero', 'one', 'two', 'three', 'four', 'five'][n] || String(n); }
function modeRow() {
  return '<div class="modeRow"><span id="modeLbl">Tonight I’m</span><div class="seg" role="group" aria-labelledby="modeLbl">' + [['aboard', 'Aboard'], ['ashore', 'Ashore']].map(function (o) {
    var on = S.mode === o[0]; return '<button data-act="mode" data-mode="' + o[0] + '" aria-pressed="' + on + '"' + (on ? ' class="on"' : '') + '>' + o[1] + '</button>';
  }).join('') + '</div></div>';
}
function wkLabel(n, long) { try { return dayDate(n).toLocaleDateString('en-US', { weekday: long ? 'short' : 'narrow' }); } catch (e) { return ''; } }
function ringHtml() {
  var t = today(), s = S.sec[t] || 0, mins = Math.floor(s / 60), f = Math.min(1, s / GOAL), CIRC = 2 * Math.PI * 42;
  var h = '<section class="card goal"><div class="ring' + (f >= 1 ? ' full' : '') + '" role="img" aria-label="' + mins + ' of 60 minutes studied today"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="trk" cx="50" cy="50" r="42"/>' + (s >= 30 ? '<circle class="val" cx="50" cy="50" r="42" stroke-dasharray="' + CIRC.toFixed(1) + '" stroke-dashoffset="' + (CIRC * (1 - f)).toFixed(1) + '"/>' : '') + '</svg><div class="rin" aria-hidden="true"><b>' + mins + '</b><span>of 60 min</span></div></div>';
  var bars = '', lab = [];
  for (var i = 6; i >= 0; i--) {
    var d = t - i, v = S.sec[d] || 0, hgt = v > 0 ? Math.max(8, Math.round(Math.min(1, v / GOAL) * 100)) : 0;
    bars += '<div class="wd' + (i === 0 ? ' today' : '') + (v >= GOAL ? ' full' : dayOK(d) ? ' ok' : '') + '"><span class="wb"><i style="height:' + hgt + '%"></i></span><span class="wl">' + esc(wkLabel(d)) + '</span></div>';
    lab.push(wkLabel(d, true) + ' ' + Math.floor(v / 60) + ' min');
  }
  h += '<div class="gtx"><h2>Daily hour</h2><p class="muted xs">' + (mins >= 60 ? 'Goal met for today.' : (60 - mins) + ' min to go. Counts while you study with the screen on.') + '</p><div class="week" role="img" aria-label="Last 7 days: ' + esc(lab.join(', ')) + '">' + bars + '</div></div></section>';
  return h;
}

// The record: one row per night since the first session, so skipped nights stay visible.
function nightRow(t) { return { t: t, min: Math.floor((S.sec[t] || 0) / 60), items: S.days[t] || 0, mission: S.hist[t] === 1, ok: dayOK(t) }; }
function record() {
  return memo('record', function () {
    var td = today(), keys = Object.keys(S.days).concat(Object.keys(S.sec)).map(Number).filter(isFinite), t0 = S.t0;
    if (keys.length) { var mn = Math.min.apply(null, keys); t0 = t0 === null ? mn : Math.min(t0, mn); }
    if (t0 === null || t0 > td) return { rows: [], on: 0, missed: 0, best: 0, hours: 0, lastMissed: false };
    t0 = Math.max(t0, td - 400);
    var rows = [], on = 0, missed = 0, best = 0, run = 0, secs = 0;
    for (var t = t0; t <= td; t++) {
      var r = nightRow(t); rows.push(r); secs += S.sec[t] || 0;
      if (r.ok) { on++; run++; if (run > best) best = run; } else { run = 0; if (t < td) missed++; }
    }
    return { rows: rows, on: on, missed: missed, best: best, hours: Math.round(secs / 360) / 10, lastMissed: rows.length > 1 && !rows[rows.length - 2].ok };
  });
}
function overdueN() { return memo('overdue', function () { var t = today(), n = 0; QIDS.forEach(function (id) { var r = S.q[id]; if (r && r.d < t) n++; }); C.forEach(function (c) { var r = S.c[c.id]; if (r && r.d < t) n++; }); return n; }); }
function saveLine() {
  var tm = cloud.at ? new Date(cloud.at).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : '';
  if (cloud.ok && cloud.err) return 'Saved on this phone. Account sync failed, it will retry.';
  if (cloud.ok) return 'Saved to your account' + (tm ? ' · synced ' + tm : '') + '. It follows you to any device.';
  return 'Saved on this phone only. Copy a backup code in Settings before switching phones.';
}
function paintSave() { var el = $('#saveLine'); if (el) el.textContent = saveLine(); }
function rowHtml(r) {
  var d = dayDate(r.t).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  var st = r.t === today() && !r.ok ? '<span class="pill warn">Tonight</span>' : r.ok ? '<span class="pill good">' + (r.mission ? 'Mission done' : 'Studied') + '</span>' : '<span class="pill warn">Skipped</span>';
  return '<li><span>' + esc(d) + '</span><span class="num">' + r.min + ' min</span>' + st + '</li>';
}
function recordCard() {
  var rc = record(); if (!rc.rows.length) return '<section class="card"><h2>Your record</h2><p class="muted">Starts with your first session. Every night gets logged, studied or skipped.</p><p class="muted xs" id="saveLine">' + esc(saveLine()) + '</p></section>';
  var h = '<section class="card"><div class="deckTop"><h2>Your record</h2><span class="muted num">' + rc.on + ' of ' + rc.rows.length + ' nights</span></div>';
  h += '<section class="stats"><div><b>' + rc.missed + '</b><span>skipped</span></div><div><b>' + rc.best + '</b><span>best streak</span></div><div><b>' + rc.hours + '</b><span>hours total</span></div></section>';
  h += '<ul class="hist">' + rc.rows.slice(-5).reverse().map(rowHtml).join('') + '</ul>';
  h += '<p class="muted xs" id="saveLine">' + esc(saveLine()) + '</p>';
  if (rc.rows.length > 5) h += '<button class="btn ghost sm" data-act="log">See every night</button>';
  return h + '</section>';
}
function slackCard() {
  var rc = record(), od = overdueN(), td = today(); if (!rc.rows.length) return '';
  var last = rc.rows[rc.rows.length - 1], skipped = 0;
  for (var i = rc.rows.length - 2; i >= 0 && !rc.rows[i].ok; i--) skipped++;
  if (!skipped && od < 15) return '';
  var msg = skipped ? 'You skipped ' + (skipped === 1 ? 'last night' : 'the last ' + skipped + ' nights') + '.' : 'Reviews are piling up.';
  return '<section class="card"><p><span class="pill warn">' + (skipped ? 'Off track' : 'Backlog') + '</span> <strong>' + msg + '</strong></p><p class="muted">' + (od ? od + ' reviews are overdue. Tonight’s warm-up clears the oldest first.' : 'Nothing is overdue yet. Run tonight’s mission to stay that way.') + (last.ok ? ' Tonight already counts.' : '') + '</p></section>';
}
function viewLog() {
  var rc = record();
  var h = '<div class="rowBtns"><button class="navback" data-act="home">Tonight</button></div><h1 class="page">Every night</h1><p class="muted">' + rc.on + ' studied, ' + rc.missed + ' skipped. A night counts with ' + STREAK_ITEMS + ' answers or ' + (STREAK_SEC / 60) + ' minutes.</p>';
  h += '<section class="card"><ul class="hist">' + rc.rows.slice().reverse().map(rowHtml).join('') + '</ul></section><button class="btn" data-act="home">Back</button>';
  return h;
}

function viewHome() {
  var td = today(), m = S.m, active = missionActive(), fin = !!(m && m.day === night() && m.fin);
  var lv = active && m.lv ? LV[m.lv] : curLevel();
  var doneN = L.filter(isDone).length, t0 = S.t0 === null ? td : S.t0;
  var week = Math.max(1, Math.min(12, Math.floor((td - t0) / 7) + 1)), nightN = Object.keys(S.days).length + (S.days[td] ? 0 : 1);
  var examDay = S.exam ? dayFromYmd(S.exam) : t0 + 84;
  var left = examDay - td, expect = Math.min(L.length, Math.floor((td - t0) / 63 * L.length)), gap = doneN - expect;
  var pace = gap >= 0 ? (gap > 0 ? gap + ' ahead of pace' : 'On pace') : (-gap) + ' behind pace';
  var best = S.mock.length ? Math.max.apply(null, S.mock.map(function (x) { return x.pct; })) : null;
  var si = stepInfo(active ? m : { st: 0, lv: lv ? lv.id : null, w: 0 });
  var h = slackCard() + '<section class="card hero">' + modeRow();
  h += '<p class="eyebrow">Night ' + nightN + ' · Week ' + week + ' of 12</p>';
  if (lv) {
    h += '<div class="heroRow"><div class="hullno">' + esc(lv.id) + '</div><div><h1>' + esc(lv.t) + '</h1><p class="muted">Deck ' + esc(lv.d) + ' · ' + esc(domName(lv.d)) + '</p></div></div>';
    h += '<ol class="plan">' + si.keys.map(function (k, i) { return '<li class="' + (fin && !active ? 'did' : active && si.i > i ? 'did' : active && si.i === i ? 'now' : '') + '">' + esc(planLabel(k, lv, active ? m : null)) + '</li>'; }).join('') + '</ol>';
  } else {
    h += '<div class="heroRow"><div class="hullno">' + L.length + '</div><div><h1>All compartments cleared</h1><p class="muted">Review nightly and take a practice exam every few days.</p></div></div>';
  }
  h += '<button class="btn" data-act="mission">' + (active ? 'Resume mission · step ' + Math.min(si.n, si.i + 1) + ' of ' + si.n : fin ? 'Run another round' : 'Start tonight’s mission') + '</button>';
  if (fin) h += '<p class="muted center">Tonight’s mission is done. Anything more is a bonus.</p>';
  h += '</section>';
  h += ringHtml();
  h += '<section class="stats"><div><b>' + streak() + '</b><span>day streak</span></div><div><b>' + doneN + '<small>/' + L.length + '</small></b><span>cleared</span></div><div><b>' + pct(readiness()) + '<small>%</small></b><span>readiness</span></div></section>';
  h += recordCard();
  if (VID.length) {
    var wl = watchBacklog();
    h += '<section class="card"><div class="deckTop"><h2>Watch list</h2><span class="muted num">' + (wl.length ? vidCount(wl) + ' · ' + vidMins(wl) + ' min' : 'All caught up') + '</span></div>';
    h += '<p class="muted">' + (wl.length ? (S.mode === 'aboard' ? 'Saved for your next shore night: ' : 'Unwatched ') + 'videos for the objectives you have reached.' : 'You have watched every video for the objectives you have reached.') + '</p><button class="btn ghost sm" data-act="videos">Open the library</button></section>';
  } else h += '<p><a class="link" href="' + MESSER + '">Professor Messer’s free SY0-701 video course</a></p>';
  h += '<section class="card"><h2>Readiness by domain</h2>' + D.map(function (d) { var x = domMastery(d.n); return '<div class="dom"><div class="domTop"><span>' + esc(d.n) + ' · ' + esc(d.t) + '</span><span class="num">' + pct(x) + '%</span></div>' + bar(x) + '<p class="muted xs">' + esc(d.w) + '% of the exam</p></div>'; }).join('') + '</section>';
  h += '<section class="card"><h2>The 12-week plan</h2><p><span class="pill ' + (gap >= 0 ? 'good' : 'warn') + '">' + pace + '</span> ' + (left >= 0 ? left + ' days to your exam target, ' : 'Exam target was ') + esc(dayDate(examDay).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })) + '.</p>';
  h += '<p class="muted">Weeks 1 to 9: clear all ' + L.length + ' compartments. Weeks 10 to 12: practice exams here and Jason Dion’s tests, until you score 85% or better.' + (best !== null ? ' Best practice exam so far: ' + best + '%.' : '') + '</p>';
  h += '</section>';
  h += '<button class="btn ghost" data-act="settings">Settings and backup</button>';
  return h;
}

function viewMap() {
  var cur = curLevel();
  var h = '<h1 class="page">Ship’s map</h1><p class="muted">Five decks, ' + L.length + ' compartments. One compartment per exam objective. Stars grow as your reviews stick.</p>';
  D.forEach(function (d) {
    h += '<section class="deck"><div class="deckTop"><h2>Deck ' + esc(d.n) + '</h2><span class="muted">' + esc(d.t) + ' · ' + esc(d.w) + '%</span></div>' + bar(domMastery(d.n)) + '<div class="tiles">';
    L.forEach(function (lv) {
      if (lv.d !== d.n) return; var lk = locked(lv);
      h += '<button class="tile' + (lk ? ' lock' : '') + (cur === lv ? ' cur' : '') + (isDone(lv) ? ' done' : '') + '" data-act="level" data-lv="' + esc(lv.id) + '"' + (isDone(lv) ? ' aria-label="' + esc(lv.id + ' ' + lv.t + ', cleared, ' + stars(lv) + ' of 3 stars') + '"' : '') + '><span class="tno">' + esc(lv.id) + '</span><span class="tt">' + esc(lv.t) + '</span>' + (lk ? '<span class="muted xs">Locked</span>' : starsHtml(stars(lv))) + '</button>';
    });
    h += '</div></section>';
  });
  return h;
}

function missionEyebrow(key, extra) {
  var si = stepInfo(S.m), i = si.keys.indexOf(key);
  return 'Step ' + (i < 0 ? si.i + 1 : i + 1) + ' of ' + si.n + ' · ' + STEP_NAMES[key] + (extra ? ' · ' + extra : '');
}
function viewBrief(sc) {
  var lv = LV[sc.lv]; if (!lv) { V.screen = null; return TABS[V.tab](); }
  var mission = sc.mission && missionActive(), n = lvIds(lv).length;
  var h = (mission ? '' : '<div class="rowBtns"><button class="navback" data-act="toMap">Map</button></div>') + '<p class="eyebrow">' + (mission ? missionEyebrow('brief', 'Objective ' + esc(lv.id)) : 'Objective ' + esc(lv.id) + ' · Deck ' + esc(lv.d)) + '</p><div class="heroRow"><div class="hullno sm">' + esc(lv.id) + '</div><h1>' + esc(lv.t) + '</h1></div>';
  var vs = vidsFor(lv.id), left = unwatched(vs), lb = listenBtn('listenBrief', ' data-lv="' + esc(lv.id) + '"');
  h += '<h2 class="sec">Brief</h2>';
  if (lb) h += '<div class="rowBtns">' + lb + '</div>';
  h += '<ul class="brief">' + lv.b.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul>';
  if (!vs.length) h += '<p><a class="link" href="' + MESSER + '">Messer videos, section ' + esc(lv.id) + '</a></p>';
  else if (S.mode === 'aboard' && !sc.showV) {
    h += '<div class="vline"><span class="vplay" aria-hidden="true"></span><span class="tx">' + (left.length ? vidCount(left) + ' (' + vidMins(left) + ' min) saved for your next shore night' : 'All ' + vidCount(vs) + ' for this objective watched') + '</span><button class="tbtn" data-act="showVids">Show</button></div>';
  } else {
    h += '<h2 class="sec">Videos</h2><p class="vsum">' + vidSum(vs) + '</p>' + vidList(vs);
    if (vidMins(left) > 45) h += '<p class="muted">This one is long. Split the videos over two shore nights.</p>';
  }
  h += '<p class="muted">' + plural(n, 'question', 'questions') + ' in this compartment.' + (S.mode === 'ashore' && vs.length ? ' Videos open in YouTube. Come back here to drill.' : '') + '</p>';
  h += '<button class="btn" data-act="' + (mission ? 'briefGo' : 'drill') + '" data-lv="' + esc(lv.id) + '">Start the drill</button>';
  h += '<button class="btn ghost" data-act="' + (mission ? 'home' : 'toMap') + '">' + (mission ? 'Pause mission' : 'Back to the map') + '</button>';
  return h;
}
function viewWatch() {
  var m = S.m; if (!missionActive()) { V.screen = null; return TABS[V.tab](); }
  var list = wlList(m), groups = [], by = {};
  list.forEach(function (v) { if (!by[v[0]]) { by[v[0]] = []; groups.push(v[0]); } by[v[0]].push(v); });
  var h = '<p class="eyebrow">' + missionEyebrow('watch') + '</p><h1 class="page">Shore night watch list</h1><p class="vsum">' + vidSum(list) + '</p><p class="muted">Tonight’s objective first, then what comes next. Each video opens in YouTube and gets ticked when you open it. Come back here when you are done.</p>';
  groups.forEach(function (g) { var lv = LV[g]; h += '<section class="card"><h2>' + (lv ? esc(lv.id + ' ' + lv.t) : g === '0.1' ? 'Start here' : esc(g)) + '</h2>' + vidList(by[g]) + '</section>'; });
  h += '<button class="btn" data-act="watchDone">' + (list.every(vidSeen) ? 'Done watching. Read the brief' : 'Read the brief now') + '</button><button class="btn ghost" data-act="home">Pause mission</button>';
  return h;
}

function viewRun() {
  var it = R.items[R.i], last = R.i === R.items.length - 1;
  prep(it);
  var cap = R.mission && S.m ? '<small>' + (function () { var si = stepInfo(S.m); return 'Step ' + Math.min(si.n, si.i + 1) + ' of ' + si.n; })() + '</small>' : '';
  var quitLbl = isArmed('quit') ? (R.kind === 'mock' ? 'Tap again to end' : R.mission ? 'Tap again to pause' : 'Tap again to leave') : (R.mission ? 'Pause' : 'Leave');
  var h = '<div class="runbar"><button class="btn ghost sm' + (isArmed('quit') ? ' armed' : '') + '" data-act="quit">' + quitLbl + '</button><span class="lbl">' + cap + esc(R.label) + '</span><span id="clock" class="num"></span></div>';
  h += bar(R.i / R.items.length, 'thin') + '<p class="count"><span>' + (R.i + 1) + ' of ' + R.items.length + '</span>' + (R.combo >= 3 && !R.defer ? '<span class="combo">Combo ×' + R.combo + '</span>' : '') + '</p>';
  var blanks = 0;
  if (R.defer && last) R.items.forEach(function (x) { if (!answered(x)) blanks++; });
  var nextBtn = '<button class="btn" data-act="next">' + (last ? (R.defer ? 'Finish and score' + (blanks ? ' (' + blanks + ' blank)' : '') : 'Finish') : 'Next') + '</button>';
  var deferNav = '<div class="row2">' + (R.i > 0 ? '<button class="btn ghost" data-act="prev">Back</button>' : '') + nextBtn + '</div>';
  if (it.k === 'q') {
    var multi = it.need > 1;
    h += '<p class="qtag">Objective ' + esc(QI[it.id].lv.id) + (multi ? ' · Choose ' + word(it.need) : '') + (it.again ? ' · second try' : '') + '</p><h2 class="q">' + esc(it.text) + '</h2>';
    h += '<div class="opts"' + (multi ? ' role="group" aria-label="Choose ' + word(it.need) + '"' : '') + '>' + it.opts.map(function (o, i) {
      var s = it.sel.indexOf(i) >= 0, c = '', al = '';
      if (it.graded && !R.defer) { c = o.ok ? ' ok' : s ? ' bad' : ''; if (c) al = ' aria-label="' + esc(o.t) + (o.ok ? ', correct answer' : ', your answer, wrong') + '"'; } else if (s) c = ' sel';
      return '<button class="opt' + c + '" data-act="pick" data-i="' + i + '"' + al + (!it.graded && (multi || R.defer) ? ' aria-pressed="' + s + '"' : '') + (it.graded ? ' disabled' : '') + '>' + esc(o.t) + '</button>';
    }).join('') + '</div>';
    if (R.defer) h += deferNav;
    else if (!it.graded) { if (multi) h += '<button class="btn" data-act="check"' + (it.sel.length < it.need ? ' disabled' : '') + '>' + (it.sel.length < it.need ? 'Pick ' + word(it.need - it.sel.length) + ' more' : 'Check answer') + '</button>'; h += '<div class="rowBtns">' + listenBtn('listenQ') + '</div>'; }
  } else if (it.k === 'p') {
    var p = PI[it.id];
    h += '<p class="qtag">Hands-on · Objective ' + esc(p.lv) + (it.again ? ' · second try' : '') + '</p><h2 class="q">' + esc(p.q) + '</h2>';
    if (p.k === 'order') {
      h += '<ol class="seq">' + it.seq.map(function (ix, pos) { var c = it.graded && !R.defer ? (p.items[ix] === p.items[pos] ? ' ok' : ' bad') : ''; return '<li><button class="chip placed' + c + '" data-act="unseq" data-i="' + pos + '"' + (it.graded ? ' disabled' : ' aria-label="Step ' + (pos + 1) + ': ' + esc(p.items[ix]) + '. Tap to take it out."') + '>' + esc(p.items[ix]) + '</button></li>'; }).join('') + '</ol>';
      var rest = it.sh.filter(function (ix) { return it.seq.indexOf(ix) < 0; });
      if (rest.length && !it.graded) h += '<p class="muted xs">Tap the next step:</p><div class="chips">' + rest.map(function (ix) { return '<button class="chip" data-act="seq" data-i="' + ix + '">' + esc(p.items[ix]) + '</button>'; }).join('') + '</div>';
      else if (!it.graded) h += '<p class="muted xs">Tap a step to take it back out.</p>';
      if (it.graded && !R.defer && !it.ok) h += '<p class="xs fix">Right order: ' + esc(p.items.join(', ')) + '</p>';
      if (R.defer) h += deferNav; else if (!it.graded) h += '<button class="btn" data-act="check"' + (rest.length ? ' disabled' : '') + '>Check the order</button>';
    } else {
      h += '<div class="match">' + p.pairs.map(function (pr, i) {
        var v = it.sel[i] || '', c = it.graded && !R.defer ? (v === pr[1] ? ' ok' : ' bad') : '';
        return '<div class="mrow' + c + '"><label for="m' + i + '">' + esc(pr[0]) + '</label><select id="m' + i + '" data-m="' + i + '"' + (it.graded ? ' disabled' : '') + '><option value="">Choose</option>' + it.rights.map(function (r) { return '<option value="' + esc(r) + '"' + (r === v ? ' selected' : '') + '>' + esc(r) + '</option>'; }).join('') + '</select>' + (c === ' bad' ? '<p class="xs fix">Answer: ' + esc(pr[1]) + '</p>' : '') + '</div>';
      }).join('') + '</div>';
      if (R.defer) h += deferNav; else if (!it.graded) h += '<button class="btn" data-act="check"' + (complete(it) ? '' : ' disabled') + '>Check matches</button>';
    }
  } else if (it.k === 'c') {
    var c = CI[it.id];
    h += '<p class="qtag">Flashcard · ' + esc(deckName(c[0])) + (S.c[it.id] || it.again ? '' : ' · new') + '</p><div class="flash"><p class="front' + (c[0] === 'ports' ? ' mono' : '') + '">' + esc(c[1]) + '</p>' + (it.shown ? '<p class="back">' + esc(c[2]) + '</p>' : '<p class="muted">Say the answer in your head first.</p>') + '</div>';
    h += it.shown ? '<div class="row3"><button class="btn ghost" data-act="rate" data-r="0">Missed</button><button class="btn" data-act="rate" data-r="1">Got it</button><button class="btn ghost" data-act="rate" data-r="2">Easy</button></div>' : '<button class="btn" data-act="flip">Show answer</button>';
  } else {
    var lv = LV[it.lv];
    h += '<p class="qtag">Teach-back · Objective ' + esc(lv.id) + '</p><h2 class="q">' + esc(lv.r[0]) + '</h2>';
    if (!it.shown) h += '<p class="muted">Say it out loud from memory, as if you were teaching a shipmate. Then check yourself.</p><button class="btn" data-act="flip">Show the model answer</button>';
    else h += '<section class="card"><p class="xs muted">Model answer</p><p>' + esc(lv.r[1]) + '</p></section><p class="muted">How close were you?</p><div class="row3"><button class="btn ghost" data-act="teach" data-r="0">Blank</button><button class="btn ghost" data-act="teach" data-r="1">Shaky</button><button class="btn" data-act="teach" data-r="2">Nailed it</button></div>';
  }
  if (it.graded && !R.defer && (it.k === 'q' || it.k === 'p')) {
    var e = it.k === 'q' ? it.e : PI[it.id].e;
    h += '<div class="fb ' + (it.ok ? 'good' : 'miss') + '" id="fb" tabindex="-1"><p class="fbTop"><strong>' + (it.ok ? 'Correct' : 'Not this time') + '</strong>' + (it.xp ? '<span class="num">+' + it.xp + ' XP</span>' : '') + '</p><p>' + esc(e) + '</p>' + (!it.ok && R.requeue && !it.again ? '<p class="xs muted">It comes back at the end of this set.</p>' : '') + '</div>' + nextBtn;
  }
  return h;
}

function missedHtml(items) {
  var seen = {}, out = '';
  items.forEach(function (it) {
    if (seen[it.id]) return; seen[it.id] = 1;
    if (it.k === 'q') { var q = QI[it.id].q; out += '<li><p class="xs muted">Objective ' + esc(QI[it.id].lv.id) + '</p><p>' + esc(q[0]) + '</p><p class="ans">' + esc(Array.isArray(q[1]) ? q[1].join(' and ') : q[1]) + '</p><p class="muted">' + esc(q[q.length - 1]) + '</p></li>'; }
    else if (it.k === 'p') { var p = PI[it.id]; out += '<li><p class="xs muted">Hands-on · ' + esc(p.lv) + '</p><p>' + esc(p.q) + '</p><p class="muted">' + esc(p.e) + '</p></li>'; }
  });
  return out ? '<section class="card"><h2>Review what you missed</h2><ul class="missed">' + out + '</ul></section>' : '';
}
function viewResult(sc) {
  var r = sc.res, x = r.n ? r.ok / r.n : 0;
  var h = '<p class="eyebrow">' + esc(r.label) + '</p><div class="heroRow"><div class="hullno">' + pct(x) + '<small>%</small></div><div><h1>' + r.ok + ' of ' + r.n + ' correct</h1><p class="muted">+' + r.xp + ' XP · ' + fmtClock(r.ms) + '</p></div></div>';
  if (sc.mock) {
    h += '<p><span class="pill ' + (x >= 0.85 ? 'good' : 'warn') + '">' + (x >= 0.85 ? 'Above the 85% ready line' : 'Below the 85% ready line') + '</span></p><p class="muted">The real exam is scored 100 to 900 and you pass at 750. CompTIA does not publish how answers convert, so 85% here is the safe target before you book.</p>';
    h += '<section class="card"><h2>By domain</h2>' + D.map(function (d) { var its = r.items.filter(function (it) { return itemDomain(it) === d.n; }), ok = its.filter(function (it) { return it.ok; }).length; return '<div class="dom"><div class="domTop"><span>' + esc(d.n) + ' · ' + esc(d.t) + '</span><span class="num">' + ok + '/' + its.length + '</span></div>' + bar(its.length ? ok / its.length : 0) + '</div>'; }).join('') + '</section>';
  }
  h += missedHtml(r.missed);
  h += '<button class="btn" data-act="' + esc(sc.back || 'home') + '">Done</button>';
  return h;
}
function viewInter(sc) {
  var lv = LV[sc.lv]; if (!lv || !missionActive()) { V.screen = null; return TABS[V.tab](); }
  var left = leftToClear(lv), si = stepInfo(S.m);
  var h = '<p class="eyebrow">Step ' + si.i + ' of ' + si.n + ' done · Drill</p><div class="heroRow"><div class="hullno">' + esc(lv.id) + '</div><div><h1>' + (sc.cl ? 'Compartment ' + esc(lv.id) + ' cleared' : 'Drill ' + esc(lv.id) + ': ' + sc.ok + ' of ' + sc.n) + '</h1><p class="muted">' + (sc.cl ? sc.ok + ' of ' + sc.n + ' right on the first try. +40 XP.' : esc(lv.t)) + '</p></div></div>';
  h += '<section class="card">';
  if (!sc.cl && left) h += '<p>' + plural(left, 'question', 'questions') + ' left to clear ' + esc(lv.id) + '. The next drill starts with them.</p>';
  if (sc.cl) h += '<p>Its questions now come back in your reviews at growing intervals.</p>';
  if (sc.miss) h += '<p class="muted">' + plural(sc.miss, 'miss', 'misses') + ' this drill. ' + (sc.miss === 1 ? 'It comes' : 'They come') + ' back in tomorrow’s warm-up.</p>';
  h += '</section>';
  var nx = STAGES[S.m.st];
  h += '<button class="btn" data-act="stageGo">Continue to ' + esc((STEP_NAMES[nx] || 'the debrief').toLowerCase()) + '</button><button class="btn ghost" data-act="home">Pause mission</button>';
  return h;
}
function viewDebrief() {
  var m = S.m; if (!m) { V.screen = null; return TABS[V.tab](); }
  var x = m.n ? m.ok / m.n : 0, lv = curLevel(), mins = Math.round(m.el / 60), today_ = Math.floor((S.sec[today()] || 0) / 60), cl = (m.cl || []).filter(function (id) { return LV[id]; });
  var h = '<p class="eyebrow">Mission debrief</p><div class="heroRow"><div class="hullno">' + mins + '<small>min</small></div><div><h1>Mission complete</h1><p class="muted">' + plural(streak(), 'day', 'days') + ' in a row</p></div></div>';
  h += '<section class="stats"><div><b>' + pct(x) + '<small>%</small></b><span>' + m.ok + ' of ' + m.n + ' right</span></div><div><b>+' + Math.max(0, S.xp - m.xp) + '</b><span>XP</span></div><div><b>' + today_ + '<small>/60</small></b><span>min today</span></div></section>';
  h += '<section class="card"><h2>Cleared tonight</h2>';
  if (cl.length) h += '<ul class="clr">' + cl.map(function (id) { return '<li><span class="hullno xs">' + esc(id) + '</span><span>' + esc(LV[id].t) + '</span></li>'; }).join('') + '</ul>';
  else if (m.lv && LV[m.lv]) { var ml = LV[m.lv], tot = lvIds(ml).length; h += '<p class="muted">Nothing cleared yet. ' + esc(ml.id) + ' is at ' + (tot - leftToClear(ml)) + ' of ' + tot + ' questions. The next drill picks up the rest.</p>'; }
  else h += '<p class="muted">Every compartment is already cleared. This was review.</p>';
  h += '</section>';
  var same = !!(lv && lv.id === m.lv);
  h += '<section class="card"><h2>' + (same ? 'Still open' : 'Next up') + '</h2>' + (lv ? '<div class="heroRow"><div class="hullno sm">' + esc(lv.id) + '</div><div><p><strong>' + esc(lv.t) + '</strong></p><p class="muted xs">Deck ' + esc(lv.d) + ' · ' + esc(domName(lv.d)) + '</p></div></div>' : '<p class="muted">All compartments cleared. Take a practice exam on the Exam tab.</p>') + '<p class="muted">Misses come back in tomorrow’s warm-up. What you got right returns at growing intervals.</p></section>';
  if (lv) h += '<button class="btn" data-act="bonus">' + (same ? 'Keep drilling ' : 'Next compartment: ') + esc(lv.id) + ' ' + esc(lv.t) + '</button>';
  if (today_ < 50 && weakIds().length >= WEAK_MIN && answeredN() >= WEAK_MIN_ANS) h += '<button class="btn ghost" data-act="weak">Weak spots drill</button>';
  h += '<button class="btn ghost" data-act="home">Done for tonight</button>';
  return h;
}

function viewVideos(sc) {
  var h = '<div class="rowBtns"><button class="navback" data-act="home">Tonight</button></div><h1 class="page">Video library</h1><p class="vsum">' + vidSum(VID) + '</p><p class="muted">Professor Messer’s free SY0-701 course. Tap a video to open it in YouTube. It gets ticked when you open it, and the ring on the right toggles it by hand.</p>';
  var up = sc.up ? sc.up.map(function (s) { return VSLUG[s]; }).filter(Boolean) : shoreList(curLevel());
  if (up.length) h += '<section class="card"><div class="deckTop"><h2>Up next</h2><span class="muted num">' + vidCount(up) + ' · ' + vidMins(up) + ' min</span></div><p class="muted xs">' + (S.mode === 'aboard' ? 'Queued for your next shore night.' : 'Your current objective first, then what comes next.') + '</p>' + vidList(up) + '</section>';
  if (vidsFor('0.1').length) h += '<section class="card"><h2>Start here</h2>' + vidList(vidsFor('0.1')) + '</section>';
  D.forEach(function (d) {
    var all = VID.filter(function (v) { return +String(v[0]).split('.')[0] === d.n; });
    if (!all.length) return;
    h += '<section class="card"><div class="deckTop"><h2>Deck ' + esc(d.n) + '</h2><span class="muted">' + esc(d.t) + '</span></div><p class="vsum">' + vidSum(all) + '</p>' + bar(all.filter(vidSeen).length / all.length);
    L.forEach(function (lv) { if (lv.d !== d.n || !vidsFor(lv.id).length) return; h += '<h2 class="sec">' + esc(lv.id) + ' ' + esc(lv.t) + '</h2>' + vidList(vidsFor(lv.id)); });
    h += '</section>';
  });
  h += '<button class="btn" data-act="home">Back</button>';
  return h;
}

function viewCards() {
  var due = dueCards().length, h = '<h1 class="page">Flashcards</h1><p class="muted">Ports, acronyms and the pairs the exam loves to confuse. Cards you know come back less often.</p>';
  h += '<button class="btn" data-act="cardsDue"' + (due ? '' : ' disabled') + '>' + (due ? 'Review ' + due + ' due cards' : 'No cards due right now') + '</button>';
  DECKS.forEach(function (d) {
    var all = C.filter(function (c) { return c[0] === d[0]; }); if (!all.length) return;
    var known = all.filter(function (c) { return rec(S.c, c.id).b >= 3; }).length, seen = all.filter(function (c) { return S.c[c.id]; }).length;
    h += '<section class="card"><div class="deckTop"><h2>' + esc(d[1]) + '</h2><span class="muted num">' + known + '/' + all.length + ' solid</span></div>' + bar(known / all.length) + '<p class="muted xs">' + dueCards(d[0]).length + ' due · ' + (all.length - seen) + ' new</p><div class="rowBtns"><button class="btn sm" data-act="deck" data-d="' + esc(d[0]) + '">Study</button>' + listenBtn('listenDeck', ' data-d="' + esc(d[0]) + '"') + '</div></section>';
  });
  return h;
}

function viewExam() {
  var h = '<h1 class="page">Practice exams</h1><p class="muted">The real exam: up to 90 questions in 90 minutes, hands-on questions first, pass at 750 of 900.</p>';
  var ans = answeredN(), wk = weakIds(), wn = Math.min(WEAK_N, wk.length), open = ans >= WEAK_MIN_ANS && wk.length >= WEAK_MIN;
  h += '<section class="card"><div class="deckTop"><h2>Weak spots</h2>' + (open ? '<span class="muted num">' + wk.length + ' to fix</span>' : '') + '</div>';
  if (open) h += '<p class="muted">The ' + wn + ' questions you miss most, with instant feedback. Misses come back at the end.</p><button class="btn sm" data-act="weak">Drill ' + wn + ' weak spots</button>';
  else if (ans < WEAK_MIN_ANS) h += '<p class="muted">Unlocks after ' + WEAK_MIN_ANS + ' answered questions. ' + (WEAK_MIN_ANS - ans) + ' to go.</p><button class="btn sm" data-act="weak" disabled>Locked</button>';
  else h += '<p class="muted">No weak spots right now. Questions you miss will show up here.</p><button class="btn sm" data-act="weak" disabled>Nothing to drill</button>';
  h += '</section>';
  h += '<section class="card"><h2>Quick strike</h2><p class="muted">15 mixed questions with instant feedback. About 8 minutes.</p><button class="btn sm" data-act="quick">Start</button></section>';
  h += '<section class="card"><h2>Deck boss</h2><p class="muted">20 questions from one domain.</p><div class="chips">' + D.map(function (d) { return '<button class="chip" data-act="boss" data-d="' + esc(d.n) + '">Deck ' + esc(d.n) + '</button>'; }).join('') + '</div></section>';
  var ml = mockLeft();
  h += '<section class="card"><h2>General quarters</h2>';
  if (ml !== null) {
    h += '<p><span class="pill warn">Exam in progress</span> ' + (ml > 0 ? Math.ceil(ml / 60000) + ' min left on the clock.' : 'Time ran out.') + '</p><div class="rowBtns"><button class="btn sm" data-act="mockResume">' + (ml > 0 ? 'Resume the exam' : 'See your score') + '</button><button class="btn ghost sm danger' + (isArmed('mockDrop') ? ' armed' : '') + '" data-act="mockDrop">' + (isArmed('mockDrop') ? 'Tap again to discard' : 'Discard') + '</button></div>';
  } else h += '<p class="muted">Full practice exam: 3 hands-on items and 72 questions weighted like the real exam, 75 minutes, no feedback until the end. You can go back and change answers. Best once most of the map is cleared.</p><button class="btn sm" data-act="mock">Start the exam</button>';
  if (S.mock.length) h += '<ul class="hist">' + S.mock.slice(-5).reverse().map(function (x) { return '<li><span>' + esc(dayDate(x.d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })) + '</span><span class="num">' + esc(x.pct) + '%</span></li>'; }).join('') + '</ul>';
  h += '</section>';
  return h;
}

function viewListen() {
  var lv = curLevel() || L[L.length - 1], miss = missedLines().length / 2;
  var h = '<h1 class="page">Listen</h1>';
  if (!audioOK()) return h + '<p class="muted">Audio is not available in this view. Open the page in the Claude app or a browser tab and it will appear here.</p>';
  h += '<p class="muted">Hands-free review for the gym or the walk to the ship. The text stays on screen while it plays.</p>';
  h += '<section class="card"><label for="rate">Speed <span class="num" id="rateOut">' + S.rate.toFixed(1) + '×</span></label><input type="range" id="rate" min="0.8" max="1.4" step="0.1" value="' + S.rate + '"></section>';
  if (lv) h += '<section class="card"><h2>Briefs</h2><button class="btn sm" data-act="listenBrief" data-lv="' + esc(lv.id) + '">Tonight: ' + esc(lv.id) + ' ' + esc(lv.t) + '</button><p class="muted xs">Or a whole deck:</p><div class="chips">' + D.map(function (d) { return '<button class="chip" data-act="listenDom" data-d="' + esc(d.n) + '">Deck ' + esc(d.n) + '</button>'; }).join('') + '</div></section>';
  h += '<section class="card"><h2>Flashcard radio</h2><p class="muted">It reads the front, waits for you to answer, then reads the back.</p><div class="chips">' + DECKS.filter(function (d) { return C.some(function (c) { return c[0] === d[0]; }); }).map(function (d) { return '<button class="chip" data-act="listenDeck" data-d="' + esc(d[0]) + '">' + esc(d[1]) + '</button>'; }).join('') + '</div></section>';
  h += '<section class="card"><h2>Missed questions</h2><p class="muted">' + (miss ? miss + ' questions you got wrong, with the right answer and why.' : 'Nothing here yet. Questions you miss will show up for replay.') + '</p>' + (miss ? '<button class="btn sm" data-act="listenMissed">Play</button>' : '') + '</section>';
  return h;
}

function viewSettings(sc) {
  var t0 = S.t0 === null ? today() : S.t0, ex = S.exam || ymd(t0 + 84);
  var h = '<div class="rowBtns"><button class="navback" data-act="home">Tonight</button></div><h1 class="page">Settings</h1>';
  h += '<section class="card"><label class="tog"><input type="checkbox" id="sfx"' + (S.sfx ? ' checked' : '') + '> Sound effects</label><label class="tog"><input type="checkbox" id="free"' + (S.free ? ' checked' : '') + '> Free roam: unlock every compartment</label><label for="exam">Exam target date</label><input type="date" id="exam" value="' + esc(ex) + '"></section>';
  h += '<section class="card"><h2>Your progress</h2><p class="muted">' + (cloud.ok ? 'Saved to your Claude account, so it follows you between devices.' : 'Saved in this browser on this device. Use a backup code before switching phones.') + '</p><button class="btn ghost sm" data-act="copy">Copy backup code</button><label for="code">Restore from a backup code</label><textarea id="code" rows="3" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Paste a backup code here"></textarea>';
  if (sc.pending && isArmed('restore')) h += '<p class="muted xs" role="status">That code has ' + sc.pending.xp + ' XP. You have ' + S.xp + ' XP now. Tap Restore again to replace your progress with it.</p>';
  h += '<button class="btn ghost sm' + (sc.pending && isArmed('restore') ? ' armed' : '') + '" data-act="restore">' + (sc.pending && isArmed('restore') ? 'Tap again to restore' : 'Restore') + '</button></section>';
  h += '<section class="card"><h2>Start over</h2><p class="muted xs">Erases progress on this device and in your account. Your settings stay.</p><button class="btn ghost sm danger' + (isArmed('reset') ? ' armed' : '') + '" data-act="reset">' + (isArmed('reset') ? 'Tap again to erase all progress' : 'Reset all progress') + '</button></section>';
  h += '<claude-share></claude-share><button class="btn" data-act="home">Back</button>';
  return h;
}

var TABS = { home: viewHome, map: viewMap, cards: viewCards, exam: viewExam, listen: viewListen };
var SCREENS = { brief: viewBrief, watch: viewWatch, inter: viewInter, result: viewResult, debrief: viewDebrief, settings: viewSettings, log: viewLog, videos: viewVideos };
var guardUntil = 0, lastSig = '', lastAt = '';
function sigOf() {
  if (V.run && R) { var it = R.items[R.i] || {}; return 'run|' + R.label + '|' + R.i + '|' + it.id + '|' + !!it.graded + '|' + !!it.shown; }
  return V.screen ? 'scr|' + V.screen.k + '|' + (V.screen.lv || '') : 'tab|' + V.tab;
}
function focusKey(el) {
  if (el.id) return '#' + el.id;
  var a = el.getAttribute('data-act'); if (!a) return null;
  var s = '[data-act="' + a + '"]';
  ['data-i', 'data-v', 'data-lv', 'data-d', 'data-r', 'data-mode'].forEach(function (k) { var v = el.getAttribute(k); if (v !== null) s += '[' + k + '="' + v.replace(/["\\]/g, '\\$&') + '"]'; });
  return s;
}
function render(keep) {
  var main = $('#main'); if (!main) return;
  if (V.run && !R) V.run = false;
  var y = main.scrollTop, ae = document.activeElement, fk = null, html;
  if (keep && ae && ae !== main && main.contains(ae)) try { fk = focusKey(ae); } catch (e) {}
  document.body.classList.toggle('inrun', V.run);
  if (V.run) html = viewRun();
  else if (V.screen && SCREENS[V.screen.k]) html = SCREENS[V.screen.k](V.screen);
  else { V.screen = null; html = (TABS[V.tab] || viewHome)(); }
  var sig = sigOf(); if (sig !== lastSig) { lastSig = sig; guardUntil = Date.now() + GUARD; }
  var box = $('#code'), code = box ? box.value : '';
  main.innerHTML = html; main.scrollTop = keep ? y : 0;
  if (code && (box = $('#code'))) box.value = code;
  var nae = document.activeElement;
  // When the focused control is gone (a flipped card, a placed step), focus the screen rather than dropping it on the page.
  if (fk) { var el = null; try { el = main.querySelector(fk); } catch (e) {} try { if (el && !el.disabled) el.focus({ preventScroll: true }); else main.focus({ preventScroll: true }); } catch (e) {} }
  else if (!keep && (!nae || nae === document.body)) try { main.focus({ preventScroll: true }); } catch (e) {}
  var r = rankOf(S.xp), nx = RANKS[r + 1];
  $('#rank').textContent = RANKS[r][1]; $('#xp').textContent = S.xp + ' XP';
  $('#xpbar').style.width = (nx ? pct((S.xp - RANKS[r][0]) / (nx[0] - RANKS[r][0])) : 100) + '%';
  var tabs = document.querySelectorAll('#tabs button');
  for (var i = 0; i < tabs.length; i++) {
    var on = !V.screen && tabs[i].dataset.tab === V.tab;
    tabs[i].classList.toggle('on', on);
    if (on) tabs[i].setAttribute('aria-current', 'page'); else tabs[i].removeAttribute('aria-current');
  }
  paintClock(); snapRun(); markAt();
}
// Remembers whether a mission or exam was open, so a reload soon after lands back in it.
function markAt(force) {
  var k = V.run && R ? R.kind : V.screen && V.screen.mission ? 'mission' : null;
  if (!force && k === lastAt) return; lastAt = k;
  lsSet(AT_KEY, k ? { k: k, t: Date.now() } : null);
}
function paintClock() {
  var c = $('#clock'); if (!c || !R) return;
  if (R.limit) c.textContent = fmtClock(R.limit - (Date.now() - R.t0)); else if (R.mission && S.m) c.textContent = fmtClock(S.m.el * 1000);
}
var toastTm = 0;
function toast(t) { var el = $('#toast'); if (!el) return; el.textContent = t; el.classList.add('on'); clearTimeout(toastTm); toastTm = setTimeout(function () { el.classList.remove('on'); }, 2600); }
function go(tab) { V.tab = TABS[tab] ? tab : 'home'; V.screen = null; V.run = false; R = null; render(); }
function showResult(back, mock) { return function (res) { V.screen = { k: 'result', res: res, back: back, mock: mock }; render(); }; }
function mockDone(res) {
  var p = pct(res.n ? res.ok / res.n : 0); S.mock.push({ d: today(), pct: p, n: res.n }); if (p >= 85) addXP(150); save(); showResult('toExam', true)(res);
}
function decodeCode(raw) {
  var o = JSON.parse(decodeURIComponent(escape(atob(String(raw).replace(/\s+/g, '')))));
  if (!isObj(o) || o.v !== 1) throw new Error('bad');
  return adopt(o);
}

// ---------- actions ----------
var RUN_ACTS = { pick: 1, check: 1, next: 1, prev: 1, seq: 1, unseq: 1, flip: 1, rate: 1, teach: 1, quit: 1, listenQ: 1 };
var ACT = {
  mission: function () { if (S.m && S.m.day === night() && S.m.fin) return ACT.bonus(); startMission(); },
  bonus: function () {
    if (!S.m || S.m.day !== night()) return startMission();
    var lv = curLevel(); S.m.fin = false; S.m.lv = lv ? lv.id : null; S.m.st = lv ? 1 : 3; S.m.w = 0; delete S.m.wl;
    lsSet(SNAP.mission, null); save(); runStage();
  },
  briefGo: function () { if (!missionActive() || STAGES[S.m.st] !== 'brief') return go('home'); stageDone(); },
  watchDone: function () { if (!missionActive() || STAGES[S.m.st] !== 'brief') return go('home'); S.m.w = 1; save(); runStage(); },
  stageGo: function () { if (!missionActive()) return go('home'); runStage(); },
  mode: function (t) { var m = t.dataset.mode === 'ashore' ? 'ashore' : 'aboard'; if (S.mode === m) return; S.mode = m; save(); render(true); },
  showVids: function () { if (V.screen) { V.screen.showV = true; render(true); } },
  home: function () { go('home'); },
  toMap: function () { go('map'); },
  settings: function () { V.screen = { k: 'settings' }; render(); },
  log: function () { V.screen = { k: 'log' }; render(); },
  videos: function () { V.screen = { k: 'videos', up: shoreList(curLevel()).map(function (v) { return v[4]; }) }; render(); },
  // Opening a video ticks it. The repaint waits so the link's own navigation is not disturbed.
  vopen: function (t) { var id = t.dataset.v; if (S.vw[id] === 1) return; markVid(id, true); setTimeout(function () { if (!V.run) render(true); }, 600); },
  vseen: function (t) { var id = t.dataset.v; markVid(id, S.vw[id] !== 1); render(true); },
  level: function (t) { var lv = LV[t.dataset.lv]; if (!lv) return; if (locked(lv)) return toast('Clear ' + L[L.indexOf(lv) - 1].id + ' first, or turn on free roam in Settings.'); V.screen = { k: 'brief', lv: lv.id }; render(); },
  drill: function (t) { var lv = LV[t.dataset.lv]; if (lv) startRun({ label: 'Drill ' + lv.id, items: drillItems(lv, true), requeue: true, done: showResult('toMap') }); },
  quit: function () {
    if (!armed('quit')) return render(true);
    var r = R; R = null; V.run = false;
    if (r.kind === 'mock') { lsSet(SNAP.mock, null); toast('Practice exam ended. No score saved.'); }
    else if (r.kind === 'mission') toast('Mission paused. Resume any time tonight.');
    go('home');
  },
  pick: function (t) {
    var it = R.items[R.i], i = +t.dataset.i; if (it.k !== 'q' || it.graded || !it.opts[i]) return;
    if (it.need > 1) {
      var at = it.sel.indexOf(i);
      if (at >= 0) it.sel.splice(at, 1); else if (it.sel.length < it.need) it.sel.push(i); else return toast('Pick ' + word(it.need) + '. Tap one again to clear it.');
      render(true);
    } else { it.sel = [i]; if (R.defer) render(true); else submit(); }
  },
  check: function () { submit(); },
  next: function () { next(); },
  prev: function () { if (!R.defer || R.i === 0) return; R.i--; prep(R.items[R.i]); render(); },
  seq: function (t) { var it = R.items[R.i], ix = +t.dataset.i; if (it.k !== 'p' || it.graded || !it.seq || it.seq.indexOf(ix) >= 0 || !(ix >= 0 && ix < PI[it.id].items.length)) return; it.seq.push(ix); render(true); },
  unseq: function (t) { var it = R.items[R.i]; if (it.k !== 'p' || it.graded || !it.seq) return; it.seq.splice(+t.dataset.i, 1); render(true); },
  flip: function () { var it = R.items[R.i]; if (it.k !== 'c' && it.k !== 't') return; it.shown = true; render(true); },
  rate: function (t) {
    var it = R.items[R.i], r = +t.dataset.r, xp = 0; if (it.k !== 'c' || !it.shown || it.graded) return; it.graded = true;
    if (!it.again) { R.n++; if (r) R.ok++; else R.items.push({ k: 'c', id: it.id, again: true }); srs(S.c, it.id, r > 0, r === 2); tick(); xp = r ? 4 : 0; }
    R.xp += xp; addXP(xp); save(); next();
  },
  teach: function (t) { var it = R.items[R.i], r = +t.dataset.r, xp = [3, 8, 15][r] || 0; if (it.k !== 't' || it.graded) return; it.graded = true; S.teach[it.lv] = r; R.n++; if (r === 2) R.ok++; R.xp += xp; addXP(xp); tick(); save(); next(); },
  cardsDue: function () { startRun({ label: 'Flashcards due', items: cardItems(shuffle(dueCards()).slice(0, 30)), done: showResult('toCards') }); },
  deck: function (t) {
    var d = t.dataset.d, list = shuffle(dueCards(d)).slice(0, 20).concat(newCards(d, 10));
    if (!list.length) list = shuffle(C.filter(function (c) { return c[0] === d; })).sort(function (a, b) { return rec(S.c, a.id).b - rec(S.c, b.id).b; }).slice(0, 12);
    startRun({ label: 'Flashcards', items: cardItems(list), done: showResult('toCards') });
  },
  toCards: function () { go('cards'); },
  toExam: function () { go('exam'); },
  quick: function () { startRun({ label: 'Quick strike', items: shuffle(QIDS).slice(0, 15).map(qItem), done: showResult('toExam') }); },
  weak: function () {
    var ids = weakIds(); if (answeredN() < WEAK_MIN_ANS || ids.length < WEAK_MIN) return toast('Answer more questions first.');
    startRun({ label: 'Weak spots', items: shuffle(ids.slice(0, WEAK_N)).map(qItem), requeue: true, done: showResult('toExam') });
  },
  boss: function (t) { var n = +t.dataset.d; startRun({ label: 'Deck ' + n + ' boss', items: shuffle(DOMQ[n] || []).slice(0, 20).map(qItem), done: showResult('toExam') }); },
  mock: function () { lsSet(SNAP.mock, null); startRun({ kind: 'mock', label: 'General quarters', items: mockItems(), defer: true, limit: MOCK_MS, done: mockDone }); },
  mockResume: function () { if (!restoreRun('mock', mockDone)) { toast('That exam could not be restored.'); render(true); } },
  mockDrop: function () { if (!armed('mockDrop')) return render(true); lsSet(SNAP.mock, null); toast('Exam discarded.'); render(true); },
  listenBrief: function (t) { var lv = LV[t.dataset.lv]; if (lv) play('Brief ' + lv.id, briefLines(lv)); },
  listenDom: function (t) { var n = +t.dataset.d, lines = []; L.forEach(function (lv) { if (lv.d === n) lines = lines.concat(briefLines(lv)); }); play('Deck ' + n + ' briefs', lines); },
  listenDeck: function (t) { var d = t.dataset.d; play(deckName(d), cardLines(d)); },
  listenMissed: function () { play('Missed questions', missedLines()); },
  listenQ: function () { var it = R.items[R.i]; if (it.k !== 'q' || !it.ready) return; play('Question', [{ t: it.text, gap: 400 }].concat(it.opts.map(function (o, i) { return { t: 'Option ' + (i + 1) + '. ' + o.t, gap: 300 }; }))); },
  stopAudio: function () { stopAudio(); },
  copy: function () {
    var code = ''; try { code = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); } catch (e) {}
    var box = $('#code'); if (box) { box.value = code; try { box.select(); } catch (e) {} }
    var fallback = function () { var ok = false; try { ok = document.execCommand && document.execCommand('copy'); } catch (e) {} toast(ok ? 'Backup code copied' : 'Code is in the box below. Copy it from there.'); };
    try { navigator.clipboard.writeText(code).then(function () { toast('Backup code copied'); }, fallback); } catch (e) { fallback(); }
  },
  restore: function () {
    var box = $('#code'), raw = box ? box.value : '', o;
    if (!raw.trim()) return toast('Paste a backup code into the box first.');
    try { o = decodeCode(raw); } catch (e) { V.screen.pending = null; ARM.k = null; render(true); return toast('That code did not work. Paste the whole code and try again.'); }
    var hasProgress = S.xp > 0 || Object.keys(S.q).length > 0;
    if (hasProgress && !(V.screen.pending && V.screen.pending.raw === raw && armed('restore'))) {
      if (!(V.screen.pending && V.screen.pending.raw === raw)) { V.screen.pending = { raw: raw, xp: o.xp }; ARM.k = null; armed('restore'); }
      render(true); var b2 = $('#code'); if (b2) b2.value = raw; return;
    }
    var keep = { sfx: S.sfx, rate: S.rate };
    S = o; S.sfx = keep.sfx; S.rate = keep.rate;
    lsSet(SNAP.mission, null); lsSet(SNAP.mock, null); stopAudio(); save(); toast('Progress restored'); go('home');
  },
  reset: function () {
    if (!armed('reset')) return render(true);
    var keep = { sfx: S.sfx, rate: S.rate, mode: S.mode, free: S.free, exam: S.exam };
    S = fresh(); S.sfx = keep.sfx; S.rate = keep.rate; S.mode = keep.mode; S.free = keep.free; S.exam = keep.exam;
    lsSet(SNAP.mission, null); lsSet(SNAP.mock, null); stopAudio(); save(); toast('Progress erased'); go('home');
  }
};

// Opens what was open when the page went away: a mission or exam from the last half hour, or an exam whose time ran out.
function bootResume() {
  var at = lsGet(AT_KEY), recent = isObj(at) && Date.now() - num(at.t, 0) < RESUME_MS, ml = mockLeft();
  if (ml !== null && (ml <= 0 || (recent && at.k === 'mock'))) { if (restoreRun('mock', mockDone)) return true; }
  if (recent && at.k === 'mission' && missionActive()) { runStage(); return true; }
  return false;
}
function start(d) {
  loadLocal(); if (d && TABS[d.tab]) V.tab = d.tab;
  var main = $('#main');
  main.setAttribute('tabindex', '-1');
  main.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]'); if (!t || t.disabled) return;
    var act = t.dataset.act; if (!Object.prototype.hasOwnProperty.call(ACT, act)) return;
    noteInput();
    if (Date.now() < guardUntil) { if (t.tagName === 'A') e.preventDefault(); return; }
    if (RUN_ACTS[act] && (!R || !V.run)) return;
    if (ARM.k && ARM.k !== act) ARM.k = null;
    ACT[act](t, e);
  });
  main.addEventListener('change', function (e) {
    var t = e.target; noteInput();
    if (t.dataset && t.dataset.m !== undefined) {
      if (!R || !V.run) return; var it = R.items[R.i]; if (!it || it.k !== 'p' || it.graded || it.seq) return;
      it.sel[+t.dataset.m] = t.value;
      var ck = main.querySelector('[data-act="check"]'); if (ck) ck.disabled = !complete(it);
      snapRun(); return;
    }
    if (t.id === 'sfx') { S.sfx = t.checked; save(); }
    else if (t.id === 'free') { S.free = t.checked; save(); }
    else if (t.id === 'exam') { if (/^\d{4}-\d{2}-\d{2}$/.test(t.value)) { S.exam = t.value; save(); } }
    else if (t.id === 'rate') { S.rate = Math.max(0.8, Math.min(1.4, +t.value || 1)); save(); }
  });
  main.addEventListener('input', function (e) { if (e.target.id === 'rate') { var o = $('#rateOut'); if (o) o.textContent = (+e.target.value).toFixed(1) + '×'; } });
  ['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(function (ev) { document.addEventListener(ev, noteInput, { passive: true, capture: true }); });
  main.addEventListener('scroll', noteInput, { passive: true });
  $('#tabs').addEventListener('click', function (e) { var t = e.target.closest('button[data-tab]'); if (t) go(t.dataset.tab); });
  $('#player').addEventListener('click', function (e) { if (e.target.closest('[data-act="stopAudio"]')) stopAudio(); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { save(); snapRun(); markAt(true); cloudSave(true); }
    else { cloudRead(); noteInput(); ACTV.tick = Date.now(); tickSecond(); }
  });
  window.addEventListener('pagehide', function () { saveLocal(); snapRun(); markAt(true); if (cloud.tm || cloud.dirty) cloudSave(true); });
  setInterval(tickSecond, 1000);
  if (!bootResume()) render();
  cloudInit(); ttsInit();
}
var hot = window.claude && window.claude.hot;
try { if (hot && hot.snapshot) hot.snapshot(function () { return { tab: V.tab }; }); } catch (e) {}
if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
window.__SQ = { state: function () { return S; }, act: ACT, run: function () { return R; }, view: V, setGuard: function (ms) { GUARD = ms; guardUntil = 0; }, tick: tickSecond, weak: weakIds, shore: function () { return shoreList(curLevel()).map(function (v) { return v[4]; }); }, steps: function () { return S.m ? stepInfo(S.m) : null; }, render: render,
  testRun: function (items, defer) { return startRun({ label: 'Test', items: items, defer: !!defer, requeue: !defer, done: showResult('toExam') }); } };
})();
