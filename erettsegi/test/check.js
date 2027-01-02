// node test/check.js – checks the answer matcher and that bank.json is complete
const assert = require("assert"), fs = require("fs"), path = require("path"), dir = path.join(__dirname, "..");
const {isRight} = require("../answer.js"), bank = JSON.parse(fs.readFileSync(path.join(dir, "bank.json"), "utf8"));
const n = (a, tol = 0) => ({a: [a], tol}), l = (...a) => ({a, list: true}), w = (...a) => ({a});
for (const [typed, t, ok] of [
  ["48", n("48"), 1], ["48 cm", n("48"), 1], ["x = 5", n("5"), 1], ["5-13", n("5"), 0], ["", n("0"), 0], ["nem tudom", n("48"), 0], ["480", n("48"), 0],
  ["19 260 fő", n("19260"), 1], ["19260", n("19260"), 1], ["36,2 m²", n("36,2", .1), 1], ["36.3m2", n("36,2", .1), 1], ["36,5", n("36,2", .1), 0], ["−5", n("-5"), 1], ["5", n("-5"), 0],
  ["6/36", n("1/6", .002), 1], ["0,167", n("1/6", .002), 1], ["16,7%", n("1/6", .002), 1], ["62,5%", n("62,5", .05), 1], ["1/5", n("1/6", .002), 0],
  ["-13; 5", l("5", "-13"), 1], ["5 és -13", l("5", "-13"), 1], ["x1=5; x2=-13", l("5", "-13"), 1], ["5", l("5", "-13"), 0], ["5; 13", l("5", "-13"), 0], ["5; -13; 2", l("5", "-13"), 0],
  ["2,5; 12,5", l("2,5", "12,5"), 1], ["12,5 és 2,5", l("2,5", "12,5"), 1], ["2,5, 12,5", l("2,5", "12,5"), 1], ["{1, 3, 5}", l("1", "3", "5"), 1], ["1,3,5", l("1", "3", "5"), 1], ["1 3 5", l("1", "3", "5"), 1],
  ["Szerb, horvát", l("horvát", "szerb"), 1], ["gőzhajó és vonat", l("vasút/vonat", "gőzhajó"), 1], ["vasút, vonat", l("vasút/vonat", "gőzhajó"), 0],
  ["A legenda.", w("legenda"), 1], ["zrinyi miklos", w("Zrínyi Miklós"), 1], ["ballada", w("legenda"), 0], ["...", w("legenda"), 0], ["Y = 2x – 17", w("y=2x-17"), 1], ["y=2x+17", w("y=2x-17"), 0],
]) assert.strictEqual(isRight(typed, t), !!ok, `${typed} ↔ ${t.a}`);

const ids = new Set(), subjects = bank.subjects.map(s => s.id), sw = fs.readFileSync(path.join(dir, "sw.js"), "utf8");
for (const t of bank.tasks) {
  const bad = m => `${t.id}: ${m}`;
  assert(!ids.has(t.id), bad("kétszer szerepel")); ids.add(t.id);
  assert(subjects.includes(t.s) && bank.papers[t.s][t.y] && [1, 2].includes(t.d) && t.n && t.topic && t.q && t.sol, bad("hiányos"));
  if (t.opts) assert(t.opts.length > 1 && t.opts[t.a] && new Set(t.opts).size === t.opts.length, bad("rossz válaszlista"));
  else if (t.a) assert(isRight(t.list ? t.a.map(x => x.split("/")[0]).join("; ") : t.a[0], t), bad("a saját megoldását sem fogadja el"));
  if (t.img) assert(t.alt && fs.existsSync(path.join(dir, "img", t.img)) && sw.includes(`"img/${t.img}"`), bad("hiányzó kép"));
  assert(!/<(?!\/?su[bp]>)|&(?!lt;|gt;|amp;)/.test(t.q + t.sol + (t.opts || "")), bad("hibás HTML"));
}
console.log(`${bank.tasks.length} feladat rendben`);
