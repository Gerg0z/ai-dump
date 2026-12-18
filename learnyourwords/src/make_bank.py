"""Builds bank.json (≈4000 questions in hu/en/de) on top of content.json.
usage: python3 make_content.py && python3 make_bank.py
Question row: [cat, tpl|None, subject, own question|None, options (correct first), fact|None, art|None]
A text is either one string (same in every language) or [hu, en, de]."""
import glob, json, os, random
from pathlib import Path
from babel import Locale
import countryinfo

HERE = Path(__file__).parent
base = json.loads((HERE / "content.json").read_text())
LOC = {l: Locale(l) for l in ("hu", "en", "de")}
R = random.Random(20261210)
tri = lambda hu, en, de: hu if hu == en == de else [hu, en, de]
cap1 = lambda s: s[:1].upper() + s[1:]

CATS = dict(base["cats"])
CATS.update({
    "zaszlo": {"hu": "Zászlók", "en": "Flags", "de": "Flaggen", "c": "#c2410c"},
    "sport": {"hu": "Sport", "en": "Sport", "de": "Sport", "c": "#0e9f6e"},
    "foci": {"hu": "Foci", "en": "Football", "de": "Fußball", "c": "#15803d"},
    "kosar": {"hu": "Kosárlabda", "en": "Basketball", "de": "Basketball", "c": "#ea580c"},
    "darts": {"hu": "Darts", "en": "Darts", "de": "Darts", "c": "#b91c1c"},
})

TPL = {
    "cap": ["Mi a fővárosa?", "What is its capital?", "Wie heißt die Hauptstadt?"],
    "capof": ["Melyik ország fővárosa?", "Which country's capital is it?", "Hauptstadt welches Landes?"],
    "flag": ["Melyik ország zászlaja?", "Which country's flag is this?", "Welches Land hat diese Flagge?"],
    "cont": ["Melyik földrészen van?", "Which continent is it on?", "Auf welchem Kontinent liegt es?"],
    "cur": ["Mi a hivatalos pénzneme?", "What is its official currency?", "Wie heißt die offizielle Währung?"],
    "nb": ["Melyik ország a szomszédja?", "Which country borders it?", "Welches Land ist ein Nachbar?"],
    "big": ["Melyik a legnagyobb területű?", "Which has the largest area?", "Welches ist flächenmäßig am größten?"],
    "small": ["Melyik a legkisebb területű?", "Which has the smallest area?", "Welches ist flächenmäßig am kleinsten?"],
    "pop": ["Melyiknek a legtöbb a lakosa?", "Which has the most people?", "Welches hat die meisten Einwohner?"],
    "sym": ["Mi a vegyjele?", "What is its chemical symbol?", "Wie lautet das chemische Symbol?"],
    "symof": ["Melyik elem vegyjele?", "Which element has this symbol?", "Welches Element hat dieses Symbol?"],
    "z": ["Hányas a rendszáma?", "What is its atomic number?", "Welche Ordnungszahl hat es?"],
    "seat": ["Mi a megyeszékhelye?", "What is its county seat?", "Wie heißt der Komitatssitz?"],
    "seatof": ["Melyik megye székhelye?", "Which county's seat is it?", "Sitz welches Komitats?"],
    "win": ["Ki nyerte?", "Who won?", "Wer hat gewonnen?"],
    "runner": ["Ki kapott ki a döntőben?", "Who lost the final?", "Wer verlor das Finale?"],
    "host": ["Hol rendezték?", "Where was it held?", "Wo fand es statt?"],
    "hostyear": ["Melyik évben volt itt nyári olimpia?", "In which year did it host the Summer Olympics?", "In welchem Jahr fanden hier Sommerspiele statt?"],
    "city": ["Melyik város csapata?", "Which city is the team from?", "Aus welcher Stadt kommt das Team?"],
}

# ---------------- countries ----------------
cdir = os.path.dirname(countryinfo.__file__) + "/data"
raw = {}
for f in glob.glob(cdir + "/*.json"):
    j = json.load(open(f))
    a2 = (j.get("ISO") or {}).get("alpha2")
    if a2 and j.get("area") and isinstance(j.get("capital"), str):
        raw.setdefault(a2, j)
NOT_SOVEREIGN = set("AN AQ AS AI AW AX BL BM BQ BV CC CK CS CW CX EH FK FO GF GG GI GL GP GS GU HK HM IM IO JE KY MF MO MP MQ MS NC NF NU PF PM PN PR PS RE SH SJ SX TC TF TK UM VG VI WF YT TW VA".split())
C = {k: v for k, v in raw.items() if k not in NOT_SOVEREIGN}
assert 185 <= len(C) <= 193, len(C)
a3to2 = {v["ISO"]["alpha3"]: k for k, v in C.items()}
NAMEFIX = {"CD": ["Kongói Demokratikus Köztársaság", "DR Congo", "Demokratische Republik Kongo"],
           "CG": ["Kongói Köztársaság", "Republic of the Congo", "Republik Kongo"], "MM": ["Mianmar", "Myanmar", "Myanmar"]}
cname = lambda a2: NAMEFIX.get(a2) or tri(*(LOC[l].territories[a2] for l in ("hu", "en", "de")))
flag = lambda a2: "".join(chr(0x1F1E6 + ord(ch) - 65) for ch in a2)

# capital names in hu / de where they differ from English (None = skip: contested or ambiguous capital)
CAPX = {
 "Vienna": ("Bécs", "Wien"), "Warsaw": ("Varsó", "Warschau"), "Prague": ("Prága", "Prag"), "Rome": ("Róma", "Rom"),
 "Moscow": ("Moszkva", "Moskau"), "Bucharest": ("Bukarest", "Bukarest"), "Belgrade": ("Belgrád", "Belgrad"),
 "Brussels": ("Brüsszel", "Brüssel"), "Copenhagen": ("Koppenhága", "Kopenhagen"), "Lisbon": ("Lisszabon", "Lissabon"),
 "Athens": ("Athén", "Athen"), "Kyiv": ("Kijev", "Kyjiw"), "Sofia": ("Szófia", "Sofia"), "Bratislava": ("Pozsony", "Bratislava"),
 "Chișinău": ("Kisinyov", "Chișinău"), "Reykjavik": ("Reykjavík", "Reykjavík"), "Paris": ("Párizs", "Paris"),
 "Luxembourg": ("Luxembourg", "Luxemburg"), "Nicosia": ("Nicosia", "Nikosia"), "City of San Marino": ("San Marino", "San Marino"),
 "Amsterdam": ("Amszterdam", "Amsterdam"), "Skopje": ("Szkopje", "Skopje"), "Sarajevo": ("Szarajevó", "Sarajevo"),
 "Tbilisi": ("Tbiliszi", "Tiflis"), "Yerevan": ("Jereván", "Jerewan"), "Beijing": ("Peking", "Peking"), "Tokyo": ("Tokió", "Tokio"),
 "Seoul": ("Szöul", "Seoul"), "Pyongyang": ("Phenjan", "Pjöngjang"), "New Delhi": ("Újdelhi", "Neu-Delhi"),
 "Islamabad": ("Iszlámábád", "Islamabad"), "Tehran": ("Teherán", "Teheran"), "Baghdad": ("Bagdad", "Bagdad"),
 "Damascus": ("Damaszkusz", "Damaskus"), "Beirut": ("Bejrút", "Beirut"), "Riyadh": ("Rijád", "Riad"),
 "Kuwait City": ("Kuvaitváros", "Kuwait-Stadt"), "Abu Dhabi": ("Abu-Dzabi", "Abu Dhabi"), "Muscat": ("Maszkat", "Maskat"),
 "Sana'a": ("Szanaa", "Sanaa"), "Kathmandu": ("Katmandu", "Kathmandu"), "Dhaka": ("Dakka", "Dhaka"), "Malé": ("Male", "Malé"),
 "Singapore": ("Szingapúr", "Singapur"), "Naypyidaw": ("Nepjida", "Naypyidaw"), "Ulaanbaatar": ("Ulánbátor", "Ulaanbaatar"),
 "Nur-Sultan": ("Asztana", "Astana"), "Tashkent": ("Taskent", "Taschkent"), "Bishkek": ("Biskek", "Bischkek"),
 "Dushanbe": ("Dusanbe", "Duschanbe"), "Ashgabat": ("Asgabat", "Aschgabat"), "Cairo": ("Kairó", "Kairo"), "Algiers": ("Algír", "Algier"),
 "Tripoli": ("Tripoli", "Tripolis"), "Khartoum": ("Kartúm", "Khartum"), "Addis Ababa": ("Addisz-Abeba", "Addis Abeba"),
 "Mogadishu": ("Mogadishu", "Mogadischu"), "Djibouti": ("Dzsibuti", "Dschibuti"), "Asmara": ("Aszmara", "Asmara"),
 "Juba": ("Dzsuba", "Juba"), "Washington D.C.": ("Washington", "Washington, D.C."), "Mexico City": ("Mexikóváros", "Mexiko-Stadt"),
 "Guatemala City": ("Guatemalaváros", "Guatemala-Stadt"), "Panama City": ("Panamaváros", "Panama-Stadt"), "Havana": ("Havanna", "Havanna"),
 "Brasília": ("Brazíliaváros", "Brasília"), "Santiago": ("Santiago de Chile", "Santiago de Chile"), "South Tarawa": ("Dél-Tarawa", "Süd-Tarawa"),
 "Jerusalem": None, "Jakarta": None, "Bujumbura": None, "Colombo": None, "Lobamba": None, "Yaren": None, "Sucre": None, "Pretoria": None,
}
EN_CAP = {"Nur-Sultan": "Astana", "Santiago": "Santiago de Chile", "Washington D.C.": "Washington, D.C.", "City of San Marino": "San Marino"}

def capname(a2):
    en = C[a2]["capital"]
    if en in CAPX and CAPX[en] is None:
        return None
    hu, de = CAPX.get(en, (en, en))
    return tri(hu, EN_CAP.get(en, en), de)

CONT = {"EU": ["Európa", "Europe", "Europa"], "AS": ["Ázsia", "Asia", "Asien"], "AF": ["Afrika", "Africa", "Afrika"],
        "NA": ["Észak-Amerika", "North America", "Nordamerika"], "SA": ["Dél-Amerika", "South America", "Südamerika"],
        "OC": ["Óceánia", "Oceania", "Ozeanien"]}
def cont(a2):
    r = C[a2]["region"]
    if r == "Americas":
        return "SA" if C[a2].get("subregion") == "South America" else "NA"
    return {"Europe": "EU", "Asia": "AS", "Africa": "AF", "Oceania": "OC"}[r]
CONT_SKIP = set("RU TR CY GE AM AZ KZ EG PA TT ID PG TL".split())   # sit on two continents or are classed both ways

CUR_FIX = {"BYR": "BYN", "HRK": "EUR", "MRO": "MRU", "VEF": "VES", "ZMK": "ZMW", "STD": "STN", "SLL": "SLE", "CUC": "CUP",
           "CHE": "CHF", "CLF": "CLP", "UYI": "UYU", "BOV": "BOB"}
CUR_SKIP = set("ZW SV PA HT BT LS NA CU".split())                   # several currencies in everyday use
def cur(a2):
    cs = C[a2].get("currencies") or []
    if a2 in CUR_SKIP or not cs:
        return None
    return CUR_FIX.get(cs[0], cs[0])
curname = lambda code: tri(*(cap1(LOC[l].currencies[code]) for l in ("hu", "en", "de")))

Q = []
def add(cat, tpl, subj, opts, q=None, fact=None, art=None):
    assert len(opts) == 4 and len({json.dumps(o, ensure_ascii=False) for o in opts}) == 4, (subj, opts)
    Q.append([cat, tpl, subj, q, opts, fact, art])

def pick(pool, n, avoid):
    pool = [p for p in pool if p not in avoid]
    return R.sample(pool, n)

