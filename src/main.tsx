import './styles/base.css';
import './styles/panels.css';
import { startEngine } from './engine/legacy.js';

startEngine().catch((e) => {
  console.error(e);
  const el = document.getElementById('load');
  if (el) el.textContent = 'The map could not start. Try reloading the page.';
});
