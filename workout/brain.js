/* The brain: what to lift, how heavy, and whether it is working. No drawing in here. */
'use strict';
const Brain = (() => {
  const KEY = 'workout-notebook', DELTS = 5;
  const iso = (t = new Date()) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  const num = s => Math.round(Date.parse(s + 'T12:00:00Z') / 864e5), ago = s => num(iso()) - num(s);
  const sum = a => a.reduce((x, y) => x + y, 0), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fresh = () => ({v:2, name:'', lvl:'', t0:iso(), next:0, round:1, cur:{}, w:{}, tg:{}, hard:{}, last:{}, best:{}, swap:{}, free:0, nk:{g:0}, log:[], bw:[], set:{snd:1, loud:0}});
  let S = fresh();

  /* ---------- saving ---------- */
  const obj = q => !!q && typeof q === 'object' && !Array.isArray(q);
  const ok1 = o => obj(o) && o.v === 1 && Array.isArray(o.log) && [o.tick, o.reps, o.w, o.last].every(obj) && o.next >= 0 && o.next < 7;
  const ok2 = o => obj(o) && o.v === 2 && Array.isArray(o.log) && Array.isArray(o.bw) && [o.cur, o.w, o.last, o.set].every(obj) && Number.isInteger(o.next) && o.next >= 0 && o.next < 7;
  /** Brings a first-version notebook into this one without losing anything. */
  function upgrade(o) {
    const n = Object.assign(fresh(), {name:'Atreyu', lvl:'old', next:o.next}), N = v => Number(v) || 0;
    mine(n); for (const id in o.w) if (L[id] && N(o.w[id])) n.w[id] = N(o.w[id]);
    for (const id in o.last) { const l = o.last[id]; if (!L[id] || !l) continue; const w = N(l.w), r = (l.r || []).map(N).filter(Boolean); n.last[id] = {r, w}; if (r.length) n.best[id] = best(id, r.map(v => [v, w])); if (l.top && L[id].j && !L[id].neck && N(n.w[id]) <= w && w) { n.w[id] = w + L[id].j; n.tg[id] = L[id].lo; } }
    let rd = 1; n.log = o.log.filter(l => l && DAYS[l.d]).map(l => { const e = {d:l.d, t:l.t, a:l.a, b:l.b, rd, x:[]}; if (l.d === 6) rd++; return e; }); n.round = rd; if (n.log.length) n.t0 = n.log[0].t;
    for (const d in o.tick) { const s = {}; for (const id in o.tick[d]) { if (!L[id]) continue; const r = (o.reps[d] || {})[id] || [], a = o.tick[d][id].map((t, i) => t ? [N(r[i]) || N(((n.last[id] || {}).r || [])[i]) || L[id].lo, n.w[id] || 0] : 0); if (a.some(Boolean)) s[id] = a; } if (Object.keys(s).length) n.cur[d] = {s}; }
    const nd = n.log.filter(l => l.d === DELTS).length; n.nk = {i:1 + Math.floor(nd / 2), g:nd % 2}; n.set.snd = o.mute ? 0 : 1; return n;
  }
  function load() {
    let o; try { o = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    if (ok2(o)) S = Object.assign(fresh(), o); else if (ok1(o)) { try { localStorage.setItem(KEY + '-v1', JSON.stringify(o)); } catch (e) {} S = upgrade(o); save(); }
    return S;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch (e) { return false; } }
  const parse = t => { let o; try { o = JSON.parse(t); } catch (e) {} return ok2(o) ? Object.assign(fresh(), o) : ok1(o) ? upgrade(o) : null; }, set = o => { S = o; save(); return S; };
  /** Atreyu's own starting weights. Everyone else finds theirs. */
  function mine(o) { for (const id in L) if (L[id].w) o.w[id] = L[id].w; }

  /* ---------- today's page ---------- */
  const lifted = () => S.log.filter(l => !DAYS[l.d].rest).length, easy = () => S.lvl === 'new' && lifted() < 10; // two sets each while your body learns
  const used = slot => S.swap[slot] || (S.free && L[slot].free) || slot;
  /** Neck goes up one small step after 2 good Delts pages. New lifters start with no weight. */
  const nstep = () => Math.min(NECK.length - 1, S.nk.i ?? (S.lvl === 'new' ? 0 : 1)), neck = () => NECK[nstep()];
  const cur = d => S.cur[d] ??= {s:{}}, step = id => L[id].j || 5, to = (w, j) => Math.round(w / j) * j, max1 = (r, w) => w * (1 + r / 30), by = e => e.hi - e.lo >= 7 ? 2 : 1;
  /** The lifts on a page. Each one has a single weight (w) and a single number of reps (r) to hit. */
  function plan(d) {
    const D = DAYS[d], c = S.cur[d] || {s:{}}; if (D.rest && easy()) return [];
    const did = slot => (c.s[slot] || []).some(Boolean), list = c.q && D.q ? [...D.q, ...D.x.filter(([k]) => did(k) && !D.q.some(q => q[0] === k))] : D.x;
    return list.map(([slot, n]) => {
      const id = did(slot) && (c.id || {})[slot] || used(slot), e = L[id], l = S.last[id]; let {lo, hi} = e, w = S.w[id], first = !!(c.find || {})[slot];
      if (e.neck) { const r = neck(); n = D.rest ? 2 : r[1]; lo = r[2]; hi = r[3]; w ??= r[0]; } else { if (easy()) n = Math.min(n, 2); if (e.u !== 'bw' && w === undefined) { first = true; w = S.lvl === 'new' ? e.b : to(e.b * 1.6, step(id)); } }
      const s = (c.s[slot] || []).slice(), r = clamp(S.tg[id] ?? (l && l.r.length && !e.neck ? Math.min(...l.r) + (l.w === w ? 1 : 0) : lo), Math.min(3, lo), hi); while (s.length < n) s.push(0);
      if (e.u === 'bw') w = 0; const z = s.filter(Boolean).pop(); return {slot, id, e, n:s.length, lo, hi, r, aim:z && z[1] === w ? Math.min(r, z[0]) : r, w, first, s, done:s.every(Boolean), feel:(c.feel || {})[slot], last:l};
    });
  }
  const count = d => { const P = plan(d); return [sum(P.map(p => p.s.filter(Boolean).length)), sum(P.map(p => p.n))]; };
  const mins = P => Math.max(5, Math.round((sum(P.map(p => p.n * (p.e.r + 38))) + 240) / 300) * 5);
  /** Reps per set you really got at today's weight: the average, and the worst set. */
  function got(p) { const all = p.s.filter(Boolean), at = all.filter(v => v[1] === p.w), g = (at.length ? at : all).map(v => v[0]); return g.length ? [Math.floor(sum(g) / g.length + 1e-9), Math.min(...g)] : [p.r, p.r]; }
  /** What to do next time, from how it felt: e = easy, g = good, h = too hard. */
  function next(p, f) {
    const {id, e, lo, hi} = p, w = p.w, j = step(id), [R, low] = got(p), typed = p.s.some(v => v && v[2]); if (e.neck) return {w, r:lo}; if (e.u === 'bw') return {w:0, r:clamp(f === 'e' ? R + 2 : f === 'h' ? R - (typed ? 0 : 1) : R + 1, 3, hi + 5)};
    if (typed && R <= lo - 3 && w > j) return {w:Math.max(j, Math.min(w - j, to(max1(R, w) / (1 + lo / 30), j))), r:lo, drop:1}; // way short of the range: this weight is too heavy
    const carry = (nw, more) => clamp(Math.round(30 * (max1(R, w || 1) / (nw || 1) - 1)) + more, lo, hi); // same strength, new weight
    const est = Math.floor(max1(R, w) / (1 + hi / 30) / j + 1e-6) * j, up = more => { const nw = Math.max(w + j, est); return {w:nw, r:carry(nw, more)}; }; // way more reps than asked: a bigger jump
    if (p.first && f === 'e' && low >= lo) { const n = Math.max(w + j, to(w * 1.3, j), est); return {w:n, r:lo}; } if (p.first && f === 'h') return {w:Math.max(0, Math.min(w - j, to(w * .8, j))), r:lo};
    if (f === 'h') return (S.hard[id] || 0) >= 1 && w > j ? {w:Math.max(j, Math.min(w - j, to(w * .9, j))), r:Math.max(lo, R), drop:1} : {w, r:clamp(R, lo, hi)};
    if (f === 'e' && low >= lo) return up(1);
    return low >= hi ? up(0) : {w, r:clamp(R + by(e), lo, hi)};
  }
  /** How today's page beats last time: more weight, or more reps at the same weight. */
  function beat(p) {
    const l = p.last; if (!l || !l.r || !l.r.length) return null; if (p.w > l.w) return {w:p.w - l.w}; const m = Math.floor(sum(l.r) / l.r.length + 1e-9); return !p.e.neck && p.w === l.w && p.r > m ? {r:p.r - m} : null;
  }
  function warm(p) { if (p.e.r < 120 || p.e.u === 'bw' || !p.w || p.first || p.s.some(Boolean)) return 0; const w = to(p.w * .5, step(p.id)); return w >= 10 ? w : 0; }

  /* ---------- finishing a page ---------- */
  const best = (id, s) => { let b = {e:0, w:0, r:0}; s.forEach(([r, w]) => { const e = L[id].u === 'bw' ? r : max1(r, w || 1); if (e > b.e) b = {e:Math.round(e * 10) / 10, w, r}; }); return b; };
  const moved = (id, s) => L[id].u === 'bw' ? 0 : sum(s.map(([r, w]) => r * w)) * (L[id].u === 'each' || L[id].u === 'side' ? 2 : 1) * (L[id].ps ? 2 : 1);
  /** "Too hard" without a typed number means about one rep short. A number you typed counts as it is. */
  const real = (s, f) => f === 'h' && !s.some(v => v[2]) ? s.map(([r, w]) => [Math.max(1, r - 1), w]) : s;
  const doneIn = rd => new Set(S.log.filter(l => l.rd === rd).map(l => l.d));
  /** The next page: the first one not done this week. A rest day you already trained past is skipped. */
  function after() {
    const did = doneIn(S.round), last = Math.max(-1, ...did); for (let i = 0; i < 7; i++) if (!did.has(i) && !(DAYS[i].rest && i < last)) return i; S.round++; return 0;
  }
  /** Rest happens by itself: two days after your last page, the rest page is done. */
  function rested() { const l = S.log[S.log.length - 1]; if (l && DAYS[S.next].rest && ago(l.t) >= 2) { finish(S.next); S.log[S.log.length - 1].t = iso(new Date(Date.parse(l.t + 'T12:00') + 864e5)); save(); } }
  /** A page you left at least half done wraps itself up the next day, under the day you did it. Nothing gets lost. */
  function wrap() {
    const out = []; for (const k of Object.keys(S.cur)) {
      const d = +k, c = S.cur[d], z = c && (c.t1 || c.t0) || 0, t = z > 1e12 ? iso(new Date(z)) : '', [a, b] = count(d); if (a < b / 2 || !a || !t || t === iso() || Date.now() - z < 288e5) continue;
      finish(d); const l = S.log[S.log.length - 1]; l.t = t; l.x.forEach(q => { if (S.last[q[0]]) S.last[q[0]].t = t; }); out.push({d, a, b, t});
    }
    if (out.length) { S.log.sort((x, y) => x.t < y.t ? -1 : x.t > y.t ? 1 : 0); save(); } return out;
  }
  function finish(d) {
    const D = DAYS[d], c = S.cur[d] || {s:{}}, P = plan(d), [a, b] = count(d), out = {d, a, b, vol:0, up:[], down:[], higher:0, of:0}, x = []; if (doneIn(S.round).has(d)) S.round++;
    P.forEach(p => {
      const s = p.s.filter(Boolean); if (!s.length) return; const {id, e} = p, f = p.feel || (p.done ? 'g' : ''), had = real(s, f);
      x.push([id, s, f]); out.vol += moved(id, had); const b0 = S.best[id], b1 = best(id, had); if (!b0 || b1.e > b0.e) S.best[id] = b1;
      if (!e.neck) { const n = f ? next(p, f) : {w:p.w, r:p.r}; if (f) { out.of++; if (n.w > p.w || (n.w === p.w && n.r > got(p)[0])) out.higher++; } if (e.u !== 'bw') { if (n.w > p.w) out.up.push({id, from:p.w, to:n.w}); else if (n.w < p.w) out.down.push({id, from:p.w, to:n.w}); S.w[id] = n.w; } S.tg[id] = n.r; S.hard[id] = f === 'h' && !n.drop ? (S.hard[id] || 0) + 1 : 0; }
      S.last[id] = {r:s.map(v => v[0]), w:s[s.length - 1][1], t:iso(), f};
    });
    if (d === DELTS) { const N = P.filter(p => p.e.neck); if (N.length && N.every(p => p.done && p.feel !== 'h') && ++S.nk.g >= 2) { S.nk = {i:nstep() + 1, g:0}; delete S.w.nfr; delete S.w.nba; } }
    const m = c.t0 ? Math.round((Date.now() - c.t0) / 6e4) : 0; S.log.push({d, t:iso(), a, b, rd:S.round, x, ...(m > 3 && m < 240 ? {m} : {}), ...(c.q ? {q:1} : {})}); delete S.cur[d];
    out.five = !D.rest && DAYS.every((q, i) => q.rest || doneIn(S.round).has(i)); S.next = after(); save(); return out;
  }

  /* ---------- is it working ---------- */
  const grow = () => 1 - Math.pow(1 - Math.min(1, lifted() / 80), 1.6), week = () => S.round, weight = () => S.bw.length ? S.bw[S.bw.length - 1][1] : null;
  const protein = () => { const w = weight(); return w ? Math.round(clamp(w * .8, 80, 200) / 5) * 5 : null; }, recent = n => S.log.filter(l => !DAYS[l.d].rest && ago(l.t) < n).length, weighDue = () => !S.bw.length || ago(S.bw[S.bw.length - 1][0]) >= 4;
  /** Share of a full week's sets each muscle has had in the last 7 days. Helpers count half. */
  function color() {
    const full = {}, got = {}; DAYS.forEach(D => D.x.forEach(([slot, n]) => { if (D.rest) return; const e = L[slot]; for (const m in e.m) full[m] = (full[m] || 0) + (easy() ? Math.min(2, n) : n) * e.m[m]; }));
    const eat = (id, n) => { for (const m in L[id].m) got[m] = (got[m] || 0) + n * L[id].m[m]; };
    S.log.filter(l => ago(l.t) < 7).forEach(l => l.x.forEach(([id, s]) => L[id] && eat(id, s.length))); for (const d in S.cur) for (const slot in S.cur[d].s) eat((S.cur[d].id || {})[slot] || used(slot), S.cur[d].s[slot].filter(Boolean).length);
    const out = {}; for (const m in full) out[m] = Math.min(1, (got[m] || 0) / (full[m] * .9)); return out;
  }
  /** Pounds a week, from a straight line through the last month of weigh-ins. */
  function trend(days = 28) {
    const p = S.bw.filter(b => ago(b[0]) <= days); if (p.length < 2) return null; const x = p.map(b => num(b[0])), y = p.map(b => b[1]), span = x[x.length - 1] - x[0]; if (span < 7) return null;
    const mx = sum(x) / x.length, my = sum(y) / y.length, v = sum(x.map(q => (q - mx) ** 2)); return {rate:sum(x.map((q, i) => (q - mx) * (y[i] - my))) / v * 7, span, now:y[y.length - 1]};
  }
  const history = id => S.log.flatMap(l => l.x.filter(q => q[0] === id).map(q => { const b = best(id, real(q[1], q[2])); return [l.t, b.e, b.w, b.r]; }));
  /** One verdict and one thing to fix. v: 2 good, 1 close, 0 fix it, -1 too soon. */
  function verdict() {
    const age = ago(S.log.length && S.log[0].t < S.t0 ? S.log[0].t : S.t0), r7 = recent(7), t = trend(), ids = [...new Set(S.log.flatMap(l => l.x.map(q => q[0])))].filter(id => L[id] && !L[id].neck);
    let up = 0, all = 0; ids.forEach(id => { const h = history(id); if (h.length < 2 || ago(h[h.length - 1][0]) > 21) return; const old = h.filter(q => ago(q[0]) > 21), now = h.filter(q => ago(q[0]) <= 21), base = old.length ? Math.max(...old.map(q => q[1])) : now[0][1]; all++; if (Math.max(...now.map(q => q[1])) > base + .05) up++; });
    const show = age < 6 ? (r7 ? 2 : -1) : r7 >= 4 ? 2 : r7 === 3 ? 1 : 0, strong = all < 3 ? -1 : up / all >= .4 ? 2 : up / all >= .2 ? 1 : 0, lo = t ? t.now * .001 : 0, hi = t ? t.now * .005 : 0, scale = !t || t.span < 10 ? -1 : t.rate < 0 ? 0 : t.rate < lo ? 1 : t.rate <= hi ? 2 : t.rate <= hi * 1.7 ? 1 : 0, fast = !!t && t.rate > hi;
    const k = [show, scale, strong], known = k.filter(v => v >= 0); return {show, scale, strong, fast, t, up, all, r7, age, lo, hi, say:age < 10 || known.length < 2 ? 'soon' : known.length === 3 && known.every(v => v === 2) ? 'yes' : show === 0 || known.filter(v => v === 0).length > 1 ? 'no' : 'almost', fix:show >= 0 && show < 2 ? 'show' : scale < 0 ? 'weigh' : scale < 2 ? fast ? 'less' : 'more' : strong >= 0 && strong < 2 ? 'push' : show < 0 ? 'show' : 'none'};
  }
  const LIKE = [[12000, 'an elephant'], [6000, 'a delivery van'], [4500, 'a pickup truck'], [3300, 'a hippo'], [2800, 'a small car'], [1100, 'a horse'], [900, 'a grand piano'], [650, 'a vending machine'], [400, 'a gorilla'], [250, 'a panda'], [70, 'a big dog'], [10, 'a house cat']];
  function like(v) { // the biggest thing it comes out close to a whole number of
    const q = LIKE.filter(l => v >= l[0] * .9 && v / l[0] < 12).map(l => { const n = Math.max(1, Math.round(v / l[0])); return [n, l[1], Math.abs(v / l[0] - n) / n]; }), c = q.find(l => l[2] < .11) || q.sort((x, y) => x[2] - y[2])[0]; return !c ? '' : c[0] < 2 ? c[1] : `${c[0]} ${c[1].replace(/^an? /, '')}s`;
  }
  return {iso, ago, num, load, save, set, parse, fresh, mine, plan, count, mins, next, got, beat, warm, finish, wrap, grow, week, color, trend, weight, weighDue, protein, recent, verdict, history, like, best, lifted, easy, rested, used, neck, cur, step, doneIn, get S() { return S; }};
})();
if (typeof module !== 'undefined') module.exports = Brain;
