/* The notebook itself: every page, every tap. */
'use strict';
const COVER = -1, BIG = 7, CHARTS = 8, G101 = 9, NOTES = 10, HELLO = -2, URL_ = 'https://workatreyu.github.io/Solitude/workout/';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[c]));
const stage = $('#stage'), pop = $('#pop'), today = Brain.iso;
let S = Brain.load(), page = S.name ? COVER : HELLO, hi = {}, pick = {}, fresh = null, undo = null, toastT, charted = null;
const still = matchMedia('(prefers-reduced-motion: reduce)'), alone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1), droid = /Android/.test(navigator.userAgent);
Snd.use(() => S.set); Object.assign(Art.me, S.me);
const nice = (t, o = {month:'short', day:'numeric'}) => new Date(t + 'T12:00').toLocaleDateString('en-US', o);
const lb = v => String(Math.round(v * 10) / 10), per = {lb:'lb', each:'lb each', side:'lb a side', bw:''}, ARR = '<i class="ar" role="img" aria-label="to"></i>', clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const save = () => { if (!Brain.save()) toast('Couldn’t save. This phone’s storage may be full.'); stale(); };
const hab = () => S.hab[today()] ??= [0, 0];

/* ---------- drawings inside pages ---------- */
const A = (w, h, ...k) => `<i class="art" style="width:${w}px;height:${h}px" data-k="${esc(JSON.stringify([w, h, ...k]))}"></i>`;
const PAINT = {
  word:(x, w, h, t, col, size, mid) => { let s = size; const m = Art.measure(t, 1); if (m * s > w - 6) s = (w - 6) / m; Art.wax(x, w, h, o => Art.letters(o, t, mid ? (w - m * s) / 2 : 3, h * .74, s, col === '*' ? Art.WAX : col, t.length + 2), .2); },
  dood:(x, w, h, k) => Art.wax(x, w, h, o => { o.scale(w / (k === 'egg' || k === 'moon' || k === 'scale' ? 60 : 92), w / (k === 'egg' || k === 'moon' || k === 'scale' ? 60 : 92)); Scene.DOOD[k](o); }, .15),
  stick:(x, w, h, k) => { x.save(); x.shadowColor = '#0004'; x.shadowBlur = 4; x.shadowOffsetY = 1.5; Art.wax(x, w, h, o => { o.scale(w / 60, w / 60); Scene.STICK[k](o); }, .1); x.restore(); },
  fill:(x, w, h, col, seed = 1) => Art.wax(x, w, h, o => { const r = Art.rnd(seed * 13), j = () => (r() - .5) * 4; o.beginPath(); o.moveTo(6 + j(), 5 + j()); o.quadraticCurveTo(w / 2, 3 + j(), w - 6 + j(), 5 + j()); o.quadraticCurveTo(w - 3 + j(), h / 2, w - 6 + j(), h - 6 + j()); o.quadraticCurveTo(w / 2, h - 3 + j(), 6 + j(), h - 6 + j()); o.quadraticCurveTo(3 + j(), h / 2, 6 + j(), 5 + j()); o.fillStyle = col; o.fill(); Art.stroke(o, col, 7); o.globalAlpha = .1; Art.scribble(o, 0, 0, w, h, -.5, 13, 5, '#fff', 1, r); o.globalAlpha = 1; }, .06),
  fig:(x, w, h, id, t) => Art.wax(x, w, h, o => { o.scale(w / 100, h / 100); Art.figure(o, FIG[id], t ?? 0, 1, Art.pal()); }, .15),
  body:(x, w, h, back, lv) => { x.save(); x.scale(w / 200, h / 400); Scene.paper(x); x.restore(); Art.wax(x, w, h, o => { o.scale(w / 200, h / 400); Scene.body(o, back, lv, Art.pal()); }, .15); },
  guy:(x, w, h, g) => Art.wax(x, w, h, o => Scene.hero(o, w / 2, h - 7, (h - 12) / 236, g, 0, Art.pal(), 1, 0, null, true), .17),
  chart:(x, w, h, pts, col, unit) => chart(x, w, h, pts, col, unit)
};
/** Fill in every drawing on a page. Finished drawings are kept, so a tap never makes the page flicker. */
function hydrate(el) {
  const n = {}; $$('.art[data-k]', el).forEach(i => {
    const [w, h, kind, ...a] = JSON.parse(i.dataset.k), base = i.dataset.k + (/fig|guy|body|dood/.test(kind) ? JSON.stringify(S.me) : ''), at = n[base] = (n[base] || 0) + 1, k = base + '#' + at; let c = el._art.get(k);
    if (!c) { c = document.createElement('canvas'); const x = Art.fit(c, w, h), one = at > 1 && el._art.get(base + '#1'); if (one) x.drawImage(one, 0, 0, w, h); else PAINT[kind](x, w, h, ...a); el._art.set(k, c); } i.append(c);
  });
}
const wide = () => stage.clientWidth - (innerWidth < 360 ? 62 : 66); // room for writing on a page
function chart(x, w, h, pts, col, unit) { // pts = [[day number, value], ...]
  const L = 40, B = 26, T = 14, R = 14, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); let a = Math.min(...ys), b = Math.max(...ys); const pad = Math.max((b - a) * .18, unit === 'reps' ? 1 : 2); a -= pad; b += pad; const x0 = Math.min(...xs), x1 = Math.max(...xs, x0 + 7);
  const X = v => L + (v - x0) / (x1 - x0) * (w - L - R), Y = v => T + (b - v) / (b - a) * (h - T - B); x.font = '16px Hand'; x.fillStyle = '#5f606b'; x.textAlign = 'right'; x.textBaseline = 'middle';
  const st = [1, 2, 5, 10, 20, 50, 100, 200].find(s => (b - a) / s <= 4) || 500; for (let v = Math.ceil(a / st) * st; v <= b; v += st) { x.globalAlpha = .3; x.beginPath(); x.moveTo(L, Y(v)); x.lineTo(w - R, Y(v)); x.strokeStyle = '#8fa3c0'; x.lineWidth = 1; x.stroke(); x.globalAlpha = 1; x.fillText(v, L - 7, Y(v)); }
  x.textBaseline = 'alphabetic'; x.textAlign = 'left'; const D = n => new Date(n * 864e5).toLocaleDateString('en-US', {month:'short', day:'numeric', timeZone:'UTC'}); x.fillText(D(x0), L, h - 6); x.textAlign = 'right'; if (Math.max(...xs) > x0) x.fillText(D(Math.max(...xs)), X(Math.max(...xs)) + 8, h - 6);
  Art.wax(x, w, h, o => { if (pts.length > 1) { Art.poly(o, pts.map(p => [X(p[0]), Y(p[1])])); Art.stroke(o, col, 4.6); } pts.forEach((p, i) => { o.beginPath(); o.arc(X(p[0]), Y(p[1]), i === pts.length - 1 ? 6.5 : 4.4, 0, 7); o.fillStyle = col; o.fill(); }); }, .12);
  const l = pts[pts.length - 1]; x.font = '20px Marker'; x.fillStyle = '#1f2f63'; x.textAlign = X(l[0]) > w - 60 ? 'right' : 'center'; x.fillText(lb(l[1]), X(l[0]) + (X(l[0]) > w - 60 ? 8 : 0), Math.max(18, Y(l[1]) - 13));
}

