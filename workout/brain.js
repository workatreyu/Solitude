/* The brain: what to lift, how heavy, and whether it is working. No drawing in here. */
'use strict';
const Brain = (() => {
  const KEY = 'workout-notebook', DELTS = 5;
  const iso = (t = new Date()) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  const num = s => Math.round(Date.parse(s + 'T12:00:00Z') / 864e5), ago = s => num(iso()) - num(s), back = n => { const t = new Date(); t.setDate(t.getDate() - n); return iso(t); };
  const sum = a => a.reduce((x, y) => x + y, 0), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fresh = () => ({v:2, name:'', lvl:'', me:{skin:1, hair:1, style:0, shirt:'#e8792b'}, t0:iso(), next:0, round:1, cur:{}, w:{}, last:{}, best:{}, swap:{}, free:0, nk:{g:0}, log:[], bw:[], hab:{}, set:{snd:1, loud:0, timer:1}});
  let S = fresh();

  /* ---------- saving ---------- */
  const obj = q => !!q && typeof q === 'object' && !Array.isArray(q);
  const ok1 = o => obj(o) && o.v === 1 && Array.isArray(o.log) && [o.tick, o.reps, o.w, o.last].every(obj) && o.next >= 0 && o.next < 7;
  const ok2 = o => obj(o) && o.v === 2 && Array.isArray(o.log) && Array.isArray(o.bw) && [o.cur, o.w, o.last, o.hab, o.me, o.set].every(obj) && Number.isInteger(o.next) && o.next >= 0 && o.next < 7;
  /** Brings a first-version notebook into this one without losing anything. */
  function upgrade(o) {
    const n = Object.assign(fresh(), {name:'Atreyu', lvl:'old', next:o.next}), N = v => Number(v) || 0;
    mine(n); for (const id in o.w) if (L[id] && N(o.w[id])) n.w[id] = N(o.w[id]);
    for (const id in o.last) { const l = o.last[id]; if (!L[id] || !l) continue; const w = N(l.w), r = (l.r || []).map(N).filter(Boolean); n.last[id] = {r, w}; if (r.length) n.best[id] = best(id, r.map(v => [v, w])); if (l.top && L[id].j && !L[id].neck && N(n.w[id]) <= w && w) n.w[id] = w + L[id].j; }
    let rd = 1; n.log = o.log.filter(l => l && DAYS[l.d]).map(l => { const e = {d:l.d, t:l.t, a:l.a, b:l.b, rd, x:[]}; if (l.d === 6) rd++; return e; }); n.round = rd; if (n.log.length) n.t0 = n.log[0].t;
    for (const d in o.tick) { const s = {}; for (const id in o.tick[d]) { if (!L[id]) continue; const r = (o.reps[d] || {})[id] || [], a = o.tick[d][id].map((t, i) => t ? [N(r[i]) || N(((n.last[id] || {}).r || [])[i]) || L[id].lo, n.w[id] || 0] : 0); if (a.some(Boolean)) s[id] = a; } if (Object.keys(s).length) n.cur[d] = {s}; }
    const nd = n.log.filter(l => l.d === DELTS).length; n.nk = {i:1 + Math.floor(nd / 2), g:nd % 2}; n.set.snd = o.mute ? 0 : 1; n.hello = 1; return n;
  }
  function load() {
    let o; try { o = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    if (ok2(o)) S = Object.assign(fresh(), o);
    else if (ok1(o)) { try { localStorage.setItem(KEY + '-v1', JSON.stringify(o)); } catch (e) {} S = upgrade(o); save(); }
    return S;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch (e) { return false; } }
  const parse = t => { let o; try { o = JSON.parse(t); } catch (e) {} return ok2(o) ? Object.assign(fresh(), o) : ok1(o) ? upgrade(o) : null; };
  const set = o => { S = o; save(); return S; };
  /** Atreyu's own starting weights. Everyone else finds theirs. */
  function mine(o) { for (const id in L) if (L[id].w) o.w[id] = L[id].w; }

  /* ---------- today's page ---------- */
  const lifted = () => S.log.filter(l => !DAYS[l.d].rest).length;
  const easy = () => S.lvl === 'new' && lifted() < 10; // two sets each while your body learns
  const used = slot => S.swap[slot] || (S.free && L[slot].free) || slot;
  /** Neck goes up one small step after 2 Delts pages where every neck set made the low number. New lifters start with no weight. */
  const nstep = () => Math.min(NECK.length - 1, S.nk.i ?? (S.lvl === 'new' ? 0 : 1)), neck = () => NECK[nstep()];
  const cur = d => S.cur[d] ??= {s:{}};
  const step = id => L[id].j || 5, to = (w, j) => Math.round(w / j) * j;
  /** The lifts on a page, with sets, reps and weight worked out. */
  function plan(d) {
    const D = DAYS[d], c = S.cur[d] || {s:{}}; if (D.rest && easy()) return [];
    const did = slot => (c.s[slot] || []).some(Boolean), list = c.q && D.q ? [...D.q, ...D.x.filter(([k]) => did(k) && !D.q.some(q => q[0] === k))] : D.x;
    return list.map(([slot, n]) => {
      const id = did(slot) && (c.id || {})[slot] || used(slot), e = L[id]; let {lo, hi} = e, w = S.w[id], first = false;
      if (e.neck) { const r = neck(); n = D.rest ? 2 : r[1]; lo = r[2]; hi = r[3]; w ??= r[0]; } else { if (easy()) n = Math.min(n, 2); if ((c.find || {})[slot]) first = true; if (e.u !== 'bw' && w === undefined) { first = true; w = S.lvl === 'new' ? e.b : to(e.b * 1.6, step(id)); } }
      const s = (c.s[slot] || []).slice(0, Math.max(n, (c.s[slot] || []).length)); while (s.length < n) s.push(0);
      return {slot, id, e, n:Math.max(n, s.length), lo, hi, w:e.u === 'bw' ? 0 : w, first, s, done:s.every(Boolean), last:S.last[id]};
    });
  }
  const count = d => { const P = plan(d); return [sum(P.map(p => p.s.filter(Boolean).length)), sum(P.map(p => p.n))]; };
  const mins = P => Math.max(5, Math.round((sum(P.map(p => p.n * (p.e.r + 38))) + 240) / 300) * 5);
  const max1 = (r, w) => w * (1 + r / 30);
  /** Reps to expect on set i. Used as the one-tap answer. */
  function guess(p, i) {
    const now = p.s.filter(Boolean), l = p.last; if (l && l.r.length) { const r = l.r[i] ?? l.r[l.r.length - 1]; if (!p.w || !l.w || l.w === p.w) return r; return clamp(Math.round(30 * (max1(r, l.w) / p.w - 1)), p.lo, p.hi); }
    if (!now.length) return p.lo; const [r, w] = now[now.length - 1]; return w === p.w || !w || !p.w ? r : clamp(Math.round(30 * (max1(r, w) / p.w - 1)), p.lo, p.hi);
  }
  /** A better weight for the next set, or null when this one is fine. */
  function adjust(p, reps, w) {
    if (p.e.u === 'bw' || p.e.neck || !w) return null; const j = step(p.id); if (reps >= p.lo && reps <= p.hi + (p.first ? 0 : 2)) return null;
    let n = to(max1(reps, w) / (1 + (reps < p.lo ? p.lo + 1 : (p.lo + p.hi) / 2) / 30), j); n = reps < p.lo ? Math.min(n, w - j) : clamp(n, w + j, Math.max(w + j, to(w * 1.6, j)));
    return n > 0 && n !== w ? n : null;
  }
  function warm(p) { if (!p.e.wu || !p.w || p.s.some(Boolean)) return null; const j = step(p.id), a = to(p.w * .5, j), b = to(p.w * .75, j); return a <= 0 ? null : b > a && b < p.w ? [[10, a], [4, b]] : [[10, a]]; }
  function plates(id, w) { // what to load on each side
    const k = {rdl:45, leg:0, calf:0}[id]; if (k === undefined || w < k) return ''; let s = (w - k) / 2; const out = []; for (const p of [45, 35, 25, 10, 5, 2.5]) while (s >= p && out.length < 9) { out.push(p); s -= p; }
    if (!out.length) return k ? 'Just the bar' : ''; const g = []; out.forEach(p => { const l = g[g.length - 1]; l && l[0] === p ? l[1]++ : g.push([p, 1]); }); return `${k ? 'Bar plus ' : ''}${g.map(([p, n]) => n > 1 ? `${n} × ${p}` : p).join(' + ')} on each side`;
  }

  /* ---------- finishing a page ---------- */
  const best = (id, s) => { let b = {e:0, w:0, r:0}; s.forEach(([r, w]) => { const e = L[id].u === 'bw' ? r : max1(r, w || 1); if (e > b.e) b = {e:Math.round(e * 10) / 10, w, r}; }); return b; };
  const moved = (id, s) => L[id].u === 'bw' ? 0 : sum(s.map(([r, w]) => r * w)) * (L[id].u === 'each' || L[id].u === 'side' ? 2 : 1) * (L[id].ps ? 2 : 1);
  const doneIn = rd => new Set(S.log.filter(l => l.rd === rd).map(l => l.d));
  function after(d) { // the next page to do
    const did = doneIn(S.round); for (let i = d + 1; i < 7; i++) if (!did.has(i) && !(DAYS[i].rest && [...did].some(j => j > i))) return i; for (let i = 0; i < d; i++) if (!did.has(i) && !DAYS[i].rest) return i; S.round++; return 0;
  }
  function finish(d) {
    const D = DAYS[d], c = S.cur[d] || {s:{}}, P = plan(d), [a, b] = count(d), out = {d, a, b, vol:0, pr:[], up:[], down:[], first:[]}; if (doneIn(S.round).has(d)) S.round++;
    const x = []; P.forEach(p => {
      const s = p.s.filter(Boolean); if (!s.length) return; const {id, e} = p, w = Math.max(...s.map(v => v[1])), r = s.map(v => v[0]), old = S.last[id], b0 = S.best[id], b1 = best(id, s);
      x.push([id, s]); out.vol += moved(id, s); if (!e.neck) { if (!b0) out.first.push(id); else if (b1.e > b0.e + .05) out.pr.push({id, w:b1.w, r:b1.r, from:b0}); if (!b0 || b1.e > b0.e) S.best[id] = b1; }
      const top = s.length >= p.n && s.every(v => v[0] >= p.hi && v[1] >= w), better = !old || !old.r.length || w > old.w || sum(r) > sum(old.r) || s.length !== old.r.length; let miss = better ? 0 : (old.miss || 0) + 1;
      if (!e.neck && e.j) { const felt = (c.felt || {})[p.slot]; let n = w; if (top && felt !== 0) { n = w + e.j; out.up.push({id, from:w, to:n}); miss = 0; } else if (miss >= 3) { n = Math.max(e.j, to(w * .9, e.j)); if (n < w) out.down.push({id, from:w, to:n}); miss = 0; } S.w[id] = n; }
      S.last[id] = {r, w, t:iso(), top, miss};
    });
    const m = c.t0 ? Math.round((Date.now() - c.t0) / 6e4) : 0; S.log.push({d, t:iso(), a, b, rd:S.round, x, ...(m > 3 && m < 240 ? {m} : {}), ...(c.q ? {q:1} : {}), ...(out.pr.length ? {pr:out.pr.length} : {})}); delete S.cur[d];
    if (d === DELTS) { const N = P.filter(p => p.e.neck); if (N.length && N.every(p => p.done && p.s.every(v => v[0] >= p.lo)) && ++S.nk.g >= 2) { S.nk = {i:nstep() + 1, g:0}; delete S.w.nfr; delete S.w.nba; } } // a typed neck weight only lasts until the next step
    out.five = !D.rest && DAYS.every((q, i) => q.rest || doneIn(S.round).has(i)); S.next = after(d); out.m = m; const k = b ? a / b : 1; out.grade = D.rest ? 'A' : k >= .99 ? out.pr.length || out.up.length ? 'A+' : 'A' : k >= .75 ? 'B' : k >= .45 ? 'C' : 'D'; save(); return out;
  }

  /* ---------- how big is he getting ---------- */
  function grow() { const p = Math.min(1, (lifted() + sum(Object.values(S.hab).map(h => (h[0] ? .15 : 0) + (h[1] ? .15 : 0)))) / 90); return 1 - Math.pow(1 - p, 1.6); }
  const week = () => S.round;
  /** Share of a full week's sets each muscle has had this round. Helpers count half. */
  function color(rd = S.round) {
    const full = {}, got = {}; DAYS.forEach((D, d) => D.x.forEach(([slot, n]) => { const e = L[slot]; if (D.rest) return; for (const m in e.m) full[m] = (full[m] || 0) + (easy() ? Math.min(2, n) : n) * e.m[m]; }));
    const eat = (id, n) => { for (const m in L[id].m) got[m] = (got[m] || 0) + n * L[id].m[m]; };
    S.log.filter(l => l.rd === rd).forEach(l => l.x.forEach(([id, s]) => L[id] && eat(id, s.length))); if (rd === S.round) for (const d in S.cur) for (const slot in S.cur[d].s) eat((S.cur[d].id || {})[slot] || used(slot), S.cur[d].s[slot].filter(Boolean).length);
    const out = {}; for (const m in full) out[m] = Math.min(1, (got[m] || 0) / (full[m] * .92)); return out;
  }
  /** Pounds a week, from a straight line through the last month of weigh-ins. */
  function trend(days = 28) {
    const p = S.bw.filter(b => ago(b[0]) <= days); if (p.length < 2) return null; const x = p.map(b => num(b[0])), y = p.map(b => b[1]), span = x[x.length - 1] - x[0]; if (span < 7) return null;
    const mx = sum(x) / x.length, my = sum(y) / y.length, v = sum(x.map(q => (q - mx) ** 2)); return {rate:sum(x.map((q, i) => (q - mx) * (y[i] - my))) / v * 7, span, now:y[y.length - 1], n:p.length};
  }
  const weight = () => S.bw.length ? S.bw[S.bw.length - 1][1] : null;
  const protein = () => { const w = weight(); return w ? Math.round(clamp(w * .8, 80, 200) / 5) * 5 : null; };
  const recent = n => S.log.filter(l => !DAYS[l.d].rest && ago(l.t) < n).length;
  function lights() { // 2 good, 1 close, 0 fix it, -1 too soon
    const age = ago(S.log.length && S.log[0].t < S.t0 ? S.log[0].t : S.t0), out = {}, r7 = recent(7);
    out.show = age < 6 ? (r7 ? 2 : -1) : r7 >= 4 ? 2 : r7 === 3 ? 1 : 0;
    const hist = {}; S.log.forEach(l => l.x.forEach(([id, s]) => { if (L[id] && !L[id].neck) (hist[id] ??= []).push([l.t, best(id, s).e]); }));
    let up = 0, all = 0; for (const id in hist) { const h = hist[id], n = h.filter(q => ago(q[0]) <= 21); if (h.length < 2 || !n.length) continue; const old = h.slice(0, -1).map(q => q[1]); all++; if (Math.max(...n.map(q => q[1])) > (h.length > n.length ? Math.max(...h.slice(0, h.length - n.length).map(q => q[1])) : old[0]) + .05) up++; }
    out.up = up; out.all = all; out.strong = all < 3 ? -1 : up / all >= .4 ? 2 : up / all >= .2 ? 1 : 0;
    const t = trend(); out.t = t; const lo = t ? t.now * .001 : 0, hi = t ? t.now * .005 : 0; out.scale = !t || t.span < 10 ? -1 : t.rate < 0 ? 0 : t.rate < lo ? 1 : t.rate <= hi ? 2 : t.rate <= hi * 1.7 ? 1 : 0; out.fast = t && t.rate > hi;
    let p = 0, z = 0; for (let i = 0; i < 7; i++) { const h = S.hab[back(i)]; if (h && h[0]) p++; if (h && h[1]) z++; } out.p = p; out.z = z; out.food = age < 3 ? -1 : Math.min(p, z) >= 5 ? 2 : Math.min(p, z) >= 3 ? 1 : 0; out.age = age; out.r7 = r7;
    const L4 = [out.show, out.food, out.scale, out.strong], known = L4.filter(v => v >= 0), bad = known.filter(v => v === 0).length;
    out.say = age < 10 || known.length < 3 ? 'soon' : known.every(v => v === 2) ? 'yes' : bad >= 2 || out.show === 0 ? 'no' : 'almost';
    out.fix = out.show === 0 || out.show === 1 ? 'show' : p < 5 && out.food >= 0 && out.food < 2 && p <= z ? 'eat' : out.food >= 0 && out.food < 2 ? 'sleep' : out.scale === -1 ? 'weigh' : out.scale < 2 ? (out.fast ? 'less' : 'more') : out.strong >= 0 && out.strong < 2 ? 'push' : out.show === -1 ? 'show' : 'none';
    return out;
  }
  /** Every time a lift was done: [date, best estimate, weight, reps]. */
  const history = id => S.log.flatMap(l => l.x.filter(q => q[0] === id).map(q => { const b = best(id, q[1]); return [l.t, b.e, b.w, b.r, q[1]]; }));
  const LIKE = [[12000, 'an elephant'], [6000, 'a delivery van'], [4500, 'a pickup truck'], [3300, 'a hippo'], [2800, 'a small car'], [1100, 'a horse'], [900, 'a grand piano'], [650, 'a vending machine'], [400, 'a gorilla'], [250, 'a panda'], [70, 'a big dog'], [10, 'a house cat']];
  function like(v) { // the biggest thing it comes out close to a whole number of
    const q = LIKE.filter(l => v >= l[0] * .9 && v / l[0] < 12).map(l => { const n = Math.max(1, Math.round(v / l[0])); return [n, l[1], Math.abs(v / l[0] - n) / n]; }), c = q.find(l => l[2] < .11) || q.sort((x, y) => x[2] - y[2])[0]; if (!c) return '';
    return c[0] < 2 ? c[1] : `${c[0]} ${c[1].replace(/^an? /, '')}s`;
  }
  return {iso, ago, back, num, load, save, set, parse, fresh, mine, plan, count, mins, guess, adjust, warm, plates, finish, grow, week, color, trend, weight, protein, recent, lights, history, like, best, moved, lifted, easy, used, neck, cur, step, doneIn, max1, get S() { return S; }};
})();
if (typeof module !== 'undefined') module.exports = Brain;
