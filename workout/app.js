/* The notebook: every page and every tap. */
'use strict';
const COVER = -1, BIG = 7, G101 = 8, SETUP = 9, HELLO = -2, LINK = 'https://workatreyu.github.io/Solitude/workout/';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[c]));
const stage = $('#stage'), pop = $('#pop'), today = Brain.iso, calm = matchMedia('(prefers-reduced-motion: reduce)');
let S = Brain.load(), left_ = Brain.wrap(); Brain.rested(); let page = S.name ? COVER : HELLO, open = {}, fresh = null, fix = null, undo = null, toastT;
const alone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true, iOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1), droid = /Android/.test(navigator.userAgent);
Snd.use(() => S.set);
const nice = t => new Date(t + 'T12:00').toLocaleDateString('en-US', {month:'short', day:'numeric'}), lb = v => String(Math.round(v * 10) / 10), clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const unit = e => ({lb:'lb', each:'lb each hand', side:'lb each side', bw:''}[e.u]), ARR = '<i class="ar" role="img" aria-label="to"></i>', save = () => { if (!Brain.save()) toast('Couldn’t save. This phone’s storage may be full.'); stale(); };
const I = (d, w = 2.6) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const MINUS = I('<path d="M4 12.4L20 11.6"/>', 3.4), PLUS = I('<path d="M4 12.4L20 11.6M12.4 4L11.6 20"/>', 3.4), X = I('<path d="M5 5L19 19M19 5L5 19"/>', 3), UP = I('<path d="M12 20.5L12.3 4.6M5.6 11.2L12.2 4.2L18.6 10.8"/>', 3.4), CHK = '<svg class="chk" viewBox="0 0 30 30" role="img" aria-label="checked"><path d="M3.5 3.5L27 3L27.5 27L3 27.5Z" fill="#fffefa" stroke="#1f2f63" stroke-width="2" stroke-linejoin="round"/><path d="M7 16L12.5 22.5L25 5" fill="none" stroke="#d8321f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>', DOTS = I('<circle cx="5" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="19" cy="12" r="1.7" fill="currentColor"/>', 1.6), TICK = '<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M8 33L23 50L53 10" fill="none" stroke="#d8321f" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const FACE = {e:I('<circle cx="12" cy="12" r="9.6"/><path d="M7.6 13.6C9 17.4 15 17.4 16.4 13.6M8.6 9V9.2M15.4 9V9.2"/>', 2), g:I('<circle cx="12" cy="12" r="9.6"/><path d="M8.2 14.6C10.5 16.2 13.5 16.2 15.8 14.6M8.6 9V9.2M15.4 9V9.2"/>', 2), h:I('<circle cx="12" cy="12" r="9.6"/><path d="M8.4 16.4C10 14.2 14 14.2 15.6 16.4M7.2 8L10 9.6M16.8 8L14 9.6"/>', 2)};

/* ---------- pages ---------- */
const wide = () => stage.clientWidth - 68, show_ = (less = 0) => { const h = stage.clientHeight; return Math.max(170, Math.min(stage.clientWidth - 46, (h - less - (h > 680 ? 424 : 388)) / .875)); }, big = (t, go, k, sub = '') => `<button class="big" style="--k:${k}" ${go}>${t}${sub ? `<small>${sub}</small>` : ''}</button>`, ink = (id, w, o = '') => `<canvas data-pen="${id}" data-w="${Math.round(w)}" ${o}></canvas>`;
const VIEW = p => p === HELLO ? hello() : p === COVER ? cover() : p < 7 ? DAYS[p].rest ? rest(p) : day(p) : p === BIG ? progress() : p === G101 ? lessons() : setup();
function make(p) { const el = document.createElement('section'); el.className = `sheet${p < 0 ? ' cover' : ''}`; el.dataset.p = p; fill(el); return el; }
/** Redraws a page in place. Moving drawings that are still needed carry on without a blink. */
function fill(el) {
  const p = +el.dataset.p, sc = el.firstElementChild, y = sc ? sc.scrollTop : 0, D = DAYS[p], K = c => [c.dataset.pen || 'title', c.dataset.w, c.dataset.key, c.dataset.f].join(), old = new Map($$('canvas[data-pen]:not([data-pen=body]),canvas.crayon', el).map(c => [K(c), c]));
  const f = document.activeElement, key = f && el.contains(f) ? f.dataset.set !== undefined ? `[data-set="${f.dataset.set}"]` : f.dataset.do ? `[data-do="${f.dataset.do}"]${f.dataset.v !== undefined ? `[data-v="${f.dataset.v}"]` : ''}` : '' : '';
  el.style.setProperty('--k', D ? D.k : '#2470c4'); el.innerHTML = `<div class="scroll"><div class="pg ${p < 0 ? 'wide' : 'lined'}">${VIEW(p)}</div></div>`;
  $$('canvas[data-pen],canvas.crayon', el).forEach(c => { const o = old.get(K(c)); if (o) c.replaceWith(o); else start(c); }); el.firstElementChild.scrollTop = y; if (key) { const q = $(key, el); if (q) q.focus({preventScroll:true}); }
}
const wake_ = el => $$('canvas[data-pen]', el).forEach(start); // a page starts moving once you arrive on it
function start(c) { // set a drawing going
  const w = +c.dataset.w, run = pop.contains(c) || !!(Turn.now && Turn.now.contains(c)); if (c.classList.contains('crayon')) return void Crayon.title(c, w, JSON.parse(c.dataset.key), +c.dataset.max || 74); c.style.width = w + 'px'; c.style.height = (+c.dataset.h || w * (c.classList.contains('hero') ? 1.03 : .875)) + 'px';
  if (c.dataset.pen === 'body') { const lv = Brain.color(); return void Pen.load('body').then(A => A && Pen.draw(c, A, +c.dataset.f, w, {muscle:(n, path, x) => { const v = lv[MUS[n]] || 0; if (!v) return; x.fillStyle = v >= .99 ? '#ef5340' : v >= .5 ? '#f58d7c' : '#f9c4b9'; x.fill(path, 'evenodd'); }})); }
  if (c.dataset.goal !== undefined) return void Pen.load('hero9').then(G => Pen.play(c, c.dataset.pen, w, {run, beat:t => flex(c, t), over:{under:x => { if (!G || c.dataset.pen === 'hero9') return; const f = Math.round(flex(c, performance.now() / 1000, true) * (G.n - 1)); x.save(); x.setLineDash([7, 8]); x.lineWidth = 2.2; x.lineJoin = 'round'; x.strokeStyle = '#a9b4cf'; Pen.paths(G, f).forEach(([n, p]) => { if (n === 1) x.stroke(p); }); x.restore(); }}}));
  Pen.play(c, c.dataset.pen, w, {run, loop:+c.dataset.loop || 0, still:c.dataset.still === undefined ? undefined : +c.dataset.still});
}
const MUS = ['', 'chest', 'front', 'side', 'rear', 'traps', 'lats', 'back', 'bi', 'tri', 'fore', 'abs', '', 'quads', 'hams', 'glutes', 'calves', 'neck', '', ''];
/** The cover person: stands easy, flexes now and then, and whenever you tap. */
function flex(c, t, same) { if (!same) { c._t = t; if (c._hit === undefined) c._hit = .5; if (c._ask) { c._ask = 0; c._hit = t; } if (t - c._hit > 9) c._hit = t; } const k = c._t - c._hit; return k < 0 ? 0 : Pen.beat(Math.min(k, 3.79), .8, 1.3, .9, .8); }

