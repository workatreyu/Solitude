/* Page turning. The sheet folds along the line halfway between its corner and your finger, the way real paper does.
   Flat geometry only (clip + mirror), so every phone draws it the same way. */
'use strict';
const Turn = (() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)'), PAD = 30;
  let stage, api, W = 0, H = 0, now = null, live = null, raf = 0;
  const div = c => { const d = document.createElement('div'); d.className = c; return d; };
  /** Keep the part of a polygon where n·(p - m) <= 0. */
  function cut(p, mx, my, nx, ny) {
    const out = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], u = (a[0] - mx) * nx + (a[1] - my) * ny, v = (b[0] - mx) * nx + (b[1] - my) * ny; if (u <= 0) out.push(a); if ((u < 0 && v > 0) || (u > 0 && v < 0)) { const t = u / (u - v); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }
    return out;
  }
  const css = p => p.length < 3 ? 'polygon(0 0,0 0,0 0)' : `polygon(${p.map(q => `${q[0].toFixed(1)}px ${q[1].toFixed(1)}px`).join(',')})`;
  /** The spine holds the page, so the corner can only reach so far. */
  function hold(P, gy) {
    let [x, y] = P; const pull = (cx, cy, r) => { const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy); if (d > r) { x = cx + dx / d * r; y = cy + dy / d * r; } };
    pull(0, gy, W); pull(0, H - gy, Math.hypot(W, H)); return [x, y];
  }
  function leaf(el, gy) { // a sheet in the air: el = its front, flap = its back
    const flap = div('flap'), back = div('back'), sr = div('sr'), sy = div('sy ' + (gy ? 'lo' : 'hi')), curl = div('curl'), cast = div('cast'); flap.append(sr, sy, back); back.append(curl); return {el, flap, curl, cast, gy, P:[W, gy]};
  }
  function fold(f, P) {
    f.P = P = hold(P, f.gy); const G = [W, f.gy], dx = G[0] - P[0], dy = G[1] - P[1], d = Math.hypot(dx, dy);
    if (d < 1) { f.el.style.clipPath = 'none'; f.flap.style.visibility = f.cast.style.visibility = 'hidden'; return; }
    const nx = dx / d, ny = dy / d, mx = (G[0] + P[0]) / 2, my = (G[1] + P[1]) / 2, k = 2 * (nx * mx + ny * my), ang = Math.atan2(ny, nx);
    f.el.style.clipPath = css(cut([[0, 0], [W, 0], [W, H], [0, H]], mx, my, nx, ny));
    f.flap.style.visibility = f.cast.style.visibility = 'visible';
    f.flap.style.transform = `matrix(${(1 - 2 * nx * nx).toFixed(5)},${(-2 * nx * ny).toFixed(5)},${(-2 * nx * ny).toFixed(5)},${(1 - 2 * ny * ny).toFixed(5)},${(k * nx).toFixed(2)},${(k * ny).toFixed(2)})`;
    f.flap.style.clipPath = css(cut([[0, -PAD], [W + PAD, -PAD], [W + PAD, H + PAD], [0, H + PAD]], mx, my, -nx, -ny));
    const w = Math.min(1, d / 260); f.curl.style.transform = `translate(${mx.toFixed(1)}px,${my.toFixed(1)}px) rotate(${ang}rad) scaleX(${(.25 + .75 * w).toFixed(3)})`;
    f.cast.style.transform = `translate(${mx.toFixed(1)}px,${my.toFixed(1)}px) rotate(${ang}rad) scaleX(${(.2 + .8 * w).toFixed(3)})`; f.cast.style.opacity = Math.min(1, (P[0] + W) / (W * .5)).toFixed(3);
  }
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, soft = t => 1 - Math.pow(1 - t, 3);

  /** Set the sheets up. dir 1 turns forward, -1 turns back. */
  function open(dir, el, low = true, extra = 0) {
    W = stage.clientWidth; H = stage.clientHeight; const gy = low ? H : 0, fs = [], old = now;
    if (dir > 0) { stage.prepend(el); fs.push(leaf(old, gy)); for (let i = 0; i < extra; i++) { const b = div('sheet blank'); old.before(b); fs.push(leaf(b, gy)); } }
    else { for (let i = 0; i < extra; i++) { const b = div('sheet blank'); stage.append(b); fs.unshift(leaf(b, gy)); } stage.append(el); fs.unshift(leaf(el, gy)); }
    // flat parts stack first page on top, folded parts stack the other way round
    const n = fs.length; el.style.zIndex = dir > 0 ? 1 : ''; old.style.zIndex = dir > 0 ? '' : 1;
    fs.forEach((f, i) => { f.el.style.zIndex = 10 + (n - i) * 2; f.cast.style.zIndex = 9 + (n - i) * 2; f.flap.style.zIndex = 40 + i; stage.append(f.cast, f.flap); fold(f, dir > 0 ? [W, gy] : [-W, gy]); });
    stage.classList.add('air'); api.shown(el); return live = {dir, el, old, fs, gy};
  }
  function close(done) {
    const l = live; if (!l) return; cancelAnimationFrame(raf); live = null; const keep = done ? l.el : l.old;
    l.fs.forEach(f => { f.flap.remove(); f.cast.remove(); if (f.el !== keep) f.el.remove(); }); (done ? l.old : l.el).remove(); keep.style.clipPath = keep.style.zIndex = ''; stage.classList.remove('air'); now = keep; if (done) api.done(+keep.dataset.p); else api.back && api.back(+l.el.dataset.p, l.el);
  }
  /** Let the page finish on its own. */
  function fly(done, ms = 520) {
    const l = live, s = l.dir > 0 === done ? -1 : 1, n = l.fs.length, t0 = performance.now(), from = l.fs.map(f => f.P.slice()), lag = 78, far = Math.abs(s * W - from[0][0]) / (2 * W), T = Math.max(190, ms * (.35 + .65 * far)), rest = far > .97, order = i => l.dir > 0 ? i : n - 1 - i;
    let hit = false; cancelAnimationFrame(raf);
    const step = t => {
      let all = true; l.fs.forEach((f, i) => { const k = Math.max(0, Math.min(1, (t - t0 - order(i) * lag) / T)), e = rest ? ease(k) : soft(k); if (k < 1) all = false; const lift = Math.sin(Math.PI * k) * H * (rest ? .15 : .05) * (l.gy ? -1 : 1); fold(f, [from[i][0] + (s * W - from[i][0]) * e, from[i][1] + (l.gy - from[i][1]) * e + lift]); });
      if (all) return close(done); raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  function go(el, dir, extra = 0) {
    if (live) { cancelAnimationFrame(raf); close(live.done !== false); }
    if (still.matches) { const o = now; stage.append(el); o.remove(); now = el; api.shown(el); api.done(+el.dataset.p); return; }
    open(dir, el, true, Math.min(2, extra)); live.done = true; api.sound(1 + Math.min(2, extra)); fly(true, 540);
  }

  /* ---------- your finger ---------- */
  let d = null;
  function down(e) {
    if (e.button || e.isPrimary === false || still.matches || live || e.target.closest('input:not([type=checkbox]),textarea,select,.nl,[data-still]')) { d = null; return; }
    d = {id:e.pointerId, x:e.clientX, y:e.clientY, t:e.timeStamp, on:false, lx:e.clientX, lt:e.timeStamp, v:0};
  }
  function move(e) {
    if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x, dy = e.clientY - d.y, dt = e.timeStamp - d.lt; if (dt > 0) { d.v = d.v * .6 + (e.clientX - d.lx) / dt * .4; d.lx = e.clientX; d.lt = e.timeStamp; }
    if (!d.on) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { d = null; return; } if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
      const dir = dx < 0 ? 1 : -1, el = api.near(dir); if (!el) { d = null; return; }
      const b = stage.getBoundingClientRect(); d.on = true; d.dir = dir; try { stage.setPointerCapture(e.pointerId); } catch (x) {} if (document.activeElement) document.activeElement.blur(); open(dir, el, d.y - b.top > b.height * .42); d.x0 = Math.max(1, d.x - b.left); d.f = dir > 0 ? Math.max(1, Math.min(2.2, W / d.x0)) : 2; d.sx = e.clientX; d.moved = true;
    }
    const g = d.dir > 0 ? W - Math.max(0, d.sx - e.clientX) * d.f : -W + Math.max(0, e.clientX - d.sx) * d.f, bend = Math.min(1, (W - Math.abs(g)) / (W * .5)); fold(live.fs[0], [Math.min(W, g), live.gy + dy * .55 + (live.gy ? -1 : 1) * H * .05 * bend]); api.drag(Math.abs(d.v)); d.g = g;
  }
  function up(e) {
    if (!d || e.pointerId !== d.id) return; const q = d; d = null; if (!q.on) return; api.drag(0); if (!live) return;
    if (e.timeStamp - q.lt > 90) q.v = 0; const ok = e.type !== 'pointercancel' && (q.dir > 0 ? q.v < -.25 || (q.g < W * .62 && q.v < .2) : q.v > .25 || (q.g > -W * .5 && q.v > -.2)); live.done = ok; api.sound(ok ? 1 : .4); fly(ok, 480); hush = performance.now() + 60;
  }
  let hush = 0; // swallow the click that follows a drag
  function init(s, el, a) {
    stage = s; api = a; now = el; stage.append(el); api.shown(el);
    stage.addEventListener('pointerdown', down); stage.addEventListener('pointermove', move); ['pointerup', 'pointercancel'].forEach(k => stage.addEventListener(k, up));
    stage.addEventListener('click', e => { if (performance.now() < hush) { e.preventDefault(); e.stopPropagation(); } }, true);
    addEventListener('resize', () => { if (live) close(live.done !== false); });
  }
  return {init, go, get now() { return now; }, set now(el) { now = el; }, get busy() { return !!live; }, get dragging() { return !!(d && d.on) || performance.now() < hush; }, finish:() => live && close(live.done !== false), _open:open, _fold:fold, get _live() { return live; }, _close:close};
})();
