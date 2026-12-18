# Loads words/[ABCD]*.txt and checks them: field count, duplicates per level, spelling against wordfreq lists.
# usage: python3 check.py [file ...]   (no args: all files)
import re, sys
from pathlib import Path
from wordfreq import zipf_frequency, get_frequency_dict

HERE = Path(__file__).parent
LANGS = ["en", "de", "es", "fr", "it", "pt", "ru", "zh", "ja", "ar"]
ART = {"the", "to", "der", "die", "das", "el", "la", "los", "las", "le", "les", "il", "lo", "i", "gli", "o", "a", "os", "as", "un", "une", "sich"}

def load(files=None):
    rows = []                                                   # (lvl, file, lineno, hu, {lang: word})
    for f in sorted(files or HERE.glob("[ABCD]*.txt")):
        f = Path(f)
        for n, line in enumerate(f.read_text().splitlines(), 1):
            if not line.strip() or line.startswith("#"):
                continue
            parts = [p.strip() for p in line.split("|")]
            assert len(parts) == 11, (f.name, n, len(parts), line)
            rows.append((f.name[0], f.name, n, parts[0], {l: w for l, w in zip(LANGS, parts[1:]) if w}))
    return rows

def tokens(w):
    w = re.sub(r"\(.*?\)", " ", w).replace("’", "'")
    w = re.sub(r"\b[ldLD]'", " ", w)                           # French/Italian elision
    return [t for t in re.split(r"[\s,;/!?.¿¡-]+", w) if t and t.lower() not in ART]

if __name__ == "__main__":
    rows = load(sys.argv[1:] or None)
    zh, ja = get_frequency_dict("zh"), get_frequency_dict("ja")
    bad, seen = [], {}
    for lvl, f, n, hu, ws in rows:
        k = (lvl, "hu", hu.lower())
        if k in seen: bad.append(f"DUP hu {f}:{n} '{hu}' also {seen[k]}")
        seen[k] = f"{f}:{n}"
        for t in tokens(hu):
            if zipf_frequency(t, "hu") == 0: bad.append(f"spell hu {f}:{n} {t}")
        for l, w in ws.items():
            k = (lvl, l, w.lower())
            if k in seen: bad.append(f"DUP {l} {f}:{n} '{w}' also {seen[k]}")
            seen[k] = f"{f}:{n}"
            if any(c in w for c in "őűŐŰ") or (l in ("zh", "ja") and "," in w): bad.append(f"HU hint {l} {f}:{n} {w}")
            if l in ("zh", "ja"):
                head = w.split(" (")[0]
                if " (" not in w: bad.append(f"no reading {l} {f}:{n} {w}")
                if head not in (zh if l == "zh" else ja): bad.append(f"spell {l} {f}:{n} {head}")
            else:
                for t in tokens(w):
                    if zipf_frequency(t, l) == 0: bad.append(f"spell {l} {f}:{n} {t}  ({w})")
    from collections import Counter
    print(len(rows), "rows", dict(Counter(r[0] for r in rows)), "| issues:", len(bad))
    print("\n".join(bad))