/* ---------- the pages ---------- */
const big = (label, go, col, sub = '', w) => `<button class="cray" ${go}>${A(w || wide(), 64, 'fill', col)}<span>${label}${sub ? `<small>${sub}</small>` : ''}</span></button>`;
const VIEW = p => p === HELLO ? hello() : p === COVER ? cover() : p < 7 ? DAYS[p].rest ? rest(p) : day(p) : p === BIG ? check() : p === CHARTS ? charts() : p === G101 ? lessons() : notes();
function make(p) { const el = document.createElement('section'); el.className = `sheet${p < 0 ? ' cover' : ''}`; el.dataset.p = p; el._art = new Map(); fill(el); return el; }
function fill(el) {
  const p = +el.dataset.p, sc = el.firstElementChild, y = sc ? sc.scrollTop : 0, D = DAYS[p]; const f = document.activeElement, key = f && el.contains(f) ? f.dataset.set !== undefined ? `[data-set="${f.dataset.set}"]` : f.dataset.do ? `[data-do="${f.dataset.do}"]${f.dataset.v !== undefined ? `[data-v="${f.dataset.v}"]` : ''}` : '' : '';
  if (D) { el.style.setProperty('--k', D.k); el.style.setProperty('--c', D.c); } else el.style.setProperty('--k', '#2470c4');
  el.innerHTML = `<div class="scroll"><div class="pg${p < 0 ? '' : ' lined'}">${VIEW(p)}</div></div>`; hydrate(el); el.firstElementChild.scrollTop = y;
  if (p < 0) scene(el); mid(el); if (key) { const q = $(key, el); if (q) q.focus({preventScroll:true}); }
}
const mid = el => { const n = $('.nl', el), at = n && ($('.at', n) || $('.in', n)); if (at) n.scrollLeft = at.offsetLeft - n.clientWidth / 2 + 23; };
const pool = new Map(); let poolT;
function near(dir) { const p = page + dir; if (page === HELLO || p < COVER || p > NOTES) return null; const e = pool.get(p); if (e && !e._old) { pool.delete(p); return e; } return make(p); }
function stale() { pool.forEach(e => e._old = true); clearTimeout(poolT); poolT = setTimeout(stock, 700); }
function stock() { if (Turn.busy || document.hidden) return; [1, -1].forEach(d => { const p = page + d; if (page === HELLO || p < COVER || p > NOTES) return; const e = pool.get(p); if (!e || e._old) pool.set(p, make(p)); }); pool.forEach((e, p) => { if (Math.abs(p - page) > 1) pool.delete(p); }); }
const draw = () => { fill(Turn.now); tabs(); };
function go(p) { if (p === page && !Turn.busy) return; Turn.finish(); if (p === page) return; const dir = p > page ? 1 : -1, e = Math.abs(p - page) === 1 && page !== HELLO ? near(dir) : make(p); Turn.go(e, dir, Math.abs(p - page) - 1); }
function arrived(p) { page = p; pick = {}; fresh = null; tabs(); stale(); setRest(); if (page === COVER) setTimeout(() => page === COVER && !Turn.busy && press(), 420); }
const STAR = '<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M15 2.5L18.8 11L28 12L21 18.2L23 27.4L15 22.6L7 27.4L9 18.2L2 12L11.2 11Z" fill="#f2b705" stroke="#a87400" stroke-width="1.8" stroke-linejoin="round"/></svg>', BOOK = '<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M6 4H24V26H6Z" fill="#d8402f" stroke="#7f2016" stroke-width="2" stroke-linejoin="round"/><path d="M10 10H20M10 14H17" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>';
function tabs() {
  if (page === HELLO) { $('#tabs').innerHTML = ''; return; } const did = Brain.doneIn(S.round), T = (p, c, ic, n, l, cls = '') => `<button class="tab${cls}" style="--c:${c}" data-go="${p}" aria-label="${l}" ${page === p || (p === BIG && page > BIG) ? 'aria-current="page"' : ''}>${ic}${n}</button>`;
  $('#tabs').innerHTML = T(COVER, '#e9e2cd', BOOK, 'Cover', 'Cover') + DAYS.map((D, i) => T(i, D.c, `<b>${i + 1}</b>`, D.n, `Day ${i + 1}, ${D.n}${S.next === i ? ', next up' : did.has(i) ? ', done' : ''}`, S.next === i ? ' nx' : did.has(i) ? ' ok' : '')).join('') + T(BIG, '#fff3b8', STAR, 'Big?', 'Am I getting big?');
}

/* first page: whose notebook is it */
const SHIRTS = ['#e8792b', '#d8402f', '#2470c4', '#2f8a3c', '#7a3fb5', '#d13b83', '#3b3f4a'], STYLES = ['Short', 'Curly', 'Long', 'Bun', 'Bald'];
let me = {name:'', lvl:''};
const guy = () => { const row = (k, cols) => `<div class="sw">${cols.map((c, i) => `<button data-do="me" data-v="${k}|${k === 'shirt' ? c : i}" style="background:${c}" aria-label="${k} color ${i + 1}" aria-pressed="${S.me[k] === (k === 'shirt' ? c : i)}"></button>`).join('')}</div>`; return `<div class="two" style="align-items:center">${A(132, 176, 'guy', .3)}<div class="chips" style="flex:1">${STYLES.map((s, i) => `<button class="chip" data-do="me" data-v="style|${i}" aria-pressed="${S.me.style === i}">${s}</button>`).join('')}</div></div>${row('skin', Art.SKINS)}${row('hair', Art.HAIRS)}${row('shirt', SHIRTS)}`; };
function hello() {
  const w = stage.clientWidth - 44; return `<div style="padding:16px 4px 20px 8px">${A(w, 64, 'word', 'Gym 101', '*', 62, 1)}<p class="dim" style="text-align:center;margin:-2px 0 6px">by Atreyu</p>
  ${!alone && (iOS || droid) ? `<div class="note"><b class="mk">First, put it on your phone.</b><br>${iOS ? 'In Safari, open the Share menu, then tap “Add to Home Screen.”' : 'Open the browser menu, then tap “Add to Home screen.”'} Open it from there. It works with no signal, and your notebook stays in the icon.</div>` : ''}
  <h2 class="h" style="margin-top:14px">This notebook belongs to</h2><input class="fld" id="nm" maxlength="16" autocomplete="given-name" autocapitalize="words" enterkeyhint="done" placeholder="your name" aria-label="Your name" value="${esc(me.name)}">
  <h2 class="h">Lifted before?</h2><div class="chips"><button class="chip" data-do="lvl" data-v="new" aria-pressed="${me.lvl === 'new'}">I’m new to this</button><button class="chip" data-do="lvl" data-v="old" aria-pressed="${me.lvl === 'old'}">Yeah, 6 months or more</button></div>
  <h2 class="h">Color yourself in</h2>${guy()}
  <div style="margin-top:20px">${big('Open my notebook', 'data-do="start"', '#2f8a3c', '', w)}</div><p class="sm dim" style="margin-top:12px">Hurt, sick, pregnant or got a condition? Ask a doctor before you start. Sharp pain means stop.</p></div>`;
}

/* cover */
const poss = n => n + (/s$/i.test(n) ? '’' : '’s');
function coverBox() { const W = stage.clientWidth, H = Math.max(270, Math.min(560, stage.clientHeight - 268)), a = poss(S.name), s = Math.min(74, (W - 52) / Art.measure(a, 1)), s2 = Math.min(66, (W - 52) / Art.measure('Workouts', 1)); return {W, H, a, s, s2, y1:16 + s * .78, y2:16 + s * .84 + s2 * .92}; }
function cover() {
  const h = hab(), n = S.next, D = DAYS[n], [a, b] = Brain.count(n), off = S.log.length ? Brain.ago(S.log[S.log.length - 1].t) : 0, pro = Brain.protein(), bw = S.bw.find(q => q[0] === today()), B = coverBox(), w = stage.clientWidth - 34, start = a > 0;
  const T = (k, on, art, label) => `<button class="tday" data-do="${k}" aria-pressed="${!!on}">${A(38, 38, 'dood', art)}<span>${label}</span></button>`;
  return `<div class="scene" data-do="press" style="height:${B.H}px" role="img" aria-label="${esc(poss(S.name))} Workouts. A crayon drawing of you that gets bigger as you do."><canvas></canvas><canvas></canvas></div>
  <p class="dim" style="display:flex;justify-content:space-between;font-size:18px;padding:2px 3px 0"><span>Week ${Brain.week()} · ${Brain.lifted()} workout${Brain.lifted() === 1 ? '' : 's'}</span><span>Gym 101 by Atreyu</span></p>
  <div class="today">${T('eat', h[0], 'egg', pro ? `Ate ${pro} g protein` : 'Ate my protein')}${T('slept', h[1], 'moon', 'Slept 7+ hours')}${T('weigh', bw, 'scale', bw ? `${lb(bw[1])} lb` : 'Weigh in')}</div>
  ${big(start ? `Back to Day ${n + 1}: ${D.n}` : `Open to Day ${n + 1}: ${D.n}`, `data-go="${n}"`, D.k, start ? `${a} of ${b} sets done` : D.rest ? 'You grow today' : off >= 3 ? `${off} days off. Pick up right here` : `About ${Brain.mins(Brain.plan(n))} minutes`, w)}
  ${off >= 3 && !D.rest && !start && !(S.cur[n] || {}).q ? `<button class="lnk" style="align-self:center" data-do="quick">No time? Do the 30-minute version</button>` : ''}
  <div class="links"><button class="lnk" data-go="${G101}">Gym 101</button><button class="lnk" data-do="share">Send to a friend</button><button class="lnk" data-go="${NOTES}">Notes</button></div>`;
}
let hero = null;
function scene(el) {
  const s = $('.scene', el); if (!s) return; const [c1, c2] = $$('canvas', s), B = coverBox(), k = [B.W, B.H, B.a].join(), C = Art.pal(), g = Brain.grow();
  let pos; const x = Art.fit(c1, B.W, B.H); Art.wax(x, B.W, B.H, o => { pos = Scene.cover(o, B.W, B.H, g, 0, Brain.week(), B.y2 + 6, B.H, C); }, .2); if (g < .93) Scene.goal(x, B.W, B.H, pos.X, pos.G, pos.S, 0);
  Art.wax(x, B.W, B.H, o => { const m = Art.measure(B.a, B.s), m2 = Art.measure('Workouts', B.s2); Art.letters(o, B.a, (B.W - m) / 2 + 6, B.y1, B.s, Art.WAX, 3); Art.letters(o, 'Workouts', (B.W - m2) / 2 + 6, B.y2, B.s2, [...Art.WAX.slice(3), ...Art.WAX.slice(0, 3)], 5); }, .15);
  el._hero = {c:c2, B, pos, C, g, reps:0}; lift(el._hero, 0);
}
function lift(H, up) { const x = Art.fit(H.c, H.B.W, H.B.H); Art.wax(x, H.B.W, H.B.H, o => Scene.hero(o, H.pos.X, H.pos.G, H.pos.S, H.g, up, H.C, Brain.week()), .17, true); }
function press(loud) {
  const H = Turn.now && Turn.now._hero; if (!H || H.on) return; H.on = true; const t0 = performance.now(); let last = -1; if (loud) Snd.clank(.5);
  const step = t => { if (!H.c.isConnected || Turn.busy) { H.on = false; return; } const k = (t - t0) / 1000, f = Math.floor(k * 14); if (f !== last) { last = f; const e = v => v < .5 ? 2 * v * v : 1 - 2 * (1 - v) * (1 - v); lift(H, still.matches ? 0 : k < .75 ? e(k / .75) : k < 1 ? 1 : k < 1.9 ? 1 - e((k - 1) / .9) : 0); } if (k < 1.95) requestAnimationFrame(step); else { H.on = false; if (loud) Snd.clank(1); } };
  requestAnimationFrame(step);
}

