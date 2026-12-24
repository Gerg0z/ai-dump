# Soproni bemutató weboldalak

Tíz fotóalapú, egyfájlos weboldalterv. Bemutató tervek, nem a vállalkozások hivatalos oldalai; ezt minden oldal tetején sáv jelzi, és `noindex` van rajtuk.

    npm install
    node build.mjs            # mind a tíz
    node build.mjs bico-bazis # csak egy

Az eredmény a `kesz/` mappába kerül, önálló HTML-fájlokként (betűk és képek beágyazva).

- `<oldal>/oldal.js`: szöveg és szerkezet, `site.js`: működés, `style.css`: megjelenés
- `_kit/`: közös űrlap, nyitvatartás és alapstílus
- `_foto/stock/`: Unsplash-fotók, forrás a `_foto/forrasok.txt` fájlban
- `_foto/google/`: a vállalkozások Google-adatlapjának fotói. **Nincsenek a tárolóban**, mert a jogaik másokéi. Nélkülük a build „hiányzó fotó” üzenetet ír.

Az űrlapok nem küldenek adatot sehová: a látogató levelezőjét nyitják meg, vagy a szöveget másolják.
