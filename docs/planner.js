'use strict';
/* Everything a person writes stays in this browser's own storage (keys that start with "planner."). Nothing is ever sent anywhere.
   Every change is read-change-write on one small part, so two open copies never wipe each other. */
const $ = (s, e = document) => e.querySelector(s), PRE = 'planner.';
function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v == null || v === false) continue; else if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && !k.includes('-') && k !== 'list') e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  e.append(...kids.flat(Infinity).filter(x => x != null && x !== false)); return e;
}
const svg = (d, c = '') => { const t = document.createElement('template'); t.innerHTML = `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`; return t.content.firstChild; };
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'], DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const two = n => String(n).padStart(2, '0'), K = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`, D = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const plus = (k, n) => { const d = D(k); d.setDate(d.getDate() + n); return K(d); }, today = () => K(new Date());
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// ---- storage ----
const memory = {}; let broken = false;
function get(k, or = {}) { if (k in memory) return structuredClone(memory[k]); try { const s = localStorage.getItem(PRE + k); return s ? JSON.parse(s) : structuredClone(or); } catch (e) { return structuredClone(or); } }
function put(k, fn) {
  const o = get(k), r = fn(o) || o;
  try { localStorage.setItem(PRE + k, JSON.stringify(r)); delete memory[k]; if (broken) { broken = false; $('#warn').hidden = true; } }
  catch (e) { memory[k] = r; broken = true; $('#warn .wrap').textContent = 'This phone isn’t saving right now, so what you write is lost when you close the planner. A private window or a full phone can cause it.'; $('#warn').hidden = false; }
  return r;
}
const allKeys = () => { try { return Object.keys(localStorage).filter(k => k.startsWith(PRE)).map(k => k.slice(PRE.length)); } catch (e) { return []; } };
const day = k => get('day:' + k), setDay = (k, fn) => put('day:' + k, fn);

// ---- names, responsibilities, birthdays ----
const START = { spouse: { id: 's', name: 'My husband' }, kids: [], others: [], areas: [{ id: 'a1', name: 'Church', duties: [] }, { id: 'a2', name: 'Home', duties: [] }, { id: 'a3', name: 'Everything else', duties: [] }], days: [] };
const settings = () => { const s = get('settings', START); for (const k in START) if (s[k] === undefined) s[k] = structuredClone(START[k]); return s; };
// the same person keeps the same id when a name is corrected, so nothing written about them is lost
function match(names, old, pre) {
  const left = [...old], out = names.map(n => { const i = left.findIndex(o => o.name === n); return i < 0 ? { name: n } : left.splice(i, 1)[0]; });
  out.forEach((o, i) => { if (o.id) return; const same = left.findIndex(x => old.indexOf(x) === i); o.id = same >= 0 && names.length === old.length ? left.splice(same, 1)[0].id : pre + newId(); }); return out;
}
const lines = s => s.split('\n').map(x => x.trim()).filter(Boolean);
function fromLink(text) {            // the names in a private link: everything after #start= , which a browser never sends to a server
  const m = /#start=([\w-]+)/.exec(text || ''); if (!m) return null;
  try { const b = atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), o = JSON.parse(new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0)))); return o && typeof o === 'object' ? { o, code: m[1] } : null; } catch (e) { return null; }
}
const str = (x, n = 80) => typeof x === 'string' ? x.slice(0, n) : '';
function useLink({ o, code }) {
  const was = settings(), names = a => (Array.isArray(a) ? a : []).map(x => str(x)).filter(Boolean).slice(0, 40);
  put('settings', () => ({
    spouse: { id: 's', name: str(o.spouse) }, kids: match(names(o.kids), was.kids, 'k'), others: match(names(o.others), was.others, 'o'),
    areas: (Array.isArray(o.areas) ? o.areas : []).slice(0, 12).map((a, i) => { const old = was.areas.find(x => x.name === str(a.name)) || was.areas[i]; return { id: old ? old.id : 'a' + newId(), name: str(a.name), duties: match(names(a.duties), old ? old.duties : [], 'd') }; }),
    days: (Array.isArray(o.days) ? o.days : []).slice(0, 400).map(b => ({ m: +b.m || 1, d: +b.d || 0, y: +b.y || 0, name: str(b.name) })).filter(b => b.name), code }));
}
function makeLink() {
  const s = settings(), o = { spouse: s.spouse.name, kids: s.kids.map(x => x.name), others: s.others.map(x => x.name), areas: s.areas.map(a => ({ name: a.name, duties: a.duties.map(d => d.name) })), days: s.days };
  return location.origin + location.pathname + '#start=' + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// ---- holidays, worked out for any year ----
const cache = {};
function holidays(y) {
  if (cache[y]) return cache[y]; const o = cache[y] = {}, U = (m, d) => new Date(y, m - 1, d, 12), add = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; }, on = (d, n) => (o[K(d)] ||= []).push(n);
  const nth = (m, w, n) => { const f = U(m, 1); return add(f, (w - f.getDay() + 7) % 7 + 7 * (n - 1)); }, last = (m, w) => { const l = U(m + 1, 0); return add(l, -((l.getDay() - w + 7) % 7)); };
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, g = Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3), h = (19 * a + b - d - g + 15) % 30, l = (32 + 2 * e + 2 * (c >> 2) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), q = h + l - 7 * m + 114, E = U(Math.floor(q / 31), q % 31 + 1);
  on(U(1, 1), 'New Year’s Day'); on(U(1, 6), 'Epiphany'); on(nth(1, 1, 3), 'Martin Luther King Jr. Day'); on(U(2, 14), 'Valentine’s Day'); on(nth(2, 1, 3), 'Presidents’ Day'); on(U(3, 17), 'St. Patrick’s Day');
  on(add(E, -46), 'Ash Wednesday'); on(add(E, -7), 'Palm Sunday'); on(add(E, -3), 'Maundy Thursday'); on(add(E, -2), 'Good Friday'); on(E, 'Easter Sunday'); on(add(E, 39), 'Ascension Day'); on(add(E, 49), 'Pentecost');
  on(nth(3, 0, 2), 'Clocks go forward'); on(nth(11, 0, 1), 'Clocks go back'); on(nth(5, 0, 2), 'Mother’s Day'); on(last(5, 1), 'Memorial Day'); on(U(6, 19), 'Juneteenth'); on(nth(6, 0, 3), 'Father’s Day');
  on(U(7, 4), 'Independence Day'); if (!U(7, 4).getDay()) on(U(7, 5), 'Independence Day (observed)'); on(nth(9, 1, 1), 'Labor Day'); on(nth(10, 1, 2), 'Columbus Day'); on(U(10, 31), 'Halloween'); on(add(nth(11, 1, 1), 1), 'Election Day'); on(U(11, 11), 'Veterans Day'); on(nth(11, 4, 4), 'Thanksgiving');
  const x = U(12, 25); on(add(x, -(x.getDay() || 7) - 21), 'First Sunday of Advent'); on(U(12, 24), 'Christmas Eve'); on(x, 'Christmas Day'); on(U(12, 31), 'New Year’s Eve'); return o;
}
const own = (k, s) => { const d = D(k), y = d.getFullYear(); return s.days.filter(b => b.d && (!b.y || b.y === y) && K(new Date(y, b.m - 1, b.d, 12)) === k).map(b => b.name); };
function notesFor(k, s, short) {
  const o = [...(holidays(+k.slice(0, 4))[k] || []), ...own(k, s)]; if (short) return o;
  const t = plus(k, 1); for (const n of holidays(+t.slice(0, 4))[t] || []) if (n.startsWith('Clocks')) o.push(n + ' tonight');
  return [...o, ...own(plus(k, 7), s).map(n => 'In one week: ' + n)];
}

