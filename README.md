# Bulgaria 3D

Interactive 3D map of Bulgaria in the browser (three.js r128, no build step): detailed Plovdiv and Rodopi municipality, Plovdiv and Stara Zagora provinces, mountain resorts, big cities, and every town and village of the country. Formerly called Rodopi 3D.

Live: https://anderko.github.io/bg-minimap/

## Run

Serve the folder with any static server (for example `python3 -m http.server`) and open `index.html`. The data files are fetched relative to the page.

## What is on the map

- **Rodopi municipality and Plovdiv**: real OpenStreetMap buildings, roads, rivers and land use for every village; Plovdiv is simplified.
- **Stara Zagora province**: terrain, main roads, rivers, reservoirs, 218 settlements; real buildings for the towns (loaded when you fly close).
- **Plovdiv province**: terrain, roads, rivers and 190+ settlements around the main map (Karlovo, Sopot, Kalofer, Hisarya, Asenovgrad...); Asenovgrad with real buildings.
- **Bulgaria base layer**: coarse terrain of the whole country (1 km grid), motorways and main roads, big rivers, the Black Sea, 540 towns and 2,000 m peaks, national and EuroVelo cycle routes.
- **Resorts**: Pamporovo, Chepelare, Bansko, Borovets, Dobrinishte with pistes, lifts, skiers, hikers and night lighting.
- **Life**: traffic, pedestrians, herds and wild animals, boats, surfers and swimmers, weather, seasons, day and night.

## Features

- Live detail from OpenStreetMap: when the page is allowed to fetch from the internet (for example on GitHub Pages), real buildings, streets and named places load for any town or village in the country as you zoom in
- City centres of Sofia, Varna, Burgas and Veliko Tarnovo with real buildings and landmark models, loaded on demand
- Optional ambient sound synthesised in the browser (wind, water, birds, crickets, church bells, gulls, sheep bells) and stars at night; sounds follow the season
- Optional folk-style music composed on the fly for the folklore region under the camera (Rhodopes, Thrace, Shopluk, Pirin, Dobrudzha, Northern Bulgaria, Strandzha), varied by season
- For primary-school children: “Heroes of Bulgaria” – 16 collectible cards on the map (Levski, Botev, Vazov, Paisiy, Tsar Simeon, Rayna Knyaginya, Dr Grigorov, Valya Balkanska and others) with an album, a guessing game and sharing; and “History in 60 seconds”, a flight through ten moments from the Varna gold to the Unification of 1885
- Travel diary with places in five languages (EN, BG, CS, SK, DE), photos, "Did you know?" facts and visitor tips
- Search, layers (churches, schools, ruins, restaurants, wineries...), hiking trails with elevation profiles
- Kids / Students modes, quests with badges, area-specific quiz, timeline that changes the world by era
- School tools: ruler with terrain profile, lessons with a shareable code, story mode, archaeology dig, timeline ordering
- Ground mode (walk, bike, car) and a guided tour

## Data files

| File | Content |
| --- | --- |
| `osm-rodopi.json`, `dem.json`, `poi.json`, `schools.json`, `more.json` | Main map: OSM data, terrain grid, points of interest, schools, trails and food |
| `province-sz.json`, `province-plovdiv.json` | Provinces: terrain, roads, rivers, settlements |
| `bulgaria.json` | Country base layer: terrain, main roads, rivers, towns, cycle routes |
| `bg-villages.json` | Every town, village and hamlet of Bulgaria (name, type, population) for labels, house clusters and search |
| `towns.json`, `towns/*.json` | Town manifest and per-town detail, loaded on demand |
| `pamporovo.json`, `resorts.json`, `resorts/*.json` | Resorts |
| `photos/` | Photos with credits in `photos/credits.json` |

## Sources and licences

- Map data © OpenStreetMap contributors, ODbL
- Terrain: Terrain Tiles (Mapzen, AWS Open Data)
- Photos: Wikimedia Commons, credits and licences in `photos/credits.json`
- Music: real recordings are streamed, unmodified, from the Free Music Archive: NY Bulgarian Women’s Choir “Yasna Voices”, live at the 2014 Golden Festival (WFMU), CC BY-NC-ND 3.0. Tracks, region mapping and source links are in `music/manifest.json`. A file placed in `music/` can be listed there too. If no recording can be played, the map falls back to generated music.
- Detail tiles: `tools/make_tiles.py` cuts a Geofabrik OpenStreetMap extract of Bulgaria into 2.4 km tiles; `.github/workflows/deploy.yml` builds them and publishes the site to the `gh-pages` branch. Where pre-built tiles are missing the map asks public OpenStreetMap servers instead.
