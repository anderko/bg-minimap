import { createRoot } from 'react-dom/client';
import './styles/base.css';
import './styles/panels.css';
import { startEngine } from './engine/legacy.js';
import { ControlBar } from './ui/ControlBar';
import { Diary } from './ui/Diary';
import { Selectors } from './ui/Selectors';

// Panels are moved to React one at a time; each renders into the element the old markup used,
// so the stylesheet and the engine's show/hide rules keep working.
createRoot(document.getElementById('ctl')!).render(<ControlBar />);
createRoot(document.getElementById('selectors')!).render(<Selectors />);
createRoot(document.getElementById('ui-root')!).render(<Diary />);

startEngine().catch((e) => {
  console.error(e);
  const el = document.getElementById('load');
  if (el) el.textContent = 'The map could not start. Try reloading the page.';
});
