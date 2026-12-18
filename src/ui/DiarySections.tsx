import { bridge } from '../engine/bridge';
import { LANGS, LT, TXT } from '../content/i18n';
import { useEngine } from './useEngine';

// Icons are markup from the engine's own icon set.
const Icon = ({ html }: { html: string }) => <span style={{ display: 'contents' }} dangerouslySetInnerHTML={{ __html: html }} />;

/** The diary's Quests tab (quests, quiz button) and Map tab (timeline, layers, borders), plus the reset button. */
export function DiarySections() {
  const s = useEngine();
  const li = LANGS.indexOf(s.lang);
  const t = TXT[s.lang];
  const { items, done } = s.quests;
  return (
    <>
      <details id="qsec" open>
        <summary><span>{LT.quests[li]}</span><span>{done}/{items.length}</span></summary>
        <button className="btn" style={{ width: '100%', margin: '2px 0 10px' }} onClick={bridge.actions.askQuiz}>{LT.ask[li]}</button>
        <ul id="qlist">
          {items.map((q) => (
            <li key={q.name} className={q.done ? 'done' : ''}>
              <Icon html={q.icon} />
              <div><b>{q.name}</b><em>{q.desc}</em><div className="pb"><i style={{ width: `${(q.value / q.goal) * 100}%` }} /></div></div>
              <span>{q.value}/{q.goal}</span>
            </li>
          ))}
        </ul>
      </details>
      <details id="tlsec" open>
        <summary><span id="tlttl">{LT.tl[li]}</span></summary>
        <input id="era" type="range" min={0} max={5} step={1} value={s.era} aria-labelledby="tlttl"
          onChange={(e) => bridge.actions.setEra(+e.target.value)} />
        <div id="eralab">{LT.eras[li][s.era]}</div>
        <p id="eratxt">{LT.eraTxt[li][s.era] || ''}</p>
      </details>
      <details id="layers" open>
        <summary><span>{t.layers}</span></summary>
        <div id="lchips">
          {s.layers.map((l) => (
            <button key={l.c} aria-pressed={l.on} onClick={() => bridge.actions.toggleLayer(l.c)}><Icon html={l.icon} /><span>{l.label}</span></button>
          ))}
        </div>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', minHeight: 36, padding: 4, fontWeight: 700, cursor: 'pointer' }}>
          <input type="checkbox" checked={s.borders} style={{ width: 18, height: 18 }} onChange={(e) => bridge.actions.setBorders(e.target.checked)} />
          <span>{s.bordersLabel}</span>
        </label>
      </details>
      <button id="reset" className="btn ghost" style={{ marginTop: 10 }} onClick={bridge.actions.resetDiary}>{t.reset}</button>
    </>
  );
}
