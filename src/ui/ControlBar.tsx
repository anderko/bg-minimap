import { bridge, type Season, type Weather } from '../engine/bridge';
import { TXT } from '../content/i18n';
import { useEngine } from './useEngine';

const SEASONS: Season[] = ['jaro', 'leto', 'podzim', 'zima'];
const WEATHER: Weather[] = ['jasno', 'oblacno', 'mlha', 'dest', 'snih'];

const clock = (t: number) =>
  `${String(Math.floor(t) % 24).padStart(2, '0')}:${String(Math.round((t % 1) * 60)).padStart(2, '0')}`;

function Segmented<T extends string>(props: { values: T[]; labels: string[]; value: T; label: string; onPick(v: T): void }) {
  return (
    <div className="seg" role="group" aria-label={props.label}>
      {props.values.map((v, i) => (
        <button key={v} aria-pressed={v === props.value} onClick={() => props.onPick(v)}>
          {props.labels[i]}
        </button>
      ))}
    </div>
  );
}

/** Time of day, season and weather. Rendered into the existing #ctl panel. */
export function ControlBar() {
  const { lang, time, season, weather } = useEngine();
  const t = TXT[lang];
  return (
    <>
      <div className="grp">
        <label htmlFor="time">{t.time}</label>
        <input id="time" type="range" min={0} max={24} step={0.25} value={time}
          onChange={(e) => bridge.actions.setTime(+e.target.value)} />
        <span id="tlab">{clock(time)}</span>
      </div>
      <div className="grp">
        <span>{t.season}</span>
        <Segmented values={SEASONS} labels={t.seasons} value={season} label={t.season} onPick={bridge.actions.setSeason} />
      </div>
      <div className="grp">
        <span>{t.weather}</span>
        <Segmented values={WEATHER} labels={t.wx} value={weather} label={t.weather} onPick={bridge.actions.setWeather} />
      </div>
    </>
  );
}
