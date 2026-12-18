// Everything the frontend asks the backend for. Each call fails soft: on a static host
// without the API (or offline) the app keeps working with what it was built with.
import { API } from './config';
import { LANGS } from './content/i18n';
import { POI_RAW } from './content/places';
import { HEROES } from './content/heroes';
import { TSTORY } from './content/history';

type Override = { kind: 'place' | 'hero' | 'history'; key: string; field: string; lang: string; value: string };
export type Board = { code: string; name: string; scores: { nick: string; score: number }[] };

async function call<T>(path: string, init?: RequestInit, timeoutMs = 4000): Promise<T | null> {
  try {
    const res = await fetch(path, { ...init, signal: AbortSignal.timeout(timeoutMs), headers: { 'Content-Type': 'application/json' } });
    if (!res.ok || !(res.headers.get('Content-Type') ?? '').includes('json')) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/** Replace bundled texts with corrections saved in the database. Must run before the engine starts. */
export async function applyContentOverrides() {
  const rows = await call<Override[]>(`${API}/content/overrides`, undefined, 1500);
  if (!Array.isArray(rows)) return 0;
  let applied = 0;
  for (const r of rows) {
    const li = LANGS.indexOf(r.lang);
    if (li < 0) continue;
    let texts: unknown;
    if (r.kind === 'place') {
      const p = POI_RAW.find((q) => String(q[0]) === r.key);
      texts = p && (r.field === 'name' ? p[3] : r.field === 'desc' ? p[4] : undefined);
    } else {
      const table = (r.kind === 'hero' ? HEROES : TSTORY) as unknown as Record<string, unknown>[];
      texts = table[Number(r.key)]?.[r.field];
    }
    if (Array.isArray(texts) && typeof texts[li] === 'string') { texts[li] = r.value; applied++; }
  }
  return applied;
}

export const createClass = (name: string) =>
  call<{ code: string; name: string }>(`${API}/classes`, { method: 'POST', body: JSON.stringify({ name }) });

export const loadBoard = (code: string, grade: string) =>
  call<Board>(`${API}/classes/${encodeURIComponent(code)}?game=challenge&grade=${grade}`);

export const sendScore = (code: string, nick: string, grade: string, score: number) =>
  call<{ saved: boolean }>(`${API}/classes/${encodeURIComponent(code)}/scores`, {
    method: 'POST', body: JSON.stringify({ nick, game: 'challenge', grade, score }),
  });
