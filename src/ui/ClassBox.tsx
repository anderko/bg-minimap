import { useCallback, useEffect, useState } from 'react';
import { bridge } from '../engine/bridge';
import { LANGS } from '../content/i18n';
import { createClass, loadBoard, sendScore, type Board } from '../api';
import { useEngine } from './useEngine';

// [en, bg, cs, sk, de]
const T = {
  title: ['Class leaderboard', 'Класация на класа', 'Žebříček třídy', 'Rebríček triedy', 'Klassen-Rangliste'],
  code: ['Class code', 'Код на класа', 'Kód třídy', 'Kód triedy', 'Klassencode'],
  nick: ['Nickname', 'Прякор', 'Přezdívka', 'Prezývka', 'Spitzname'],
  nickHint: ['Use a nickname, not your real name.', 'Използвай прякор, не истинското си име.', 'Použij přezdívku, ne své skutečné jméno.', 'Použi prezývku, nie svoje skutočné meno.', 'Nimm einen Spitznamen, nicht deinen echten Namen.'],
  join: ['Join', 'Влез', 'Připojit', 'Pripojiť', 'Beitreten'],
  teacher: ['I am a teacher: create a class', 'Учител съм: създай клас', 'Jsem učitel: vytvořit třídu', 'Som učiteľ: vytvoriť triedu', 'Ich bin Lehrkraft: Klasse anlegen'],
  className: ['Class name', 'Име на класа', 'Název třídy', 'Názov triedy', 'Name der Klasse'],
  create: ['Create', 'Създай', 'Vytvořit', 'Vytvoriť', 'Anlegen'],
  leave: ['Leave class', 'Напусни класа', 'Opustit třídu', 'Opustiť triedu', 'Klasse verlassen'],
  empty: ['No results yet. Play the Map challenge!', 'Още няма резултати. Изиграй Предизвикателството!', 'Zatím žádné výsledky. Zahraj si Mapovou výzvu!', 'Zatiaľ žiadne výsledky. Zahraj si Mapovú výzvu!', 'Noch keine Ergebnisse. Spiel die Karten-Challenge!'],
  notFound: ['No class with this code.', 'Няма клас с този код.', 'Třída s tímto kódem neexistuje.', 'Trieda s týmto kódom neexistuje.', 'Keine Klasse mit diesem Code.'],
  offline: ['The leaderboard is not available right now.', 'Класацията не е достъпна в момента.', 'Žebříček teď není dostupný.', 'Rebríček teraz nie je dostupný.', 'Die Rangliste ist gerade nicht verfügbar.'],
};

type Membership = { code: string; nick: string };
const KEY = 'bg3d-class';
const stored = (): Membership | null => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } };

/** Join a class with a code and nickname; Map challenge results then go to the class leaderboard. */
export function ClassBox() {
  const { lang, grade } = useEngine();
  const li = LANGS.indexOf(lang);
  const [open, setOpen] = useState(false);
  const [member, setMember] = useState<Membership | null>(stored);
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState('');
  const [code, setCode] = useState('');
  const [nick, setNick] = useState('');
  const [className, setClassName] = useState('');

  const refresh = useCallback(async (m: Membership | null) => {
    if (!m) return;
    const b = await loadBoard(m.code, grade);
    setBoard(b);
    setError(b ? '' : T.offline[li]);
  }, [grade, li]);

  useEffect(() => { if (open) void refresh(member); }, [open, member, refresh]);

  // A finished Map challenge is sent to the class, then the board is reloaded.
  useEffect(() => bridge.on('score', async (e) => {
    if (!member || e.game !== 'challenge') return;
    await sendScore(member.code, member.nick, e.grade, e.score);
    void refresh(member);
  }), [member, refresh]);

  const join = async (c: string, n: string) => {
    const m = { code: c.trim().toUpperCase(), nick: n.trim().slice(0, 20) };
    if (!m.code || !m.nick) return;
    const b = await loadBoard(m.code, grade);
    if (!b) { setError(T.notFound[li]); return; }
    localStorage.setItem(KEY, JSON.stringify(m));
    setMember(m); setBoard(b); setError('');
  };

  const create = async () => {
    const made = await createClass(className);
    if (!made) { setError(T.offline[li]); return; }
    setCode(made.code); setError('');
  };

  const leave = () => { localStorage.removeItem(KEY); setMember(null); setBoard(null); };

  return (
    <div className="classbox">
      <button className="cb-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>👥 {T.title[li]}</span>{member && <b>{member.code}</b>}
      </button>
      {open && !member && (
        <form className="cb-body" onSubmit={(e) => { e.preventDefault(); void join(code, nick); }}>
          <label>{T.code[li]}<input value={code} onChange={(e) => setCode(e.target.value)} maxLength={6} autoCapitalize="characters" autoComplete="off" /></label>
          <label>{T.nick[li]}<input value={nick} onChange={(e) => setNick(e.target.value)} maxLength={20} autoComplete="off" /></label>
          <small>{T.nickHint[li]}</small>
          <button className="btn" type="submit">{T.join[li]}</button>
          <details>
            <summary>{T.teacher[li]}</summary>
            <label>{T.className[li]}<input value={className} onChange={(e) => setClassName(e.target.value)} maxLength={40} /></label>
            <button className="btn ghost" type="button" onClick={() => void create()}>{T.create[li]}</button>
          </details>
          {error && <p role="alert">{error}</p>}
        </form>
      )}
      {open && member && (
        <div className="cb-body">
          {board && <strong>{board.name}</strong>}
          {board && board.scores.length === 0 && <p>{T.empty[li]}</p>}
          {board && board.scores.length > 0 && (
            <ol>
              {board.scores.map((s) => (
                <li key={s.nick} className={s.nick === member.nick ? 'me' : ''}><span>{s.nick}</span><b>{s.score}</b></li>
              ))}
            </ol>
          )}
          {error && <p role="alert">{error}</p>}
          <button className="btn ghost" onClick={leave}>{T.leave[li]}</button>
        </div>
      )}
    </div>
  );
}
