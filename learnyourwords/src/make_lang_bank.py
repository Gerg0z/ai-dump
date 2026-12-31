"""Builds bank.json for the language-only app from words/*.txt and lang_facts.py.
Question row: [cat=language, tpl, subject, None, options (correct first)].
  tpl "mean": subject = foreign word, options = meanings [hu, en, de]
  tpl "say_xx": subject = meaning [hu, en, de], options = foreign words
Vocab row: [foreign, hu, word class, topic]. Distractors always share level and word class when possible."""
import importlib.util, json, random, re
from collections import Counter
from pathlib import Path
from lang_facts import FACTS
from pics import PICS
from topics import TOPICS, topic_of

HERE = Path(__file__).parent
# German "leicht"/"schwer" also mean easy/difficult, so as a meaning they say which one is asked
def de_gloss(ws, hu): d = ws.get("de") or hu; return d + " (Gewicht)" if hu in ("könnyű (súly)", "nehéz (súly)") else d
spec = importlib.util.spec_from_file_location("wc", HERE / "words" / "check.py"); wc = importlib.util.module_from_spec(spec); spec.loader.exec_module(wc)
R = random.Random(42)

CATS = {
 "en": {"hu": "Angol", "en": "English", "de": "Englisch", "c": "#2563eb", "g": "Aa"},
 "de": {"hu": "Német", "en": "German", "de": "Deutsch", "c": "#e11d48", "g": "Ää"},
 "es": {"hu": "Spanyol", "en": "Spanish", "de": "Spanisch", "c": "#f97316", "g": "Ñ"},
 "fr": {"hu": "Francia", "en": "French", "de": "Französisch", "c": "#7c3aed", "g": "Ç"},
 "it": {"hu": "Olasz", "en": "Italian", "de": "Italienisch", "c": "#16a34a", "g": "Ciao"},
 "pt": {"hu": "Portugál", "en": "Portuguese", "de": "Portugiesisch", "c": "#0d9488", "g": "Ã"},
 "ru": {"hu": "Orosz", "en": "Russian", "de": "Russisch", "c": "#dc2626", "g": "Я"},
 "zh": {"hu": "Kínai", "en": "Chinese", "de": "Chinesisch", "c": "#b91c1c", "g": "文"},
 "ja": {"hu": "Japán", "en": "Japanese", "de": "Japanisch", "c": "#db2777", "g": "あ"},
 "ar": {"hu": "Arab", "en": "Arabic", "de": "Arabisch", "c": "#047857", "g": "ع"},
 "nyelv": {"hu": "Nyelvek", "en": "Languages", "de": "Sprachen", "c": "#8b5cf6", "g": "🌍"},
}
IN = {"en": ("angolul", "English", "Englisch"), "de": ("németül", "German", "Deutsch"), "es": ("spanyolul", "Spanish", "Spanisch"),
      "fr": ("franciául", "French", "Französisch"), "it": ("olaszul", "Italian", "Italienisch"), "pt": ("portugálul", "Portuguese", "Portugiesisch"),
      "ru": ("oroszul", "Russian", "Russisch"), "zh": ("kínaiul", "Chinese", "Chinesisch"), "ja": ("japánul", "Japanese", "Japanisch"), "ar": ("arabul", "Arabic", "Arabisch")}
TPL = {"mean": ["Mit jelent?", "What does it mean?", "Was bedeutet das?"]}
for l, (hu, en, de) in IN.items():
    TPL["say_" + l] = [f"Hogy mondod {hu}?", f"How do you say it in {en}?", f"Wie sagt man das auf {de}?"]

