// Solitude: app logic. Content lives in data.js (window.AS).
// The storage key and every id saved under it must stay stable: progress is stored against them.
// Text typed by the person is always escaped with esc() before it goes into HTML. Content from data.js is trusted.
// Nothing personal is written in this file. A person's own name, dates and numbers live only in their saved state.
(function () {
'use strict';
var A = window.AS || { PH: [], MS: [], FIN: [], ORDER: [], PAY: [], JOBS: {}, SRC: {}, BR: [], BOOKS: [], JP: [], DATES: [] };
var KEY = 'navy-playbook-v1', QKEY = 'secplus-quest-v1', HINT = 'solitude-hint';
var RE = /^\d{4}-\d{2}-\d{2}$/;
// Optional starting values from the page that hosts the app. The public build has none.
var CFG = window.AS_DEFAULTS || {};
// HOSTED: running as a Claude artifact, where progress syncs to the account. Otherwise it is a stand-alone web app.
var HOSTED = !!CFG.hosted || !!(window.claude && typeof window.claude.use === 'function');
var WEB = /^https?:$/.test(location.protocol);
var SECQ = typeof CFG.secq === 'string' && /^https:\/\//.test(CFG.secq) ? CFG.secq : 'quest/';
var SMIN = '2015-01-01', SMAX = '2035-12-31', EMIN = '2027-06-01', EMAX = '2036-12-31', CAL0 = '2026-12-01', CAL1 = '2032-12-31';
// START is the first day of service and EAOS the separation date. Both are set in Settings.
var START0 = RE.test(CFG.start) ? CFG.start : '2025-10-01', START = START0;
var EAOS0 = RE.test(CFG.eaos) ? CFG.eaos : kAdd(mAddK(START0, 48), -1), EAOS = EAOS0;

// ---------- helpers ----------
function $(s) { return document.querySelector(s); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function pad(n) { return n < 10 ? '0' + n : '' + n; }
function key(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
function parse(k) { var a = String(k).split('-'); return new Date(+a[0], +a[1] - 1, +a[2] || 1, 12); }
function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
function kAdd(k, n) { return key(addDays(parse(k), n)); }
function diff(a, b) { return Math.round((parse(b) - parse(a)) / 864e5); }
function fmt(k, o) { return parse(k).toLocaleDateString('en-US', o || { weekday: 'short', month: 'short', day: 'numeric' }); }
function fmtS(k) { return fmt(k, { month: 'short', day: 'numeric' }); }
function fmtL(k) { return fmt(k, { month: 'short', day: 'numeric', year: 'numeric' }); }
// A day runs until 3 am, so a late night still counts for the day it belongs to.
function todayK() { return key(new Date(Date.now() - 3 * 36e5)); }
function usd(n) { n = Math.round(+n || 0); return (n < 0 ? '−' : '') + '$' + Math.abs(n).toLocaleString('en-US'); }
function plural(n, a, b) { return n + ' ' + (n === 1 ? a : b); }
function isObj(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }
function nnum(x, lo, hi, d) { x = +x; return isFinite(x) && x >= lo && x <= hi ? x : d; }
function str(x, n) { return typeof x === 'string' ? x.slice(0, n) : ''; }
function money(v, d) { var n = Math.round(+String(v).replace(/[^0-9.]/g, '')); return isFinite(n) && n >= 0 && n < 1e7 ? n : d; }

// ---------- state ----------
function fresh() { return { v: 1, ts: 0, done: {}, day: {}, pages: {}, book: '', card: Math.round(nnum(CFG.card, 0, 1e7, 0)), saved: 0, pay: Math.round(nnum(CFG.pay, 0, 1e7, 0)), live: 350, bills: [], notes: {}, books: [], review: {}, duty0: RE.test(CFG.duty0) ? CFG.duty0 : '', dutyN: 4, dutyX: {}, goalP: 15, goalG: 4, eaos: EAOS0, start: START0, name: str(CFG.name, 30), jp: CFG.jp ? 1 : 0, bk: 0 }; }
// Renames from earlier versions, supplied by the hosting page when it has old saves to carry over.
var ALIAS = isObj(CFG.alias) ? CFG.alias : {}, FIELDS = isObj(CFG.fields) ? CFG.fields : {};
// Rebuilds a saved or pasted state field by field, so a damaged or hostile value cannot get in.
function clean(o) {
  var s = fresh(); if (!isObj(o)) return s;
  s.ts = nnum(o.ts, 0, 1e15, 0);
  if (isObj(o.done)) Object.keys(o.done).slice(0, 400).forEach(function (k) { if (/^[\w-]{1,24}$/.test(k) && o.done[k]) s.done[ALIAS[k] || k] = RE.test(o.done[k]) ? o.done[k] : todayK(); });
  if (isObj(o.day)) Object.keys(o.day).slice(0, 4000).forEach(function (k) { var r = o.day[k]; if (RE.test(k) && isObj(r)) { var x = {}; ['g', 's', 'r', 'z'].forEach(function (h) { if (r[h]) x[h] = 1; }); if (Object.keys(x).length) s.day[k] = x; } });
  if (isObj(o.pages)) Object.keys(o.pages).slice(0, 4000).forEach(function (k) { if (RE.test(k)) { var n = Math.round(nnum(o.pages[k], 0, 999, 0)); if (n) s.pages[k] = n; } });
  s.book = str(o.book, 120);
  Object.keys(FIELDS).forEach(function (k) { if (o[FIELDS[k]] === undefined && o[k] !== undefined) { var c = {}; c[FIELDS[k]] = o[k]; o = Object.assign({}, o, c); } });
  ['card', 'saved', 'pay', 'live'].forEach(function (k) { s[k] = Math.round(nnum(o[k], 0, 1e7, s[k])); });
  if (Array.isArray(o.bills)) s.bills = o.bills.slice(0, 20).filter(isObj).map(function (b) { return { n: str(b.n, 40), a: Math.round(nnum(b.a, 0, 1e6, 0)) }; });
  if (isObj(o.notes)) Object.keys(o.notes).slice(0, 4000).forEach(function (k) { var t = str(o.notes[k], 280); if (RE.test(k) && t.trim()) s.notes[k] = t; });
  if (Array.isArray(o.books)) s.books = o.books.slice(0, 300).filter(isObj).map(function (b) { return { t: str(b.t, 120), d: RE.test(b.d) ? b.d : '' }; }).filter(function (b) { return b.t; });
  if (isObj(o.review)) Object.keys(o.review).slice(0, 400).forEach(function (k) { var r = o.review[k]; if (RE.test(k) && isObj(r)) s.review[k] = { w: str(r.w, 400), l: str(r.l, 400), n: str(r.n, 400) }; });
  if (o.duty0 === '' || RE.test(o.duty0)) s.duty0 = o.duty0;
  s.dutyN = Math.round(nnum(o.dutyN, 1, 14, 4));
  if (isObj(o.dutyX)) Object.keys(o.dutyX).slice(0, 2000).forEach(function (k) { if (RE.test(k) && (o.dutyX[k] === 0 || o.dutyX[k] === 1)) s.dutyX[k] = o.dutyX[k]; });
  s.goalP = Math.round(nnum(o.goalP, 1, 200, 15)); s.goalG = Math.round(nnum(o.goalG, 1, 7, 4));
  if (RE.test(o.eaos) && o.eaos >= EMIN && o.eaos <= EMAX) s.eaos = o.eaos;
  if (RE.test(o.start) && o.start >= SMIN && o.start <= SMAX) s.start = o.start;
  if (typeof o.name === 'string') s.name = str(o.name, 30);
  if (o.jp === 0 || o.jp === 1) s.jp = o.jp;
  s.bk = nnum(o.bk, 0, 1e15, 0);
  return s;
}
var S = fresh();
try { var raw = localStorage.getItem(KEY); if (raw) S = clean(JSON.parse(raw)); } catch (e) {}
var bootTs = S.ts;
var V = { tab: 'today', screen: null, mi: null, sel: null, open: {}, pf: 'all', lib: 'briefs', arm: null, rvk: null };

var saveTm = 0;
function persist() { clearTimeout(saveTm); saveTm = 0; S.ts = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} cloudSave(); }
function save() { persist(); }
function soon() { if (!saveTm) saveTm = setTimeout(persist, 400); }

// Progress also goes to the person's private space in the artifact database when that is available.
// Rules: read once before the first write, one write at a time, each write sends the whole state.
var cloud = { ref: null, ok: false, busy: false, again: false, tm: 0, err: false };
var offline = false;
function setSave() { var el = $('#save'); if (el) el.textContent = cloud.ok ? (cloud.err ? 'Saved on this phone. Sync will retry' : 'Saved to your account') : offline ? 'On this phone · works offline' : 'Saved on this phone'; }
function cloudInit() {
  var c = window.claude; if (!c || typeof c.use !== 'function') return;
  var pr; try { pr = Promise.all([c.use('db'), c.use('user')]); } catch (e) { return; }
  pr.then(function (r) {
    if (!r[0] || !r[1] || typeof r[1].id !== 'function') return;
    return Promise.resolve(r[1].id()).then(function (id) {
      if (!id) return; var ref = r[0].doc('data/users/' + id + '/playbook');
      return Promise.resolve(ref.get()).then(function (snap) {
        var has = !!(snap && snap.exists);
        if (!has && snap && snap.metadata && snap.metadata.fromCache) return;
        if (has) {
          var d = snap.data(), rem = null; try { rem = JSON.parse(d.json); } catch (e) {}
          if (isObj(rem) && (+rem.ts || 0) > Math.max(bootTs, S.ts)) { S = clean(rem); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} derive(); render(true); toast('Progress loaded from your account'); }
        }
        cloud.ref = ref; cloud.ok = true; setSave();
        if (!has || S.ts > (has && rem ? +rem.ts || 0 : 0)) cloudSave();
      });
    });
  }).catch(function () {});
}
function cloudFlush() {
  clearTimeout(cloud.tm); cloud.tm = 0; if (!cloud.ok) return;
  if (cloud.busy) { cloud.again = true; return; }
  cloud.busy = true; var p;
  try { p = Promise.resolve(cloud.ref.set({ json: JSON.stringify(S), ts: S.ts })); } catch (e) { p = Promise.reject(e); }
  p.then(function () { cloud.err = false; }, function () { cloud.err = true; }).then(function () { cloud.busy = false; setSave(); if (cloud.again) { cloud.again = false; cloudSave(); } });
}
function cloudSave() { if (!cloud.ok) return; if (!cloud.tm) cloud.tm = setTimeout(cloudFlush, 1500); }
// When the page comes back into view, pick up anything saved from another device or browser.
// Skipped while this page has changes of its own waiting to be written: those win.
function cloudIdle() { return cloud.ok && !cloud.busy && !cloud.tm && !saveTm; }
function cloudPull() {
  if (!cloudIdle()) return;
  var p; try { p = Promise.resolve(cloud.ref.get()); } catch (e) { return; }
  p.then(function (snap) {
    if (!snap || !snap.exists || !cloudIdle()) return;
    var rem = null; try { rem = JSON.parse(snap.data().json); } catch (e) {}
    if (!isObj(rem) || (+rem.ts || 0) <= S.ts) return;
    S = clean(rem); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {}
    derive(); render(true);
  }).catch(function () {});
}

// ---------- dates: holidays, paydays, fixed events ----------
var HOL = {}, E = {}, PAYD = [];
function ev(k, c, t, s) { (E[k] = E[k] || []).push({ c: c, t: t, s: s || '' }); }
function nth(y, m, dow, n) { var d = new Date(y, m, 1, 12), off = (dow - d.getDay() + 7) % 7; return new Date(y, m, 1 + off + (n - 1) * 7, 12); }
function lastMon(y, m) { var d = new Date(y, m + 1, 0, 12); while (d.getDay() !== 1) d = addDays(d, -1); return d; }
function obs(d) { var w = d.getDay(); return w === 6 ? addDays(d, -1) : w === 0 ? addDays(d, 1) : d; }
// US federal holidays for a year: [date, name, fixed-date holiday that moves when it lands on a weekend].
function fed(y) {
  return [[new Date(y, 0, 1, 12), 'New Year’s Day', 1], [nth(y, 0, 1, 3), 'Martin Luther King Jr. Day'], [nth(y, 1, 1, 3), 'Washington’s Birthday'], [lastMon(y, 4), 'Memorial Day'], [new Date(y, 5, 19, 12), 'Juneteenth', 1], [new Date(y, 6, 4, 12), 'Independence Day', 1], [nth(y, 8, 1, 1), 'Labor Day'], [nth(y, 9, 1, 2), 'Columbus Day'], [new Date(y, 10, 11, 12), 'Veterans Day', 1], [nth(y, 10, 4, 4), 'Thanksgiving'], [new Date(y, 11, 25, 12), 'Christmas Day', 1]];
}
function build() {
  HOL = {}; E = {}; PAYD = [];
  var sy = parse(EAOS).getFullYear();
  for (var y = 2026; y <= Math.max(2030, sy); y++) fed(y).forEach(function (h) { var d = h[2] ? obs(h[0]) : h[0], k = key(d); HOL[k] = h[1] + (h[2] && key(h[0]) !== k ? ' (observed)' : ''); });
  Object.keys(HOL).forEach(function (k) { if (k >= CAL0 && k <= EAOS) ev(k, 'us', HOL[k], 'US federal holiday. Off unless you have duty.'); });
  // Military paydays: the 1st and 15th, moved to the workday before a weekend or federal holiday.
  for (var m = new Date(2026, 11, 1, 12); key(m) <= EAOS; m = new Date(m.getFullYear(), m.getMonth() + 1, 1, 12)) {
    [1, 15].forEach(function (dd) {
      var p = new Date(m.getFullYear(), m.getMonth(), dd, 12);
      while (p.getDay() === 0 || p.getDay() === 6 || HOL[key(p)]) p = addDays(p, -1);
      var k = key(p);
      if (k >= '2026-12-14' && k <= EAOS && PAYD.indexOf(k) < 0) { PAYD.push(k); ev(k, 'pay', dd === 1 ? 'End-of-month pay' : 'Mid-month pay', 'Calculated from the pay rule. Check myPay.'); }
    });
  }
  PAYD.sort();
  if (S.jp) A.JP.forEach(function (h) { ev(h[0], 'jp', h[1], 'Japanese holiday. Expect crowds off base.'); });
  A.DATES.forEach(function (x) { if (!x[4] || (x[4] === 'jp' && S.jp)) ev(x[0], x[1], x[2], x[3]); });
  MS.forEach(function (m) { if (m.d) ev(m.d, 'goal', m.t, m.s); });
  // Navy cycle dates, generated up to the separation date.
  function nav(k, t, n) { if (k <= EAOS) ev(k, 'navy', t, n); }
  for (var yy = 2027; yy <= sy; yy++) {
    nav(yy + '-01-01', 'PFA Cycle 1 opens', 'Runs to 30 Jun. Your command sets the date.'); nav(yy + '-06-30', 'PFA Cycle 1 closes', '');
    nav(yy + '-07-01', 'PFA Cycle 2 opens', 'Runs to 31 Dec.'); nav(yy + '-12-31', 'PFA Cycle 2 closes', '');
    if (yy >= 2028) nav(yy + '-06-15', 'E-4 periodic eval', 'Usual date. Confirm with your LPO.');
  }
  ev(kAdd(EAOS, -90), 'goal', 'Last day of the VA claim window', '90 days before separation.');
}
// Everything that depends on the service start and separation dates: text tokens, plan step dates, calendar events.
var M3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function dmy(k) { var d = parse(k); return d.getDate() + ' ' + M3[d.getMonth()] + ' ' + d.getFullYear(); }
function my(k) { var d = parse(k); return M3[d.getMonth()] + ' ' + d.getFullYear(); }
function mAddK(k, n) { var d = parse(k); return key(new Date(d.getFullYear(), d.getMonth() + n, d.getDate(), 12)); }
function ymAdd(ym, n) { var a = ym.split('-'), d = new Date(+a[0], +a[1] - 1 + n, 1, 12); return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
var T = {}, MS = [], PH = [], BR = [], FIN = [], ORD = [], PAYT = [], KD = {};
function fill(s) { return String(s).replace(/\{([A-Z0-9]+)\}/g, function (m, k) { return T[k] !== undefined ? T[k] : m; }); }
function derive() {
  EAOS = S.eaos; START = S.start;
  var d = parse(EAOS), sy = d.getFullYear(), dm = (sy - 2029) * 12 + (d.getMonth() - 9), yr = kAdd(EAOS, -365);
  KD = { e3: mAddK(START, 18), y2: mAddK(START, 24), e4: mAddK(START, 30), gi: kAdd(mAddK(START, 36), -1) };
  T = { SEP: dmy(EAOS), SEPM: my(EAOS), SEPY1: String(sy + 1), SEPY2: String(sy + 2), SB: dmy(kAdd(EAOS, -180)), BDD: dmy(kAdd(EAOS, -90)), YR: dmy(yr), YRM: my(yr), PRE: my(ymAdd(yr.slice(0, 7), -1) + '-01'), CLR: dmy(mAddK(EAOS, 24)),
    ST: dmy(START), E3: dmy(KD.e3), Y2: dmy(KD.y2), Y2M: my(KD.y2), E4: dmy(KD.e4), GI: dmy(KD.gi) };
  MS = A.MS.map(function (m) {
    var x = {}; Object.keys(m).forEach(function (k) { x[k] = m[k]; });
    if (m.sm) { x.d = kAdd(mAddK(START, m.sm), m.sd || 0); x.m = x.d.slice(0, 7); }
    else if (m.e !== undefined) { x.d = kAdd(EAOS, m.e); x.m = x.d.slice(0, 7); }
    else if (m.em) { x.d = mAddK(EAOS, m.em); x.m = x.d.slice(0, 7); }
    else if (m.p >= 3 && !m.fix && dm) { x.m = ymAdd(m.m, dm); if (m.d) x.d = mAddK(m.d, dm); }
    ['t', 's', 'why', 'ask'].forEach(function (k) { if (x[k]) x[k] = fill(x[k]); });
    x.how = (m.how || []).map(fill);
    return x;
  });
  PH = A.PH.map(function (p) { return { n: p.n, t: p.t, r: fill(p.r), g: fill(p.g), w: fill(p.w) }; });
  BR = A.BR.map(function (g) { return { g: g.g, items: g.items.map(function (b) { return { t: b.t, h: fill(b.h), s: b.s }; }) }; });
  FIN = A.FIN.map(function (g) { return [g[0], g[1].map(function (x) { return x.map(fill); })]; });
  ORD = A.ORDER.map(function (x) { return x.map(fill); });
  PAYT = A.PAY.map(function (x) { return x.map(fill); });
  build();
}
function upcoming() { var t = todayK(); return PAYD.filter(function (k) { return k >= t; }); }

// ---------- duty ----------
// Duty days are projected from an anchor date every N days, 200 days ahead. A tap on a day can override one date.
var dutyEndK = EAOS;
function calcDutyEnd() { dutyEndK = kAdd(todayK(), 200); if (dutyEndK > EAOS) dutyEndK = EAOS; }
function isDuty(k) { var x = S.dutyX[k]; if (x === 1) return true; if (x === 0) return false; if (!S.duty0 || k < S.duty0 || k > dutyEndK) return false; return diff(S.duty0, k) % S.dutyN === 0; }
function freeSat(k) { var d = parse(k); if (!S.duty0 || d.getDay() !== 6 || k > dutyEndK || k < S.duty0) return false; return !isDuty(k) && !isDuty(kAdd(k, 1)); }
function isFree(k) { var w = parse(k).getDay(); return w === 6 ? freeSat(k) : w === 0 ? freeSat(kAdd(k, -1)) : false; }
function nextOf(test, from, max) { var k = from || todayK(); for (var i = 0; i < (max || 400); i++) { if (test(k)) return k; k = kAdd(k, 1); } return null; }

// ---------- Sec+ Quest link ----------
// The stand-alone build ships Sec+ Quest in the same site, so its saved progress can be read here.
// A finished mission ticks the Security+ habit for that night. Nothing is ever unticked from here.
var Q = null;
function questRead() {
  Q = null;
  try { var raw = localStorage.getItem(QKEY); if (raw) { var o = JSON.parse(raw); if (isObj(o)) Q = o; } } catch (e) {}
  if (!Q || !isObj(Q.hist)) return false;
  var changed = false;
  Object.keys(Q.hist).forEach(function (n) {
    if (Q.hist[n] !== 1 || !/^\d{4,6}$/.test(n)) return;
    var u = new Date(+n * 864e5), k = u.getUTCFullYear() + '-' + pad(u.getUTCMonth() + 1) + '-' + pad(u.getUTCDate());
    if (!dayRec(k).s) { setHabit(k, 's', true); changed = true; }
  });
  return changed;
}
// Minutes studied in Sec+ Quest tonight. Its night runs to 4 am.
function questMin() {
  if (!Q || !isObj(Q.sec)) return null;
  var d = new Date(Date.now() - 4 * 36e5), n = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5);
  return Math.floor((+Q.sec[n] || 0) / 60);
}
function secSub() {
  var ex = Q && RE.test(Q.exam) ? Q.exam : '2027-03-12', n = diff(todayK(), ex), qm = questMin();
  return (qm ? qm + ' min in Sec+ Quest tonight.' : 'One mission in Sec+ Quest.') + (n > 0 ? ' Exam target in ' + n + ' days.' : '');
}

// ---------- habits ----------
var HAB = [['g', 'Gym', '60 minutes. On duty days use the ship’s gym.'], ['s', 'Security+', 'One mission in Sec+ Quest.'], ['r', 'Read', ''], ['z', 'Lights out on time', 'Phone down, 7.5 hours or more.']];
function dayRec(k) { return S.day[k] || {}; }
function score(k) { var r = dayRec(k), n = 0; HAB.forEach(function (h) { if (r[h[0]]) n++; }); return n; }
function streakOf(h) { var k = todayK(), n = 0; if (!dayRec(k)[h]) k = kAdd(k, -1); while (dayRec(k)[h] && n < 2000) { n++; k = kAdd(k, -1); } return n; }
function monK(k) { var d = parse(k); return key(addDays(d, -((d.getDay() + 6) % 7))); }
function weekStats(mon) { var o = { g: 0, s: 0, r: 0, z: 0, p: 0, full: 0 }; for (var i = 0; i < 7; i++) { var k = kAdd(mon, i), x = dayRec(k); ['g', 's', 'r', 'z'].forEach(function (h) { if (x[h]) o[h]++; }); o.p += S.pages[k] || 0; if (x.g && x.s && x.r && x.z) o.full++; } return o; }
function setHabit(k, h, on) { var r = S.day[k] || {}; if (on) r[h] = 1; else delete r[h]; if (Object.keys(r).length) S.day[k] = r; else delete S.day[k]; }

// ---------- money ----------
function billsMo() { var t = 0; S.bills.forEach(function (b) { t += b.a || 0; }); return t; }
// One paycheck: bills, spending money, then everything left to the card, then to savings.
// Close-out rule: when the card is within $150 of zero, finish it this payday and trim spending money once.
function split(bal) {
  var b = bal === undefined ? S.card : bal, bills = Math.round(billsMo() / 2), live = S.live, free = Math.max(0, S.pay - bills - live), card = Math.min(b, free), close = false;
  if (b > free && b - free <= 150 && S.pay - bills - b >= 150) { card = b; live = S.pay - bills - b; close = true; }
  return { bills: bills, live: live, free: free, card: card, sav: Math.max(0, S.pay - bills - live - card), close: close };
}
var TARGETS = [1000, 3000, 10000, 25000];
// Walks the remaining paydays: card first, then savings. No interest or growth is modeled.
function project() {
  var bal = S.card, sv = S.saved, list = upcoming(), clear = null, hits = {};
  TARGETS.forEach(function (t) { if (sv >= t) hits[t] = 'done'; });
  for (var i = 0; i < list.length; i++) {
    var sp = split(bal); bal -= sp.card; sv += sp.sav;
    if (S.card > 0 && bal <= 0 && !clear) clear = { k: list[i], n: i + 1 };
    TARGETS.forEach(function (t) { if (!hits[t] && sv >= t) hits[t] = list[i]; });
  }
  return { clear: clear, end: sv, n: list.length, hits: hits };
}

// ---------- small pieces ----------
function ring(n, of) { var c = 2 * Math.PI * 26; return '<svg class="ring" viewBox="0 0 64 64" role="img" aria-label="' + n + ' of ' + of + ' done today"><circle cx="32" cy="32" r="26" class="trk"/><circle cx="32" cy="32" r="26" class="val" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - n / of)).toFixed(1) + '"/><text x="32" y="37" text-anchor="middle">' + n + '/' + of + '</text></svg>'; }
function bar(x, cls) { return '<div class="bar ' + (cls || '') + '"><i style="width:' + Math.max(0, Math.min(100, x * 100)).toFixed(0) + '%"></i></div>'; }
function srcHtml(keys) { if (!keys || !keys.length) return ''; return '<p class="src">' + (keys.length > 1 ? 'Sources: ' : 'Source: ') + keys.map(function (k) { var s = A.SRC[k]; return s ? '<a href="' + esc(s[1]) + '">' + esc(s[0]) + '</a>' : ''; }).filter(Boolean).join(', ') + '</p>'; }
function isArmed(k) { return !!(V.arm && V.arm.k === k && Date.now() - V.arm.t < 6000); }
function arm(k) { if (isArmed(k) && Date.now() - V.arm.t > 350) { V.arm = null; return true; } if (!isArmed(k)) V.arm = { k: k, t: Date.now() }; return false; }
var toastTm = 0;
function toast(t) { var el = $('#toast'); if (!el) return; el.textContent = t; el.classList.add('on'); clearTimeout(toastTm); toastTm = setTimeout(function () { el.classList.remove('on'); }, 2600); }

// ---------- Today ----------
function standalone() { try { return navigator.standalone === true || matchMedia('(display-mode: standalone)').matches; } catch (e) { return false; } }
function hints() { try { var o = JSON.parse(localStorage.getItem(HINT) || '{}'); return isObj(o) ? o : {}; } catch (e) { return {}; } }
function bkText() { return S.bk ? 'Last backup: ' + new Date(S.bk).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + '.' : 'No backup yet.'; }
// Cards for the stand-alone app only: how to install it, how to bring data over, and a nudge to back up.
function setupCard() {
  if (HOSTED) return '';
  var hd = hints();
  if (WEB && !standalone() && !hd.install) return '<section class="card"><h2>Install this app</h2><p class="mut">Press and hold the address bar, tap Share, then Add to Home Screen. Open the new icon once while you still have a connection. After that it works with none.</p><div class="row" style="margin-top:10px"><button class="btn sm" data-hint="install">Got it</button></div></section>';
  if (!S.ts && !hd.data) return '<section class="card"><h2>Bring your data over</h2><p class="mut">Coming from another copy of this app? There: Settings, Copy backup code. Here: Settings, paste it, Restore. Otherwise set your name, dates and paycheck in Settings and on the Money tab.</p><div class="row" style="margin-top:10px"><button class="btn sm pri" data-screen="settings">Open Settings</button><button class="btn sm" data-hint="data">Start fresh</button></div></section>';
  // Never backed up: wait until there is something worth losing. Backed up before: remind after a week.
  var days = S.bk ? Math.floor((Date.now() - S.bk) / 864e5) : null, some = Object.keys(S.day).length >= 3 || Object.keys(S.done).length >= 5;
  if (S.ts && (days === null ? some : days >= 7)) return '<section class="card alert" role="status"><p><span class="pill warn">Back up</span> <b>' + (days === null ? 'No backup yet.' : 'No backup for ' + days + ' days.') + '</b></p><p class="mut">This phone holds the only copy. Deleting the icon deletes it.</p><div class="row" style="margin-top:10px"><button class="btn sm" data-screen="settings">Back up now</button></div></section>';
  return '';
}
function slack() {
  var keys = Object.keys(S.day).sort(); if (!keys.length) return '';
  var first = keys[0], n = 0, d = kAdd(todayK(), -1);
  while (d >= first && !dayRec(d).s && n < 60) { n++; d = kAdd(d, -1); }
  if (!n) return '';
  return '<section class="card alert" role="status"><p><span class="pill warn">Off track</span> <b>' + (n === 1 ? 'No Security+ yesterday.' : 'No Security+ for ' + n + ' days.') + '</b></p><p class="mut">One missed day is a slip. Two in a row is a new habit. Do one mission today, even a short one.</p></section>';
}
function moneyLine() {
  if (!S.pay) return '<section class="card"><h2>Money</h2><p class="mut">Enter your paycheck in the planner and each payday gets a plan: bills, spending money, then the card or savings.</p><div class="row" style="margin-top:12px"><button class="btn sm" data-go="money">Set up the paycheck planner</button></div></section>';
  var np = upcoming()[0], sp = split(), t = todayK();
  var when = np ? (np === t ? 'Today is payday' : 'Next payday, ' + fmtS(np)) : 'Payday';
  var msg;
  if (S.card > 0) msg = sp.card > 0 ? usd(sp.card) + ' to the card before anything else. ' + (S.card - sp.card > 0 ? usd(S.card - sp.card) + ' is left after that.' : 'That clears it.') : 'Nothing is left for the card after bills and spending money. Open the planner and fix that.';
  else msg = sp.sav > 0 ? usd(sp.sav) + ' to savings the same day.' : 'Nothing is left to save after bills and spending money. Open the planner.';
  return '<section class="card"><h2>Money</h2><p><b>' + esc(when) + ':</b> ' + msg + '</p><div class="kv two"><div><b class="num">' + usd(S.card) + '</b><span>card balance</span></div><div><b class="num">' + usd(S.saved) + '</b><span>saved</span></div></div><div class="row" style="margin-top:12px"><button class="btn sm" data-go="money">Open the paycheck planner</button></div></section>';
}
function schedule(duty, wkend) {
  if (duty) return ['Duty day plan', [['06:30', 'Aboard'], ['07:00', 'Muster, then work'], ['16:00', 'Ship’s gym, 45 minutes'], ['17:30', 'Chow, shower'], ['19:00', 'Sec+ Quest, set to Aboard'], ['20:00', 'Read ' + S.goalP + ' pages'], ['21:00', 'Possible muster'], ['22:00', 'Lights out']]];
  if (wkend) return ['Free day plan', [['08:00', 'Up. Do not sleep the day away'], ['09:00', 'Gym, the long session'], ['11:00', 'Sec+ Quest, set to Ashore. Videos first'], ['12:30', 'Read ' + S.goalP + ' pages'], ['13:00', 'Money check if it is a payday week, then the day is yours'], ['22:30', 'Lights out']]];
  return ['Work day plan', [['05:30', 'Wake'], ['06:30', 'Aboard'], ['15:00', 'Off work'], ['15:30', 'Gym, 60 minutes'], ['17:00', 'Shower, eat'], ['18:30', 'Sec+ Quest, set to Ashore'], ['19:30', 'Read ' + S.goalP + ' pages'], ['20:00', 'Free time. Hard stop at 21:00'], ['21:30', 'Lights out']]];
}
function viewToday() {
  var t = todayK(), wk = parse(t).getDay(), duty = isDuty(t), wkend = wk === 0 || wk === 6;
  var total = diff(START, EAOS), left = Math.max(0, diff(t, EAOS)), served = Math.min(total, Math.max(0, diff(START, t)));
  var y = Math.floor(left / 365), mo = Math.floor((left - y * 365) / 30.44), sc = score(t), r = dayRec(t), pg = S.pages[t] || 0;
  var nd = nextOf(isDuty, kAdd(t, 1)), np = upcoming()[0], ws = weekStats(monK(t)), sch = schedule(duty, wkend);
  var line = sc === 0 ? 'Nothing ticked yet. Start with the easiest one.' : sc === 4 ? 'Full day. That is the whole job.' : sc + ' down, ' + (4 - sc) + ' to go.';
  var h = '<div class="view"><div class="hero"><div><p class="eyebrow">' + esc(fmt(t, { weekday: 'long', month: 'long', day: 'numeric' })) + '</p><h1>' + (duty ? 'Duty day' : wkend ? 'Free day' : 'Work day') + '</h1><p class="mut">' + line + '</p></div>' + ring(sc, 4) + '</div>';
  h += setupCard() + slack();
  h += '<section class="card"><h2>Non-negotiables</h2>';
  HAB.forEach(function (x) {
    var on = !!r[x[0]], sub = x[0] === 'r' ? pg + ' of ' + S.goalP + ' pages today.' : x[0] === 's' ? secSub() : x[2];
    h += '<button class="chk" data-habit="' + x[0] + '" aria-pressed="' + on + '"><span class="box" aria-hidden="true">✓</span><span><b>' + x[1] + '</b><small>' + esc(sub) + '</small></span></button>';
    if (x[0] === 'r') h += '<div class="pgrow"><button class="btn sm" data-pg="5" aria-label="Add 5 pages">+5 pages</button><button class="btn sm" data-pg="10" aria-label="Add 10 pages">+10</button></div>';
    if (x[0] === 's') h += '<div class="pgrow"><a class="btn sm pri" href="' + esc(SECQ) + '">Open Sec+ Quest</a></div>';
  });
  h += '</section>';
  h += '<section class="card"><div class="between"><h2>This week</h2><span class="xs">' + esc(fmtS(monK(t))) + ' to ' + esc(fmtS(kAdd(monK(t), 6))) + '</span></div><div class="kv" style="grid-template-columns:repeat(4,1fr);margin-top:0"><div><b class="num">' + ws.g + '<small style="font-size:13px">/' + S.goalG + '</small></b><span>gym</span></div><div><b class="num">' + ws.s + '<small style="font-size:13px">/7</small></b><span>Sec+</span></div><div><b class="num">' + ws.p + '</b><span>pages</span></div><div><b class="num">' + ws.z + '<small style="font-size:13px">/7</small></b><span>sleep</span></div></div>';
  h += '<p class="xs" style="margin-top:12px">Last 14 days: gym, Sec+, reading, sleep</p><div class="strip" role="img" aria-label="Last 14 days of the four daily habits">';
  for (var i = 13; i >= 0; i--) { var x = dayRec(kAdd(t, -i)); h += '<div>' + ['g', 's', 'r', 'z'].map(function (k) { return '<i class="' + (x[k] ? 'on' : '') + '"></i>'; }).join('') + '</div>'; }
  h += '</div><p class="xs" style="margin-top:8px">Empty bars are days you skipped. ' + plural(Object.keys(S.day).filter(function (k) { return score(k) === 4; }).length, 'full day', 'full days') + ' on record.</p><div class="row" style="margin-top:8px"><button class="btn sm" data-screen="review">Weekly review</button></div></section>';
  h += moneyLine();
  h += '<section class="card"><h2>Contract</h2><div class="big num">' + left.toLocaleString('en-US') + '<small>days left</small></div><p class="mut">About ' + y + ' years ' + mo + ' months. Out on ' + esc(fmtL(EAOS)) + '.</p><div class="bar" role="img" aria-label="' + Math.round(served / total * 100) + ' percent served"><i style="width:' + (served / total * 100).toFixed(1) + '%"></i></div><p class="xs" style="margin-top:6px">' + Math.round(served / total * 100) + '% served. ' + upcoming().length + ' paydays left.</p><div class="kv"><div><b>' + (nd ? esc(fmtS(nd)) : '-') + '</b><span>next duty</span></div><div><b>' + (np ? esc(fmtS(np)) : '-') + '</b><span>next payday</span></div><div><b class="num">' + streakOf('s') + '</b><span>Sec+ streak</span></div></div></section>';
  h += '<section class="card"><h2>' + sch[0] + '</h2><ul class="sched">' + sch[1].map(function (x) { return '<li><time>' + x[0] + '</time><span>' + esc(x[1]) + '</span></li>'; }).join('') + '</ul><p class="xs" style="margin-top:8px">Gym and Sec+ come before anyone else’s plans on work nights.</p></section>';
  var up = MS.filter(function (m) { return !S.done[m.id] && !m.auto; }).slice(0, 3);
  h += '<section class="card"><h2>Next 3 moves</h2>' + (up.length ? up.map(function (m) { return '<p><b>' + esc(m.t) + '</b><br><span class="mut">' + esc(msWhen(m)) + '. ' + esc(m.s) + '</span></p>'; }).join('') : '<p class="mut">Every step is ticked.</p>') + '<button class="btn sm" data-go="plan">Open the full plan</button></section>';
  h += '<section class="card"><h2>Note for today</h2><label class="lb" for="note" style="margin-top:0">One line: a win, a problem, something to ask tomorrow</label><input type="text" id="note" data-note="' + t + '" maxlength="280" value="' + esc(S.notes[t] || '') + '"></section></div>';
  return h;
}

// ---------- Plan ----------
function msWhen(m) { return m.d ? fmtL(m.d) : parse(m.m + '-01').toLocaleDateString('en-US', { month: 'short', year: 'numeric' }); }
function stepHtml(id, title, sub, o) {
  o = o || {}; var on = !!S.done[id], open = !!V.open[id];
  var h = '<div class="ms' + (on ? ' done' : '') + (o.late ? ' late' : '') + (o.auto ? ' auto' : '') + '"><button class="tick" data-ms="' + esc(id) + '" aria-pressed="' + on + '" aria-label="' + esc((on ? 'Done: ' : 'Mark done: ') + title) + '"><span class="box" aria-hidden="true">✓</span></button>';
  h += '<button class="mbody" data-open="' + esc(id) + '" aria-expanded="' + open + '">' + (o.when ? '<span class="when">' + esc(o.when) + '</span>' : '') + '<b>' + esc(title) + '</b><small>' + esc(sub) + '</small><span class="more">' + (open ? 'Hide' : 'Why and how') + '</span></button>';
  if (open) {
    h += '<div class="mdet">';
    if (o.why) h += '<p class="lbl">Why</p><p>' + esc(o.why) + '</p>';
    if (o.how && o.how.length) h += '<p class="lbl">How</p><ol>' + o.how.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
    if (o.ask) h += '<p class="lbl">Ask</p><p>' + esc(o.ask) + '</p>';
    if (o.src) h += srcHtml(o.src);
    if (on && RE.test(S.done[id])) h += '<p class="xs" style="margin-top:8px">Ticked on ' + esc(fmtL(S.done[id])) + '.</p>';
    h += '</div>';
  }
  return h + '</div>';
}
function keyDates() {
  var t = todayK();
  var kd = [['2027-03-12', 'Security+ exam target', 'End of the 12-week plan'], [KD.e3, 'E-3', '18 months in'], ['2027-06-11', 'SY0-701 retires', 'Last day for this exam version'], [KD.y2, '2 years in', 'TSP matching starts'], [KD.e4, 'E-4', '30 months in'], [KD.gi, '3 years in', 'Full GI Bill earned'], [kAdd(EAOS, -365), 'One year out', 'SkillBridge and TAP window opens'], [kAdd(EAOS, -180), 'Earliest SkillBridge start', 'VA claim window opens'], [kAdd(EAOS, -90), 'VA claim window closes', '90 days out'], [EAOS, 'Separation', 'Check the exact date on your LES'], [mAddK(EAOS, 24), 'Clearance window ends', '24 months after, if not in cleared work']];
  kd.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; });
  return '<ul class="kd">' + kd.map(function (x) { var n = diff(t, x[0]); return '<li class="' + (n < 0 ? 'past' : '') + '"><span><b>' + esc(x[1]) + '</b><small>' + esc(x[2]) + '</small></span><span>' + esc(fmtL(x[0])) + '<small>' + (n < 0 ? 'passed' : n === 0 ? 'today' : 'in ' + n.toLocaleString('en-US') + ' days') + '</small></span></li>'; }).join('') + '</ul>';
}
function viewPlan() {
  var ym = todayK().slice(0, 7), n = MS.length, dn = MS.filter(function (m) { return S.done[m.id]; }).length;
  var h = '<div class="view"><h1>The plan</h1><p class="mut">The Navy pays for the certs and the clearance. You leave with both, a job offer and a VA loan. Tap a step for the why and the how.</p>';
  h += '<section class="card"><div class="between"><h2>Progress</h2><span class="xs">' + dn + ' of ' + n + ' done</span></div>' + bar(n ? dn / n : 0, 'ok') + '<div class="seg" role="group" aria-label="Show" style="margin:12px 0 0"><button data-pf="all" aria-pressed="' + (V.pf === 'all') + '">All steps</button><button data-pf="todo" aria-pressed="' + (V.pf === 'todo') + '">Still to do</button></div></section>';
  h += '<section class="card"><h2>Key dates</h2>' + keyDates() + '</section>';
  PH.forEach(function (ph) {
    var steps = MS.filter(function (m) { return m.p === ph.n; }), pd = steps.filter(function (m) { return S.done[m.id]; }).length;
    var show = steps.filter(function (m) { return V.pf === 'all' || !S.done[m.id]; });
    h += '<div class="phase"><span class="pn">Phase ' + ph.n + ' · ' + esc(ph.r) + '</span><h3>' + esc(ph.t) + '</h3><p class="mut">' + esc(ph.g) + '</p><p class="xs"><b>Winning looks like:</b> ' + esc(ph.w) + '</p>' + bar(steps.length ? pd / steps.length : 0, 'ok') + '<p class="xs" style="margin-top:5px">' + pd + ' of ' + steps.length + '</p></div>';
    if (!show.length) h += '<p class="mut" style="padding:0 4px">Nothing left in this phase.</p>';
    show.forEach(function (m) {
      var late = !S.done[m.id] && !m.auto && m.m < ym;
      h += stepHtml(m.id, m.t, m.s, { when: msWhen(m) + (late ? ' · overdue' : m.auto ? ' · happens on its own' : ''), late: late, auto: m.auto, why: m.why, how: m.how, ask: m.ask, src: m.src });
    });
  });
  h += '<section class="card" style="margin-top:16px"><h2>Straight talk</h2><p class="mut"><b>$1M by 2032 is unlikely</b> from one house and a first civilian job. A well-paid cleared IT job, an owned 2 to 4 unit home and steady investing by 2030 is realistic.</p><p class="xs">Planning help, not financial or legal advice. Check money and loan decisions with the Command Financial Specialist and a VA lender.</p></section></div>';
  return h;
}

// ---------- Money ----------
function calcHtml() {
  if (!S.pay) return '<h2>Each payday</h2><p class="mut">Type your paycheck above. The split, the payoff date and the savings projection show up here.</p>';
  var sp = split(), pr = project(), np = upcoming()[0], t = todayK();
  var h = '<h2>' + (np ? (np === t ? 'Today’s payday' : 'Payday ' + esc(fmtS(np))) : 'Each payday') + '</h2><ul class="split"><li><span>Paycheck</span><b>' + usd(S.pay) + '</b></li><li><span>Fixed bills, half a month</span><b>' + usd(-sp.bills) + '</b></li><li><span>Spending money</span><b>' + usd(-sp.live) + '</b></li>';
  if (S.card > 0) h += '<li class="hl"><span>To the card</span><b>' + usd(sp.card) + '</b></li>';
  if (S.card <= 0 || sp.sav > 0) h += '<li class="hl"><span>To savings</span><b>' + usd(sp.sav) + '</b></li>';
  h += '</ul>';
  if (sp.close) h += '<p class="xs" style="margin-top:8px">Close-out: ' + usd(S.live - sp.live) + ' extra finishes the card, so spending money is ' + usd(sp.live) + ' this once.</p>';
  if (sp.free <= 0) h += '<p style="margin-top:8px"><span class="pill bad">Nothing left over</span> <span class="mut">Bills and spending money use the whole check. Lower one of them.</span></p>';
  else {
    if (S.card > 0) h += '<p class="mut" style="margin-top:8px">' + (pr.clear ? 'Card clear on <b>' + esc(fmtL(pr.clear.k)) + '</b>, in ' + plural(pr.clear.n, 'payday', 'paydays') + ', before interest.' : 'At this pace the card is not clear by separation.') + '</p>';
    h += '<p class="mut" style="margin-top:8px">By separation: about <b>' + usd(pr.end) + '</b> saved over ' + plural(pr.n, 'payday', 'paydays') + ', if spending money stays at ' + usd(S.live) + ' a check. Raises and interest are not counted.</p>';
  }
  TARGETS.forEach(function (g) {
    var hit = pr.hits[g], lab = hit === 'done' ? 'Reached' : hit ? 'On pace for ' + fmtL(hit) : 'Not reached by separation at this pace';
    h += '<div class="goalrow"><div class="between"><b>' + usd(g) + '</b><span class="xs">' + esc(lab) + '</span></div>' + bar(S.saved / g, 'ok') + '</div>';
  });
  return h;
}
function paintCalc() { var el = $('#mcalc'); if (el) el.innerHTML = calcHtml(); }
function viewMoney() {
  var all = []; FIN.forEach(function (g) { all = all.concat(g[1]); });
  var dn = all.filter(function (x) { return S.done[x[0]]; }).length;
  var h = '<div class="view"><h1>Money</h1><p class="mut">Card first, then savings, automatically, every payday. Change a number and the plan below updates.</p>';
  h += '<section class="card"><h2>Where you stand</h2><div class="field"><div><label class="lb" for="card" style="margin-top:0">Card balance $</label><input type="text" inputmode="numeric" id="card" value="' + S.card + '"></div><div><label class="lb" for="saved" style="margin-top:0">Saved $</label><input type="text" inputmode="numeric" id="saved" value="' + S.saved + '"></div></div><p class="xs" style="margin-top:10px">Update these after every payday. That is the whole bookkeeping.</p></section>';
  h += '<section class="card"><h2>Paycheck planner</h2><div class="field"><div><label class="lb" for="pay" style="margin-top:0">Paycheck $</label><input type="text" inputmode="numeric" id="pay" value="' + S.pay + '"></div><div><label class="lb" for="live" style="margin-top:0">Spending money $</label><input type="text" inputmode="numeric" id="live" value="' + S.live + '"></div></div>';
  h += '<div class="row" style="margin-top:10px"><button class="btn sm" data-livep="350">Lean: $350</button><button class="btn sm" data-livep="600">Normal: $600</button></div><p class="xs" style="margin-top:8px">Spending money is per paycheck: food out, dates, transport, fun. Stay lean until the card is at zero, then switch to normal.</p>';
  h += '<p class="lb" style="margin-top:14px">Fixed bills, per month</p>';
  S.bills.forEach(function (b, i) { h += '<div class="bill"><input type="text" data-bn="' + i + '" maxlength="40" value="' + esc(b.n) + '" placeholder="Bill" aria-label="Bill name"><input type="text" inputmode="numeric" data-ba="' + i + '" value="' + (b.a || '') + '" placeholder="$" aria-label="Amount per month"><button class="x" data-brm="' + i + '" aria-label="Remove this bill">×</button></div>'; });
  if (!S.bills.length) h += '<p class="mut">None added yet. Add your phone and any rent.</p>';
  h += '<button class="btn sm" data-badd="1">Add a bill</button></section>';
  h += '<section class="card" id="mcalc" aria-live="polite">' + calcHtml() + '</section>';
  h += '<section class="card"><h2>Where each dollar goes</h2><ol class="ord">' + ORD.map(function (x) { return '<li><b>' + esc(x[0]) + '</b><span>' + esc(x[1]) + '</span></li>'; }).join('') + '</ol><p class="xs">Not on the list until steps 1 to 3 are done: crypto, options, paid courses, or a new side business.</p></section>';
  h += '<section class="card"><h2>Raises already on the way</h2><table class="tbl">' + PAYT.map(function (x) { return '<tr><td>' + esc(x[0]) + '<small>' + esc(x[1]) + '</small></td><td>' + esc(x[2]) + '</td></tr>'; }).join('') + '</table><p class="xs" style="margin-top:8px">Monthly basic pay before tax, at 2026 rates. Each January adds the annual raise. When pay goes up, raise the transfer the same day.</p>' + srcHtml(['pay', 'adv']) + '</section>';
  h += '<p class="grp">Setup</p><section class="card"><div class="between"><h2>One-time setup</h2><span class="xs">' + dn + ' of ' + all.length + '</span></div>' + bar(all.length ? dn / all.length : 0, 'ok') + '</section>';
  FIN.forEach(function (g) { h += '<p class="xs" style="margin:14px 4px 8px;font-weight:700;text-transform:uppercase;letter-spacing:.06em">' + esc(g[0]) + '</p>' + g[1].map(function (x) { return stepHtml(x[0], x[1], x[2], { why: x[3] }); }).join(''); });
  h += '<section class="card" style="margin-top:16px"><h2>If money runs out</h2><p class="mut">Do not use a payday lender or carry it on the card. Talk to the Command Financial Specialist, and ask about the Navy-Marine Corps Relief Society, which helps sailors with emergencies.</p><p class="xs">General information, not financial advice. Rates and rules change, so confirm with the CFS before moving money.</p></section></div>';
  return h;
}

// ---------- Calendar ----------
var C = { pay: 'Payday', us: 'US holiday', jp: 'Japan holiday', navy: 'Navy', sec: 'Sec+', goal: 'Plan step', date: 'Date idea', note: 'Your note' };
var MON = []; (function () { for (var m = parse(CAL0); key(m) <= CAL1; m = new Date(m.getFullYear(), m.getMonth() + 1, 1, 12)) MON.push(m); })();
function viewCal() {
  var t = todayK();
  if (V.mi === null) { V.mi = 0; MON.forEach(function (m, i) { if (key(m).slice(0, 7) === t.slice(0, 7)) V.mi = i; }); }
  if (!V.sel) V.sel = t;
  var m = MON[V.mi], y = m.getFullYear(), mo = m.getMonth(), ym = key(m).slice(0, 7), sel = V.sel;
  var h = '<div class="view"><h1>Calendar</h1><section class="card"><div class="mhead"><button class="nav" data-mv="-1" aria-label="Previous month"' + (V.mi === 0 ? ' disabled' : '') + '>‹</button><b>' + esc(m.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })) + '</b><button class="nav" data-mv="1" aria-label="Next month"' + (V.mi === MON.length - 1 ? ' disabled' : '') + '>›</button></div><div class="dow" aria-hidden="true"><div>Sun</div><div>Mon</div><div>Tue</div><div>Wed</div><div>Thu</div><div>Fri</div><div>Sat</div></div><div class="grid">';
  for (var i = 0; i < new Date(y, mo, 1).getDay(); i++) h += '<div class="day blank"></div>';
  var n = new Date(y, mo + 1, 0).getDate();
  for (var dd = 1; dd <= n; dd++) {
    var k = key(new Date(y, mo, dd, 12)), evs = (E[k] || []).slice(), du = isDuty(k), fr = !du && isFree(k);
    if (S.notes[k]) evs.push({ c: 'note', t: 'Note' });
    h += '<button class="day' + (du ? ' duty' : fr ? ' free' : '') + (k === t ? ' today' : '') + (k === sel ? ' sel' : '') + '" data-k="' + k + '" aria-label="' + esc(fmt(k, { weekday: 'long', month: 'long', day: 'numeric' }) + (du ? ', duty' : fr ? ', free weekend' : '') + (evs.length ? ', ' + evs.map(function (x) { return x.t; }).join(', ') : '')) + '"' + (k === sel ? ' aria-pressed="true"' : '') + '><span class="n">' + dd + '</span><span class="dots">' + evs.slice(0, 4).map(function (x) { return '<i style="background:var(--' + x.c + ')"></i>'; }).join('') + '</span></button>';
  }
  h += '</div><div class="legend"><span><i style="background:none;border:2px solid var(--duty)"></i>Duty</span><span><i style="background:var(--okBg)"></i>Free weekend</span>' + Object.keys(C).filter(function (c) { return S.jp || (c !== 'jp' && c !== 'date'); }).map(function (c) { return '<span><i style="background:var(--' + c + ')"></i>' + C[c] + '</span>'; }).join('') + '</div></section>';
  var ev2 = E[sel] || [], rr = dayRec(sel), did = HAB.filter(function (x) { return rr[x[0]]; }).map(function (x) { return x[1]; }), du2 = isDuty(sel);
  h += '<section class="card"><h2>' + esc(fmt(sel, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })) + '</h2>';
  if (du2) h += '<div class="ev"><i style="background:var(--duty)"></i><div><b>Duty day</b><small>Aboard overnight. Set Sec+ Quest to Aboard.</small></div></div>';
  else if (isFree(sel)) h += '<div class="ev"><i style="background:var(--okSolid)"></i><div><b>Free weekend</b><small>No duty Saturday or Sunday.</small></div></div>';
  ev2.forEach(function (x) { h += '<div class="ev"><i style="background:var(--' + x.c + ')"></i><div><b>' + esc(x.t) + '</b><small>' + esc(C[x.c]) + (x.s ? '. ' + esc(x.s) : '') + '</small></div></div>'; });
  if (did.length || S.pages[sel]) h += '<div class="ev"><i style="background:var(--accent)"></i><div><b>Your record</b><small>' + esc(did.join(', ') || 'Nothing ticked') + (S.pages[sel] ? '. ' + S.pages[sel] + ' pages read' : '') + '</small></div></div>';
  if (!du2 && !isFree(sel) && !ev2.length && !did.length && !S.pages[sel]) h += '<p class="mut">Nothing scheduled.</p>';
  h += '<label class="lb" for="note">Note for this day</label><input type="text" id="note" data-note="' + sel + '" maxlength="280" value="' + esc(S.notes[sel] || '') + '" placeholder="A date, an appointment, something to ask">';
  h += '<div class="row" style="margin-top:12px"><button class="btn sm" data-duty="' + sel + '">' + (du2 ? 'Not a duty day' : 'Mark as a duty day') + '</button>' + (S.dutyX[sel] !== undefined ? '<button class="btn sm" data-dutyr="' + sel + '">Back to the rotation</button>' : '') + '</div></section>';
  var goals = MS.filter(function (x) { return x.m === ym; });
  if (goals.length) h += '<section class="card"><h2>Plan steps this month</h2>' + goals.map(function (x) { return '<div class="ev"><i style="background:var(--goal)"></i><div><b>' + esc(x.t) + (S.done[x.id] ? ' ✓' : '') + '</b><small>' + esc(x.s) + '</small></div></div>'; }).join('') + '</section>';
  h += '<p class="xs" style="padding:0 6px">' + (S.duty0 ? 'Duty days follow a rotation of every ' + S.dutyN + ' days from ' + esc(fmtL(S.duty0)) + ', shown about 6 months ahead. Leave periods and swaps change it: tap a day to fix it, or change the rotation in Settings.' : 'No duty rotation is set. Add one in Settings to see duty days and free weekends, or mark single days here.') + ' Paydays are calculated from the pay rule.' + (S.jp ? ' Japanese holidays are listed for 2027.' : '') + '</p>' + srcHtml(['payd', 'opm']) + '</div>';
  return h;
}

