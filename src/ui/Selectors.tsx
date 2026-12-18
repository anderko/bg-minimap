import { bridge, type Grade, type Lang } from '../engine/bridge';
import { LANGS, LT } from '../content/i18n';
import { useEngine } from './useEngine';

const GRADES: Grade[] = ['all', 'g1', 'g2', 'g3'];
const GRADE_LABEL = ['School grade', 'Клас', 'Ročník', 'Ročník', 'Klassenstufe'];

/** Language and school-grade switches in the main panel. */
export function Selectors() {
  const { lang, grade } = useEngine();
  const li = LANGS.indexOf(lang);
  const gradeNames = [LT.mode[li][0], '1–4', '5–7', '8–12'];
  return (
    <>
      <div className="seg lang" id="lang" role="group" aria-label="Language">
        {(LANGS as Lang[]).map((l) => (
          <button key={l} data-v={l} aria-pressed={l === lang} onClick={() => bridge.actions.setLang(l)}>
            {l.toUpperCase()}
          </button>
        ))}
      </div>
      <div className="seg lang" id="mode" role="group" aria-label={GRADE_LABEL[li]} title={GRADE_LABEL[li]}>
        {GRADES.map((g, i) => (
          <button key={g} data-v={g} aria-pressed={g === grade} onClick={() => bridge.actions.setGrade(g)}>
            {gradeNames[i]}
          </button>
        ))}
      </div>
    </>
  );
}