# ---- word class: verbs from English "to ...", nouns from an article, small closed groups by hand, the rest adjectives
ART = re.compile(r"^(der|die|das|el|la|los|las|le|les|il|lo|i|gli|o|a|os|as)\b|^l'", re.I)
GROUPS = {
 "c": "piros kék zöld sárga fekete fehér szürke barna rózsaszín lila narancssárga",
 "d": "egy kettő három négy öt|hat (szám)|hét (szám)|nyolc kilenc tíz húsz száz ezer",
 "t": "ma holnap tegnap most mindig soha korán későn",
 "p": "igen nem köszönöm kérem szia viszlát bocsánat",
 "q": "ki? hol? mikor? miért? hogyan? mennyi?",
 "x": "itt ott sok kevés minden semmi valami mindenki senki és de mert ha nagyon is már még együtt egyedül közel messze",
}
GROUP_OF = {w: g for g, s in GROUPS.items() for part in s.split("|") for w in ([part] if " (" in part else part.split())}
def word_class(hu, ws):
    if hu in GROUP_OF: return GROUP_OF[hu]
    if ws.get("en", "").startswith("to "): return "v"
    if any(ART.match(ws.get(l, "")) for l in ("de", "es", "fr", "it", "pt")): return "n"
    return "a"

rows = [(lvl, hu, ws, word_class(hu, ws), topic_of(f, n)) for lvl, f, n, hu, ws in wc.load()]
assert all(sum(1 for r in rows if r[1] == w) == 1 for w in GROUP_OF), "hand-grouped word missing or doubled"
print("word classes:", Counter(r[3] for r in rows))

vocab = {l: {"A": [], "B": [], "C": [], "D": []} for l in wc.LANGS}
for lvl, hu, ws, pos, top in rows:
    for l, w in ws.items():
        vocab[l][lvl].append([w, hu, pos, top, ws.get("en") or hu, de_gloss(ws, hu)])   # +en/de meaning for EN/DE-based courses
print("topics per level:", {lvl: dict(Counter(r[4] for r in rows if r[0] == lvl)) for lvl in "ABCD"})
for lang in vocab:
    for lvl, rs in vocab[lang].items():
        assert len({r[1] for r in rs}) == len(rs), (lang, lvl, "duplicate meaning")
        assert len({r[0] for r in rs}) == len(rs), (lang, lvl, "duplicate word")

def meaning(ws, hu):
    return [hu, ws.get("en") or hu, de_gloss(ws, hu)]

def distractors(lang, lvl, pos, hu):
    same = [r for r in rows if r[0] == lvl and r[3] == pos and r[1] != hu and lang in r[2]]
    if len(same) < 3:                                                   # tiny class: fall back to the whole level
        same = [r for r in rows if r[0] == lvl and r[1] != hu and lang in r[2]]
    return R.sample(same, 3)

Q = []
for lvl, hu, ws, pos, _ in rows:
    for lang, w in ws.items():
        for kind in ("mean", "say"):
            for _ in range(20):                                         # retry until all options differ in every language
                d = distractors(lang, lvl, pos, hu)
                if kind == "mean":
                    opts = [meaning(ws, hu)] + [meaning(r[2], r[1]) for r in d]
                    ok = all(len({o[i] for o in opts}) == 4 for i in range(3))
                    q = [lang, "mean", w, None, opts]
                else:
                    opts = [w] + [r[2][lang] for r in d]
                    ok = len(set(opts)) == 4
                    q = [lang, "say_" + lang, meaning(ws, hu), None, opts]
                if ok: Q.append(q); break
            else:
                raise SystemExit(f"no distinct options for {lang} {hu}")

feed = [{"cat": c, "t": [hu, en, de]} for c, hu, en, de in FACTS]
assert all(f["cat"] in CATS for f in feed)
assert all(any(r[1] == k for r in rows) for k in PICS), [k for k in PICS if not any(r[1] == k for r in rows)]
out = {"v": 5, "cats": CATS, "tpl": TPL, "q": Q, "facts": feed, "pics": PICS, "vocab": vocab,
       "topics": {k: {"hu": a, "en": b, "de": c, "g": g} for k, (a, b, c, g) in TOPICS.items()}}
(HERE / "bank.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
print("ok:", len(Q), "questions", dict(Counter(q[0] for q in Q)), "| facts:", len(feed),
      "| words:", sum(len(r) for l in vocab.values() for r in l.values()), "| bank.json", (HERE / "bank.json").stat().st_size // 1024, "KB")
