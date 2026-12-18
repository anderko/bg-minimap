import { useEffect, useState } from 'react';
import { bridge } from '../engine/bridge';
import { LANGS, LT, TXT } from '../content/i18n';
import { useEngine } from './useEngine';

/** One quiz question with its options. The engine shows and hides the panel. */
export function Quiz() {
  const { quiz, lang } = useEngine();
  const li = LANGS.indexOf(lang);
  const [picked, setPicked] = useState<number | null>(null);
  useEffect(() => setPicked(null), [quiz]);
  if (!quiz) return null;
  const pick = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    if (i === quiz.answer) bridge.actions.quizCorrect();
  };
  return (
    <>
      <b>{LT.quiz[li]}</b>
      <p>{quiz.q}</p>
      <div id="qzo">
        {quiz.options.map((o, i) => (
          <button key={i} className={picked === null ? '' : i === quiz.answer ? 'ok' : i === picked ? 'bad' : ''} onClick={() => pick(i)}>{o}</button>
        ))}
      </div>
      <p id="qzr">{picked === null ? '' : picked === quiz.answer ? LT.ok[li] : LT.no[li] + quiz.options[quiz.answer]}</p>
      <button className="btn ghost" onClick={bridge.actions.closeQuiz}>{TXT[lang].close}</button>
    </>
  );
}