/* a lifting page */
const cur = d => { const c = Brain.cur(d); c.s ??= {}; return c; };
function openSlot(d, P) { if (hi[d] === 0) return null; const p = P.find(q => q.slot === hi[d]); return p ? p.slot : (P.find(q => !q.done) || {}).slot; }
function day(d) {
  const D = DAYS[d], P = Brain.plan(d), c = S.cur[d] || {s:{}}, [a, b] = Brain.count(d), at = openSlot(d, P), W = wide();
  return `<div class="top"><div>${A(W - 98, 66, 'word', D.n, D.k, 60)}<p class="sub">${D.t}<br>Day ${d + 1} · ${a ? `${a} of ${b} sets done` : `about ${Brain.mins(P)} minutes`}</p></div>${A(92, 84, 'dood', D.art)}</div>
  <div class="opts"><button class="chip" data-do="short" aria-pressed="${!!c.q}">Short on time</button><button class="chip" data-do="free" aria-pressed="${!!S.free}">No machines</button></div>
  ${P.map((p, i) => p.slot === at ? card(d, p, i, P) : `<button class="li${p.done ? ' ok' : ''}" data-do="open" data-v="${p.slot}"><b>${i + 1}</b><span><em>${p.e.n}</em><small>${p.e.u === 'bw' ? '' : p.first && !p.s.some(Boolean) ? 'find your weight · ' : `${p.w ? `${lb(p.w)} ${per[p.e.u]}` : 'no weight'} · `}${p.n} × ${p.lo}–${p.hi}</small></span><span class="mini">${p.s.map(s => `<i class="${s ? 'on wx' : ''}"></i>`).join('')}</span></button>`).join('')}
  <div class="end">${big(a >= b ? 'Finish and pick a sticker' : a ? 'Finish early' : 'Finish', 'data-do="finish"', a >= b ? '#2f8a3c' : D.k, a && a < b ? `${b - a} sets left` : '')}
  ${a ? '<button class="lnk" data-do="reset">Reset this page</button>' : ''}</div>`;
}
const OUT = ['M5 7L55 4L57 51L4 53Z', 'M4 4L56 6L54 53L6 51Z', 'M6 5L54 5L57 50L3 52Z', 'M4 6L55 5L55 52L5 51Z'], ZIG = ['M7 14L20 7L8 27L36 8L9 42L51 9L12 50L54 19L26 50L54 33L40 50L53 46', 'M9 8L8 20L24 8L8 36L41 8L10 49L53 10L25 49L54 24L38 50L54 38L51 49', 'M6 11L16 7L7 25L32 8L8 41L49 8L13 49L54 17L28 49L53 31L42 49L54 43'];
function card(d, p, i, P) {
  const {e, id, s, n, lo, hi:top} = p, c = S.cur[d] || {s:{}}, next = s.findIndex(v => !v), pk = pick[d], sel = pk && pk.slot === p.slot && s[pk.i] ? pk.i : -1, ln = p.last, how = pick.how === p.slot || (pick.how === undefined && S.lvl === 'new' && !(ln && ln.r.length) && !s.some(Boolean)), wu = Brain.warm(p), at = sel >= 0 ? s[sel][0] : next >= 0 ? Brain.guess(p, next) : 0, pl = p.w ? Brain.plates(id, p.w) : '';
  const swaps = [...new Set([p.slot, L[p.slot].free, ...(L[p.slot].alt || []), ...(e.alt || [])])].filter(q => q && q !== id), U = per[e.u], up = id === p.slot ? '' : ` <small class="dim" style="font-size:16px">(swap)</small>`;
  let msg = ''; const t = c.tip && c.tip.slot === p.slot ? c.tip : null;
  if (next < 0) {
    const tops = s.every(v => v[0] >= top), W = Math.max(...s.map(v => v[1])); const j = e.j, felt = (c.felt || {})[p.slot];
    if (e.neck) msg = `<div class="tip go">Done. Go slow on neck. It moves up by itself.</div>`; else if (tops && j) msg = e.f && felt === undefined ? `<div class="tip go">Top reps on every set. Did you feel it in your ${e.m.lats === 1 ? 'lats (the sides of your back)' : 'back'}?<div class="chips"><button class="chip" data-do="felt" data-v="1">Yes, add weight</button><button class="chip" data-do="felt" data-v="0">Not really</button></div></div>` : `<div class="tip go">${felt === 0 ? `Stay at ${lb(W)} and slow down until you feel it.` : `Top reps on every set. Next time: <b class="mk">${lb(W + j)} ${U}</b>`}</div>`;
    else if (tops) msg = `<div class="tip go">Top reps on every set. ${id === 'hang' ? 'Next time go slower, or hold a small dumbbell between your feet.' : 'Next time add a rep or slow down.'}</div>`; else { const need = Math.min(...s.map(v => v[0])); msg = `<div class="tip go">Done. ${p.first ? 'That’s your weight. ' : ''}Get every set to ${top} and it adds weight for you.</div>`; }
  } else if (t) msg = `<div class="tip ${t.k}">${t.t}${t.to ? `<div class="chips"><button class="chip" data-do="use" data-v="${t.to}">Use ${lb(t.to)} next set</button></div>` : ''}</div>`;
  else if (p.first && !s.some(Boolean)) msg = `<div class="tip">First time, so let’s find your weight. Try <b class="mk">${p.w ? `${lb(p.w)} ${U}` : 'no weight'}</b>, tell me your reps, and I’ll fix it.</div>`;
  else if (ln && ln.miss === 2 && !e.neck && !s.some(Boolean)) msg = `<div class="tip bad">Stuck twice in a row. Beat last time by one rep, or it drops 10% so you can build back up.</div>`;
  const nx = P.find((q, k) => !q.done && k > i) || P.find(q => !q.done);
  return `<div class="card" id="card"><h2><b>${i + 1}</b><span>${e.n}${up}</span></h2><div class="two"><button class="figb" data-do="how" data-v="${p.slot}" aria-expanded="${how}" aria-label="How to do it">${A(innerWidth < 360 ? 110 : 131, innerWidth < 360 ? 110 : 131, 'fig', id)}<span>${how ? 'Close' : 'How?'}</span></button>
  <div class="rt">${e.u === 'bw' ? `<p class="goal">No weight.<br>Just you.</p>` : `<div class="wt"><button class="stp" data-do="wt" data-v="-1" aria-label="Less weight"><svg viewBox="0 0 20 20"><path d="M3 10.4L17 9.6"/></svg></button><label><input inputmode="decimal" maxlength="5" id="wt" value="${lb(p.w)}" aria-label="Weight"><small>${U}</small></label><button class="stp" data-do="wt" data-v="1" aria-label="More weight"><svg viewBox="0 0 20 20"><path d="M3 10.4L17 9.6M10.4 3L9.6 17"/></svg></button></div>`}
  <p class="goal"><b>${n} sets of ${lo}–${top}</b>${e.ps ? '<br>each side' : ''}<br><span class="sm dim">${ln && ln.r.length ? `Last: ${ln.r.join(', ')}${ln.w && ln.w !== p.w ? ` at ${lb(ln.w)}` : ''}` : e.k2 || e.neck ? 'Stop 2 reps early' : 'Stop 1 or 2 reps early'}</span></p></div></div>
  ${pl ? `<p class="sm dim" style="margin-top:5px">${pl}</p>` : ''}
  ${how ? `<div class="how"><p><b>Set up</b> ${e.s}</p><ol>${e.d.map(q => `<li>${q}</li>`).join('')}</ol><p class="no"><b>Don’t</b> ${e.x.replace(/^Don’t /, '').replace(/^./, m => m.toUpperCase())}</p></div>` : ''}
  ${wu ? `<p class="tip" style="background:#e4eefb">Warm up first: ${wu.map(([r, w]) => `${r} easy reps at ${lb(w)}`).join(', then ')}.</p>` : ''}
  <div class="sets">${s.map((v, k) => `<label class="bx${v ? ' on' : ''}${k === sel || (sel < 0 && k === next) ? ' sel' : ''}${fresh === p.slot + k ? ' new' : ''}"><svg class="wx" viewBox="0 0 60 56" preserveAspectRatio="none" aria-hidden="true"><path class="f" d="${ZIG[(k + i) % 3]}"/></svg><svg viewBox="0 0 60 56" preserveAspectRatio="none" aria-hidden="true"><path class="o" d="${OUT[(k + i) % 4]}"/></svg><b>${v ? v[0] : k + 1}</b><input type="checkbox" switch data-set="${k}" ${v ? 'checked' : ''} aria-label="Set ${k + 1}${v ? `, ${v[0]} reps` : ''}"></label>`).join('')}</div>
  ${next >= 0 || sel >= 0 ? `<p class="ask">${sel >= 0 ? `Set ${sel + 1}: got <b class="mk">${s[sel][0]}</b>? If not, tap the real number.` : ln && ln.r.length && ln.w === p.w && at < top && !e.neck ? `Set ${next + 1}: beat ${at}. Done? Tap your reps.` : `Set ${next + 1} done? Tap the box or your reps.`}</p><div class="nl" role="group" aria-label="Reps">${Array.from({length:Math.max(top + 10, at + 4)}, (_, k) => k + 1).map(k => `<button data-do="reps" data-v="${k}" class="${k >= lo && k <= top ? 'in' : ''}${k === at ? ' at wxx' : ''}" ${k === at ? 'aria-current="true"' : ''}>${k}</button>`).join('')}</div>` : ''}
  ${msg}${next < 0 && nx ? `<button class="cray" style="min-height:58px;margin-top:9px;font-size:${nx.e.n.length > 17 ? 17 : 20}px" data-do="open" data-v="${nx.slot}">${A(wide() - 14, 58, 'fill', DAYS[d].k, 3)}<span>Next: ${nx.e.n}</span></button>` : ''}
  <div class="foot">${sel >= 0 ? '<button class="lnk sm" data-do="erase">Erase this set</button>' : swaps.length ? `<button class="lnk sm" data-do="swaps" aria-expanded="${pick.sw === p.slot}">Machine taken? Swap it</button>` : '<span></span>'}<button class="lnk sm" data-do="hist" data-v="${id}">History</button></div>
  ${pick.sw === p.slot ? `<div class="chips" style="padding-bottom:6px">${swaps.map(q => `<button class="chip" data-do="swap" data-v="${q}">${L[q].n}</button>`).join('')}</div>` : ''}</div>`;
}