codes = sorted(C)
withcap = [a for a in codes if capname(a)]
for a in withcap:                                                  # capital ⇄ country
    others = pick([b for b in withcap if cont(b) == cont(a)] or withcap, 3, {a}) if len([b for b in withcap if cont(b) == cont(a)]) > 3 else pick(withcap, 3, {a})
    sub = tri(*(flag(a) + " " + n for n in (cname(a) if isinstance(cname(a), list) else [cname(a)] * 3)))
    add("foldr", "cap", sub, [capname(a)] + [capname(b) for b in others])
    others = pick([b for b in withcap if cont(b) == cont(a)], 3, {a})
    add("foldr", "capof", capname(a), [cname(a)] + [cname(b) for b in others])
for a in codes:                                                    # flags
    same = [b for b in codes if cont(b) == cont(a)]
    add("zaszlo", "flag", flag(a), [cname(a)] + [cname(b) for b in pick(same, 3, {a})])
    if a not in CONT_SKIP:
        wrong = R.sample([k for k in CONT if k != cont(a)], 3)
        add("foldr", "cont", cname(a), [CONT[cont(a)]] + [CONT[k] for k in wrong])
    c = cur(a)
    if c:
        pool = sorted({cur(b) for b in codes if cur(b) and cur(b) != c and cont(b) == cont(a)} | {"EUR", "USD"} - {c})
        add("foldr", "cur", cname(a), [curname(c)] + [curname(x) for x in R.sample(pool, 3)])
    nbs = [a3to2[x] for x in (C[a].get("borders") or []) if x in a3to2 and cont(a3to2[x]) == cont(a)]   # no cross-continent exclaves (Spain–Morocco)
    far = [b for b in codes if cont(b) == cont(a) and b != a and b not in nbs and a not in [a3to2.get(x) for x in (C[b].get("borders") or [])]]
    if nbs and len(far) >= 3:
        add("foldr", "nb", cname(a), [cname(R.choice(nbs))] + [cname(b) for b in R.sample(far, 3)])

def comparisons(tpl, key, ratio, n, smallest=False):
    seen, made, tries = set(), 0, 0
    big = [a for a in codes if C[a].get(key)]
    while made < n and tries < 200000:
        tries += 1
        k = cont(R.choice(big))                          # same continent keeps it a real comparison
        s = tuple(sorted(R.sample([a for a in big if cont(a) == k], 4)))
        if s in seen:
            continue
        v = sorted(s, key=lambda a: C[a][key], reverse=not smallest)
        lo, hi = C[v[0]][key], C[v[1]][key]
        if (lo / hi if not smallest else hi / lo) < ratio:
            continue
        seen.add(s); made += 1
        fact = None
        if key == "area":
            fact = tri(*[" · ".join(f"{(cname(a) if isinstance(cname(a), str) else cname(a)[i])} {int(C[a]['area']):,} km²".replace(",", " " if i != 1 else ",") for a in v) for i in range(3)])
        add("foldr", tpl, None, [cname(a) for a in v], fact=fact)
comparisons("big", "area", 1.3, 1000)
comparisons("small", "area", 1.3, 600)
comparisons("pop", "population", 1.8, 900)           # population data is ~2014; 1.8x gap keeps answers right today

# ---------------- chemistry ----------------
EL = [("H","hidrogén","hydrogen","Wasserstoff",1),("He","hélium","helium","Helium",2),("Li","lítium","lithium","Lithium",3),("Be","berillium","beryllium","Beryllium",4),
("B","bór","boron","Bor",5),("C","szén","carbon","Kohlenstoff",6),("N","nitrogén","nitrogen","Stickstoff",7),("O","oxigén","oxygen","Sauerstoff",8),
("F","fluor","fluorine","Fluor",9),("Ne","neon","neon","Neon",10),("Na","nátrium","sodium","Natrium",11),("Mg","magnézium","magnesium","Magnesium",12),
("Al","alumínium","aluminium","Aluminium",13),("Si","szilícium","silicon","Silizium",14),("P","foszfor","phosphorus","Phosphor",15),("S","kén","sulfur","Schwefel",16),
("Cl","klór","chlorine","Chlor",17),("Ar","argon","argon","Argon",18),("K","kálium","potassium","Kalium",19),("Ca","kalcium","calcium","Calcium",20),
("Ti","titán","titanium","Titan",22),("Cr","króm","chromium","Chrom",24),("Mn","mangán","manganese","Mangan",25),("Fe","vas","iron","Eisen",26),
("Co","kobalt","cobalt","Kobalt",27),("Ni","nikkel","nickel","Nickel",28),("Cu","réz","copper","Kupfer",29),("Zn","cink","zinc","Zink",30),
("As","arzén","arsenic","Arsen",33),("Se","szelén","selenium","Selen",34),("Br","bróm","bromine","Brom",35),("Kr","kripton","krypton","Krypton",36),
("Sr","stroncium","strontium","Strontium",38),("Ag","ezüst","silver","Silber",47),("Cd","kadmium","cadmium","Cadmium",48),("Sn","ón","tin","Zinn",50),
("Sb","antimon","antimony","Antimon",51),("I","jód","iodine","Jod",53),("Xe","xenon","xenon","Xenon",54),("Ba","bárium","barium","Barium",56),
("W","volfrám","tungsten","Wolfram",74),("Pt","platina","platinum","Platin",78),("Au","arany","gold","Gold",79),("Hg","higany","mercury","Quecksilber",80),
("Pb","ólom","lead","Blei",82),("Bi","bizmut","bismuth","Bismut",83),("Rn","radon","radon","Radon",86),("Ra","rádium","radium","Radium",88),
("U","urán","uranium","Uran",92),("Pu","plutónium","plutonium","Plutonium",94)]
eln = lambda e: tri(cap1(e[1]), cap1(e[2]), e[3])
for e in EL:
    o = R.sample([x for x in EL if x != e], 3)
    add("tud", "sym", eln(e), [e[0]] + [x[0] for x in o], art="element")
    add("tud", "symof", e[0], [eln(e)] + [eln(x) for x in o], art="element")
    if e[4] <= 30:
        near = R.sample([z for z in range(max(1, e[4] - 8), e[4] + 9) if z != e[4]], 3)
        add("tud", "z", eln(e), [str(e[4])] + [str(z) for z in near], art="element")

# ---------------- Hungarian counties ----------------
MEGYE = [("Baranya","Pécs"),("Bács-Kiskun","Kecskemét"),("Békés","Békéscsaba"),("Borsod-Abaúj-Zemplén","Miskolc"),("Csongrád-Csanád","Szeged"),
("Fejér","Székesfehérvár"),("Győr-Moson-Sopron","Győr"),("Hajdú-Bihar","Debrecen"),("Heves","Eger"),("Jász-Nagykun-Szolnok","Szolnok"),
("Komárom-Esztergom","Tatabánya"),("Nógrád","Salgótarján"),("Somogy","Kaposvár"),("Szabolcs-Szatmár-Bereg","Nyíregyháza"),
("Tolna","Szekszárd"),("Vas","Szombathely"),("Veszprém","Veszprém"),("Zala","Zalaegerszeg")]      # Pest is left out: its seat is Budapest
for m, s in MEGYE:
    o = R.sample([x for x in MEGYE if x[0] != m], 3)
    add("magyar", "seat", tri(m + " vármegye", m + " County", "Komitat " + m), [s] + [x[1] for x in o])
    add("magyar", "seatof", s, [m] + [x[0] for x in o])

# ---------------- sport tables (finished events only) ----------------
T = {"FRG": ["NSZK", "West Germany", "BR Deutschland"], "TCH": ["Csehszlovákia", "Czechoslovakia", "Tschechoslowakei"],
     "URS": ["Szovjetunió", "Soviet Union", "Sowjetunion"], "ENG": ["Anglia", "England", "England"],
     "KRJP": ["Dél-Korea és Japán", "South Korea & Japan", "Südkorea & Japan"]}
team = lambda c: T[c] if c in T else cname(c)
WC = [(1930,"UY","UY","AR"),(1934,"IT","IT","TCH"),(1938,"FR","IT","HU"),(1950,"BR","UY","BR"),(1954,"CH","FRG","HU"),(1958,"SE","BR","SE"),
(1962,"CL","BR","TCH"),(1966,"ENG","ENG","FRG"),(1970,"MX","BR","IT"),(1974,"FRG","FRG","NL"),(1978,"AR","AR","NL"),(1982,"ES","IT","FRG"),
(1986,"MX","AR","FRG"),(1990,"IT","FRG","AR"),(1994,"US","BR","IT"),(1998,"FR","FR","BR"),(2002,"KRJP","BR","DE"),(2006,"DE","IT","FR"),
(2010,"ZA","ES","NL"),(2014,"BR","DE","AR"),(2018,"RU","FR","HR"),(2022,"QA","AR","FR")]
CLASH = {"FRG": "DE", "DE": "FRG"}
def tq(cat, tpl, subj, ans, pool, fact=None, art=None):
    pool = [p for p in dict.fromkeys(pool) if p != ans and CLASH.get(ans) != p]
    add(cat, tpl, subj, [team(ans)] + [team(p) for p in R.sample(pool, 3)], fact=fact, art=art)
wcteams = [w for _, _, w, _ in WC] + [r for *_, r in WC] + ["ES", "PT", "BE", "MX"]
for y, h, w, r in WC:
    s = tri(f"Labdarúgó-világbajnokság, {y}", f"FIFA World Cup {y}", f"Fußball-WM {y}")
    tq("foci", "win", s, w, wcteams, art="trophy")
    if y != 1950:                                                  # 1950 ended in a final group, not a final
        tq("foci", "runner", s, r, wcteams, art="trophy")
    if h != "KRJP":
        tq("foci", "host", s, h, [x[1] for x in WC if x[1] != "KRJP"] + ["ES", "PT", "DE", "AR"], art="ball")
EURO = [(1960,"URS"),(1964,"ES"),(1968,"IT"),(1972,"FRG"),(1976,"TCH"),(1980,"FRG"),(1984,"FR"),(1988,"NL"),(1992,"DK"),(1996,"DE"),
(2000,"FR"),(2004,"GR"),(2008,"ES"),(2012,"ES"),(2016,"PT"),(2020,"IT"),(2024,"ES")]
for y, w in EURO:
    tq("foci", "win", tri(f"Labdarúgó-Európa-bajnokság, {y}", f"UEFA European Championship {y}", f"Fußball-EM {y}"), w,
       [x for _, x in EURO] + ["ENG", "HR", "BE", "CZ"], art="trophy")
CL = [(1993,"Marseille"),(1994,"AC Milan"),(1995,"Ajax"),(1996,"Juventus"),(1997,"Borussia Dortmund"),(1998,"Real Madrid"),(1999,"Manchester United"),
(2000,"Real Madrid"),(2001,"Bayern München"),(2002,"Real Madrid"),(2003,"AC Milan"),(2004,"FC Porto"),(2005,"Liverpool"),(2006,"FC Barcelona"),
(2007,"AC Milan"),(2008,"Manchester United"),(2009,"FC Barcelona"),(2010,"Inter"),(2011,"FC Barcelona"),(2012,"Chelsea"),(2013,"Bayern München"),
(2014,"Real Madrid"),(2015,"FC Barcelona"),(2016,"Real Madrid"),(2017,"Real Madrid"),(2018,"Real Madrid"),(2019,"Liverpool"),(2020,"Bayern München"),
(2021,"Chelsea"),(2022,"Real Madrid"),(2023,"Manchester City"),(2024,"Real Madrid"),(2025,"Paris Saint-Germain")]
clubs = sorted({c for _, c in CL} | {"Atlético Madrid", "Arsenal", "Benfica", "Tottenham Hotspur"})
for y, w in CL:
    add("foci", "win", tri(f"Bajnokok Ligája, {y-1}/{str(y)[2:]}", f"UEFA Champions League {y-1}/{str(y)[2:]}", f"UEFA Champions League {y-1}/{str(y)[2:]}"),
        [w] + R.sample([c for c in clubs if c != w], 3), art="trophy")
