import { bridge } from '../engine/bridge';
import { CT, HT, TS_ } from '../content/games';
import { HEROES } from '../content/heroes';
import { HCRED, TSTORY } from '../content/history';
import { LANGS } from '../content/i18n';
import { useEngine } from './useEngine';

const STORY_PHOTOS = ['gold', 'thr', 'pliska', 'preslav', 'tarnovo', 'rila', 'paisiy', 'kopr', 'shipka', 'unif'] as const;
const stars = (n: number) => '⭐'.repeat(n) + '☆'.repeat(3 - n);
const useLang = () => LANGS.indexOf(useEngine().lang);

/** The three game buttons in the main panel. */
export function GameButtons() {
  const s = useEngine();
  const li = LANGS.indexOf(s.lang);
  const g = bridge.actions.games;
  const got = s.heroesGot ? s.heroesGot.split(',').length : 0;
  return (
    <>
      <button id="hchal" onClick={() => g.chalStart()}><span>🎯 {CT.ttl[li]}</span><b>{s.chalBest ? `${CT.best[li]} ${s.chalBest}` : ''}</b></button>
      <button id="hbtnW" onClick={() => g.heroAlbum()}><span>🦸 {HT.ttl[li]}</span><b>{got}/{HEROES.length}</b></button>
      <button id="hstory" onClick={() => g.storyStart()}><span>⚡ {TS_.ttl[li]}</span></button>
    </>
  );
}

function HeroPanel() {
  const { hero: v, heroesGot } = useEngine();
  const li = useLang();
  if (!v) return null;
  const g = bridge.actions.games;
  const got = new Set(heroesGot ? heroesGot.split(',').map(Number) : []);
  const count = `${got.size}/${HEROES.length}`;
  const closeBtn = <button className="g" onClick={() => g.heroClose()}>{HT.close[li]}</button>;
  const wow = (i: number) => <p><span className="ww">{HT.wow[li]}</span>{HEROES[i].w[li]}</p>;

  if (v.view === 'album') {
    return (
      <section id="hero" aria-live="polite">
        <h3>🦸 {HT.ttl[li]}</h3>
        <div className="tg">{count} · {HT.sub[li]}</div>
        <div className="grid">
          {HEROES.map((h, i) => (
            <button key={i} className={got.has(i) ? '' : 'no'} title={got.has(i) ? h.n[li] : '?'} onClick={() => g.heroPick(i)}>{got.has(i) ? h.e : '❓'}</button>
          ))}
        </div>
        <div className="rw">
          <button onClick={() => g.heroGame()}>{HT.game[li]}</button>
          <button className="g" onClick={() => g.heroShare()}>🔗 {HT.share[li]}</button>
          {closeBtn}
        </div>
      </section>
    );
  }
  const h = HEROES[v.i];
  if (v.view === 'card') {
    const next = v.next;
    return (
      <section id="hero" aria-live="polite">
        <div className="av">{h.e}</div>
        <h3>{h.n[li]}</h3>
        <div className="tg">{h.t[li]}</div>
        {wow(v.i)}
        {v.fresh && <div className="tg">⭐ {HT.got[li]} {count}</div>}
        {got.size === HEROES.length && <p style={{ textAlign: 'center', fontWeight: 800 }}>{HT.all[li]}</p>}
        <div className="rw">
          {next >= 0 && <button onClick={() => g.heroFly(next)}>{HT.next[li]}</button>}
          <button className="g" onClick={() => g.heroAlbum()}>🦸 {count}</button>
          {closeBtn}
        </div>
      </section>
    );
  }
  if (v.view === 'quiz') {
    return (
      <section id="hero" aria-live="polite">
        <div className="av">❓</div>
        <h3>{HT.who[li]}</h3>
        <div className="tg">{h.t[li]}</div>
        <div className="opt">{v.options.map((k) => <button key={k} onClick={() => g.heroAnswer(k)}>{HEROES[k].n[li]}</button>)}</div>
        <div className="rw">{closeBtn}</div>
      </section>
    );
  }
  return (
    <section id="hero" aria-live="polite">
      <div className="av">{h.e}</div>
      <h3>{v.ok ? HT.yes[li] : `${HT.no[li]} ${h.n[li]}`}</h3>
      {wow(v.i)}
      <div className="rw">
        <button onClick={() => g.heroGame()}>{HT.game[li]}</button>
        <button className="g" onClick={() => g.heroFly(v.i)}>{HT.fly[li]}</button>
        {closeBtn}
      </div>
    </section>
  );
}

