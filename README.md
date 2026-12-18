# Bulgaria 3D

> **Branch `app-v2`: the map as an app.** React UI, the map engine, and an API on
> Cloudflare Workers (Hono, D1, R2). The public site is still built from `mapa-v1`.
>
> ```sh
> npm install
> npm run db:local     # create the local database tables (once, and after new migrations)
> npm run dev          # frontend + API + local database and bucket
> npm run build        # type-check and build
> ```
>
> - `src/ui/` React panels, `src/engine/` the 3D map (see its README for the split plan),
>   `src/content/` texts and places, `src/api.ts` calls to the backend.
> - `worker/index.ts` the API: text corrections (`/api/content/overrides`), classes and
>   leaderboards (`/api/classes`), and detail tiles from R2 (`/tiles/*`), which are copied
>   from the old site the first time each one is requested.
> - `migrations/` database schema. `cloudflare.config.ts` Worker, database and bucket.
> - `/admin` is a page for correcting texts (heroes, history moments, diary places) in each
>   language; it needs the access key below.
> - To edit texts through the API, set the `ADMIN_TOKEN` secret (locally: copy
>   `.dev.vars.example` to `.dev.vars`).
> - **Mobile apps (Android, iOS)** are the same web app packaged with Capacitor 9, which
>   needs Node 24. Copy `.env.mobile.example` to `.env.mobile` and set the address of the
>   deployed site, then `npm run mobile:sync` (builds `dist-mobile` and copies it into
>   `android/` and `ios/`), then `npm run mobile:android` (Android Studio) or
>   `npm run mobile:ios` (Xcode, on a Mac). The app id is `com.anderko.bulgaria3d` in
>   `capacitor.config.ts`; decide on it before the first store release, it cannot change later.
> - First deploy: create the D1 database, put its id in `cloudflare.config.ts` and the `db:*`
>   scripts, run `npm run db:remote`, then `npm run deploy`. R2 must be enabled on the account.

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
- Borders and names of all provinces and municipalities (from OpenStreetMap, built together with the detail tiles; can be switched off in the diary's Map tab)
- Every town and village can be collected by flying to it; names show from further away with decluttering; towns and villages of neighbouring countries inside the map rectangle are fetched by `tools/fetch_abroad.py`
- Zoomed in, the map challenge asks for the villages around the current view
- School grade selector (all, 1–4, 5–7, 8–12) that adapts tools, text size and question difficulty
- Map challenge: a place is named and the player taps where it is on the map; points by distance, five rounds, best score per grade, shareable result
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
- Music: a real recording is streamed, unmodified, from the Free Music Archive: Cherven Traktor, “Live at 2018 Golden Festival” (WFMU), CC BY-NC-ND 4.0 – a Bulgarian folk band with gaida, kaval, gadulka, tambura and tapan. Source link and licence are in `music/manifest.json`; further recordings can be listed there per folklore region. Where the recording cannot be played (for example inside the Claude artifact) there is no music.
- Detail tiles: `tools/make_tiles.py` cuts a Geofabrik OpenStreetMap extract of Bulgaria into 2.4 km tiles; `.github/workflows/deploy.yml` builds them and publishes the site to the `gh-pages` branch. Where pre-built tiles are missing the map asks public OpenStreetMap servers instead.