BDO = [(1956,"Stanley Matthews"),(1995,"George Weah"),(1996,"Matthias Sammer"),(1997,"Ronaldo (Nazário)"),(1998,"Zinédine Zidane"),(1999,"Rivaldo"),
(2000,"Luís Figo"),(2001,"Michael Owen"),(2002,"Ronaldo (Nazário)"),(2003,"Pavel Nedvěd"),(2004,"Andrij Sevcsenko"),(2005,"Ronaldinho"),
(2006,"Fabio Cannavaro"),(2007,"Kaká"),(2008,"Cristiano Ronaldo"),(2009,"Lionel Messi"),(2010,"Lionel Messi"),(2011,"Lionel Messi"),
(2012,"Lionel Messi"),(2013,"Cristiano Ronaldo"),(2014,"Cristiano Ronaldo"),(2015,"Lionel Messi"),(2016,"Cristiano Ronaldo"),
(2017,"Cristiano Ronaldo"),(2018,"Luka Modrić"),(2019,"Lionel Messi"),(2021,"Lionel Messi"),(2022,"Karim Benzema"),(2023,"Lionel Messi"),
(2024,"Rodri"),(2025,"Ousmane Dembélé")]
SHEV = ["Andrij Sevcsenko", "Andriy Shevchenko", "Andrij Schewtschenko"]
pl = lambda n: SHEV if n == "Andrij Sevcsenko" else n
bplayers = sorted({p for _, p in BDO} | {"Zlatan Ibrahimović", "Thierry Henry", "Robert Lewandowski", "Erling Haaland", "Kylian Mbappé"})
for y, w in BDO:
    add("foci", "win", tri(f"Aranylabda, {y}", f"Ballon d'Or {y}", f"Ballon d'Or {y}"), [pl(w)] + [pl(p) for p in R.sample([p for p in bplayers if p != w], 3)], art="trophy")
NBA = [(1980,"Los Angeles Lakers"),(1981,"Boston Celtics"),(1982,"Los Angeles Lakers"),(1983,"Philadelphia 76ers"),(1984,"Boston Celtics"),
(1985,"Los Angeles Lakers"),(1986,"Boston Celtics"),(1987,"Los Angeles Lakers"),(1988,"Los Angeles Lakers"),(1989,"Detroit Pistons"),
(1990,"Detroit Pistons"),(1991,"Chicago Bulls"),(1992,"Chicago Bulls"),(1993,"Chicago Bulls"),(1994,"Houston Rockets"),(1995,"Houston Rockets"),
(1996,"Chicago Bulls"),(1997,"Chicago Bulls"),(1998,"Chicago Bulls"),(1999,"San Antonio Spurs"),(2000,"Los Angeles Lakers"),
(2001,"Los Angeles Lakers"),(2002,"Los Angeles Lakers"),(2003,"San Antonio Spurs"),(2004,"Detroit Pistons"),(2005,"San Antonio Spurs"),
(2006,"Miami Heat"),(2007,"San Antonio Spurs"),(2008,"Boston Celtics"),(2009,"Los Angeles Lakers"),(2010,"Los Angeles Lakers"),
(2011,"Dallas Mavericks"),(2012,"Miami Heat"),(2013,"Miami Heat"),(2014,"San Antonio Spurs"),(2015,"Golden State Warriors"),
(2016,"Cleveland Cavaliers"),(2017,"Golden State Warriors"),(2018,"Golden State Warriors"),(2019,"Toronto Raptors"),(2020,"Los Angeles Lakers"),
(2021,"Milwaukee Bucks"),(2022,"Golden State Warriors"),(2023,"Denver Nuggets"),(2024,"Boston Celtics"),(2025,"Oklahoma City Thunder")]
nbateams = sorted({t for _, t in NBA} | {"New York Knicks", "Phoenix Suns", "Utah Jazz", "Indiana Pacers"})
for y, w in NBA:
    add("kosar", "win", tri(f"NBA-döntő, {y}", f"NBA Finals {y}", f"NBA-Finals {y}"), [w] + R.sample([t for t in nbateams if t != w], 3), art="hoop")
CITY = [("Hawks","Atlanta"),("Celtics","Boston"),("Hornets","Charlotte"),("Bulls","Chicago"),("Cavaliers","Cleveland"),("Mavericks","Dallas"),
("Nuggets","Denver"),("Pistons","Detroit"),("Rockets","Houston"),("Pacers","Indianapolis"),("Lakers","Los Angeles"),("Clippers","Los Angeles"),
("Grizzlies","Memphis"),("Heat","Miami"),("Bucks","Milwaukee"),("Timberwolves","Minneapolis"),("Pelicans","New Orleans"),("Knicks","New York"),
("Thunder","Oklahoma City"),("Magic","Orlando"),("76ers","Philadelphia"),("Suns","Phoenix"),("Trail Blazers","Portland"),("Kings","Sacramento"),
("Spurs","San Antonio"),("Raptors","Toronto"),("Jazz","Salt Lake City"),("Wizards","Washington")]
cities = sorted({c for _, c in CITY})
for t, c in CITY:
    add("kosar", "city", t, [c] + R.sample([x for x in cities if x != c], 3), art="hoop")
DARTS = [(1994,"Dennis Priestley"),(1995,"Phil Taylor"),(1996,"Phil Taylor"),(1997,"Phil Taylor"),(1998,"Phil Taylor"),(1999,"Phil Taylor"),
(2000,"Phil Taylor"),(2001,"Phil Taylor"),(2002,"Phil Taylor"),(2003,"John Part"),(2004,"Phil Taylor"),(2005,"Phil Taylor"),(2006,"Phil Taylor"),
(2007,"Raymond van Barneveld"),(2008,"John Part"),(2009,"Phil Taylor"),(2010,"Phil Taylor"),(2011,"Adrian Lewis"),(2012,"Adrian Lewis"),
(2013,"Phil Taylor"),(2014,"Michael van Gerwen"),(2015,"Gary Anderson"),(2016,"Gary Anderson"),(2017,"Michael van Gerwen"),(2018,"Rob Cross"),
(2019,"Michael van Gerwen"),(2020,"Peter Wright"),(2021,"Gerwyn Price"),(2022,"Peter Wright"),(2023,"Michael Smith"),(2024,"Luke Humphries"),
(2025,"Luke Littler")]
darters = sorted({p for _, p in DARTS} | {"James Wade", "Dimitri Van den Bergh", "Nathan Aspinall", "Jonny Clayton"})
for y, w in DARTS:
    add("darts", "win", tri(f"PDC darts-világbajnokság, {y}", f"PDC World Darts Championship {y}", f"PDC-Darts-WM {y}"), [w] + R.sample([p for p in darters if p != w], 3), art="dart")
F1 = [(2000,"Michael Schumacher"),(2001,"Michael Schumacher"),(2002,"Michael Schumacher"),(2003,"Michael Schumacher"),(2004,"Michael Schumacher"),
(2005,"Fernando Alonso"),(2006,"Fernando Alonso"),(2007,"Kimi Räikkönen"),(2008,"Lewis Hamilton"),(2009,"Jenson Button"),(2010,"Sebastian Vettel"),
(2011,"Sebastian Vettel"),(2012,"Sebastian Vettel"),(2013,"Sebastian Vettel"),(2014,"Lewis Hamilton"),(2015,"Lewis Hamilton"),(2016,"Nico Rosberg"),
(2017,"Lewis Hamilton"),(2018,"Lewis Hamilton"),(2019,"Lewis Hamilton"),(2020,"Lewis Hamilton"),(2021,"Max Verstappen"),(2022,"Max Verstappen"),
(2023,"Max Verstappen"),(2024,"Max Verstappen"),(2025,"Lando Norris")]
drivers = sorted({d for _, d in F1} | {"Charles Leclerc", "Mark Webber", "Felipe Massa", "Valtteri Bottas"})
for y, w in F1:
    add("sport", "win", tri(f"Forma–1 világbajnokság, {y}", f"Formula One World Championship {y}", f"Formel-1-Weltmeisterschaft {y}"), [w] + R.sample([d for d in drivers if d != w], 3), art="medal")
CTY = {"Athens": ("Athén", "Athen"), "Rome": ("Róma", "Rom"), "Tokyo": ("Tokió", "Tokio"), "Moscow": ("Moszkva", "Moskau"), "Munich": ("München", "München"),
       "Montreal": ("Montréal", "Montreal"), "Seoul": ("Szöul", "Seoul"), "Beijing": ("Peking", "Peking"), "Mexico City": ("Mexikóváros", "Mexiko-Stadt"),
       "Antwerp": ("Antwerpen", "Antwerpen"), "Amsterdam": ("Amszterdam", "Amsterdam"), "Paris": ("Párizs", "Paris"), "Turin": ("Torino", "Turin"),
       "Sarajevo": ("Szarajevó", "Sarajevo"), "Sochi": ("Szocsi", "Sotschi"), "Pyeongchang": ("Phjongcshang", "Pyeongchang"), "Milan–Cortina": ("Milánó–Cortina", "Mailand–Cortina")}
city = lambda c: tri(CTY[c][0], c, CTY[c][1]) if c in CTY else c
SUMMER = [(1896,"Athens"),(1900,"Paris"),(1904,"St. Louis"),(1908,"London"),(1912,"Stockholm"),(1920,"Antwerp"),(1924,"Paris"),(1928,"Amsterdam"),
(1932,"Los Angeles"),(1936,"Berlin"),(1948,"London"),(1952,"Helsinki"),(1956,"Melbourne"),(1960,"Rome"),(1964,"Tokyo"),(1968,"Mexico City"),
(1972,"Munich"),(1976,"Montreal"),(1980,"Moscow"),(1984,"Los Angeles"),(1988,"Seoul"),(1992,"Barcelona"),(1996,"Atlanta"),(2000,"Sydney"),
(2004,"Athens"),(2008,"Beijing"),(2012,"London"),(2016,"Rio de Janeiro"),(2020,"Tokyo"),(2024,"Paris")]
WINTER = [(1924,"Chamonix"),(1928,"St. Moritz"),(1932,"Lake Placid"),(1936,"Garmisch-Partenkirchen"),(1948,"St. Moritz"),(1952,"Oslo"),
(1956,"Cortina d'Ampezzo"),(1960,"Squaw Valley"),(1964,"Innsbruck"),(1968,"Grenoble"),(1972,"Sapporo"),(1976,"Innsbruck"),(1980,"Lake Placid"),
(1984,"Sarajevo"),(1988,"Calgary"),(1992,"Albertville"),(1994,"Lillehammer"),(1998,"Nagano"),(2002,"Salt Lake City"),(2006,"Turin"),
(2010,"Vancouver"),(2014,"Sochi"),(2018,"Pyeongchang"),(2022,"Beijing"),(2026,"Milan–Cortina")]
for games, sub in ((SUMMER, ("Nyári olimpia", "Summer Olympics", "Olympische Sommerspiele")), (WINTER, ("Téli olimpia", "Winter Olympics", "Olympische Winterspiele"))):
    hosts = sorted({c for _, c in games})
    for y, c in games:
        add("sport", "host", tri(f"{sub[0]}, {y}", f"{sub[1]} {y}", f"{sub[2]} {y}"), [city(c)] + [city(x) for x in R.sample([h for h in hosts if h != c], 3)], art="medal")
once = [c for c in {c for _, c in SUMMER} if sum(1 for _, x in SUMMER if x == c) == 1]
for y, c in SUMMER:
    if c in once:
        add("sport", "hostyear", city(c), [str(y)] + [str(z) for z in R.sample([yy for yy, _ in SUMMER if yy != y], 3)], art="medal")

