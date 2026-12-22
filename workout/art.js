/* Crayon drawing. Everything is painted on canvas, then rubbed through a paper texture so the wax skips like a real crayon. */
'use strict';
const Art = (() => {
  const DPR = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
  const rnd = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const mix = (a, b, t) => a + (b - a) * t, RAD = Math.PI / 180;
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };

  /* ---------- paper texture ---------- */
  function lattice(n, cx, cy, r, shear) {
    const g = new Float32Array(cx * cy).map(() => r()), out = new Float32Array(n * n);
    for (let y = 0; y < n; y++) {
      const v = y * cy / n, y0 = v | 0, fy = v - y0, sy = fy * fy * (3 - 2 * fy);
      for (let x = 0; x < n; x++) {
        const u = ((x + (shear ? y : 0)) % n) * cx / n, x0 = u | 0, fx = u - x0, sx = fx * fx * (3 - 2 * fx);
        const a = g[y0 % cy * cx + x0 % cx], b = g[y0 % cy * cx + (x0 + 1) % cx], c = g[(y0 + 1) % cy * cx + x0 % cx], d = g[(y0 + 1) % cy * cx + (x0 + 1) % cx];
        out[y * n + x] = (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy;
      }
    }
    return out;
  }
  const cache = {};
  function tooth(miss) { // alpha = where the wax did not stick
    const key = 't' + miss; if (cache[key]) return cache[key];
    const n = 256, r = rnd(11), a = lattice(n, Math.round(n / (1.3 * DPR)), Math.round(n / (1.3 * DPR)), r), b = lattice(n, Math.round(n / (3.4 * DPR)), Math.round(n / (3.4 * DPR)), r);
    const v = new Float32Array(n * n); for (let i = 0; i < v.length; i++) v[i] = a[i] * .66 + b[i] * .34;
    const s = Float32Array.from(v).sort(), lo = s[Math.floor((1 - miss) * (v.length - 1))], hi = s[Math.floor((1 - miss * .4) * (v.length - 1))];
    const c = canvas(n, n), x = c.getContext('2d'), d = x.createImageData(n, n);
    for (let i = 0; i < v.length; i++) d.data[i * 4 + 3] = 255 * Math.max(0, Math.min(1, (v[i] - lo) / (hi - lo)));
    x.putImageData(d, 0, 0); return cache[key] = c;
  }
  function streaks() { // lighter and darker drag lines
    if (cache.s) return cache.s;
    const n = 256, v = lattice(n, Math.round(n / (2 * DPR)), Math.round(n / (15 * DPR)), rnd(5), true), c = canvas(n, n), x = c.getContext('2d'), d = x.createImageData(n, n);
    for (let i = 0; i < v.length; i++) { const q = v[i] - .5; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = q > 0 ? 255 : 0; d.data[i * 4 + 3] = Math.max(0, Math.abs(q) - .07) * (q > 0 ? 210 : 190); }
    x.putImageData(d, 0, 0); return cache.s = c;
  }
  let shared;
  /** Paint with a solid brush in css pixels, then give it a crayon skin. */
  function wax(ctx, w, h, paint, miss = .24, keep) {
    const W = Math.ceil(w * DPR), H = Math.ceil(h * DPR);
    let c; if (keep) { c = shared = shared || canvas(W, H); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } } else c = canvas(W, H);
    const o = c.getContext('2d'); o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-over'; o.globalAlpha = 1; o.clearRect(0, 0, W, H);
    o.scale(DPR, DPR); o.lineCap = o.lineJoin = 'round'; paint(o);
    o.setTransform(1, 0, 0, 1, 0, 0); o.globalAlpha = 1; o.globalCompositeOperation = 'source-atop'; o.fillStyle = o.createPattern(streaks(), 'repeat'); o.fillRect(0, 0, W, H);
    o.globalCompositeOperation = 'destination-out'; o.fillStyle = o.createPattern(tooth(miss), 'repeat'); o.fillRect(0, 0, W, H);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(c, 0, 0); ctx.restore();
  }
  /** Size a canvas in css pixels and hand back its context. */
  function fit(c, w, h) { const W = Math.ceil(w * DPR), H = Math.ceil(h * DPR); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } c.style.width = w + 'px'; c.style.height = h + 'px'; const x = c.getContext('2d'); x.setTransform(DPR, 0, 0, DPR, 0, 0); x.clearRect(0, 0, w, h); return x; }

  /* ---------- basic marks ---------- */
  function curve(o, p, close) { // smooth path through points
    const n = p.length, at = i => close ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))];
    o.beginPath(); o.moveTo(p[0][0], p[0][1]);
    for (let i = 0; i < (close ? n : n - 1); i++) {
      const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), k = 1 / 6;
      o.bezierCurveTo(b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k, c[0] - (d[0] - b[0]) * k, c[1] - (d[1] - b[1]) * k, c[0], c[1]);
    }
    if (close) o.closePath();
  }
  function poly(o, p, close) { o.beginPath(); p.forEach((q, i) => i ? o.lineTo(q[0], q[1]) : o.moveTo(q[0], q[1])); if (close) o.closePath(); }
  function stroke(o, col, w) { o.strokeStyle = col; o.lineWidth = w; o.stroke(); }
  /** Back-and-forth scribble over a box, drawn up to fraction p. */
  function scribble(o, x, y, w, h, ang, gap, lw, col, p, r) {
    const cx = x + w / 2, cy = y + h / 2, R = Math.hypot(w, h) / 2 + lw, n = Math.ceil(2 * R / gap), pts = [];
    for (let i = 0; i <= n; i++) { const v = -R + i * gap + (r() - .5) * gap * .5, e = R + (r() - .5) * gap * 1.6; pts.push(i % 2 ? [e, v] : [-e, v]); }
    const tot = pts.length - 1, upto = tot * Math.max(0, Math.min(1, p)); if (upto <= 0) return;
    o.save(); o.translate(cx, cy); o.rotate(ang); o.beginPath(); o.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i <= Math.ceil(upto); i++) { const f = Math.min(1, upto - i + 1), a = pts[i - 1], b = pts[i]; o.lineTo(mix(a[0], b[0], f), mix(a[1], b[1], f)); }
    stroke(o, col, lw); o.restore();
  }
  const WAX = ['#d8402f', '#e8792b', '#eab308', '#3f9b49', '#2470c4', '#7a3fb5', '#d13b83'];
  /** Rainbow crayon lettering. Returns the width used. */
  function letters(o, str, x, y, size, cols, seed = 3, wob = 1) {
    const r = rnd(seed); o.font = `${size}px Marker, Hand, cursive`; o.textBaseline = 'alphabetic'; let i = 0;
    for (const ch of str) {
      const w = o.measureText(ch).width, col = Array.isArray(cols) ? cols[i % cols.length] : cols;
      o.save(); o.translate(x + w / 2, y + (r() - .5) * size * .07 * wob); o.rotate((r() - .5) * .16 * wob); o.fillStyle = o.strokeStyle = col; o.lineWidth = size * .035;
      o.fillText(ch, -w / 2, 0); o.strokeText(ch, -w / 2, 0); o.restore(); x += w * .985; if (ch !== ' ') i++;
    }
    return x;
  }
  function measure(str, size) { const o = (measure.o = measure.o || canvas(1, 1).getContext('2d')); o.font = `${size}px Marker, Hand, cursive`; let w = 0; for (const ch of str) w += o.measureText(ch).width * .985; return w; }

  /* ---------- the guy ---------- */
  const SKINS = ['#f6cfae', '#e5aa80', '#c98654', '#99602f', '#64402a'], HAIRS = ['#2d2522', '#5f3d26', '#a8672e', '#dcae3f', '#b8482b', '#8c9199'];
  const me = {skin:1, hair:1, style:0, shirt:'#e8792b'};
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return '#' + ((1 << 24) + (f(n >> 16) << 16) + (f(n >> 8 & 255) << 8) + f(n & 255)).toString(16).slice(1); };
  const pal = () => ({skin:SKINS[me.skin] || SKINS[1], hair:HAIRS[me.hair] || HAIRS[1], shirt:me.shirt, shorts:'#2f55a8', shoe:'#3a3d46', gear:'#555b68', pad:'#7b2f36'});

  const LEN = {tor:24, ua:13, fa:12.5, th:17, sh:17, ft:6.5};
  const dir = (a, l) => [Math.cos(a * RAD) * l, Math.sin(a * RAD) * l], add = (a, b) => [a[0] + b[0], a[1] + b[1]], lerp = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
  function ik(s, tx, ty, l1, l2, b) {
    let dx = tx - s[0], dy = ty - s[1], d = Math.hypot(dx, dy) || .01; const m = l1 + l2 - .02; if (d > m) { dx *= m / d; dy *= m / d; d = m; }
    const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))), k = Math.atan2(dy, dx) + b * a;
    return [[s[0] + Math.cos(k) * l1, s[1] + Math.sin(k) * l1], [s[0] + dx, s[1] + dy]];
  }
  const blend = (a, b, t) => { if (b === undefined) return a; if (typeof a === 'number') return mix(a, b, t); if (Array.isArray(a)) return a.map((v, i) => blend(v, b[i], t)); return a; };
  const pose = (A, B, t) => { const P = {}; for (const k in A) P[k] = blend(A[k], B[k], t); return P; };
  const limb = (from, spec, l1, l2) => spec[0] === 'p' ? ik(from, spec[1], spec[2], l1, l2, spec[3]) : spec[0] === 's' ? ik(from, from[0] + spec[1], from[1] + spec[2], l1, l2, spec[3]) : spec[0] === 'r' ? [[from[0] + spec[1], from[1] + spec[2]], [from[0] + spec[3], from[1] + spec[4]]] : (e => [e, add(e, dir(spec[1], l2))])(add(from, dir(spec[0], l1)));

  /** f(t) paints one frame of a lift in a 100 x 100 box. t: 0 = stretched, 1 = squeezed. */
  function figure(o, F, t, seed, C) {
    const r = rnd(900 + seed * 77), J = .32, q = p => [p[0] + (r() - .5) * 2 * J, p[1] + (r() - .5) * 2 * J];
    const L = (pts, col, w) => { poly(o, pts.map(q)); stroke(o, col, w); };
    const dot = (p, rad, col) => { const a = q(p); o.beginPath(); o.arc(a[0], a[1], rad, 0, 7); o.fillStyle = col; o.fill(); };
    const P = pose(F.A, F.B, t), G = {hands:[], P, L, dot, C, t, o, q};
    const props = when => (F.g || []).forEach(g => { const fn = GEAR[g[0]]; if (fn && (fn.front ? 'f' : fn.last ? 'l' : 'b') === when) fn(G, ...g.slice(1)); });
    const face = (h, d, side, back) => { // d = direction from neck to top of head
      dot(h, 7, C.skin); const up = dir(d, 1), fr = dir(d + 90 * (side ? P.face ?? 1 : 1), 1), at = (a, b) => [h[0] + fr[0] * a + up[0] * b, h[1] + fr[1] * a + up[1] * b];
      const S = me.style, H = C.hair;
      if (S !== 4) {
        if (side) { L([at(-5.4, -1), at(-5.6, 3), at(-2, 6.2), at(2.4, 6.4), at(5, 4.4)], H, S === 1 ? 5.4 : 4.4); if (S === 2) L([at(-5.5, 2), at(-7, -5), at(-6.6, -11)], H, 5); if (S === 3) dot(at(-6.2, 6.4), 3.4, H); if (S === 1) [-6, -3, 1, 4].forEach((a, i) => dot(at(a, 5 + (i % 2) * 1.6), 2.4, H)); }
        else if (back) { dot(h, 7, H); dot(at(0, 1.4), 7, H); if (S === 2) L([at(-4, 0), at(-4.5, -10)], H, 6), L([at(4, 0), at(4.5, -10)], H, 6), L([at(0, 0), at(0, -10)], H, 6); if (S === 3) dot(at(0, 9), 3.6, H); if (S === 1) [-6, -3, 0, 3, 6].forEach(a => dot(at(a, 4), 3, H)); }
        else { L([at(-6, .8), at(-5, 4.6), at(0, 6.6), at(5, 4.6), at(6, .8)], H, S === 1 ? 5 : 4); if (S === 2) L([at(-6.6, 2), at(-7.4, -9)], H, 4), L([at(6.6, 2), at(7.4, -9)], H, 4); if (S === 3) dot(at(0, 9.4), 3.4, H); if (S === 1) [-6, -3, 0, 3, 6].forEach((a, i) => dot(at(a, 5.6 + (i % 2)), 2.5, H)); }
      }
      if (!back) { const ey = .6, hard = t > .55; if (side) { dot(at(3.6, ey), .85, '#2b2b2b'); if (hard) dot(at(4.9, -3.1), 1.15, '#7a2f2a'); else L([at(3.2, -3.3), at(5.4, -2.7)], '#2b2b2b', 1); } else { dot(at(-2.5, ey), .85, '#2b2b2b'); dot(at(2.5, ey), .85, '#2b2b2b'); if (hard) L([at(-1.7, -3.2), at(1.7, -3.2)], '#7a2f2a', 1.7); else L([at(-2, -2.7), at(0, -3.6), at(2, -2.7)], '#2b2b2b', 1); } }
    };
    const leg = (hip, spec, far, toe, fa) => { const [k, a] = limb(hip, spec, LEN.th, LEN.sh), sk = far ? shade(C.skin, -.2) : C.skin; L([hip, k, a], sk, 6.6); L([hip, lerp(hip, k, .72)], far ? shade(C.shorts, -.25) : C.shorts, 9.2); L([a, toe || add(a, dir(fa ?? 0, LEN.ft))], C.shoe, 5); return [k, a]; };
    const HOT = '#ff4d2e', glow = (a, b, w) => { o.globalAlpha = .3 + .6 * t; L([a, b], HOT, w); o.globalAlpha = 1; };
    G.sideOf = (a, b, k) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / d * k, (b[0] - a[0]) / d * k]; return [add(lerp(a, b, .22), n), add(lerp(a, b, .78), n)]; };

    if (F.v === 'f') { // front or back view
      const x = P.x ?? 50, y = P.y ?? 34, hy = P.hy ?? 58, sw = 11.5, lean = P.lean || 0, back = F.back, at = (dx, yy) => { const a = lean * RAD, px = dx, py = yy - 90; return [x + px * Math.cos(a) - py * Math.sin(a), 90 + px * Math.sin(a) + py * Math.cos(a)]; };
      const arm = (s, spec) => { const sh = at(s * sw, y); if (spec[0] === 'j') return [sh, at(s * (sw + spec[1]), y + spec[2]), at(s * (sw + spec[3]), y + spec[4])]; if (spec[0] === 'p') { const m = ik([sh[0], sh[1]], x + s * spec[1], spec[2], LEN.ua, LEN.fa, s * spec[3]); return [sh, ...m]; } const e = [sh[0] + s * Math.cos(spec[0] * RAD) * LEN.ua, sh[1] + Math.sin(spec[0] * RAD) * LEN.ua]; return [sh, e, [e[0] + s * Math.cos(spec[1] * RAD) * LEN.fa, e[1] + Math.sin(spec[1] * RAD) * LEN.fa]]; };
      const R = arm(1, P.a), Q = arm(-1, P.aL || P.a); G.hands = [R[2], Q[2]]; G.arms = [R, Q]; G.top = at(0, y); G.at = at;
      props('b');
      const lg = P.l || [[4.6, hy + 1], [6.4, 74], [7.4, 88]], armsUnder = F.under;
      const drawArms = () => [R, Q].forEach((m, i) => { L(m, C.skin, 5.8); if (F.m && (F.m.includes('bi') || F.m.includes('tri'))) glow(lerp(m[0], m[1], .2), lerp(m[0], m[1], .85), 3); });
      if (armsUnder) drawArms();
      if (!F.nolegs) [1, -1].forEach(s => { const p = lg.map(k => at(s * k[0], k[1])); L(p, C.skin, 6.6); L([p[0], lerp(p[0], p[1], .7)], C.shorts, 9.6); L([p[2], add(p[2], [s * 2.6, 1.6])], C.shoe, 5.2); });
      const top = at(0, y - 1); L([top, at(0, y - 7)], C.skin, 6);
      const sh = [at(-sw - .5, y - 1.5), at(-3.5, y - 4), at(3.5, y - 4), at(sw + .5, y - 1.5), at(sw + .8, y + 5), at(8, hy - 9), at(7.2, hy), at(-7.2, hy), at(-8, hy - 9), at(-sw - .8, y + 5)].map(q); curve(o, sh, true); o.fillStyle = C.shirt; o.fill(); stroke(o, C.shirt, 2.4);
      const M = F.m || [];
      if (M.includes('chest')) { glow(at(-7.5, y + 4), at(-2.4, y + 5), 5.5); glow(at(2.4, y + 5), at(7.5, y + 4), 5.5); }
      if (M.includes('lats')) { glow(at(-8.6, y + 7), at(-6, hy - 9), 5); glow(at(8.6, y + 7), at(6, hy - 9), 5); }
      if (M.includes('back')) glow(at(-4, y + 4), at(4, y + 4), 5);
      if (M.includes('traps')) { glow(at(-8, y - 2.4), at(-3, y - 5), 4); glow(at(8, y - 2.4), at(3, y - 5), 4); }
      if (M.includes('glutes')) { glow(at(-7.6, hy + 1), at(-6, hy + 6), 5); glow(at(7.6, hy + 1), at(6, hy + 6), 5); }
      face(at(P.hx || 0, y - 13 + (P.hd || 0)), -90 + lean, false, back);
      if (!armsUnder) drawArms();
      if (M.includes('side')) [R, Q].forEach((m, i) => { if (!(F.one && i)) { o.globalAlpha = .4 + .6 * t; dot(m[0], 4.6, HOT); o.globalAlpha = 1; } });
      if (M.includes('rear')) [R, Q].forEach(m => { o.globalAlpha = .4 + .6 * t; dot(m[0], 4.4, HOT); o.globalAlpha = 1; });
      props('f');
    } else { // side view, facing right
      const hip = P.h, neck = add(add(hip, dir(P.t, LEN.tor)), P.sh || [0, 0]), hd = P.hd ?? P.t, head = add(neck, dir(hd, 12.6));
      const rel = P.rt ? s => s.map((v, i) => typeof v === 'number' ? v + P.t : v) : s => s;
      let A = limb(neck, rel(P.a), LEN.ua, LEN.fa); const A2 = P.a2 ? limb(neck, rel(P.a2), LEN.ua, LEN.fa) : null;
      if (F.hold) { const n = dir(hd + 90, 9.5); A = ik(neck, head[0] + n[0] - 1, head[1] + n[1], LEN.ua, LEN.fa, F.hold); }
      Object.assign(G, {hands:[A[1]], elbow:A[0], neck, hip, head, hd});
      if (P.l2) G.leg2 = limb(hip, P.l2, LEN.th, LEN.sh); G.leg = limb(hip, P.l, LEN.th, LEN.sh);
      props('b');
      if (P.l2) leg(hip, P.l2, true, P.toe2, P.fa2); if (A2) L([neck, ...A2], shade(C.skin, -.2), 5.4);
      leg(hip, P.l, false, P.toe, P.fa);
      L([neck, add(neck, dir(hd, 6))], C.skin, 5.6); L([hip, neck], C.shirt, 11.5); dot(add(neck, dir(P.t + 180, 2)), 6.3, C.shirt); dot(hip, 5, C.shorts);
      const M = F.m || [], sg = P.face ?? 1, S = (a, b, k, w) => { const s = G.sideOf(a, b, k); glow(s[0], s[1], w); }, [K, AN] = G.leg;
      if (M.includes('chest')) S(lerp(hip, neck, .5), add(neck, dir(P.t, 1)), 4 * sg, 5); if (M.includes('abs')) S(hip, lerp(hip, neck, .62), 3.6 * sg, 4.4);
      if (M.includes('lats')) S(lerp(hip, neck, .25), neck, -3.8 * sg, 5); if (M.includes('back')) S(lerp(hip, neck, .5), neck, -4 * sg, 4.6); if (M.includes('traps')) glow(add(neck, dir(P.t - 100 * sg, 3)), add(neck, dir(hd, 5)), 4.4);
      if (M.includes('quads')) S(hip, K, -2.8, 4); if (M.includes('hams')) S(hip, K, 2.8, 4); if (M.includes('glutes')) glow(add(hip, dir(P.t - 90 * sg, 3.6)), add(hip, dir(P.t - 150 * sg, 4)), 5); if (M.includes('calves')) S(K, AN, 2.4, 3.6);
      if (M.includes('neck')) glow(neck, add(neck, dir(hd, 6)), 5);
      face(head, hd, !F.ff);
      L([neck, ...A], C.skin, 5.8);
      if (M.includes('bi')) S(neck, A[0], F.flip ? 1.6 : -1.6, 3.4); if (M.includes('tri')) S(neck, A[0], F.flip ? -1.7 : 1.7, 3.4);
      if (M.includes('side') || M.includes('rear')) { o.globalAlpha = .4 + .6 * t; dot(neck, 4.6, HOT); o.globalAlpha = 1; }
      props('f');
    }
    props('l');
  }

  /* ---------- gym gear ---------- */
  const f = fn => (fn.front = true, fn), last = fn => (fn.last = true, fn);
  const DB = (G, p, a, s = 1) => { const u = dir(a, 4.6 * s); G.L([add(p, [-u[0], -u[1]]), add(p, u)], G.C.gear, 2); [-1, 1].forEach(k => { const c = add(p, [u[0] * k, u[1] * k]), n = dir(a + 90, 2.7 * s); G.L([add(c, [-n[0], -n[1]]), add(c, n)], G.C.gear, 4 * s); }); };
  const GEAR = {
    floor: G => G.L([[4, 92.5], [96, 92.5]], '#b9b2a0', 1.6),
    line: (G, col, w, ...n) => { const p = []; for (let i = 0; i < n.length; i += 2) p.push([n[i], n[i + 1]]); G.L(p, col === 'pad' ? G.C.pad : col === 'gear' ? G.C.gear : col, w); },
    bench: (G, x1, y1, x2, y2, floorY = 91) => { G.L([[x1, y1], [x2, y2]], G.C.pad, 5); G.L([[mix(x1, x2, .2), mix(y1, y2, .2) + 3], [mix(x1, x2, .2), floorY]], G.C.gear, 2.6); G.L([[mix(x1, x2, .82), mix(y1, y2, .82) + 3], [mix(x1, x2, .82), floorY]], G.C.gear, 2.6); },
    incline: (G, sx, sy, ang, len = 32) => { const e = [sx + Math.cos(ang * RAD) * len, sy + Math.sin(ang * RAD) * len]; G.L([[sx, sy], e], G.C.pad, 5); G.L([[sx - 2, sy + 1], [sx + 13, sy + 1]], G.C.pad, 5); G.L([[mix(sx, e[0], .72), mix(sy, e[1], .72)], [mix(sx, e[0], .5), 91]], G.C.gear, 2.6); G.L([[sx + 7, sy + 3], [sx + 7, 91]], G.C.gear, 2.6); },
    seat: (G, x, y, ang = -95, len = 30) => { const e = [x - 7 + Math.cos(ang * RAD) * len, y + 5 + Math.sin(ang * RAD) * len]; G.L([[x - 7, y + 5], e], G.C.pad, 5); G.L([[x - 8, y + 6.5], [x + 10, y + 6.5]], G.C.pad, 5); G.L([[x, y + 9], [x, 91]], G.C.gear, 3); },
    tower: (G, x, y) => { G.L([[x, y], [x, 92]], G.C.gear, 3.4); const k = (1 - G.t) * 12; [0, 1, 2].forEach(i => G.L([[x - 3.4, 74 - 12 + k + i * 4], [x + 3.4, 74 - 12 + k + i * 4]], '#8b929f', 3)); },
    cable: (G, px, py, i = 0) => { const h = G.hands[i]; G.dot([px, py], 3, G.C.gear); G.L([[px, py], h], '#7d8492', 1.3); },
    cables: (G, px, py, cross) => { [0, 1].forEach(i => { const s = (i ? -1 : 1) * (cross ? -1 : 1); G.dot([50 + s * px, py], 2.6, G.C.gear); G.L([[50 + s * px, py], G.hands[i]], '#7d8492', 1.3); }); },
    topbar: f((G, w, py) => { const [a, b] = G.hands, y = (a[1] + b[1]) / 2; G.L([[50 - w, y + 2], [50 - w + 5, y], [50 + w - 5, y], [50 + w, y + 2]], G.C.gear, 2.8); G.L([[50, py], [50, y]], '#7d8492', 1.4); G.dot([50, py], 3, G.C.gear); }),
    fixedbar: (G, y, w) => { G.L([[50 - w, y], [50 + w, y]], G.C.gear, 3.2); G.L([[50 - w, y], [50 - w, 92]], G.C.gear, 2.4); G.L([[50 + w, y], [50 + w, 92]], G.C.gear, 2.4); },
    db: f((G, a = 0, all) => (all ? G.hands : G.hands).forEach(h => DB(G, h, a))),
    dbend: f(G => G.hands.forEach(h => { G.dot(h, 4.7, G.C.gear); G.dot(h, 1.8, '#a9b0bd'); })),
    db1: f((G, i = 0) => { G.dot(G.hands[i], 4.7, G.C.gear); G.dot(G.hands[i], 1.8, '#a9b0bd'); }),
    dbarm: f(G => { const h = G.hands[0], e = G.elbow, a = Math.atan2(h[1] - e[1], h[0] - e[0]) / RAD; DB(G, h, a + 90); }),
    dbalong: f(G => { const h = G.hands[0], e = G.elbow, a = Math.atan2(h[1] - e[1], h[0] - e[0]) / RAD; DB(G, add(h, dir(a, 3)), a); }),
    rope: f(G => { const h = G.hands[0]; G.dot(h, 2.6, '#c8a165'); }),
    handle: f(G => G.hands.forEach(h => G.dot(h, 2.4, G.C.gear))),
    plateend: f((G, rad = 9) => { const h = G.hands[0]; G.dot(h, rad, G.C.gear); G.dot(h, rad * .36, '#a9b0bd'); }),
    lever: (G, px, py) => { const h = G.hands[0]; G.L([[px, py], h], G.C.gear, 3); G.dot([px, py], 3, G.C.gear); },
    sled: (G) => { const a = G.leg[1], n = dir(-45, 1), u = dir(45, 1), p = q => [a[0] + n[0] * 5 + u[0] * q, a[1] + n[1] * 5 + u[1] * q]; G.L([[50, 78], [92, 36]], '#8b929f', 2.4); G.L([[86, 42], [86, 92]], '#8b929f', 2.4); G.L([[56, 72], [56, 92]], '#8b929f', 2.4); G.L([p(-13), p(10)], G.C.gear, 4.4); const c = [a[0] + n[0] * 13, a[1] + n[1] * 13]; G.dot(c, 9.5, '#d8402f'); G.dot(c, 3, '#a9b0bd'); },
    roller: (G, up) => { const [k, a] = G.leg, d = Math.hypot(a[0] - k[0], a[1] - k[1]), n = [-(a[1] - k[1]) / d, (a[0] - k[0]) / d]; const c = [a[0] - (a[0] - k[0]) / d * 3 - n[0] * 5.4 * up, a[1] - (a[1] - k[1]) / d * 3 - n[1] * 5.4 * up]; G.L([k, c], '#8b929f', 2.2); G.dot(c, 4, G.C.pad); },
    kneepads: f(G => [1, -1].forEach(s => { const k = G.P.l[1]; G.L([[50 + s * (k[0] + 5.4), k[1] - 5], [50 + s * (k[0] + 5.4), k[1] + 5]], G.C.pad, 4.4); })),
    shoulderpad: (G) => { const n = G.neck; G.L([[n[0] - 5, n[1] - 5.5], [n[0] + 3, n[1] - 5.5]], G.C.pad, 4.4); G.L([[n[0] - 5, n[1] - 5.5], [18, n[1] - 5.5]], G.C.gear, 2.6); G.L([[18, 8], [18, 92]], G.C.gear, 3); },
    headplate: last(G => { const n = dir(G.hd + 90, 9), c = add(G.head, n), u = dir(G.hd, 6.5); G.L([add(c, [-u[0], -u[1]]), add(c, u)], G.C.gear, 4.2); }),
    chestdb: f(G => DB(G, G.hands[0], G.P.dba ?? 90)),
    towel: (G) => { const a = G.leg[1]; G.L([[a[0] - 2, a[1] + 4.6], [a[0] + 9, a[1] + 4.6]], '#4aa3d8', 2.6); }
  };
  return {DPR, WAX, SKINS, HAIRS, me, pal, tooth, rnd, mix, shade, canvas, wax, fit, curve, poly, stroke, scribble, letters, measure, figure, pose, add, dir, lerp};
})();
