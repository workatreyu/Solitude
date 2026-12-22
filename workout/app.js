/* The plan. id = lift (shared weight and last reps), s = sets, lo/hi = rep range, w = starting weight, u = unit, j = jump */
const E = {
  lat:  {n:"DB lateral raise", lo:12, hi:20, w:17.5, u:"each", j:"5", c:"Lead with the elbow, stop at shoulder height, 3 seconds down. No swinging."},
  inc:  {n:"Incline DB press", lo:6, hi:10, w:75, u:"each", j:"5", c:"Rest 2–3 min. Keep 2 reps in the tank, even on the last set."},
  iso:  {n:"Iso-lateral chest press", lo:8, hi:12, w:65, u:"side", j:"5", c:"Rest 2–3 min. Last set to failure."},
  pec:  {n:"Pec deck", lo:12, hi:15, w:130, u:"lb", j:"5", c:"Slow stretch, hard squeeze. Last set to failure."},
  ohe:  {n:"Overhead rope extension", lo:10, hi:12, w:25, u:"lb", j:"5", c:"Elbows pinned by your ears. Only the forearms move. Get the deep stretch."},
  push: {n:"Cable pushdown", lo:12, hi:15, u:"lb", j:"5", c:"Elbows at your sides. Last set to failure."},
  cru:  {n:"Weighted cable crunch", lo:12, hi:15, u:"lb", j:"5", c:"Round your lower back and crunch. Don't hinge at the hips."},
  pray: {n:"Cable lat prayer", lo:12, hi:15, w:40, u:"lb", j:"5", c:"Elbows locked. Sweep down to your thighs, hold 1 second, feel the stretch at the top."},
  half: {n:"Half-kneeling 1-arm pulldown", lo:10, hi:12, u:"lb", j:"5", c:"Reps are per side. Elbow to hip pocket, free hand on your lat, 3 seconds back up."},
  wide: {n:"Wide lat pulldown", lo:8, hi:12, u:"lb", j:"10", c:"Straps. 3 seconds on the way up. First 4 weeks: 30% under your old weight, then build."},
  csr:  {n:"Chest-supported row", lo:10, hi:12, u:"lb", j:"10", c:"Straps. Pull to your lower ribs, pause 1 second. First 4 weeks: 30% lighter."},
  rear: {n:"Reverse pec deck", lo:15, hi:20, u:"lb", j:"5", c:"Light. Push the handles out wide. Don't squeeze with your traps."},
  icu:  {n:"Incline DB curl", lo:8, hi:12, w:20, u:"each", j:"5", c:"Arms hang straight down behind you. Full stretch at the bottom."},
  ham:  {n:"Hammer curl", lo:10, hi:15, w:30, u:"each", j:"5", c:"Thumbs up, no swing. Last set to failure."},
  leg:  {n:"Leg press, feet low", lo:6, hi:10, w:380, u:"lb", j:"10–20", c:"Breathe out on the way up. Rest 2–3 min. Never to failure: keep 2 in the tank."},
  rdl:  {n:"Romanian deadlift", lo:8, hi:12, u:"lb", j:"10", c:"Start light. Hips back, soft knees, flat back. Stop when your hamstrings do. Keep 2 in the tank."},
  ext:  {n:"Leg extension", lo:12, hi:15, w:70, u:"side", j:"5", c:"Pause at the top. Last set to failure."},
  cur:  {n:"Seated leg curl", lo:10, hi:15, w:65, u:"lb", j:"5", c:"Slow on the way back up. Last set to failure."},
  abd:  {n:"Hip abduction", lo:15, hi:25, w:175, u:"lb", j:"10", c:"Lean forward a little. Pause 1 second fully open."},
  calf: {n:"Calf raise", lo:8, hi:15, w:135, u:"lb", j:"10", c:"Full stretch at the bottom, every rep."},
  hang: {n:"Hanging leg raise", lo:12, hi:15, u:"", c:"Bodyweight. Curl your hips up, no swinging."},
  neu:  {n:"Neutral-grip pulldown", lo:10, hi:15, u:"lb", j:"10", c:"Straps. Elbows down and back. First 4 weeks: 30% lighter, then build."},
  row:  {n:"Single-arm DB row", lo:10, hi:12, u:"lb", j:"5", c:"Straps. Reps are per side. Drive the elbow to your hip."},
  iip:  {n:"Iso-lateral incline press", lo:8, hi:12, u:"side", j:"5", c:"Rest 2–3 min. Last set to failure."},
  pre:  {n:"Preacher curl", lo:10, hi:12, u:"lb", j:"5", c:"All the way down, don't bounce out of the bottom."},
  lean: {n:"Lean-in lateral raise", lo:12, hi:20, w:15, u:"lb", j:"5", c:"Hold a rack and lean away. Reps are per arm."},
  yra:  {n:"Cable Y-raise", lo:15, hi:20, u:"lb", j:"5", c:"Light. Sweep up, out and back."},
  lu:   {n:"Overhead cable Lu raise", lo:12, hi:15, u:"lb", j:"5", c:"Light. Hands go up to ear height."},
  shr:  {n:"High-incline shrug row", lo:10, hi:12, u:"each", j:"5", c:"Shrug slightly back, not straight up."},
  nfr:  {n:"Plate neck curl", w:5, u:"lb", neck:1, c:"Warm up 60 seconds first. Face up, towel under the plate, 3 seconds down. Sharp pain or tingling: stop."},
  nba:  {n:"Plate neck extension", w:5, u:"lb", neck:1, c:"Face down, towel under the plate. Never go past looking straight ahead."}
};
const REST = [["Walk 20–30 minutes","Easy pace. It helps you recover."],["Eat like a training day","Protein at every meal. Muscle gets built today."],["Sleep 7.5 hours or more","This is where the growing happens."]];
// c = tab color, k = crayon color
const DAYS = [
  {n:"Push",  t:"chest · side delts · triceps", c:"#f5b3a2", k:"#d8402f", x:[["lat",4],["inc",3],["iso",3],["pec",3],["ohe",3],["push",2],["cru",3]]},
  {n:"Pull",  t:"lats · rear delts · biceps",   c:"#a5cdec", k:"#2470c4", x:[["pray",3],["half",3],["wide",3],["csr",3],["rear",3],["icu",3],["ham",3]]},
  {n:"Legs",  t:"quads · hams · calves · abs",  c:"#b5dca0", k:"#2f8a3c", x:[["leg",3],["rdl",3],["ext",3],["cur",3],["abd",3],["calf",4],["hang",3]]},
  {n:"Rest",  t:"no lifting today",             c:"#d9d6cb", k:"#7a5233", rest:1},
  {n:"Upper", t:"back · chest · arms",          c:"#f8d06b", k:"#cf6a00", x:[["lat",4],["neu",3],["row",3],["iip",3],["pec",3],["push",3],["pre",3]]},
  {n:"Delts", t:"delts · neck · arms",          c:"#cfbaec", k:"#7a3fb5", x:[["lean",4],["yra",3],["lu",3],["shr",3],["rear",3],["nfr",2],["nba",2],["icu",3],["ohe",3]]},
  {n:"Rest",  t:"no lifting today",             c:"#d9d6cb", k:"#c2307a", rest:1}
];
const COVER = -1, NOTES = 7, DELTS = 5;
const RAMP = [[5,2,15,20],[10,2,15,20],[15,3,12,15],[25,3,12,15]]; // neck: weight, sets, reps; moves on every 2 finished Delts days
const KEY = "workout-notebook", $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fresh = () => ({v:1, tick:{}, reps:{}, w:{}, last:{}, log:[], next:0});
let S = fresh(), day = COVER, open = {}, undo = null, timer;
const valid = o => o && o.v === 1 && Array.isArray(o.log) && [o.tick,o.reps,o.w,o.last].every(q => q && typeof q === "object") && o.next >= 0 && o.next < 7;
try { const o = JSON.parse(localStorage.getItem(KEY)); if (valid(o)) S = o; } catch (e) {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast("Couldn't save on this phone. Storage may be full."); } }

