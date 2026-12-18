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
   setters) over the engine's shared variables, defined in `legacy.js`.
   Done: `sound.js`, `tiles.js` (live detail tiles), `share.js` (view links),
   `games.js`, `borders.js`. Next candidates, in order of how cleanly they separate:
   school tools, ground mode and tour, Pamporovo, Chirpan, province builders, then
   the core (terrain, city, villages, labels, loop).

   The move is done by `tools/refactor/extract.cjs`, which uses scope analysis to find
   what a section reads from the engine, rewrites references to reassigned variables as
   `E.name`, and refuses when something declared in the section is used outside it.
   `tools/refactor/free.cjs` only reports a section's dependencies. Both need
   `acorn` and `eslint-scope` (`npm i --no-save acorn eslint-scope`).

Rules while this is in progress:

- `bridge.ts` is the only link between React and the engine: state snapshot, actions,
  and events (`bridge.emit` / `bridge.on`, e.g. a finished game).
- Keep three.js at r128 until the engine is split; upgrading is a separate step.
- `bridge.connect()` runs at the end of engine start-up, so its reader may use anything.
- After each move, load the build and check the browser console is clean. Restart
  `vite preview` after every build: it serves the assets it started with.