# ---------------- hand-written sport questions: (cat, art, hu[q, opts], en, de, fact hu/en/de); correct option first ----------------
H = [
("foci","ball",["Hány játékos lehet egy csapatból egyszerre a pályán?",["11","10","12","9"]],["How many players per team are on the pitch at once?",["11","10","12","9"]],["Wie viele Spieler pro Team stehen gleichzeitig auf dem Platz?",["11","10","12","9"]],
 ["Egy csapatból 11 játékos lehet a pályán, közülük egy a kapus.","Each team has 11 players on the pitch, one of them the goalkeeper.","Pro Team stehen 11 Spieler auf dem Platz, einer davon ist der Torwart."]),
("foci","clock",["Mennyi a rendes játékidő egy labdarúgó-mérkőzésen?",["2 × 45 perc","2 × 40 perc","2 × 50 perc","3 × 30 perc"]],["How long is normal playing time in a football match?",["2 × 45 minutes","2 × 40 minutes","2 × 50 minutes","3 × 30 minutes"]],["Wie lang ist die reguläre Spielzeit im Fußball?",["2 × 45 Minuten","2 × 40 Minuten","2 × 50 Minuten","3 × 30 Minuten"]],
 ["Két 45 perces félidő, ehhez jön a játékvezető által hozzáadott idő.","Two 45-minute halves, plus whatever time the referee adds on.","Zwei Halbzeiten à 45 Minuten, dazu kommt die Nachspielzeit des Schiedsrichters."]),
("foci","ball",["Hány méterről végzik el a tizenegyest?",["11 m","9 m","12,5 m","16,5 m"]],["From how far is a penalty kick taken?",["11 m","9 m","12.5 m","16.5 m"]],["Aus wie vielen Metern wird ein Elfmeter geschossen?",["11 m","9 m","12,5 m","16,5 m"]],
 ["A büntetőpont 12 yardra, azaz kb. 11 méterre van a gólvonaltól.","The penalty spot is 12 yards, about 11 metres, from the goal line.","Der Elfmeterpunkt liegt 12 Yards, also rund 11 Meter, vor der Torlinie."]),
("foci","trophy",["Milyen eredménnyel győzte le az Aranycsapat Angliát a Wembley-ben 1953-ban?",["6:3","7:1","4:2","3:2"]],["By what score did Hungary's Golden Team beat England at Wembley in 1953?",["6–3","7–1","4–2","3–2"]],["Mit welchem Ergebnis schlug Ungarns Goldene Elf England 1953 im Wembley-Stadion?",["6:3","7:1","4:2","3:2"]],
 ["1953. november 25-én: ez volt Anglia első hazai veresége kontinentális csapattól. A visszavágón Budapesten 7:1 lett.","On 25 November 1953, England's first home defeat by a team from continental Europe. The return match in Budapest ended 7–1.","Am 25. November 1953: Englands erste Heimniederlage gegen ein Team vom Kontinent. Das Rückspiel in Budapest endete 7:1."]),
("foci","trophy",["Kiről nevezték el a FIFA év legszebb góljáért járó díját?",["Puskás Ferenc","Albert Flórián","Kocsis Sándor","Hidegkuti Nándor"]],["Who is FIFA's award for the year's most beautiful goal named after?",["Ferenc Puskás","Flórián Albert","Sándor Kocsis","Nándor Hidegkuti"]],["Nach wem ist der FIFA-Preis für das schönste Tor des Jahres benannt?",["Ferenc Puskás","Flórián Albert","Sándor Kocsis","Nándor Hidegkuti"]],
 ["A FIFA Puskás-díjat 2009 óta adják át.","The FIFA Puskás Award has been given out since 2009.","Der FIFA-Puskás-Preis wird seit 2009 verliehen."]),
("foci","trophy",["Ki az egyetlen magyar Aranylabdás labdarúgó?",["Albert Flórián","Puskás Ferenc","Kocsis Sándor","Détári Lajos"]],["Who is the only Hungarian to win the Ballon d'Or?",["Flórián Albert","Ferenc Puskás","Sándor Kocsis","Lajos Détári"]],["Wer ist der einzige ungarische Gewinner des Ballon d'Or?",["Flórián Albert","Ferenc Puskás","Sándor Kocsis","Lajos Détári"]],
 ["Albert Flórián, a Ferencváros csatára 1967-ben nyerte el.","Flórián Albert, Ferencváros's striker, won it in 1967.","Flórián Albert, Stürmer von Ferencváros, gewann ihn 1967."]),
("foci","ball",["Mit jelent a piros lap?",["Kiállítást","Figyelmeztetést","Szabadrúgást","Tizenegyest"]],["What does a red card mean?",["Sending-off","A warning","A free kick","A penalty"]],["Was bedeutet die Rote Karte?",["Platzverweis","Verwarnung","Freistoß","Elfmeter"]],
 ["A kiállított játékost nem lehet pótolni, a csapat emberhátrányban folytatja.","A sent-off player can't be replaced, so the team plays on a player short.","Ein vom Platz gestellter Spieler darf nicht ersetzt werden, das Team spielt in Unterzahl weiter."]),
("foci","ball",["Milyen magas egy szabványos futballkapu?",["2,44 m","2,24 m","2,64 m","2,00 m"]],["How tall is a standard football goal?",["2.44 m","2.24 m","2.64 m","2.00 m"]],["Wie hoch ist ein Fußballtor?",["2,44 m","2,24 m","2,64 m","2,00 m"]],
 ["A kapu 7,32 m széles és 2,44 m magas, azaz 8 yard × 8 láb.","A goal is 7.32 m wide and 2.44 m tall, that is 8 yards by 8 feet.","Ein Tor ist 7,32 m breit und 2,44 m hoch, also 8 Yards mal 8 Fuß."]),
("foci","ball",["Hány cserét engedélyez a szabály egy rendes mérkőzésen?",["5","3","4","6"]],["How many substitutions do the rules allow in a normal match?",["5","3","4","6"]],["Wie viele Auswechslungen erlauben die Regeln in einem normalen Spiel?",["5","3","4","6"]],
 ["2022 óta végleges szabály: legfeljebb öt csere, legfeljebb három alkalommal (a szünet nem számít).","Since 2022 it's a permanent rule: up to five substitutes in at most three stoppages (half-time doesn't count).","Seit 2022 gilt dauerhaft: bis zu fünf Wechsel in höchstens drei Unterbrechungen (die Pause zählt nicht)."]),
("foci","ball",["Melyik klub stadionja a Santiago Bernabéu?",["Real Madrid","Atlético Madrid","FC Barcelona","Valencia"]],["Which club plays at the Santiago Bernabéu?",["Real Madrid","Atlético Madrid","FC Barcelona","Valencia"]],["Welcher Klub spielt im Santiago Bernabéu?",["Real Madrid","Atlético Madrid","FC Barcelona","Valencia"]],
 ["A stadiont a klub egykori elnökéről, Santiago Bernabéuról nevezték el.","The stadium is named after the club's former president Santiago Bernabéu.","Das Stadion ist nach dem früheren Klubpräsidenten Santiago Bernabéu benannt."]),
("foci","ball",["Melyik klub otthona az Anfield?",["Liverpool","Everton","Manchester United","Arsenal"]],["Which club's home is Anfield?",["Liverpool","Everton","Manchester United","Arsenal"]],["Welcher Klub spielt an der Anfield Road?",["Liverpool","Everton","Manchester United","Arsenal"]],
 ["Érdekesség: 1892 előtt még az Everton játszott az Anfielden.","Fun fact: before 1892 Anfield was Everton's home ground.","Kurios: Vor 1892 spielte noch Everton an der Anfield Road."]),
("foci","ball",["Melyik klub stadionja az Allianz Arena?",["Bayern München","Borussia Dortmund","Schalke 04","Hamburger SV"]],["Which club plays at the Allianz Arena?",["Bayern Munich","Borussia Dortmund","Schalke 04","Hamburger SV"]],["Welcher Klub spielt in der Allianz Arena?",["Bayern München","Borussia Dortmund","Schalke 04","Hamburger SV"]],
 ["A 2005-ben megnyílt stadion külső burka kívülről pirosan, kéken vagy fehéren is világíthat.","Opened in 2005, its outer shell can light up red, blue or white.","Die 2005 eröffnete Arena kann außen rot, blau oder weiß leuchten."]),
("foci","ball",["Melyik klub otthona az Old Trafford?",["Manchester United","Manchester City","Liverpool","Chelsea"]],["Which club's home is Old Trafford?",["Manchester United","Manchester City","Liverpool","Chelsea"]],["Welcher Klub spielt im Old Trafford?",["Manchester United","Manchester City","Liverpool","Chelsea"]],
 ["A becenevén „Theatre of Dreams” 1910 óta a United otthona.","Nicknamed the “Theatre of Dreams”, it has been United's home since 1910.","Das „Theatre of Dreams“ ist seit 1910 die Heimat von United."]),
("foci","ball",["Melyik magyar klub stadionja a Groupama Aréna?",["Ferencváros","Újpest","MTK","Honvéd"]],["Which Hungarian club plays at the Groupama Arena?",["Ferencváros","Újpest","MTK","Honvéd"]],["Welcher ungarische Klub spielt in der Groupama Aréna?",["Ferencváros","Újpest","MTK","Honvéd"]],
 ["A 2014-ben átadott stadion a régi Üllői úti pálya helyén épült.","Opened in 2014, it stands where the old Üllői út ground was.","Das 2014 eröffnete Stadion steht an der Stelle des alten Platzes an der Üllői út."]),
("foci","ball",["Mi épült Budapesten a régi Népstadion helyén?",["Puskás Aréna","Groupama Aréna","Szusza Ferenc Stadion","Bozsik Aréna"]],["What was built in Budapest where the old People's Stadium stood?",["Puskás Aréna","Groupama Arena","Szusza Ferenc Stadium","Bozsik Arena"]],["Was wurde in Budapest an der Stelle des alten Volksstadions gebaut?",["Puskás Aréna","Groupama Aréna","Szusza-Ferenc-Stadion","Bozsik Aréna"]],
 ["A 2019-ben megnyílt Puskás Aréna kb. 67 ezer néző befogadására képes.","The Puskás Aréna opened in 2019 and holds about 67,000 spectators.","Die 2019 eröffnete Puskás Aréna fasst rund 67.000 Zuschauer."]),
("foci","ball",["Ki volt az Aranycsapat szövetségi kapitánya?",["Sebes Gusztáv","Baróti Lajos","Mészöly Kálmán","Lakat Károly"]],["Who managed Hungary's Golden Team?",["Gusztáv Sebes","Lajos Baróti","Kálmán Mészöly","Károly Lakat"]],["Wer trainierte Ungarns Goldene Elf?",["Gusztáv Sebes","Lajos Baróti","Kálmán Mészöly","Károly Lakat"]],
 ["Sebes Gusztáv vezetésével nyert a csapat olimpiát 1952-ben és lett ezüstérmes az 1954-es vb-n.","Under Gusztáv Sebes the team won the 1952 Olympics and took silver at the 1954 World Cup.","Unter Gusztáv Sebes gewann das Team Olympia 1952 und wurde bei der WM 1954 Zweiter."]),
("foci","medal",["Melyik évben nyert először olimpiai aranyat a magyar labdarúgó-válogatott?",["1952","1964","1968","1936"]],["In which year did Hungary first win Olympic gold in football?",["1952","1964","1968","1936"]],["In welchem Jahr gewann Ungarn erstmals olympisches Gold im Fußball?",["1952","1964","1968","1936"]],
 ["Helsinkiben 1952-ben, majd 1964-ben Tokióban és 1968-ban Mexikóvárosban is nyertünk.","In Helsinki in 1952, then again in Tokyo in 1964 and Mexico City in 1968.","1952 in Helsinki, danach auch 1964 in Tokio und 1968 in Mexiko-Stadt."]),
("foci","ball",["Kinek a beceneve „La Pulga” (a bolha)?",["Lionel Messi","Neymar","Diego Maradona","Andrés Iniesta"]],["Whose nickname is “La Pulga” (the flea)?",["Lionel Messi","Neymar","Diego Maradona","Andrés Iniesta"]],["Wessen Spitzname ist „La Pulga“ (der Floh)?",["Lionel Messi","Neymar","Diego Maradona","Andrés Iniesta"]],
 ["Messi gyerekként kapta a nevet, mert kicsi és fürge volt.","Messi got the name as a child for being small and quick.","Messi bekam den Namen als Kind, weil er klein und flink war."]),
("foci","ball",["Mi volt az „Isten keze”?",["Maradona kézzel szerzett gólja 1986-ban","Pelé 1000. gólja","Zidane fejese 2006-ban","Puskás gólja a Wembley-ben"]],["What was the “Hand of God”?",["Maradona's handball goal in 1986","Pelé's 1000th goal","Zidane's headbutt in 2006","Puskás's goal at Wembley"]],["Was war die „Hand Gottes“?",["Maradonas Handtor 1986","Pelés 1000. Tor","Zidanes Kopfstoß 2006","Puskás' Tor in Wembley"]],
 ["Az 1986-os vb negyeddöntőjében, Anglia ellen. Négy perccel később Maradona a „Század gólját” is megszerezte.","In the 1986 World Cup quarter-final against England. Four minutes later he scored the “Goal of the Century”.","Im WM-Viertelfinale 1986 gegen England. Vier Minuten später erzielte er das „Tor des Jahrhunderts“."]),
("foci","clock",["Milyen hosszú a hosszabbítás labdarúgásban?",["2 × 15 perc","2 × 10 perc","1 × 20 perc","2 × 20 perc"]],["How long is extra time in football?",["2 × 15 minutes","2 × 10 minutes","1 × 20 minutes","2 × 20 minutes"]],["Wie lang ist die Verlängerung im Fußball?",["2 × 15 Minuten","2 × 10 Minuten","1 × 20 Minuten","2 × 20 Minuten"]],
 ["Ha a hosszabbítás után is döntetlen, büntetőpárbaj dönt.","If it's still level after extra time, a penalty shoot-out decides.","Steht es danach immer noch unentschieden, entscheidet das Elfmeterschießen."]),
("foci","ball",["Melyik válogatott beceneve a „Les Bleus”?",["Franciaország","Olaszország","Skócia","Japán"]],["Which national team is nicknamed “Les Bleus”?",["France","Italy","Scotland","Japan"]],["Welche Nationalmannschaft heißt „Les Bleus“?",["Frankreich","Italien","Schottland","Japan"]],
 ["A francia válogatott kék mezéről kapta a nevét. Az olaszokat „Azzurri”-nak hívják.","France's team is named for its blue shirts. Italy's team is called the “Azzurri”.","Frankreichs Team ist nach seinen blauen Trikots benannt. Italien heißt „Azzurri“."]),
("foci","trophy",["Ki nyerte az első Aranylabdát 1956-ban?",["Stanley Matthews","Alfredo Di Stéfano","Puskás Ferenc","Raymond Kopa"]],["Who won the first Ballon d'Or in 1956?",["Stanley Matthews","Alfredo Di Stéfano","Ferenc Puskás","Raymond Kopa"]],["Wer gewann 1956 den ersten Ballon d'Or?",["Stanley Matthews","Alfredo Di Stéfano","Ferenc Puskás","Raymond Kopa"]],
 ["Az angol szélső 41 évesen kapta meg a díjat.","The English winger was 41 when he received it.","Der englische Flügelspieler war bei der Verleihung 41 Jahre alt."]),
("foci","ball",["Melyik magyar klub nyerte a legtöbb bajnoki címet?",["Ferencváros","Újpest","Budapest Honvéd","MTK"]],["Which Hungarian club has won the most league titles?",["Ferencváros","Újpest","Budapest Honvéd","MTK"]],["Welcher ungarische Klub hat die meisten Meistertitel?",["Ferencváros","Újpest","Budapest Honvéd","MTK"]],
 ["A Fradi több mint 35 bajnoki címmel vezeti az örökranglistát.","Ferencváros lead the all-time list with more than 35 titles.","Ferencváros führt die ewige Liste mit über 35 Titeln an."]),
("foci","ball",["Mekkora az ajánlott pályaméret nemzetközi mérkőzésen?",["105 × 68 m","100 × 50 m","120 × 90 m","90 × 45 m"]],["What pitch size is recommended for international matches?",["105 × 68 m","100 × 50 m","120 × 90 m","90 × 45 m"]],["Welche Platzgröße wird für Länderspiele empfohlen?",["105 × 68 m","100 × 50 m","120 × 90 m","90 × 45 m"]],
 ["A szabály 100–110 m hosszt és 64–75 m szélességet enged, a FIFA a 105 × 68 métert ajánlja.","The rules allow 100–110 m by 64–75 m; FIFA recommends 105 × 68 m.","Erlaubt sind 100–110 m mal 64–75 m, die FIFA empfiehlt 105 × 68 m."]),
("kosar","hoop",["Milyen magasan van a kosárgyűrű?",["3,05 m","2,85 m","3,25 m","2,95 m"]],["How high is the basketball hoop?",["3.05 m","2.85 m","3.25 m","2.95 m"]],["Wie hoch hängt der Basketballkorb?",["3,05 m","2,85 m","3,25 m","2,95 m"]],
 ["Pontosan 10 láb, ugyanannyi, mint 1891-ben, a játék feltalálásakor.","Exactly 10 feet, the same as when the game was invented in 1891.","Genau 10 Fuß, so wie bei der Erfindung des Spiels 1891."]),
("kosar","hoop",["Hány játékos van egy csapatból a pályán?",["5","6","4","7"]],["How many players per team are on the court?",["5","6","4","7"]],["Wie viele Spieler pro Team stehen auf dem Feld?",["5","6","4","7"]],
 ["Öt játékos van pályán csapatonként, a cserék száma korlátlan.","Five players per team are on court, with unlimited substitutions.","Pro Team stehen fünf Spieler auf dem Feld, gewechselt werden darf beliebig oft."]),
("kosar","hoop",["Ki találta fel a kosárlabdát?",["James Naismith","Walter Camp","Abner Doubleday","William Morgan"]],["Who invented basketball?",["James Naismith","Walter Camp","Abner Doubleday","William Morgan"]],["Wer erfand Basketball?",["James Naismith","Walter Camp","Abner Doubleday","William Morgan"]],
 ["A kanadai tanár 1891-ben, Springfieldben, barackos kosarakkal találta ki. William Morgan a röplabdát alkotta meg.","The Canadian teacher invented it in Springfield in 1891 using peach baskets. William Morgan created volleyball.","Der kanadische Lehrer erfand es 1891 in Springfield mit Pfirsichkörben. William Morgan erfand Volleyball."]),
("kosar","clock",["Hány másodperce van egy csapatnak egy támadásra?",["24","30","20","35"]],["How many seconds does a team have for each possession?",["24","30","20","35"]],["Wie viele Sekunden hat ein Team für einen Angriff?",["24","30","20","35"]],
 ["A 24 másodperces szabályt 1954-ben vezette be az NBA, ma a FIBA is ezt használja.","The NBA brought in the 24-second shot clock in 1954; FIBA uses it too today.","Die NBA führte die 24-Sekunden-Regel 1954 ein, heute gilt sie auch bei der FIBA."]),
("kosar","clock",["Hány percesek a negyedek az NBA-ben?",["12","10","15","8"]],["How long is a quarter in the NBA?",["12 minutes","10 minutes","15 minutes","8 minutes"]],["Wie lang ist ein Viertel in der NBA?",["12 Minuten","10 Minuten","15 Minuten","8 Minuten"]],
 ["Az NBA-ben 12, a FIBA-szabályok szerint 10 percesek a negyedek.","Quarters last 12 minutes in the NBA and 10 under FIBA rules.","In der NBA dauert ein Viertel 12, nach FIBA-Regeln 10 Minuten."]),
("kosar","hoop",["Ki nyert hat NBA-bajnoki címet a Chicago Bulls 23-as mezében?",["Michael Jordan","Scottie Pippen","Dennis Rodman","Kobe Bryant"]],["Who won six NBA titles wearing the Chicago Bulls' number 23?",["Michael Jordan","Scottie Pippen","Dennis Rodman","Kobe Bryant"]],["Wer gewann mit der Nummer 23 der Chicago Bulls sechs NBA-Titel?",["Michael Jordan","Scottie Pippen","Dennis Rodman","Kobe Bryant"]],
 ["Jordan mind a hat döntőben a döntő legértékesebb játékosa lett.","Jordan was named Finals MVP in all six of those Finals.","Jordan wurde in allen sechs Finals zum wertvollsten Spieler gewählt."]),
("kosar","hoop",["Ki az NBA minden idők legeredményesebb pontszerzője?",["LeBron James","Kareem Abdul-Jabbar","Karl Malone","Kobe Bryant"]],["Who is the NBA's all-time leading scorer?",["LeBron James","Kareem Abdul-Jabbar","Karl Malone","Kobe Bryant"]],["Wer ist der beste Werfer der NBA-Geschichte?",["LeBron James","Kareem Abdul-Jabbar","Karl Malone","Kobe Bryant"]],
 ["LeBron 2023 februárjában előzte meg Kareem Abdul-Jabbar 38 387 pontos rekordját.","LeBron passed Kareem Abdul-Jabbar's record of 38,387 points in February 2023.","LeBron übertraf im Februar 2023 Kareem Abdul-Jabbars Rekord von 38.387 Punkten."]),
("kosar","hoop",["Hány pontot szerzett Wilt Chamberlain egyetlen meccsen 1962-ben?",["100","81","73","92"]],["How many points did Wilt Chamberlain score in one game in 1962?",["100","81","73","92"]],["Wie viele Punkte erzielte Wilt Chamberlain 1962 in einem Spiel?",["100","81","73","92"]],
 ["Máig ez a rekord. A második legtöbb Kobe Bryant 81 pontja 2006-ból.","It's still the record. Second best is Kobe Bryant's 81 points in 2006.","Bis heute Rekord. Zweitbester Wert sind Kobe Bryants 81 Punkte von 2006."]),
("kosar","hoop",["Hány személyi hiba után kell lecserélni egy játékost az NBA-ben?",["6","5","4","7"]],["After how many personal fouls is an NBA player disqualified?",["6","5","4","7"]],["Nach wie vielen persönlichen Fouls muss ein NBA-Spieler raus?",["6","5","4","7"]],
 ["Az NBA-ben hat, a FIBA-szabályok szerint öt hiba után.","Six in the NBA, five under FIBA rules.","In der NBA nach sechs, nach FIBA-Regeln nach fünf Fouls."]),
("kosar","medal",["Melyik olimpián lépett pályára az amerikai „Dream Team”?",["1992, Barcelona","1988, Szöul","1996, Atlanta","1984, Los Angeles"]],["At which Olympics did the US “Dream Team” play?",["1992, Barcelona","1988, Seoul","1996, Atlanta","1984, Los Angeles"]],["Bei welchen Spielen trat das US-„Dream Team“ an?",["1992, Barcelona","1988, Seoul","1996, Atlanta","1984, Los Angeles"]],
 ["Ez volt az első olimpia, ahol NBA-profik játszhattak. Átlagosan 44 ponttal nyerték meccseiket.","It was the first Olympics open to NBA pros. They won their games by 44 points on average.","Es waren die ersten Spiele mit NBA-Profis. Das Team gewann im Schnitt mit 44 Punkten Vorsprung."]),
("kosar","hoop",["Mit jelent a „triple-double”?",["Legalább 10 három statisztikai mutatóban","Három hárompontos sorozatban","Három zsákolás egy negyedben","30 pont egy félidőben"]],["What is a “triple-double”?",["10 or more in three stat categories","Three threes in a row","Three dunks in one quarter","30 points in one half"]],["Was ist ein „Triple-Double“?",["Mindestens 10 in drei Statistiken","Drei Dreier hintereinander","Drei Dunks in einem Viertel","30 Punkte in einer Halbzeit"]],
 ["Például 10 pont, 10 lepattanó és 10 gólpassz ugyanazon a meccsen.","For example 10 points, 10 rebounds and 10 assists in the same game.","Zum Beispiel 10 Punkte, 10 Rebounds und 10 Assists im selben Spiel."]),
("kosar","trophy",["Ki nyerte a 2023-as kosárlabda-világbajnokságot?",["Németország","Szerbia","USA","Spanyolország"]],["Who won the 2023 FIBA Basketball World Cup?",["Germany","Serbia","USA","Spain"]],["Wer gewann die Basketball-WM 2023?",["Deutschland","Serbien","USA","Spanien"]],
 ["A németek a döntőben 83:77-re verték Szerbiát, története első vb-címét szerezve.","Germany beat Serbia 83–77 in the final for their first world title.","Deutschland schlug Serbien im Finale 83:77 und holte den ersten WM-Titel."]),
("kosar","clock",["Hány másodpercig tartózkodhat egy támadó a gyűrű alatti zónában?",["3","5","8","2"]],["How many seconds may an attacker stay in the lane under the basket?",["3","5","8","2"]],["Wie viele Sekunden darf ein Angreifer in der Zone unter dem Korb bleiben?",["3","5","8","2"]],
 ["Ez a „három másodperces szabály”.","This is the “three-second rule”.","Das ist die „Drei-Sekunden-Regel“."]),
("kosar","clock",["Hány másodperc alatt kell átvinni a labdát a félpályán?",["8","10","5","12"]],["How many seconds does a team have to get the ball over half-court?",["8","10","5","12"]],["In wie vielen Sekunden muss der Ball über die Mittellinie?",["8","10","5","12"]],
 ["Régen 10 másodperc volt, ma a FIBA-ban és az NBA-ben is 8.","It used to be 10 seconds; today it's 8 in both FIBA and the NBA.","Früher waren es 10 Sekunden, heute sind es bei FIBA und NBA 8."]),
("kosar","hoop",["Kinek a beceneve „The Greek Freak”?",["Giannis Antetokounmpo","Luka Dončić","Nikola Jokić","Dirk Nowitzki"]],["Whose nickname is “The Greek Freak”?",["Giannis Antetokounmpo","Luka Dončić","Nikola Jokić","Dirk Nowitzki"]],["Wer wird „The Greek Freak“ genannt?",["Giannis Antetokounmpo","Luka Dončić","Nikola Jokić","Dirk Nowitzki"]],
 ["Az athéni születésű Giannis 2021-ben bajnok lett a Milwaukee Bucksszal.","Athens-born Giannis won the title with the Milwaukee Bucks in 2021.","Der in Athen geborene Giannis wurde 2021 mit den Milwaukee Bucks Meister."]),
("kosar","hoop",["Melyik német játékos nyert bajnoki címet a Dallas Mavericksszel 2011-ben?",["Dirk Nowitzki","Dennis Schröder","Detlef Schrempf","Franz Wagner"]],["Which German won the NBA title with the Dallas Mavericks in 2011?",["Dirk Nowitzki","Dennis Schröder","Detlef Schrempf","Franz Wagner"]],["Welcher Deutsche wurde 2011 mit den Dallas Mavericks NBA-Meister?",["Dirk Nowitzki","Dennis Schröder","Detlef Schrempf","Franz Wagner"]],
 ["Nowitzki 21 szezont játszott, mindet Dallasban, és a döntő MVP-je is lett.","Nowitzki played 21 seasons, all in Dallas, and was Finals MVP that year.","Nowitzki spielte 21 Saisons, alle in Dallas, und wurde Finals-MVP."]),
("kosar","hoop",["Hány csapat játszik az NBA-ben?",["30","28","32","24"]],["How many teams are in the NBA?",["30","28","32","24"]],["Wie viele Teams spielen in der NBA?",["30","28","32","24"]],
 ["29 amerikai és 1 kanadai csapat, a Toronto Raptors.","29 US teams and one Canadian team, the Toronto Raptors.","29 US-Teams und ein kanadisches, die Toronto Raptors."]),
("kosar","hoop",["Milyen messze van a FIBA hárompontos vonala a gyűrűtől?",["6,75 m","7,24 m","6,25 m","5,80 m"]],["How far is the FIBA three-point line from the basket?",["6.75 m","7.24 m","6.25 m","5.80 m"]],["Wie weit ist die FIBA-Dreierlinie vom Korb entfernt?",["6,75 m","7,24 m","6,25 m","5,80 m"]],
 ["Az NBA-ben a vonal távolabb van: 7,24 m, a sarkokban 6,71 m.","The NBA line is further out: 7.24 m, or 6.71 m in the corners.","In der NBA liegt die Linie weiter weg: 7,24 m, in den Ecken 6,71 m."]),
("darts","dart",["Mennyi a legtöbb pont három nyíllal?",["180","150","171","200"]],["What's the highest score with three darts?",["180","150","171","200"]],["Was ist die höchste Punktzahl mit drei Pfeilen?",["180","150","171","200"]],
 ["Három tripla 20: 3 × 60 = 180.","Three treble 20s: 3 × 60 = 180.","Dreimal Triple 20: 3 × 60 = 180."]),
("darts","dart",["Mennyi a legmagasabb kiszálló?",["170","180","160","167"]],["What's the highest possible checkout?",["170","180","160","167"]],["Was ist das höchste mögliche Finish?",["170","180","160","167"]],
 ["Tripla 20, tripla 20, bull: 60 + 60 + 50 = 170. Ezt hívják „Big Fish”-nek.","Treble 20, treble 20, bull: 60 + 60 + 50 = 170, known as the “Big Fish”.","Triple 20, Triple 20, Bull: 60 + 60 + 50 = 170, genannt „Big Fish“."]),
("darts","dart",["Milyen magasan van a darts-tábla közepe?",["1,73 m","1,83 m","1,63 m","1,53 m"]],["How high is the centre of a dartboard?",["1.73 m","1.83 m","1.63 m","1.53 m"]],["Wie hoch hängt die Mitte der Dartscheibe?",["1,73 m","1,83 m","1,63 m","1,53 m"]],
 ["A bull pontosan 5 láb 8 hüvelyk, azaz 173 cm magasan van.","The bull sits exactly 5 ft 8 in, or 173 cm, off the floor.","Das Bull hängt genau 5 Fuß 8 Zoll, also 173 cm, hoch."]),
("darts","dart",["Milyen messziről dobnak a profik?",["2,37 m","2,10 m","2,50 m","2,44 m"]],["How far from the board do professionals throw?",["2.37 m","2.10 m","2.50 m","2.44 m"]],["Aus welcher Entfernung werfen Profis?",["2,37 m","2,10 m","2,50 m","2,44 m"]],
 ["A dobóvonal (oche) a tábla síkjától 2,37 méterre van.","The throw line (oche) is 2.37 m from the face of the board.","Die Abwurflinie (Oche) ist 2,37 m von der Scheibe entfernt."]),
("darts","dart",["Hány pontot ér a belső bull?",["50","25","100","60"]],["How many points is the inner bull worth?",["50","25","100","60"]],["Wie viele Punkte zählt das innere Bull?",["50","25","100","60"]],
 ["A belső bull 50, a külső gyűrű (outer bull) 25 pont. A belső dupla is számít kiszállásnál.","The inner bull scores 50, the outer ring 25. The inner bull also counts as a double for checkouts.","Das innere Bull zählt 50, der äußere Ring 25. Beim Finish gilt das innere Bull als Doppel."]),
("darts","dart",["Hány pontról indul egy leg a profi versenyeken?",["501","301","701","1001"]],["What score does each leg start from at pro events?",["501","301","701","1001"]],["Von welcher Punktzahl startet ein Leg bei Profiturnieren?",["501","301","701","1001"]],
 ["Mindenki 501-ről indul, és pontosan nullára kell lejutni.","Everyone starts on 501 and must get down to exactly zero.","Alle starten bei 501 und müssen genau auf null kommen."]),
("darts","dart",["Legkevesebb hány nyílból lehet kiszállni 501-ről?",["9","6","12","10"]],["What's the fewest darts needed to check out from 501?",["9","6","12","10"]],["Mit wie vielen Pfeilen kann man 501 mindestens auschecken?",["9","6","12","10"]],
 ["Ez a „kilencnyilas” (nine-darter), például 180, 180, majd 141.","That's the “nine-darter”, for example 180, 180, then 141.","Das ist der „Neun-Darter“, etwa 180, 180 und dann 141."]),
("darts","dart",["Melyik szám van a darts-tábla tetején?",["20","1","5","10"]],["Which number is at the top of a dartboard?",["20","1","5","10"]],["Welche Zahl steht oben auf der Dartscheibe?",["20","1","5","10"]],
 ["A 20 mellett a kicsi 1 és 5 van, így a rossz dobás drága.","The 20 sits between the small 1 and 5, so a miss is costly.","Die 20 liegt zwischen der kleinen 1 und der 5, ein Fehlwurf kostet also viel."]),
("darts","dart",["Melyik két szám van a 20 két oldalán?",["5 és 1","1 és 18","5 és 12","19 és 3"]],["Which two numbers sit either side of the 20?",["5 and 1","1 and 18","5 and 12","19 and 3"]],["Welche Zahlen liegen links und rechts der 20?",["5 und 1","1 und 18","5 und 12","19 und 3"]],
 ["Balra az 5, jobbra az 1, így a mellédobás sokba kerül.","The 5 is on the left, the 1 on the right, so a near miss costs a lot.","Links die 5, rechts die 1, ein knapper Fehlwurf kostet also viel."]),
("darts","dart",["Hány számszektor van a táblán?",["20","18","24","16"]],["How many numbered segments does a dartboard have?",["20","18","24","16"]],["Wie viele Zahlenfelder hat eine Dartscheibe?",["20","18","24","16"]],
 ["Húsz szektor, mindegyikben szimpla, dupla és tripla mező.","Twenty segments, each with single, double and treble areas.","Zwanzig Segmente mit Single-, Doppel- und Triplefeldern."]),
("darts","dart",["Mivel kell kiszállni a hagyományos 501-es játékban?",["Duplával vagy bullal","Triplával","Bármilyen mezővel","Szimplával"]],["What must you finish on in standard 501?",["A double or the bull","A treble","Any segment","A single"]],["Womit muss man beim klassischen 501 auschecken?",["Doppel oder Bull","Triple","Beliebiges Feld","Single"]],
 ["Ez a „double out” szabály: az utolsó nyílnak duplát vagy belső bullt kell találnia.","This is the “double out” rule: the last dart must hit a double or the inner bull.","Das ist die „Double out“-Regel: Der letzte Pfeil muss ein Doppel oder das Bull treffen."]),
("darts","trophy",["Hány világbajnoki címet nyert Phil Taylor összesen?",["16","12","10","20"]],["How many world titles did Phil Taylor win in total?",["16","12","10","20"]],["Wie viele WM-Titel gewann Phil Taylor insgesamt?",["16","12","10","20"]],
 ["Kettőt a BDO-nál (1990, 1992) és tizennégyet a PDC-nél.","Two in the BDO (1990, 1992) and fourteen in the PDC.","Zwei bei der BDO (1990, 1992) und vierzehn bei der PDC."]),
("darts","trophy",["Ki lett 17 évesen PDC-világbajnok 2025-ben?",["Luke Littler","Luke Humphries","Michael van Gerwen","Josh Rock"]],["Who became PDC world champion at 17 in 2025?",["Luke Littler","Luke Humphries","Michael van Gerwen","Josh Rock"]],["Wer wurde 2025 mit 17 Jahren PDC-Weltmeister?",["Luke Littler","Luke Humphries","Michael van Gerwen","Josh Rock"]],
 ["„The Nuke” ezzel a sportág legfiatalabb világbajnoka lett.","“The Nuke” became the youngest world champion in the sport's history.","„The Nuke“ wurde damit jüngster Weltmeister der Geschichte."]),
("darts","dart",["Melyik ország játékosa Michael van Gerwen?",["Hollandia","Belgium","Németország","Anglia"]],["Which country does Michael van Gerwen play for?",["Netherlands","Belgium","Germany","England"]],["Für welches Land spielt Michael van Gerwen?",["Niederlande","Belgien","Deutschland","England"]],
 ["„Mighty Mike” háromszoros PDC-világbajnok (2014, 2017, 2019).","“Mighty Mike” is a three-time PDC world champion (2014, 2017, 2019).","„Mighty Mike“ ist dreifacher PDC-Weltmeister (2014, 2017, 2019)."]),
("darts","dart",["Mi Phil Taylor beceneve?",["The Power","Mighty Mike","Snakebite","The Iceman"]],["What is Phil Taylor's nickname?",["The Power","Mighty Mike","Snakebite","The Iceman"]],["Wie lautet Phil Taylors Spitzname?",["The Power","Mighty Mike","Snakebite","The Iceman"]],
 ["Snakebite Peter Wright, The Iceman Gerwyn Price, Mighty Mike Michael van Gerwen beceneve.","Snakebite is Peter Wright, The Iceman is Gerwyn Price, Mighty Mike is Michael van Gerwen.","Snakebite ist Peter Wright, The Iceman Gerwyn Price, Mighty Mike Michael van Gerwen."]),
("darts","trophy",["Hol rendezik a PDC darts-világbajnokságot?",["Alexandra Palace, London","Lakeside, Frimley Green","Wembley Arena, London","O2 Arena, London"]],["Where is the PDC World Darts Championship held?",["Alexandra Palace, London","Lakeside, Frimley Green","Wembley Arena, London","O2 Arena, London"]],["Wo findet die PDC-Darts-WM statt?",["Alexandra Palace, London","Lakeside, Frimley Green","Wembley Arena, London","O2 Arena, London"]],
 ["Az „Ally Pally” 2008 óta ad otthont a vb-nek.","The “Ally Pally” has hosted the championship since 2008.","Der „Ally Pally“ ist seit 2008 Austragungsort."]),
("darts","dart",["Mennyit ér a tripla 19?",["57","38","19","76"]],["What is a treble 19 worth?",["57","38","19","76"]],["Wie viel zählt die Triple 19?",["57","38","19","76"]],
 ["3 × 19 = 57. A profik gyakran ide váltanak, ha a 20-as tripla takarva van.","3 × 19 = 57. Pros often switch here when the treble 20 is blocked.","3 × 19 = 57. Profis weichen oft hierher aus, wenn die Triple 20 verdeckt ist."]),
("darts","dart",["Mennyi a legmagasabb kiszálló két nyíllal?",["110","120","100","130"]],["What's the highest two-dart checkout?",["110","120","100","130"]],["Was ist das höchste Finish mit zwei Pfeilen?",["110","120","100","130"]],
 ["Tripla 20 és bull: 60 + 50 = 110.","Treble 20 and bull: 60 + 50 = 110.","Triple 20 und Bull: 60 + 50 = 110."]),
("darts","dart",["Melyik pontszámról NEM lehet kiszállni három nyíllal?",["169","170","167","164"]],["Which score can NOT be checked out with three darts?",["169","170","167","164"]],["Welche Punktzahl kann man NICHT mit drei Pfeilen auschecken?",["169","170","167","164"]],
 ["170 alatt a 169, 168, 166, 165, 163, 162 és 159 ilyen „bogey” szám.","Below 170, the “bogey numbers” are 169, 168, 166, 165, 163, 162 and 159.","Unter 170 sind 169, 168, 166, 165, 163, 162 und 159 solche „Bogey-Zahlen“."]),
("darts","dart",["Ki dobta az első tévében közvetített kilencnyilast 1984-ben?",["John Lowe","Phil Taylor","Eric Bristow","Jocky Wilson"]],["Who threw the first televised nine-darter in 1984?",["John Lowe","Phil Taylor","Eric Bristow","Jocky Wilson"]],["Wer warf 1984 den ersten im TV gezeigten Neun-Darter?",["John Lowe","Phil Taylor","Eric Bristow","Jocky Wilson"]],
 ["John Lowe a World Matchplay tornán dobta, és 102 000 font jutalmat kapott érte.","John Lowe threw it at the World Matchplay and won a £102,000 prize for it.","John Lowe gelang er beim World Matchplay, er bekam dafür 102.000 Pfund."]),
("darts","dart",["Miből készül a hagyományos darts-tábla?",["Szizálrostból","Parafából","Fából","Gumiból"]],["What is a traditional dartboard made of?",["Sisal fibre","Cork","Wood","Rubber"]],["Woraus besteht eine klassische Dartscheibe?",["Sisalfasern","Kork","Holz","Gummi"]],
 ["A préselt szizál (agávérost) a kihúzott nyíl után szinte összezárul.","Compressed sisal (agave fibre) closes up almost completely after a dart is pulled out.","Gepresster Sisal (Agavenfaser) schließt sich nach dem Herausziehen fast wieder."]),
("sport","medal",["Hány évente rendezik a nyári olimpiát?",["4","2","3","5"]],["How often are the Summer Olympics held?",["Every 4 years","Every 2 years","Every 3 years","Every 5 years"]],["Wie oft finden Olympische Sommerspiele statt?",["Alle 4 Jahre","Alle 2 Jahre","Alle 3 Jahre","Alle 5 Jahre"]],
 ["A nyári és a téli olimpia kétévente váltja egymást.","Summer and Winter Games alternate every two years.","Sommer- und Winterspiele wechseln sich alle zwei Jahre ab."]),
("sport","medal",["Milyen hosszú a maratoni futás?",["42,195 km","40 km","42 km","45,5 km"]],["How long is a marathon?",["42.195 km","40 km","42 km","45.5 km"]],["Wie lang ist ein Marathon?",["42,195 km","40 km","42 km","45,5 km"]],
 ["A pontos táv az 1908-as londoni olimpián rögzült, és 1921 óta hivatalos.","The exact distance comes from the 1908 London Olympics and has been official since 1921.","Die genaue Strecke stammt von den Spielen 1908 in London und gilt seit 1921 offiziell."]),
("sport","medal",["Melyik sportban jelenti a „love” a nulla pontot?",["Tenisz","Golf","Krikett","Squash"]],["In which sport does “love” mean zero?",["Tennis","Golf","Cricket","Squash"]],["In welcher Sportart bedeutet „love“ null?",["Tennis","Golf","Cricket","Squash"]],
 ["Az eredete vitatott; az egyik elmélet szerint a francia „l'œuf” (tojás) szóból ered.","Its origin is disputed; one theory traces it to the French “l'œuf” (egg).","Der Ursprung ist umstritten; eine Theorie führt es auf das französische „l'œuf“ (Ei) zurück."]),
("sport","medal",["Hány lyukból áll egy szabványos golfpálya?",["18","9","12","21"]],["How many holes does a standard golf course have?",["18","9","12","21"]],["Wie viele Löcher hat ein Standard-Golfplatz?",["18","9","12","21"]],
 ["A 18 lyuk St Andrewsból terjedt el, ahol 1764-ben 22-ről 18-ra csökkentették a lyukak számát.","The 18 holes spread from St Andrews, which cut its course from 22 to 18 holes in 1764.","Die 18 Löcher gehen auf St Andrews zurück, wo man 1764 von 22 auf 18 Löcher reduzierte."]),
("sport","medal",["Ki nyert három egyéni aranyat úszásban a 2016-os riói olimpián?",["Hosszú Katinka","Kapás Boglárka","Cseh László","Gyurta Dániel"]],["Which Hungarian swimmer won three individual golds at Rio 2016?",["Katinka Hosszú","Boglárka Kapás","László Cseh","Dániel Gyurta"]],["Welche Ungarin gewann in Rio 2016 dreimal Gold im Schwimmen?",["Katinka Hosszú","Boglárka Kapás","László Cseh","Dániel Gyurta"]],
 ["Az „Iron Lady” 100 m háton, 200 m és 400 m vegyesen nyert, és egy ezüstöt is szerzett.","The “Iron Lady” won the 100 m backstroke, 200 m and 400 m medley, plus a silver.","Die „Iron Lady“ gewann 100 m Rücken, 200 m und 400 m Lagen und dazu Silber."]),
("sport","medal",["Melyik csapatsportban nyert Magyarország a legtöbb olimpiai aranyat?",["Vízilabda","Labdarúgás","Kézilabda","Kosárlabda"]],["In which team sport has Hungary won the most Olympic golds?",["Water polo","Football","Handball","Basketball"]],["In welcher Mannschaftssportart gewann Ungarn die meisten Olympiasiege?",["Wasserball","Fußball","Handball","Basketball"]],
 ["A férfi vízilabda-válogatott kilencszer nyert olimpiát, ez világrekord.","The men's water polo team has won nine Olympic titles, a world record.","Die Wasserballer gewannen neunmal Olympia, Weltrekord."]),
("sport","medal",["Hány olimpiai aranyat nyert Papp László ökölvívó?",["3","2","4","1"]],["How many Olympic golds did boxer László Papp win?",["3","2","4","1"]],["Wie viele Olympiasiege holte Boxer László Papp?",["3","2","4","1"]],
 ["1948-ban, 1952-ben és 1956-ban: ő volt az első háromszoros olimpiai bajnok ökölvívó.","In 1948, 1952 and 1956: the first boxer ever to win three Olympic titles.","1948, 1952 und 1956: als erster Boxer überhaupt dreimal Olympiasieger."]),
("sport","medal",["Hány Forma–1-es világbajnoki címet nyert Michael Schumacher?",["7","5","6","4"]],["How many Formula One world titles did Michael Schumacher win?",["7","5","6","4"]],["Wie viele Formel-1-WM-Titel gewann Michael Schumacher?",["7","5","6","4"]],
 ["Hét címével Lewis Hamiltonnal holtversenyben tartja a rekordot.","His seven titles share the record with Lewis Hamilton.","Mit sieben Titeln teilt er den Rekord mit Lewis Hamilton."]),
("sport","medal",["Hol rendezik a Forma–1 Magyar Nagydíjat?",["Hungaroring, Mogyoród","Pannónia-ring, Ostffyasszonyfa","Kakucs Ring","Zsámbék"]],["Where is the Formula One Hungarian Grand Prix held?",["Hungaroring, Mogyoród","Pannonia-Ring, Ostffyasszonyfa","Kakucs Ring","Zsámbék"]],["Wo findet der Große Preis von Ungarn statt?",["Hungaroring, Mogyoród","Pannonia-Ring, Ostffyasszonyfa","Kakucs Ring","Zsámbék"]],
 ["1986 óta, ez volt az első F1-futam a vasfüggöny mögött.","Since 1986; it was the first F1 race behind the Iron Curtain.","Seit 1986; es war das erste F1-Rennen hinter dem Eisernen Vorhang."]),
("sport","medal",["Hány játékos van egy röplabdacsapatból a pályán?",["6","5","7","4"]],["How many players per team are on a volleyball court?",["6","5","7","4"]],["Wie viele Spieler pro Team stehen beim Volleyball auf dem Feld?",["6","5","7","4"]],
 ["Hat játékos, akik minden adogatásjog-szerzéskor egy helyet forognak.","Six players, who rotate one position every time they win back the serve.","Sechs Spieler, die bei jedem Aufschlagwechsel eine Position rotieren."]),
("sport","medal",["Hány játékos van egy kézilabdacsapatból a pályán?",["7","6","5","8"]],["How many players per team are on a handball court?",["7","6","5","8"]],["Wie viele Spieler pro Team stehen beim Handball auf dem Feld?",["7","6","5","8"]],
 ["Hat mezőnyjátékos és egy kapus.","Six court players and a goalkeeper.","Sechs Feldspieler und ein Torwart."]),
("sport","medal",["Ki nyerte a legtöbb Grand Slam-tornát a férfiak között?",["Novak Djokovic","Rafael Nadal","Roger Federer","Pete Sampras"]],["Who has won the most men's Grand Slam singles titles?",["Novak Djokovic","Rafael Nadal","Roger Federer","Pete Sampras"]],["Wer hat bei den Herren die meisten Grand-Slam-Titel?",["Novak Djokovic","Rafael Nadal","Roger Federer","Pete Sampras"]],
 ["Djokovic 2023-ban szerezte meg 24. címét; Nadal 22, Federer 20 címmel vonult vissza.","Djokovic won his 24th in 2023; Nadal retired with 22 and Federer with 20.","Djokovic holte 2023 seinen 24. Titel; Nadal beendete die Karriere mit 22, Federer mit 20."]),
("sport","medal",["Milyen hosszú egy olimpiai úszómedence?",["50 m","25 m","100 m","33 m"]],["How long is an Olympic swimming pool?",["50 m","25 m","100 m","33 m"]],["Wie lang ist ein olympisches Schwimmbecken?",["50 m","25 m","100 m","33 m"]],
 ["50 méter hosszú és 10 pályás, versenyen 8 pályát használnak.","It's 50 m long with 10 lanes; 8 are used in races.","Es ist 50 m lang und hat 10 Bahnen, im Wettkampf werden 8 genutzt."]),
("sport","medal",["Hány menetes egy profi ökölvívó-világbajnoki mérkőzés?",["12","10","15","8"]],["How many rounds is a professional boxing title fight?",["12","10","15","8"]],["Wie viele Runden hat ein Profibox-WM-Kampf?",["12","10","15","8"]],
 ["Az 1980-as évekig 15 menet volt, biztonsági okokból csökkentették 12-re.","It was 15 rounds until the 1980s, then cut to 12 for safety reasons.","Bis in die 1980er waren es 15 Runden, aus Sicherheitsgründen wurde auf 12 verkürzt."]),
("sport","clock",["Hány percesek a harmadok a jégkorongban?",["20","15","25","12"]],["How long is a period in ice hockey?",["20 minutes","15 minutes","25 minutes","12 minutes"]],["Wie lang ist ein Drittel im Eishockey?",["20 Minuten","15 Minuten","25 Minuten","12 Minuten"]],
 ["Három 20 perces harmad, tiszta játékidőben.","Three 20-minute periods of actual playing time.","Drei Drittel à 20 Minuten effektive Spielzeit."]),
("sport","medal",["Hány olimpiai aranyérmet nyert Egerszegi Krisztina?",["5","4","3","6"]],["How many Olympic golds did Krisztina Egerszegi win?",["5","4","3","6"]],["Wie viele Olympiasiege holte Krisztina Egerszegi?",["5","4","3","6"]],
 ["14 évesen, 1988-ban nyerte az elsőt, ő minden idők legfiatalabb úszó olimpiai bajnoka.","She won the first at 14 in 1988, the youngest Olympic swimming champion ever.","Ihr erstes gewann sie 1988 mit 14, als jüngste Schwimm-Olympiasiegerin aller Zeiten."]),
("sport","clock",["Hol futotta Usain Bolt a 9,58-as 100 méteres világcsúcsot?",["Berlin","Peking","London","Oszaka"]],["Where did Usain Bolt run his 9.58 100 m world record?",["Berlin","Beijing","London","Osaka"]],["Wo lief Usain Bolt seinen 100-m-Weltrekord von 9,58?",["Berlin","Peking","London","Osaka"]],
 ["A 2009-es berlini atlétikai világbajnokságon; a csúcs azóta is él.","At the 2009 World Championships in Berlin; the record still stands.","Bei der WM 2009 in Berlin; der Rekord hat bis heute Bestand."]),
("sport","medal",["Hány karika van az olimpiai jelképen?",["5","4","6","7"]],["How many rings are in the Olympic symbol?",["5","4","6","7"]],["Wie viele Ringe hat das olympische Symbol?",["5","4","6","7"]],
 ["Pierre de Coubertin tervezte 1913-ban; a karikák a földrészek egységét jelképezik.","Pierre de Coubertin designed it in 1913; the rings stand for the union of the continents.","Pierre de Coubertin entwarf es 1913; die Ringe stehen für die Einheit der Kontinente."]),
]
for cat, art, hu, en, de, fact in H:
    add(cat, None, None, [tri(*o) for o in zip(hu[1], en[1], de[1])], q=[hu[0], en[0], de[0]], fact=fact, art=art)

