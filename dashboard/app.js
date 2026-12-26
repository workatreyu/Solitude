'use strict';
/* The screens. All words about his plan, shops and numbers come from the private box, none are written here. */
(() => {
const $ = i => document.getElementById(i), el = (t, p = {}, ...k) => { const { cls, ...q } = p, e = Object.assign(document.createElement(t), q); if (cls) e.className = cls; e.append(...k.filter(x => x != null && x !== false)); return e; };
const S = Store.s, TZ = 'Asia/Tokyo', DAY = 864e5;
const home1 = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches, iphone = /iPhone|iPad|iPod/.test(navigator.userAgent);
const s = (n, w) => n + ' ' + w + (n === 1 ? '' : 's'), num = x => Number.isFinite(+x) ? +x : 0;

/* ---- days and clocks */
const dayIn = {}, fmt = (tz, o) => dayIn[tz + JSON.stringify(o)] ||= new Intl.DateTimeFormat('en-US', { timeZone: tz, ...o });
const parts = (tz, at) => { const o = {}; for (const p of fmt(tz, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short' }).formatToParts(at)) o[p.type] = p.value; return { day: `${o.year}-${o.month}-${o.day}`, h: +o.hour + o.minute / 60, wd: o.weekday, min: +o.minute }; };
const today = () => parts(TZ, Date.now()).day, plus = (d, n) => new Date(Date.parse(d + 'T00:00Z') + n * DAY).toISOString().slice(0, 10);
const nice = (d, long) => new Date(d + 'T00:00Z').toLocaleDateString('en-US', long ? { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' } : { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' });
const clock = t => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/ [AP]M/, m => m.toUpperCase()), short = t => clock(t).replace(':00', '');
const OFF = ['2026-12-25', '2027-01-01', '2027-01-18', '2027-02-15', '2027-05-31', '2027-06-18', '2027-07-05', '2027-09-06', '2027-10-11', '2027-11-11', '2027-11-25', '2027-12-24'];
const ZONES = [['New York', 'America/New_York'], ['Los Angeles', 'America/Los_Angeles']], span = m => m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`;
const call = (tz, now) => {
  const work = p => !/Sat|Sun/.test(p.wd) && !OFF.includes(p.day), p = parts(tz, now); if (work(p) && p.h >= 8 && p.h < 18) return { open: true, left: Math.round((18 - p.h) * 60) };
  let t = Math.ceil(now / 9e5) * 9e5; for (let i = 0; i < 1000; i++, t += 9e5) { const q = parts(tz, t); if (work(q) && q.h === 8) return { open: false, at: t }; }
  return { open: false, at: 0 };
};

/* ---- today's steps. planDay is in plan.js, the same file the PC uses */
const okStep = x => x && typeof x === 'object' && typeof x.text === 'string' && /^[\w.:-]{1,80}$/.test(x.id || '');
const okPlan = P => P && [P.from, P.to].every(d => /^\d{4}-\d\d-\d\d$/.test(d || '')) && P.days && typeof P.days === 'object';
const dayOf = t => { if (okPlan(S.plan)) try { const d = planDay(S.plan, { ...Store.all('steps/'), ...Store.all('duty/'), ...Store.all('log/') }, t); return { title: d.title || '', duty: !!d.duty, steps: d.steps.filter(okStep) }; } catch (e) { console.error(e); } return { title: '', duty: false, steps: [] }; };
const counters = () => {
  const P = S.plan, G = Store.get('set/goals') || {}, t = today(), all = {}, now = {}, logs = Store.all('log/');
  for (const k in logs) { const v = logs[k]; all[v.k] = (all[v.k] || 0) + num(v.n); if (v.day === t) now[v.k] = (now[v.k] || 0) + num(v.n); }
  return (P && Array.isArray(P.counters) ? P.counters : []).filter(c => c && /^[a-z]{1,20}$/.test(c.k || '')).map(c => { const g = { ...c, ...(G[c.k] || {}) }, n = all[c.k] || 0; return { k: c.k, label: String(c.label || c.k), button: String(c.button || '+1 ' + (c.label || c.k)), goal: num(g.goal), by: /^\d{4}-\d\d-\d\d$/.test(g.by || '') ? g.by : '', n, today: now[c.k] || 0, left: Math.max(0, num(g.goal) - n) }; });
};

/* ---- doing things, with a way back. Everything is saved on the phone before anything else happens */
const act = async (label, list) => {
  const back = list.map(([k]) => [k, Store.get(k)]);
  try { await Store.change(list); } catch (e) { return snack(e.message); }
  S.undo.push({ label, back, now: list.map(([k]) => Store.stamp(k)) }); S.undo = S.undo.slice(-20); Store.saveUndo(); snack(label, 'Undo', undo);
};
const undo = async () => {
  const u = S.undo.pop(); Store.saveUndo(); if (!u) return snack('Nothing to undo.');
  const still = u.back.filter(([k], i) => Store.stamp(k) === u.now[i]); if (!still.length) return snack('That was changed somewhere else since.');
  await Store.change(still); snack('Took it back.');
};
let st = 0;
const snack = (text, btn, f, ms) => { clearTimeout(st); const n = $('snack'); n.replaceChildren(el('span', { textContent: text })); if (btn) n.append(el('button', { textContent: btn, onclick: () => { n.hidden = true; f(); } })); n.hidden = true; void n.offsetWidth; n.hidden = false; st = setTimeout(() => { n.hidden = true; }, ms || (btn ? 9000 : 2600)); };
const one = (k, n = 1) => ({ k, n, at: Date.now() / 1000, day: today() }), id = () => Store.hex(4);
const count = c => act(c.button + (c.goal ? `. ${c.n + 1} of ${c.goal}` : ''), [['log/' + id(), one(c.k)]]);
const tick = (x, on) => { const t = today(); if (on) return act(x.text, [[`steps/${t}/${x.id}`, { done: true, at: Date.now() / 1000 }]]); const L = []; for (let d = x.from || t; d <= t; d = plus(d, 1)) if (Store.get(`steps/${d}/${x.id}`)) L.push([`steps/${d}/${x.id}`, null]); if (L.length) act('Not done yet: ' + x.text, L); };
const copy = async t => { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } };
const out = href => { const a = el('a', { href, target: '_blank', rel: 'noopener noreferrer' }); document.body.append(a); a.click(); a.remove(); };
const dial = href => { const a = el('a', { href }); document.body.append(a); a.click(); a.remove(); };

/* ---- small screen parts. A part is only rebuilt when it changed, so a tap never lands on nothing */
const seen = {}, part = (n, key, build) => { const k = JSON.stringify(key); if (seen[n] === k) return; seen[n] = k; const at = $(n), x = build(); at.replaceChildren(...[].concat(x).filter(y => y != null && y !== false)); };
const btn = (textContent, onclick, cls) => el('button', { textContent, onclick, cls: cls || '' });
const whereApp = w => { const [i, spot] = String(w || '').split('#'); return { app: S.apps.find(a => a.id === i), id: i, spot: spot || '' }; };

/* ---- the one thing to do now. moment.js decides, the same on the PC and here. plain() only steps in if it ever fails */
const skipped = new Set();
const decide = (day, C) => { if (S.plan || S.sy.ok) try { const m = moment({ docs: Store.all(''), plan: okPlan(S.plan) ? S.plan : null, now: Date.now(), steps: day.steps, title: day.title, skip: skipped }); if (m && m.big) return m; } catch (e) { console.error(e); } return plain(day, C); };
const plain = (day, C) => {
  const left = day.steps.filter(x => !x.done), x = left[0], lead = C.find(c => c.goal && c.left), tasks = Object.entries(Store.all('tasks/')).filter(([, t]) => !t.done).sort((a, b) => num(a[1].at) - num(b[1].at));
  const rest = lead ? `${lead.left} ${lead.label} left${lead.by ? ' by ' + nice(lead.by, true) : ''}.` : '';
  if (x) return { kind: 'step', step: x, big: x.text, small: [x.min ? x.min + ' min' : '', x.log ? `${x.have} of ${x.log.n} so far` : ''].filter(Boolean).join('. '), then: left[1] ? 'Then: ' + left[1].text : '' };
  if (day.steps.length) return { kind: 'done', big: 'Today is done', small: rest || 'Nothing else is planned.' };
  if (tasks.length) return { kind: 'task', task: tasks[0], big: tasks[0][1].text, small: rest };
  if (lead) return { kind: 'count', counter: lead, big: `${lead.left} ${lead.label} to go`, small: lead.by ? 'By ' + nice(lead.by, true) + '.' : '' };
  if (!S.plan && !S.sy.ok) return { kind: 'wait', big: 'Getting your plan', small: S.net ? 'One moment.' : 'It comes when you have internet.' };
  return { kind: 'empty', big: 'Nothing planned today', small: 'Add a task below.' };
};
const drawCard = (m, C) => {
  const c = m.shop, live = m.id === 'call', n = m.big.length, size = live ? (n > 20 ? 'l' : 'm') : n > 46 ? 'l' : n > 24 ? 'm' : '', acts = el('div', { cls: 'acts' }), out = [];
  if (live) out.push(el('div', { cls: 'of' }, el('span', { textContent: `${m.ring.done} of ${m.ring.of}. Open for ${m.open}` }), el('span', {}, btn('Skip', () => doAct('skip', m), 'quiet'), btn('Stop', () => doAct('stop', m), 'quiet'))));
  out.push(el('h1', { textContent: m.big, cls: size })); const small = (m.small || '').replace(/ ?I'll ring once at [\d:]+\./, ''); if (small) out.push(el('p', { cls: 'why', textContent: small }));
  if (c && (live || m.id === 'ready')) { if (c.saw) out.push(el('p', { cls: 'fact', textContent: c.saw })); if (c.note) out.push(el('p', { cls: 'soft', textContent: 'Last note: ' + c.note })); const L = lines(c).slice(0, 2); if (L.length) out.push(el('div', { cls: 'lines' }, ...L.map(t => el('p', { textContent: t })))); }
  if (live && c.phone) out.splice(3, 0, el('p', { cls: 'why', textContent: c.phone }));
  if (m.list) out.push(el('ul', { cls: 'steps' }, ...m.list.map(x => el('li', { textContent: x.text, cls: x.done ? 'd' : '' })))); if (m.ask) out.push(el('p', { cls: 'fact', textContent: m.ask })); if (m.note) out.push(el('p', { cls: 'soft', textContent: m.note }));
  if (m.kind) { // plain()
    if (m.kind === 'step') { const x = m.step, w = whereApp(x.open), k = x.log && C.find(q => q.k === x.log.k); if (w.app && w.app.phone) acts.append(btn('Open ' + w.app.name, () => openApp(w.id, w.spot), 'go')); if (k) acts.append(btn(k.button, () => count(k))); acts.append(btn('Done', () => tick(x, true))); }
    if (m.kind === 'task') acts.append(btn('Done', () => doneTask(m.task[0], true), 'go')); if (m.kind === 'count') acts.append(btn(m.counter.button, () => count(m.counter), 'go'));
  }
  for (const b of m.buttons || []) if (b.act !== 'ring') acts.append(btn(b.label, () => doAct(b.act, m), b.main ? 'go' : ''));
  if (live && c.dial) acts.firstChild.after(el('a', { cls: 'btn', href: 'tel:' + c.dial, textContent: 'Call on this phone' }));
  if (live && (S.words || {}).say) acts.append(btn('All the words', () => words(c, true)));
  if (acts.childElementCount) out.push(acts); if (m.then) out.push(el('p', { cls: 'then', textContent: 'Then: ' + m.then.replace(/^Then: /, '').replace(/^./, x => x.toLowerCase()) })); return out;
};
const drawQuick = m => { const has = a => (m.buttons || []).some(b => b.act === a), L = /^(call|duty|bed|pass|stopped|sundaydone|noshops|ten|timeup|walk)$/.test(m.id) || !S.plan ? [] : [has('list') ? null : btn('Add a shop', addShop), has('said') ? null : btn('Said it', () => doAct('said', m))].filter(Boolean); $('quick').className = L.length > 1 ? 'two' : 'one'; return L; };

/* ---- the shop's words, from the private box */
const W = () => moment.words(S.words, () => 'next Friday'), script = c => W().lines(c);
const lines = c => { const x = script(c).map(q => q[1]); return x[0] && x[0].length < 45 ? x : x.slice(0, 1).concat(x.slice(1, 2).filter(y => y.length < 90)); };
const words = (c, live) => {
  const w = S.words || {}; if (!w.say) return whereApp('desk').app ? openApp('desk') : snack('The words come from your PC. They aren\'t here yet.');
  const x = c || moment.card({ id: 'x', biz: 'the shop', town: '', status: 'new' }, Date.now()), other = W().back(x);
  sheet(c ? c.biz : 'The call', [live ? null : btn('Said it', () => { $('sheet').querySelector('[data-close]').click(); doAct('said', {}); }, 'go'), el('div', { cls: 'script' }, ...script(x).map(([a, b]) => el('div', {}, el('span', { cls: 'soft', textContent: a }), el('p', { textContent: b })))), other.length ? el('h2', { textContent: 'If he says' }) : null, ...other.map(([a, b, c2]) => el('details', {}, el('summary', { textContent: a }), el('p', { textContent: b }), c2 ? el('p', { cls: 'soft', textContent: c2 }) : null))].filter(Boolean));
};

/* ---- what each button does. Same documents as the PC and the Call desk write */
const doAct = async (a, m) => {
  const [k, ...r] = a.split(':'), v = r.join(':'), t = today(), now = Date.now(), day = Store.get('app/home/' + t) || {}, B = Store.get('app/home/block') || {}, on = p => Store.change([['app/home/' + t, { ...day, ...p }]]), block = b => Store.change([['app/home/block', b]]), c = m.shop, stamp = { at: now / 1000, day: t };
  const wrote = out => { const calls = Object.entries(Store.all('desk/calls/')).map(([q, x]) => ({ ...x, id: q.split('/')[2] })), duty = Object.fromEntries(Object.entries(Store.all('duty/')).filter(([, x]) => x.on).map(([q]) => [q.split('/')[1], true])), R = moment.result(c.lead, out, { now, calls, duty }); act(R.say, Object.entries(R.set)); $('scroll').scrollTop = 0; };
  if (k === 'r') return wrote(v); if (k === 'mailsent' || k === 'mailskip') return wrote(k);
  if (k === 'copy') return snack(await copy(c.dial || c.phone) ? 'Number copied.' : 'This phone won\'t let me copy that.');
  if (k === 'copymail') { const x = W().mail(m.mail, c); if (!x) return openApp('desk'); return snack(await copy(x) ? 'Copied. Paste it, check it, send it.' : 'This phone won\'t let me copy that.', null, null, 4000); }
  if (k === 'start') { skipped.clear(); return block({ start: now - 1, of: +v || 10 }); }
  if (k === 'skip') { skipped.add(c.id); const L = Object.entries(Store.all('desk/leads/')).map(([q, x]) => ({ ...x, id: q.split('/')[2] })); if (!moment.queue(L, now, skipped).length) { skipped.clear(); snack('That was the last one. Starting over.'); } $('scroll').scrollTop = 0; return draw(); }
  const tickIt = q => dayOf(t).steps.some(x => x.id === q && !x.done) ? [[`steps/${t}/${q}`, { done: true, at: now / 1000 }]] : []; if (k === 'more10') return block({ ...B, of: 10 }); if (k === 'stop') return block({ ...B, ended: now }); if (k === 'walked') return block({ ...B, walked: now }); if (k === 'keep') return block({ ...B, keep: true });
  if (k === 'said') return act('Said it out loud. Good.', [['app/said/' + id(), stamp]]); if (k === 'clip') { const n = Object.keys(Store.all('app/clips/')).length + 1; return act(n >= 5 ? 'All five. Good.' : `Clip ${n} of 5.`, [['app/clips/' + id(), stamp], ...(n >= 5 ? tickIt('film') : [])]); }
  if (k === 'step') { const x = dayOf(t).steps.find(q => q.id === v); return x && tick(x, true); } if (k === 'not') return act('Not today.', [['app/home/' + t, { ...day, not: { ...day.not, [v]: true } }]]);
  if (k === 'open') { const w = whereApp(v); return openApp(w.id, w.spot); } if (k === 'list') return addShop(); if (k === 'words') return words(c); if (k === 'how') return film ? film() : openApp('book');
  if (k === 'numbers') { const n = Object.values(Store.all('desk/calls/')).filter(x => x.out !== 'mail' && !x.move && x.at && parts(TZ, x.at).day === t); return snack(await copy(`${s(n.length, 'call')}, ${n.filter(x => x.out !== 'none').length} picked up. You?`) ? 'Copied. Paste it to your friend.' : 'This phone won\'t let me copy that.'); }
  if (k === 'friend') return snack(await copy('5:30 my time, 10 calls each, stay on the phone?') ? 'Copied. Paste it to your friend.' : 'This phone won\'t let me copy that.');
  if (k === 'callson') return act('Calls are on.', [['set/calls', { on: true }]]); if (k === 'go' || k === 'quit') return act(k === 'go' ? 'Going again.' : 'Stopped.', [['set/stop', { go: k === 'go', at: now / 1000 }]]);
  if (k === 'why') return act('Got it.', [['app/home/' + t, { ...day, why: v }], ['app/home/week', { day: t, why: v }], ...tickIt('check')]); if (k === 'nopass') return on({ pass: false }); if (k === 'notyet') return Store.change([['set/calls', { on: false, asked: now / 1000 }]]); if (k === 'night') return Store.change([['app/home/' + t, { ...day, night: true }], ...tickIt('bed')]);
  if (k === 'later' || k === 'pass') return on({ [k]: true }); if (k === 'yes') { await on({ yes: true }); return addShop(); } if (k === 'duties') return calendar(m.step); if (k === 'queue') return order();
  snack('That one works on your PC.');
};
/* his duty days, tap to mark. The plan moves around them */
const calendar = step => {
  const t = today(), end = okPlan(S.plan) && S.plan.to > t ? S.plan.to : plus(t, 42), first = plus(t, -((new Date(t + 'T00:00Z').getUTCDay() + 6) % 7)), box = el('div', { cls: 'cal' }, ...['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => el('span', { textContent: d })));
  for (let d = first; d <= end; d = plus(d, 1)) { const day = d, on = () => !!(Store.get('duty/' + day) || {}).on, b = btn('', async () => { await Store.change([['duty/' + day, on() ? null : { on: true }]]); b.ariaPressed = String(on()); }); b.append(d === first || d.endsWith('-01') ? el('small', { textContent: nice(d).split(' ')[1] }) : '', String(+d.slice(8))); b.ariaPressed = String(on()); b.ariaLabel = nice(d, true); b.disabled = d < t; box.append(b); }
  sheet((S.plan && S.plan.duty || {}).title ? S.plan.duty.title + 's' : 'Days', [el('p', { cls: 'soft', textContent: 'Tap the days. The plan moves around them.' }), box, btn('Done', () => { $('sheet').querySelector('[data-close]').click(); if (step) doAct('step:' + step, {}); }, 'go')]);
};
const order = () => { const at = moment.when(TZ, plus(today(), 1), 330), L = Object.entries(Store.all('desk/leads/')).map(([q, x]) => ({ ...x, id: q.split('/')[2] })), q = moment.queue(L, at).slice(0, 80); sheet('Tomorrow', q.length ? [el('ol', { cls: 'plainlist' }, ...q.map(l => el('li', {}, el('b', { textContent: l.biz }), el('span', { textContent: `${moment.city(l)}. ${moment.there(l, at).time} there.${l.plan ? ' Again.' : ''}` }))))] : [el('p', { textContent: 'Nobody to call yet.' }), btn('Add a shop', addShop, 'go')]); };
const STATE = /\b(A[KLRZ]|C[AOT]|D[CE]|FL|GA|HI|I[ADLN]|K[SY]|LA|M[ADEINOST]|N[CDEHJMVY]|O[HKR]|PA|RI|S[CD]|T[NX]|UT|V[AT]|W[AIVY])\b[\s\d-]*$/i;
const addShop = () => {
  const f = (name, hint, more) => { const i = el('input', { placeholder: hint, autocomplete: 'off', ...more }); return [i, el('label', { cls: 'f' }, el('span', { textContent: name }), i)]; };
  const [biz, a] = f('Shop', 'Name on the sign', { autocapitalize: 'words' }), [town, b] = f('Town and state', 'Springfield IL', { autocapitalize: 'words' }), [phone, c] = f('Phone', '217 555 0100', { type: 'tel' }), [who, d] = f('First name, if you have it', '', { autocapitalize: 'words' }), [why, e] = f('One true thing you saw', 'A job on their page', { autocapitalize: 'sentences', enterKeyHint: 'done' }), msg = el('p', { cls: 'soft', role: 'status' });
  const save = async ev => {
    ev.preventDefault(); const v = [biz, town, phone, who, why].map(i => i.value.replace(/\s+/g, ' ').trim()), l = { biz: v[0], town: v[1], phone: v[2], c: 'US', name: v[3].split(' ')[0], why: v[4], k: moment.kind({ biz: v[0] }), status: 'new', n: Date.now() }, no = (t, i) => { msg.textContent = t; msg.className = 'no'; i.focus(); }, num10 = moment.dial(l);
    if (!l.biz) return no('Write the shop\'s name.', biz); if (!/^\+1[2-9]\d{2}[2-9]\d{6}$/.test(num10)) return no('That number needs ten digits, like 217 555 0100.', phone); if (!STATE.test(l.town)) return no('Put the state behind the town, like Springfield IL. It sets their clock.', town);
    const twin = Object.values(Store.all('desk/leads/')).find(x => moment.dial(x) === num10); if (twin) return no(`You already have that number: ${twin.biz}.`, phone); if (!l.why) return no('Look at one of their jobs first. What did you see?', why);
    const i = Date.now().toString(36) + Store.hex(2); await act('Saved: ' + l.biz, [['desk/leads/' + i, l], ['log/desk-l-' + i, one('listed')]]); const n = Object.values(Store.all('log/')).filter(x => x.k === 'listed' && x.day === today()).reduce((q, x) => q + num(x.n), 0);
    for (const x of [biz, town, phone, who, why]) x.value = ''; msg.className = 'soft'; msg.textContent = `Saved. ${n} today.`; biz.focus();
  };
  sheet('Add a shop', [el('form', { onsubmit: save }, a, b, c, d, e, msg, el('button', { textContent: 'Save', cls: 'go' }))]);
};
let film = null;

/* ---- the rest of the home screen */
const doneTask = (k, on) => { const v = Store.get(k); if (!v) return; const o = { ...v, done: on }; if (on) o.done_at = Date.now() / 1000; else delete o.done_at; act((on ? 'Done: ' : 'Open again: ') + v.text, [[k, o]]); };
const draw = () => {
  if (!S.cfg || $('home').hidden) return; const t = today(), day = dayOf(t), C = counters(), m = decide(day, C), names = S.apps.map(a => [a.id, a.name, a.phone]);
  document.body.classList.toggle('calling', m.id === 'call' || m.id === 'walk'); part('card', [m, names, C, !!S.words], () => drawCard(m, C)); part('quick', [m.id, m.buttons, !!S.plan], () => drawQuick(m));
  part('day', [day, !!(S.plan && S.plan.duty), names], () => {
    if (!day.steps.length && !(S.plan && S.plan.duty)) return []; const n = day.steps.filter(x => x.done).length, on = !!(Store.get('duty/' + t) || {}).on;
    return [el('div', { cls: 'head' }, el('h2', { textContent: day.title || 'Today' }), day.steps.length ? el('span', { textContent: `${n} of ${day.steps.length} done` }) : null),
      el('ul', {}, ...day.steps.map(x => {
        const c = el('input', { type: 'checkbox', checked: x.done, ariaLabel: x.text }), w = whereApp(x.open), can = w.app && w.app.phone;
        c.onchange = () => { if (x.auto) { c.checked = true; return snack(`This ticks itself at ${x.log.n}.`); } tick(x, c.checked); };
        return el('li', { cls: 't' + (x.done ? ' d' : '') }, el('label', { cls: 'tick' }, c), el('button', { cls: 'txt', textContent: x.text, onclick: () => can ? openApp(w.id, w.spot) : snack(w.app ? w.app.name + ' is on your PC.' : x.text) }), el('span', { cls: 'end', textContent: x.log ? `${x.have} of ${x.log.n}` : x.min ? x.min + ' min' : '' }));
      })),
      S.plan && S.plan.duty ? el('div', { cls: 'duty' }, el('button', { textContent: on ? 'Back to a normal day' : S.plan.duty.title || 'Duty day', onclick: () => act(on ? 'Normal day' : S.plan.duty.title || 'Duty day', [['duty/' + t, on ? null : { on: true }]]) }), btn('Mark days ahead', () => calendar())) : null];
  });
  part('counts', C, () => C.map(c => el('div', { cls: 'cnt' }, el('b', { cls: 'num', textContent: c.n }), el('div', {}, el('span', { textContent: (c.goal ? `of ${c.goal} ` : '') + c.label }),
    el('small', { textContent: [c.today ? `${c.today} today` : '', c.goal ? c.left ? `${c.left} left${c.by ? (c.by < t ? ', was due ' : ' by ') + nice(c.by).replace(/^\w+, /, '') : ''}` : 'Goal reached' : ''].filter(Boolean).join(', ') })), btn(c.button, () => count(c)))));
  const Z = ZONES.map(([n, tz]) => [n, call(tz, Date.now())]);
  part('zones', Z, () => [el('h2', { textContent: 'Can you call now?' }), el('div', { cls: 'two' }, ...Z.map(([n, c]) => el('div', { cls: c.open ? 'y' : '' }, el('b', { textContent: n }), el('span', { textContent: c.open ? `Yes, for ${span(c.left)}` : c.at ? `Opens ${new Date(c.at).toLocaleDateString('en-US', { weekday: 'short' })} ${short(c.at)}` : 'Closed' }))))]);
  const cut = Date.now() / 1000 - 43200, T = Object.entries(Store.all('tasks/')).filter(([, v]) => typeof v.text === 'string' && (!v.done || num(v.done_at) > cut)).sort((a, b) => !!a[1].done - !!b[1].done || num(a[1].at) - num(b[1].at));
  part('tasks', T, () => T.map(([k, v]) => { const c = el('input', { type: 'checkbox', checked: !!v.done, ariaLabel: v.text }); c.onchange = () => doneTask(k, c.checked); return el('li', { cls: 't' + (v.done ? ' d' : '') }, el('label', { cls: 'tick' }, c), el('span', { cls: 'txt', textContent: v.text }), el('button', { cls: 'del', textContent: '×', ariaLabel: 'Delete ' + v.text, onclick: () => act('Deleted: ' + v.text, [[k, null]]) })); }));
  drawDock(); drawTimers();
};

/* ---- status, said plainly */
const status = () => {
  const n = Store.pending(), kept = n ? `Saved on this phone, ${s(n, 'change')} waiting` : '', at = S.sy.ok ? clock(S.sy.ok) : '';
  if (!S.disk) return ['no', 'This phone could not save. Free up some space'];
  if (S.stop === 'auth') return ['no', 'The code stopped working. Tap to fix']; if (S.stop === 'gone') return ['no', 'The code can\'t open your box. Tap to fix']; if (S.stop === 'open') return ['no', 'Stopped. Your box is public. Tap'];
  if (S.readonly && n) return ['no', 'This code can only read. Tap to fix'];
  if (S.limited > Date.now()) return ['', kept || `GitHub says wait until ${clock(S.limited)}`];
  if (kept) return ['', kept]; if (!S.net || navigator.onLine === false) return ['', at ? `No internet. Last update ${at}` : 'No internet'];
  return at ? ['ok', `Up to date ${at}`] : ['', 'Checking'];
};
const drawStatus = () => { const [c, t] = status(), n = $('status'); if (n.textContent !== t) n.textContent = t; if (n.className !== 'dot ' + c) n.className = 'dot ' + c; };

/* ---- timers */
let ac = null; const rang = new Set();
const beep = () => { if (!ac || ac.state !== 'running') return; [660, 880, 660, 880].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .24; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.3, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .22); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .23); }); };
/* "by" = the device that made the timer. Only that one rings it and clears it away. The others just show it counting */
const own = (k, v) => v.by ? v.by === S.me : Store.stamp(k).startsWith(S.me + ' ');
const timers = () => { const now = Date.now() / 1000; return Object.entries(Store.all('timers/')).filter(([k, v]) => num(v.end) > now - (own(k, v) ? 1800 : 0)).sort((a, b) => a[1].end - b[1].end); };
const drawTimers = () => {
  const now = Date.now() / 1000, old = Object.entries(Store.all('timers/')).filter(([k, v]) => own(k, v) && num(v.end) <= now - 1800).map(([k]) => [k, null]); if (old.length) return Store.change(old);
  const T = timers(); $('run').hidden = !T.length;
  part('run', T.map(([k, v]) => [k, v, v.end <= now]), () => T.map(([k, v]) => el('div', { cls: v.end <= now ? 'up' : '' }, el('b', { cls: 'num', id: 'c' + k }), el('span', { textContent: String(v.label || 'Timer') + (own(k, v) ? '' : v.by === 'pc' || !v.by ? ', rings on your PC' : ', on your other phone') }), own(k, v) ? btn(v.end <= now ? 'OK' : 'Stop', () => Store.change([[k, null]])) : null)));
  for (const [k, v] of T) { const n = $('c' + k), left = Math.max(0, Math.ceil(v.end - now)), x = v.end <= now ? 'Time\'s up' : left >= 3600 ? `${Math.floor(left / 3600)}:${String(Math.floor(left % 3600 / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}` : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; if (n && n.textContent !== x) n.textContent = x; if (v.end <= now && own(k, v) && !rang.has(k)) { rang.add(k); if (now - v.end < 5) beep(); } }
};
for (const m of [10, 25, 50]) $('mins').append(btn(m + ' min', () => { try { ac = ac || new AudioContext(); ac.resume(); } catch {} Store.change([['timers/' + id(), { end: Math.floor(Date.now() / 1000) + m * 60, label: m + ' minutes', by: S.me }]]); }));

/* ---- apps */
const face = a => { const svg = /^\s*<svg[\s>]/.test(a.icon) ? (/xmlns=/.test(a.icon) ? a.icon : a.icon.replace(/<svg/, '<svg xmlns="http://www.w3.org/2000/svg"')) : ''; return svg ? el('img', { src: 'data:image/svg+xml,' + encodeURIComponent(svg), alt: '' }) : el('i'); };
const tile = a => { const b = el('button', { cls: 'app' + (a.run || a.url || S.have[a.id] ? '' : ' off'), onclick: a.run || (() => openApp(a.id)) }, face(a), el('span', { textContent: a.name })); return b; };
const drawDock = () => { const A = [...S.apps.filter(a => a.phone), ...EXTRA]; part('dock', [A.map(a => [a.id, a.name, a.icon]), S.have], () => A.length <= 5 ? A.map(tile) : [...A.slice(0, 4), { name: 'All apps', id: 'all', icon: MORE, run: () => sheet('Apps', [el('div', { cls: 'grid' }, ...A.map(tile))]) }].map(tile)); };
const MORE = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#2a2c33"/><g fill="#f4f1e8"><rect x="8" y="8" width="6.500" height="6.500" rx="1.500"/><rect x="17.500" y="8" width="6.500" height="6.500" rx="1.500"/><rect x="8" y="17.500" width="6.500" height="6.500" rx="1.500"/><rect x="17.500" y="17.500" width="6.500" height="6.500" rx="1.500"/></g></svg>';
/* a screen of the shell itself: Film a job. Its files are only loaded when he opens it, or when a job was cut off half way */
const FILM = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#c6a2ff"/><path d="M8 10h9.500A2.500 2.500 0 0 1 20 12.500v7a2.500 2.500 0 0 1-2.500 2.500H8a2.500 2.500 0 0 1-2.500-2.500v-7A2.500 2.500 0 0 1 8 10zM21.500 14.600l4-2.500a.7.700 0 0 1 1 .6v6.600a.7.700 0 0 1-1 .6l-4-2.500z" fill="#0d0e11"/></svg>';
let filmed = null; const loadFilm = () => filmed || (filmed = import('./film/film.js').catch(e => { filmed = null; throw e; }));
const filmApi = { gh: Store.call, online: () => navigator.onLine !== false && S.net, toast: t => snack(t, null, null, 4000), docs: { all: async p => Store.all(p), set: async (k, v) => { await Store.change([[k, v]]); }, watch(p, f) { const say = () => f(Store.all(p)); setTimeout(say, 0); return Store.on(keys => { if ([...keys].some(k => k.startsWith(p))) say(); }); } } };
film = async () => { const box = el('div'); sheet('', [box]); try { const m = await loadFilm(); localStorage.setItem('dash-film-on', '1'); if (box.isConnected) unfilm = m.mount(box, filmApi); } catch (e) { console.error(e); if (box.isConnected) box.replaceChildren(el('p', { textContent: 'This screen did not load. Go back and tap it again.' })); } };
let unfilm = null;
/* Ask Claude: the question goes to the PC through the private box, the PC asks and writes the answer back. No key on the phone */
const ASK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#8fb8ff"/><path d="M9.500 8h13A3.500 3.500 0 0 1 26 11.500v7a3.500 3.500 0 0 1-3.500 3.500H16l-5.200 4.200a.8.800 0 0 1-1.300-.6V22A3.500 3.500 0 0 1 6 18.500v-7A3.500 3.500 0 0 1 9.500 8z" fill="#0d0e11"/></svg>';
const askClaude = () => {
  const box = el('textarea', { rows: 3, maxLength: 1900, placeholder: 'Ask anything, or paste what a shop wrote', ariaLabel: 'Your question', enterKeyHint: 'enter' }), pic = el('select', { ariaLabel: 'Picture' }), log = el('div', { cls: 'talk' });
  const go = btn('Ask', () => { const q = box.value.trim(); if (!q) return box.focus(); const v = { q, at: Date.now() / 1000, state: 'waiting' }; if (pic.value) v.sheet = pic.value; box.value = ''; pic.value = ''; Store.change([['ask/' + id(), v]]).then(() => Store.send()).catch(e => snack(e.message)); }, 'go');
  const drawAsk = () => {
    const now = Date.now() / 1000, P = Object.values(Store.all('inbox/')).filter(x => typeof x.path === 'string' && x.path.startsWith('inbox/')).sort((a, b) => num(b.at) - num(a.at)).slice(0, 8), had = pic.value;
    const k = JSON.stringify(P.map(x => x.path)); if (pic.dataset.k !== k) { pic.dataset.k = k; pic.replaceChildren(el('option', { value: '', textContent: 'No picture' }), ...P.map(x => el('option', { value: x.path, textContent: `${x.name || 'Picture'}, ${nice(new Date(num(x.at) * 1000).toISOString().slice(0, 10))}` }))); pic.value = had; } pic.hidden = !P.length;
    const A = Object.entries(Store.all('ask/')).filter(([, v]) => typeof v.q === 'string').sort((a, b) => num(b[1].at) - num(a[1].at)).slice(0, 12);
    log.replaceChildren(...A.map(([key, v]) => {
      const age = now - num(v.at), wait = v.state === 'waiting', say = v.state === 'done' ? String(v.a || '') : v.state === 'no' ? String(v.why || 'That did not work.') : age > 86400 ? 'Too old. Ask again.' : age > 90 ? 'Your PC isn\'t answering. Is the Dashboard open there, and is this phone switched on under Claude?' : Store.pending() ? 'Sending' : 'Waiting for your PC';
      return el('div', { cls: 'qa' }, el('b', { textContent: v.q }), el('p', { cls: v.state === 'done' ? '' : 'soft', textContent: say }), el('div', { cls: 'row' }, v.cost ? el('small', { cls: 'soft', textContent: 'Cost ' + v.cost }) : el('small'), v.state === 'done' ? btn('Copy', async () => snack(await copy(say) ? 'Copied.' : 'This phone won\'t let me copy that.'), 'quiet') : null, wait && age < 90 ? null : btn('Delete', () => act('Deleted: ' + v.q.slice(0, 40), [[key, null]]), 'quiet')));
    }));
  };
  sheet('Ask Claude', [box, pic, go, el('p', { cls: 'soft', textContent: 'Your PC asks for you and pays with the same monthly limit. It has to be on, with the Dashboard open.' }), log]); drawAsk();
  const stop = Store.on(drawAsk), t = setInterval(drawAsk, 5000); unfilm = () => { stop(); clearInterval(t); };
};
const EXTRA = [{ id: 'film', name: 'Film a job', icon: FILM, run: () => film() }, { id: 'ask', name: 'Ask Claude', icon: ASK, run: askClaude }];
let open1 = 0;
const openApp = async (i, spot) => {
  const a = S.apps.find(x => x.id === i); if (!a || !a.phone) return snack(a ? a.name + ' is on your PC.' : 'That is on your PC.');
  if (a.url) return out(a.url);
  if (Runner.id === i && !$('frame').hidden) return Runner.go(spot || ''); Voice.wake(); const n = ++open1; let f = null; try { f = await Store.app(i); } catch {} if (n !== open1) return;
  if (!f || !f.html) return snack(S.net ? `${a.name} is still loading. Try again in a moment.` : `${a.name} isn't on this phone yet. It comes when you have internet.`);
  $('appname').textContent = a.name; $('again').hidden = true; $('frame').hidden = false; $('snack').hidden = true; if (!history.state || !history.state.app) history.pushState({ app: 1 }, ''); $('leave').focus({ preventScroll: true });
  Runner.start($('stagebox'), i, f.html, spot || '', {
    open: w => { const x = whereApp(w); openApp(x.id, x.spot); }, copy, link: dial, ready: () => {},
    offer: t => new Promise(ok => { let did = false; snack('Copy this?', 'Copy', async () => { did = true; const g = await copy(t); snack(g ? 'Copied.' : 'This phone won\'t let me copy that.'); ok(g); }); setTimeout(() => did || ok(false), 9500); }),
    snag: m => { console.warn('App error:', m); $('again').hidden = false; $('again').onclick = () => { Runner.close(); openApp(i, spot); }; }
  });
};
const leave = () => { open1++; Runner.close(); $('frame').hidden = true; $('snack').hidden = true; hideSheet(); draw(); };
$('leave').onclick = () => { leave(); if (history.state && history.state.app) history.back(); };
addEventListener('popstate', () => { if (history.state && history.state.app) return; if (unfilm && unfilm.back && unfilm.back()) return history.pushState({ app: 1 }, ''); leave(); });

/* ---- second screens: settings, all apps */
const sheet = (name, body) => { $('snack').hidden = true; $('sheetname').textContent = name; $('sheetbody').replaceChildren(...body); $('sheet').hidden = false; $('sheetbody').scrollTop = 0; if (!history.state || !history.state.app) history.pushState({ app: 1 }, ''); };
const hideSheet = () => { try { const u = unfilm; unfilm = null; typeof u === 'function' ? u() : u && u.unmount && u.unmount(); } catch (e) { console.error(e); } $('sheet').hidden = true; $('sheetbody').replaceChildren(); };
$('sheet').addEventListener('click', e => { if (e.target.closest('[data-close]')) { if (unfilm && unfilm.back && unfilm.back()) return; leave(); if (history.state && history.state.app) history.back(); } });
const FIX = { auth: 'The code stopped working. On your PC press Connect my iPhone, then paste or scan the new one.', gone: 'This code can\'t open your box any more. On your PC press Connect my iPhone to get a new one.', open: 'Your box on GitHub is public, so anybody could read it. Nothing goes up until it is private again.', ro: 'This code can read but not write. On your PC make a new one with Contents: Read and write.' };
const settings = () => {
  const [, t] = status(), n = Store.pending(), why = S.stop ? FIX[S.stop] : S.readonly ? FIX.ro : '', again = btn('Check now', async () => { again.disabled = true; again.textContent = 'Checking'; await Store.now(); if (!$('sheet').hidden) settings(); });
  const off = btn('Disconnect this phone', async () => { if (!off.dataset.y) { off.dataset.y = 1; off.textContent = Store.pending() ? `Tap again. ${s(Store.pending(), 'change')} didn't go up and will be lost` : 'Tap again to disconnect'; return; } off.disabled = true; try { if (localStorage.getItem('dash-film-on')) await (await loadFilm()).wipe(); } catch (e) { console.error(e); indexedDB.deleteDatabase('dash-film'); } await Store.forget(); location.replace(location.pathname); });
  const files = [...S.bad.map(f => `${f} can't be read. The rest still works.`), ...S.badApps.map(a => `${a} didn't come through whole. It tries again every minute.`)];
  sheet('Settings', [el('p', { textContent: t + '.' }), why ? el('p', { textContent: why }) : null, ...files.map(f => el('p', { cls: 'soft', textContent: f })), again,
    S.stop || S.readonly ? btn('Paste a new code', () => pasteInto(m => snack(m, null, null, 6000)), 'go') : null,
    home1 ? null : btn('Put it on the Home Screen', () => { leave(); show('setup'); }),
    el('h2', { textContent: 'This phone' }), btn('Copy code', async e => { const g = await copy(Store.code()); snack(g ? 'Copied. It opens your box, so don\'t send it to anybody.' : 'This phone won\'t let me copy that.', null, null, 4000); }), el('p', { cls: 'soft', textContent: 'For the Home Screen app or a second phone.' }), off,
    el('p', { cls: 'soft', textContent: `This phone is called ${S.me}. ${offline}${version ? ' Version ' + version + '.' : ''}` })].filter(Boolean));
};
$('status').onclick = $('more').onclick = settings;

/* ---- pairing */
const SAY = { code: 'That is not a Dashboard code. Copy it again, then tap Paste code.', auth: 'This code doesn\'t work. On your PC press Connect my iPhone to get a new one.', gone: 'This code can\'t open your box. On your PC press Connect my iPhone to get a new one.', open: 'That box is public, so anybody could read it. Make it private on GitHub, then try again.', net: 'GitHub didn\'t answer. Check your internet and try again.', limit: 'GitHub says wait a minute. Then try again.', denied: 'This code isn\'t allowed in. On your PC press Connect my iPhone to get a new one.', odd: 'GitHub had a problem. Try again in a minute.' };
const show = n => { for (const p of ['pair', 'setup', 'home']) $(p).hidden = p !== n; if (n === 'home') { draw(); drawStatus(); } };
const tell = (t, bad) => { $('pairmsg').textContent = t; $('pairmsg').className = bad ? 'no' : 'soft'; };
const connect = async (text, say) => { say('Checking the code'); const r = await Store.pair(text); if (!r.ok) { const w = SAY[r.why] || SAY.odd; say(w, true); if (S.cfg && !$('pair').hidden) { show('home'); snack(w, null, null, 7000); } return false; } say(''); $('codebox').value = ''; leave(); show(home1 || localStorage.getItem('dash-here') ? 'home' : 'setup'); if (r.later) snack('Saved. No internet yet, so it checks the code later.', null, null, 6000); return true; };
const pasteInto = async say => { let t = ''; try { t = await navigator.clipboard.readText(); } catch { return say('Paste didn\'t work. Hold your finger on the box below, then tap Paste.', true); } return connect(t, say); };
$('paste').onclick = () => pasteInto(tell);
$('byhand').onsubmit = e => { e.preventDefault(); $('codebox').blur(); connect($('codebox').value, tell); };
$('copycode').onclick = async () => { const g = await copy(Store.code()); $('copycode').textContent = g ? 'Copied' : 'Could not copy. Tap again'; setTimeout(() => { $('copycode').textContent = 'Copy code'; }, 2500); };
$('here').onclick = () => { try { localStorage.setItem('dash-here', '1'); } catch {} show('home'); };
$('addtask').onsubmit = e => { e.preventDefault(); const t = $('task').value.replace(/\s+/g, ' ').trim().slice(0, 200); if (!t) return $('task').focus(); $('task').value = ''; act('Added: ' + t, [['tasks/' + id(), { text: t, done: false, at: Date.now() / 1000 }]]); };

/* ---- the keyboard: keep what he types in sight */
const vv = window.visualViewport, fit = () => { if (!vv) return; const kb = innerHeight - vv.height > 120 && vv.scale < 1.05, R = document.documentElement; R.style.setProperty('--h', kb ? vv.height + 'px' : '100%'); document.body.classList.toggle('kb', kb); if (kb) { scrollTo(0, 0); const a = document.activeElement; if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) setTimeout(() => a.scrollIntoView({ block: 'center' }), 60); } };
if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', () => { if (document.body.classList.contains('kb') && vv.offsetTop > 0) scrollTo(0, 0); }); }

/* ---- new versions of the app itself */
let offline = '', version = '', touched = false; addEventListener('pointerdown', () => { touched = true; }, { once: true, capture: true });
const updates = async () => {
  if (!('serviceWorker' in navigator)) return; const sw = navigator.serviceWorker; let going = false;
  const reload = () => { if (!going) return; going = false; location.reload(); };
  const go = w => { going = true; w.postMessage('go'); setTimeout(reload, 4000); }; sw.addEventListener('controllerchange', reload);
  sw.addEventListener('message', e => { if (e.data && e.data.version) { version = e.data.version; offline = e.data.whole ? 'It opens without internet.' : ''; } });
  try {
    const reg = await sw.register('sw.js', { scope: './', updateViaCache: 'none' });
    const offer = w => { if (!touched && performance.now() < 4000 && !sessionStorage.getItem('dash-went')) { sessionStorage.setItem('dash-went', '1'); return go(w); } $('fresh').hidden = false; $('fresh').onclick = () => { $('fresh').textContent = 'Updating'; go(w); }; };
    if (reg.waiting && reg.active) offer(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing, had = !!reg.active; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && had) offer(w); }); });
    let last = Date.now(); const look = () => { if (!document.hidden && Date.now() - last > 6e5) { last = Date.now(); reg.update().catch(() => {}); } }; document.addEventListener('visibilitychange', look); setInterval(look, 60000);
    sw.ready.then(r => r.active && r.active.postMessage('version'));
  } catch (e) { console.warn('No offline copy yet:', e.message); }
};

