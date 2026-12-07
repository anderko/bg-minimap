# Rodopi 3D (bg-minimap)

3D minimapa obce Rodopi a okolia Plovdivu v prehliadači, inšpirovaná [minimapa.cz](https://minimapa.cz/).
Jazyky: angličtina (predvolená), bulharčina, čeština, slovenčina, nemčina.

## Funkcie
- Lietanie nad krajinou (myš / dotyk): posun, otáčanie, priblíženie
- Všetky dediny obce Rodopi podľa skutočných dát z OpenStreetMap (≈8 000 budov, ulice, rieky, vinice, sady, lesy, skleníky)
- Zaujímavé miesta z OSM (kostoly, kmetstvá, čitalištia, múzeá, pamätníky, ruiny a pevnosti, vodopády, vyhliadky, jaskyne, chaty, vrcholy, pramene) s filtrom a kartou „Vedeli ste…?“
- Skutočný reliéf (mriežka 200 m z Terrain Tiles)
- Plovdiv (zjednodušený): Marica, kopce, Staré mesto, antické divadlo, Kapana, Trakija…
- Premávka, vtáky, mraky, čas dňa, ročné obdobia, počasie, nočná atmosféra s mesačným svetlom
- Prevýšený reliéf (1,7×), hrebene, skaly a hory na obzore (Rodopy, Sredna Gora, Stará planina)
- Pampórovo: zjazdovky, lanovky a vleky, hotely a cesty z OSM, terén 50 m; lyžiari, snowboardisti, sánkujúce sa deti, ľudia na sedačkách, ratraky a snežné pluhy
- Chodci na uliciach (deti, starší ľudia, mamičky s kočíkmi), stáda oviec s pastiermi, kravy, kone, diviaky a líšky
- Vyhľadávanie miest
- Denník výletov – 53 miest v skupinách (Plovdiv, obec Rodopi, príroda a história), zbaliteľný a skryteľný, režim voľného letu; fotky z Wikimedia Commons

## Pre deti a študentov
- Prepínač režimu: Všetko / Deti / Študenti
- Výpravy s odznakmi (vodopády, trácke pevnosti, dediny, Plovdiv, hory, zvieratá, kostoly, kvíz, epochy)
- Kvíz po objavení miesta, väčšinou podľa oblasti, kde sa práve nachádzaš (Plovdiv, obec Rodopi, Rodopy, Pampórovo)
- „Vedeli ste…?“ s viacerými faktami o oblasti (tlačidlo Ďalej)
- Časová os: Tráci, Rimania, stredovek, osmanská doba, obrodenie a dnešok
- Zvieratá v Rodopoch: medvede, jelene, bociany

## Spustenie
Cez web server (GitHub Pages alebo `python3 -m http.server`). Pri otvorení cez `file://` sa dáta nenačítajú a použije sa zjednodušený model.

## Súbory
- `index.html` – celá aplikácia (three.js r128 z CDN)
- `osm-rodopi.json` – dáta z OSM prevedené do súradníc mapy (1 jednotka = 10 m, stred = Centrálne námestie v Plovdive)
- `dem.json` – výšková mriežka 200 m
- `poi.json` – zaujímavé miesta z OSM
- `pamporovo.json` – Pampórovo: zjazdovky, lanovky, budovy, cesty a výšková mriežka 50 m
- `photos/` – náhľady fotiek, autori a licencie v `photos/credits.json`

## Zdroje a licencie
- Mapové dáta © OpenStreetMap contributors, ODbL
- Reliéf: Terrain Tiles (Mapzen / AWS Open Data; zdroje SRTM, ETOPO1 a ďalšie)
- Fotky: Wikimedia Commons, autori a licencie (CC BY, CC BY-SA, CC0, public domain) v `photos/credits.json` a v aplikácii pri každej fotke
