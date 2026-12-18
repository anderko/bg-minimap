import { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { API } from '../config';
import { HEROES } from '../content/heroes';
import { TSTORY } from '../content/history';
import { LANGS } from '../content/i18n';
import { POI_RAW } from '../content/places';
import './admin.css';

type Kind = 'place' | 'hero' | 'history';
type Override = { kind: Kind; key: string; field: string; lang: string; value: string };
type Item = { key: string; title: string; fields: { field: string; label: string; texts: string[] }[] };

const KINDS: { kind: Kind; label: string }[] = [
  { kind: 'hero', label: 'Heroes' },
  { kind: 'history', label: 'History moments' },
  { kind: 'place', label: 'Diary places' },
];
const LANG_NAMES: Record<string, string> = { en: 'English', bg: 'Български', cs: 'Čeština', sk: 'Slovenčina', de: 'Deutsch' };

// The same tables the map is built from; a correction replaces one text in one language.
const ITEMS: Record<Kind, Item[]> = {
  place: POI_RAW.map(([id, , , names, descs]) => ({ key: String(id), title: `${id}. ${names[0]}`, fields: [{ field: 'name', label: 'Name', texts: names }, { field: 'desc', label: 'Description', texts: descs }] })),
  hero: HEROES.map((h, i) => ({ key: String(i), title: `${i + 1}. ${h.n[0]}`, fields: [{ field: 'n', label: 'Name', texts: h.n }, { field: 't', label: 'Title', texts: h.t }, { field: 'w', label: 'Text', texts: h.w }] })),
  history: TSTORY.map((m, i) => ({ key: String(i), title: `${i + 1}. ${m.y[0]} – ${m.h[0]}`, fields: [{ field: 'y', label: 'Year', texts: m.y }, { field: 'h', label: 'Title', texts: m.h }, { field: 'p', label: 'Text', texts: m.p }] })),
};
const id = (o: Pick<Override, 'kind' | 'key' | 'field' | 'lang'>) => `${o.kind}/${o.key}/${o.field}/${o.lang}`;

function Field(props: { original: string; saved: string | undefined; label: string; onSave(value: string | null): Promise<boolean> }) {
  const [text, setText] = useState(props.saved ?? props.original);
  const [state, setState] = useState<'' | 'saving' | 'saved' | 'failed'>('');
  useEffect(() => { setText(props.saved ?? props.original); setState(''); }, [props.saved, props.original]);
  const changed = text.trim() !== (props.saved ?? props.original);
  const send = async (value: string | null) => { setState('saving'); setState((await props.onSave(value)) ? 'saved' : 'failed'); };
  return (
    <div className="ad-field">
      <label>
        <span>{props.label}{props.saved !== undefined && <em> corrected</em>}</span>
        <textarea value={text} rows={Math.min(8, Math.max(2, Math.ceil(text.length / 70)))} onChange={(e) => { setText(e.target.value); setState(''); }} />
      </label>
      {props.saved !== undefined && <p className="ad-orig">Original: {props.original}</p>}
      <div className="ad-row">
        <button disabled={!changed || !text.trim() || state === 'saving'} onClick={() => void send(text.trim())}>Save</button>
        {props.saved !== undefined && <button className="ghost" disabled={state === 'saving'} onClick={() => void send(null)}>Restore original</button>}
        <span role="status">{state === 'saved' ? 'Saved. Visitors see it within a minute.' : state === 'failed' ? 'Not saved. Check the access key.' : ''}</span>
      </div>
    </div>
  );
}

function Admin() {
  const [token, setToken] = useState(() => sessionStorage.getItem('bg3d-admin') ?? '');
  const [kind, setKind] = useState<Kind>('hero');
  const [lang, setLang] = useState('bg');
  const [key, setKey] = useState('0');
  const [filter, setFilter] = useState('');
  const [overrides, setOverrides] = useState<Map<string, string> | null>(null);
  const [error, setError] = useState('');
  const li = LANGS.indexOf(lang);

  const load = async () => {
    try {
      const res = await fetch(`${API}/content/overrides`, { cache: 'no-store' });
      const rows = (await res.json()) as Override[];
      setOverrides(new Map(rows.map((r) => [id(r), r.value])));
      setError('');
    } catch {
      setError('The corrections could not be loaded. Is the API running?');
    }
  };
  useEffect(() => { void load(); }, []);
  useEffect(() => { sessionStorage.setItem('bg3d-admin', token); }, [token]);

  const items = ITEMS[kind];
  const shown = useMemo(() => items.filter((it) => it.title.toLowerCase().includes(filter.toLowerCase())), [items, filter]);
  const item = items.find((it) => it.key === key) ?? items[0];
  const corrected = (it: Item) => !!overrides && it.fields.some((f) => LANGS.some((l) => overrides.has(id({ kind, key: it.key, field: f.field, lang: l }))));

  const save = async (field: string, value: string | null) => {
    const res = await fetch(`${API}/content/overrides`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ kind, key: item.key, field, lang, value }),
    }).catch(() => null);
    if (!res?.ok) return false;
    await load();
    return true;
  };

  return (
    <main className="ad">
      <header>
        <h1>Bulgaria 3D – text corrections</h1>
        <label>Access key <input type="password" value={token} autoComplete="off" onChange={(e) => setToken(e.target.value)} /></label>
        <a href="./">Open the map</a>
      </header>
      {error && <p role="alert">{error}</p>}
      <div className="ad-cols">
        <nav>
          <div className="ad-tabs">{KINDS.map((k) => <button key={k.kind} aria-pressed={k.kind === kind} onClick={() => { setKind(k.kind); setKey(ITEMS[k.kind][0].key); setFilter(''); }}>{k.label}</button>)}</div>
          <input type="search" placeholder="Filter…" aria-label="Filter the list" value={filter} onChange={(e) => setFilter(e.target.value)} />
          <ul>{shown.map((it) => <li key={it.key}><button aria-current={it.key === item.key} onClick={() => setKey(it.key)}>{it.title}{corrected(it) && <em> ●</em>}</button></li>)}</ul>
        </nav>
        <section>
          <div className="ad-tabs">{LANGS.map((l) => <button key={l} aria-pressed={l === lang} onClick={() => setLang(l)}>{LANG_NAMES[l]}</button>)}</div>
          <h2>{item.title}</h2>
          {item.fields.map((f) => (
            <Field key={`${kind}/${item.key}/${f.field}/${lang}`} label={f.label} original={f.texts[li]}
              saved={overrides?.get(id({ kind, key: item.key, field: f.field, lang }))} onSave={(v) => save(f.field, v)} />
          ))}
          <p className="ad-note">A correction changes one text in one language. The other languages keep their own text until you correct them too.</p>
        </section>
      </div>
    </main>
  );
}

export function mountAdmin() {
  document.title = 'Bulgaria 3D – text corrections';
  document.getElementById('app')?.remove();
  createRoot(document.getElementById('ui-root')!).render(<Admin />);
}
