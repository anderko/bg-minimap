/* ---------- bunkers, military sites, mines and abandoned places of the whole country (tiles/extras.json) ---------- */
import { TILES } from '../config';
import { bridge } from './bridge';
import { THREE } from './three.js';

// [en, bg, cs, sk, de]
const CAT = {
  bu: { color: '#5b6b4f', icon: '<path d="M4 18v-5a8 8 0 0 1 16 0v5z"/><path d="M9 14h6"/>',
    name: ['Bunkers', 'Бункери', 'Bunkry', 'Bunkre', 'Bunker'], one: ['Bunker', 'Бункер', 'Bunkr', 'Bunker', 'Bunker'],
    fact: ['Concrete bunkers from the Second World War still stand along the Black Sea coast. Many bunkers near the southern border are younger, from the Cold War, and some hold the turrets of old tanks.', 'По Черноморието още стоят бетонни бункери от Втората световна война. Много от бункерите край южната граница са по-нови, от Студената война, а в някои има куполи на стари танкове.', 'Na pobřeží Černého moře dodnes stojí betonové bunkry z druhé světové války. Mnoho bunkrů u jižní hranice je mladších, ze studené války, a v některých jsou věže starých tanků.', 'Na pobreží Čierneho mora dodnes stoja betónové bunkre z druhej svetovej vojny. Veľa bunkrov pri južnej hranici je mladších, zo studenej vojny, a v niektorých sú veže starých tankov.', 'An der Schwarzmeerküste stehen noch Betonbunker aus dem Zweiten Weltkrieg. Viele Bunker an der Südgrenze sind jünger, aus dem Kalten Krieg, und in manchen stecken Türme alter Panzer.'] },
  mi: { color: '#3d5a80', icon: '<path d="M12 3l8 4v5c0 5-3.5 8-8 9-4.5-1-8-4-8-9V7z"/>',
    name: ['Military sites', 'Военни обекти', 'Vojenské objekty', 'Vojenské objekty', 'Militärgelände'], one: ['Military site', 'Военен обект', 'Vojenský objekt', 'Vojenský objekt', 'Militärgelände'],
    fact: ['The map shows military areas as they are drawn in OpenStreetMap, both those in use and former ones. Areas in use are closed to visitors.', 'Картата показва военните райони така, както са нанесени в OpenStreetMap – действащи и бивши. Действащите са затворени за посетители.', 'Mapa ukazuje vojenské prostory tak, jak jsou zakreslené v OpenStreetMap, používané i bývalé. Používané jsou pro návštěvníky uzavřené.', 'Mapa ukazuje vojenské priestory tak, ako sú zakreslené v OpenStreetMap, používané aj bývalé. Používané sú pre návštevníkov uzavreté.', 'Die Karte zeigt Militärgelände so, wie sie in OpenStreetMap eingezeichnet sind, genutzte und ehemalige. Genutzte Gelände sind für Besucher gesperrt.'] },
  mn: { color: '#b8860b', icon: '<path d="M5 20l7-12 7 12z"/><path d="M10 20v-4h4v4"/>',
    name: ['Mines', 'Мини', 'Doly', 'Bane', 'Bergwerke'], one: ['Mine', 'Мина', 'Důl', 'Baňa', 'Bergwerk'],
    fact: ['People have mined gold in these lands since the time of the Thracians. Old tunnels and shafts can collapse, so they are only for looking at from outside.', 'По тези земи се добива злато още от времето на траките. Старите галерии и шахти могат да се срутят, затова се гледат само отвън.', 'Zlato se v těchto krajích těží už od dob Thráků. Staré štoly a šachty se mohou zřítit, proto se na ně díváme jen zvenku.', 'Zlato sa v týchto krajoch ťaží už od čias Trákov. Staré štôlne a šachty sa môžu zrútiť, preto sa na ne pozeráme len zvonku.', 'In dieser Gegend wird seit der Zeit der Thraker Gold abgebaut. Alte Stollen und Schächte können einstürzen, man schaut sie nur von außen an.'] },
  ab: { color: '#7a6a5c', icon: '<path d="M4 20V10l5-4 4 3 3-2 4 3v10z"/><path d="M9 20v-5M15 14l2 2"/>',
    name: ['Abandoned places', 'Изоставени места', 'Opuštěná místa', 'Opustené miesta', 'Verlassene Orte'], one: ['Abandoned place', 'Изоставено място', 'Opuštěné místo', 'Opustené miesto', 'Verlassener Ort'],
    fact: ['Many Bulgarian villages have lost their people: the young moved to towns or abroad. Empty houses can be dangerous, so do not go inside.', 'Много български села са останали без жители: младите са заминали за градовете или в чужбина. Празните къщи може да са опасни, затова не влизай вътре.', 'Mnoho bulharských vesnic přišlo o obyvatele: mladí odešli do měst nebo do ciziny. Prázdné domy mohou být nebezpečné, proto do nich nevstupuj.', 'Veľa bulharských dedín prišlo o obyvateľov: mladí odišli do miest alebo do cudziny. Prázdne domy môžu byť nebezpečné, preto do nich nevstupuj.', 'Viele bulgarische Dörfer haben ihre Bewohner verloren: Die Jungen zogen in die Städte oder ins Ausland. Leere Häuser können gefährlich sein, geh nicht hinein.'] },
};
const KIND = {
  pillbox: ['Pillbox', 'Огнева точка', 'Pevnůstka', 'Pevnôstka', 'Schartenstand'], gun_emplacement: ['Gun emplacement', 'Оръдейна позиция', 'Dělové postavení', 'Delové postavenie', 'Geschützstellung'],
  barracks: ['Barracks', 'Казарма', 'Kasárna', 'Kasárne', 'Kaserne'], airfield: ['Military airfield', 'Военно летище', 'Vojenské letiště', 'Vojenské letisko', 'Militärflugplatz'], base: ['Military base', 'Военна база', 'Vojenská základna', 'Vojenská základňa', 'Militärbasis'], naval_base: ['Naval base', 'Военноморска база', 'Námořní základna', 'Námorná základňa', 'Marinebasis'], range: ['Firing range', 'Стрелбище', 'Střelnice', 'Strelnica', 'Schießplatz'], training_area: ['Training area', 'Полигон', 'Výcvikový prostor', 'Výcvikový priestor', 'Übungsplatz'],
  adit: ['Mine tunnel', 'Минна галерия', 'Štola', 'Štôlňa', 'Stollen'], mineshaft: ['Mine shaft', 'Минна шахта', 'Šachta', 'Šachta', 'Schacht'], quarry: ['Open-pit mine', 'Открит рудник', 'Povrchový důl', 'Povrchová baňa', 'Tagebau'],
  village: ['Village without residents', 'Село без жители', 'Vesnice bez obyvatel', 'Dedina bez obyvateľov', 'Dorf ohne Einwohner'], hamlet: ['Abandoned hamlet', 'Изоставена махала', 'Opuštěná osada', 'Opustená osada', 'Verlassener Weiler'], building: ['Abandoned building', 'Изоставена сграда', 'Opuštěná budova', 'Opustená budova', 'Verlassenes Gebäude'],
};
const ORE = { gold: ['gold', 'злато', 'zlato', 'zlato', 'Gold'], silver: ['silver', 'сребро', 'stříbro', 'striebro', 'Silber'], copper: ['copper', 'мед', 'měď', 'meď', 'Kupfer'], lead: ['lead', 'олово', 'olovo', 'olovo', 'Blei'], zinc: ['zinc', 'цинк', 'zinek', 'zinok', 'Zink'], iron: ['iron', 'желязо', 'železo', 'železo', 'Eisen'], iron_ore: ['iron', 'желязо', 'železo', 'železo', 'Eisen'], coal: ['coal', 'въглища', 'uhlí', 'uhlie', 'Kohle'], lignite: ['lignite', 'лигнит', 'lignit', 'lignit', 'Braunkohle'], uranium: ['uranium', 'уран', 'uran', 'urán', 'Uran'], manganese: ['manganese', 'манган', 'mangan', 'mangán', 'Mangan'] };
const OLD = ['no longer used', 'вече не се използва', 'už se nepoužívá', 'už sa nepoužíva', 'nicht mehr genutzt'];
const BUILT = ['built', 'построен', 'postaveno', 'postavené', 'gebaut'];
const SRC = ['Marked this way in OpenStreetMap; the map does not know more about it.', 'Така е отбелязано в OpenStreetMap; картата не знае повече за него.', 'Takto je to označeno v OpenStreetMap; mapa o tom víc neví.', 'Takto je to označené v OpenStreetMap; mapa o tom viac nevie.', 'So in OpenStreetMap eingetragen; mehr weiß die Karte darüber nicht.'];

