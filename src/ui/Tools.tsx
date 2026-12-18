import { bridge } from '../engine/bridge';
import { useEngine } from './useEngine';

/** Buttons of the school tools (ruler, lesson, story, dig, timeline, walk, tour, trails). */
export function Tools() {
  const { tools, activeTool } = useEngine();
  return (
    <>
      {tools.map((t) => (
        <button key={t.k} data-k={t.k} title={t.label} aria-pressed={activeTool === t.k} onClick={() => bridge.actions.toggleTool(t.k)}>
          <i>{t.icon}</i><span>{t.label}</span>
        </button>
      ))}
    </>
  );
}
