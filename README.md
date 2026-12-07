# Rodopi 3D (bg-minimap)

3D minimapa obce Rodopi a okolia Plovdivu v prehliadači, inšpirovaná [minimapa.cz](https://minimapa.cz/).
Jazyky: angličtina (predvolená), bulharčina, čeština, slovenčina, nemčina.

## Funkcie
- Lietanie nad krajinou (myš / dotyk): posun, otáčanie, priblíženie
- Dediny podľa skutočných dát z OpenStreetMap: Parvenec, Markovo, Hrabrino, Dedovo, Brestovica, Belaštica, Brestnik, Bojkovo (6 600+ budov, ulice, rieky, vinice, sady, lesy, skleníky)
- Skutočný reliéf Rodopov (Copernicus DEM cez Open-Meteo)
- Plovdiv (zjednodušený): Marica, kopce, Staré mesto, antické divadlo, Kapana, Trakija…
- Premávka, vtáky, mraky, čas dňa, ročné obdobia, počasie
- Denník výletov – 31 miest s fotkami z Wikimedia Commons, hodnosti (uložené v localStorage)

## Spustenie
Cez web server (GitHub Pages alebo `python3 -m http.server`). Pri otvorení cez `file://` sa dáta nenačítajú a použije sa zjednodušený model.

## Súbory
- `index.html` – celá aplikácia (three.js r128 z CDN)
- `osm-rodopi.json` – dáta z OSM prevedené do súradníc mapy (1 jednotka = 10 m, stred = Centrálne námestie v Plovdive)
- `dem.json` – výšková mriežka 300 m
- `photos/` – náhľady fotiek, autori a licencie v `photos/credits.json`

## Zdroje a licencie
- Mapové dáta © OpenStreetMap contributors, ODbL
- Reliéf: Copernicus DEM GLO-90 (© DLR e.V. / ESA), cez Open-Meteo Elevation API
- Fotky: Wikimedia Commons, autori a licencie (CC BY, CC BY-SA, CC0, public domain) v `photos/credits.json` a v aplikácii pri každej fotke
