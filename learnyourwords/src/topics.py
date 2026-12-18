# Topic of every word, as line ranges of words/*.txt (the files are written in topical runs).
# (file, first line, last line, topic). Every data line must be covered exactly once.
TOPICS = {
 "fam":   ("Család és emberek", "Family & people", "Familie & Menschen", "👪"),
 "body":  ("Test és egészség", "Body & health", "Körper & Gesundheit", "🩺"),
 "home":  ("Otthon", "Home", "Zuhause", "🏠"),
 "obj":   ("Tárgyak", "Things", "Gegenstände", "🎁"),
 "food":  ("Étel és ital", "Food & drink", "Essen & Trinken", "🍎"),
 "nat":   ("Természet és időjárás", "Nature & weather", "Natur & Wetter", "🌳"),
 "ani":   ("Állatok", "Animals", "Tiere", "🐾"),
 "city":  ("Város", "Town", "Stadt", "🏙️"),
 "trav":  ("Utazás", "Travel", "Reisen", "✈️"),
 "cloth": ("Ruhák", "Clothes", "Kleidung", "👕"),
 "time":  ("Idő és naptár", "Time & calendar", "Zeit & Kalender", "🕒"),
 "num":   ("Színek és számok", "Colours & numbers", "Farben & Zahlen", "🎨"),
 "verb":  ("Cselekvések (igék)", "Actions (verbs)", "Tätigkeiten (Verben)", "🏃"),
 "adj":   ("Tulajdonságok", "Describing things", "Eigenschaften", "✨"),
 "basic": ("Alapkifejezések", "Basic phrases", "Grundausdrücke", "💬"),
 "work":  ("Munka és pénz", "Work & money", "Arbeit & Geld", "💼"),
 "feel":  ("Érzések és jellem", "Feelings & character", "Gefühle & Charakter", "❤️"),
 "mind":  ("Gondolkodás", "Thinking & ideas", "Denken & Ideen", "🧠"),
 "life":  ("Kultúra és szabadidő", "Culture & free time", "Kultur & Freizeit", "🎭"),
 "soc":   ("Társadalom", "Society", "Gesellschaft", "🏛️"),
 "econ":  ("Gazdaság", "Economy", "Wirtschaft", "📈"),
 "tech":  ("Technika", "Technology", "Technik", "💻"),
 "school":("Iskola és tudomány", "School & science", "Schule & Wissenschaft", "🎓"),
 "shop":  ("Vásárlás és posta", "Shopping & post", "Einkaufen & Post", "🛍️"),
 "mat":   ("Anyagok és szerszámok", "Materials & tools", "Material & Werkzeug", "🔨"),
}
RANGES = [
 ("A1", 2, 26, "fam"), ("A1", 27, 50, "body"), ("A1", 51, 90, "home"), ("A1", 91, 106, "obj"),
 ("A2", 2, 48, "food"), ("A2", 49, 72, "nat"), ("A2", 73, 96, "ani"), ("A2", 97, 119, "city"),
 ("A3", 2, 14, "trav"), ("A3", 15, 30, "cloth"), ("A3", 31, 63, "time"), ("A3", 64, 90, "num"),
 ("A4", 2, 63, "verb"), ("A4", 64, 102, "adj"), ("A4", 103, 136, "basic"), ("A4", 137, 145, "work"),
 ("A4", 146, 150, "life"), ("A4", 151, 156, "basic"),
 ("B1", 2, 20, "work"), ("B1", 21, 37, "body"), ("B1", 38, 53, "trav"), ("B1", 54, 69, "feel"),
 ("B1", 70, 91, "mind"), ("B1", 92, 110, "life"),
 ("B2", 2, 108, "verb"),
 ("B3", 2, 28, "feel"), ("B3", 29, 67, "adj"), ("B3", 68, 90, "soc"),
 ("B3", 91, 102, "tech"),
 ("B4", 2, 13, "school"), ("B4", 14, 27, "city"), ("B4", 28, 41, "shop"), ("B4", 42, 50, "home"),
 ("B4", 51, 71, "nat"), ("B4", 72, 90, "ani"), ("B4", 91, 103, "mat"),
 ("C1", 2, 71, "verb"),
 ("C2", 2, 41, "adj"), ("C2", 42, 48, "feel"), ("C2", 49, 68, "adj"), ("C2", 69, 71, "feel"),
 ("C3", 2, 30, "mind"), ("C3", 31, 33, "feel"), ("C3", 34, 36, "soc"), ("C3", 37, 50, "econ"),
 ("A5", 2, 14, "life"), ("A5", 15, 24, "work"), ("A5", 25, 32, "trav"), ("A5", 33, 36, "obj"), ("A5", 37, 41, "cloth"),
 ("B5", 2, 12, "home"), ("B5", 13, 20, "tech"), ("B5", 21, 29, "school"), ("B5", 30, 37, "mat"), ("B5", 38, 43, "city"),
 ("B5", 44, 50, "shop"), ("B5", 51, 54, "trav"), ("B5", 55, 58, "body"),
 ("C4", 2, 15, "life"), ("C4", 16, 22, "soc"), ("C4", 23, 29, "econ"),
 ("C3", 51, 61, "soc"), ("C3", 62, 74, "feel"), ("C3", 75, 91, "mind"), ("C3", 92, 98, "life"),
 ("D1", 2, 36, "adj"), ("D1", 37, 54, "feel"), ("D1", 55, 70, "mind"), ("D1", 71, 101, "verb"),
 ("D1", 102, 111, "soc"), ("D1", 112, 116, "soc"), ("D1", 117, 126, "life"),
 ("A6", 2, 18, "food"), ("A6", 19, 26, "ani"), ("B6", 2, 9, "body"), ("B6", 10, 18, "nat"),
]

def topic_of(fname, line):
    hits = [t for f, a, b, t in RANGES if fname == f + ".txt" and a <= line <= b]
    assert len(hits) == 1, (fname, line, hits)
    return hits[0]