// ---- pieces of the page ----
const grow = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 1 + 'px'; }, growAll = () => { const l = [...document.querySelectorAll('textarea.line')]; l.forEach(t => { t.style.height = 'auto'; }); const h = l.map(t => t.scrollHeight); l.forEach((t, i) => { t.style.height = h[i] + 1 + 'px'; }); };
// nothing on the page may move while the mouse button is down, or the click lands beside its target
let held = false; const waiting = [], still = f => held ? waiting.push(f) : f();
function field(label, value, save, ph = '', props = {}) {
  return el('textarea', { class: 'line', rows: 1, 'aria-label': label, placeholder: ph, value: value || '', oninput: e => { grow(e.target); save(e.target.value); }, ...props });
}
const TICK = 'M5 12.5l5 5L21 4', ARROW = 'M2 12h19M15 6.500l6 5.500-6 5.500', TO = 'M4 12h15M13 6l6 6-6 6';
let view = { v: 'day', k: today() }, auto = true;

// one thing to do; an empty one at the end of each list waits for the next
function taskRow(k, where, t, label, numbered) {
  let id = t && t.id; const find = o => (o.t || []).find(x => x.id === id), row = el('div', { class: 'task' }), read = () => find(day(k));
  const change = fn => setDay(k, o => { const x = find(o); if (x) fn(x, o); });
  const text = field(label, t && t.x, v => {
    if (!id) { if (!v.trim()) return; id = newId(); setDay(k, o => { (o.t ||= []).push({ id, w: where, x: v }); }); row.after(taskRow(k, where, null, label, numbered)); growAll(); paint(); return; }
    change(x => { x.x = v; }); if (read()?.n) firsts();
  }, t ? '' : 'to do', { enterKeyHint: 'next',
    onkeydown: e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); const n = row.nextElementSibling; id && n?.classList.contains('task') ? n.querySelector('textarea').focus() : e.target.blur(); } },
    onblur: e => { const t = e.target; still(() => { if (id && !t.value.trim() && document.activeElement !== t) { unmove(); setDay(k, o => { o.t = o.t.filter(x => x.id !== id); }); row.remove(); firsts(); } }); } });
  const unmove = () => { const x = read(); if (x?.m) setDay(x.m, o => { o.t = (o.t || []).filter(y => y.id !== id || y.d); }); };
  const box = el('button', { class: 'box', role: 'checkbox', onclick: () => { if (!id) return text.focus(); const x = read(); if (x.m) { unmove(); change(y => { delete y.m; }); } else change(y => { y.d = !y.d; }); paint(); firsts(); } }, el('i', {}, svg(TICK, 'tick'), svg(ARROW, 'arrow')));
  const go = el('button', { class: 'go', onclick: () => { const to = plus(k, 1); let x; change(y => { y.m = to; x = { ...y }; }); if (!x) return; delete x.m; delete x.d; setDay(to, o => { if (!(o.t ||= []).some(y => y.id === id)) o.t.push(x); }); paint(); firsts(); toast('Moved to ' + (to === plus(today(), 1) ? 'tomorrow' : DAYS[D(to).getDay()])); } }, svg(TO));
  const num = numbered && el('button', { class: 'num', onclick: () => { if (!id) return text.focus(); change(x => { x.n = ((x.n || 0) + 1) % 4; if (!x.n) delete x.n; }); paint(); firsts(); } });
  function paint() { const x = read() || {}, n = x.x || 'new line'; row.className = 'task' + (x.d ? ' done' : x.m ? ' moved' : '') + (id ? '' : ' fresh'); box.setAttribute('aria-checked', x.d ? 'true' : 'false'); box.setAttribute('aria-label', x.m ? `Moved to the next day: ${n}. Tap to bring it back` : 'Done: ' + n); go.hidden = !id || !!x.d || !!x.m; go.setAttribute('aria-label', 'Move to the next day: ' + n); if (num) { num.textContent = x.n || ''; num.setAttribute('aria-label', `Order: ${x.n || 'none'}. ${n}`); } }
  if (num) row.append(num); row.append(box, text, go); paint(); return row;
}
const tasks = (k, o, where, label, numbered) => [...(o.t || []).filter(t => t.w === where).map(t => taskRow(k, where, t, label, numbered)), taskRow(k, where, null, label, numbered)];
function dutyRow(k, o, a, d) {
  const st = () => day(k).duty?.[d.id] || {}, set = fn => setDay(k, q => { fn((q.duty ||= {})[d.id] ||= {}); }), row = el('div', { class: 'task dutyrow' });
  const num = el('button', { class: 'num', onclick: () => { set(x => { x.n = ((x.n || 0) + 1) % 4; if (!x.n) delete x.n; }); paint(); firsts(); } }), box = el('button', { class: 'box', role: 'checkbox', onclick: () => { set(x => { x.d = !x.d; }); paint(); firsts(); } }, el('i', {}, svg(TICK, 'tick')));
  function paint() { const x = st(); row.classList.toggle('done', !!x.d); box.setAttribute('aria-checked', x.d ? 'true' : 'false'); box.setAttribute('aria-label', 'Done: ' + d.name); num.textContent = x.n || ''; num.setAttribute('aria-label', `Order: ${x.n || 'none'}. ${d.name}`); }
  row.append(num, box, el('span', { class: 'duty' }, d.name), field(d.name + ', for this day', st().x, v => { set(x => { x.x = v; }); if (st().n) firsts(); })); paint(); return row;
}
// on a computer the waiting empty line stays out of sight once something is written; the plus brings it back
const plusFor = name => el('button', { class: 'add', 'aria-label': 'Add for ' + name, title: 'Add', onclick: e => { const box = e.currentTarget.closest('.adds'); box.classList.add('adding'); const l = box.querySelectorAll('.fresh textarea'); l[l.length - 1]?.focus(); } }, '+');
document.addEventListener('focusin', e => { if (e.target.matches?.('.row.adds .todos textarea')) e.target.closest('.adds').classList.add('adding'); });
// what is prayed for someone stays from day to day until it is changed
const latest = (o, k) => { const ks = Object.keys(o || {}).filter(x => x <= k).sort(); return ks.length ? o[ks.at(-1)] : ''; };
function person(k, o, p, cls, prays) {
  return el('div', { class: 'row adds ' + cls }, el('h3', {}, p.name, plusFor(p.name)), el('div', { class: 'both' }, el('div', { class: 'todos' }, tasks(k, o, p.id, 'To do for ' + p.name)),
    el('div', { class: 'pray' }, el('span', {}, 'pray'), field('To pray for ' + p.name, latest(prays[p.id], k), v => put('pray', q => { (q[p.id] ||= {})[k] = v; })))));
}
// goals and events are written once and stay until they are finished
function staying(k, key, label, ph) {
  const box = el('div'), list = get(key, { l: [] }).l.filter(x => x.from <= k && (!x.to || x.to >= k)), goal = key === 'goals';
  const one = x => {
    let id = x && x.id; const row = el('div', { class: 'task' }), change = fn => put(key, q => { const y = (q.l ||= []).find(z => z.id === id); if (y) fn(y); }), read = () => get(key, { l: [] }).l.find(z => z.id === id) || {};
    const t = field(label, x && x.x, v => { if (!id) { if (!v.trim()) return; id = newId(); put(key, q => { (q.l ||= []).push({ id, x: v, from: k }); }); row.after(one(null)); growAll(); paint(); } else change(y => { y.x = v; }); }, x ? '' : ph, { onblur: e => { const t = e.target; still(() => { if (id && !t.value.trim() && document.activeElement !== t) { put(key, q => { q.l = q.l.filter(z => z.id !== id); }); row.remove(); } }); } });
    const b = el('button', { class: 'box', role: 'checkbox', onclick: () => { if (!id) return t.focus(); if (goal) setDay(k, q => { const g = q.goal ||= {}; g[id] ? delete g[id] : g[id] = 1; }); else change(y => { y.to ? delete y.to : y.to = k; }); paint(); } }, el('i', {}, svg(TICK, 'tick')));
    const end = goal && el('button', { class: 'go', 'aria-label': 'Take this goal off after today', onclick: () => { change(y => { y.to = k; }); paint(); toast('This goal ends today', () => { change(y => { delete y.to; }); paint(); }); } }, svg('M7 7l10 10M17 7L7 17'));
    function paint() { const y = read(), on = goal ? !!day(k).goal?.[id] : !!y.to; row.className = 'task' + (on ? ' done' : '') + (id ? '' : ' fresh'); b.setAttribute('aria-checked', on ? 'true' : 'false'); b.setAttribute('aria-label', (goal ? 'Done today: ' : 'Finished: ') + (y.x || 'new line')); if (end) end.hidden = !id || !!y.to; }
    row.append(b, t); if (end) row.append(end); paint(); return row;
  };
  box.append(...list.map(one), one(null)); return box;
}
const KEEP = [['r', 'Something remarkable'], ['a', 'Answered prayer'], ['g', 'God told me to give'], ['u', 'Received unexpectedly'], ['t', 'Thankful for']];