const pool = new Map(); let poolT;
function near(dir) { const p = page + dir; if (page === HELLO || p < COVER || p > SETUP) return null; const e = pool.get(p); if (e && !e._old) { pool.delete(p); return e; } return make(p); }
function stale() { pool.forEach(e => e._old = true); clearTimeout(poolT); poolT = setTimeout(stock, 600); }
function stock() { if (Turn.busy || document.hidden) return; [1, -1].forEach(d => { const p = page + d; if (page === HELLO || p < COVER || p > SETUP) return; const e = pool.get(p); if (!e || e._old) pool.set(p, make(p)); }); pool.forEach((e, p) => { if (Math.abs(p - page) > 1) pool.delete(p); }); }
const draw = () => { fill(Turn.now); tabs(); pulse(); };
function go(p) { if (p === page && !Turn.busy) return; Turn.finish(); if (p === page) return; const dir = p > page ? 1 : -1, e = Math.abs(p - page) === 1 && page !== HELLO ? near(dir) : make(p); Turn.go(e, dir, Math.abs(p - page) - 1); }
function arrived(p) { page = p; fresh = fix = null; Pen.pause = false; wake_(Turn.now); tabs(); stale(); pulse(); }
const STAR = '<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M15 2.5L18.8 11L28 12L21 18.2L23 27.4L15 22.6L7 27.4L9 18.2L2 12L11.2 11Z" fill="#f2b705" stroke="#a87400" stroke-width="1.8" stroke-linejoin="round"/></svg>', BOOK = '<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M6 4H24V26H6Z" fill="#d8402f" stroke="#7f2016" stroke-width="2" stroke-linejoin="round"/><path d="M10 10H20M10 14H17" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>';
function tabs() {
  if (page === HELLO) { $('#tabs').innerHTML = ''; return; } const did = Brain.doneIn(S.round), T = (p, c, ic, n, l, cls = '') => `<button class="tab${cls}" style="--c:${c}" data-go="${p}" aria-label="${l}" ${page === p || (p === COVER && page > BIG) ? 'aria-current="page"' : ''}>${ic}${n}</button>`;
  $('#tabs').innerHTML = T(COVER, '#e9e2cd', BOOK, 'Cover', 'Cover') + DAYS.map((D, i) => T(i, D.c, `<b>${i + 1}</b>`, D.n, `Day ${i + 1}, ${D.n}${S.next === i ? ', next up' : did.has(i) ? ', done' : ''}`, S.next === i ? ' nx' : did.has(i) ? ' ok' : '')).join('') + T(BIG, '#fff3b8', STAR, 'Gains', 'Am I getting big?');
}

const title = (lines, max) => `<canvas class="crayon" data-w="${stage.clientWidth - 40}" data-max="${max || 74}" data-key="${esc(JSON.stringify(lines))}" role="img" aria-label="${esc(lines.join(' '))}"></canvas>`, poss = n => n + (/s$/i.test(n) ? '’' : '’s'), hero = () => Math.round(Brain.grow() * 9);
let me = {name:'', lvl:''};
function hello() {
  const H = stage.clientHeight, W = stage.clientWidth - 40, top = h => `${title(['Gym 101'], 66)}<p class="dim" style="text-align:center;margin-top:-6px">by Atreyu</p>${ink('hero4', Math.max(H < 560 ? 116 : 150, Math.min(W, 380, (H - h) / 1.03)), 'class="hero" data-goal data-do="flex"')}`;
  // on iPhone the icon keeps its own notebook, so that comes first
  if (iOS && !alone && !me.here) return `${top(420)}<h2 class="sec" style="margin-top:14px">First, put it on your phone</h2><ol class="les"><li><b>Open the Share menu</b>in Safari.</li><li><b>Tap “Add to Home Screen”</b>Scroll down a little to find it.</li><li><b>Open Gym 101 from there</b>It works with no signal.</li></ol><div style="text-align:center"><button class="lnk" data-do="here">Just use it here</button></div>`;
  return `${top(512)}<p class="lab" style="margin-top:8px">This notebook belongs to</p><input class="fld" id="nm" maxlength="16" autocomplete="given-name" autocapitalize="words" enterkeyhint="done" placeholder="your name" aria-label="Your name" value="${esc(me.name)}">
  <p class="lab">Lifted before?</p><div class="pick"><button data-do="lvl" data-v="new" aria-pressed="${me.lvl === 'new'}">No, I’m new</button><button data-do="lvl" data-v="old" aria-pressed="${me.lvl === 'old'}">Yes, a while</button></div>
  <div style="margin-top:18px">${big('Start', 'data-do="begin"', '#2f8a3c')}</div><p class="sm dim" style="margin-top:12px">Injured or got a health condition? Ask a doctor first. Sharp pain means stop.</p>`;
}
function cover() {
  const n = S.next, D = DAYS[n], [a, b] = Brain.count(n), off = S.log.length ? Brain.ago(S.log[S.log.length - 1].t) : 0, did = S.log.length && !off, W = stage.clientWidth - 40, w = Math.max(210, Math.min(W, 440, (stage.clientHeight - 322) / 1.03));
  return `${title([poss(S.name), 'Workouts'])}${ink('hero' + hero(), w, `class="hero" data-goal data-do="flex" role="img" aria-label="A drawing of you that gets bigger as you do"`)}<div class="foot">
  ${big(a ? `Back to ${D.n}` : did ? `Next: ${D.n} day` : D.rest ? 'Rest day' : `Start ${D.n} day`, `data-go="${n}"`, D.k, a ? `${a} of ${b} sets done` : did ? 'You’re done for today' : D.rest ? 'You grow today' : off >= 3 ? `${off} days off. No problem, pick it up here` : `Week ${Brain.week()} · about ${Brain.mins(Brain.plan(n))} minutes`)}
  <div class="links" style="margin-top:4px"><button class="lnk" data-go="${G101}">How it works</button><button class="lnk" data-do="share">Send to a friend</button><button class="lnk" data-go="${SETUP}">Settings</button></div></div>`;
}

