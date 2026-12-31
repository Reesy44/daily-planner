// Holidays, church days and clock changes for one year, all worked out from rules, nothing typed in by hand.
const U = (y, m, d) => new Date(Date.UTC(y, m - 1, d));
const add = (dt, n) => new Date(dt.getTime() + n * 864e5);
const key = dt => dt.toISOString().slice(0, 10);
const nth = (y, m, wd, n) => { const f = U(y, m, 1); return add(f, ((wd - f.getUTCDay() + 7) % 7) + 7 * (n - 1)); };
const last = (y, m, wd) => { const l = add(U(y, m + 1, 1), -1); return add(l, -((l.getUTCDay() - wd + 7) % 7)); };
function easter(y) { // Gregorian, anonymous algorithm
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = b >> 2, e = b % 4, f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
  return U(y, mo, da);
}
function specials(y) {
  const o = {}, put = (dt, n) => (o[key(dt)] ||= []).push(n), E = easter(y);
  put(U(y, 1, 1), "New Year's Day"); put(U(y, 1, 6), 'Epiphany');
  put(nth(y, 1, 1, 3), 'Martin Luther King Jr. Day'); put(U(y, 2, 14), "Valentine's Day");
  put(nth(y, 2, 1, 3), "Presidents' Day"); put(U(y, 3, 17), "St. Patrick's Day");
  put(nth(y, 3, 0, 2), 'Clocks go forward'); put(nth(y, 11, 0, 1), 'Clocks go back');
  put(add(E, -46), 'Ash Wednesday'); put(add(E, -7), 'Palm Sunday'); put(add(E, -3), 'Maundy Thursday');
  put(add(E, -2), 'Good Friday'); put(E, 'Easter Sunday'); put(add(E, 39), 'Ascension Day'); put(add(E, 49), 'Pentecost');
  put(nth(y, 5, 0, 2), "Mother's Day"); put(last(y, 5, 1), 'Memorial Day'); put(U(y, 6, 19), 'Juneteenth');
  put(nth(y, 6, 0, 3), "Father's Day"); put(U(y, 7, 4), 'Independence Day'); if (U(y, 7, 4).getUTCDay() === 0) put(U(y, 7, 5), 'Independence Day (observed)'); put(nth(y, 9, 1, 1), 'Labor Day');
  put(nth(y, 10, 1, 2), 'Columbus Day'); put(U(y, 10, 31), 'Halloween'); put(U(y, 11, 11), 'Veterans Day');
  put(add(nth(y, 11, 1, 1), 1), 'Election Day'); put(nth(y, 11, 4, 4), 'Thanksgiving');
  const xmas = U(y, 12, 25), adv4 = add(xmas, -(xmas.getUTCDay() || 7)); put(add(adv4, -21), 'First Sunday of Advent');
  put(U(y, 12, 24), 'Christmas Eve'); put(xmas, 'Christmas Day'); put(U(y, 12, 31), "New Year's Eve");
  return o;
}
module.exports = { U, add, key, specials, easter };
if (require.main === module) for (const [k, v] of Object.entries(specials(+process.argv[2] || 2027)).sort())
  console.log(k, new Date(k + 'T00:00Z').toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }), v.join(', '));