function firsts() {      // the numbered things, at the top of the day
  const box = $('#firsts'); if (!box) return; const o = day(view.k), s = settings(), l = [];
  for (const t of o.t || []) if (t.n && !t.d && !t.m && t.x.trim()) l.push([t.n, t.x]);
  for (const a of s.areas) for (const d of a.duties) { const x = o.duty?.[d.id]; if (x?.n && !x.d) l.push([x.n, d.name + (x.x ? ' ' + x.x : '')]); }
  l.sort((a, b) => a[0] - b[0]); box.hidden = !l.length; box.replaceChildren(...l.map(([n, x]) => el('div', {}, el('b', {}, n + '  '), el('span', {}, x))));
}
function installCard() {
  if (HOME || !(IOS || /Android/.test(navigator.userAgent)) || get('hidecard', 0) === today()) return null;
  const c = el('div', { class: 'card over', id: 'install' }, el('h2', {}, 'Put it on your home screen'));
  if (IOS) c.append(el('p', {}, 'Tap Share (if you don’t see it, tap ••• first), then Add to Home Screen. Open the planner from there before you write.'), el('p', { class: 'quiet' }, 'What you write here in Safari doesn’t move to the home screen.'));
  else c.append(el('p', {}, asked ? 'Then it opens like an app, also without internet.' : 'In Chrome, tap ⋮ and then Add to home screen. It then opens like an app, also without internet.'), ...(asked ? [el('button', { class: 'btn full', onclick: async () => { asked.prompt(); await asked.userChoice; asked = null; draw(); } }, 'Add to home screen')] : []));
  c.append(el('div', {}, el('button', { class: 'link', onclick: () => { put('hidecard', () => today()); c.remove(); } }, 'Not now'))); return c;
}
function newLinkCard() {
  const l = fromLink(location.hash), s = get('settings', null); if (!l || !s || s.code === l.code || get('nolink', '') === l.code) return null;
  const c = el('div', { class: 'card over' }, el('h2', {}, 'This link brings new names and birthdays'), el('p', {}, 'Everything you have written stays.'), el('div', { class: 'btns' }, el('button', { class: 'btn full', onclick: () => { useLink(l); draw(); } }, 'Use them'), el('button', { class: 'btn', onclick: () => { put('nolink', () => l.code); c.remove(); } }, 'Keep mine'))); return c;
}
function leftOver(k) {   // unfinished things from the last week, only if asked for
  if (k !== today()) return null; const l = []; for (let i = 1; i <= 7; i++) for (const t of day(plus(k, -i)).t || []) if (!t.d && !t.m && t.x.trim()) l.push([plus(k, -i), t]);
  if (!l.length) return null;
  return el('div', { class: 'brings over' }, el('span', {}, l.length === 1 ? '1 thing is left from the days before.' : l.length + ' things are left from the days before.'), el('button', { class: 'btn', onclick: () => { for (const [from, t] of l) { setDay(from, o => { const x = o.t.find(y => y.id === t.id); if (x) x.m = k; }); setDay(k, o => { if (!(o.t ||= []).some(y => y.id === t.id)) o.t.push({ id: t.id, w: t.w, x: t.x, ...(t.n && { n: t.n }) }); }); } draw(); } }, 'Bring here'));
}
function drawDay() {
  const k = view.k, d = D(k), s = settings(), o = day(k), prays = get('pray'), save = f => v => setDay(k, q => { q[f] = v; }), known = new Set([s.spouse.id, ...s.kids.map(p => p.id), ...s.others.map(p => p.id), ...s.areas.map(a => a.id)]);
  title(DAYS[d.getDay()], `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`, true, 'Open the month');
  const orphan = (o.t || []).filter(t => !known.has(t.w));     // written for someone who is no longer on the list
  const hours = []; const n = new Date(); for (let h = 6; h <= 22; h++) { const now = k === today() && n.getHours() === h; hours.push(el('div', { class: 'hour' + (now ? ' now' : '') }, el('span', {}, el('b', {}, h === 12 ? 'noon' : h > 12 ? h - 12 : h)), field(`${h === 12 ? 'Noon' : (h > 12 ? h - 12 : h) + (h < 12 ? ' am' : ' pm')}`, o.h?.[h], v => setDay(k, q => { (q.h ||= {})[h] = v; })))); }
  $('#main').replaceChildren(el('div', { class: 'day' }, el('div', { class: 'tops over' }, installCard(), newLinkCard(), notesFor(k, s).length > 0 && el('div', { class: 'over' }, notesFor(k, s).map(x => el('p', { class: 'note' }, x))), leftOver(k), el('div', { class: 'firsts over', id: 'firsts', hidden: true, role: 'group', 'aria-label': 'What comes first today' })),
    el('div', { id: 'people' },
      el('div', { class: 'row god' }, el('h3', {}, 'God'), el('div', {}, field('God', o.god, save('god')))),
      s.spouse.name && person(k, o, s.spouse, 'first', prays),
      el('p', { class: 'group' }, s.kids.length === 1 ? 'My child' : 'My children'), s.kids.length ? s.kids.map(p => person(k, o, p, 'kid', prays)) : person(k, o, { id: 'kids', name: 'All of them' }, 'kid', prays),
      el('p', { class: 'group' }, 'Others'), s.others.map(p => person(k, o, p, 'kid', prays)), person(k, o, { id: 'others', name: s.others.length ? 'Someone else' : 'Anyone' }, 'kid', prays),
      el('section', {}, el('h2', {}, 'Bible reading'), field('Bible reading', o.bible, save('bible'))),
      el('section', {}, el('h2', {}, 'Prayer'), field('Prayer', o.prayer, save('prayer'))),
      el('section', {}, el('h2', {}, 'Spiritual goals'), staying(k, 'goals', 'Spiritual goal', 'stays here until you take it off'))),
    el('div', { id: 'hours' },
      el('section', { class: 'c-day' }, el('h2', {}, 'The day'), hours),
      el('div', { class: 'c-mine' }, el('section', {}, el('h2', {}, 'My responsibilities'), el('div', { class: 'key' }, el('span', {}, '1 to 3: what comes first'), el('span', {}, '→ tomorrow')),
        s.areas.map(a => el('div', { class: 'adds area' }, el('h3', {}, a.name, plusFor(a.name)), el('div', { class: 'todos' }, a.duties.map(x => dutyRow(k, o, a, x)), tasks(k, o, a.id, a.name, true)))),
        orphan.length > 0 && [el('p', { class: 'group' }, 'Also written on this day'), orphan.map(t => taskRow(k, t.w, t, 'To do', true))]),
      el('section', {}, el('h2', {}, 'Events I’m planning'), staying(k, 'events', 'Event', 'what, when, and what comes next')))),
    el('div', { class: 'keep', id: 'keep' }, KEEP.map(([f, n]) => el('div', {}, el('h3', {}, n), field(n, o.keep?.[f], v => setDay(k, q => { (q.keep ||= {})[f] = v; })))))));
  firsts(); fit(); spy();
}
// ---- month ----
function drawMonth() {
  const [y, m] = view.m.split('-').map(Number), s = settings(), n = new Date(y, m, 0).getDate(), lead = new Date(y, m - 1, 1).getDay(), cells = [], list = [];
  title(MONTHS[m - 1], String(y), false);
  for (let i = 0; i < lead; i++) cells.push(el('div'));
  for (let d = 1; d <= n; d++) { const k = `${y}-${two(m)}-${two(d)}`, notes = notesFor(k, s, true), wrote = hasText(day(k)); for (const x of notes) list.push([d, x, k]);
    cells.push(el('button', { class: (k === today() ? 'today ' : '') + (wrote ? 'wrote ' : '') + (notes.length ? 'day-note' : ''), 'aria-label': `${MONTHS[m - 1]} ${d}${notes.length ? ', ' + notes.join(', ') : ''}${wrote ? ', something written' : ''}`, onclick: () => open({ v: 'day', k }) }, el('span', {}, String(d)), notes.length > 0 && el('small', { 'aria-hidden': 'true' }, notes.join(', ')))); }
  for (let i = (lead + n) % 7; i && i < 7; i++) cells.push(el('div'));
  const open_ = s.days.filter(b => b.m === m && !b.d && (!b.y || b.y === y));
  $('#main').replaceChildren(el('div', { class: 'narrow month' }, el('div', {}, el('div', { class: 'wk', 'aria-hidden': 'true' }, DAYS.map(d => el('span', {}, d.slice(0, 3)))), el('div', { class: 'cal', style: `--weeks:${Math.ceil((lead + n) / 7)}` }, cells)),
    el('section', {}, list.map(([d, x, k]) => el('button', { class: 'item', onclick: () => open({ v: 'day', k }) }, el('span', {}, `${DAYS[D(k).getDay()].slice(0, 3)} ${d}`), el('span', {}, x))), open_.map(b => el('button', { class: 'item', onclick: () => open({ v: 'mine' }) }, el('span', {}, 'day?'), el('span', {}, b.name))), !list.length && !open_.length && el('p', { class: 'quiet' }, 'No birthdays or special days this month.'))));
}
const hasText = o => !!(o.god || o.bible || o.prayer || Object.values(o.h || {}).some(Boolean) || Object.values(o.keep || {}).some(Boolean) || (o.t || []).some(t => t.x) || Object.values(o.duty || {}).some(x => x.d || x.x) || Object.keys(o.goal || {}).length);
// ---- looking back ----
function drawBack() {
  const y = view.y, f = view.f || 'r'; title('Looking back', String(y), false);
  const keys = allKeys().concat(Object.keys(memory)).filter(k => k.startsWith('day:' + y)).sort(), out = []; let mon = '';
  for (const key of [...new Set(keys)]) { const k = key.slice(4), o = get(key).keep || {}; for (const [id, n] of KEEP) if ((f === 'all' || f === id) && (o[id] || '').trim()) { const M = MONTHS[D(k).getMonth()]; if (M !== mon) { mon = M; out.push(el('h2', { style: 'padding-top:22px' }, M)); } out.push(el('button', { class: 'item', onclick: () => open({ v: 'day', k }) }, el('span', {}, `${DAYS[D(k).getDay()].slice(0, 3)} ${D(k).getDate()}`), el('span', {}, f === 'all' && el('span', { class: 'quiet' }, n), el('p', {}, o[id].trim())))); } }
  $('#main').replaceChildren(el('div', { class: 'narrow back' }, el('div', { class: 'chips', role: 'group', 'aria-label': 'Show' }, [...KEEP, ['all', 'Everything']].map(([id, n]) => el('button', { 'aria-pressed': String(f === id), onclick: () => { view.f = id; draw(); } }, n))),
    el('div', {}, out.length ? out : el('p', { class: 'quiet', style: 'padding-top:24px' }, `What you write at the bottom of each day comes together here. Nothing yet for ${y}.`))));
}
// ---- my planner ----
function drawMine() {
  title('My planner', '', false); const s = settings(), area = (v, r, l) => el('textarea', { class: 'in', rows: r, value: v, 'aria-label': l, autocapitalize: 'words', spellcheck: false });
  const f = (n, small, input) => el('label', { class: 'field' }, el('span', {}, n), small && el('small', {}, small), input), keepS = fn => put('settings', q => { const z = q.spouse ? q : settings(); fn(z); return z; });
  const spouse = el('input', { class: 'in', value: s.spouse.name, 'aria-label': 'Husband or wife', oninput: e => keepS(z => { z.spouse.name = e.target.value.trim(); }) });
  const people = (key, pre, l) => { const t = area(s[key].map(p => p.name).join('\n'), Math.max(3, s[key].length + 1), l); t.addEventListener('change', () => keepS(z => { z[key] = match(lines(t.value), z[key], pre); })); return t; };
  const areas = el('div'); const drawAreas = () => areas.replaceChildren(...settings().areas.map((a, i) => { const t = area(a.duties.map(d => d.name).join('\n'), Math.max(2, a.duties.length + 1), 'Every day in ' + a.name); t.addEventListener('change', () => keepS(z => { const x = z.areas.find(y => y.id === a.id); if (x) x.duties = match(lines(t.value), x.duties, 'd'); }));
    return el('div', { class: 'field' }, el('input', { class: 'in', value: a.name, 'aria-label': 'Area ' + (i + 1), style: 'font-family:var(--big);color:var(--ink)', onchange: e => keepS(z => { const v = e.target.value.trim(), x = z.areas.find(y => y.id === a.id); if (v) x.name = v; else { z.areas = z.areas.filter(y => y.id !== a.id); setTimeout(drawAreas); } }) }), t); }), el('div', { class: 'btns' }, el('button', { class: 'btn', onclick: () => { keepS(z => { z.areas.push({ id: 'a' + newId(), name: 'New area', duties: [] }); }); drawAreas(); } }, 'Add an area')));
  const bd = el('div'); const drawDays = focus => {
    const l = settings().days, set = (i, fn) => keepS(z => { fn(z.days[i], z); });
    bd.replaceChildren(...l.map((b, i) => ({ b, i })).sort((p, q) => p.b.m - q.b.m || p.b.d - q.b.d).map(({ b, i }) => el('div', { class: 'bday' },
      el('select', { class: 'in', 'aria-label': 'Month', onchange: e => set(i, x => { x.m = +e.target.value; }) }, MONTHS.map((m, j) => el('option', { value: j + 1, selected: b.m === j + 1 }, m.slice(0, 3)))),
      el('input', { class: 'in', inputMode: 'numeric', maxLength: 2, placeholder: 'day', value: b.d || '', 'aria-label': 'Day', oninput: e => set(i, x => { const v = +e.target.value, max = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][x.m - 1]; const ok = !e.target.value || (v >= 1 && v <= max); e.target.style.borderColor = ok ? '' : '#c0182b'; x.d = ok ? v || 0 : 0; }) }),
      el('input', { class: 'in', value: b.name, placeholder: 'whose day', 'aria-label': 'Name', oninput: e => set(i, x => { x.name = e.target.value; }) }),
      el('button', { class: 'go', style: 'margin:8px 0 0', 'aria-label': 'Remove ' + b.name, onclick: () => { const was = settings().days; keepS(z => { z.days.splice(i, 1); }); drawDays(); toast('Removed', () => { keepS(z => { z.days = was; }); drawDays(); }); } }, svg('M7 7l10 10M17 7L7 17')),
      el('label', {}, el('input', { type: 'checkbox', checked: !b.y, onchange: e => set(i, x => { x.y = e.target.checked ? 0 : new Date().getFullYear() + (new Date(new Date().getFullYear(), x.m - 1, x.d || 28, 23) < new Date() ? 1 : 0); e.target.parentNode.lastChild.textContent = x.y ? `only in ${x.y}` : 'every year'; }) }), el('span', {}, b.y ? `only in ${b.y}` : 'every year')))),
      el('div', { class: 'btns' }, el('button', { class: 'btn', onclick: () => { keepS(z => { z.days.push({ m: new Date().getMonth() + 1, d: 0, y: 0, name: '' }); }); drawDays(true); } }, 'Add a birthday or special day')));
    if (focus) [...bd.querySelectorAll('input[aria-label=Name]')].find(x => !x.value)?.focus(); };
  drawAreas(); drawDays();
  const paste = el('input', { class: 'in', placeholder: 'https://…', 'aria-label': 'Private link', autocomplete: 'off', oninput: e => { const l = fromLink(e.target.value); if (l) { useLink(l); draw(); toast('Names and birthdays are in'); } } });
  const file = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async e => { const x = e.target.files[0]; if (!x) return; try { toast(restore(JSON.parse(await x.text()))); draw(); } catch (er) { toast('That file isn’t a planner copy'); } } });
  $('#main').replaceChildren(el('div', { class: 'narrow mine' },
    el('div', {}, f('Husband or wife', '', spouse), f('Children', 'One name on each line, in your order', people('kids', 'k', 'Children')), f('Others I want to invest in', 'One name on each line', people('others', 'o', 'Others'))),
    asked && !/Android/.test(navigator.userAgent) && el('section', {}, el('h2', {}, 'On this computer'), el('p', {}, 'It can open in its own window, like any other program.'), el('div', { class: 'btns' }, el('button', { class: 'btn full', onclick: async () => { asked.prompt(); await asked.userChoice; asked = null; draw(); } }, 'Install it'))),
    el('section', {}, el('h2', {}, 'My responsibilities'), el('p', { class: 'quiet' }, 'Under each area, the things to see every single day, one on each line.'), areas),
    el('section', {}, el('h2', {}, 'Birthdays and special days'), bd),
    el('section', {}, el('h2', {}, 'Keep a copy'), el('p', {}, 'What you write is only on this device. Your phone and your computer don’t share it, and it’s gone if the device or the app is. Save a copy now and then.'), el('div', { class: 'btns' }, el('button', { class: 'btn full', onclick: backup }, 'Save a copy'), el('button', { class: 'btn', onclick: () => file.click() }, 'Bring a copy back')), file),
    el('section', {}, el('h2', {}, 'The same names on another device'), el('p', {}, 'A private link carries the names, responsibilities and birthdays above, not what you write. Only send it to family.'), el('div', { class: 'btns' }, el('button', { class: 'btn', onclick: share }, 'Send the private link')), f('Got a private link?', 'Paste it here to use its names', paste)),
    el('section', {}, el('h2', {}, 'On paper'), el('p', {}, el('a', { href: 'https://github.com/Reesy44/daily-planner', target: '_blank', rel: 'noopener', class: 'link' }, 'The printed planner')))));
}
async function share() { const url = makeLink(); try { if (navigator.share) { await navigator.share({ url }); return; } } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(url); toast('Link copied'); } catch (e) { toast('Couldn’t copy the link'); } }
async function backup() {
  const o = { planner: 1, saved: new Date().toISOString(), data: Object.fromEntries(allKeys().filter(k => !['hidecard', 'nolink'].includes(k)).map(k => [k, get(k)])) }, name = `planner-${today()}.json`, f = new File([JSON.stringify(o)], name, { type: 'application/json' });
  try { if (IOS && navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  const a = el('a', { href: URL.createObjectURL(f), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast('Copy saved to your downloads');
}
function restore(o) {    // puts a copy together with what is here: nothing written here is replaced
  if (!o || o.planner !== 1 || typeof o.data !== 'object') throw new Error('not a copy');
  const fill = (a, b) => { for (const k in b) if (k === '__proto__') continue; else if (a[k] == null || a[k] === '') a[k] = b[k]; else if (Array.isArray(a[k]) && Array.isArray(b[k])) { const ids = new Set(a[k].map(x => x.id)); a[k].push(...b[k].filter(x => x && x.id && !ids.has(x.id))); } else if (typeof a[k] === 'object' && b[k] && typeof b[k] === 'object') fill(a[k], b[k]); return a; };
  let n = 0; const blank = !get('settings', null);
  for (const [k, v] of Object.entries(o.data)) { if (!v || typeof v !== 'object' || !/^(settings|pray|goals|events|day:\d{4}-\d\d-\d\d)$/.test(k)) continue; if (k === 'settings') { if (blank || !allKeys().some(x => x.startsWith('day:'))) put(k, () => v); continue; } put(k, q => fill(q, v)); if (k.startsWith('day:')) n++; }
  return n === 1 ? '1 day is back' : n + ' days are back';
}
// ---- moving around ----
// on a computer the rows get a little tighter on a very full day, so that everything stays in view
// by size only: some laptops say they are a touch screen without a mouse
const DESK = matchMedia('(min-width:1000px) and (min-height:480px)');
function fit() {
  const root = document.documentElement.style, over = () => ['#people', '.c-mine'].some(q => { const e = $(q); return e && e.scrollHeight - e.clientHeight > 1; });
  if (!DESK.matches || view.v !== 'day') { root.removeProperty('--k'); return growAll(); }
  for (const k of [1, .95, .9, .85, .8, .75]) { root.setProperty('--k', k); growAll(); if (!over()) break; }
}
function settle() {
  if (held) return; waiting.splice(0).forEach(f => f());
  document.querySelectorAll('.adding').forEach(b => { if (!b.contains(document.activeElement)) b.classList.remove('adding'); });
  if (DESK.matches && !writing()) fit();
}
addEventListener('pointerdown', () => { held = true; }, true);
for (const e of ['pointerup', 'pointercancel', 'dragend', 'blur']) addEventListener(e, x => { if (e === 'blur' && x.target !== window) return; held = false; setTimeout(settle, 40); }, true);
document.addEventListener('focusout', () => setTimeout(settle, 60));
let timer; function toast(s, undo) { const t = $('#toast'); t.replaceChildren(s, ...(undo ? [el('button', { class: 'link', style: 'margin-left:14px;color:#fff;min-height:0;padding:0', onclick: () => { undo(); t.hidden = true; } }, 'Undo')] : [])); t.hidden = false; clearTimeout(timer); timer = setTimeout(() => { t.hidden = true; }, undo ? 6000 : 2600); }
function title(a, b, tap, label) { $('#title').replaceChildren(tap ? el('button', { onclick: () => open({ v: 'month', m: view.k.slice(0, 7) }), title: label }, a, el('small', {}, b)) : el('span', {}, a, b && el('small', {}, b))); }
const TABS = [['day', 'Today'], ['month', 'Month'], ['back', 'Looking back'], ['mine', 'My planner']], JUMP = [['people', 'My people'], ['hours', 'The day'], ['keep', 'To remember']];
function open(v, replace) { document.activeElement?.blur?.(); view = v; auto = v.v === 'day' && v.k === today(); history[replace ? 'replaceState' : 'pushState'](v, ''); draw(); scrollTo(0, 0); }
function draw() {
  const v = view.v; $('#jump').hidden = v !== 'day'; for (const b of [$('#prev'), $('#next')]) b.style.visibility = v === 'mine' ? 'hidden' : '';
  const w = v === 'day' ? 'Day' : v === 'month' ? 'Month' : 'Year'; $('#prev').setAttribute('aria-label', w + ' before'); $('#next').setAttribute('aria-label', w + ' after');
  $('#tabs').replaceChildren(...TABS.map(([id, n]) => el('button', { 'aria-current': v === id && (id !== 'day' || view.k === today()) ? 'page' : null, onclick: () => open(id === 'day' ? { v: 'day', k: today() } : id === 'month' ? { v: 'month', m: (view.k || today()).slice(0, 7) } : id === 'back' ? { v: 'back', y: +(view.k || today()).slice(0, 4), f: 'r' } : { v: 'mine' }) }, n)));
  ({ day: drawDay, month: drawMonth, back: drawBack, mine: drawMine })[v]();
}
const move = n => { if (view.v === 'day') open({ v: 'day', k: plus(view.k, n) }, true); else if (view.v === 'month') { const [y, m] = view.m.split('-').map(Number), d = new Date(y, m - 1 + n, 1, 12); open({ v: 'month', m: K(d).slice(0, 7) }, true); } else if (view.v === 'back') open({ ...view, y: view.y + n }, true); };
$('#prev').onclick = () => move(-1); $('#next').onclick = () => move(1);
$('#jump').append(...JUMP.map(([id, n]) => el('button', { 'data-to': id, onclick: () => $('#' + id).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }) }, n)));
function spy() { if (view.v !== 'day') return; let on = 'people'; for (const [id] of JUMP) { const e = $('#' + id); if (e && e.getBoundingClientRect().top < innerHeight * .4) on = id; } if (scrollY > 100 && innerHeight + scrollY > document.documentElement.scrollHeight - 40) on = 'keep'; for (const b of $('#jump').children) b.setAttribute('aria-current', String(b.dataset.to === on)); }
addEventListener('scroll', spy, { passive: true }); let wide = '', size = () => innerWidth + (DESK.matches ? 'x' + innerHeight : ''); addEventListener('resize', () => { if (size() !== wide) { wide = size(); fit(); } });
addEventListener('popstate', e => { if (e.state?.v) { view = e.state; auto = view.v === 'day' && view.k === today(); draw(); scrollTo(0, 0); } });
const writing = () => /^(TEXTAREA|INPUT|SELECT)$/.test(document.activeElement?.tagName);
// the bar at the bottom makes room while the keyboard is really open (closing an Android keyboard leaves the field active)
const tall = {}, vv = window.visualViewport, keys = () => { const h = vv ? vv.height * vv.scale : innerHeight, w = innerWidth; tall[w] = Math.max(tall[w] || 0, h); document.body.classList.toggle('typing', writing() && h < tall[w] - 150); };
keys(); (vv || window).addEventListener('resize', keys); document.addEventListener('focusin', keys); document.addEventListener('focusout', () => setTimeout(keys, 80));
// another open copy changed something: show it, but never under a person's fingers
let stale = false; const fresh = () => { if (writing()) { stale = true; return; } stale = false; const y = scrollY; draw(); scrollTo(0, y); };
addEventListener('storage', e => { if (!e.key || e.key.startsWith(PRE)) fresh(); }); document.addEventListener('focusout', () => setTimeout(() => { if (stale && !writing()) fresh(); }, 300));
let last = today(); const wake = () => { if (document.visibilityState !== 'visible') return; if (auto && last !== today() && !writing()) { last = today(); open({ v: 'day', k: last }, true); } last = today(); }; document.addEventListener('visibilitychange', wake); setInterval(wake, 60000);
let asked = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); asked = e; const c = $('#install'); if (c) c.replaceWith(installCard() || ''); else if (view.v === 'mine' && !writing()) draw(); });
addEventListener('appinstalled', () => { asked = null; if (view.v === 'mine') draw(); });
addEventListener('keydown', e => { if (writing() || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || view.v === 'mine') return; if (e.key === 'ArrowLeft') move(-1); else if (e.key === 'ArrowRight') move(1); });