/* a lifting day */
const OUT = ['M4 6L56 4L57 52L5 54Z', 'M5 4L55 6L54 54L4 52Z', 'M6 5L55 4L57 51L3 54Z', 'M4 5L56 6L55 53L6 52Z'];
const now = (d, P) => P.find(p => p.slot === open[d]) || P.find(p => !p.done || !p.feel) || P[P.length - 1];
function day(d) {
  const D = DAYS[d], P = Brain.plan(d), p = now(d, P), [a, b] = Brain.count(d), all = P.every(q => q.done);
  return `<header class="dh"><div><h1>${D.n}</h1><p>${D.t}</p></div><button class="dots" data-do="menu" aria-label="Options">${DOTS}</button></header>${card(d, p)}${rows(d, P, p)}
  <div class="end">${all ? big('Done', 'data-do="finish"', '#2f8a3c') : a ? '<button class="lnk" data-do="finish">Finish early</button>' : ''}</div>`;
}
const rows = (d, P, p) => `<div class="list">${P.map((q, k) => `<button class="row${q.done ? ' ok' : ''}${q === p ? ' now' : ''}" data-do="open" data-v="${q.slot}" ${q === p ? 'aria-current="true"' : ''}><i>${k + 1}</i><span>${q.e.n}</span></button>`).join('')}</div>`;
let ruler; const wide_ = t => { ruler ??= document.createElement('canvas').getContext('2d'); const f = innerWidth < 360 ? 40 : 48; ruler.font = `${f}px Hand`; return Math.ceil(ruler.measureText(t || '0').width + 14); };
function card(d, p) {
  const {e, id, s} = p, up = Brain.beat(p), W = show_(up ? 28 : 0), n = s.filter(Boolean).length, nx = s.findIndex(v => !v), R = S.rest && S.rest.d === d && S.rest.slot === p.slot ? S.rest : null, fx = fix && fix.slot === p.slot && s[fix.k] ? fix.k : -1, zz = s.filter(Boolean).pop();
  return `<section id="card"><div class="move">${ink(id, W, `data-do="how" role="img" aria-label="${esc(e.n)}, moving drawing"`)}</div><div class="nm"><h2${e.n.length > 13 ? ' class="long"' : ''}>${e.n}</h2><div class="mini"><button data-do="how">How</button>${swaps(p).length ? '<button data-do="swaps">Swap</button>' : ''}</div></div><p class="cue">${e.ps ? '<b class="mk">Each side.</b> ' : ''}${e.c}</p>
  ${e.u === 'bw' ? '<p class="none">No weight</p>' : `<div class="wt"><button class="stp" data-do="wt" data-v="-1" aria-label="Less weight">${MINUS}</button><label><input inputmode="decimal" maxlength="5" id="wt" style="width:${wide_(lb(p.w))}px" value="${lb(p.w)}" aria-label="Weight"><small>${unit(e)}</small></label><button class="stp" data-do="wt" data-v="1" aria-label="More weight">${PLUS}</button></div>`}${up && !p.done ? `<p class="up">${UP}Go up ${up.w ? `${lb(up.w)} lb` : reps(up.r)} today</p>` : ''}
  <div class="sets">${s.map((v, k) => `<label class="bx${v ? ' on' : k === nx ? ' nx' : ''}${k === fx ? ' fx' : ''}${fresh === p.slot + k ? ' new' : ''}"${R && R.i === k ? ' data-rest' : ''}><svg viewBox="0 0 60 58" preserveAspectRatio="none" aria-hidden="true"><path class="o" d="${OUT[k % 4]}"/></svg><i></i><b>${v ? v[0] : p.aim}</b><u>reps</u><svg viewBox="0 0 60 58" aria-hidden="true"><path class="t" d="M11 31L25 47L54 7"/></svg><input type="checkbox" switch data-set="${k}" ${v ? 'checked' : ''} aria-label="Set ${k + 1}, ${reps(v ? v[0] : p.aim)}${v ? ', saved. Tap to change' : ''}"></label>`).join('')}</div>
  ${fx >= 0 ? fixer(p, fx) : p.done ? feel(p) : `<div class="say" id="say" data-w="${esc(n ? saved(zz) : wait(p))}">${R ? R.end > Date.now() ? n ? saved(zz) : wait(p) : '<b>Go!</b>' : say(p, n)}</div>`}</section>`;
}
const reps = n => `${n} rep${n === 1 ? '' : 's'}`;
const warmup = p => { const w = Brain.warm(p); return w ? `Warm up first: 10 easy reps at ${lb(w)}.` : ''; };
/** While you rest: it is saved, and how to fix the number. Before a new lift: warm up, or what is coming. */
const saved = v => `<span>Saved. Not ${v[0]}? Tap the ${CHK} box.</span>`, wait = p => warmup(p) || (p.first ? `Next: ${reps(p.r)}. Too easy? Tap +.` : 'Rest');
function say(p, n) {
  const l = p.last; if (n) return `Do ${p.aim}, then tap the next box.`; if (p.first) return `Do ${p.r}, then tap the box. Too easy? Tap +.`;
  return warmup(p) || (l && l.r.length && !p.e.neck ? `Last time: ${new Set(l.r).size > 1 ? l.r.join(', ') : reps(l.r[0])}${l.w ? ` at ${lb(l.w)} lb` : ''}${l.f === 'h' ? ', hard' : ''}.` : `Do ${p.r}, then tap the box.`);
}
/** Got more or fewer than it said? Tap the ticked box and set the real number. */
const fixer = (p, k) => `<div class="fix"><p>Set ${k + 1}. How many did you get?</p><div class="wt"><button class="stp" data-do="rep" data-v="-1" aria-label="One less">${MINUS}</button><span class="n"><b>${p.s[k][0]}</b><small>reps</small></span><button class="stp" data-do="rep" data-v="1" aria-label="One more">${PLUS}</button></div><div class="two"><button class="lnk" data-do="erase">Erase this set</button><button class="fine" data-do="fixed">OK</button></div></div>`;
/** Next time: up, the same or lighter. */
function coming(p) {
  const n = Brain.next(p, p.feel), v = `<b class="nu">${n.w ? `${lb(n.w)} lb × ${n.r}` : reps(n.r)}</b>`; if (n.w > p.w || (n.w === p.w && p.feel !== 'h' && n.r > Brain.got(p)[0])) return `<span class="hi">${UP}Next time go up: ${v}</span>`;
  return n.w < p.w ? `<span>Next time go lighter: ${v}</span>` : `<span>Next time, same again: ${v}</span>`;
}
function feel(p) {
  const B = (f, t, c) => `<button style="--c:${c}" data-do="feel" data-v="${f}" aria-pressed="${p.feel === f}">${FACE[f]}${t}</button>`;
  return `<div class="say" id="say">${p.feel ? p.e.neck ? 'Got it.' : coming(p) : '<b>How was it?</b>'}</div><div class="feel" role="group" aria-label="How was it?">${B('e', 'Easy', '#2f8a3c')}${B('g', 'Good', '#2257a8')}${B('h', 'Too hard', '#c93424')}</div>`;
}
const swaps = p => [...new Set([p.slot, L[p.slot].free, ...(L[p.slot].sw || []), ...(p.e.sw || [])])].filter(q => q && q !== p.id).slice(0, 3);
function rest(d) {
  const D = DAYS[d], P = Brain.plan(d), p = P.length && open[d] ? now(d, P) : null, pro = Brain.protein(), nx = S.next === d, W = Math.max(150, Math.min(stage.clientWidth - 46, (stage.clientHeight - (P.length ? 474 : 428)) / .875));
  return `<header class="dh"><div><h1>Rest</h1><p>${D.t}</p></div></header>${p ? card(d, p) + rows(d, P, p) : `<div class="move">${ink(d === 3 ? 'nap' : 'walk', W, d === 3 ? '' : 'data-loop="1.15"')}</div><ul class="les"><li><b>Eat</b>Like a lifting day. ${pro ? `About ${pro} g of protein.` : 'Protein at every meal.'}</li><li><b>Sleep</b>7 hours or more. Muscle gets built now.</li><li><b>Walk</b>20 to 30 minutes, easy.</li></ul>${P.length ? '<button class="lnk" data-do="open" data-v="nfr">Extra: 5 minutes of neck</button>' : ''}`}
  <div class="end">${nx ? big('I rested', 'data-do="finish"', D.k) : big(`Go to ${DAYS[S.next].n} day`, `data-go="${S.next}"`, DAYS[S.next].k)}</div>`;
}

