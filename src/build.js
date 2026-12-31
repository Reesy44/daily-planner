// node build.js [settings.json] [out folder]   Builds the four books, the try-out week and the card as print-ready PDFs.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright-core');
const G = require('./pages.js');
const S = JSON.parse(fs.readFileSync(process.argv[2] || path.join(__dirname, 'settings.json'), 'utf8'));
const OUT = process.argv[3] || path.join(__dirname, '..', 'Plain version, no names');
const wrong = [], DIM = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
S.children ||= []; S.others ||= []; S.birthdays ||= []; S.responsibilities ||= [];
for (const x of S.birthdays) {
  if (/^\d{1,2}$/.test(String(x.date).trim()) && +x.date >= 1 && +x.date <= 12) { x.date = String(+x.date).padStart(2, '0'); continue; }   // only the month is known
  const m = /^(?:\d{4}-)?(\d{1,2})[-\/](\d{1,2})$/.exec(String(x.date).trim());
  if (!m || !(+m[1] >= 1 && +m[1] <= 12) || !(+m[2] >= 1 && +m[2] <= DIM[m[1] - 1])) wrong.push(`Birthday "${x.name}": the date "${x.date}" is not a day. Write month-day, like 03-14.`);
  else if (+m[1] === 2 && +m[2] === 29 && new Date(Date.UTC(S.year, 1, 29)).getUTCMonth() !== 1) { x.date = '02-29'; console.log(`${x.name} is February 29; in ${S.year} it is shown on March 1.`); }
  else x.date = m[1].padStart(2, '0') + '-' + m[2].padStart(2, '0');
}
for (const a of S.responsibilities) { a.every_day ||= []; a.rows = Math.max(a.rows || 3, a.every_day.length); }
const lines = S.responsibilities.reduce((n, a) => n + a.rows + 1, 0);
if (lines > 14) wrong.push(`Responsibilities take ${lines} lines, 14 fit (each area's rows plus one). Take away ${lines - 14}.`);
S.childRows = S.children.length || S.childRows; S.otherRows = Math.max(S.others.length, Math.min(S.otherRows, 9 - S.childRows));
if (S.childRows + S.otherRows > 9) wrong.push(`${S.childRows} children and ${S.otherRows} others make ${S.childRows + S.otherRows} people, 9 fit on a day page.`);
if (wrong.length) { console.error('Nothing was built. Fix this in the settings file:\n- ' + wrong.join('\n- ')); process.exit(1); }
const font = f => 'data:font/ttf;base64,' + fs.readFileSync(path.join(__dirname, 'fonts', f)).toString('base64');
const CSS = `@font-face{font-family:M;src:url(${font('Marcellus.ttf')})}@font-face{font-family:S;src:url(${font('AlegreyaSans-Medium.ttf')})}@font-face{font-family:I;src:url(${font('AlegreyaSans-Italic.ttf')})}
@page{size:8.5in 11in;margin:0}html,body{margin:0;background:#fff}svg.page{display:block;width:8.5in;height:11in;break-after:page;overflow:hidden}svg.page:last-child{break-after:auto}
svg path,svg rect{fill:none;stroke:#000;stroke-linejoin:round}text{fill:#000}.m{font-family:M}.s{font-family:S}.i{font-family:I}.s,.i{font-feature-settings:"lnum"}`;
const notes = G.notes(S);
const day = d => [G.dayLeft(d, S), G.dayRight(d, S, notes(d))];
const range = (from, to) => { const o = []; for (let d = from; d <= to; d = G.add(d, 1)) o.push(...day(d)); return o; };
const month = m => [...G.monthOpen(m, S, notes), ...range(G.U(S.year, m + 1, 1), new Date(Date.UTC(S.year, m + 1, 0))), ...G.lookBack(m)];
const front = c => [c, G.blank('left'), G.blank('right')];   // the color cover gets its own sheet, so nothing shows through
const book = q => [...front(G.cover(q, S)), ...G.people(S), ...G.birthdays(S, q), ...[0, 1, 2].flatMap(i => month(q * 3 + i)), ...(q === 3 ? G.yearBack(S) : [])];
const files = {
  [`Try it first - January 1 to 7`]: [...front(G.cover(0, S, 'January 1 to 7')), ...range(G.U(S.year, 1, 1), G.U(S.year, 1, 7))],
  [`Book 1 - January to March ${S.year}`]: book(0), [`Book 2 - April to June ${S.year}`]: book(1),
  [`Book 3 - July to September ${S.year}`]: book(2), [`Book 4 - October to December ${S.year}`]: book(3),
  [`Every day card - print on thick paper`]: [G.cards(S)],
};
const html = p => `<!doctype html><meta charset="utf-8"><title>Daily planner ${S.year}</title><style>${CSS}</style>${p.join('\n')}`;
module.exports = { html, S, G, day };
if (require.main === module) (async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] }); let bad = 0;
  const ready = await Promise.all(Object.entries(files).map(async ([name, pages]) => {   // draw and measure everything first
    const pg = await b.newPage(); await pg.setContent(html(pages)); await pg.evaluate(() => document.fonts.ready);
    const wide = await pg.evaluate(() => [...document.querySelectorAll('text[data-max]')].filter(t => {
      const w = t.getComputedTextLength(), m = +t.dataset.max, s = +t.getAttribute('font-size'); if (w <= m + .5) return false;
      if (s * m / w < Math.min(s, 9.9)) return true; t.setAttribute('font-size', (s * m / w).toFixed(2)); return false;
    }).map(t => t.textContent)); return { name, pages, pg, wide };
  }));
  const wide = [...new Set(ready.flatMap(x => x.wide))];
  if (wide.length) { bad++; console.log('Nothing was built. Too long to fit, shorten these in the settings file:\n- ' + wide.join('\n- ')); }
  else await Promise.all(ready.map(async ({ name, pages, pg }) => { await pg.pdf({ path: path.join(OUT, name + '.pdf'), preferCSSPageSize: true, printBackground: true }); console.log(name, pages.length, 'pages,', Math.ceil(pages.length / 2), 'sheets'); }));
  await b.close();
  if (!bad) console.log(require('child_process').execFileSync('python', [path.join(__dirname, 'finish.py'), OUT]).toString().trim());
  process.exit(bad ? 1 : 0);
})();
