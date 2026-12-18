import { createRoot } from 'react-dom/client';
import './styles/base.css';
import './styles/panels.css';
import './styles/classbox.css';
import './styles/games.css';
import './styles/mobile.css';
import { applyContentOverrides } from './api';
import { startEngine } from './engine/legacy.js';
import { Card } from './ui/Card';
import { ClassBox } from './ui/ClassBox';
import { ControlBar } from './ui/ControlBar';
import { Diary } from './ui/Diary';
import { GameButtons, Games } from './ui/Games';
import { Quiz } from './ui/Quiz';
import { Search } from './ui/Search';
import { Tools } from './ui/Tools';
import { Selectors } from './ui/Selectors';

if (/\/admin\/?$/.test(location.pathname)) {
  // The page for correcting texts; loaded only here, so visitors of the map never download it.
  void import('./admin/Admin').then((m) => m.mountAdmin());
} else {
  // Panels are moved to React one at a time; each renders into the element the old markup used,
  // so the stylesheet and the engine's show/hide rules keep working.
  const mount = (id: string, node: React.ReactNode) => createRoot(document.getElementById(id)!).render(node);
  mount('ctl', <ControlBar />);
  mount('selectors', <Selectors />);
  mount('classbox', <ClassBox />);
  mount('card', <Card />);
  mount('srch', <Search />);
  mount('quiz', <Quiz />);
  mount('tools', <Tools />);
  mount('kidrow', <GameButtons />);
  mount('ui-root', <><Diary /><Games /></>);

  // Text corrections from the database have to be in place before the engine reads the content.
  applyContentOverrides()
    .then(startEngine)
    .catch((e) => {
      console.error(e);
      const el = document.getElementById('load');
      if (el) el.textContent = 'The map could not start. Try reloading the page.';
    });
}