/* a rest page */
function rest(d) {
  const D = DAYS[d], h = hab(), c = S.cur[d] || {s:{}}, pro = Brain.protein(), P = Brain.plan(d), at = P.length && hi[d] ? openSlot(d, P) : null, R = (k, on, t, s) => `<button class="tog" role="checkbox" data-do="${k}" aria-checked="${!!on}"><span>${t}<small>${s}</small></span><span class="bx${on ? ' on' : ''}${fresh === k ? ' new' : ''}" style="flex:none;width:50px;height:46px"><svg class="wx" viewBox="0 0 60 56" preserveAspectRatio="none"><path class="f" d="${ZIG[1]}"/></svg><svg viewBox="0 0 60 56" preserveAspectRatio="none"><path class="o" d="${OUT[2]}"/></svg></span></button>`;
  return `<div class="top"><div>${A(wide() - 98, 66, 'word', D.n, D.k, 60)}<p class="sub">Day ${d + 1} · ${D.t.toLowerCase()}</p></div>${A(92, 84, 'dood', D.art)}</div>
  <p style="margin:2px 0 8px">Lifting tells your muscles to grow. Food and sleep do the growing. No lifting today.</p>
  ${R('eat', h[0], 'Eat like a lifting day', pro ? `${pro} g of protein, same as always` : 'Protein at every meal')}${R('slept', h[1], 'Sleep 7 hours or more', 'More if you can')}${R('walk', c.walk, 'Walk 20 to 30 minutes', 'Easy pace. Go look at something')}
  ${P.length ? `<h2 class="h">Extra: 5 minutes of neck</h2><p class="sm dim" style="margin-bottom:6px">Optional. A few extra sets a week for your neck.</p>${P.map((p, i) => p.slot === at ? card(d, p, i, P) : `<button class="li${p.done ? ' ok' : ''}" data-do="open" data-v="${p.slot}"><b>${i + 1}</b><span><em>${p.e.n}</em><small>${p.w ? `${lb(p.w)} lb` : 'no weight'} · ${p.n} × ${p.lo}–${p.hi}</small></span><span class="mini">${p.s.map(s => `<i class="${s ? 'on wx' : ''}"></i>`).join('')}</span></button>`).join('')}` : ''}
  <div class="end">${big(d === 6 ? 'Start a new week' : 'Rested. Turn the page', 'data-do="finish"', D.k)}</div>`;
}

/* is it working? */
const LIGHT = {2:'#4fae4a', 1:'#f2bd1d', 0:'#dc4a35', '-1':'#cfd3dc'};
const FIX = {
  show:l => [`Do the next page. ${l.r7 ? `You lifted ${l.r7} time${l.r7 > 1 ? 's' : ''} in the last 7 days. Aim for 4 or 5.` : 'Nothing else on this list matters until you show up.'}`, () => `data-go="${S.next}"`, 'Open the next page'],
  eat:() => [`Hit your protein 5 days this week${Brain.protein() ? `: about ${Brain.protein()} g a day` : ''}. Add one shake or a cup of Greek yogurt to what you already eat.`, () => `data-go="${G101}"`, 'What to eat'],
  sleep:() => ['Get to bed 45 minutes earlier. You had under 5 nights of 7 hours this week.', () => 'data-go="-1"', 'Tick it on the cover'],
  weigh:() => ['Weigh in, morning, before food. Do it twice a week. Without it nobody can tell if you eat enough.', () => 'data-do="weigh"', 'Weigh in'],
  more:() => ['Eat one more snack every day, about 200 to 300 calories: milk and a banana, or peanut butter toast. Check again in 2 weeks.', () => `data-go="${CHARTS}"`, 'See my weight'],
  less:() => ['You’re gaining faster than muscle can grow, so some of it is fat. Drop one snack a day.', () => `data-go="${CHARTS}"`, 'See my weight'],
  push:() => ['Your lifts are flat. Beat last time by one rep on every lift, and stop with only 1 or 2 left in you, not 5.', () => `data-go="${S.next}"`, 'Open the next page'],
  none:() => ['Nothing. Don’t change a thing. Keep turning pages.', null, '']
};
function check() {
  const l = Brain.lights(), W = wide(), say = {yes:['YES', '#2f8a3c'], almost:['ALMOST', '#cf6a00'], no:['NOT YET', '#d8402f'], soon:['TOO SOON', '#2470c4']}[l.say], F = FIX[l.fix](l), lv = Brain.color(), bw = Math.min(150, (W - 16) / 2), rate = l.t ? l.t.rate : 0;
  const R = (v, t, s) => `<div class="lit"><i class="wx" style="background:${LIGHT[v]}"></i><div>${t}<small>${s}</small></div></div>`, rounds = []; for (let r = S.round; r > 0 && rounds.length < 8; r--) rounds.push(r);
  const old = rounds.filter(r => r !== S.round && S.log.some(q => q.rd === r && q.x.length)).slice(0, 6), four = [0, 1, 2, 4, 5];
  return `<h1 class="h">Am I getting big?</h1>${A(W, 84, 'word', say[0], say[1], 74)}
  <div class="note"><b class="mk">${l.fix === 'none' ? 'What to fix' : 'The one thing to fix'}</b><br>${F[0]}${F[1] ? `<br><button class="lnk" ${F[1]()}>${F[2]}</button>` : ''}</div>
  ${R(l.show, 'Showing up', l.age < 6 && !l.r7 ? 'Do your first page' : `${l.r7} workout${l.r7 === 1 ? '' : 's'} in the last 7 days. Goal: 4 or 5`)}
  ${R(l.food, 'Food and sleep', `Protein ${l.p} of 7 days, sleep ${l.z} of 7. Goal: 5 each`)}
  ${R(l.scale, 'Body weight', !l.t ? 'Weigh in twice a week for 2 weeks' : `${rate >= 0 ? 'Up' : 'Down'} ${Math.abs(rate).toFixed(1)} lb a week. Goal: up ${(l.t.now * .001).toFixed(1)} to ${(l.t.now * .005).toFixed(1)}`)}
  ${R(l.strong, 'Getting stronger', l.strong < 0 ? 'Shows after your second week' : `${l.up} of ${l.all} lifts went up in the last 3 weeks`)}
  <h2 class="h">Color me in</h2><p class="sm dim">Every set colors the muscle it works. Fill the whole body before the week is over.</p><div class="bodies">${A(bw, bw * 2, 'body', 0, lv)}${A(bw, bw * 2, 'body', 1, lv)}</div>
  ${old.length ? `<p class="sm dim" style="margin-top:8px">Past weeks</p><div class="chips" style="gap:4px 12px">${old.map(r => A(44, 88, 'body', 0, Brain.color(r)) + A(44, 88, 'body', 1, Brain.color(r))).join('')}</div>` : ''}
  <h2 class="h">Stickers</h2>${S.log.some(q => !DAYS[q.d].rest) ? `<div class="stab"><span></span>${four.map(d => `<span style="color:${DAYS[d].k}">${DAYS[d].n}</span>`).join('')}${rounds.map(r => `<span class="dim">Wk ${r}</span>${four.map(d => { const i = S.log.findIndex(q => q.rd === r && q.d === d); return i < 0 ? '<i></i>' : `<button data-do="past" data-v="${i}" aria-label="Week ${r} ${DAYS[d].n}">${A(innerWidth < 360 ? 40 : 46, innerWidth < 360 ? 40 : 46, 'stick', S.log[i].st || 'star')}</button>`; }).join('')}`).join('')}</div><p class="sm dim" style="margin-top:6px">Tap a sticker to see that workout.</p>` : '<p class="sm dim">Finish a page and you get to pick one.</p>'}
  <div class="end">${big('My charts', `data-go="${CHARTS}"`, '#2470c4')}</div>`;
}
function charts() {
  const W = wide(), t = Brain.trend(), ids = [...new Set(S.log.flatMap(l => l.x.map(q => q[0])))].filter(id => L[id] && Brain.history(id).length), id = ids.includes(charted) ? charted : ids.sort((a, b) => Brain.history(b).length - Brain.history(a).length)[0], h = id ? Brain.history(id) : [], bw = S.bw.slice(-60);
  const up = Object.keys(S.best).map(k => { const q = Brain.history(k); return q.length > 1 ? {id:k, a:q[0], b:q.reduce((m, v) => v[1] > m[1] ? v : m)} : null; }).filter(q => q && q.b[1] > q.a[1] * 1.005).sort((x, y) => y.b[1] / y.a[1] - x.b[1] / x.a[1]).slice(0, 8), F = v => v[2] ? `${lb(v[2])} × ${v[3]}` : `${v[3]} reps`;
  return `<h1 class="h">My body weight</h1>${bw.length ? A(W, 170, 'chart', bw.map(b => [Brain.num(b[0]), b[1]]), '#2470c4', 'lb') : '<p class="dim">Weigh in twice a week, in the morning, before food.</p>'}
  ${t ? `<p>${t.rate >= .05 ? `Gaining ${t.rate.toFixed(1)} lb a week.` : t.rate <= -.05 ? `Losing ${(-t.rate).toFixed(1)} lb a week.` : 'Holding steady.'}</p>` : ''}<div class="links" style="justify-content:flex-start"><button class="lnk" data-do="weigh">Weigh in</button>${bw.length ? '<button class="lnk" data-do="unweigh">Delete the last one</button>' : ''}</div>
  <h2 class="h">My lifts</h2>${id ? `<select class="pickr" id="which" aria-label="Pick a lift">${ids.sort((a, b) => L[a].n < L[b].n ? -1 : 1).map(q => `<option value="${q}" ${q === id ? 'selected' : ''}>${L[q].n}</option>`).join('')}</select><div style="margin-top:8px">${A(W, 170, 'chart', h.map(q => [Brain.num(q[0]), q[1]]), '#d8402f', L[id].u === 'bw' ? 'reps' : 'lb')}</div><p class="sm dim">${L[id].u === 'bw' ? 'Most reps in a set.' : 'Your best set, turned into the weight you could lift once.'}</p>` : '<p class="dim">Finish a workout and your lifts show up here.</p>'}
  ${up.length ? `<h2 class="h">Then and now</h2><ul class="rows">${up.map(q => `<li><span>${L[q.id].n}</span><span>${F(q.a)}${ARR}<b class="mk">${F(q.b)}</b></span></li>`).join('')}</ul>` : ''}`;
}

