import { useMemo } from 'react';
import { createPortal } from 'react-dom';
import { bridge, type DiaryTab } from '../engine/bridge';
import { LANGS, TXT } from '../content/i18n';
import { GROUPS, POI_RAW, RANKS } from '../content/places';
import { DiarySections } from './DiarySections';
import { useEngine } from './useEngine';

const TABS: Record<DiaryTab, string[]> = {
  p: ['Places', 'Места', 'Místa', 'Miesta', 'Orte'],
  q: ['Quests', 'Мисии', 'Úkoly', 'Úlohy', 'Aufgaben'],
  m: ['Map', 'Карта', 'Mapa', 'Mapa', 'Karte'],
};
const OVERVIEW = ['Whole Bulgaria from above', 'Цяла България отгоре', 'Celé Bulharsko shora', 'Celé Bulharsko zhora', 'Ganz Bulgarien von oben'];
const PLACES = POI_RAW.map(([id, , , names]) => ({ id, names }));
const TOTAL = PLACES.length;

const el = (id: string) => document.getElementById(id)!;

/**
 * Travel diary: header with rank and progress, the three tabs and the list of places.
 * It renders into the elements of the old markup so that the stylesheet keeps working.
 */
export function Diary() {
  const s = useEngine();
  const li = LANGS.indexOf(s.lang);
  const t = TXT[s.lang];
  const visited = useMemo(() => new Set(s.visited ? s.visited.split(',').map(Number) : []), [s.visited]);
  const open = useMemo(() => new Set(s.openGroups ? s.openGroups.split(',').map(Number) : []), [s.openGroups]);
  const n = visited.size;
  const rank = t.ranks[RANKS.filter((r) => n >= r).length - 1];

  const groups = useMemo(
    () => GROUPS.map((g) => {
      const places = PLACES.filter((p) => g.ids(p.id));
      if (g.sort) places.sort((a, b) => a.names[li].localeCompare(b.names[li]));
      return { name: g.name[li], places };
    }),
    [li],
  );

  return (
    <>
      {createPortal(
        <>
          <div className="dh">
            <h2>{t.diary}</h2>
            <button id="dcol" className="ib" aria-expanded={!s.diaryCollapsed} aria-label={t.col} title={t.col}
              onClick={bridge.actions.toggleDiaryCollapsed}>▾</button>
            <button className="ib" aria-label={t.hide} title={t.hide} onClick={bridge.actions.hideDiary}>×</button>
          </div>
          <div className="rank"><span>{t.rank}: <b>{rank}</b></span><span>{n} / {TOTAL}</span></div>
          <div className="bar"><i style={{ width: `${(n / TOTAL) * 100}%` }} /></div>
        </>,
        el('dhead'),
      )}
      {createPortal(
        (Object.keys(TABS) as DiaryTab[]).map((k) => (
          <button key={k} role="tab" aria-selected={s.diaryTab === k} onClick={() => bridge.actions.setDiaryTab(k)}>
            {TABS[k][li]}{k === 'q' && s.quests.items.length ? ` ${s.quests.done}/${s.quests.items.length}` : ''}
          </button>
        )),
        el('dtabs'),
      )}
      {createPortal(
        <>
          <button className="ovw" onClick={bridge.actions.flyOverview}>🗺️ <span>{OVERVIEW[li]}</span></button>
          {groups.map((g, gi) => {
            const isOpen = open.has(gi);
            return (
              <details key={gi} open={isOpen}
                onToggle={(e) => { if (e.currentTarget.open !== isOpen) bridge.actions.setGroupOpen(gi, e.currentTarget.open); }}>
                <summary><span>{g.name}</span><span>{g.places.filter((p) => visited.has(p.id)).length} / {g.places.length}</span></summary>
                <ul>
                  {g.places.map((p) => (
                    <li key={p.id}>
                      <button className={visited.has(p.id) ? 'on' : ''} onClick={() => bridge.actions.selectPlace(p.id)}>
                        <span className="dot">{p.id}</span><span>{p.names[li]}{visited.has(p.id) ? ' ✓' : ''}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </>,
        el('list'),
      )}
      {createPortal(<DiarySections />, el('dsections'))}
    </>
  );
}