# ---------------- the original 40 illustrated facts (correct option moved first) ----------------
for f in base["facts"]:
    langs = [f[l] for l in ("hu", "en", "de")]
    order = [f["a"]] + [i for i in range(4) if i != f["a"]]
    add(f["cat"], None, None, [tri(*(langs[k][1][i] for k in range(3))) for i in order], q=[x[0] for x in langs], fact=[x[2] for x in langs], art=f["art"])

exec((HERE / "extra_content.py").read_text())

# ---------------- more vocabulary: (hu, en, de) per level ----------------
MORE = {
"A": [("szem","eye","das Auge"),("kéz","hand","die Hand"),("fej","head","der Kopf"),("ajtó","door","die Tür"),("asztal","table","der Tisch"),
 ("ágy","bed","das Bett"),("macska","cat","die Katze"),("ló","horse","das Pferd"),("madár","bird","der Vogel"),("hal","fish","der Fisch"),("tojás","egg","das Ei"),
 ("sajt","cheese","der Käse"),("hús","meat","das Fleisch"),("cukor","sugar","der Zucker"),("só","salt","das Salz"),("kávé","coffee","der Kaffee"),
 ("tea","tea","der Tee"),("utca","street","die Straße"),("vonat","train","der Zug"),("repülőgép","plane","das Flugzeug"),("hajó","ship","das Schiff"),
 ("kert","garden","der Garten"),("virág","flower","die Blume"),("hó","snow","der Schnee"),("eső","rain","der Regen"),("hét","week","die Woche"),
 ("óra","clock","die Uhr"),("kék","blue","blau"),("zöld","green","grün"),("fehér","white","weiß"),("fekete","black","schwarz"),("kicsi","small","klein"),
 ("új","new","neu"),("régi","old","alt"),("meleg","warm","warm"),("inni","to drink","trinken")],
"B": [("megengedni","to allow","erlauben"),("kölcsönkérni","to borrow","ausleihen"),("összehasonlítani","to compare","vergleichen"),("tartalmazni","to contain","enthalten"),
 ("szállítani","to deliver","liefern"),("leírni","to describe","beschreiben"),("eltűnni","to disappear","verschwinden"),("bátorítani","to encourage","ermutigen"),
 ("tagadni","to deny","leugnen"),("meghívni","to invite","einladen"),("elveszíteni","to lose","verlieren"),("megígérni","to promise","versprechen"),
 ("megvédeni","to protect","schützen"),("csökkenteni","to reduce","verringern"),("visszautasítani","to refuse","ablehnen"),("helyettesíteni","to replace","ersetzen"),
 ("elfogadni","to accept","akzeptieren"),("gyanítani","to suspect","vermuten"),("meglepett","surprised","überrascht"),("ideges","nervous","nervös"),
 ("elégedett","satisfied","zufrieden"),("büszke","proud","stolz"),("irigy","jealous","eifersüchtig"),("lusta","lazy","faul"),("bátor","brave","mutig"),
 ("kíváncsi","curious","neugierig"),("hangos","loud","laut"),("csendes","quiet","ruhig"),("üres","empty","leer"),("drága","expensive","teuer"),
 ("olcsó","cheap","billig"),("szükséges","necessary","notwendig"),("lehetséges","possible","möglich"),("egyszerű","simple","einfach"),
 ("környezet","environment","die Umwelt"),("hirdetés","advertisement","die Werbung")],
"C": [("rugalmas","flexible","flexibel"),("tartós","durable","langlebig"),("megvesztegethetetlen","incorruptible","unbestechlich"),("mértéktartó","moderate","maßvoll"),
 ("szkeptikus","sceptical","skeptisch"),("előítélet","prejudice","das Vorurteil"),("bizonyíték","evidence","der Beweis"),("következmény","consequence","die Folge"),
 ("ellentmondás","contradiction","der Widerspruch"),("felelősség","responsibility","die Verantwortung"),("alkalmazkodni","to adapt","sich anpassen"),
 ("megszüntetni","to abolish","abschaffen"),("előre látni","to anticipate","vorhersehen"),("kiegészíteni","to complement","ergänzen"),("eltúlozni","to exaggerate","übertreiben"),
 ("felfedni","to reveal","enthüllen"),("elhanyagolni","to neglect","vernachlässigen"),("megerősíteni","to confirm","bestätigen"),("hangsúlyozni","to emphasise","betonen"),
 ("tisztázni","to clarify","klären"),("felbecsülni","to estimate","schätzen"),("elnyomni","to suppress","unterdrücken"),("fenntartani","to maintain","aufrechterhalten"),
 ("lemondani","to resign","zurücktreten"),("elbűvölő","charming","bezaubernd"),("hiábavaló","futile","vergeblich"),("kétségbeesett","desperate","verzweifelt"),
 ("kifinomult","sophisticated","raffiniert"),("hanyag","careless","nachlässig"),("tapintatos","tactful","taktvoll"),("félrevezető","misleading","irreführend"),
 ("átlátható","transparent","transparent"),("ösztönös","instinctive","instinktiv"),("tartózkodó","reserved","zurückhaltend"),("lényeges","essential","wesentlich"),
 ("visszafordíthatatlan","irreversible","unumkehrbar")],
}
# main word list: words/[ABC]*.txt, one concept per row in 10 languages (checked by words/check.py)
import importlib.util
_spec = importlib.util.spec_from_file_location("wordcheck", HERE / "words" / "check.py"); _wc = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_wc)
vocab = {l: {"A": [], "B": [], "C": []} for l in _wc.LANGS}
for lvl, f, n, hu, ws in _wc.load():
    for l, w in ws.items():
        vocab[l][lvl].append([w, hu])