/* ---- start */
const boot = async () => {
  const at = location.hash; if (/^#p=/.test(at)) history.replaceState(null, '', location.pathname + location.search.replace(/[?&]?fresh/, '')); else if (history.state || /fresh/.test(location.search)) history.replaceState(null, '', location.pathname);
  try { await Store.load(); } catch (e) { console.error(e); S.disk = false; if (!S.me) S.me = 'iphone-' + Store.hex(2); }
  $('boot').hidden = true; Store.on(() => { draw(); drawStatus(); });
  if (S.cfg) show('home'); else show('pair');
  if (/^#p=/.test(at)) { show('pair'); await connect(at, tell); }
  if (!S.disk && !S.cfg) tell('This phone won\'t let me save anything. Turn off Private Browsing, then open the link again.', true);
  Store.start(); try { S.cfg && navigator.storage.persist().catch(() => {}); } catch {}
  let was = ''; setInterval(() => { if (document.hidden || !S.cfg || $('home').hidden) return; drawStatus(); drawTimers(); const k = clock(Date.now()); if (k !== was) { was = k; draw(); } }, 500);
  updates(); if (S.cfg && localStorage.getItem('dash-film-on')) setTimeout(() => loadFilm().then(m => m.resume && m.resume(filmApi)).catch(() => {}), 2500);
};
addEventListener('hashchange', () => { if (/^#p=/.test(location.hash)) { const at = location.hash; history.replaceState(null, '', location.pathname); leave(); show('pair'); connect(at, tell); } });
boot().catch(e => { console.error(e); $('boot').hidden = false; $('slow').style.cssText = 'opacity:1;animation:none'; });
})();
