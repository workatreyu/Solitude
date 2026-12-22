/* Every sound is built from scratch in code, so there are no audio files to load. */
'use strict';
const Snd = (() => {
  let ac, bus, pages = [], drag, set = () => ({snd:1, loud:0});
  /* ---------- paper ---------- */
  const rng = s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
  /** Band-pass filter whose center can move while the sound plays. */
  function band(sr) { let lo = 0, bd = 0; return (x, f, q) => { const k = 2 * Math.sin(Math.PI * Math.min(f, sr / 6.5) / sr); lo += k * bd; const hi = x - lo - q * bd; bd += k * hi; return bd; }; }
  /** One sheet turning: fingers lift the corner, the sheet swings through the air, then lands on the pile. */
  function paper(sr, seed, len = .56) {
    const r = rng(seed), n = Math.floor(sr * len), d = new Float32Array(n), air = band(sr), body = band(sr), land = (.68 + r() * .06) * len, stiff = .8 + r() * .5;
    let flut = 0, aim = 0; // air noise that flutters like a loose sheet
    for (let i = 0; i < n; i++) {
      const t = i / sr, p = t / land; if (i % 210 === 0) aim = .25 + r() * .75; flut += (aim - flut) * .006;
      const env = p < 1 ? Math.pow(Math.sin(Math.PI * Math.min(1, p * .92 + .04)), 1.6) : Math.exp(-(t - land) * 26) * .5, w = r() * 2 - 1;
      d[i] += air(w, 900 + 3600 * Math.sin(Math.PI * Math.min(1, p * .85)), .85) * env * (.35 + .65 * flut) * .62;
    }
    // crinkles: short clicks, thick where the sheet bends most
    const N = Math.round(150 * stiff); for (let k = 0; k < N; k++) {
      const u = r(), t0 = k % 3 === 0 ? u * .1 * len : land * (.12 + .84 * Math.pow(u, .8)), a = Math.pow(r(), 3.2) * .95, dec = .0006 + r() * .0042, f = 1800 + r() * 5200, i0 = Math.floor(t0 * sr), m = Math.floor(dec * 6 * sr), ph = r() * 6.28;
      for (let i = 0; i < m && i0 + i < n; i++) { const t = i / sr; d[i0 + i] += a * Math.exp(-t / dec) * (.28 * Math.sin(6.283 * f * t + ph) + .72 * (r() * 2 - 1)); }
    }
    // the soft slap when it lands
    const i1 = Math.floor(land * sr); for (let i = 0; i1 + i < n; i++) { const t = i / sr, w = r() * 2 - 1; d[i1 + i] += body(w, 330, .5) * Math.exp(-t * 48) * 2.1 + w * Math.exp(-t * 210) * .34; }
    let pk = 0; for (let i = 0; i < n; i++) { const e = Math.min(1, i / (sr * .004), (n - i) / (sr * .03)); d[i] *= e; pk = Math.max(pk, Math.abs(d[i])); } for (let i = 0; i < n; i++) d[i] *= .72 / pk; return d;
  }
  function hiss(sr, len, seed) { // loops under your finger while you drag a page
    const r = rng(seed), n = Math.floor(sr * len), d = new Float32Array(n), f = band(sr); let g = 0, aim = 0;
    for (let i = 0; i < n; i++) { if (i % 160 === 0) aim = Math.pow(r(), 2); g += (aim - g) * .01; d[i] = f(r() * 2 - 1, 3000, .9) * (.15 + g * .85) * .5; if (r() < 60 / sr) for (let k = 0, a = Math.pow(r(), 3); k < 90 && i + k < n; k++) d[i + k] += (r() * 2 - 1) * a * Math.exp(-k / 16) * .7; } return d;
  }
  /** Wax on paper: a few quick strokes. */
  function wax(sr, seed, strokes = 5, len = .34) {
    const r = rng(seed), n = Math.floor(sr * len), d = new Float32Array(n), f = band(sr), g = band(sr); let gr = 0;
    for (let i = 0; i < n; i++) { const p = i / n * strokes, q = p % 1, v = Math.pow(Math.sin(Math.PI * q), .7), up = Math.floor(p) % 2; if (r() < .16) gr = r(); const w = (r() * 2 - 1) * (.45 + .55 * gr); d[i] = (f(w, (up ? 2500 : 1900) + 700 * v, .7) * .8 + g(w, 620, .8) * .5) * v * (1 - i / n * .35) * .62 * Math.min(1, (n - i) / (sr * .02)); } return d;
  }

  /* ---------- playing ---------- */
  function wake() {
    if (!set().snd) return null;
    try { if (navigator.audioSession) navigator.audioSession.type = set().loud ? 'playback' : 'ambient'; } catch (e) {}
    try {
      if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); bus = ac.createGain(); bus.gain.value = .9; bus.connect(ac.destination); }
      if (ac.state !== 'running') ac.resume().catch(() => {}); return ac;
    } catch (e) { return null; }
  }
  const buf = d => { const b = ac.createBuffer(1, d.length, ac.sampleRate); b.getChannelData(0).set(d); return b; };
  function play(d, vol = 1, rate = 1, when = 0) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = d; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(bus); s.start(ac.currentTime + when); return s; }
  const bank = {}; const get = (k, f) => bank[k] ||= buf(f(ac.sampleRate));
  function tone(f, len, vol, when = 0, type = 'sine') { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + when; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(bus); o.start(t); o.stop(t + len + .02); return o; }
  const safe = f => (...a) => { if (wake()) try { f(...a); } catch (e) {} };
  let last = 0;
  const api = {
    ready:() => { if (wake()) setTimeout(() => { try { [1, 2, 3].forEach(k => get('page' + k, sr => paper(sr, 40 + k * 7))); get('hiss', sr => hiss(sr, 1.1, 9)); } catch (e) {} }, 60); },
    page:safe((vol = 1, when = 0) => { const k = last = last % 3 + 1; play(get('page' + k, sr => paper(sr, 40 + k * 7)), vol * .85, .93 + Math.random() * .16, when); }),
    /** Rustle that follows how fast the page is being pulled. 0 stops it. */
    rustle:v => { if (!v) { if (drag) { const q = drag; drag = null; try { q.g.gain.setTargetAtTime(0, ac.currentTime, .03); q.s.stop(ac.currentTime + .2); } catch (e) {} } return; } if (!wake()) return; try { if (!drag) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = get('hiss', sr => hiss(sr, 1.1, 9)); s.loop = true; g.gain.value = 0; s.connect(g).connect(bus); s.start(0, Math.random()); drag = {s, g}; } drag.g.gain.setTargetAtTime(Math.min(.5, v * .32), ac.currentTime, .035); } catch (e) {} },
    wax:safe(k => play(get('wax' + (k % 3), sr => wax(sr, 60 + k % 3 * 5, 4 + k % 3)), .55, .95 + Math.random() * .1)),
    /** A quick pen tick: a short stroke down, a longer one up. */
    pen:safe(() => { const d = get('pen', sr => { const r = rng(77), n = Math.floor(sr * .23), d = new Float32Array(n), f = band(sr), g = band(sr); for (let i = 0; i < n; i++) { const t = i / n, v = t < .3 ? Math.sin(Math.PI * t / .3) * .7 : t < .38 ? .04 : Math.sin(Math.PI * Math.pow((t - .38) / .62, .8)); const w = r() * 2 - 1; d[i] = (f(w, 3200 + 2600 * t, .55) * .8 + g(w, 900, .9) * .3) * v * .8; } return d; }); play(d, .6, .96 + Math.random() * .1); }),
    rub:safe(() => play(get('rub', sr => wax(sr, 91, 6, .36)), .32, .62)),
    tap:safe((up = 1) => { tone(up > 0 ? 940 : 700, .05, .12, 0, 'triangle'); }),
    stick:safe(() => { play(get('wax0', sr => wax(sr, 60, 4)), .1, 2.2); const o = tone(320, .11, .5); o.frequency.exponentialRampToValueAtTime(95, ac.currentTime + .09); }),
    bell:safe(() => { [0, .34].forEach(w => [[1568, 1.3, .3], [3140, .7, .13], [4720, .4, .08], [6590, .22, .05]].forEach(([f, l, v]) => tone(f, l, v, w))); }),
    best:safe(() => [1046.5, 1318.5, 1568, 2093].forEach((f, i) => { tone(f, .42, .26, i * .095); tone(f * 3, .12, .07, i * .095); })),
    clank:safe((v = 1) => [[523, .3, .16], [1180, .26, .13], [1893, .2, .1], [2870, .16, .08], [4210, .1, .06]].forEach(([f, l, g]) => { tone(f * (.98 + Math.random() * .04), l, g * v); tone(f * 1.015, l * .8, g * .6 * v, .028); }))
  };
  return Object.assign(api, {use:f => set = f, paper, hiss, wax_:wax});
})();
if (typeof module !== 'undefined') module.exports = Snd;