/* Gym 101 */
function lessons() {
  const pro = Brain.protein(), T = (art, h, b, k) => `<div class="les" style="--k:${k}"><div><h2>${h}</h2>${b}</div>${art ? A(74, 68, 'dood', art) : ''}</div>`;
  return `${A(wide(), 74, 'word', 'Gym 101', '*', 66)}<p>Everything you need to know. Two minutes.</p>
  ${T('stairs', 'The whole secret', '<p>Do a little more than last time. Eat enough. Sleep. Keep doing it for months. That’s all of it, and this notebook keeps track of it for you.</p>', '#d8402f')}
  ${T('push', 'How to use this', '<ol><li>Open the page with the red dot.</li><li>Do a set. Tap the box. Fix the number if it’s wrong.</li><li>Rest until it says GO.</li><li>Finish the page and pick a sticker.</li></ol>', '#cf6a00')}
  ${T('dice', 'How heavy?', '<p>Stay inside the rep numbers. Can’t reach the low one? Too heavy. Flying past the high one? Too light. Hit the high one on every set and it adds weight for you.</p>', '#2f8a3c')}
  ${T('upper', 'How hard?', '<p>Stop when you could only do 1 or 2 more good ones. If you could do 5 more, that was a warm-up.</p>', '#2470c4')}
  ${T('plate', 'What to eat', `<p>Protein at every meal: chicken, beef, fish, eggs, milk, Greek yogurt, tofu, a shake. ${pro ? `Aim for about <b class="mk">${pro} g</b> a day.` : 'Aim for about 0.8 g a day for every pound you weigh. Weigh in and I’ll do the math.'}</p><p>Scale stuck for 3 weeks? Add one snack a day. Already carrying extra fat? Skip the snack, keep the protein.</p>`, '#7a3fb5')}
  ${T('moon', 'Sleep', '<p>7 to 9 hours. The gym tells your body to grow. Sleep is when it does.</p>', '#6a63c4').replace(/74px;height:68px/, '66px;height:66px').replace('[74,68', '[66,66')}
  ${T('fuji', 'Missed a day?', '<p>Nothing breaks. Do the next page whenever you’re back. Don’t skip ahead and don’t do two to catch up.</p>', '#d13b83')}
  ${T('stop', 'Sore or hurt?', '<p>Sore all over for a day or two is normal. Keep going.</p><p>Sharp pain, or pain in a joint? Stop that lift and swap it. Chest pain, or feeling faint? Stop and get help.</p>', '#d8402f')}
  ${T('heart', 'Gym manners', '<p>Wipe it down. Put your weights back. Someone waiting? Say “want to work in?” Can’t find a machine? Ask the front desk. Nobody minds.</p>', '#cf6a00')}
  <h2 class="h">Gym words</h2><ul class="rows">${[['Rep', 'one time up and down'], ['Set', 'a group of reps, then rest'], ['Low or high pulley', 'where the cable comes from'], ['Dumbbell', 'one in each hand'], ['Working in', 'taking turns on a machine'], ['Best', 'more than you ever did before']].map(([a, b]) => `<li><span><b class="mk">${a}</b></span><span style="flex:1">${b}</span></li>`).join('')}</ul>
  ${T('', 'When will I look different?', '<p>You’ll feel stronger in 2 or 3 weeks. Seeing it takes most people 2 to 3 months of not quitting. That’s why the drawing on the cover grows with you.</p>', '#2f8a3c')}
  <div class="end">${big('Send this to a friend', 'data-do="share"', '#d13b83')}<button class="lnk" data-go="${S.next}">Go to Day ${S.next + 1}</button></div>`;
}
const PROOF = [['More hard sets a week builds more muscle, but each extra set does a bit less. How you split them over the week barely matters, so a late page is fine.', 'https://sportrxiv.org/index.php/server/preprint/view/460', '67 studies'], ['Stopping 1 or 2 reps early grew legs about as well as going all out.', 'https://doi.org/10.1080/02640414.2024.2321021', '2024 study'], ['Resting more than a minute helps a little. Past 90 seconds there’s no clear extra, so small lifts get 90.', 'https://doi.org/10.3389/fspor.2024.1429789', '2024 review'], ['Dumbbells or cables for side raises: same growth.', 'https://doi.org/10.3389/fphys.2025.1611468', '2025 study'], ['A few hard sets a week is enough when you’re short on time, and warming up with the lift itself is plenty.', 'https://doi.org/10.1007/s40279-021-01490-1', '2021 review'], ['A planned week off didn’t add muscle and cost some strength, so there isn’t one here. Only a lift that gets stuck backs off.', 'https://doi.org/10.7717/peerj.16777', '2024 study'], ['Neck work 3 days a week for 12 weeks made necks a little bigger.', 'https://pubmed.ncbi.nlm.nih.gov/17086765/', '2006 study']];
function notes() {
  const G = (k, on, t, s = '') => `<button class="tog" role="switch" data-do="${k}" aria-checked="${!!on}"><span>${t}${s ? `<small>${s}</small>` : ''}</span><i></i></button>`;
  return `<h1 class="h">Notes</h1>${G('snd', S.set.snd, 'Sounds')}${S.set.snd ? G('loud', S.set.loud, 'Play sounds on silent', 'Can pause your music') : ''}${G('timer', S.set.timer, 'Rest timer', 'Starts when you tap a set')}${G('free', S.free, 'No machines', 'Swaps every machine for dumbbells, a barbell or your body')}${G('newb', S.lvl === 'new', 'I’m new', '2 sets of each lift for your first 10 workouts')}
  <h2 class="h">My name and my drawing</h2><input class="fld" id="nm2" maxlength="16" value="${esc(S.name)}" aria-label="Your name" autocomplete="off" enterkeyhint="done">${guy()}
  <h2 class="h">Send it to a friend</h2><p>They get their own notebook with their own name and weights. They can’t see yours.</p><button class="lnk" data-do="share">Send the link</button>
  ${alone ? '' : `<h2 class="h">Put it on your Home Screen</h2><p>${droid ? 'Open the browser menu, then tap “Add to Home screen.”' : iOS ? 'In Safari, open the Share menu, then tap “Add to Home Screen.”' : 'iPhone: open the Share menu in Safari, then “Add to Home Screen.” Android: open the browser menu, then “Add to Home screen.”'} After that it opens with no signal.</p>`}
  <h2 class="h">Backup</h2><p>Your notebook lives on this phone only. Deleting the icon deletes it. Copy a backup into your notes app now and then.</p><div class="links" style="justify-content:flex-start"><button class="lnk" data-do="copy">Copy backup</button><button class="lnk" data-do="paste">Restore</button><a class="lnk" href="workout-notebook.pdf" target="_blank" rel="noopener">Paper version</a></div><div id="bk"></div>
  <h2 class="h">Why it works</h2><ul class="why">${PROOF.map(([t, u, n]) => `<li>${t} <a href="${u}" target="_blank" rel="noopener">${n}</a></li>`).join('')}</ul><p class="sm dim" style="margin-top:8px">No plan can promise you a size. Showing up, adding weight, eating and sleeping is most of it. This isn’t medical advice.</p>
  <h2 class="h">Start over</h2><button class="lnk" data-do="wipe">Erase the whole notebook</button>`;
}