/* is it working? */
function progress() {
  const l = Brain.verdict(), W = wide(), [word, k] = {yes:['Yes', '#2f8a3c'], almost:['Almost', '#cf6a00'], no:['Not yet', '#c93424'], soon:['Too soon', '#2257a8']}[l.say], pro = Brain.protein(), bw = Math.min(150, (W - 10) / 2), C = {2:'#4fae4a', 1:'#f2bd1d', 0:'#dc4a35', '-1':'#d3d8e3'};
  const FIX = {show:[l.r7 ? `You lifted ${l.r7} time${l.r7 > 1 ? 's' : ''} this week. Aim for 4 or 5.` : 'Do the next page. Nothing else matters until you show up.', `data-go="${S.next}"`, 'Open it'], weigh:['Weigh in twice a week, in the morning. Then I can tell if you eat enough.', 'data-do="weigh"', 'Weigh in'], more:[`Eat a bit more: one extra snack a day, like milk and a banana.${pro ? ` Get about ${pro} g of protein.` : ''}`, '', ''], less:['You’re gaining faster than muscle can grow. Drop one snack a day.', '', ''], push:['Push closer. Stop with 1 or 2 reps left in you, not 5.', `data-go="${S.next}"`, 'Open the next page'], none:['Change nothing. Keep turning pages.', '', '']}[l.fix];
  const up = Object.keys(S.best).map(id => { const q = L[id] ? Brain.history(id) : []; return q.length > 1 ? {id, a:q[0], b:q.reduce((m, v) => v[1] > m[1] ? v : m)} : null; }).filter(q => q && q.b[1] > q.a[1] * 1.005).sort((x, y) => y.b[1] / y.a[1] - x.b[1] / x.a[1]).slice(0, 6), F = v => v[2] ? `${lb(v[2])} × ${v[3]}` : `${v[3]} reps`, R = (v, t) => `<div class="lit"><i style="background:${C[v]}"></i><span>${t}</span></div>`;
  return `<h1 class="sec" style="margin-top:0">Am I getting big?</h1><p class="word" style="color:${k}">${word}</p><p class="note">${FIX[0]}${FIX[2] ? `<br><button class="lnk" ${FIX[1]}>${FIX[2]}</button>` : ''}</p>
  ${R(l.show, `${l.r7} workout${l.r7 === 1 ? '' : 's'} in the last 7 days`)}${R(l.scale, !l.t ? 'Body weight: weigh in for 2 weeks' : `Body weight ${l.t.rate >= 0 ? 'up' : 'down'} ${Math.abs(l.t.rate).toFixed(1)} lb a week`)}${R(l.strong, l.strong < 0 ? 'Strength: shows after week 2' : `Stronger on ${l.up} of ${l.all} lifts`)}
  <h2 class="sec">Muscles this week</h2><div class="map">${ink('body', bw, 'data-f="0" data-h="' + bw * 1.75 + '" role="img" aria-label="Front of the body, worked muscles in red"')}${ink('body', bw, 'data-f="1" data-h="' + bw * 1.75 + '" role="img" aria-label="Back of the body, worked muscles in red"')}</div>
  ${l.fix === 'weigh' && S.bw.length < 2 ? '' : `<h2 class="sec">Body weight</h2>${S.bw.length > 1 ? graph(S.bw.slice(-40), W) : ''}${l.fix === 'weigh' ? '' : '<button class="lnk" data-do="weigh">Weigh in</button>'}`}
  ${up.length ? `<h2 class="sec">Then and now</h2><ul class="kv">${up.map(q => `<li><span>${L[q.id].n}</span><span>${F(q.a)}${ARR}<b class="nu">${F(q.b)}</b></span></li>`).join('')}</ul>` : ''}`;
}
function graph(b, w) { const h = 132, x0 = Brain.num(b[0][0]), x1 = Math.max(x0 + 7, Brain.num(b[b.length - 1][0])), y = b.map(q => q[1]), lo = Math.min(...y) - 1, hi = Math.max(...y) + 1, X = d => 6 + (Brain.num(d) - x0) / (x1 - x0) * (w - 74), Y = v => 14 + (hi - v) / (hi - lo) * (h - 42), p = b.map(q => [X(q[0]), Y(q[1])]), e = p[p.length - 1]; return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Body weight from ${lb(y[0])} to ${lb(y[y.length - 1])} pounds"><path d="M${p.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="#1f2f63" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${p[0][0]}" cy="${p[0][1]}" r="4" fill="#1f2f63"/><circle cx="${e[0]}" cy="${e[1]}" r="6.5" fill="#d8321f"/><text x="${e[0] + 11}" y="${e[1] + 7}" font-size="22" fill="#1f2f63">${lb(y[y.length - 1])}</text><text x="0" y="${h - 4}" font-size="17" fill="#5d6684">${nice(b[0][0])}</text><text x="${e[0]}" y="${h - 4}" font-size="17" text-anchor="middle" fill="#5d6684">${nice(b[b.length - 1][0])}</text></svg>`; }

const PROOF = [['More hard sets a week builds more muscle. How you spread them out barely matters, so a late page is fine.', 'https://sportrxiv.org/index.php/server/preprint/view/460'], ['Stopping 1 or 2 reps early grew legs about as well as going all out.', 'https://doi.org/10.1080/02640414.2024.2321021'], ['Resting more than a minute helps a little. Past 90 seconds there’s no clear extra.', 'https://doi.org/10.3389/fspor.2024.1429789'], ['A few hard sets still work when you’re short on time.', 'https://doi.org/10.1007/s40279-021-01490-1'], ['A planned week off didn’t add muscle and cost some strength, so there isn’t one here.', 'https://doi.org/10.7717/peerj.16777']];
function lessons() {
  const pro = Brain.protein(); return `<h1 class="sec" style="font-size:34px;margin-top:0">How it works</h1><ol class="les">
  <li><b>Open today’s page.</b>The cover takes you there. Missed a day? Just do the next page.</li><li><b>Do what it says, then tap the box.</b>It saves right away. Got more or fewer? Tap that box again and fix the number.</li><li><b>Stop when you could only do 1 or 2 more.</b>If you had 5 left, it was too light.</li><li><b>Tap easy, good or too hard.</b>It tells you when to go up. That’s how you grow.</li>
  <li><b>Eat and sleep.</b>Protein at every meal, ${pro ? `about ${pro} g a day` : 'about 0.8 g a day per pound you weigh'}. Sleep 7 hours or more.</li><li><b>Sore is fine. Sharp pain isn’t.</b>Sharp or joint pain: stop and tap Swap. Chest pain or feeling faint: stop and get help.</li></ol>
  <p class="dim sm" style="margin-top:12px">You’ll feel stronger in 2 or 3 weeks. Seeing it takes most people 2 to 3 months.</p><div class="end">${big('Send to a friend', 'data-do="share"', '#c2307a')}</div>
  <details style="margin-top:14px"><summary>Why this works</summary><ul>${PROOF.map(([t, u]) => `<li>${t} <a href="${u}" target="_blank" rel="noopener">Study</a></li>`).join('')}<li class="dim">No plan can promise a size. This isn’t medical advice.</li></ul></details>`;
}
const G = (k, on, t, s = '') => `<button class="tog" role="switch" data-do="${k}" aria-checked="${!!on}"><span>${t}${s ? `<small>${s}</small>` : ''}</span><i></i></button>`;
function setup() {
  return `<h1 class="sec" style="margin-top:0">Settings</h1>${G('snd', S.set.snd, 'Sounds')}${S.set.snd && iOS ? G('loud', S.set.loud, 'Play on silent', 'Can pause your music') : ''}${Brain.lifted() < 10 ? G('newb', S.lvl === 'new', 'I’m new', '2 sets of each lift for 10 workouts') : ''}
  <h2 class="sec">Name</h2><input class="fld" id="nm2" maxlength="16" value="${esc(S.name)}" aria-label="Your name" autocomplete="off" enterkeyhint="done">
  <h2 class="sec">Backup</h2><p class="sm">Everything is saved on this phone only. Deleting the icon deletes it.</p><div class="links" style="justify-content:flex-start"><button class="lnk" data-do="copy">Copy backup</button><button class="lnk" data-do="paste">Restore</button><a class="lnk" href="workout-notebook.pdf" target="_blank" rel="noopener">Paper version</a></div><div id="bk"></div>
  ${alone ? '' : `<h2 class="sec">Put it on your Home Screen</h2><p class="sm">${droid ? 'Open the browser menu, then tap “Add to Home screen.”' : 'In Safari, open the Share menu, then tap “Add to Home Screen.”'} Then it works with no signal.</p>`}
  <button class="lnk" data-do="wipe">Erase the notebook</button>`;
}

/* ---------- pop-ups ---------- */
function toast(msg, back, word = 'Undo', ms = back ? 7000 : 3800) { clearTimeout(toastT); undo = back || null; $('#toast').innerHTML = `<div class="toast"><span>${esc(msg)}</span>${back ? `<button data-do="undo">${word}</button>` : ''}</div>`; toastT = setTimeout(() => { $('#toast').innerHTML = ''; undo = null; }, ms); }
function show(html, lock) { pop.innerHTML = `<div class="pop" tabindex="-1" autofocus>${lock ? '' : `<button class="x" data-do="shut" aria-label="Close">${X}</button>`}${html}</div>`; pop.dataset.lock = lock ? '1' : ''; if (!pop.open) pop.showModal(); Pen.only = pop; wake_(pop); }
const shut = () => { if (pop.open) pop.close(); pop.innerHTML = ''; }, PW = () => Math.min(Math.min(430, innerWidth - 24) - 36, innerHeight * .37 / .875);
const snap = () => { const j = JSON.stringify(S), p = page; return () => { S = Brain.set(JSON.parse(j)); pool.clear(); open = {}; fix = null; shut(); if (p !== page) go(p); else draw(); stale(); }; };
function report(r, back) {
  const like = Brain.like(r.vol), D = DAYS[r.d], due = Brain.weighDue(), w = Brain.weight();
  show(`<div class="stamp">${TICK}<div><h2>${D.n} done</h2><p class="dim">${r.five ? 'All 5 this week!' : `${r.a} set${r.a === 1 ? '' : 's'}`}</p></div></div>${r.vol ? `<p style="margin-top:12px">You moved <b class="nu">${Math.round(r.vol).toLocaleString('en-US')} lb</b>.${like ? `<br>That’s about ${like}.` : ''}</p>` : ''}${r.higher ? `<p class="up" style="justify-content:flex-start;margin-top:12px">${UP}<span>Next time you go up on ${r.higher === r.of && r.of > 1 ? `all ${r.of}` : `${r.higher} of ${r.of}`} lifts.</span></p>` : ''}
  ${due ? `<p style="margin-top:14px">Body weight today? <span class="dim">You can skip it.</span></p><div style="display:flex;align-items:baseline;gap:8px"><input class="fld" id="bw" inputmode="decimal" maxlength="5" placeholder="${w ? lb(w) : '170'}" aria-label="Body weight in pounds" style="width:120px">lb</div><p class="dim" id="bwm"></p>` : ''}${big('Done for today', 'data-do="turn"', D.k)}<div style="text-align:center"><button class="lnk" data-do="back">Not done yet</button></div>`, true);
  pop._back = back; setTimeout(() => { Snd.best(); confetti(); }, 160);
}
function confetti() { // ink dots
  if (calm.matches) return; const c = document.createElement('canvas'), w = innerWidth, h = innerHeight, k = Pen.DPR, r = Math.random, t0 = performance.now(); c.className = 'conf'; c.width = w * k; c.height = h * k; c.style.width = w + 'px'; c.style.height = h + 'px'; const x = c.getContext('2d'); x.scale(k, k); pop.append(c);
  const P = Array.from({length:54}, (_, i) => ({x:w / 2 + (r() - .5) * 90, y:h * .36, u:(r() - .5) * 620, v:-240 - r() * 440, a:r() * 6, s:(r() - .5) * 13, l:8 + r() * 9, c:['#d8321f', '#2257a8', '#f2b705', '#2f8a3c'][i % 4]}));
  const step = t => { const q = (t - t0) / 1000; if (q > 2 || !c.isConnected) return c.remove(); x.clearRect(0, 0, w, h); x.lineCap = 'round'; x.lineWidth = 5; x.globalAlpha = Math.min(1, (2 - q) * 2); P.forEach(p => { const X = p.x + p.u * q * (1 - q * .18), Y = p.y + p.v * q + 640 * q * q, a = p.a + p.s * q; x.strokeStyle = p.c; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * p.l, Y + Math.sin(a) * p.l); x.stroke(); }); requestAnimationFrame(step); }; requestAnimationFrame(step);
}
function how() { const p = P1(), e = p.e; show(`<h2>${e.n}</h2>${ink(p.id, PW())}<div class="how"><p><b>Set up.</b> ${e.s}</p><p><b>Do it.</b> ${e.d.join(' ')}</p><p class="no">${/^Don’t /.test(e.x) ? `<b>Don’t</b> ${e.x.slice(6)}` : `<b>Watch out.</b> ${e.x}`}</p></div>${big('Got it', 'data-do="shut"', DAYS[page].k)}`); }

/* ---------- resting: the countdown lives in the next box ---------- */
let restT, wake;
async function lock(on) { try { if (on && 'wakeLock' in navigator) wake = wake && !wake.released ? wake : await navigator.wakeLock.request('screen'); else if (!on && wake) { const w = wake; wake = null; await w.release(); } } catch (e) {} }
function pulse() {
  clearTimeout(restT); const r = S.rest; if (!r) return; const left = Math.ceil((r.end - Date.now()) / 1000), b = Turn.now && +Turn.now.dataset.p === r.d ? $('[data-rest]', Turn.now) : null, s = b && $('#say', Turn.now);
  if (left < -12) { delete S.rest; Brain.save(); lock(false); if (b) { b.classList.remove('rest', 'go'); $('i', b).style.height = 0; } return; }
  if (left <= 0 && !r.rang) { r.rang = 1; if (left > -3) Snd.bell(); }
  if (b) { const n = $('b', b); b.classList.toggle('rest', left > 0); b.classList.toggle('go', left <= 0); if (left > 0) { n.textContent = clock(left); $('i', b).style.height = `calc((100% - 16px) * ${Math.min(1, 1 - (left - 1) / r.len).toFixed(3)})`; } else { n.textContent = r.reps; $('i', b).style.height = 0; } if (s) s.innerHTML = left > 0 ? s.dataset.w || 'Rest' : '<b>Go!</b>'; }
  restT = setTimeout(pulse, left > 0 ? ((r.end - Date.now()) % 1000 + 1000) % 1000 + 15 : 1000);
}
function startRest(sec, slot, i, reps) { S.rest = {end:Date.now() + sec * 1000, len:sec, d:page, slot, i, reps}; lock(true); }

/* ---------- logging ---------- */
const P1 = () => now(page, Brain.plan(page));
let lastTick = ['', 0];
function tick(k) {
  const P = Brain.plan(page), p = now(page, P), c = Brain.cur(page), a = c.s[p.slot] ??= [], id = page + p.slot + k, t = performance.now(); while (a.length < p.n) a.push(0); open[page] = p.slot; if (lastTick[0] === id && t - lastTick[1] < 500) return draw(); lastTick = [id, t]; // a quick double tap counts once
  if (a[k]) { clearTimeout(feelT); fix = fix && fix.slot === p.slot && fix.k === k ? null : {slot:p.slot, k}; Snd.tap(1); draw(); return see(); } // a ticked box opens its number
  fix = null; if (!Brain.count(page)[0]) c.t0 = 0; c.t0 ||= Date.now(); c.t1 = Date.now(); a[k] = [p.aim, p.w]; (c.id ??= {})[p.slot] = p.id; if (p.first) (c.find ??= {})[p.slot] = 1; if (!L[p.id].neck && p.e.u !== 'bw') S.w[p.id] = p.w; fresh = p.slot + k; Snd.pen(); delete S.rest;
  const i = a.findIndex(v => !v); if (i >= 0) startRest(p.e.r, p.slot, i, p.aim); else { const q = P.find(z => z.slot !== p.slot && !z.done); if (q) startRest(Math.min(p.e.r, 90), q.slot, q.s.findIndex(v => !v), q.r); }
  save(); draw(); fresh = null; see();
}
/** Brings the next thing to tap or read onto the screen. */
function see() { const f = $('.fix,.feel', Turn.now) || $('#say', Turn.now); if (f) f.scrollIntoView({block:'nearest', behavior:calm.matches ? 'auto' : 'smooth'}); }
function setWeight(v) { const p = P1(); if (p.e.u === 'bw') return; v = Math.max(0, Math.min(1500, Math.round(v * 4) / 4)); const c = Brain.cur(page); if (p.first) (c.find ??= {})[p.slot] = 1; if (S.tg[p.id] === undefined) S.tg[p.id] = p.r; S.w[p.id] = v; (c.s[p.slot] || []).forEach(s => { if (s && p.done) s[1] = v; }); save(); }
/** A body weight that makes sense, or a nudge to fix it. */
function pounds(t) { const v = parseFloat(t.replace(',', '.')); if (v >= 60 && v <= 700) return v; $('#bwm').textContent = 'Type it in pounds, like 170.'; $('#bw').focus(); return 0; }
const top_ = () => $('.scroll', Turn.now).scrollTo({top:0, behavior:calm.matches ? 'auto' : 'smooth'});
let feelT;
const ACT = {
  undo() { const u = undo; undo = null; $('#toast').innerHTML = ''; if (u) u(); }, shut, how, flex() { $$('.hero', Turn.now).forEach(c => c._ask = 1); Snd.tap(1); },
  lvl(v) { me.lvl = v; me.name = $('#nm').value; draw(); }, here() { me.here = 1; draw(); },
  begin() {
    const n = $('#nm').value.trim(); if (!n) { $('#nm').focus(); return toast('Write your name first.'); } if (!me.lvl) return toast('Lifted before? Tap one.');
    S.name = n; S.lvl = me.lvl; S.t0 = today(); if (/^atreyu$/i.test(n)) { S.lvl = 'old'; Brain.mine(S); } Brain.save(); $('#toast').innerHTML = ''; try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(() => {}); } catch (e) {} Turn.go(make(COVER), 1);
  },
  open(v) { clearTimeout(feelT); fix = null; open[page] = v; draw(); top_(); },
  wt(v) { const p = P1(), j = Brain.step(p.id), w = p.w; setWeight(+v > 0 ? Math.floor(w / j + 1.001) * j : Math.ceil(w / j - 1.001) * j); Snd.tap(+v); draw(); },
  rep(v) { const p = P1(), s = fix && fix.slot === p.slot && (Brain.cur(page).s[p.slot] || [])[fix.k]; if (!s) return; s[0] = Math.max(1, Math.min(99, s[0] + +v)); s[2] = 1; const r = S.rest; if (r && r.d === page && r.slot === p.slot) r.reps = P1().aim; Snd.tap(+v); save(); draw(); },
  fixed() { fix = null; Snd.tap(1); draw(); },
  erase() { const p = P1(), c = Brain.cur(page); if (!fix || !c.s[p.slot]) return; c.s[p.slot][fix.k] = 0; fix = null; delete S.rest; if (c.feel) delete c.feel[p.slot]; Snd.rub(); save(); draw(); },
  feel(v) {
    const p = P1(), c = Brain.cur(page), d = page; (c.feel ??= {})[p.slot] = v; open[page] = p.slot; Snd.tap(1); save(); draw(); clearTimeout(feelT);
    feelT = setTimeout(() => { if (page !== d || Turn.busy || pop.open) return; const P = Brain.plan(d), i = P.findIndex(q => q.slot === p.slot), q = P.find((z, k) => k > i && !z.done) || P.find(z => !z.done); if (q) ACT.open(q.slot); else if (!DAYS[d].rest) ACT.finish(); else { open[d] = undefined; draw(); top_(); } }, 1100);
  },
  swaps() { const p = P1(); show(`<h2>Swap ${p.e.n.toLowerCase()}</h2>${swaps(p).map(q => `<button class="sw" data-do="swap" data-v="${q}">${ink(q, 108, 'data-still="8"')}<span>${L[q].n}</span></button>`).join('')}`); },
  swap(v) { const p = P1(), c = Brain.cur(page), b = snap(); fix = null; delete c.s[p.slot]; if (c.id) delete c.id[p.slot]; if (c.feel) delete c.feel[p.slot]; if (v === p.slot && !(S.free && L[p.slot].free)) delete S.swap[p.slot]; else S.swap[p.slot] = v; open[page] = p.slot; delete S.rest; save(); shut(); draw(); toast(`${L[v].n} from now on.`, b); },
  menu() { const c = S.cur[page] || {}, D = DAYS[page]; show(`<h2>${D.n} day</h2>${G('quick', c.q, 'Quick version', `${D.q.length} lifts, about 30 minutes`)}${G('free', S.free, 'No machines', 'Dumbbells, a barbell and your body')}<button class="lnk" style="margin-top:8px" data-do="reset">Start this page over</button>`); },
  quick() { const c = Brain.cur(page); fix = null; c.q = c.q ? 0 : 1; open[page] = undefined; save(); draw(); ACT.menu(); }, free() { S.free = S.free ? 0 : 1; open = {}; fix = null; save(); draw(); if (pop.open) ACT.menu(); },
  reset() { const b = snap(); fix = null; delete S.cur[page]; delete S.rest; open[page] = undefined; Snd.rub(); save(); shut(); draw(); top_(); toast('Page cleared.', b); },
  finish() {
    clearTimeout(feelT); const [a] = Brain.count(page), D = DAYS[page]; if (!a && !D.rest) return toast('Do at least one set first.'); const back = snap(), d = page, r = Brain.finish(page); delete S.rest; Brain.save(); lock(false); pool.clear(); open[d] = undefined;
    if (D.rest) go(COVER); else report(r, back);
  },
  turn() { const i = $('#bw'), t = i ? i.value.trim() : ''; if (t) { const v = pounds(t); if (!v) return; ACT.weight(v); } shut(); go(COVER); }, back() { const b = pop._back; shut(); if (b) b(); },
  weight(v) { S.bw = S.bw.filter(b => b[0] !== today()); S.bw.push([today(), Math.round(v * 10) / 10]); S.bw.sort((a, b) => a[0] < b[0] ? -1 : 1); save(); },
  weigh() { const w = Brain.weight(); show(`<h2>Weigh in</h2><p>Morning, before food.</p><div style="display:flex;align-items:baseline;gap:10px"><input class="fld" id="bw" inputmode="decimal" maxlength="5" value="${w ? lb(w) : ''}" placeholder="170" aria-label="Body weight in pounds">lb</div><p class="dim" id="bwm"></p>${big('Save', 'data-do="saveweight"', '#2257a8')}${w ? `<div style="text-align:center"><button class="lnk" data-do="unweigh">Delete ${lb(w)}</button></div>` : ''}`); const i = $('#bw'); i.focus(); i.select(); },
  saveweight() { const v = pounds($('#bw').value); if (!v) return; ACT.weight(v); shut(); draw(); }, unweigh() { const b = snap(); S.bw.pop(); save(); shut(); draw(); toast('Deleted.', b); },
  async share() { const d = {title:'Gym 101 by Atreyu', text:'Free workout notebook. It shows you every lift and tells you the weight.', url:LINK}; try { if (navigator.share) return void await navigator.share(d); } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(LINK); toast('Link copied.'); } catch (e) { show(`<h2>Send this link</h2><input class="fld" style="font:17px Hand" readonly value="${LINK}">`); } },
  snd() { S.set.snd = S.set.snd ? 0 : 1; save(); draw(); Snd.page(); }, loud() { S.set.loud = S.set.loud ? 0 : 1; save(); draw(); Snd.page(); }, newb() { S.lvl = S.lvl === 'new' ? 'old' : 'new'; save(); draw(); },
  async copy() { const j = JSON.stringify(S); try { await navigator.clipboard.writeText(j); toast('Copied. Paste it into your notes app.'); } catch (e) { $('#bk').innerHTML = `<textarea readonly aria-label="Backup text">${esc(j)}</textarea>`; $('#bk textarea').select(); toast('Copy the text in the box.'); } },
  paste() { $('#bk').innerHTML = '<textarea aria-label="Paste your backup" placeholder="Paste your backup here"></textarea><button class="lnk" data-do="load">Load it</button>'; $('#bk textarea').focus(); },
  load() { const o = Brain.parse($('#bk textarea').value); if (!o) return toast('That isn’t a backup from this notebook.'); const b = snap(); S = Brain.set(o); open = {}; pool.clear(); draw(); toast('Backup loaded.', b); },
  wipe() { show(`<h2>Erase everything?</h2><p>Every workout and weight you saved.</p>${big('Erase it all', 'data-do="wipe2"', '#c93424')}`); }, wipe2() { const b = snap(); S = Brain.set(Brain.fresh()); me = {name:'', lvl:''}; pool.clear(); open = {}; shut(); Turn.go(make(HELLO), -1); toast('Erased.', b); }
};

