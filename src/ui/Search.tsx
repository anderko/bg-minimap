import { useState } from 'react';
import { bridge, type SearchResult } from '../engine/bridge';
import { useEngine } from './useEngine';

/** Search box of the main panel. The engine owns the index; this is the input and the list of hits. */
export function Search() {
  const { searchPlaceholder } = useEngine();
  const [text, setText] = useState('');
  const [result, setResult] = useState<SearchResult | null>(null);
  const [selected, setSelected] = useState(0);

  const search = (value: string) => { setText(value); setSelected(0); setResult(bridge.actions.search(value)); };
  const close = () => setResult(null);
  const pick = (i: number) => { if (!result?.hits[i]) return; bridge.actions.pickHit(i); setText(''); close(); (document.activeElement as HTMLElement | null)?.blur(); };

  return (
    <>
      <input id="sq" type="search" autoComplete="off" aria-label={searchPlaceholder || 'Search'} placeholder={searchPlaceholder}
        value={text}
        onChange={(e) => search(e.target.value)}
        onBlur={() => setTimeout(close, 200)}
        onKeyDown={(e) => {
          e.stopPropagation(); // the map has its own keyboard shortcuts
          const n = result?.hits.length ?? 0;
          if (e.key === 'Enter') pick(selected);
          else if (e.key === 'Escape') { close(); e.currentTarget.blur(); }
          else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && n) { e.preventDefault(); setSelected((selected + (e.key === 'ArrowDown' ? 1 : -1) + n) % n); }
        }} />
      {result && (
        <div id="sres">
          {result.hits.length === 0 && <div style={{ padding: '8px 10px', opacity: 0.7 }}>{result.none}</div>}
          {result.hits.map((h, i) => (
            <button key={i} className={i === selected ? 'on' : ''} onClick={() => pick(i)}>
              <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: h.icon }} />
              <span>{h.label}</span><small>{h.sub}</small>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
