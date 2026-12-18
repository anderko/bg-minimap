// The one place where the React UI and the map engine meet.
// The engine publishes a small snapshot of its state and a set of actions;
// components read the snapshot with useEngine() and call the actions.

export type Lang = 'en' | 'bg' | 'cs' | 'sk' | 'de';
export type Season = 'jaro' | 'leto' | 'podzim' | 'zima';
export type Grade = 'all' | 'g1' | 'g2' | 'g3';
export type DiaryTab = 'p' | 'q' | 'm';
export type Weather = 'jasno' | 'oblacno' | 'mlha' | 'dest' | 'snih';

/** What the place card shows. A new object is published every time a place is selected. */
export interface CardData {
  name: string;
  /** Second line: the name in the other script, or the category. */
  sub: string;
  desc: string;
  /** Visitor information rows as HTML built by the engine from its own texts and numbers. */
  info: string[];
  factTitle: string;
  /** "Did you know?" texts; the first belongs to the place, the rest to its region. */
  facts: string[];
  more: string;
  photo: { src: string; alt: string; credit: string; href: string } | null;
}

export interface Quest { icon: string; name: string; desc: string; value: number; goal: number; done: boolean }
/** A category of points of interest that can be shown or hidden on the map. */
export interface Layer { c: string; icon: string; label: string; on: boolean }

/** Heroes of Bulgaria panel. i is an index into HEROES. */
export type HeroView =
  | { view: 'album' }
  | { view: 'card'; i: number; fresh: boolean; /** next uncollected hero, or -1 */ next: number }
  | { view: 'quiz'; i: number; options: number[] }
  | { view: 'answer'; i: number; ok: boolean };
/** History in 60 seconds: a moment (index into TSTORY) or the closing screen. */
export type StoryView = { i: number } | { end: true };
/** Map challenge: five rounds, then the result. */
export type ChallengeView =
  | { view: 'ask'; round: number; score: number; name: string }
  | { view: 'answer'; round: number; score: number; hit: boolean; km: string; stars: number; pts: number; fact: string }
  | { view: 'end'; score: number; best: number; stars: number };

export interface GameActions {
  heroAlbum(): void;
  /** From the album: open the card if collected, otherwise fly to the hero. */
  heroPick(i: number): void;
  heroGame(): void;
  heroAnswer(i: number): void;
  heroFly(i: number): void;
  heroClose(): void;
  heroShare(): void;
  storyStart(): void;
  storyGo(delta: number): void;
  storyEnd(): void;
  storyHeroes(): void;
  chalStart(): void;
  chalNext(): void;
  chalEnd(): void;
  chalShare(): void;
}

export interface SearchResult {
  /** Icon markup comes from the engine's own icon set. */
  hits: { label: string; sub: string; icon: string }[];
  /** Text to show when there are no hits. */
  none: string;
}

export interface EngineState {
  ready: boolean;
  lang: Lang;
  /** School grade band: all, 1–4, 5–7, 8–12. */
  grade: Grade;
  season: Season;
  weather: Weather;
  /** Hour of the day, 0–24 in quarter-hour steps. */
  time: number;
  /** Ids of collected diary places, ascending, comma-separated ('' when none). */
  visited: string;
  diaryTab: DiaryTab;
  /** Indexes of open diary groups, comma-separated. */
  openGroups: string;
  diaryCollapsed: boolean;
  /** Quests for the current grade; a new object whenever progress changes. */
  quests: { items: Quest[]; done: number };
  layers: Layer[];
  /** Timeline position: 0 = today, 1–5 = historical eras. */
  era: number;
  borders: boolean;
  bordersLabel: string;
  card: CardData | null;
  /** The current quiz question; answer is the index of the right option. */
  quiz: { q: string; options: string[]; answer: number } | null;
  /** School tools available in the main panel, and the one that is open. */
  tools: { k: string; icon: string; label: string }[];
  activeTool: string | null;
  hero: HeroView | null;
  story: StoryView | null;
  chal: ChallengeView | null;
  /** Indexes of collected heroes, comma-separated. */
  heroesGot: string;
  /** Best Map challenge score for the current grade. */
  chalBest: number;
  searchPlaceholder: string;
}

export interface EngineActions {
  setTime(hour: number): void;
  setSeason(season: Season): void;
  setWeather(weather: Weather): void;
  setLang(lang: Lang): void;
  setGrade(grade: Grade): void;
  /** Open a diary place's card and fly to it. */
  selectPlace(id: number): void;
  setDiaryTab(tab: DiaryTab): void;
  /** Opening a group closes the others. */
  setGroupOpen(index: number, open: boolean): void;
  flyOverview(): void;
  toggleDiaryCollapsed(): void;
  hideDiary(): void;
  games: GameActions;
  askQuiz(): void;
  /** A quiz question was answered correctly (counts towards a quest). */
  quizCorrect(): void;
  closeQuiz(): void;
  /** Open a school tool, or close it when it is the open one. */
  toggleTool(k: string): void;
  setEra(era: number): void;
  toggleLayer(category: string): void;
  setBorders(on: boolean): void;
  resetDiary(): void;
  closeCard(): void;
  /** Fly to the place the card is showing. */
  flyToCard(): void;
  /** Hits for a query, or null when it is too short. Valid until the next search. */
  search(text: string): SearchResult | null;
  /** Go to hit number i of the last search. */
  pickHit(i: number): void;
}

/** Things that happen in the engine and that the UI or the API may care about. */
export interface EngineEvents {
  /** A game was finished. */
  score: { game: 'challenge'; grade: Grade; score: number };
}

type Reader = () => Omit<EngineState, 'ready'>;

let state: EngineState = {
  ready: false, lang: 'en', grade: 'all', season: 'leto', weather: 'jasno', time: 15,
  visited: '', diaryTab: 'p', openGroups: '0', diaryCollapsed: false, quests: { items: [], done: 0 }, layers: [], era: 0, borders: true, bordersLabel: '', card: null, quiz: null, tools: [], activeTool: null, hero: null, story: null, chal: null, heroesGot: '', chalBest: 0, searchPlaceholder: '',
};
let read: Reader | null = null;
const listeners = new Set<() => void>();
const handlers: { [K in keyof EngineEvents]?: Set<(e: EngineEvents[K]) => void> } = {};
const nothing = () => {};
const idleGames = new Proxy({}, { get: () => nothing }) as GameActions;
const idle: EngineActions = {
  games: idleGames,
  setTime: nothing, setSeason: nothing, setWeather: nothing, setLang: nothing, setGrade: nothing, selectPlace: nothing, setDiaryTab: nothing,
  setGroupOpen: nothing, flyOverview: nothing, toggleDiaryCollapsed: nothing, hideDiary: nothing,
  askQuiz: nothing, quizCorrect: nothing, closeQuiz: nothing, toggleTool: nothing, setEra: nothing, toggleLayer: nothing, setBorders: nothing, resetDiary: nothing,
  closeCard: nothing, flyToCard: nothing, search: () => null, pickHit: nothing,
};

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

  /** Called by the engine. */
  emit<K extends keyof EngineEvents>(name: K, event: EngineEvents[K]) {
    handlers[name]?.forEach((h) => h(event));
  },

  /** Listen for an engine event; returns the function that stops listening. */
  on<K extends keyof EngineEvents>(name: K, handler: (e: EngineEvents[K]) => void) {
    const set = (handlers[name] ??= new Set()) as Set<(e: EngineEvents[K]) => void>;
    set.add(handler);
    return () => { set.delete(handler); };
  },

  getState: () => state,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  },
};