const SHOW = 60, RANGE = 1800, CELL = 1000; // at most 60 markers, within 18 km of the point looked at

/** @param {import('./context').EngineContext} E engine state and functions shared between the engine's modules */
export function installExtras(E) {
  const { $, st, HOOKS, CATS, CATC, ICON, camera, controls } = E;
  const L = () => E.LI();
  for (const c in CAT) { CATS[c] = CAT[c].name; CATC[c] = CAT[c].color; ICON[c] = CAT[c].icon; if (st.layers[c] === undefined) st.layers[c] = 1; }
  const items = [], grid = new Map(), count = {};
  const kindName = (q) => { const [k, res] = q.kind.split(':'); const base = (KIND[k] || CAT[q.c].one)[L()]; return res && ORE[res] ? `${base} (${ORE[res][L()]})` : base; };
  const title = (q) => (q.name ? E.bgName(q.name, q.nameEn) : kindName(q));
  HOOKS.extraLayers = () => Object.keys(CAT).filter((c) => count[c]).map((c) => ({ c, icon: E.icon(c), label: `${CAT[c].name[L()]} (${count[c]})`, on: !!st.layers[c] }));

  const open = (q) => {
    // the card's Fly button and a change of language come back here
    E.cur = { go: () => E.flyTo({ x: q.x, z: q.z, y: E.H(q.x, q.z) + 2, sight: true }), again: () => open(q) };
    E.showCard({ name: title(q), sub: [CAT[q.c].one[L()], q.old ? OLD[L()] : '', q.date ? `${BUILT[L()]} ${q.date}` : ''].filter(Boolean).join(' · '),
      desc: (q.name ? kindName(q) + '. ' : '') + SRC[L()], info: E.visitorInfo(q.x, q.z, q.c, false), facts: [CAT[q.c].fact[L()]], photo: null });
  };

  fetch(TILES + 'extras.json').then((r) => (r.ok ? r.json() : [])).then((rows) => {
    rows.forEach(([x, z, c, name, nameEn, kind, date, old]) => { if (!CAT[c]) return; const q = { x, z, c, name, nameEn, kind: kind || '', date, old: !!old, el: null, y: 0 }; items.push(q); count[c] = (count[c] || 0) + 1;
      const k = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); (grid.get(k) || grid.set(k, []).get(k)).push(q); });
    E.renderLayers();
  }).catch(() => {});

  // Markers exist only for the nearest items; the set is refreshed twice a second, positions every frame.
  let shown = [], tk = 1, lang = -1; const v = new THREE.Vector3();
  const hide = (q) => { if (q.el) q.el.style.display = 'none'; };
  const pick = () => { const t = controls.target, near = []; if (camera.position.y - t.y < 6000) { const cx = Math.floor(t.x / CELL), cz = Math.floor(t.z / CELL), n = Math.ceil(RANGE / CELL);
      for (let a = cx - n; a <= cx + n; a++) for (let b = cz - n; b <= cz + n; b++) (grid.get(a + ',' + b) || []).forEach((q) => { if (!st.layers[q.c]) return; q.d = Math.hypot(q.x - t.x, q.z - t.z); if (q.d < RANGE) near.push(q); }); }
    near.sort((a, b) => a.d - b.d); const next = near.slice(0, SHOW), keep = new Set(next); shown.forEach((q) => { if (!keep.has(q)) hide(q); }); shown = next;
    shown.forEach((q) => { if (!q.el) { const b = document.createElement('button'); b.className = 'sg'; b.innerHTML = E.icon(q.c) + '<span></span>'; b.onclick = (e) => { e.stopPropagation(); open(q); }; $('sights').appendChild(b); q.el = b; q.lang = -1; }
      if (q.lang !== L()) { q.el.lastChild.textContent = title(q); q.lang = L(); } q.y = E.H(q.x, q.z) + 3; }); };
  const s0 = window._sndStep; window._sndStep = (dt) => { if (s0) s0(dt); if (!items.length) return; tk += dt; if (lang !== L()) { lang = L(); E.renderLayers(); tk = 1; } if (tk > .5) { tk = 0; pick(); }
    const W = innerWidth, Hh = innerHeight, cp = camera.position;
    shown.forEach((q) => { v.set(q.x, q.y, q.z).project(camera); const vis = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05; q.el.style.display = vis ? 'flex' : 'none';
      if (vis) { q.el.style.transform = `translate(${(v.x * .5 + .5) * W - 11}px, ${(-v.y * .5 + .5) * Hh - 11}px)`; q.el.lastChild.style.display = Math.hypot(q.x - cp.x, q.y - cp.y, q.z - cp.z) < 700 ? '' : 'none'; } }); };
  bridge.notify();
}
