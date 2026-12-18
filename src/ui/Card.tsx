import { useEffect, useState } from 'react';
import { bridge } from '../engine/bridge';
import { TXT } from '../content/i18n';
import { useEngine } from './useEngine';

/** The card of the selected place or point of interest. The engine shows and hides the panel itself. */
export function Card() {
  const { card, lang } = useEngine();
  const [fact, setFact] = useState(0);
  useEffect(() => setFact(0), [card]);
  if (!card) return null;
  const t = TXT[lang];
  const text = card.facts[fact % Math.max(1, card.facts.length)];
  return (
    <>
      {card.photo && <img id="cimg" src={card.photo.src} alt={card.photo.alt} />}
      <h3 id="cname">{card.name}</h3>
      <div className="bg">{card.sub}</div>
      <p>{card.desc}</p>
      {/* Rows are assembled by the engine from bundled texts and computed numbers, never from user input. */}
      <div id="cinfo" dangerouslySetInnerHTML={{ __html: card.info.join('') }} />
      {card.facts.length > 0 && (
        <div id="dyk">
          <b>{card.factTitle}</b>
          <span>{text}</span>
          {card.facts.length > 1 && (
            <button id="dykn" className="btn ghost" onClick={() => setFact((i) => (i + 1) % card.facts.length)}>{card.more}</button>
          )}
        </div>
      )}
      {card.photo && <a id="ccred" href={card.photo.href} target="_blank" rel="noopener">{card.photo.credit}</a>}
      <div className="row">
        <button className="btn" onClick={bridge.actions.flyToCard}>{t.fly}</button>
        <button className="btn ghost" onClick={bridge.actions.closeCard}>{t.close}</button>
      </div>
    </>
  );
}