const deltsDone = () => S.log.filter(l => l.d === DELTS).length;
function lift(id, sets) {
  const e = E[id];
  if (!e.neck) return {...e, s:sets, rw:S.w[id] ?? e.w ?? ""};
  const r = RAMP[Math.min(3, Math.floor(deltsDone() / 2))];
  return {...e, s:r[1], lo:r[2], hi:r[3], rw:S.w[id] ?? r[0], ramp:r[0]};
}
const T = (d, id) => ((S.tick[d] ??= {})[id] ??= []);
const R = (d, id) => ((S.reps[d] ??= {})[id] ??= []);
const isDone = (d, id, n) => { const t = T(d, id); for (let i = 0; i < n; i++) if (!t[i]) return false; return true; };
function count(d) { if (DAYS[d].rest) return [T(d, "rest").filter(Boolean).length, 3]; let a = 0, b = 0; DAYS[d].x.forEach(([id, s]) => { const n = lift(id, s).s; b += n; for (let i = 0; i < n; i++) if (T(d, id)[i]) a++; }); return [a, b]; }
function hint(id, e) {
  const l = S.last[id];
  if (!l || !e.j || !l.top || Number(e.rw) > Number(l.w || 0)) return "";
  return `Top reps last time. Add ${e.j} lb${e.u === "each" ? " each" : e.u === "side" ? " a side" : ""}.`;
}
const box = i => `<svg viewBox="0 0 46 46" aria-hidden="true"><path class="b" d="${BOX[i%4]}"/><path class="c" d="M12 24 L20 34 L38 9"/></svg>`;
const nice = (iso, o = {month:"short", day:"numeric"}) => new Date(iso + "T12:00").toLocaleDateString("en-US", o);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
const BOX = ["M5 6 L41 4 L42 41 L4 42 Z","M4 4 L42 6 L40 42 L6 40 Z","M6 5 L40 5 L42 40 L4 41 Z","M4 6 L41 5 L41 42 L5 40 Z"];