let typedT;
/* ---------- taps ---------- */
document.addEventListener('click', ev => {
  if (ev.target === pop && !pop.dataset.lock) return shut(); const b = ev.target.closest('[data-go],[data-do]'); if (!b) return;
  if (b.dataset.go !== undefined) { if (pop.open) shut(); return go(+b.dataset.go); } const f = ACT[b.dataset.do]; if (f) f(b.dataset.v);
});
document.addEventListener('change', ev => {
  const i = ev.target, q = i.dataset; if (i.id === 'nm2') { const n = i.value.trim(); if (n) { S.name = n; save(); } else i.value = S.name; return; } if (i.id === 'wt') { const v = parseFloat(i.value.replace(',', '.')); if (v >= 0 && v <= 1500) setWeight(v); else if (v > 1500) toast('Type the weight in pounds.'); clearTimeout(typedT); typedT = setTimeout(() => { if (!Turn.busy && document.activeElement !== $('#wt')) draw(); }, 420); return; }
  if (q.set === undefined) return; if (Turn.dragging || Turn.busy) { const p = P1(); i.checked = !!(p && p.s[+q.set]); return; } tick(+q.set);
});
document.addEventListener('input', ev => { if (ev.target.id === 'wt') ev.target.style.width = wide_(ev.target.value) + 'px'; });
document.addEventListener('focusin', ev => { if (ev.target.id === 'wt') ev.target.select(); });
document.addEventListener('focusout', () => setTimeout(() => { if (!document.activeElement || !document.activeElement.matches('input,textarea')) scrollTo(0, 0); }, 80)); // iPhone leaves the page pushed up after the keyboard closes
document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.matches('input:not([type=checkbox])')) { if (ev.target.id === 'bw' && $('[data-do=saveweight]')) ACT.saveweight(); else ev.target.blur(); } if (ev.target.matches('input:not([type=checkbox]),textarea') || pop.open || page === HELLO) return; if (ev.key === 'ArrowRight' && page < SETUP) go(page + 1); if (ev.key === 'ArrowLeft' && page > COVER) go(page - 1); });
pop.addEventListener('cancel', ev => { if (pop.dataset.lock) ev.preventDefault(); }); pop.addEventListener('close', () => { Pen.only = null; });
addEventListener('pointerdown', () => Snd.ready(), {once:true, capture:true});
let seen = today(); document.addEventListener('visibilitychange', () => { if (document.hidden) return; pulse(); if (S.rest && S.rest.end > Date.now()) lock(true); if (today() !== seen) { seen = today(); left_ = Brain.wrap(); Brain.rested(); pool.clear(); fix = null; if (!Turn.busy) draw(); kept(); } });
/** Says so when it closed a page you walked away from. */
function kept() { const l = left_.pop(); left_ = []; if (l) toast(`Saved ${new Date(l.t + 'T12:00').toLocaleDateString('en-US', {weekday:'long'})}’s ${DAYS[l.d].n} page, ${l.a} of ${l.b} sets.`, null, '', 6000); }
let sizeT, box0; addEventListener('resize', () => { clearTimeout(sizeT); sizeT = setTimeout(() => { const k = stage.clientWidth + 'x' + stage.clientHeight; if (k === box0 || document.activeElement && document.activeElement.matches('input:not([type=checkbox]),textarea')) return; box0 = k; pool.clear(); draw(); }, 160); });

/* ---------- open the notebook ---------- */
Promise.all(['Hand', 'Marker', 'Crayon'].map(f => document.fonts.load(`20px ${f}`))).catch(() => {}).then(() => {
  box0 = stage.clientWidth + 'x' + stage.clientHeight; Turn.init(stage, make(page), {near, shown() { Pen.pause = true; }, done:arrived, back(p, el) { Pen.pause = false; pool.set(p, el); }, sound:n => { Snd.page(n < 1 ? .5 : 1); for (let i = 1; i < n; i++) Snd.page(.7, i * .08); }, drag:v => Snd.rustle(v)});
  Pen.pause = false; wake_(Turn.now); tabs(); pulse(); stale(); kept();
  if ('serviceWorker' in navigator && /^http/.test(location.protocol)) { const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').catch(() => {}); if (had) navigator.serviceWorker.controller.postMessage('fill'); navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !window.newer) { window.newer = 1; toast('New version ready.', () => location.reload(), 'Open it', 6e4); } }); }
});
