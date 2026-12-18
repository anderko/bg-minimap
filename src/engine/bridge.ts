// The one place where the React UI and the map engine meet.
// The engine publishes a small snapshot of its state and a set of actions;
// components read the snapshot with useEngine() and call the actions.

export type Lang = 'en' | 'bg' | 'cs' | 'sk' | 'de';
export type Season = 'jaro' | 'leto' | 'podzim' | 'zima';
export type Weather = 'jasno' | 'oblacno' | 'mlha' | 'dest' | 'snih';

export interface EngineState {
  ready: boolean;
  lang: Lang;
  season: Season;
  weather: Weather;
  /** Hour of the day, 0–24 in quarter-hour steps. */
  time: number;
}

export interface EngineActions {
  setTime(hour: number): void;
  setSeason(season: Season): void;
  setWeather(weather: Weather): void;
}

type Reader = () => Omit<EngineState, 'ready'>;

let state: EngineState = { ready: false, lang: 'en', season: 'leto', weather: 'jasno', time: 15 };
let read: Reader | null = null;
const listeners = new Set<() => void>();
const idle: EngineActions = { setTime() {}, setSeason() {}, setWeather() {} };

export const bridge = {
  actions: idle,

  /** Called once by the engine when its state and functions exist. */
  connect(reader: Reader, actions: EngineActions) {
    read = reader;
    bridge.actions = actions;
    bridge.notify();
  },

  /** Called by the engine after anything in the snapshot may have changed. Cheap when nothing did. */
  notify() {
    if (!read) return;
    const next = { ready: true, ...read() };
    const keys = Object.keys(next) as (keyof EngineState)[];
    if (keys.every((k) => next[k] === state[k])) return;
    state = next;
    listeners.forEach((l) => l());
  },

  getState: () => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },
};