// ---- start ----
{ const l = fromLink(location.hash); if (l && !get('settings', null)) useLink(l);
  // An iPhone needs the whole address for its home screen. Anywhere else the names leave the address bar once they are stored.
  if (l && !IOS && !broken && get('settings', {}).code === l.code) history.replaceState(null, '', location.pathname); }
{ let a; try { a = sessionStorage.getItem('planner.again'); sessionStorage.removeItem('planner.again'); } catch (e) {} if (a && history.state?.v) { view = history.state; auto = view.v === 'day' && view.k === today(); } }
history.replaceState(view, ''); draw();
document.fonts?.ready.then(fit); if (HOME) navigator.storage?.persist?.().catch(() => {});
// a new version shows by itself, on the same page, as soon as nobody is writing
if ('serviceWorker' in navigator && /^http/.test(location.protocol)) {
  const sw = navigator.serviceWorker; let had = !!sw.controller, newer = false;
  const renew = () => { if (!newer || writing() || held) return; newer = false; try { sessionStorage.setItem('planner.again', '1'); } catch (e) {} location.reload(); };
  sw.addEventListener('controllerchange', () => { newer = had; had = true; renew(); });
  document.addEventListener('focusout', () => setTimeout(renew, 500));
  sw.register('sw.js').then(r => document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update().catch(() => {}); })).catch(() => {});
}
