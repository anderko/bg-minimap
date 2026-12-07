# bg-minimap

3D minimapa Plovdivu a okolia (Parvenec, Markovo, Komatevo) v prehliadači, inšpirovaná [minimapa.cz](https://minimapa.cz/).

## Funkcie
- Lietanie nad krajinou (myš / dotyk): posun, otáčanie, priblíženie
- Plovdiv: Marica, sedem kopcov, Staré Mesto, antické divadlo, Kapana, Trakija, mosty, štadióny
- Parvenec, Markovo a Komatevo s ulicami, pozemkami, záhradami, kostolmi a námestiami
- Rodopy, Parvenecká rieka, polia, vinice, skleníky
- Premávka (autá, autobusy, vlak, lodičky), vtáky, mraky
- Denník výletov – 23 miest na objavenie, hodnosti (uložené v localStorage)
- Čas dňa, ročné obdobie a počasie (jasno, oblačno, hmla, dážď, sneh)

## Spustenie
Otvor `index.html` cez web server (napr. GitHub Pages alebo `python3 -m http.server`) – stránka načíta `osm-pm.json` s reálnymi dátami. Pri otvorení cez `file://` sa namiesto nich použije zjednodušený model dedín. Na zverejnenie zapni GitHub Pages (Settings → Pages → vetva `main`).

## Dáta
`osm-pm.json` – Parvenec, Markovo a okolie z OpenStreetMap (2 322 budov, ulice, rieky, vinice, sady, lesy, skleníky), prevedené do súradníc mapy (1 jednotka = 10 m, stred = Centrálne námestie v Plovdive).

Data © OpenStreetMap contributors, licencia ODbL.

## Poznámky
Plovdiv je zatiaľ procedurálny a zjednodušený. Ďalší krok: reálne dáta aj pre Plovdiv.