/* ---------- small things that pop up ---------- */
function toast(msg, back) { clearTimeout(toastT); undo = back || null; $('#toast').innerHTML = `<div class="toast"><span>${esc(msg)}</span>${back ? '<button data-do="undo">Undo</button>' : ''}</div>`; $('#toast').style.bottom = $('#rest').hidden ? '' : `calc(env(safe-area-inset-bottom) + ${74 + $('#rest').offsetHeight}px)`; toastT = setTimeout(() => { $('#toast').innerHTML = ''; undo = null; }, back ? 8000 : 4200); }
function show(html, k = '#2470c4', shut = true) { pop.innerHTML = `<div class="sheetlet" style="--k:${k}" tabindex="-1" autofocus>${shut ? '<button class="x" data-do="shut" aria-label="Close">×</button>' : ''}${html}</div>`; pop._art = new Map(); pop.dataset.lock = shut ? '' : '1'; if (!pop.open) pop.showModal(); hydrate(pop); }
const shut = () => { if (pop.open) pop.close(); pop.innerHTML = ''; };
const snap = () => { const j = JSON.stringify(S), p = page; return () => { S = Brain.set(JSON.parse(j)); Object.assign(Art.me, S.me); pool.clear(); hi = {}; shut(); setRest(); if (p !== page) go(p); else draw(); stale(); }; };
const POPW = () => Math.min(430, innerWidth - 24) - 36;

function report(r, back) {
  const D = DAYS[r.d], W = POPW(), G = {'A+':'#2f8a3c', A:'#2f8a3c', B:'#2470c4', C:'#cf6a00', D:'#7a3fb5'}[r.grade], like = Brain.like(r.vol), line = {'A+':'Perfect page.', A:'Every single set.', B:'Good work.', C:'Half counts. Way better than zero.', D:'You showed up. That’s the hard part.'}[r.grade];
  const list = (h, a, f, n) => a.length ? `<li style="border:0;padding-bottom:0"><b class="mk">${h}</b></li>${a.slice(0, n).map(q => `<li><span>${L[q.id].n}</span><span>${f(q)}</span></li>`).join('')}${a.length > n ? `<li class="dim"><span>and ${a.length - n} more</span></li>` : ''}` : '';
  show(`<div class="grade">${A(92, 84, 'word', r.grade, G, r.grade.length > 1 ? 66 : 78, 1)}<div><h2 style="margin:0">${D.n}: done</h2><p>${line}<br><span class="dim">${r.a} of ${r.b} sets${r.m > 3 && r.m < 240 ? ` in ${r.m} min` : ''}</span></p></div></div>
  ${r.five ? '<p class="tip go" style="margin:4px 0 8px"><b class="mk">All 5 pages this week.</b> You’re fully colored in. Go look under the star.</p>' : ''}
  ${r.vol ? `<p>You moved <b class="mk">${Math.round(r.vol).toLocaleString('en-US')} lb</b>${like ? `. That’s about ${like}` : ''}.</p>` : ''}
  <ul class="rows">${list('New bests', r.pr, q => q.w ? `${lb(q.w)} × ${q.r}` : `${q.r} reps`, 2)}${list('Heavier next time', r.up, q => `${lb(q.from)}${ARR}<b class="mk">${lb(q.to)}</b>`, 3)}${list('Stuck, so back up and rebuild', r.down, q => `${lb(q.from)}${ARR}<b class="mk">${lb(q.to)}</b>`, 3)}</ul>
  <h2 style="margin:14px 0 0">Pick your sticker</h2><div class="stk">${Object.keys(Scene.STICK).map(k => `<button data-do="stick" data-v="${k}" aria-label="${k} sticker">${A(66, 66, 'stick', k)}</button>`).join('')}</div><div style="text-align:center"><button class="lnk sm" data-do="unfinish">Oops, I’m not done</button></div>`, D.k, false);
  pop._back = back; if (r.pr.length || r.grade === 'A+' || r.five) setTimeout(() => { Snd.best(); confetti(); }, 240);
}
function confetti() { // crayon bits
  if (still.matches) return; const c = document.createElement('canvas'), w = innerWidth, h = innerHeight, x = Art.fit(c, w, h), r = Math.random, t0 = performance.now(); c.className = 'conf'; pop.append(c);
  const P = Array.from({length:70}, (_, i) => ({x:w / 2 + (r() - .5) * 120, y:h * .34, u:(r() - .5) * 620, v:-260 - r() * 460, a:r() * 6, s:(r() - .5) * 14, l:9 + r() * 12, c:Art.WAX[i % 7]}));
  const step = t => { const k = (t - t0) / 1000; if (k > 2.2 || !c.isConnected) return c.remove(); x.clearRect(0, 0, w, h); x.lineCap = 'round'; x.lineWidth = 6; x.globalAlpha = Math.min(1, (2.2 - k) * 2); P.forEach(p => { const X = p.x + p.u * k * (1 - k * .18), Y = p.y + p.v * k + 620 * k * k, a = p.a + p.s * k, d = p.l / 2 * Math.cos(k * 5 + p.a); x.strokeStyle = p.c; x.beginPath(); x.moveTo(X - Math.cos(a) * p.l / 2, Y - Math.sin(a) * d); x.lineTo(X + Math.cos(a) * p.l / 2, Y + Math.sin(a) * d); x.stroke(); }); requestAnimationFrame(step); }; requestAnimationFrame(step);
}
function past(i) {
  const l = S.log[i]; if (!l) return; show(`<h2>${DAYS[l.d].n}, ${nice(l.t, {weekday:'short', month:'short', day:'numeric'})}</h2><p class="dim">${l.a} of ${l.b} sets${l.m ? ` · ${l.m} min` : ''}${l.q ? ' · short version' : ''}</p><ul class="rows">${l.x.map(([id, s]) => { const same = s.every(v => v[1] === s[0][1]); return `<li><span>${(L[id] || {n:id}).n}</span><span>${same ? `${s.map(v => v[0]).join(', ')}${s[0][1] ? ` at ${lb(s[0][1])}` : ''}` : s.map(v => `${lb(v[1])}×${v[0]}`).join(', ')}</span></li>`; }).join('') || '<li><span>From your first notebook. Only the set count was saved.</span></li>'}</ul><button class="lnk" data-do="delpast" data-v="${i}">Delete this workout</button>`, DAYS[l.d].k);
}
function hist(id) { const h = Brain.history(id).slice(-8).reverse(), b = S.best[id], all = Brain.history(id); show(`<h2>${L[id].n}</h2>${b ? `<p>Best: <b class="mk">${b.w ? `${lb(b.w)} × ${b.r}` : `${b.r} reps`}</b></p>` : ''}${all.length > 1 ? A(POPW(), 160, 'chart', all.map(q => [Brain.num(q[0]), q[1]]), '#d8402f', L[id].u === 'bw' ? 'reps' : 'lb') : ''}${h.length ? `<ul class="rows">${h.map(q => `<li><span>${nice(q[0])}</span><span>${q[4].map(v => v[0]).join(', ')}${q[2] ? ` at ${lb(q[2])}` : ''}</span></li>`).join('')}</ul>` : '<p class="dim">Nothing yet. Finish a page with this lift and it shows up here.</p>'}`, '#d8402f'); }
function weighIn() { const w = Brain.weight(); show(`<h2>Weigh in</h2><p>Morning, before food, after the bathroom.</p><div style="display:flex;align-items:flex-end;gap:10px;margin:12px 0"><input class="fld" id="bw" inputmode="decimal" maxlength="5" value="${w ? lb(w) : ''}" placeholder="170" aria-label="Body weight in pounds"><span style="font-size:24px">lb</span></div><p class="dim" id="bwm"></p><button class="cray" data-do="saveweight">${A(POPW(), 62, 'fill', '#2470c4')}<span>Save it</span></button>`, '#2470c4'); const i = $('#bw'); i.focus(); i.select(); }

/* ---------- rest timer ---------- */
let restT, wake;
async function lock(on) { try { if (on && 'wakeLock' in navigator) wake = wake && !wake.released ? wake : await navigator.wakeLock.request('screen'); else if (!on && wake) { const w = wake; wake = null; await w.release(); } } catch (e) {} }
function startRest(sec, next) { if (!S.set.timer) return; S.rest = {end:Date.now() + sec * 1000, len:sec, next, d:page}; Brain.save(); lock(true); setRest(); }
function setRest() {
  clearTimeout(restT); const b = $('#rest'), r = S.rest; if (!r || page === HELLO) { b.hidden = true; $('.pg', Turn.now)?.classList.remove('resting'); return; }
  const left = Math.ceil((r.end - Date.now()) / 1000); if (left < -20) { delete S.rest; Brain.save(); lock(false); return setRest(); }
  $('.pg', Turn.now)?.classList.add('resting'); const go = left <= 0, was = b.dataset.go === '1', key = r.end + (go ? 'g' : 'r'); b.style.setProperty('--k', (DAYS[r.d] || DAYS[0]).k);
  if (b.dataset.key !== key || b.hidden) { b.dataset.key = key; b.hidden = false; b.classList.toggle('go', go); b.innerHTML = go ? `<div class="r1"><b>GO!</b><span>${esc(r.next)}</span><button class="chip" data-do="norest">OK</button></div>` : `<div class="r1"><b role="timer"></b><span>${esc(r.next)}</span><button class="chip" data-do="more30" aria-label="30 more seconds">+30</button><button class="chip" data-do="norest">Skip</button></div><div class="cr wx"><i class="ln"></i><i class="tp"></i><i class="bd"></i></div>`; if (go && left > -3) Snd.bell(); }
  if (!go) { $('b', b).textContent = clock(left); b.style.setProperty('--f', Math.max(0, Math.min(1, (left - 1) / r.len)).toFixed(3)); } b.dataset.go = go ? '1' : ''; restT = setTimeout(setRest, go ? 1000 : ((r.end - Date.now()) % 1000 + 1000) % 1000 + 20);
}

