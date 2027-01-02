// Is the typed answer right? Shared by the app and test/check.js.
// A task's accepted answers are in t.a: with t.tol they are numbers, with t.list every item is needed in any order
// ("a/b" = either form), otherwise each one is an accepted text.
const clean = s => s.toLowerCase().trim().replace(/[−–—]/g, "-").replace(/(\d)[\s\u00a0]+(?=\d{3}(?!\d))/g, "$1");
// "36,2 m²", "x = 5", "16/49" → number; null when it is not one number
function num(s) {
  const m = clean(s).replace(/^[a-z]\w{0,2}\s*=\s*/, "").match(/^(-?\d+(?:[.,]\d+)?)(?:\s*\/\s*(\d+))?\s*(%?)([^\d.,;/-].*)?$/);
  return m && {v: m[1].replace(",", ".") / (m[2] || 1), pct: m[3]};
}
// Accents, spaces, commas, quotes and a leading article do not count in a text
const text = s => clean(s).replace(/^(az?|egy)\s+/, "").normalize("NFD").replace(/[^a-z0-9+\-=/%]/g, "");
function items(s) {
  s = clean(s).replace(/[{}()]/g, "").replace(/\s+(és|meg|vagy)\s+/g, ";");
  const l = /;/.test(s) ? s.split(";") : /,\s/.test(s) ? s.split(/,\s+/) : /\s/.test(s) ? s.split(/\s+/) : s.split(",");
  return l.map(x => num(x)?.v ?? text(x)).filter(x => x !== "");
}
function isRight(typed, t) {
  if (t.list) {
    const got = new Set(items(typed)), want = t.a.map(x => x.split("/").map(f => num(f)?.v ?? text(f)));
    return got.size === want.length && want.every(f => f.some(x => got.has(x)));
  }
  if (t.tol !== undefined) {
    const n = num(typed), w = num(t.a[0]).v, near = v => Math.abs(v - w) <= t.tol + 1e-9;
    return !!n && (near(n.v) || !!n.pct && near(n.v / 100));
  }
  return text(typed) !== "" && t.a.some(x => text(x) === text(typed));
}
if (typeof module !== "undefined") module.exports = {isRight};
