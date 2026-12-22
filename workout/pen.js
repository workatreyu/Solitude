/* Pen drawings. Every drawing is a stack of flat vector shapes, so it stays sharp at any size and moves smoothly. */
'use strict';
const Pen = (() => {
  const DPR = Math.min(3, Math.max(1, window.devicePixelRatio || 1)), still = matchMedia('(prefers-reduced-motion: reduce)');
  const COL = ['#dfe3ea', '#1f2f63', '#fffdf7', '#cdd8ec', '#4a63a8', '#334a8a', '#ffffff', '#cdd8ec', '#8a9ac2', '#6f81b0', '#33457f', '#1f2f63', '#e3e8f1', '#b3bfd6', '#7d8fbd', '#5e72a6', '#3d5190', '#2a3b72', '#e6d3ac', '#cdb486', '#e8792b', '#c25f1b', '#f9b3a6', '#e2897a', '#ef5340', '#c93424'];
  const files = new Map();
  /** Unpack a drawing file. Shapes shared between frames are stored once. */
  function parse(buf) {
    const v = new DataView(buf), u = p => v.getUint16(p, true); let p = 8; const A = {w:u(0), h:u(2), n:u(4), shapes:[], frames:[]};
    for (let i = u(6); i--;) {
      const n = u(p), q = new Float32Array(n * 2); let x = u(p + 2), y = u(p + 4); p += 6; const step = () => { let d = v.getInt8(p++); if (d === -128) { d = v.getInt16(p, true); p += 2; } return d; };
      for (let k = 0; k < n; k++) { if (k) { x += step(); y += step(); } q[k * 2] = x / 4 - 64; q[k * 2 + 1] = y / 4 - 64; } A.shapes.push(q);
    }
    for (let f = 0; f < A.n; f++) { const L = []; for (let i = v.getUint8(p++); i--;) { const c = v.getUint8(p), m = v.getUint8(p + 1), ids = []; p += 2; for (let k = 0; k < m; k++, p += 2) ids.push(u(p)); L.push([c, ids]); } A.frames.push(L); }
    return A;
  }
  const load = id => { if (!files.has(id)) files.set(id, fetch(`moves/${id}.bin`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(parse).catch(() => { files.delete(id); return null; })); return files.get(id); };
  function trace(path, q) { // smooth line through the middle of every edge
    const n = q.length / 2, m = (a, b) => (a + b) / 2; let i = n - 1; path.moveTo(m(q[i * 2], q[0]), m(q[i * 2 + 1], q[1]));
    for (i = 0; i < n; i++) { const j = (i + 1) % n; path.quadraticCurveTo(q[i * 2], q[i * 2 + 1], m(q[i * 2], q[j * 2]), m(q[i * 2 + 1], q[j * 2 + 1])); } path.closePath();
  }
  /** One frame as ready-to-fill paths: [color number, path]. */
  function paths(A, f) { const F = A.frames[f]; return F.done || (F.done = F.map(([c, ids]) => { const p = new Path2D(); ids.forEach(i => trace(p, A.shapes[i])); return [c, p]; })); }
  function size(c, w, h) { const W = Math.round(w * DPR), H = Math.round(h * DPR); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } c.style.width = w + 'px'; c.style.height = h + 'px'; return c.getContext('2d'); }
  /** Paint frame f to fill the canvas width. paint(color, path, ctx) can take over a color (used for coloring in the body). */
  function draw(c, A, f, w, over) { const h = w * A.h / A.w, x = size(c, w, h), k = w / A.w * DPR; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(k, 0, 0, k, 0, 0); if (over && over.under) over.under(x, A); paths(A, f).forEach(([n, p]) => { if (n >= 100) { if (over && over.muscle) over.muscle(n - 100, p, x); return; } x.fillStyle = COL[n]; x.fill(p, 'evenodd'); }); }

  /* ---------- playing ---------- */
  const ease = t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t);
  const beat = (t, up, top, down, low) => { t %= up + top + down + low; return t < up ? ease(t / up) : t < up + top ? 1 : t < up + top + down ? 1 - ease((t - up - top) / down) : 0; };
  const live = new Set(); let on = false;
  function tick(now) {
    if (!live.size) { on = false; return; } requestAnimationFrame(tick); if (document.hidden || Pen.pause) return;
    live.forEach(P => { if (!P.c.isConnected) return live.delete(P); if (!P.A || Pen.only && !Pen.only.contains(P.c)) return; P.t0 ??= now; const t = (now - P.t0) / 1000, f = P.loop ? Math.floor(t / P.loop % 1 * P.A.n) : Math.round(P.beat(t) * (P.A.n - 1)); if (f !== P.f) { P.f = f; draw(P.c, P.A, f, P.w, P.over); } });
  }
  /** Keep a drawing moving on a canvas. */
  function play(c, id, w, o = {}) {
    live.forEach(P => P.c === c && live.delete(P)); const P = {c, w, f:-1, loop:o.loop, over:o.over, beat:o.beat || (t => beat(t, 1, .3, 1.8, .35))};
    load(id).then(A => { if (!A || P.dead) return; P.A = A; draw(c, A, o.still ?? 0, w, P.over); P.f = o.still ?? 0; if (still.matches && o.still === undefined) return draw(c, A, A.n - 1, w, P.over); if (o.still === undefined && o.run !== false) { live.add(P); if (!on) { on = true; requestAnimationFrame(tick); } } }); return P;
  }
  return {load, play, draw, paths, beat, ease, COL, DPR, pause:false, only:null};
})();