const view = d => d === COVER ? cover() : d === NOTES ? notes() : page(d);
function draw() {
  $("#app").innerHTML = view(day);
  $("#tabs").innerHTML = DAYS.map((d, i) => `<button class="tab${S.next === i ? " nx" : ""}" style="--c:${d.c}" data-go="${i}" aria-label="Day ${i+1}, ${d.n}${S.next === i ? ", next up" : ""}" ${day === i ? 'aria-current="page"' : ""}><b>${i+1}</b>${d.n}</button>`).join("");
}
const still = matchMedia("(prefers-reduced-motion: reduce)");
let flip, flipT;
function copy(el) { // a picture of the page, typed numbers included
  const c = el.cloneNode(true), a = el.querySelectorAll("input"), b = c.querySelectorAll("input");
  a.forEach((x, i) => b[i].value = x.value); c.querySelectorAll("[id]").forEach(x => x.removeAttribute("id")); return c;
}
function go(to, fwd = to > day) {
  if (to === day) return;
  clearTimeout(flipT); if (flip) flip.remove(); flip = null;
  if (document.activeElement) document.activeElement.blur();
  const el = $("#app").firstElementChild, box = el.getBoundingClientRect(), old = copy(el);
  old.style.marginTop = box.top + "px";
  day = to; draw(); scrollTo(0, 0); rustle();
  if (still.matches) return;
  const now = $("#app").firstElementChild, nb = now.getBoundingClientRect(), pos = `left:${box.left}px;width:${box.width}px`;
  flip = document.createElement("div"); flip.className = "flip " + (fwd ? "fwd" : "bwd"); flip.inert = true; flip.setAttribute("aria-hidden", "true");
  flip.innerHTML = `<div class="under" style="${pos}"></div><div class="leaf" style="${pos}"><div class="face front"></div><div class="face back"></div></div>`;
  if (fwd) flip.querySelector(".front").append(old);
  else { const n = copy(now); n.style.marginTop = nb.top + "px"; flip.querySelector(".front").append(n); flip.querySelector(".under").append(old); }
  document.body.append(flip); const f = flip;
  flipT = setTimeout(() => { f.remove(); if (flip === f) flip = null; }, 640);
}
/* Paper sound, made on the spot so there is no audio file to load */
let ac;
function rustle() {
  if (S.mute) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== "running") ac.resume();
    const n = Math.floor(ac.sampleRate * .6), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    let g = 0, aim = 0;
    for (let i = 0; i < n; i++) {
      const p = i / n; if (i % 180 === 0) aim = .35 + Math.random() * .65;
      g += (aim - g) * .012;
      const swish = Math.pow(Math.sin(Math.PI * Math.min(1, p * 1.15)), 2) * .55, slap = p > .8 ? Math.exp(-(p - .8) * 42) * .8 : 0;
      d[i] = (Math.random() * 2 - 1) * g * (swish + slap);
    }
    const s = ac.createBufferSource(), hp = ac.createBiquadFilter(), bp = ac.createBiquadFilter(), v = ac.createGain(), t = ac.currentTime;
    s.buffer = buf; s.playbackRate.value = .92 + Math.random() * .16; hp.type = "highpass"; hp.frequency.value = 500;
    bp.type = "bandpass"; bp.Q.value = .6; bp.frequency.setValueAtTime(1500, t); bp.frequency.linearRampToValueAtTime(4200, t + .3); bp.frequency.linearRampToValueAtTime(1300, t + .58);
    v.gain.value = .7; s.connect(hp).connect(bp).connect(v).connect(ac.destination); s.start();
  } catch (e) {}
}
const WAX = ["#d8402f","#cf6a00","#c99a00","#2f8a3c","#2470c4","#7a3fb5","#c2307a"];
const wax = (s, o) => [...s].map((c, i) => `<span style="color:${WAX[(i+o)%7]};transform:rotate(${[-4,3,-2,5,-3,2,4][i%7]}deg)">${c}</span>`).join("");
function cover() {
  const N = DAYS[S.next], wk = Math.floor(S.log.length / 7) + 1;
  return `<section class="page cover"><h1 class="ttl" aria-label="Atreyu's Workouts">${wax("Atreyu’s", 0)}<br>${wax("Workouts", 3)}</h1>
  <svg class="art" viewBox="0 0 340 300" fill="none" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Crayon drawing of a lifter with wide shoulders pressing a barbell">
  <g stroke="#f0b400" stroke-width="8"><circle cx="36" cy="140" r="17" fill="#f0b400"/><path d="M36 106V96M36 184V174M2 140H-2M74 140H68M60 116L68 108M12 116L4 108M60 164L68 172M12 164L4 172"/></g>
  <path d="M30 48H310" stroke="#4a4f5c" stroke-width="9"/><path d="M52 14V84M288 14V84" stroke="#d8402f" stroke-width="19"/><path d="M78 26V72M262 26V72" stroke="#2470c4" stroke-width="16"/>
  <path d="M108 142L176 142L232 142L188 218H152Z" fill="#cf6a00" stroke="#cf6a00" stroke-width="12"/><path d="M122 154L160 208M146 150L174 210M174 150L186 200M202 152L190 186" stroke="#fdfaf0" stroke-width="3"/>
  <path d="M108 142L86 104L104 52M232 142L254 104L236 52" stroke="#e0a07a" stroke-width="17"/><path d="M170 134V122" stroke="#e0a07a" stroke-width="26"/><circle cx="170" cy="98" r="24" fill="#e0a07a" stroke="#e0a07a" stroke-width="5"/>
  <path d="M147 90Q150 70 170 71Q192 70 194 90" stroke="#5b3a24" stroke-width="12"/><path d="M161 98V100M180 98V100M160 109Q170 117 181 109" stroke="#2b2b2b" stroke-width="4.5"/>
  <path d="M158 224L146 278H130M182 224L194 278H210" stroke="#2f55a8" stroke-width="18"/><path d="M8 292H332" stroke="#2f8a3c" stroke-width="10"/><path d="M280 288L286 262M286 262Q272 250 286 244Q300 250 286 262" stroke="#c2307a" stroke-width="7"/></svg>
  <div style="width:100%"><div class="week">Week ${wk} · ${S.next ? `${S.next} of 7 pages done` : "fresh start"}</div>
  <button class="fin" data-go="${S.next}" style="background:${N.k}">Open to Day ${S.next+1}: ${N.n}</button>
  <button class="lnk" style="margin:0;min-height:48px" data-go="7">Notes and backup</button></div></section>`;
}
function page(d) {
  const D = DAYS[d], [a, b] = count(d), prev = S.log.filter(l => l.d === d).pop();
  return `<section class="page" style="--k:${D.k};--red:${D.k}"><div class="head"><h1>${D.n}</h1><span class="date">Day ${d+1} of 7<br>${nice(today(), {weekday:"short", month:"short", day:"numeric"})}</span></div>
  <div class="sub"><span>${D.t}</span><span id="cnt">${a}/${b}</span></div>` +
  (D.rest ? REST.map((q, i) => `<div class="rest"><button class="box" data-id="rest" data-i="${i}" aria-pressed="${!!T(d, "rest")[i]}" aria-label="${q[0]}">${box(i)}</button><div><span class="nm">${q[0]}</span><p>${q[1]}</p></div></div>`).join("") : D.x.map(([id, s], k) => {
    const e = lift(id, s), t = T(d, id), r = R(d, id), l = S.last[id] || {}, h = hint(id, e);
    let sets = "";
    for (let i = 0; i < e.s; i++) sets += `<div class="set"><button class="box" data-id="${id}" data-i="${i}" aria-pressed="${!!t[i]}" aria-label="${e.n}, set ${i+1}">${box(i+k)}</button><input inputmode="numeric" maxlength="3" data-r="${id}" data-i="${i}" value="${esc(r[i])}" placeholder="${esc((l.r || [])[i] || "–")}" aria-label="${e.n}, set ${i+1} reps"></div>`;
    return `<div class="ex${isDone(d, id, e.s) ? " done" : ""}" id="x-${id}"><div class="row"><span class="no">${k+1}.</span><span class="nm"><span>${e.n}</span></span><button class="how" data-how="${id}" aria-expanded="${!!open[id]}">how</button></div>
    ${open[id] ? `<div class="cue">${e.c}</div>` : ""}
    <div class="row t"><span>${e.s} × ${e.lo}–${e.hi}</span>${e.u ? `<label class="wt"><input inputmode="decimal" maxlength="6" data-w="${id}" value="${esc(e.rw)}" placeholder="___" aria-label="${e.n} weight"> ${e.u === "lb" ? "lb" : e.u === "each" ? "lb each" : "lb a side"}</label>` : ""}</div>
    ${h ? `<div class="up">${h}</div>` : ""}
    <div class="sets">${sets}<span class="lbl">reps</span></div></div>`;
  }).join("")) +
  `<div class="end"><button class="fin" data-act="finish">Finish and turn the page</button><button class="rst" data-act="reset">Reset this page</button>
  ${prev ? `<div class="cue">Last ${D.n}: ${nice(prev.t)}, ${prev.a} of ${prev.b} ticked</div>` : ""}<button class="lnk" data-go="-1">Cover</button><button class="lnk" data-go="7">Notes</button></div></section>`;
}
function notes() {
  return `<section class="page plain" style="--k:#2470c4"><div class="head"><h1>Notes</h1></div>
  <h2 style="margin-top:0">The rules</h2><ol><li>Do the pages in order. Miss a day or have duty? Pick up at the tab with the red dot. A duty day can count as your rest page.</li><li>Stop 1–2 reps short on each set. Last set goes to failure, except incline press, leg press and RDL.</li><li>Hit the top reps on every set? Add weight next time. The page tells you.</li><li>Rest 2–3 min on presses and legs, 2 min on back, 1 min on the small stuff.</li><li>Lifts stall for two weeks? Quit going to failure before you cut sets.</li></ol>
  <h2>Done so far</h2>${S.log.length ? S.log.slice(-12).reverse().map(l => `<div class="log"><span>${nice(l.t, {weekday:"short", month:"short", day:"numeric"})} · ${DAYS[l.d].n}</span><span>${l.a}/${l.b}</span></div>`).join("") + `<p class="cue">${S.log.length} workout${S.log.length === 1 ? "" : "s"} total</p>` : `<p class="cue">Nothing yet. Finished workouts show up here.</p>`}
  <h2>Page sound</h2><button class="lnk" data-act="sound">${S.mute ? "Turn it on" : "Turn it off"}</button><p class="cue">Can’t hear it? Flip your phone off silent.</p>
  <h2>Backup</h2><p class="cue">Everything is saved on this phone only. Deleting the icon deletes it, so copy a backup now and then.</p>
  <button class="lnk" data-act="copy">Copy backup</button><button class="lnk" data-act="paste">Restore</button><div id="bk"></div>
  <h2>Start over</h2><button class="lnk" data-act="wipe">Erase the whole notebook</button><div class="end"><button class="lnk" data-go="-1">Cover</button></div></section>`;
}
function toast(msg, back) {
  clearTimeout(timer); undo = back || null;
  $("#toast").innerHTML = `<div class="toast"><span>${esc(msg)}</span>${back ? '<button data-act="undo">Undo</button>' : ""}</div>`;
  timer = setTimeout(() => { $("#toast").innerHTML = ""; undo = null; }, back ? 8000 : 3500);
}
function mark(id) {
  $("#cnt").textContent = count(day).join("/");
  if (DAYS[day].rest) return document.querySelectorAll(".box").forEach((b, i) => b.setAttribute("aria-pressed", !!T(day, id)[i]));
  const s = DAYS[day].x.find(x => x[0] === id)[1], n = lift(id, s).s, el = $("#x-" + id), t = T(day, id);
  el.classList.toggle("done", isDone(day, id, n));
  el.querySelectorAll(".box").forEach((b, i) => b.setAttribute("aria-pressed", !!t[i]));
}
const snap = () => { const j = JSON.stringify(S), d = day; return () => { S = JSON.parse(j); day = d; save(); draw(); }; };
const ACT = {
  undo() { const u = undo; undo = null; $("#toast").innerHTML = ""; if (u) u(); },
  reset() {
    if (!count(day)[0] && !Object.values(S.reps[day] || {}).flat().some(Boolean)) return toast("This page is already clear.");
    const b = snap(); delete S.tick[day]; delete S.reps[day]; save(); draw(); toast(`${DAYS[day].n} page cleared.`, b);
  },
  finish() {
    const [a, b] = count(day), D = DAYS[day], back = snap();
    if (!a && !D.rest) return toast("Tick at least one set first.");
    (D.x || []).forEach(([id, s]) => {
      const e = lift(id, s), r = R(day, id).slice(0, e.s), t = T(day, id);
      if (!t.some(Boolean)) return;
      const has = r.some(Boolean), old = S.last[id] || {};
      S.last[id] = {w:e.rw, r: has ? r : old.r || [], top: r.filter(Boolean).length === e.s && r.every(x => Number(x) >= e.hi)};
    });
    S.log.push({t:today(), d:day, a, b}); delete S.tick[day]; delete S.reps[day];
    // a typed neck weight only lasts until the ramp moves on
    if (day === DELTS && deltsDone() % 2 === 0) { delete S.w.nfr; delete S.w.nba; }
    const was = day; S.next = (day + 1) % 7; save(); go(S.next, true);
    toast(`Day ${was+1} done${D.rest ? "" : `, ${a}/${b} sets`}. ${was === 6 ? "Whole week finished!" : `Next: ${DAYS[day].n}.`}`, back);
  },
  async copy() {
    const j = JSON.stringify(S);
    try { await navigator.clipboard.writeText(j); toast("Backup copied. Paste it into your Notes app."); }
    catch (e) { $("#bk").innerHTML = `<textarea readonly aria-label="Backup text">${esc(j)}</textarea>`; $("#bk textarea").select(); toast("Copy the text in the box."); }
  },
  paste() { $("#bk").innerHTML = `<textarea aria-label="Paste your backup" placeholder="Paste your backup here"></textarea><button class="lnk" data-act="load">Load it</button>`; $("#bk textarea").focus(); },
  load() {
    let o; try { o = JSON.parse($("#bk textarea").value); } catch (e) {}
    if (!valid(o)) return toast("That isn't a backup from this notebook.");
    const b = snap(); S = o; save(); draw(); toast("Backup loaded.", b);
  },
  sound() { S.mute = !S.mute; save(); draw(); rustle(); },
  wipe() { const b = snap(); S = fresh(); save(); draw(); toast("Notebook erased.", b); }
};
document.addEventListener("click", ev => {
  const b = ev.target.closest("button"); if (!b) return;
  const q = b.dataset;
  if (q.go) go(+q.go);
  else if (q.act) ACT[q.act]();
  else if (q.how) { open[q.how] = !open[q.how]; draw(); document.querySelector(`[data-how="${q.how}"]`).focus({preventScroll:true}); }
  else if (q.id) { const t = T(day, q.id); t[q.i] = !t[q.i]; save(); mark(q.id); }
});
document.addEventListener("input", ev => {
  const i = ev.target, q = i.dataset;
  if (q.r) { i.value = i.value.replace(/\D/g, ""); R(day, q.r)[q.i] = i.value; if (i.value) T(day, q.r)[q.i] = true; save(); mark(q.r); }
  if (q.w) { i.value = i.value.replace(",", ".").replace(/[^\d.]/g, ""); if (i.value) S.w[q.w] = i.value; else delete S.w[q.w]; save(); }
});
let sx, sy;
document.addEventListener("touchstart", ev => { const t = ev.touches[0]; sx = ev.touches.length === 1 && !ev.target.closest("input,textarea,.tabs") && t.clientX > 24 && t.clientX < innerWidth - 24 ? t.clientX : null; sy = t.clientY; }, {passive:true});
document.addEventListener("touchend", ev => {
  if (sx == null) return; const t = ev.changedTouches[0], x = t.clientX - sx, y = t.clientY - sy; sx = null;
  if (Math.abs(x) < 60 || Math.abs(x) < Math.abs(y) * 2) return;
  const to = day + (x < 0 ? 1 : -1); if (to >= COVER && to <= NOTES) go(to);
}, {passive:true});
document.addEventListener("focusin", ev => { if (ev.target.matches("[data-w],[data-r]")) ev.target.select(); });

if (/[?&]print/.test(location.search)) {
  document.body.classList.add("print"); $(".tabs").remove(); $("#app").className = "";
  $("#app").innerHTML = DAYS.filter(D => D.x).map(D => `<section class="page" style="--k:${D.k}"><div class="head"><h1>${D.n}</h1><span class="date">Atreyu’s Workouts<br>Date ____ / ____ / ____</span></div><div class="sub"><span>${D.t}</span></div>` +
    D.x.map(([id, s], k) => { const e = lift(id, s); return `<div class="ex"><div class="row"><span class="no">${k+1}.</span><span class="nm">${e.n}</span><span>${e.s} × ${e.lo}–${e.hi}${e.u ? " &nbsp; _______ " + (e.u === "lb" ? "lb" : e.u === "each" ? "lb each" : "lb a side") : ""}</span></div><div class="cue"><span>${'<i class="pb"></i>'.repeat(e.s)}</span>reps ______________________</div></div>`; }).join("") + `</section>`).join("");
} else {
  draw();
  if ("serviceWorker" in navigator && /^http/.test(location.protocol)) navigator.serviceWorker.register("sw.js").catch(() => {});
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
