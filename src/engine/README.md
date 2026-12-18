# Map engine

`legacy.js` is the map as it was in the single-file version: one function, about
2,700 lines, three.js r128. It runs unchanged so that the app keeps working while
it is taken apart.

How it is being split:

1. **Content** (texts, places, heroes, history, quests) lives in `src/content/`.
   Done. These tables will later come from the API.
2. **UI panels** move to React in `src/ui/`, one at a time. A panel renders into
   the element the old markup used, reads engine state with `useEngine()` and
   calls `bridge.actions`. The engine must not touch that panel's DOM any more.
   Done so far: every panel except the three listed below. For games and the quiz
   the engine keeps the logic and publishes what to show; React draws it.
   Still drawn by the engine: the school tools' own panel (`#edu`: ruler, lessons,
   story, dig, timeline order, walk, tour, trails), the view buttons (`#nav`), and
   the markers on the map (labels, hero stars, challenge pins), which move every frame.
3. **Engine parts** become modules. A section of `legacy.js` moves to its own file as
   `installX(E)`, where `E` is the engine context: an object of getters (and a few
   setters) over the engine's shared variables, defined at the top of `startEngine()`.
   What a section declares and the rest of the engine uses comes back as an object of
   accessors (`const tools = installTools(E)`, then `tools.renderTools()`).

   Done (20 modules): `city.js`, `villages.js`, `osm.js` (Plovdiv and the Rodopi
   villages), `animals.js`, `life.js` (traffic, people, birds, clouds), `conditions.js`
   (season, light, weather), `modes.js` (grades, quests), `places.js` (cards, search
   index, flights, collecting), `navigation.js`, `loop.js`, `pamporovo.js`,
   `chirpan.js` (detailed towns), `province.js`, `tools.js`, `ground.js`, `sound.js`,
   `tiles.js`, `share.js`, `games.js`, `borders.js`.
   Left in `legacy.js` (about 620 lines): loading the data files, state and settings,
   terrain and the scene, UI glue (language, diary data, layers), the country layer
   with all settlements, and the wiring that installs the modules.

   Module handles (`let city, villages, …`) are declared at the top of `startEngine()`
   and set where each module is installed. Code that runs before a module exists must
   check the handle, as `applyLang()` does for `modes` and `places`.

   The move is done by `tools/refactor/extract.cjs <legacy.js> <name> <first line>
   <last line>`. It uses scope analysis to find what the section reads from the engine,
   adds missing names to `E`, rewrites references to reassigned variables as `E.name`,
   and rewrites outside uses of the section's own declarations. `free.cjs` only reports
   a section's dependencies. Both need `acorn` and `eslint-scope`
   (`npm i --no-save acorn eslint-scope`).

Rules while this is in progress:

- `bridge.ts` is the only link between React and the engine: state snapshot, actions,
  and events (`bridge.emit` / `bridge.on`, e.g. a finished game).
- Keep three.js at r128 until the engine is split; upgrading is a separate step.
- `bridge.connect()` runs at the end of engine start-up, so its reader may use anything.
- After each move, load the build and check the browser console is clean. Restart
  `vite preview` after every build: it serves the assets it started with.
