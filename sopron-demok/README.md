# Soproni bemutató weboldalak

Tíz interaktív, magyar nyelvű webhelyterv helyi vállalkozásoknak. Nem hivatalos oldalak: mindegyik tetején ez látszik, és keresőből ki vannak zárva (`noindex`).

- `kesz/*.html`: a kész oldalak, egyetlen önálló fájlban (3D, betűk, stílus benne). Dupla kattintással megnyílnak.
- `<név>/`: az adott oldal forrása. `_kit/`: közös alap (3D színpad, nyitvatartás, üzenetösszeállító).
- Építés: `npm install`, majd `node build.mjs` vagy `node build.mjs <név>`.

Az űrlapok nem küldenek adatot sehová: megnyitják a látogató levelezőjét, vagy kimásolják a szöveget.