/* ---------- logging sets ---------- */
function P1() { const P = Brain.plan(page), s = openSlot(page, P); return [P.find(p => p.slot === s), P]; }
function logSet(i, reps) {
  const [p, P] = P1(); if (!p) return; const c = cur(page), a = c.s[p.slot] ??= []; while (a.length < p.n) a.push(0); const isNew = !a[i]; c.t0 ??= Date.now(); a[i] = [reps, p.w]; (c.id ??= {})[p.slot] = p.id; delete c.tip; if (c.felt) delete c.felt[p.slot];
  const q = Brain.adjust(p, reps, p.w), e = p.e, U = per[e.u], light = reps > p.hi, last = a.every(Boolean);
  if (p.first) { (c.find ??= {})[p.slot] = 1; if (q) { S.w[p.id] = q; if (!last) c.tip = {slot:p.slot, k:light ? '' : 'bad', t:`${reps} rep${reps === 1 ? '' : 's'} means ${light ? 'too light' : 'too heavy'}. Next set: <b class="mk">${lb(q)} ${U}</b>`}; } else { S.w[p.id] = p.w; if (!last) c.tip = {slot:p.slot, k:'go', t:`<b class="mk">${p.w ? `${lb(p.w)} ${U}` : 'No weight'}</b> is your weight. Same again.`}; } }
  else if (q && !last) c.tip = {slot:p.slot, k:light ? '' : 'bad', to:q, t:light ? `${reps} reps? That’s too light for you now.` : `Under ${p.lo} reps? Too heavy for this one.`};
  else if (e.neck && reps < p.lo && !last) c.tip = {slot:p.slot, k:'bad', t:'Go lighter on neck. Never grind these.'};
  pick[page] = {slot:p.slot, i}; hi[page] = p.slot; fresh = isNew ? p.slot + i : null; Brain.save();
  if (isNew) { Snd.wax(i); const me_ = P.indexOf(p), nx = P.find((z, k) => k > me_ && !z.done) || P.find(z => z !== p && !z.done), done = a.every(Boolean); if (done ? nx : true) startRest(done ? Math.min(e.r, 90) : e.r, done ? `Next: ${nx.e.n}` : `Set ${a.findIndex(v => !v) + 1} of ${e.n}`); else { delete S.rest; setRest(); } }
  save(); draw(); fresh = null; clear(); clearTimeout(logSet.t); logSet.t = setTimeout(() => { const k = pick[page]; if (k && k.slot === p.slot && k.i === i && !Turn.busy && !pop.open) { delete pick[page]; draw(); } }, 15000);
}
function clear() { // keep the numbers above the timer
  const n = $('.nl', Turn.now), b = $('#rest'); if (!n || b.hidden) return; const d = n.getBoundingClientRect().bottom + 14 - b.getBoundingClientRect().top; if (d > 0) $('.scroll', Turn.now).scrollBy({top:d, behavior:still.matches ? 'auto' : 'smooth'});
}
function setWeight(v) { const [p] = P1(); if (!p || p.e.u === 'bw') return; v = Math.max(0, Math.min(1500, Math.round(v * 4) / 4)); const c = cur(page); if (p.first) (c.find ??= {})[p.slot] = 1; S.w[p.id] = v; delete c.tip; save(); }

const ACT = {
  undo() { const u = undo; undo = null; $('#toast').innerHTML = ''; if (u) u(); }, shut, press:() => press(true),
  lvl(v) { me.lvl = v; me.name = $('#nm').value; draw(); },
  me(v) { const [k, x] = v.split('|'); if ($('#nm')) me.name = $('#nm').value; S.me[k] = k === 'shirt' ? x : +x; Object.assign(Art.me, S.me); Snd.wax(+x || 1); if (S.name) save(); draw(); },
  start() {
    const n = $('#nm').value.trim(); if (!n) { $('#nm').focus(); return toast('Write your name first.'); } if (!me.lvl) return toast('New, or lifted before? Tap one.');
    S.name = n; S.lvl = me.lvl; S.t0 = today(); if (/^atreyu$/i.test(n)) { S.lvl = 'old'; Brain.mine(S); } Brain.save(); try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch (e) {} Turn.go(make(COVER), 1);
  },
  eat() { const h = hab(); h[0] = h[0] ? 0 : 1; fresh = h[0] ? 'eat' : null; Snd[h[0] ? 'wax' : 'rub'](1); save(); draw(); fresh = null; }, slept() { const h = hab(); h[1] = h[1] ? 0 : 1; fresh = h[1] ? 'slept' : null; Snd[h[1] ? 'wax' : 'rub'](2); save(); draw(); fresh = null; },
  walk() { const c = cur(page); c.walk = c.walk ? 0 : 1; fresh = c.walk ? 'walk' : null; Snd[c.walk ? 'wax' : 'rub'](0); save(); draw(); fresh = null; },
  weigh:weighIn, unweigh() { const b = snap(); S.bw.pop(); save(); draw(); toast('Deleted.', b); },
  saveweight() { const v = parseFloat($('#bw').value.replace(',', '.')); if (!(v >= 60 && v <= 700)) { $('#bwm').textContent = 'Type it in pounds, like 170.'; return $('#bw').focus(); } S.bw = S.bw.filter(b => b[0] !== today()); S.bw.push([today(), Math.round(v * 10) / 10]); S.bw.sort((a, b) => a[0] < b[0] ? -1 : 1); save(); shut(); draw(); const t = Brain.trend(); toast(t ? t.rate >= .05 ? `Up ${t.rate.toFixed(1)} lb a week.` : t.rate <= -.05 ? `Down ${(-t.rate).toFixed(1)} lb a week.` : 'Holding steady.' : 'Got it. Weigh in again in 3 or 4 days.'); },
  quick() { cur(S.next).q = 1; save(); go(S.next); }, short() { const c = cur(page); c.q = c.q ? 0 : 1; hi[page] = undefined; save(); draw(); }, free() { S.free = S.free ? 0 : 1; hi = {}; save(); draw(); },
  open(v) { hi[page] = v; pick = {}; draw(); const c = $('#card', Turn.now), s = $('.scroll', Turn.now); if (c) { const y = c.offsetTop - 12; s.scrollTo({top:y, behavior:still.matches ? 'auto' : 'smooth'}); } },
  how(v) { const on = $('.how', Turn.now); pick.how = on ? null : v; draw(); }, swaps() { const [p] = P1(); pick.sw = pick.sw ? null : p.slot; draw(); },
  swap(v) { const [p] = P1(), c = cur(page), b = snap(); if (p.s.some(Boolean)) { delete c.s[p.slot]; } if (c.id) delete c.id[p.slot]; if (v === p.slot && !(S.free && L[p.slot].free)) delete S.swap[p.slot]; else S.swap[p.slot] = v; pick = {}; hi[page] = p.slot; save(); draw(); toast(`Swapped to ${/^(Romanian|Y-)/.test(L[v].n) ? L[v].n : L[v].n[0].toLowerCase() + L[v].n.slice(1)}.`, b); },
  wt(v) { const [p] = P1(), j = Brain.step(p.id), w = p.w; setWeight(+v > 0 ? Math.floor(w / j + 1.001) * j : Math.ceil(w / j - 1.001) * j); Snd.tap(+v); draw(); },
  use(v) { setWeight(+v); Snd.clank(.4); draw(); }, reps(v) { const [p] = P1(), k = pick[page], n = p.s.findIndex(q => !q), i = k && k.slot === p.slot && p.s[k.i] ? k.i : n; if (i < 0) return; const isNew = !p.s[i]; if (!isNew) { const c = cur(page); c.s[p.slot][i][0] = +v; Snd.tap(1); const w = c.s[p.slot][i][1]; if (p.first) delete S.w[p.id]; relog(i, +v, w); } else logSet(i, +v); },
  erase() { const [p] = P1(), k = pick[page]; if (!k) return; cur(page).s[p.slot][k.i] = 0; delete cur(page).tip; delete pick[page]; delete S.rest; Snd.rub(); save(); setRest(); draw(); },
  felt(v) { (cur(page).felt ??= {})[P1()[0].slot] = +v; save(); draw(); }, hist, past:v => past(+v),
  delpast(v) { const b = snap(), l = S.log.splice(+v, 1)[0]; S.best = {}; S.log.forEach(q => q.x.forEach(([id, s]) => { const e = Brain.best(id, s); if (!S.best[id] || e.e > S.best[id].e) S.best[id] = e; })); save(); shut(); draw(); toast(`${DAYS[l.d].n} deleted.`, b); },
  reset() { const b = snap(); delete S.cur[page]; delete S.rest; pick = {}; hi[page] = undefined; Snd.rub(); save(); setRest(); draw(); $('.scroll', Turn.now).scrollTop = 0; toast(`${DAYS[page].n} page erased.`, b); },
  finish() {
    const [a] = Brain.count(page), D = DAYS[page]; if (!a && !D.rest) return toast('Do at least one set first.'); const back = snap(), d = page, r = Brain.finish(page); delete S.rest; Brain.save(); lock(false); setRest(); pool.clear(); hi[d] = undefined;
    if (D.rest) { go(S.next); toast(d === 6 ? `Week ${S.round}. Here we go.` : `Rested. Next: ${DAYS[S.next].n}.`, back); } else report(r, back);
  },
  stick(v) { const l = S.log[S.log.length - 1]; l.st = v; save(); Snd.stick(); const back = pop._back; shut(); go(S.next); setTimeout(() => toast(S.next === 0 && S.log.length ? 'Whole week finished!' : `Next: ${DAYS[S.next].n}.`, back), 500); },
  unfinish() { const b = pop._back; shut(); if (b) b(); },
  more30() { if (S.rest) { S.rest.end += 30000; S.rest.len += 30; Brain.save(); setRest(); } }, norest() { delete S.rest; Brain.save(); lock(false); setRest(); },
  async share() { const d = {title:'Gym 101 by Atreyu', text:'Free workout notebook. It shows you every lift and tells you what weight to use.', url:URL_}; try { if (navigator.share) return void await navigator.share(d); } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(URL_); toast('Link copied. Paste it to a friend.'); } catch (e) { show(`<h2>Send this link</h2><input class="fld" style="font-size:17px" readonly value="${URL_}">`); } },
  snd() { S.set.snd = S.set.snd ? 0 : 1; save(); draw(); Snd.page(); }, loud() { S.set.loud = S.set.loud ? 0 : 1; save(); draw(); Snd.page(); }, timer() { S.set.timer = S.set.timer ? 0 : 1; if (!S.set.timer) delete S.rest; save(); setRest(); draw(); }, newb() { S.lvl = S.lvl === 'new' ? 'old' : 'new'; save(); draw(); },
  async copy() { const j = JSON.stringify(S); try { await navigator.clipboard.writeText(j); toast('Backup copied. Paste it into your notes app.'); } catch (e) { $('#bk').innerHTML = `<textarea class="bk" readonly aria-label="Backup text">${esc(j)}</textarea>`; $('#bk textarea').select(); toast('Copy the text in the box.'); } },
  paste() { $('#bk').innerHTML = `<textarea class="bk" aria-label="Paste your backup" placeholder="Paste your backup here"></textarea><button class="lnk" data-do="load">Load it</button>`; $('#bk textarea').focus(); },
  load() { const o = Brain.parse($('#bk textarea').value); if (!o) return toast('That isn’t a backup from this notebook.'); const b = snap(); S = Brain.set(o); Object.assign(Art.me, S.me); hi = {}; pool.clear(); draw(); toast('Backup loaded.', b); },
  reload() { location.reload(); },
  wipe() { show(`<h2>Erase everything?</h2><p>All ${S.log.length} pages you finished, your weights and your stickers. This can’t be undone after you close the app.</p><button class="cray" data-do="wipe2">${A(POPW(), 62, 'fill', '#d8402f')}<span>Erase it all</span></button>`, '#d8402f'); },
  wipe2() { const b = snap(); S = Brain.set(Brain.fresh()); me = {name:'', lvl:''}; Object.assign(Art.me, S.me); pool.clear(); hi = {}; shut(); setRest(); Turn.go(make(HELLO), -1); toast('Erased.', () => { b(); }); }
};
function relog(i, reps, w) { // a number was corrected: judge the set again
  const [p] = P1(), c = cur(page), q = Brain.adjust({...p, w}, reps, w), last = c.s[p.slot].every(Boolean), light = reps > p.hi, U = per[p.e.u]; delete c.tip;
  if (p.first) { S.w[p.id] = q || w; if (!last) c.tip = q ? {slot:p.slot, k:light ? '' : 'bad', t:`${reps} rep${reps === 1 ? '' : 's'} means ${light ? 'too light' : 'too heavy'}. Next set: <b class="mk">${lb(q)} ${U}</b>`} : {slot:p.slot, k:'go', t:`<b class="mk">${w ? `${lb(w)} ${U}` : 'No weight'}</b> is your weight. Same again.`}; }
  else if (q && !last && q !== p.w) c.tip = {slot:p.slot, k:light ? '' : 'bad', to:q, t:light ? `${reps} reps? That’s too light for you now.` : `Under ${p.lo} reps? Too heavy for this one.`};
  delete pick[page]; save(); draw();
}

