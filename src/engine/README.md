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
   Done so far: time / season / weather bar, language and grade switches, the whole
   diary, the place card, search, the class leaderboard, and the three games (heroes
   album and guessing game, history flight, map challenge): the engine runs the game
   and publishes what to show, React draws it. Still in the engine: quiz, lessons and
   the other school tools, the tool buttons, the view buttons, the mobile diary button.
3. **Engine parts** (terrain, towns, tiles, labels, audio, learning modes) become
   modules that receive what they need instead of sharing one closure.

Rules while this is in progress:

- `bridge.ts` is the only link between React and the engine: state snapshot, actions,
  and events (`bridge.emit` / `bridge.on`, e.g. a finished game).
- Keep three.js at r128 until the engine is split; upgrading is a separate step.
- `bridge.connect()` runs at the end of engine start-up, so its reader may use anything.
- After each move, load the build and check the browser console is clean. Restart
  `vite preview` after every build: it serves the assets it started with.
