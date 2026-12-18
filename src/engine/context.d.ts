/**
 * The object the engine hands to its modules (see `const E` in legacy.js): shared state such as
 * `st`, `camera`, `controls`, `scene`, the terrain height function `H`, and functions such as
 * `flyTo` or `save`. Properties are getters over the engine's variables; a few have setters
 * (for example `flight`). Typed loosely until the engine itself is TypeScript.
 */
export type EngineContext = Record<string, any>;
