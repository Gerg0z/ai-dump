# learnyourwords

Nyelvtanuló app magyaroknak (és angolul vagy németül beszélőknek): 10 nyelv, több mint 12 000 szó B1, B2 és C1 szinten, azon belül témakörökre bontva (állatok, otthon, étel, utazás…).

- **Tanfolyamok:** az elején kiválasztod, milyen nyelven beszélsz (magyar, angol, német) és mit tanulsz (angol, német, spanyol, francia, olasz, portugál, orosz, kínai, japán, arab). Bármikor hozzáadhatsz újat.
- **Tanulási ösvény:** a Szavak fülön B1 → B2 → C1 szintenként egymás alatti témakör-ikonok (állatok, otthon, étel…). Egy témakör akkor lesz kész (arany ✓), ha minden szavát legalább egyszer eltaláltad; utána bármikor ismételhető. Az app megjegyzi, mit kérdezett már, és a rossz válaszok ugyanabból a témakörből és szófajból jönnek.
- **Ismétlés napokra elosztva:** a megtanult szavak 1, 3, 7, 16 és 35 nap múlva visszajönnek („🔁 Ismétlés” kártya). A már tudott szavaknál néha be kell írni a szót (ékezet, kis-nagybetű és névelő nem számít).
- **Szólista:** minden témakörnél megnézhető az összes szó, a megtanultak ✓-val.
- **Érdekességek:** Reels-szerű tanulókártyák képpel és kiejtéssel, plusz nyelvi érdekességek.
- Napi cél, sorozat, XP, szintek, 3D gombok hangeffektekkel. Kiejtés csak akkor, ha a telefonon van természetes hangú felolvasó (iPhone-on: Beállítások › Kisegítő lehetőségek › Felolvasott tartalom › Hangok, „Továbbfejlesztett” hang).

## Megnyitás és telepítés

Az app a GitHub Pages-en fut: `https://gerg0z.github.io/ai-dump/learnyourwords/`

- **iPhone:** Safariban Megosztás → „Főképernyőhöz adás”.
- **Android:** Chrome menü → „Alkalmazás telepítése”.

Telepítés után saját ikonja van, teljes képernyőn nyílik, és internet nélkül is működik. A haladás a telefonon tárolódik.

## Fájlok

- `index.html`, `bank.json`, `sw.js`, `manifest.webmanifest`, ikonok: a kész app.
- `src/`: a forrás. `words/*.txt` a szólista (egy sor = egy szó 11 nyelven), `lang_facts.py` az érdekességek, `pics.py` a képek a szavakhoz.
  - `python3 make_lang_bank.py` újraépíti a `bank.json`-t.
  - `python3 build_web.py` elkészíti a telepíthető weboldalt a `src/urgeneralquiz-web/` mappába.