function StoryPanel() {
  const { story: v } = useEngine();
  const li = useLang();
  if (!v) return null;
  const g = bridge.actions.games;
  if ('end' in v) {
    return (
      <section id="tstory">
        <h3>🏁 {TS_.ttl[li]}</h3>
        <p>{TS_.end[li]}</p>
        <div className="rw"><button onClick={() => g.storyStart()}>↻</button><button className="m" onClick={() => g.storyHeroes()}>🦸 {HT.ttl[li]}</button></div>
      </section>
    );
  }
  const q = TSTORY[v.i];
  const photo = HCRED[STORY_PHOTOS[v.i]];
  return (
    <section id="tstory">
      {/* the engine moves on after 7 s; the bar of the current moment fills by a CSS animation of the same length */}
      <div className="pg">{TSTORY.map((_, k) => <i key={`${k}-${v.i}`} className={k < v.i ? 'd' : k === v.i ? 'a' : ''}><b /></i>)}</div>
      {photo && (
        <figure key={v.i}>
          <img src={photo.f} alt="" referrerPolicy="no-referrer" onError={(e) => e.currentTarget.parentElement?.remove()} />
          <figcaption>{photo.a} · {photo.l} · Wikimedia Commons</figcaption>
        </figure>
      )}
      <h3><span className="yr">{q.y[li]}</span>{q.e} {q.h[li]}</h3>
      <p>{q.p[li]}</p>
      <div className="rw">
        <button onClick={() => g.storyGo(-1)}>‹</button>
        <button onClick={() => g.storyGo(1)}>›</button>
        <button className="m" onClick={() => g.storyEnd()}>{HT.close[li]}</button>
      </div>
    </section>
  );
}

function ChallengePanel() {
  const { chal: v } = useEngine();
  const li = useLang();
  if (!v) return null;
  const g = bridge.actions.games;
  if (v.view === 'ask') {
    return (
      <section id="chal" aria-live="polite">
        <div className="rd">🎯 {CT.ttl[li]} · {CT.round[li]} {v.round}/5 · {v.score}</div>
        <h3>{CT.ask[li].replace('{n}', v.name)}</h3>
        <div className="rw"><button className="m" onClick={() => g.chalEnd()}>{HT.close[li]}</button></div>
      </section>
    );
  }
  if (v.view === 'answer') {
    return (
      <section id="chal" aria-live="polite">
        <div className="rd">🎯 {CT.round[li]} {v.round}/5 · {v.score}</div>
        <h3>{v.hit ? CT.hit[li] : CT.km[li].replace('{k}', v.km)} <span className="st">{stars(v.stars)}</span> +{v.pts}</h3>
        {v.fact && <p>{v.fact}</p>}
        <div className="rw"><button onClick={() => g.chalEnd()}>{HT.close[li]}</button><button className="m" onClick={() => g.chalNext()}>{CT.next[li]}</button></div>
      </section>
    );
  }
  return (
    <section id="chal" aria-live="polite">
      <h3>🏁 {CT.end[li]}: {v.score}/500 <span className="st">{stars(v.stars)}</span></h3>
      <p>{CT.best[li]}: {v.best}</p>
      <div className="rw">
        <button onClick={() => g.chalStart()}>↻ {CT.again[li]}</button>
        <button onClick={() => g.chalShare()}>🔗 {CT.share[li]}</button>
        <button className="m" onClick={() => g.chalEnd()}>{HT.close[li]}</button>
      </div>
    </section>
  );
}

/** Panels of the three games. The engine runs the games and says what to show. */
export function Games() {
  return <><HeroPanel /><StoryPanel /><ChallengePanel /></>;
}