// ---------- Library ----------
function payTables() {
  var J = A.JOBS, tb = function (title, rows) { return rows && rows.length ? '<p class="lb">' + title + '</p><table class="tbl">' + rows.map(function (x) { return '<tr><td>' + esc(x[0]) + '</td><td>' + esc(x[1]) + '</td></tr>'; }).join('') + '</table>' : ''; };
  return '<details><summary>Pay tables</summary>' + tb('Cleared IT, by experience', J.stage) + tb('By kind of IT work', J.kind) + tb('By clearance level', J.level) + tb('By education', J.edu) + '<p class="xs" style="margin-top:10px">Average total compensation reported by cleared workers for 2025. Self-reported survey, all career stages unless the table says otherwise.</p>' + srcHtml(['cj']) + '</details>';
}
function viewBriefs() {
  var h = '';
  BR.forEach(function (g) {
    h += '<p class="grp">' + esc(g.g) + '</p><section class="card">' + g.items.map(function (b) { return '<details><summary>' + esc(b.t) + '</summary><ul>' + b.h + '</ul>' + srcHtml(b.s) + '</details>'; }).join('') + (g.g === 'Career' ? payTables() : '') + '</section>';
  });
  return h + '<p class="xs" style="padding:0 6px">Rules change. Checked December 2026. Confirm with your chain of command, the Command Financial Specialist or a VA lender before you act. Not financial or legal advice.</p>';
}
function viewRead() {
  var t = todayK(), p = S.pages[t] || 0, tot = 0, days = 0;
  Object.keys(S.pages).forEach(function (k) { if (S.pages[k] > 0) { tot += S.pages[k]; days++; } });
  var h = '<section class="card"><h2>Tonight</h2><div class="big num">' + p + '<small>of ' + S.goalP + ' pages</small></div><div style="margin:10px 0">' + bar(p / S.goalP, 'ok') + '</div><div class="row"><button class="btn sm" data-pg="5">+5</button><button class="btn sm" data-pg="10">+10</button><button class="btn sm" data-pg="-5" aria-label="Remove 5 pages">−5</button></div>';
  h += '<label class="lb" for="book">Current book</label><input type="text" id="book" maxlength="120" value="' + esc(S.book) + '" placeholder="Title"><div class="row" style="margin-top:10px"><button class="btn sm" data-fin="1">I finished it</button></div></section>';
  h += '<section class="card"><h2>Record</h2><div class="kv" style="margin-top:0"><div><b class="num">' + tot.toLocaleString('en-US') + '</b><span>pages total</span></div><div><b class="num">' + S.books.length + '</b><span>books finished</span></div><div><b class="num">' + streakOf('r') + '</b><span>day streak</span></div></div><ul class="hist" style="margin-top:10px">';
  for (var i = 0; i < 7; i++) { var k = kAdd(t, -i); h += '<li><span>' + esc(fmt(k)) + '</span><span class="num">' + (S.pages[k] || 0) + ' pages</span></li>'; }
  h += '</ul><p class="xs" style="margin-top:8px">' + S.goalP + ' pages a day is about 15 books a year.</p></section>';
  if (S.books.length) h += '<section class="card"><h2>Finished</h2><ul class="hist">' + S.books.slice().reverse().map(function (b) { return '<li><span>' + esc(b.t) + '</span><span class="xs">' + (b.d ? esc(fmtL(b.d)) : '') + '</span></li>'; }).join('') + '</ul></section>';
  h += '<p class="grp">Reading list</p><section class="card">' + A.BOOKS.map(function (b) { return '<details class="bk"><summary><span>' + esc(b.t) + '<small>' + esc(b.a) + '. ' + esc(b.why) + '</small></span></summary><ul>' + b.tl.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><p class="mut"><b>Do this:</b> ' + esc(b.act) + '</p></details>'; }).join('') + '</section><p class="xs" style="padding:0 6px">The summaries are the main ideas in short, not a replacement for the book. The base library and the Libby app lend most of these for free.</p>';
  return h;
}
function viewLib() {
  return '<div class="view"><h1>Library</h1><div class="seg" role="group" aria-label="Library section"><button data-lib="briefs" aria-pressed="' + (V.lib === 'briefs') + '">Briefs</button><button data-lib="read" aria-pressed="' + (V.lib === 'read') + '">Reading</button></div>' + (V.lib === 'read' ? viewRead() : viewBriefs()) + '</div>';
}

// ---------- screens ----------
function viewReview() {
  var t = todayK(), wk = V.rvk || monK(t), ws = weekStats(wk), r = S.review[wk] || { w: '', l: '', n: '' };
  var h = '<div class="view"><button class="back" data-back="1">‹ Today</button><h1>Weekly review</h1><p class="mut">Ten minutes on Sunday. Week of ' + esc(fmtS(wk)) + ' to ' + esc(fmtS(kAdd(wk, 6))) + '.</p>';
  h += '<section class="card"><h2>The numbers</h2><div class="kv" style="grid-template-columns:repeat(4,1fr);margin-top:0"><div><b class="num">' + ws.g + '</b><span>gym</span></div><div><b class="num">' + ws.s + '</b><span>Sec+</span></div><div><b class="num">' + ws.p + '</b><span>pages</span></div><div><b class="num">' + ws.full + '</b><span>full days</span></div></div><p class="xs" style="margin-top:10px">Targets: gym ' + S.goalG + ', Sec+ 7, ' + (S.goalP * 7) + ' pages.</p></section>';
  h += '<section class="card"><h2>Three questions</h2><label class="lb" for="rv-w" style="margin-top:0">What went right?</label><textarea id="rv-w" data-rv="w" maxlength="400">' + esc(r.w) + '</textarea><label class="lb" for="rv-l">What slipped, and why?</label><textarea id="rv-l" data-rv="l" maxlength="400">' + esc(r.l) + '</textarea><label class="lb" for="rv-n">One fix for next week</label><textarea id="rv-n" data-rv="n" maxlength="400">' + esc(r.n) + '</textarea><p class="xs" style="margin-top:8px">Saved as you type.</p></section>';
  var past = Object.keys(S.review).filter(function (k) { return k !== wk && (S.review[k].w || S.review[k].l || S.review[k].n); }).sort().reverse().slice(0, 6);
  if (past.length) h += '<section class="card"><h2>Earlier weeks</h2>' + past.map(function (k) { var x = S.review[k]; return '<details><summary>Week of ' + esc(fmtL(k)) + '</summary><p class="mut"><b>Right:</b> ' + esc(x.w || '-') + '</p><p class="mut"><b>Slipped:</b> ' + esc(x.l || '-') + '</p><p class="mut"><b>Fix:</b> ' + esc(x.n || '-') + '</p></details>'; }).join('') + '</section>';
  return h + '</div>';
}
function eaosNote() { return esc(Math.max(0, diff(todayK(), EAOS)).toLocaleString('en-US') + ' days left. SkillBridge from ' + T.SB + ' at the earliest. VA claim window ' + T.SB + ' to ' + T.BDD + '.'); }
function viewSettings() {
  var h = '<div class="view"><button class="back" data-back="1">‹ Back</button><h1>Settings</h1>';
  h += '<section class="card"><h2>You</h2><div class="field"><div><label class="lb" for="name" style="margin-top:0">First name</label><input type="text" id="name" maxlength="30" value="' + esc(S.name) + '" placeholder="Optional" autocomplete="off" autocapitalize="words"></div><div><label class="lb" for="start" style="margin-top:0">Service start date</label><input type="date" id="start" value="' + esc(S.start) + '" min="' + SMIN + '" max="' + SMAX + '"></div></div><p class="xs" style="margin-top:8px">The name only labels the app on this device. Advancement, matching and GI Bill dates are counted from the start date.</p></section>';
  h += '<section class="card"><h2>Targets</h2><div class="field"><div><label class="lb" for="goalP" style="margin-top:0">Pages a day</label><input type="text" inputmode="numeric" id="goalP" value="' + S.goalP + '"></div><div><label class="lb" for="goalG" style="margin-top:0">Gym days a week</label><input type="text" inputmode="numeric" id="goalG" value="' + S.goalG + '"></div></div></section>';
  h += '<section class="card"><h2>Contract</h2><p class="mut">Your separation date. It is on your LES, in the ETS box, and in your service record. Every countdown and exit date in the app is counted from it.</p><label class="lb" for="eaos" style="margin-top:0">Separation date (EAOS)</label><input type="date" id="eaos" value="' + esc(S.eaos) + '" min="' + EMIN + '" max="' + EMAX + '"><p class="xs" id="eaosNote" style="margin-top:8px">' + eaosNote() + '</p></section>';
  h += '<section class="card"><h2>Duty rotation</h2><p class="mut">Pick any one of your duty days and how many days apart they fall. The calendar projects from there.</p><div class="field"><div><label class="lb" for="duty0" style="margin-top:0">A duty day</label><input type="date" id="duty0" value="' + esc(S.duty0) + '"></div><div><label class="lb" for="dutyN" style="margin-top:0">Days apart</label><input type="text" inputmode="numeric" id="dutyN" value="' + S.dutyN + '"></div></div><div class="row" style="margin-top:10px"><button class="btn sm" data-dutyclr="1">Clear my one-day changes</button></div></section>';
  h += '<section class="card"><h2>Calendar layers</h2><button class="chk" data-jp="1" aria-pressed="' + !!S.jp + '" style="margin-bottom:0"><span class="box" aria-hidden="true">✓</span><span><b>Japan</b><small>Japanese national holidays and local dates for 2027.</small></span></button></section>';
  h += '<section class="card"><h2>Backup</h2><p class="mut">' + (cloud.ok ? 'Your progress is saved to your Claude account and follows you between devices.' : 'Your progress is saved on this phone only. Deleting the app icon or clearing website data deletes it.') + ' A backup code is a second copy you control. It also moves everything to another copy of this app.</p><p class="xs" id="bkline">' + esc(bkText()) + '</p><div class="row"><button class="btn sm" data-copy="1">Copy backup code</button></div><label class="lb" for="code">Backup code</label><textarea id="code" rows="3" placeholder="Paste a backup code here to restore" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea><div class="row" style="margin-top:10px"><button class="btn sm' + (isArmed('restore') ? ' armed' : '') + '" data-restore="1">' + (isArmed('restore') ? 'Tap again to replace everything' : 'Restore from this code') + '</button></div></section>';
  h += '<section class="card"><h2>Start over</h2><p class="mut">Erases every tick, note and number in this app. Sec+ Quest has its own progress and is not touched.</p><button class="btn sm danger' + (isArmed('reset') ? ' armed' : '') + '" data-reset="1">' + (isArmed('reset') ? 'Tap again to erase everything' : 'Reset this app') + '</button></section>';
  h += '<section class="card"><h2>About</h2><p class="mut">A personal planner for a first enlistment. Contract dates: ' + esc(fmtL(START)) + ' to ' + esc(fmtL(EAOS)) + '. Facts were checked in December 2026 and rules change, so confirm before you act.</p><p class="xs">Nothing from Navy systems belongs in here. Not financial or legal advice. Version ' + esc(String(window.AS_BUILD || 'dev')) + (offline ? ', ready offline' : '') + '.</p><a class="btn sm" href="' + esc(SECQ) + '">Open Sec+ Quest</a></section></div>';
  return h;
}

// ---------- shell ----------
var VIEWS = { today: viewToday, plan: viewPlan, money: viewMoney, cal: viewCal, lib: viewLib };
var SCREENS = { review: viewReview, settings: viewSettings };
function sigOf(el) { if (!el || el === document.body) return ''; if (el.id) return '#' + el.id; var d = el.dataset || {}, ks = Object.keys(d); return ks.length ? el.tagName + '|' + ks.map(function (k) { return k + '=' + d[k]; }).join('|') : ''; }
// While the view is being replaced, a field that is being removed can still fire a late change event
// with its old value. swapping makes onEdit ignore it, so it cannot overwrite what was just loaded.
var swapping = false;
function brand() { return S.name ? S.name + '’s solitude' : 'Solitude'; }
function paintBrand() { var wm = document.querySelector('#bar .wm'); if (wm) wm.textContent = brand(); if (!HOSTED) { try { document.title = brand(); } catch (e) {} } }
function render(keep) {
  calcDutyEnd(); paintBrand();
  var main = $('#main'), y = window.scrollY, sig = keep ? sigOf(document.activeElement) : '';
  var html = (V.screen && SCREENS[V.screen] ? SCREENS[V.screen] : VIEWS[V.tab] || viewToday)();
  swapping = true; try { main.innerHTML = html; } finally { swapping = false; }
  var tb = document.querySelectorAll('#tabs button');
  for (var i = 0; i < tb.length; i++) { var on = !V.screen && tb[i].dataset.tab === V.tab; tb[i].classList.toggle('on', on); if (on) tb[i].setAttribute('aria-current', 'page'); else tb[i].removeAttribute('aria-current'); }
  window.scrollTo(0, keep ? y : 0);
  if (sig) { var els = main.querySelectorAll('button,input,textarea,summary'); for (var j = 0; j < els.length; j++) if (sigOf(els[j]) === sig) { try { els[j].focus({ preventScroll: true }); } catch (e) {} break; } }
  setSave();
}
function go(t) { if (!VIEWS[t]) return; V.tab = t; V.screen = null; V.arm = null; render(); try { history.replaceState(null, '', '#' + t); } catch (e) {} }

function onClick(e) {
  var b = e.target.closest('button'); if (!b || b.disabled) return;
  var d = b.dataset, t = todayK();
  if (d.habit) { setHabit(t, d.habit, !dayRec(t)[d.habit]); save(); render(true); }
  else if (d.pg) { var p = Math.max(0, Math.min(999, (S.pages[t] || 0) + +d.pg)); if (p) S.pages[t] = p; else delete S.pages[t]; if (p >= S.goalP) setHabit(t, 'r', true); else if (!p) setHabit(t, 'r', false); save(); render(true); }
  else if (d.ms) { if (S.done[d.ms]) delete S.done[d.ms]; else S.done[d.ms] = t; save(); render(true); }
  else if (d.open) { if (V.open[d.open]) delete V.open[d.open]; else V.open[d.open] = 1; render(true); }
  else if (d.go) go(d.go);
  else if (d.screen) { V.screen = d.screen; V.rvk = monK(t); V.arm = null; render(); }
  else if (d.back) { V.screen = null; V.arm = null; render(); }
  else if (d.pf) { V.pf = d.pf === 'todo' ? 'todo' : 'all'; render(true); }
  else if (d.lib) { V.lib = d.lib === 'read' ? 'read' : 'briefs'; render(true); }
  else if (d.mv) { V.mi = Math.max(0, Math.min(MON.length - 1, V.mi + +d.mv)); render(true); }
  else if (d.k) { V.sel = d.k; render(true); }
  else if (d.duty) { S.dutyX[d.duty] = isDuty(d.duty) ? 0 : 1; save(); render(true); }
  else if (d.dutyr) { delete S.dutyX[d.dutyr]; save(); render(true); }
  else if (d.dutyclr) { S.dutyX = {}; save(); toast('One-day changes cleared'); render(true); }
  else if (d.badd) { if (S.bills.length < 20) { S.bills.push({ n: '', a: 0 }); save(); render(true); var bi = document.querySelector('[data-bn="' + (S.bills.length - 1) + '"]'); if (bi) { try { bi.focus(); } catch (e2) {} } } }
  else if (d.brm) { S.bills.splice(+d.brm, 1); save(); render(true); }
  else if (d.livep) { S.live = +d.livep === 600 ? 600 : 350; save(); render(true); }
  else if (d.fin) { var bk = S.book.trim(); if (!bk) return toast('Type the title first'); S.books.push({ t: bk.slice(0, 120), d: t }); S.book = ''; save(); toast('Logged. Pick the next one'); render(true); }
  else if (d.jp) { S.jp = S.jp ? 0 : 1; derive(); save(); render(true); }
  else if (d.hint) { try { var hd = hints(); hd[d.hint === 'install' ? 'install' : 'data'] = 1; localStorage.setItem(HINT, JSON.stringify(hd)); } catch (e7) {} render(true); }
  else if (d.copy) {
    S.bk = Date.now(); save(); var bl = $('#bkline'); if (bl) bl.textContent = bkText();
    var code = ''; try { code = btoa(unescape(encodeURIComponent(JSON.stringify(S)))); } catch (e3) {}
    var box = $('#code'); if (box) { box.value = code; try { box.select(); } catch (e4) {} }
    try { navigator.clipboard.writeText(code).then(function () { toast('Backup code copied'); }, function () { toast('The code is in the box. Copy it from there'); }); } catch (e5) { toast('The code is in the box. Copy it from there'); }
  }
  else if (d.restore) {
    var rawc = ($('#code') || {}).value || '', o = null;
    try { o = JSON.parse(decodeURIComponent(escape(atob(rawc.replace(/\s+/g, ''))))); } catch (e6) {}
    if (!isObj(o) || o.v !== 1) return toast('That code did not work. Paste the whole code');
    if (!arm('restore')) { render(true); var bx = $('#code'); if (bx) bx.value = rawc; return; }
    S = clean(o); derive(); save(); toast('Progress restored'); V.screen = null; render();
  }
  else if (d.reset) { if (!arm('reset')) return render(true); S = fresh(); derive(); V.open = {}; save(); toast('Everything erased'); V.screen = null; V.tab = 'today'; render(); }
}
// Typing never triggers a full re-render: it would steal focus and close the keyboard. Only the totals are repainted.
function onEdit(e) {
  if (swapping) return;
  var el = e.target, d = el.dataset || {}, v = el.value;
  if (el.id === 'card' || el.id === 'saved' || el.id === 'pay' || el.id === 'live') { S[el.id] = money(v, S[el.id]); soon(); paintCalc(); }
  else if (d.bn !== undefined) { var b = S.bills[+d.bn]; if (b) { b.n = v.slice(0, 40); soon(); } }
  else if (d.ba !== undefined) { var b2 = S.bills[+d.ba]; if (b2) { b2.a = Math.min(1e6, money(v, 0)); soon(); paintCalc(); } }
  else if (el.id === 'book') { S.book = v.slice(0, 120); soon(); }
  else if (d.note && RE.test(d.note)) { if (v.trim()) S.notes[d.note] = v.slice(0, 280); else delete S.notes[d.note]; soon(); }
  else if (d.rv && V.rvk) { var r = S.review[V.rvk] = S.review[V.rvk] || { w: '', l: '', n: '' }; if (d.rv === 'w' || d.rv === 'l' || d.rv === 'n') { r[d.rv] = v.slice(0, 400); soon(); } }
  else if (el.id === 'goalP') { S.goalP = Math.round(nnum(money(v, S.goalP), 1, 200, S.goalP)); soon(); }
  else if (el.id === 'goalG') { S.goalG = Math.round(nnum(money(v, S.goalG), 1, 7, S.goalG)); soon(); }
  else if (el.id === 'dutyN') { S.dutyN = Math.round(nnum(money(v, S.dutyN), 1, 14, S.dutyN)); soon(); }
  else if (el.id === 'duty0') { if (v === '' || RE.test(v)) { S.duty0 = v; soon(); } }
  else if (el.id === 'name') { S.name = v.replace(/[<>]/g, '').slice(0, 30); soon(); paintBrand(); }
  else if (el.id === 'start') { if (RE.test(v) && v >= SMIN && v <= SMAX) { S.start = v; derive(); soon(); } }
  else if (el.id === 'eaos') { if (RE.test(v) && v >= EMIN && v <= EMAX) { S.eaos = v; derive(); soon(); var en = $('#eaosNote'); if (en) en.innerHTML = eaosNote(); } }
}

function start() {
  var main = $('#main');
  main.addEventListener('click', onClick);
  main.addEventListener('input', onEdit);
  main.addEventListener('change', onEdit);
  $('#tabs').addEventListener('click', function (e) { var b = e.target.closest('button[data-tab]'); if (b) go(b.dataset.tab); });
  $('#gear').addEventListener('click', function () { V.screen = V.screen === 'settings' ? null : 'settings'; V.arm = null; render(); });
  window.addEventListener('hashchange', function () { var h = location.hash.slice(1); if (VIEWS[h] && (h !== V.tab || V.screen)) { V.tab = h; V.screen = null; render(); } });
  function flush() { if (saveTm) persist(); if (cloud.tm) cloudFlush(); }
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return flush();
    cloudPull();
    if (questRead()) save();
    if (!V.screen && V.tab === 'today' && !/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')) render(true);
  });
  window.addEventListener('pagehide', flush);
  window.addEventListener('pageshow', function (e) { if (!e.persisted) return; cloudPull(); if (questRead()) save(); render(true); });
  try { var h0 = location.hash.slice(1); if (VIEWS[h0]) V.tab = h0; } catch (e) {}
  if (questRead()) save();
  derive(); render(); cloudInit(); offlineInit();
}
// Stand-alone build only: the service worker keeps a copy of every file so the app opens with no connection.
function offlineInit() {
  if (HOSTED || !WEB || !('serviceWorker' in navigator)) return;
  try { navigator.serviceWorker.register('sw.js').then(function () { return navigator.serviceWorker.ready; }).then(function (reg) { offline = !!(reg && reg.active); setSave(); }).catch(function () {}); } catch (e) {}
}
window.__AS = { state: function () { return S; }, view: V, quest: function () { return Q; }, hosted: HOSTED, paydays: function () { return PAYD; }, hol: function () { return HOL; }, steps: function () { return MS; }, tokens: function () { return T; }, events: function () { return E; }, isDuty: isDuty, split: split, project: project, clean: clean };
start();
})();
