# Érettségi gyakorló

Egyszerű gyakorló app a középszintű érettségire: tantárgy → év → egyszerűbb vagy nehezebb feladatok. Közel 400 feladat négy tárgyból, a 2022–2026-os májusi feladatsorok alapján.

- **Tantárgyak:** matematika, magyar irodalom, történelem, fizika.
- **Évek:** az év a vizsga éve. Minden évnél ott van az eredeti feladatlap és a hivatalos megoldás is (PDF, internet kell hozzá). A magyar 2022-es és 2023-as sorból nincs külön feladat, csak a PDF.
- **Nehézség:** Mind, Egyszerűbb vagy Nehezebb. Matematikából az I. rész az egyszerűbb, a II. rész a nehezebb; a többi tárgynál ez saját besorolás.
- **Gyakorlás:** egy kör legfeljebb 10 feladat. Előre kerülnek az elrontottak, utána az újak, végül a már megoldottak. Minden válasz után rövid magyarázat jön.
- **Beírt válasz:** az ékezet, a kis- és nagybetű, a mértékegység és a tizedespont/vessző nem számít.

A feladatok az Oktatási Hivatal nyilvános feladatsorain alapulnak, néhol rövidítve vagy átalakítva. A magyarázatok nem hivatalosak, és ez nem hivatalos alkalmazás.

## Megnyitás és telepítés

`https://gerg0z.github.io/ai-dump/erettsegi/`

- **iPhone:** Safariban Megosztás → „Főképernyőhöz adás”.
- **Android:** Chrome menü → „Alkalmazás telepítése”.

Az első megnyitás után internet nélkül is működik. A haladás csak azon a telefonon van meg, ahol gyakorolsz.

## Fájlok

- `index.html`: az egész app. `answer.js`: a beírt válasz ellenőrzése. `sw.js`: internet nélküli működés.
- `bank.json`: a feladatok, soronként egy. Új feladathoz egy új sor kell:
  - `s` tárgy, `y` év, `n` a feladat száma, `d` nehézség (1 vagy 2), `topic` témakör, `q` kérdés, `sol` magyarázat, `hint` segítség a beíráshoz (nem kötelező);
  - feleletválasztós: `opts` a válaszok, `a` a jó válasz sorszáma 0-tól;
  - beírós: `a` az elfogadott válaszok listája; számnál `tol` a megengedett eltérés; `list: true`, ha minden elem kell, bármilyen sorrendben;
  - ha nincs `a`, a diák maga veti össze a megoldását;
  - kép: `img` (fájlnév az `img/` mappából, a `sw.js` listájába is be kell írni) és `alt`.
- `node test/check.js` ellenőrzi a feladatbankot és a válaszellenőrzést.

Ha változtatsz, növeld a `sw.js` első sorában a verziószámot.
