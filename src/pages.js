// Every page of the planner as an SVG, 612 x 792 points (US Letter). All measures below are in inches unless a name ends in Pt.
const { U, add, key, specials } = require('./dates.js');
const fs = require('fs'), path = require('path');
const GLASS = JSON.parse(fs.readFileSync(path.join(__dirname, 'glass.json'), 'utf8')).me;
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

const P = 0.305;                       // distance between writing lines, the same on both pages so they meet across the fold
const Y = r => 10.42 - P * (29 - r);   // height of line r (0 = first line of the day, 29 = last line of the page)
const L = { x0: 0.45, x1: 7.75 }, R = { x0: 0.75, x1: 8.05 };
const n = v => +(v * 72).toFixed(2);
const esc = s => String(s).replace(/'/g, '’').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// drawing helpers
const line = (x0, x1, y, w = 0.4) => `<path d="M${n(x0)} ${n(y)}H${n(x1)}" stroke-width="${w}"/>`;
const big = (x, y, pt, s, a = '') => `<text class="m" x="${n(x)}" y="${n(y)}" font-size="${pt}" ${a}>${esc(s)}</text>`;
const small = (x, y, pt, s, a = '') => `<text class="s" x="${n(x)}" y="${n(y)}" font-size="${pt}" ${a}>${esc(s)}</text>`;
const ital = (x, y, pt, s, a = '') => `<text class="i" x="${n(x)}" y="${n(y)}" font-size="${pt}" ${a}>${esc(s)}</text>`;
const END = 'text-anchor="end"', MID = 'text-anchor="middle"';
const box = (x, y, s = 0.15) => `<rect x="${n(x)}" y="${n(y - s - 0.025)}" width="${n(s)}" height="${n(s)}" stroke-width=".7"/>`;
const up = 0.055;                      // printed words stand this much above the writing line
// data-max = the width a printed word may take, checked by check.js
const max = (x0, x1) => `data-max="${n(x1 - x0)}"`;

function page(body, side) { return `<svg class="page ${side}" viewBox="0 0 612 792" xmlns="http://www.w3.org/2000/svg">${body}</svg>`; }

// ---- one day ----
const LX = 2.10, A1 = 4.84, B0 = 5.01;
function dayLeft(d, S) {
  let o = big(L.x0, 1.02, 30, DAYS[d.getUTCDay()]) + line(L.x0, L.x1, 1.2, 1.1);
  // God
  o += big(L.x0 - 0.02, Y(1) + 0.02, 47, 'God');
  for (const r of [0, 1, 2]) o += line(LX, L.x1, Y(r));
  o += ital(LX, Y(3) + 0.005, 11.5, 'to do for them') + ital(B0, Y(3) + 0.005, 11.5, 'to pray for them');
  const two = r => line(LX, A1, Y(r)) + line(B0, L.x1, Y(r));
  o += big(L.x0, Y(4), 19.5, S.husband, max(L.x0, 2.02)) + two(4) + two(5);
  // children, then other people: one row each, always the same person in the same row
  let r = 6;
  const group = (title, pt, names, rows) => {
    o += big(L.x0, Y(r) - 0.05, pt, title); r++;
    for (let k = 0; k < rows; k++, r++) o += (names[k] ? small(L.x0, Y(r) - up, 13.5, names[k], max(L.x0, 1.93)) : line(L.x0, 1.93, Y(r))) + two(r);
  };
  group(S.children.length === 1 ? 'My child' : 'My children', 17, S.children, S.childRows);
  group('Others', 14, S.others, S.otherRows);
  if (S.childRows + S.otherRows < 9) r++;
  const full = (label, rows, b) => {
    o += big(L.x0, Y(r) - 0.02, 13, label);
    for (let k = 0; k < rows; k++, r++) o += b ? box(LX, Y(r)) + line(LX + 0.23, L.x1, Y(r)) : line(LX, L.x1, Y(r));
  };
  full('Bible reading', 2); full('Prayer', 2); full('Spiritual goals', 2, true);
  if (r > 23) throw new Error('Too many people for one page: ' + r);
  // the evening
  o += small(L.x0, EVE - 0.07, 10.5, `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`) + line(L.x0, L.x1, EVE, 1.1);
  o += big(L.x0, Y(24) - 0.02, 13, 'Something') + big(L.x0, Y(25) - 0.09, 13, 'remarkable');
  o += big(L.x0, Y(27) - 0.02, 13, 'Answered prayer');
  for (let q = 24; q < 30; q++) o += line(LX, L.x1, Y(q));
  return page(o, 'left');
}
const EVE = Y(23) + 0.0;
function dayRight(d, S, notes) {
  let o = big(R.x1, 1.02, 30, `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`, END) + line(R.x0, R.x1, 1.2, 1.1);
  // inner column: birthdays, then the hours
  o += big(R.x0, Y(0) - 0.02, 14, 'Birthdays and special days');
  o += line(R.x0, 3.9, Y(1)) + line(R.x0, 3.9, Y(2));
  notes.slice(0, 3).forEach((s, i) => o += small(R.x0 + 0.03, Y(1 + i) - up, 12, s, max(R.x0, 3.9)));
  if (notes.length > 2) o += line(R.x0, 3.9, Y(3));
  o += big(R.x0, Y(4) - 0.02, 14, 'The day');
  for (let h = 6; h <= 22; h++) {
    const y = Y(h - 1), s = h === 12 ? 'noon' : String(h > 12 ? h - 12 : h);
    o += small(1.12, y - 0.045, 11.5, s, END) + line(1.2, 3.9, y);
  }
  // outer column: responsibilities, then events
  const C = 4.15;
  o += big(C, Y(0) - 0.02, 14, 'My responsibilities');
  // key to the three marks
  const ky = Y(0) - 0.02;
  o += ital(6.0, ky, 11, '1', END) + box(6.04, ky + 0.02, 0.12) + ital(6.21, ky, 11, 'first') + box(6.56, ky + 0.02, 0.12) + tick(6.56, ky + 0.02, 0.12) + ital(6.75, ky, 11, 'done') + box(7.15, ky + 0.02, 0.12) + arrow(7.15, ky + 0.02, 0.12) + ital(7.42, ky, 11, 'tomorrow');
  let r = 1;
  for (const a of S.responsibilities) {
    o += a.area ? big(C, Y(r) - 0.02, 13, a.area, max(C, 4.93)) : line(C, 4.9, Y(r));
    for (let k = 0; k < a.rows; k++, r++) {
      o += box(5.12, Y(r)) + line(5.36, R.x1, Y(r));
      if (a.every_day[k]) o += small(5.39, Y(r) - up, 12, a.every_day[k], max(5.39, R.x1));
    }
    r++;
  }
  if (r > 15) throw new Error('Too many responsibilities for one page: ' + r);
  o += big(C, Y(r) - 0.02, 14, 'Events I’m planning');
  for (r++; r <= 21; r++) o += line(C, R.x1, Y(r));
  // the evening
  o += line(R.x0, R.x1, EVE, 1.1);
  const e = (r0, s) => big(R.x0, Y(r0) - 0.02, 13, s, max(R.x0, 2.45)) + line(2.55, R.x1, Y(r0)) + line(2.55, R.x1, Y(r0 + 1));
  o += e(24, 'God told me to give') + e(26, 'Received') + big(R.x0, Y(27) - 0.09, 13, 'unexpectedly') + e(28, 'Thankful for');
  return page(o, 'right');
}
const tick = (x, y, s) => `<path d="M${n(x + s * .2)} ${n(y - .025 - s * .5)}L${n(x + s * .45)} ${n(y - .025 - s * .2)}L${n(x + s * 1.05)} ${n(y - .025 - s * 1.15)}" stroke-width="1"/>`;
const arrow = (x, y, s) => { const m = y - .025 - s / 2, e = x + s * 1.75; return `<path d="M${n(x + s * .15)} ${n(m)}H${n(e)}M${n(e - .05)} ${n(m - .04)}L${n(e)} ${n(m)}L${n(e - .05)} ${n(m + .04)}" stroke-width="1"/>`; };

// ---- once per book ----
function cover(q, S, words) {
  const s = 5.6 / GLASS.size[1], ox = 4.25 - GLASS.size[0] * s / 2, oy = 1.25;
  const pt = p => `${n(ox + p[0] * s)} ${n(oy + p[1] * s)}`, poly = a => 'M' + a.map(pt).join('L') + 'Z';
  const COLORS = { heart: '#d3303f', soul: '#f2b035', mind: '#2f7fe0', strength: '#2fa866' };
  const order = ['mind', 'strength', 'soul', 'heart'];    // winter sapphire, spring emerald, summer amber, autumn ruby
  let o = '';
  for (const [k, v] of Object.entries(GLASS.panes)) for (const p of v.pieces)
    o += `<path d="${poly(p)}" stroke-width="1" ${order.indexOf(k) <= q ? `style="fill:${COLORS[k]}"` : ''}/>`;
  o += `<path d="${poly(GLASS.frame)}" stroke-width="2.2"/>`;
  o += big(4.25, 8.35, 60, S.year, MID) + big(4.25, 8.95, 20, words || `${MONTHS[q * 3]}, ${MONTHS[q * 3 + 1]}, ${MONTHS[q * 3 + 2]}`, MID) + (S.owner ? big(4.25, 9.75, 16, S.owner, MID) : '');
  return page(o, 'right');
}
const blank = side => page('', side);
const head = (B, s, note) => big(B.x0, 1.02, 26, s, max(B.x0, B.x1)) + line(B.x0, B.x1, 1.2, 1.1) + (note ? ital(B.x0, Y(0) - 0.02, 12.5, note, max(B.x0, B.x1)) : '');

function people(S) {
  let l = head(L, 'My people', 'How I want to invest in each of them this season'), r = 1;
  l += big(L.x0, Y(2) - 0.02, 30, 'God'); for (; r <= 4; r++) l += line(LX, L.x1, Y(r));
  r++; l += big(L.x0, Y(r) - 0.02, 19.5, S.husband, max(L.x0, 2.02)); for (let k = 0; k < 4; k++, r++) l += line(LX, L.x1, Y(r));
  l += big(L.x0, Y(r) - 0.05, 17, 'My children'); r++;
  const nm = (names, k) => names[k] ? small(L.x0, Y(r) - up, 13.5, names[k], max(L.x0, 1.93)) : line(L.x0, 1.93, Y(r));
  for (let k = 0; k < S.childRows; k++) { l += nm(S.children, k) + line(LX, L.x1, Y(r)) + line(LX, L.x1, Y(r + 1)); r += 2; }
  l += big(L.x0, Y(r) - 0.05, 14, 'Others'); r++;
  for (let k = 0; r <= 29; k++, r++) l += nm(S.others, k) + line(LX, L.x1, Y(r));
  let o = head(R, 'My responsibilities', 'What is mine to do, most important first'); r = 1;
  const areas = Math.max(3, S.responsibilities.length), each = Math.floor((30 - areas) / areas);
  for (let k = 0; k < areas; k++) {
    const a = S.responsibilities[k] || { area: '', every_day: [] }, all = [...a.every_day, ...(a.also || [])];
    o += a.area ? big(R.x0, Y(r) - 0.02, 15, a.area, max(R.x0, 2.3)) : line(R.x0, 2.2, Y(r));
    for (let j = 0; j < each; j++, r++) o += line(2.4, R.x1, Y(r)) + (all[j] ? small(2.43, Y(r) - up, 12, all[j], max(2.43, R.x1)) : '');
    r++;
  }
  return [page(l, 'left'), page(o, 'right')];
}
function birthdays(S, q = 0) {
  const half = (B, from) => {
    let o = head(B, from ? `${MONTHS[(q * 3 + 6) % 12]} to ${MONTHS[(q * 3 + 11) % 12]}` : 'Birthdays and special days');
    for (let k = 0; k < 6; k++) {
      const m = (q * 3 + from + k) % 12, col = k % 2, x = B.x0 + col * 3.75, x1 = x + 3.55, r0 = Math.floor(k / 2) * 10;
      o += big(x, Y(r0) - 0.02, 16, MONTHS[m]);
      const known = S.birthdays.filter(b => +b.date.split('-')[0] === m + 1).sort((a, b) => a.date.localeCompare(b.date));
      if (known.length > 9) throw new Error('Too many birthdays in ' + MONTHS[m]);
      for (let j = 0; j < Math.max(8, known.length); j++) {
        const y = Y(r0 + 1 + j); o += line(x, x + 0.42, y) + line(x + 0.52, x1, y);
        if (known[j]) o += (known[j].date.includes('-') ? small(x + 0.39, y - up, 12, +known[j].date.split('-')[1], END) : '') + small(x + 0.55, y - up, 12, known[j].name, max(x + 0.55, x1));
      }
    }
    return o;
  };
  return [page(half(L, 0), 'left'), page(half(R, 6), 'right')];
}

// ---- once per month ----
function monthOpen(m, S, notesFor) {
  const first = U(S.year, m + 1, 1), days = new Date(Date.UTC(S.year, m + 1, 0)).getUTCDate(), lead = first.getUTCDay(), weeks = Math.ceil((lead + days) / 7);
  let o = big(L.x0, 1.02, 30, MONTHS[m]) + big(L.x1, 1.02, 16, S.year, END) + line(L.x0, L.x1, 1.2, 1.1);
  const w = (L.x1 - L.x0) / 7, top = 1.6, h = (10.42 - top) / weeks;
  DAYS.forEach((d, i) => o += small(L.x0 + w * i + 0.06, 1.5, 11, d.slice(0, 3)));
  for (let i = 0; i <= weeks; i++) o += line(L.x0, L.x1, top + h * i, i ? 0.5 : 0.8);
  for (let i = 1; i < 7; i++) o += `<path d="M${n(L.x0 + w * i)} ${n(top)}V${n(10.42)}" stroke-width=".5"/>`;
  for (let d = 1; d <= days; d++) {
    const c = lead + d - 1, x = L.x0 + w * (c % 7) + 0.06, y = top + h * Math.floor(c / 7);
    o += big(x, y + 0.24, 15, d);
    let ty = y + h - 0.07; const ws = notesFor(U(S.year, m + 1, d), true).flatMap(s => wrap(s, 17));
    for (const s of ws.reverse()) { o += small(x, ty, 9, s, max(0, w - 0.09)); ty -= 0.135; }
  }
  let q = head(R, 'This month'); let r = 0;
  const part = (s, rows, cols) => { q += big(R.x0, Y(r) - 0.02, 14, s); if (cols) q += ital(1.0 + 5.4, Y(r) - 0.02, 11.5, cols); r++; for (let k = 0; k < rows; k++, r++) q += cols ? line(R.x0, 6.25, Y(r)) + line(6.4, R.x1, Y(r)) : line(R.x0, R.x1, Y(r)); r++; };
  part('Events I’m planning', 9, 'when'); part('People on my heart', 7); part('Spiritual goals', 7);
  return [page(o, 'left'), page(q, 'right')];
}
function wrap(s, chars) { const o = ['']; for (const w of s.split(' ')) (o[o.length - 1] + ' ' + w).trim().length > chars && o[o.length - 1] ? o.push(w) : o[o.length - 1] = (o[o.length - 1] + ' ' + w).trim(); return o; }
function lookBack(m) {
  const list = (B, parts) => { let o = '', r = 1; for (const [s, rows] of parts) { o += big(B.x0, Y(r) - 0.02, 14, s); r++; for (let k = 0; k < rows; k++, r++) o += line(B.x0, B.x0 + 0.5, Y(r)) + line(B.x0 + 0.62, B.x1, Y(r)); r++; } return o; };
  return [
    page(head(L, `Looking back on ${MONTHS[m]}`, 'Turn back through the days and keep the best of them here. The short line is for the date.') + list(L, [['Something remarkable', 15], ['Answered prayer', 10]]), 'left'),
    page(head(R, 'Given and received') + list(R, [['God told me to give', 8], ['Received unexpectedly', 8], ['Thankful for', 7]]), 'right')];
}
function yearBack(S) {
  const half = (B, title, a, b) => {
    let o = head(B, title); const mid = B.x0 + 1.15, c = mid + 2.98;
    if (b) o += ital(mid, Y(0) - 0.02, 12.5, a) + ital(c + 0.15, Y(0) - 0.02, 12.5, b); else o += ital(mid, Y(0) - 0.02, 12.5, a);
    MONTHS.forEach((m, k) => { const r = 1 + k * 2 + (k >= 6 ? 1 : 0); o += big(B.x0, Y(r) - 0.02, 13, m); for (const i of [r, r + 1]) o += b ? line(mid, c, Y(i)) + line(c + 0.15, B.x1, Y(i)) : line(mid, B.x1, Y(i)); });
    return o;
  };
  const extra = (B, s) => big(B.x0, Y(27) - 0.02, 13, s) + line(B.x0 + 1.15 + 1.3, B.x1, Y(27)) + line(B.x0, B.x1, Y(28)) + line(B.x0, B.x1, Y(29));
  return [page(half(L, `Looking back on ${S.year}`, 'the most remarkable thing', 'answered prayer') + extra(L, 'What I never want to forget'), 'left'), page(half(R, 'Given and received', 'what God told me to give', 'what I received unexpectedly') + extra(R, 'What I’m most thankful for'), 'right')];
}

// ---- the card that moves from day to day ----
function cards(S) {
  const card = y0 => {
    const x0 = 0.45, x1 = 8.05, y = k => y0 + 1.18 + 0.29 * k; let o = big(x0, y0 + 0.68, 20, 'Every day') + ital(x1, y0 + 0.68, 11.5, 'Write it once, then move this card to each new day', END) + line(x0, x1, y0 + 0.8, 1.1);
    const col = (x, w, s, from, to) => { o += big(x, y(from) - 0.03, 12.5, s); for (let k = from + 1; k <= to; k++) o += line(x, x + w, y(k)); };
    col(x0, 3.7, 'I’m praying for', 0, 7); col(x0, 3.7, 'Spiritual goals', 8, 13);
    col(4.35, 3.7, 'My responsibilities', 0, 7); col(4.35, 3.7, 'Events I’m planning', 8, 13);
    return o;
  };
  return page(card(0) + card(5.5) + `<path d="M0 396H612" stroke-width=".5" stroke-dasharray="3 5"/>`, 'right');
}

function notes(S) {
  const sp = specials(S.year), b = {};
  for (const x of S.birthdays.filter(b => b.date.includes('-'))) for (const y of [S.year, S.year + 1]) { const [m, d] = x.date.split('-').map(Number); (b[key(U(y, m, d))] ||= []).push(x.name); }
  return (d, month) => {
    const o = [...(sp[key(d)] || [])]; if (!month) for (const s of sp[key(add(d, 1))] || []) if (s.startsWith('Clocks')) o.push(s + ' tonight');
    const today = b[key(d)] || [], soon = b[key(add(d, 7))] || [];
    o.push(...today); if (!month) o.push(...soon.map(s => 'In one week: ' + s));
    while (!month && o.length > 3) o.splice(0, 2, o[0] + '; ' + o[1]);
    return o;
  };
}
module.exports = { MONTHS, DAYS, Y, L, R, dayLeft, dayRight, cover, blank, people, birthdays, monthOpen, lookBack, yearBack, cards, notes, U, add };