/* ---------- taps ---------- */
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-go],[data-do]'); if (ev.target === pop && !pop.dataset.lock) return shut(); if (!b) return;
  if (b.dataset.go !== undefined) { if (pop.open) shut(); return go(+b.dataset.go); } const f = ACT[b.dataset.do]; if (f) f(b.dataset.v);
});
document.addEventListener('change', ev => {
  const i = ev.target, q = i.dataset; if (i.id === 'which') { charted = i.value; return draw(); }
  if (i.id === 'nm2') { const n = i.value.trim(); if (n) { S.name = n; save(); } else i.value = S.name; return; } if (i.id === 'wt') { const v = parseFloat(i.value.replace(',', '.')); if (v >= 0) setWeight(v); return draw(); }
  if (q.set === undefined) return; const k = +q.set, [p] = P1(), was = p && p.s[k]; if (Turn.dragging || Turn.busy) { i.checked = !!was; return; }
  if (!was) return logSet(k, Brain.guess(p, k)); const s = pick[page]; if (s && s.slot === p.slot && s.i === k) { delete pick[page]; if (p.done) return draw(); return ACT.eraseAt(k); } pick[page] = {slot:p.slot, i:k}; Snd.tap(1); draw();
});
ACT.eraseAt = k => { pick[page] = {slot:P1()[0].slot, i:k}; ACT.erase(); };
document.addEventListener('focusout', () => setTimeout(() => { if (!document.activeElement || !document.activeElement.matches('input,textarea,select')) scrollTo(0, 0); }, 80)); // iPhone leaves the page pushed up after the keyboard closes
document.addEventListener('focusin', ev => { if (ev.target.id === 'wt') ev.target.select(); });
document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.matches('input')) { if (ev.target.id === 'bw') ACT.saveweight(); else ev.target.blur(); } if (ev.target.matches('input,textarea,select') || pop.open || page === HELLO) return; if (ev.key === 'ArrowRight' && page < NOTES) go(page + 1); if (ev.key === 'ArrowLeft' && page > COVER) go(page - 1); });
pop.addEventListener('cancel', ev => { if (pop.dataset.lock) ev.preventDefault(); });
addEventListener('pointerdown', () => Snd.ready(), {once:true, capture:true});
let seen = today(); document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (S.rest) { setRest(); if (S.rest && S.rest.end > Date.now()) lock(true); } if (today() !== seen) { seen = today(); pool.clear(); if (!Turn.busy) draw(); } });
let sizeT, box0; addEventListener('resize', () => { clearTimeout(sizeT); sizeT = setTimeout(() => { const k = stage.clientWidth + 'x' + stage.clientHeight; if (k === box0 || document.activeElement && document.activeElement.matches('input,textarea')) return; box0 = k; pool.clear(); Turn.now._art = new Map(); draw(); }, 160); });

/* flipbook: the drawing on the open card keeps moving */
let beat = 0, frame = 0; function reel(t) {
  requestAnimationFrame(reel); if (t - beat < 105 || Turn.busy || document.hidden || still.matches) return; beat = t; frame++; const i = Turn.now && $('.figb .art', Turn.now); if (!i || !i.firstChild) return; const b = i.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight) return;
  const [w, h, , id] = JSON.parse(i.dataset.k), k = frame % 30, e = v => v < .5 ? 2 * v * v : 1 - 2 * (1 - v) * (1 - v), p = k < 8 ? e(k / 8) : k < 11 ? 1 : k < 25 ? 1 - e((k - 11) / 14) : 0, x = Art.fit(i.firstChild, w, h); Art.wax(x, w, h, o => { o.scale(w / 100, h / 100); Art.figure(o, FIG[id], p, Math.floor(frame / 2) % 3, Art.pal()); }, .15, true);
}

/* ---------- open the notebook ---------- */
function grain() { // the same paper texture, for buttons and boxes
  const n = 256, c = Art.canvas(n, n), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, n, n); x.globalCompositeOperation = 'destination-out'; x.fillStyle = x.createPattern(Art.tooth(.17), 'repeat'); x.fillRect(0, 0, n, n); document.documentElement.style.setProperty('--grain', `url(${c.toDataURL()})`); document.documentElement.style.setProperty('--gs', n / Art.DPR + 'px');
}
Promise.all([document.fonts.load('20px Hand'), document.fonts.load('20px Marker')]).catch(() => {}).then(() => {
  grain(); box0 = stage.clientWidth + 'x' + stage.clientHeight; Turn.init(stage, make(page), {near, shown:mid, done:arrived, back:(p, el) => pool.set(p, el), sound:n => { Snd.page(n < 1 ? .5 : 1); for (let i = 1; i < n; i++) Snd.page(.7, i * .08); }, drag:v => Snd.rustle(v)});
  tabs(); setRest(); requestAnimationFrame(reel); if (page === COVER) setTimeout(press, 700); stale(); if (S.hello) { delete S.hello; Brain.save(); toast('New notebook. Everything you logged came with you.'); }
  if ('serviceWorker' in navigator && /^http/.test(location.protocol)) { const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').catch(() => {}); navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !window.newer) { window.newer = 1; toast('New version ready. Close the app and open it again.'); } }); }
});
