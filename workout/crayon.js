/* The crayon title. Lettering is painted solid, then rubbed through a paper texture so the wax skips like the real thing. */
'use strict';
const Crayon = (() => {
  const DPR = Math.min(3, Math.max(1, window.devicePixelRatio || 1)), WAX = ['#d8402f', '#e8792b', '#eab308', '#3f9b49', '#2470c4', '#7a3fb5', '#d13b83'], cache = {};
  const rnd = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
  function lattice(n, cx, cy, r, shear) {
    const g = new Float32Array(cx * cy).map(() => r()), out = new Float32Array(n * n);
    for (let y = 0; y < n; y++) { const v = y * cy / n, y0 = v | 0, fy = v - y0, sy = fy * fy * (3 - 2 * fy); for (let x = 0; x < n; x++) { const u = ((x + (shear ? y : 0)) % n) * cx / n, x0 = u | 0, fx = u - x0, sx = fx * fx * (3 - 2 * fx), a = g[y0 % cy * cx + x0 % cx], b = g[y0 % cy * cx + (x0 + 1) % cx], c = g[(y0 + 1) % cy * cx + x0 % cx], d = g[(y0 + 1) % cy * cx + (x0 + 1) % cx]; out[y * n + x] = (a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy; } }
    return out;
  }
  function tex(key, f) { if (cache[key]) return cache[key]; const n = 256, c = canvas(n, n), x = c.getContext('2d'), d = x.createImageData(n, n); f(n, d.data); x.putImageData(d, 0, 0); return cache[key] = c; }
  const tooth = miss => tex('t' + miss, (n, d) => { const r = rnd(11), a = lattice(n, Math.round(n / (1.3 * DPR)), Math.round(n / (1.3 * DPR)), r), b = lattice(n, Math.round(n / (3.4 * DPR)), Math.round(n / (3.4 * DPR)), r), v = a.map((q, i) => q * .66 + b[i] * .34), s = Float32Array.from(v).sort(), lo = s[Math.floor((1 - miss) * (v.length - 1))], hi = s[Math.floor((1 - miss * .4) * (v.length - 1))]; for (let i = 0; i < v.length; i++) d[i * 4 + 3] = 255 * Math.max(0, Math.min(1, (v[i] - lo) / (hi - lo))); });
  const drag = () => tex('s', (n, d) => { const v = lattice(n, Math.round(n / (2 * DPR)), Math.round(n / (15 * DPR)), rnd(5), true); for (let i = 0; i < v.length; i++) { const q = v[i] - .5; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = q > 0 ? 255 : 0; d[i * 4 + 3] = Math.max(0, Math.abs(q) - .07) * (q > 0 ? 210 : 190); } });
  let ruler; function measure(t) { ruler = ruler || canvas(1, 1).getContext('2d'); ruler.font = '100px Crayon'; let w = 0; for (const ch of t) w += ruler.measureText(ch).width * .985; return w / 100; }
  /** Lines of rainbow lettering, each as big as fits, with room for tails. Returns the height used. */
  function title(c, w, lines, max = 74) {
    measure(''); const S = lines.map(t => Math.min(max, (w - 26) / measure(t))), box = lines.map((t, i) => { ruler.font = `${S[i]}px Crayon`; const m = ruler.measureText(t); return [m.actualBoundingBoxAscent, m.actualBoundingBoxDescent]; }), Y = []; S.forEach((s, i) => Y.push(i ? Y[i - 1] + s * .95 : box[0][0] + 9));
    const H = Math.ceil(Y[Y.length - 1] + box[box.length - 1][1] + 9); c.width = Math.ceil(w * DPR); c.height = Math.ceil(H * DPR); c.style.width = w + 'px'; c.style.height = H + 'px';
    const o = c.getContext('2d'), r = rnd(3); o.scale(DPR, DPR); o.lineJoin = 'round'; let above = [], n = 0;
    lines.forEach((t, i) => {
      const s = S[i]; o.font = `${s}px Crayon`; let x = (w - measure(t) * s) / 2, k = 0; const L = [...t].map(ch => { const cw = o.measureText(ch).width, q = {ch, cw, x, k:ch === ' ' ? -1 : k++}; x += cw * .985; return q; });
      const clash = f => L.reduce((a, q) => a + (q.k < 0 ? 0 : above.reduce((b, p) => b + (p.c === (q.k + f) % 7 ? Math.max(0, Math.min(p.x + p.cw * 1.2, q.x + q.cw) - Math.max(p.x - p.cw * .3, q.x)) * (/[gjpqy]/.test(p.ch) ? 3 : 1) : 0), 0)), 0), f = [0, 1, 2, 3, 4, 5, 6].map(d => (n + d) % 7).reduce((a, b) => clash(b) < clash(a) - .5 ? b : a); // no letter sits under one of its own color
      L.forEach(q => { if (q.k < 0) return; q.c = (q.k + f) % 7; o.save(); o.translate(q.x + q.cw / 2, Y[i] + (r() - .5) * s * .07); o.rotate((r() - .5) * .16); o.fillStyle = o.strokeStyle = WAX[q.c]; o.lineWidth = s * .035; o.fillText(q.ch, -q.cw / 2, 0); o.strokeText(q.ch, -q.cw / 2, 0); o.restore(); }); above = L.filter(q => q.k >= 0); n = f + k;
    });
    o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'source-atop'; o.fillStyle = o.createPattern(drag(), 'repeat'); o.fillRect(0, 0, c.width, c.height); o.globalCompositeOperation = 'destination-out'; o.fillStyle = o.createPattern(tooth(.13), 'repeat'); o.fillRect(0, 0, c.width, c.height); return H;
  }
  return {title};
})();