old = base["vocab"]                                                     # earlier en/de words, kept where they don't clash
for lvl, rows in MORE.items():
    for hu, en, de in rows:
        old["en"][lvl].append([en, hu]); old["de"][lvl].append([de, hu])
for lvl, rows in MORE2.items():
    for hu, en, de in rows:
        old["en"][lvl].append([en, hu]); old["de"][lvl].append([de, hu])
dropped = 0
for lang in ("en", "de"):
    for lvl, rows in old[lang].items():
        for w, hu in rows:
            cur_rows = vocab[lang][lvl]
            if any(r[1] == hu or r[0].lower() == w.lower() for r in cur_rows) or any(w.lower() == r[0].lower() for L in "ABC" if L != lvl for r in vocab[lang][L]):
                dropped += 1
            else:
                cur_rows.append([w, hu])
print("old en/de rows skipped as duplicates:", dropped, "| words per language:", {l: sum(map(len, v.values())) for l, v in vocab.items()})
for lang in vocab:
    for lvl, rows in vocab[lang].items():
        assert len({r[1] for r in rows}) == len(rows), (lang, lvl, "duplicate Hungarian meaning")
        assert len({r[0] for r in rows}) == len(rows), (lang, lvl, "duplicate word")

# ---------------- checks + write ----------------
texts = [json.dumps(q[2:5], ensure_ascii=False) + str(q[1]) for q in Q]
assert len(set(texts)) == len(Q), "duplicate question"
for q in Q:
    for i in range(3):                                                  # options must stay distinct in every language
        assert len({o if isinstance(o, str) else o[i] for o in q[4]}) == 4, (i, q)
    assert q[0] in CATS and (q[1] in TPL or q[3]), q
    for v in [q[2], q[3], q[5], *q[4]]:
        assert v is None or isinstance(v, str) or (isinstance(v, list) and len(v) == 3 and all(isinstance(x, str) and x for x in v)), v
cards = []                                                              # one feed card per country
for a in codes:
    cards.append({"f": flag(a), "n": cname(a), "cap": capname(a), "cont": None if a in CONT_SKIP else CONT[cont(a)],
                  "cur": curname(cur(a)) if cur(a) else None, "area": int(C[a]["area"])})
out = {"v": 4, "cats": CATS, "tpl": TPL, "q": Q, "cards": cards, "vocab": vocab}
(HERE / "bank.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
from collections import Counter
print("ok:", len(Q), "questions", dict(Counter(q[0] for q in Q)), "| words:", sum(len(r) for l in vocab.values() for r in l.values()),
      "| bank.json", (HERE / "bank.json").stat().st_size // 1024, "KB")
