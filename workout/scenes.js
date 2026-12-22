/* Bigger drawings: the cover, the body you color in, stickers and page doodles. */
'use strict';
const Scene = (() => {
  const {rnd, mix, curve, poly, stroke, scribble, letters, shade, WAX, pal} = Art, RAD = Math.PI / 180;
  const fill = (o, pts, col, w = 0, smooth = true) => { smooth ? curve(o, pts, true) : poly(o, pts, true); o.fillStyle = col; o.fill(); if (w) stroke(o, col, w); };
  const line = (o, pts, col, w, smooth = true) => { smooth && pts.length > 2 ? curve(o, pts) : poly(o, pts); stroke(o, col, w); };
  const dot = (o, x, y, r, col) => { o.beginPath(); o.arc(x, y, r, 0, 7); o.fillStyle = col; o.fill(); };
  const ring = (o, x, y, r, col, w) => { o.beginPath(); o.arc(x, y, r, 0, 7); stroke(o, col, w); };

  /* ---------- the guy on the cover: g = how far he has grown (0..1), up = bar height (0..1) ---------- */
  function hero(o, X, G, S, g, up, C, week, extra = 0, flat, bare) {
    // X = center, G = ground, S = scale, extra = outline padding
    const q = (x, y) => [X + x * S, G + y * S], W = v => (v + extra * 2) * S, col = c => flat || c;
    const sh = mix(31, 59, g), arm = mix(13, 29, g), fore = mix(12, 22, g), thigh = mix(17, 35, g), calf = mix(13, 25, g), neck = mix(14, 37, g), waist = mix(20, 25, g), flare = mix(25, 53, g), hipX = mix(11, 16, g), delt = mix(8, 19, g);
    const y0 = -166, hy = -88;
    const L = (p, c, w) => { poly(o, p.map(v => q(...v))); stroke(o, col(c), W(w)); };
    [1, -1].forEach(s => { L([[s * hipX, hy], [s * (hipX + 7), -44], [s * (hipX + 9), -8]], C.skin, calf); L([[s * hipX, hy + 2], [s * (hipX + 6), -50]], C.shorts, thigh); L([[s * (hipX + 8), -5], [s * (hipX + 20), -4]], C.shoe, 12); });
    L([[0, y0 + 2], [0, y0 - 18]], C.skin, neck);
    const T = [[-sh, y0 + 2], [-neck * .5 - 4, y0 - 9], [neck * .5 + 4, y0 - 9], [sh, y0 + 2], [sh - 1, y0 + 16], [flare, y0 + 34], [waist + 3, hy - 14], [waist, hy + 3], [-waist, hy + 3], [-waist - 3, hy - 14], [-flare, y0 + 34], [-sh + 1, y0 + 16]].map(v => q(...v));
    curve(o, T, true); o.fillStyle = col(C.shirt); o.fill(); stroke(o, col(C.shirt), W(3));
    const hx = sh + (bare ? 5 : 13), by = bare ? y0 + 66 : mix(y0 + 6, y0 - 86, up), hands = [];
    [1, -1].forEach(s => { // arms
      const a = [s * (sh - 2), y0 + 6], b = [s * hx, by], l = 45; let dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy); if (d > 2 * l - 1) { d = 2 * l - 1; }
      const k = Math.atan2(dy, dx) + (bare ? -s : s) * Math.acos(d / (2 * l)), e = [a[0] + Math.cos(k) * l, a[1] + Math.sin(k) * l];
      L([a, e], C.skin, arm); L([e, b], C.skin, fore); const c = q(...a); dot(o, c[0], c[1], (delt + extra) * S, col(C.skin)); hands.push(b);
    });
    const hc = q(0, y0 - 42); dot(o, hc[0], hc[1], (25 + extra) * S, col(C.skin));
    if (flat) return;
    // tank top trim, chest line, number
    if (g > .15) { const p = g * .9; o.globalAlpha = .55 * p; L([[-flare * .62, y0 + 27], [-9, y0 + 33], [-2, y0 + 25]], shade(C.shirt, -.35), 3); L([[flare * .62, y0 + 27], [9, y0 + 33], [2, y0 + 25]], shade(C.shirt, -.35), 3); o.globalAlpha = 1; }
    const num = String(week), n = q(0, y0 + 64); o.save(); o.font = `${26 * S}px Marker, cursive`; o.textAlign = 'center'; o.fillStyle = '#fffdf2'; o.strokeStyle = '#fffdf2'; o.lineWidth = 2 * S; o.fillText(num, n[0], n[1]); o.strokeText(num, n[0], n[1]); o.restore();
    // head
    const at = (x, y) => q(x, y0 - 42 + y), H = C.hair, st = Art.me.style, hl = (p, w) => { curve(o, p.map(v => at(...v))); stroke(o, H, w * S); };
    if (st !== 4) {
      hl([[-23, -2], [-20, -17], [0, -25], [20, -17], [23, -2]], st === 1 ? 17 : 13);
      if (st === 1) [-22, -12, 0, 12, 22].forEach((x, i) => { const c = at(x, -20 - (i % 2) * 5 + Math.abs(x) * .3); dot(o, c[0], c[1], 9 * S, H); });
      if (st === 2) { hl([[-25, -8], [-28, 12], [-26, 32]], 12); hl([[25, -8], [28, 12], [26, 32]], 12); }
      if (st === 3) { const c = at(0, -35); dot(o, c[0], c[1], 11 * S, H); }
    }
    const eye = (x) => { const c = at(x, 0); dot(o, c[0], c[1], 3 * S, '#2b2b2b'); }; eye(-9); eye(9);
    const br = up > .5 ? 3 : 0; line(o, [at(-14, -8), at(-5, -8 + br)], shade(H, -.2), 3 * S); line(o, [at(14, -8), at(5, -8 + br)], shade(H, -.2), 3 * S);
    if (up > .25 && up < .9) { const c = at(0, 12); dot(o, c[0], c[1], 4.6 * S, '#7a2f2a'); } else line(o, [at(-9, 10), at(0, 15), at(9, 10)], '#7a2f2a', 3.4 * S);
    if (bare) return;
    // bar and plates
    const plates = 1 + Math.round(g * 4), half = 122, bend = g * 7, pc = ['#d8402f', '#2470c4', '#3f9b49', '#eab308', '#7a3fb5'];
    line(o, [q(-half - 18, by + bend), q(-hx, by), q(0, by - bend * .4), q(hx, by), q(half + 18, by + bend)], C.gear, 7 * S);
    for (let i = 0; i < plates; i++) [1, -1].forEach(s => { const x = half - 24 + i * 9.6, h = 37 - i * 4, yy = by + bend * ((x - hx) / (half - hx)); line(o, [q(s * x, yy - h), q(s * x, yy + h)], pc[i], 8.6 * S); });
    hands.forEach(b => { const c = q(...b); dot(o, c[0], c[1], (fore * .5 + 3) * S, C.skin); [-3.4, 0, 3.4].forEach(k => line(o, [q(b[0] + k, by - 6), q(b[0] + k, by + 3)], shade(C.skin, -.28), 1.5 * S)); });
    if (up > .6) [[-34, -30], [36, -26], [31, -44]].forEach(([x, y]) => { const c = at(x, y + 10), e = at(x * 1.1, y + 2); line(o, [e, c], '#5aa9e0', 4 * S); });
  }

  /** Everything on the cover except the lettering. */
  function cover(o, w, h, g, up, week, artTop, artBot, C) {
    const r = rnd(21), G = artBot - 22, S = Math.min((artBot - artTop - 18) / 306, w / 306), box = (x, y, a, b, f) => { o.save(); o.beginPath(); o.rect(x, y, a, b); o.clip(); f(); o.restore(); };
    box(-5, artTop, w + 10, G - artTop, () => { o.globalAlpha = .42; scribble(o, -20, artTop, w + 40, G - artTop, -.1, 12, 7, '#7cc3ee', 1, r); });
    // sun
    const sx = w - 34, sy = artTop + 22; dot(o, sx, sy, 24, '#f4b81c'); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.28 + .2; line(o, [[sx + Math.cos(a) * 31, sy + Math.sin(a) * 31], [sx + Math.cos(a) * 42, sy + Math.sin(a) * 42]], '#f4b81c', 5); }
    // cloud
    const cx = 52, cy = artTop + 20; [[0, 0, 13], [15, -6, 16], [32, 0, 13], [16, 5, 13]].forEach(([a, b, k]) => dot(o, cx + a - 16, cy + b, k, '#fffdf6')); line(o, [[cx - 28, cy + 8], [cx - 26, cy - 8], [cx - 8, cy - 14], [cx + 4, cy - 21], [cx + 18, cy - 10], [cx + 28, cy], [cx + 24, cy + 12], [cx - 26, cy + 12]], '#6fb3df', 3);
    // hills and grass
    fill(o, [[-20, G - 6], [w * .18, G - 40], [w * .45, G - 8], [w * .7, G - 30], [w + 20, G - 4], [w + 20, G + 20], [-20, G + 20]], '#a5d18a');
    box(-5, G - 2, w + 10, artBot - G + 30, () => scribble(o, -10, G - 6, w + 20, artBot - G + 30, .05, 6, 6, '#3f9b49', 1, r));
    for (let i = 0; i < 26; i++) { const x = r() * w, y = G + 2 + r() * 10; line(o, [[x, y], [x + (r() - .5) * 8, y - 9 - r() * 7]], '#2f8a3c', 2.6); }
    [[.09, '#d13b83'], [.9, '#7a3fb5'], [.82, '#eab308']].forEach(([k, c]) => { const x = w * k, y = G - 12; line(o, [[x, G + 6], [x, y]], '#2f8a3c', 3); for (let i = 0; i < 5; i++) dot(o, x + Math.cos(i * 1.257) * 5.4, y - 5 + Math.sin(i * 1.257) * 5.4, 3.7, c); dot(o, x, y - 5, 3, '#fff6cf'); });
    return {X:w / 2, G:G + 5, S};
  }
  /** Faint pencil outline of the finished version. */
  function goal(ctx, w, h, X, G, S, up) {
    const c = Art.canvas(w * Art.DPR, h * Art.DPR), o = c.getContext('2d'); o.scale(Art.DPR, Art.DPR); o.lineCap = o.lineJoin = 'round'; const C = pal();
    hero(o, X, G, S, 1, up, C, 0, 2.6, '#5b6172'); o.globalCompositeOperation = 'destination-out'; hero(o, X, G, S, 1, up, C, 0, .5, '#000');
    for (let i = 0; i < 90; i++) { o.beginPath(); o.arc(X + Math.cos(i * 2.4) * (30 + i * 1.7) * S, G - 120 * S + Math.sin(i * 2.4) * (24 + i * 1.6) * S, 4.4, 0, 7); o.fill(); }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = .8; ctx.drawImage(c, 0, 0); ctx.restore();
  }

  /* ---------- body to color in (200 x 400, right half; the left is mirrored) ---------- */
  const m = p => p.map(([x, y]) => [200 - x, y]);
  const FRONT = {
    traps:[[[108, 60], [117, 68], [137, 75], [122, 79], [106, 78]]],
    side:[[[139, 76], [153, 82], [162, 98], [161, 116], [152, 110], [147, 94]]],
    front:[[[126, 78], [138, 76], [146, 94], [151, 110], [139, 103], [131, 91]]],
    chest:[[[101, 82], [122, 80], [137, 101], [134, 116], [118, 124], [101, 119]]],
    bi:[[[147, 113], [160, 119], [164, 138], [159, 155], [149, 152], [143, 132]]],
    fore:[[[149, 156], [161, 157], [170, 178], [171, 202], [162, 205], [152, 184]]],
    abs:[[[101, 124], [117, 128], [118, 142], [101, 142]], [[101, 145], [118, 145], [117, 160], [101, 160]], [[101, 163], [117, 163], [114, 186], [101, 192]]],
    quads:[[[104, 236], [120, 230], [137, 232], [141, 256], [135, 286], [124, 302], [111, 299], [104, 272]]],
    neck:[[[92, 53], [108, 53], [110, 64], [90, 64]]]
  };
  const BACK = {
    neck:[[[91, 50], [109, 50], [110, 60], [90, 60]]],
    traps:[[[101, 62], [112, 62], [138, 75], [121, 92], [107, 128], [101, 136]]],
    side:[[[143, 76], [156, 83], [164, 99], [162, 117], [153, 109], [150, 92]]],
    rear:[[[127, 83], [140, 77], [149, 92], [152, 108], [139, 102], [126, 94]]],
    back:[[[120, 97], [129, 99], [140, 105], [136, 118], [118, 121], [108, 130]]],
    lats:[[[106, 134], [119, 124], [138, 120], [137, 142], [127, 168], [115, 188], [104, 192], [102, 154]]],
    tri:[[[149, 112], [161, 120], [165, 138], [160, 155], [150, 152], [143, 131]]],
    fore:[[[149, 156], [161, 157], [170, 178], [171, 202], [162, 205], [152, 184]]],
    glutes:[[[101, 200], [118, 196], [133, 206], [136, 224], [122, 237], [102, 235]]],
    hams:[[[104, 241], [122, 241], [137, 230], [140, 256], [133, 286], [123, 301], [111, 298], [104, 272]]],
    calves:[[[110, 308], [126, 307], [135, 326], [129, 350], [119, 366], [111, 360], [106, 332]]]
  };
  const SIL = [[100, 14], [112, 17], [118, 30], [115, 44], [109, 52], [111, 60], [138, 72], [156, 80], [165, 98], [165, 118], [168, 138], [166, 156], [174, 178], [175, 204], [177, 216], [170, 227], [161, 220], [159, 204], [149, 184], [145, 158], [139, 136], [137, 150], [129, 172], [124, 190], [136, 206], [142, 232], [144, 258], [137, 290], [131, 306], [138, 326], [131, 352], [123, 372], [135, 386], [130, 392], [110, 391], [108, 366], [104, 332], [106, 306], [102, 272], [100, 240]];
  const TINT = {chest:'#d8402f', tri:'#d13b83', front:'#e8792b', side:'#7a3fb5', rear:'#9a4fd0', traps:'#5b3fb5', neck:'#d13b83', lats:'#2470c4', back:'#2e9ec4', bi:'#2aa198', fore:'#c99a6b', abs:'#eab308', quads:'#3f9b49', hams:'#5fae3a', glutes:'#2f8a6a', calves:'#8bbf3f'};
  /** lv = {muscle: 0..1}. Colors each region as far as the sets go. */
  const FULL = [...SIL, ...m(SIL).reverse()], paper = o => fill(o, FULL, '#fffdf6');
  function body(o, back, lv, C) {
    const R = back ? BACK : FRONT, full = FULL;
    let i = 0; for (const k in R) { const p = Math.min(1, lv[k] || 0); R[k].forEach(s => [s, m(s)].forEach((pts, side) => { i++; if (p <= 0) return; o.save(); curve(o, pts, true); o.clip(); const xs = pts.map(v => v[0]), ys = pts.map(v => v[1]), x = Math.min(...xs), y = Math.min(...ys); o.globalAlpha = .9; scribble(o, x - 2, y - 2, Math.max(...xs) - x + 4, Math.max(...ys) - y + 4, (side ? 1 : -1) * .62, 5, 5.4, TINT[k], p, rnd(i * 31)); o.restore(); })); }
    const ink = '#3b3f4a'; o.globalAlpha = .82;
    for (const k in R) R[k].forEach(s => [s, m(s)].forEach(pts => { curve(o, pts, true); stroke(o, ink, 1.7); }));
    o.globalAlpha = 1; curve(o, full, true); stroke(o, ink, 3.2);
    // shorts line, face or hair, hands
    if (!back) { line(o, [[78, 196], [100, 201], [122, 196]], ink, 2); line(o, [[76, 196], [62, 230]], ink, 1.6); line(o, [[124, 196], [138, 230]], ink, 1.6); line(o, [[62, 231], [80, 236], [97, 234]], ink, 1.6); line(o, [[138, 231], [120, 236], [103, 234]], ink, 1.6); line(o, [[100, 201], [100, 234]], ink, 1.4); dot(o, 93, 33, 1.9, ink); dot(o, 107, 33, 1.9, ink); line(o, [[94, 41], [100, 44], [106, 41]], ink, 1.8); [[118, 312], [82, 312]].forEach(([x, y]) => line(o, [[x - 6, y], [x, y + 5], [x + 6, y]], ink, 1.4)); }
    if (Art.me.style !== 4) { if (back) fill(o, [[83, 24], [90, 13], [100, 10], [110, 13], [117, 24], [116, 38], [108, 46], [92, 46], [84, 38]], C.hair); else line(o, [[83, 27], [87, 17], [100, 11], [113, 17], [117, 27]], C.hair, 7.5); if (Art.me.style === 3) dot(o, 100, 4, 6, C.hair); if (Art.me.style === 2) { line(o, [[83, 24], [79, 40], [82, 56]], C.hair, 6); line(o, [[117, 24], [121, 40], [118, 56]], C.hair, 6); } }
  }

  /* ---------- stickers (60 x 60) ---------- */
  const star = (o, x, y, R, col, w = 3, inner = .46) => { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? R * inner : R; p.push([x + Math.cos(a) * k, y + Math.sin(a) * k]); } fill(o, p, col, w, false); };
  const STICK = {
    star:o => { star(o, 30, 32, 21, '#f2b705', 6); star(o, 30, 32, 11, '#ffd95a', 2); dot(o, 25, 29, 2, '#3b3f4a'); dot(o, 35, 29, 2, '#3b3f4a'); line(o, [[25, 35], [30, 39], [35, 35]], '#3b3f4a', 2.4); },
    fire:o => { fill(o, [[30, 6], [40, 20], [47, 34], [42, 49], [30, 54], [18, 49], [13, 36], [19, 24], [23, 28]], '#e0452b', 2); fill(o, [[31, 24], [38, 36], [37, 47], [30, 51], [23, 47], [22, 37], [27, 36]], '#f7a51d'); fill(o, [[30, 37], [34, 44], [30, 50], [26, 44]], '#ffe07a'); },
    bolt:o => { fill(o, [[35, 5], [14, 33], [27, 34], [22, 55], [46, 25], [33, 24]], '#f2c010', 4, false); line(o, [[35, 5], [14, 33], [27, 34], [22, 55], [46, 25], [33, 24], [35, 5]], '#d58a00', 2.6, false); },
    crown:o => { fill(o, [[10, 20], [21, 32], [30, 12], [39, 32], [50, 20], [46, 46], [14, 46]], '#f2b705', 4, false); line(o, [[15, 49], [45, 49]], '#d58a00', 5); [[10, 17], [30, 9], [50, 17]].forEach(([x, y], i) => dot(o, x, y, 4.2, ['#d8402f', '#2470c4', '#3f9b49'][i])); },
    bell:o => { line(o, [[14, 30], [46, 30]], '#7d8492', 5); [[13, 15], [47, 15]].forEach(([x], i) => { line(o, [[x, 17], [x, 43]], '#d8402f', 9); line(o, [[x + (i ? 8 : -8), 22], [x + (i ? 8 : -8), 38]], '#2470c4', 6); }); },
    cat:o => { fill(o, [[12, 26], [11, 9], [23, 18], [37, 18], [49, 9], [48, 26], [50, 38], [41, 50], [19, 50], [10, 38]], '#2f3038', 3); [[22, 32], [38, 32]].forEach(([x, y]) => { dot(o, x, y, 5, '#b7e04a'); line(o, [[x, y - 3], [x, y + 3]], '#1c1d22', 2.4); }); fill(o, [[28, 39], [32, 39], [30, 42]], '#f08cab', 1.4, false); [[-1, 1]].forEach(() => { line(o, [[20, 41], [6, 38]], '#c9ccd6', 1.4); line(o, [[20, 44], [7, 46]], '#c9ccd6', 1.4); line(o, [[40, 41], [54, 38]], '#c9ccd6', 1.4); line(o, [[40, 44], [53, 46]], '#c9ccd6', 1.4); }); },
    fuji:o => { dot(o, 43, 17, 9, '#d8402f'); fill(o, [[4, 50], [23, 18], [35, 18], [56, 50]], '#4a78b8', 3, false); fill(o, [[23, 17], [35, 17], [41, 28], [36, 26], [32, 31], [28, 26], [23, 30], [17, 27]], '#fffdf6', 2, false); line(o, [[3, 53], [57, 53]], '#3f9b49', 5); },
    rice:o => { fill(o, [[30, 7], [47, 32], [51, 46], [44, 52], [16, 52], [9, 46], [13, 32]], '#fffdf6', 3); line(o, [[30, 7], [47, 32], [51, 46], [44, 52], [16, 52], [9, 46], [13, 32], [30, 7]], '#9aa0ac', 2.6); fill(o, [[20, 36], [40, 36], [41, 53], [19, 53]], '#2f4a3a', 1, false); dot(o, 25, 27, 1.8, '#3b3f4a'); dot(o, 35, 27, 1.8, '#3b3f4a'); line(o, [[27, 31], [30, 33], [33, 31]], '#3b3f4a', 1.8); }
  };

  /* ---------- page doodles (92 x 84) and small icons ---------- */
  const DOOD = {
    push:o => { fill(o, [[46, 2], [56, 18], [68, 14], [72, 34], [78, 50], [66, 66], [46, 70], [26, 66], [14, 50], [20, 34], [22, 18], [36, 20]], '#f7a51d'); fill(o, [[46, 22], [56, 36], [62, 50], [46, 62], [30, 50], [36, 36]], '#ffd95a'); line(o, [[20, 58], [72, 58]], '#5b6172', 7); [[17, 0], [75, 0]].forEach(([x], i) => { line(o, [[x, 42], [x, 74]], '#d8402f', 11); line(o, [[x + (i ? 9 : -9), 48], [x + (i ? 9 : -9), 68]], '#a82a1e', 7); }); },
    pull:o => { [1, -1].forEach(s => { const x = v => 46 + s * v; [[7, 34, 9, 62], [14, 24, 18, 72], [22, 17, 28, 70], [30, 15, 36, 60], [37, 18, 42, 46]].forEach(([a, b, c, d], i) => line(o, [[x(a), b], [x((a + c) / 2 + 2), (b + d) / 2], [x(c), d]], ['#6fb3ec', '#3f8fdc', '#2470c4', '#3f8fdc', '#6fb3ec'][i], 9.5)); line(o, [[x(5), 36], [x(14), 18], [x(28), 9], [x(42), 16]], '#1c5a9e', 8); }); star(o, 46, 20, 8, '#f2b705', 2); },
    legs:o => { fill(o, [[62, 28], [50, 17], [32, 20], [21, 30], [9, 22], [12, 40], [28, 52], [50, 51], [63, 42]], '#f4dfae', 2); dot(o, 64, 21, 10.5, '#f4dfae'); [[59, 10], [65, 7], [70, 11]].forEach(([x, y]) => dot(o, x, y, 4, '#d8402f')); fill(o, [[73, 19], [84, 23], [73, 26]], '#f29a1d', 2, false); dot(o, 67, 18, 2, '#2b2b2b'); line(o, [[30, 33], [40, 40], [50, 34]], '#d9b86e', 3); [34, 48].forEach(x => { line(o, [[x, 51], [x + 1, 76]], '#f29a1d', 3); line(o, [[x - 6, 79], [x + 1, 75], [x + 8, 79]], '#f29a1d', 3); }); o.globalAlpha = .92; ring(o, 46, 43, 39, '#d8402f', 5.6); line(o, [[19, 15], [73, 71]], '#d8402f', 5.6); o.globalAlpha = 1; },
    fuji:o => { dot(o, 70, 18, 12, '#e8542b'); fill(o, [[2, 72], [32, 22], [52, 22], [88, 72]], '#5a86c4', 2, false); fill(o, [[31, 21], [53, 21], [64, 38], [57, 35], [50, 43], [43, 35], [36, 42], [30, 35], [21, 39]], '#fffdf6', 2, false); line(o, [[0, 76], [90, 76]], '#3f9b49', 7); [[8, 34], [2, 44]].forEach(([x, y]) => line(o, [[x, y], [x + 16, y]], '#9cc9e8', 5)); },
    upper:o => { const s = pal().skin; line(o, [[16, 74], [30, 62], [52, 62]], s, 26); line(o, [[52, 62], [64, 44], [54, 22]], s, 17); fill(o, [[26, 54], [36, 38], [50, 40], [56, 54]], s, 4); dot(o, 52, 17, 11, s); [46, 52, 58].forEach(x => line(o, [[x, 10], [x, 18]], shade(s, -.3), 1.8)); fill(o, [[40, 72], [29, 61], [31, 55], [37, 54], [40, 58], [43, 54], [49, 55], [51, 61]], '#d8402f', 1); o.save(); o.font = '10px Marker'; o.fillStyle = '#fffdf6'; o.textAlign = 'center'; o.fillText('MOM', 40, 64.5); o.restore(); [[74, 26], [80, 42], [70, 12]].forEach(([x, y], i) => line(o, [[x, y], [x + 10, y - 5 + i * 3]], '#f2b705', 4)); },
    delts:o => { fill(o, [[10, 66], [6, 44], [20, 22], [42, 12], [66, 18], [84, 38], [86, 62], [70, 76], [28, 78]], '#9a8fb5', 2); fill(o, [[20, 40], [34, 22], [52, 22], [44, 34], [28, 46]], '#b9aed2'); line(o, [[60, 24], [66, 36], [60, 46], [70, 58]], '#6b5f8c', 3, false); line(o, [[18, 60], [28, 56], [30, 66]], '#6b5f8c', 2.6, false); dot(o, 38, 48, 3, '#2b2b2b'); dot(o, 56, 48, 3, '#2b2b2b'); line(o, [[32, 41], [42, 43]], '#2b2b2b', 3); line(o, [[62, 41], [52, 43]], '#2b2b2b', 3); line(o, [[40, 60], [47, 64], [54, 60]], '#2b2b2b', 3); },
    guitar:o => { line(o, [[50, 40], [82, 8]], '#6b4226', 7); line(o, [[79, 5], [87, 13]], '#4a2d1a', 8); fill(o, [[42, 30], [56, 36], [60, 50], [48, 54], [46, 68], [30, 78], [14, 70], [10, 54], [22, 44], [32, 42]], '#d98a3d', 2); dot(o, 38, 52, 7, '#4a2d1a'); line(o, [[22, 62], [30, 70]], '#4a2d1a', 4); [0, 3].forEach(k => line(o, [[26 + k, 66 - k], [80 + k, 11 - k]], '#f7ecd0', 1.2)); [[70, 44], [82, 34]].forEach(([x, y], i) => { dot(o, x, y + 14, 4, WAX[5 - i]); line(o, [[x + 3.4, y + 14], [x + 3.4, y], [x + 10, y + 4]], WAX[5 - i], 2.6, false); }); },
    egg:o => { fill(o, [[30, 6], [44, 24], [46, 40], [36, 51], [24, 51], [14, 40], [16, 24]], '#fff8e4', 2); line(o, [[30, 6], [44, 24], [46, 40], [36, 51], [24, 51], [14, 40], [16, 24], [30, 6]], '#c9a86a', 2.8); dot(o, 30, 36, 9, '#f7b51d'); },
    moon:o => { fill(o, [[34, 6], [18, 14], [11, 30], [18, 46], [34, 53], [46, 48], [34, 42], [27, 30], [33, 16], [44, 10]], '#6a63c4', 2); star(o, 44, 26, 6, '#f2b705', 2); star(o, 52, 42, 4, '#f2b705', 1.6); },
    scale:o => { fill(o, [[9, 18], [51, 18], [54, 50], [6, 50]], '#8fb6cf', 4, false); fill(o, [[18, 22], [42, 22], [40, 34], [20, 34]], '#fffdf6', 2, false); line(o, [[30, 33], [35, 25]], '#d8402f', 3); },
    plate:o => { dot(o, 46, 44, 36, '#e9eef2'); ring(o, 46, 44, 36, '#8fa3b0', 3); fill(o, [[26, 34], [42, 24], [58, 32], [54, 48], [36, 52], [26, 46]], '#a8602e', 2); line(o, [[32, 38], [50, 34]], '#7a3f1a', 2.6); line(o, [[34, 45], [52, 41]], '#7a3f1a', 2.6); [[62, 52], [68, 44], [58, 60]].forEach(([x, y]) => { dot(o, x, y, 6, '#3f9b49'); line(o, [[x, y + 4], [x, y + 10]], '#8bbf3f', 3); }); [[34, 62], [42, 66], [49, 62], [40, 59]].forEach(([x, y]) => dot(o, x, y, 4, '#fff6cf')); },
    stairs:o => { for (let i = 0; i < 5; i++) { fill(o, [[8 + i * 15, 76], [8 + i * 15, 64 - i * 11], [22 + i * 15, 64 - i * 11], [22 + i * 15, 76]], WAX[i], 1, false); } line(o, [[6, 48], [58, 8]], '#3b3f4a', 4); line(o, [[44, 7], [59, 7], [57, 21]], '#3b3f4a', 4, false); },
    stop:o => { const p = []; for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; p.push([46 + Math.cos(a) * 36, 42 + Math.sin(a) * 36]); } fill(o, p, '#d8402f', 5, false); o.save(); o.font = '23px Marker'; o.fillStyle = '#fffdf6'; o.textAlign = 'center'; o.fillText('STOP', 46, 51); o.restore(); },
    dice:o => { [[6, 58, '10', '#3f9b49'], [36, 58, '20', '#eab308'], [66, 58, '30', '#d8402f']].forEach(([x, y, t, c]) => { line(o, [[x, y], [x + 20, y]], '#5b6172', 5); line(o, [[x + 1, y - 13], [x + 1, y + 13]], c, 9); line(o, [[x + 19, y - 13], [x + 19, y + 13]], c, 9); }); line(o, [[46, 36], [46, 14]], '#3b3f4a', 4); line(o, [[38, 28], [46, 38], [54, 28]], '#3b3f4a', 4, false); },
    heart:o => { fill(o, [[46, 74], [16, 44], [18, 22], [34, 16], [46, 28], [58, 16], [74, 22], [76, 44]], '#d8402f', 3); line(o, [[8, 44], [30, 44], [38, 30], [48, 58], [56, 40], [84, 40]], '#fffdf6', 4, false); }
  };
  return {hero, cover, goal, body, paper, STICK, DOOD, TINT, star, line, fill, dot, ring};
})();
