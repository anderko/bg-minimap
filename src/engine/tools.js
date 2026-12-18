/* ---------- school tools: ruler with terrain profile, lessons for teachers, history story, archaeology dig, timeline order ---------- */
import { ARTE, EVENTS, QUESTS, STORY } from '../content/learning';
import { EDT } from '../content/i18n';
import { PCAT } from '../content/places';
import { THREE } from './three.js';
import { bridge } from './bridge';

/** @param {import('./context').EngineContext} E engine state and functions shared between the engine's modules */
export function installTools(E) {
 const { $, H, HOOKS, LI, POI, SG, VEX, applyEra, bgName, camera, controls, flyTo, norm, renderQuests, save, scene, shuffle, st } = E;

const ET = (k) => (EDT[k] || [k])[LI()];



st.edu = st.edu || { dig: 0, story: 0, ruler: 0 }; st.lessons = st.lessons || [];
QUESTS.push(['dig', 'ru', ['all', 'kids', 'students'], [['Archaeologist','Find artefacts at 2 digs'],['Археолог','Открий находки на 2 разкопки'],['Archeolog','Najdi nálezy na 2 vykopávkách'],['Archeológ','Nájdi nálezy na 2 vykopávkach'],['Archäologe','Finde Fundstücke bei 2 Grabungen']], 2],
 ['story', 'mu', ['all', 'students'], [['Historian','Follow the whole story of Plovdiv'],['Историк','Проследи цялата история на Пловдив'],['Historik','Projdi celý příběh Plovdivu'],['Historik','Prejdi celý príbeh Plovdivu'],['Historiker','Folge der ganzen Geschichte Plowdiws']], 1],
 ['ruler', 'vp', ['all', 'students'], [['Surveyor','Measure a route longer than 2 km'],['Геодезист','Измери маршрут, по-дълъг от 2 км'],['Zeměměřič','Změř trasu delší než 2 km'],['Geodet','Zmeraj trasu dlhšiu ako 2 km'],['Landvermesser','Miss eine Strecke über 2 km']], 1]);
{ const qp = E.questProg; E.questProg = function(){ const r = qp(); r.dig = st.edu.dig; r.story = st.edu.story; r.ruler = st.edu.ruler; return r; }; }
const realElev = (h) => Math.round(h > 0 ? h/VEX*10 + 160 : h*10 + 160);
/* pick the ground under the pointer by marching along the camera ray */
const _ray = new THREE.Vector3(), _o = new THREE.Vector3();
function pickGround(cx, cy){
 const r = $('gl').getBoundingClientRect(); _ray.set((cx - r.left)/r.width*2 - 1, -(cy - r.top)/r.height*2 + 1, .5).unproject(camera).sub(camera.position).normalize(); _o.copy(camera.position);
 let t = 0, st_ = 2, prev = 0; for (let i = 0; i < 4000; i++) { t += st_; const x = _o.x + _ray.x*t, y = _o.y + _ray.y*t, z = _o.z + _ray.z*t; if (y < H(x, z)) { let a = prev, b = t; for (let k = 0; k < 16; k++) { const m = (a + b)/2, mx = _o.x + _ray.x*m, mz = _o.z + _ray.z*m; if (_o.y + _ray.y*m < H(mx, mz)) b = m; else a = m; } return [_o.x + _ray.x*b, _o.z + _ray.z*b]; } prev = t; st_ = Math.min(30, 2 + t*.01); if (t > 9000) break; }
 return null;
}
let EDU = { tool: null }; const edu = $('edu');
const eduOpen = (html) => { edu.innerHTML = html; edu.hidden = false; };
let eduClose = () => { edu.hidden = true; EDU = { tool: null }; rulerClear(); lessonMarks([]); document.body.classList.remove('picking'); renderTools(); };
function renderTools(){ HOOKS.tools = [['ruler','📏'],['lesson','🎓'],['story','📜'],['dig','⛏'],['order','🕰']].map(([k, icon]) => ({ k, icon, label: ET(k) })); HOOKS.tool = EDU.tool; bridge.notify(); }
function openTool(k){ eduClose(); EDU.tool = k; renderTools(); ({ ruler: rulerOpen, lesson: lessonHome, story: storyOpen, dig: digOpen, order: orderOpen })[k](); }
/* click detection on the map (short tap without dragging) */
{ let d0 = null; $('gl').addEventListener('pointerdown', e => { d0 = [e.clientX, e.clientY, performance.now()]; });
 $('gl').addEventListener('pointerup', e => { if (!d0 || !EDU.tool) return; const moved = Math.hypot(e.clientX - d0[0], e.clientY - d0[1]), dt = performance.now() - d0[2]; d0 = null; if (moved > 6 || dt > 450) return; const g = pickGround(e.clientX, e.clientY); if (!g) return; if (EDU.tool === 'ruler') rulerAdd(g); else if (EDU.tool === 'lesson' && EDU.edit) lessonAdd(g); }); }
/* --- ruler --- */
const rMat = new THREE.LineBasicMaterial({ color: '#f4d35e', depthTest: false, transparent: true }), rDot = new THREE.MeshBasicMaterial({ color: '#1d2b25', depthTest: false });
let rLine = null, rDots = [], RPTS = [];
function rulerClear(){ RPTS = []; if (rLine) { scene.remove(rLine); rLine.geometry.dispose(); rLine = null; } rDots.forEach(d => scene.remove(d)); rDots = []; }
function rulerOpen(){ document.body.classList.add('picking'); rulerRender(); }
function rulerAdd(g){ RPTS.push(g); rulerRender(); }
function rulerRender(){
 if (rLine) { scene.remove(rLine); rLine.geometry.dispose(); rLine = null; } rDots.forEach(d => scene.remove(d)); rDots = [];
 const prof = []; let dist = 0, up = 0, down = 0, maxS = 0;
 const P3 = []; for (let k = 0; k < RPTS.length; k++) { const [x, z] = RPTS[k]; const dot = new THREE.Mesh(new THREE.SphereGeometry(.9, 10, 8), rDot); dot.position.set(x, H(x, z) + .5, z); dot.renderOrder = 10; scene.add(dot); rDots.push(dot);
  if (k === 0) { prof.push([0, realElev(H(x, z))]); continue; } const [px, pz] = RPTS[k-1], L = Math.hypot(x - px, z - pz), n = Math.max(2, Math.ceil(L/3));
  for (let s = 1; s <= n; s++) { const qx = px + (x - px)*s/n, qz = pz + (z - pz)*s/n, e = realElev(H(qx, qz)), d = dist + L*s/n, pe = prof[prof.length-1]; const de = e - pe[1], dd = (d - pe[0])*10; if (de > 0) up += de; else down -= de; if (dd > 0) maxS = Math.max(maxS, Math.abs(de)/dd*100); prof.push([d, e]); }
  dist += L; }
 for (let k = 1; k < RPTS.length; k++) { const [px, pz] = RPTS[k-1], [x, z] = RPTS[k], L = Math.hypot(x - px, z - pz), n = Math.max(2, Math.ceil(L/2)); for (let s = 0; s <= n; s++) { const qx = px + (x - px)*s/n, qz = pz + (z - pz)*s/n; P3.push(new THREE.Vector3(qx, H(qx, qz) + .6, qz)); } }
 if (P3.length > 1) { rLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(P3), rMat); rLine.renderOrder = 9; scene.add(rLine); }
 const km = dist*10/1000; if (km > 2 && !st.edu.ruler) { st.edu.ruler = 1; save(); renderQuests(); }
 let svg = ''; if (prof.length > 1) { const W = 300, Hh = 90, e0 = Math.min(...prof.map(p => p[1])), e1 = Math.max(...prof.map(p => p[1])), rng = Math.max(10, e1 - e0), X = (d) => d/dist*W, Y = (e) => Hh - 6 - (e - e0)/rng*(Hh - 16);
  svg = `<svg viewBox="0 0 ${W} ${Hh}" class="prof"><polygon points="0,${Hh} ${prof.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ')} ${W},${Hh}" fill="#f4d35e" fill-opacity=".35"/><polyline points="${prof.map(p => X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ')}" fill="none" stroke="#f4d35e" stroke-width="2"/><text x="4" y="12">${e1} m</text><text x="4" y="${Hh - 2}">${e0} m</text><text x="${W - 4}" y="${Hh - 2}" text-anchor="end">${km.toFixed(2)} km</text></svg>`; }
 const st0 = prof.length ? prof[0][1] : '–', st1 = prof.length ? prof[prof.length-1][1] : '–';
 eduOpen(`<h3>📏 ${ET('ruler')}</h3><p class="eh">${ET('rhint')}</p><div class="estat"><span>${ET('dist')}<b>${km.toFixed(2)} km</b></span><span>${ET('up')}<b>${Math.round(up)} m</b></span><span>${ET('down')}<b>${Math.round(down)} m</b></span><span>${ET('slope')}<b>${Math.round(maxS)} %</b></span><span>${ET('from')}<b>${st0} m</b></span><span>${ET('to')}<b>${st1} m</b></span></div>${svg}<div class="row"><button class="btn ghost" id="eundo">${ET('undo')}</button><button class="btn ghost" id="eclr">${ET('clear')}</button><button class="btn" id="ex">${ET('close')}</button></div>`);
 $('eundo').onclick = () => { RPTS.pop(); rulerRender(); }; $('eclr').onclick = () => { RPTS = []; rulerRender(); }; $('ex').onclick = eduClose;
}
/* --- lessons: teacher builds a route with tasks, students open it with a code --- */
let lMarks = [];
function lessonMarks(stops){ lMarks.forEach(m => m.el.remove()); lMarks = stops.map((s, i) => { const el = document.createElement('div'); el.className = 'lmark'; el.textContent = i + 1; $('labels').appendChild(el); return { el, x: s.x, z: s.z, y: H(s.x, s.z) + 2 }; }); }
window._eduStep = () => { if (!lMarks.length) return; const W = innerWidth, Hh = innerHeight; lMarks.forEach(m => { E.v.set(m.x, m.y, m.z).project(camera); const vis = E.v.z < 1 && Math.abs(E.v.x) < 1.05 && Math.abs(E.v.y) < 1.05; m.el.style.display = vis ? 'flex' : 'none'; if (vis) m.el.style.transform = `translate(${(E.v.x*.5+.5)*W}px, ${(-E.v.y*.5+.5)*Hh}px) translate(-50%,-100%)`; }); };
const enc = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/=+$/, ''), dec = (s) => JSON.parse(decodeURIComponent(escape(atob(s.trim().replace(/\s+/g, '')))));
const escH = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function lessonHome(){
 const mine = st.lessons.map((l, i) => `<li><button class="lnk" data-i="${i}">🎓 ${escH(l.t || '–')} (${l.s.length})</button></li>`).join('');
 eduOpen(`<h3>🎓 ${ET('lesson')}</h3><div class="row"><button class="btn" id="lnew">${ET('lnew')}</button></div><p class="eh">${ET('paste')}</p><textarea id="lcode" rows="2"></textarea><div class="row"><button class="btn ghost" id="lgo">${ET('start')}</button><button class="btn ghost" id="ex">${ET('close')}</button></div>${mine ? `<p class="eh"><b>${ET('mine')}</b></p><ul class="ll">${mine}</ul>` : ''}`);
 $('lnew').onclick = () => { EDU.edit = { t: '', s: [] }; lessonEdit(); };
 $('lgo').onclick = () => { try { const L = dec($('lcode').value); if (!L.s || !L.s.length) throw 0; lessonRun(L); } catch (e) { const t = $('toast'); t.textContent = ET('bad'); t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2000); } };
 edu.querySelectorAll('.lnk').forEach(b => b.onclick = () => { EDU.edit = JSON.parse(JSON.stringify(st.lessons[+b.dataset.i])); EDU.editIdx = +b.dataset.i; lessonEdit(); });
 $('ex').onclick = eduClose;
}
function lessonEdit(){
 const L = EDU.edit; document.body.classList.add('picking'); lessonMarks(L.s);
 eduOpen(`<h3>🎓 ${ET('lnew')}</h3><input id="lt" placeholder="${ET('ltitle')}" value="${escH(L.t)}"><p class="eh">${ET('lhint')}</p><ol class="lst">${L.s.map((s, i) => `<li><input data-i="${i}" data-k="q" placeholder="${ET('task')}" value="${escH(s.q)}"><input data-i="${i}" data-k="a" placeholder="${ET('ans')}" value="${escH(s.a || '')}"><button class="ib" data-del="${i}" aria-label="×">×</button></li>`).join('')}</ol><div class="row"><button class="btn" id="lsave" ${L.s.length ? '' : 'disabled'}>${ET('save')}</button><button class="btn ghost" id="ex">${ET('close')}</button></div><div id="lout"></div>`);
 $('lt').oninput = (e) => { L.t = e.target.value; };
 edu.querySelectorAll('ol input').forEach(inp => inp.oninput = () => { L.s[+inp.dataset.i][inp.dataset.k] = inp.value; });
 edu.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { L.s.splice(+b.dataset.del, 1); lessonEdit(); });
 edu.querySelectorAll('input').forEach(i => i.addEventListener('keydown', e => e.stopPropagation()));
 $('lsave').onclick = () => { if (EDU.editIdx != null) st.lessons[EDU.editIdx] = L; else { st.lessons.push(L); EDU.editIdx = st.lessons.length - 1; } save(); const code = enc(L);
  $('lout').innerHTML = `<p class="eh"><b>${ET('code')}</b></p><textarea rows="3" readonly id="lc">${code}</textarea><button class="btn ghost" id="lcp">${ET('copy')}</button>`;
  $('lc').onclick = () => $('lc').select(); $('lcp').onclick = () => { $('lc').select(); try { navigator.clipboard.writeText(code).then(() => { $('lcp').textContent = ET('copied'); }, () => { document.execCommand('copy'); $('lcp').textContent = ET('copied'); }); } catch (e) { document.execCommand('copy'); } }; };
 $('ex').onclick = eduClose;
}
function lessonAdd([x, z]){ EDU.edit.s.push({ x: Math.round(x), z: Math.round(z), q: '', a: '' }); lessonEdit(); const ins = edu.querySelectorAll('ol input[data-k="q"]'); if (ins.length) ins[ins.length - 1].focus(); }
function lessonRun(L){
 EDU.tool = 'lesson'; EDU.edit = null; EDU.run = { L, i: 0, done: {} }; document.body.classList.remove('picking'); lessonMarks(L.s); lessonStep();
}
function lessonStep(){
 const R = EDU.run, L = R.L, s = L.s[R.i], n = Object.keys(R.done).length;
 eduOpen(`<h3>🎓 ${escH(L.t || ET('lesson'))}</h3><div class="bar"><i style="width:${n/L.s.length*100}%"></i></div><p class="eh">${ET('stop')} ${R.i + 1} / ${L.s.length}${R.done[R.i] ? ' ✓' : ''}</p><p class="eq">${escH(s.q || '')}</p>${s.a ? `<input id="la" placeholder="…"><button class="btn ghost" id="lchk">${ET('check')}</button><p id="lres"></p>` : ''}<div class="row"><button class="btn ghost" id="lprev" ${R.i ? '' : 'disabled'}>${ET('prev')}</button><button class="btn" id="lfly">${ET('go')}</button><button class="btn ghost" id="lnext">${R.i < L.s.length - 1 ? ET('next') : ET('done')}</button></div>`);
 $('lfly').onclick = () => flyTo({ x: s.x, z: s.z, y: H(s.x, s.z) + 2, sight: true });
 if (s.a) { $('la').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') $('lchk').click(); }); $('lchk').onclick = () => { const ok = norm($('la').value).includes(norm(s.a)) && $('la').value.trim(); $('lres').textContent = ok ? ET('ok') : ET('no'); $('lres').className = ok ? 'ok' : 'bad'; if (ok) { R.done[R.i] = 1; st.qok = (st.qok || 0) + 1; save(); renderQuests(); } }; } else R.done[R.i] = 1;
 $('lprev').onclick = () => { R.i--; lessonStep(); }; $('lnext').onclick = () => { if (R.i < L.s.length - 1) { R.i++; lessonStep(); $('lfly').click(); } else eduClose(); };
}
/* --- story mode --- */
function storyOpen(){ EDU.si = 0; storyStep(); }
function storyStep(){
 const i = EDU.si, s = STORY[i]; st.era = s[2]; applyEra(); flyTo({ x: s[0], z: s[1], y: H(s[0], s[1]) + 2, sight: true });
 eduOpen(`<h3>📜 ${s[4][LI()]}</h3><div class="bar"><i style="width:${(i + 1)/STORY.length*100}%"></i></div><p class="eq">${s[5][LI()]}</p><div class="row"><button class="btn ghost" id="sp" ${i ? '' : 'disabled'}>${ET('prev')}</button><button class="btn" id="sn">${i < STORY.length - 1 ? ET('next') : ET('done')}</button></div>`);
 $('sp').onclick = () => { EDU.si--; storyStep(); }; $('sn').onclick = () => { if (EDU.si < STORY.length - 1) { EDU.si++; storyStep(); } else { st.edu.story = 1; st.era = 0; applyEra(); save(); renderQuests(); eduClose(); } };
}
/* --- archaeology dig --- */
function digOpen(){
 const tg = controls.target; let best = null, bd = 260; SG.forEach(q => { if (q.c !== 'ru') return; const d = Math.hypot(q.x - tg.x, q.z - tg.z); if (d < bd) { bd = d; best = q; } }); POI.forEach(p => { if (PCAT[p.id] !== 'ru') return; const d = Math.hypot(p.x - tg.x, p.z - tg.z); if (d < bd) { bd = d; best = { name: p.name }; } });
 if (!best) { eduOpen(`<h3>⛏ ${ET('digT')}</h3><p class="eq">${ET('digNo')}</p><div class="row"><button class="btn" id="ex">${ET('close')}</button></div>`); $('ex').onclick = eduClose; return; }
 const cells = Array.from({ length: 36 }, () => ({ d: 0, a: -1 })), picks = shuffle([0, 1, 2, 3, 4]).slice(0, 3); shuffle([...Array(36).keys()]).slice(0, 3).forEach((c, k) => { cells[c].a = picks[k]; cells[c].depth = 1 + Math.floor(Math.random()*3); });
 EDU.dig = { cells, left: 24, found: [], site: best.name ? (typeof best.name === 'string' ? best.name : '') : '' }; digRender();
}
function digRender(){
 const G = EDU.dig, over = G.found.length === 3 || G.left <= 0;
 const soil = ['#c9a36b', '#a87d4a', '#7d5a36', '#5a4028'];
 eduOpen(`<h3>⛏ ${ET('digT')}</h3><p class="eh">${escH(G.site ? bgName(G.site, '') : '')}</p><p class="eh">${ET('digH')}</p><div class="dig">${G.cells.map((c, i) => { const show = c.a >= 0 && c.d >= c.depth; return `<button data-i="${i}" style="background:${show ? '#f4e9c8' : soil[Math.min(3, c.d)]}" ${over || show || c.d >= 3 ? 'disabled' : ''}>${show ? ARTE[c.a][0] : ''}</button>`; }).join('')}</div><p class="eh">${ET('left')}: <b>${G.left}</b> · ${G.found.map(a => ARTE[a][0]).join(' ')}</p><div id="dfact">${G.found.length ? `<b>${ARTE[G.found[G.found.length - 1]][1][LI()]}</b> – ${ARTE[G.found[G.found.length - 1]][2][LI()]}` : ''}</div>${over ? `<p class="${G.found.length === 3 ? 'ok' : 'bad'}">${G.found.length === 3 ? ET('win') : ET('lose')}</p>` : ''}<div class="row">${over ? `<button class="btn ghost" id="dagain">${ET('again')}</button>` : ''}<button class="btn" id="ex">${ET('close')}</button></div>`);
 edu.querySelectorAll('.dig button').forEach(b => b.onclick = () => { const c = G.cells[+b.dataset.i]; c.d++; G.left--; if (c.a >= 0 && c.d >= c.depth && !G.found.includes(c.a)) { G.found.push(c.a); if (G.found.length === 3) { st.edu.dig++; save(); renderQuests(); } } digRender(); });
 if ($('dagain')) $('dagain').onclick = digOpen; $('ex').onclick = eduClose;
}
/* --- put events in order --- */
function orderOpen(){ const ev = shuffle(EVENTS.slice()).slice(0, 5); EDU.ord = { ev: shuffle(ev.slice()), picked: [] }; orderRender(); }
function orderRender(){
 const O = EDU.ord, done = O.picked.length === O.ev.length, right = done && O.picked.every((e, i, a) => !i || a[i-1][0] < e[0]);
 eduOpen(`<h3>🕰 ${ET('ordT')}</h3><p class="eh">${ET('ordH')}</p><ol class="ord">${O.picked.map(e => `<li>${e[1][LI()]}${done ? ` <b>${e[2]}</b>` : ''}</li>`).join('')}</ol><div class="evs">${O.ev.filter(e => !O.picked.includes(e)).map(e => `<button class="btn ghost" data-y="${e[0]}">${e[1][LI()]}</button>`).join('')}</div>${done ? `<p class="${right ? 'ok' : 'bad'}">${right ? ET('ordOk') : ET('ordNo')}</p>` : ''}<div class="row">${done ? `<button class="btn ghost" id="oagain">${ET('again')}</button>` : `<button class="btn ghost" id="oundo" ${O.picked.length ? '' : 'disabled'}>${ET('undo')}</button>`}<button class="btn" id="ex">${ET('close')}</button></div>`);
 edu.querySelectorAll('.evs button').forEach(b => b.onclick = () => { O.picked.push(O.ev.find(e => e[0] === +b.dataset.y)); if (O.picked.length === O.ev.length && O.picked.every((e, i, a) => !i || a[i-1][0] < e[0])) { st.qok = (st.qok || 0) + 1; save(); renderQuests(); } orderRender(); });
 if ($('oundo')) $('oundo').onclick = () => { O.picked.pop(); orderRender(); }; if ($('oagain')) $('oagain').onclick = orderOpen; $('ex').onclick = eduClose;
}
$('hbtn').onclick = () => { const o = $('binfo').hidden; $('binfo').hidden = !o; $('hbtn').setAttribute('aria-expanded', o); };
$('ctlb').onclick = () => { const o = document.body.classList.toggle('ctl-on'); $('ctlb').setAttribute('aria-expanded', o); };
if (innerWidth <= 700) { $('brand').classList.add('min'); $('bmin').textContent = '▸'; $('bmin').setAttribute('aria-expanded', false); }
$('bmin').onclick = () => { const m = $('brand').classList.toggle('min'); $('bmin').textContent = m ? '▸' : '▾'; $('bmin').setAttribute('aria-expanded', !m); };
/* --- hiking and bike trails from OpenStreetMap route relations --- */
EDT.cyc = ['Cycle routes (Bulgaria)','Веломаршрути (България)','Cyklotrasy (Bulharsko)','Cyklotrasy (Bulharsko)','Radrouten (Bulgarien)']; EDT.trails = ['Trails','Маршрути','Trasy','Trasy','Routen']; EDT.thint = ['Marked routes from OpenStreetMap. Pick one to see its length, ascent and elevation profile.','Маркирани маршрути от OpenStreetMap. Избери маршрут, за да видиш дължина, изкачване и профил.','Značené trasy z OpenStreetMap. Vyber trasu a uvidíš délku, stoupání a výškový profil.','Značené trasy z OpenStreetMap. Vyber trasu a uvidíš dĺžku, stúpanie a výškový profil.','Markierte Routen aus OpenStreetMap. Wähle eine für Länge, Anstieg und Höhenprofil.'];
const TRAILS = [];
if (E.MORE) { const TC = { yellow: '#f1c40f', blue: '#2e86de', green: '#27ae60', red: '#e74c3c', white: '#ecf0f1' };
 E.MORE.routes.forEach(r => { if (!r.n || r.n.startsWith('?')) return; let best = [], cur = []; r.p.forEach(q => { if (q[0] > -1890 && q[0] < 870 && q[1] > -470 && q[1] < 2650) cur.push(q); else { if (cur.length > best.length) best = cur; cur = []; } }); if (cur.length > best.length) best = cur; if (best.length < 8) return;
  let L = 0; for (let k = 1; k < best.length; k++) L += Math.hypot(best[k][0]-best[k-1][0], best[k][1]-best[k-1][1]); if (L < 60) return;
  const col = TC[(r.col || '').split(/[:;]/)[0]] || (r.t === 'mtb' ? '#e67e22' : '#c0392b');
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(best.map(q => new THREE.Vector3(q[0], H(q[0], q[1]) + .4, q[1]))), new THREE.LineBasicMaterial({ color: col })); scene.add(line);
  TRAILS.push({ n: r.n, ne: r.ne, t: r.t, col, p: best, L }); });
 TRAILS.sort((a, b) => a.L - b.L); }
function trailsOpen(){
 eduOpen(`<h3>🥾 ${ET('trails')}</h3><p class="eh">${ET('thint')}</p><ul class="ll">${TRAILS.map((t, i) => `<li><button class="lnk" data-i="${i}"><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${t.col};margin-right:6px"></i>${escH(bgName(t.n, t.ne))} · ${(t.L/100).toFixed(1)} km${t.t === 'mtb' ? ' 🚲' : ''}</button></li>`).join('')}</ul>${window._cycle && window._cycle.length ? `<p class="eh"><b>🚲 ${ET('cyc')}</b></p><ul class="ll">${window._cycle.slice(0, 40).map((c, i) => `<li><button class="cyc" data-i="${i}"><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#19c37d;margin-right:6px"></i>${escH((c.ref ? c.ref + ' · ' : '') + bgName(c.n, c.ne))} · ${Math.round(c.L/100)} km</button></li>`).join('')}</ul>` : ''}<div class="row"><button class="btn" id="ex">${ET('close')}</button></div>`);
 edu.querySelectorAll('.cyc').forEach(b => { b.className = 'lnk cyc2'; b.onclick = () => { const c = window._cycle[+b.dataset.i]; flyTo({ x: c.mid[0], z: c.mid[1], y: H(c.mid[0], c.mid[1]) + 2, sight: true }); }; });
 edu.querySelectorAll('.lnk:not(.cyc2)').forEach(b => b.onclick = () => { const t = TRAILS[+b.dataset.i], step = Math.max(1, Math.ceil(t.p.length/70)); EDU.tool = 'ruler'; renderTools(); document.body.classList.add('picking'); RPTS = t.p.filter((_, k) => k % step === 0 || k === t.p.length - 1).map(q => [q[0], q[1]]); rulerRender(); const m = t.p[Math.floor(t.p.length/2)]; flyTo({ x: m[0], z: m[1], y: H(m[0], m[1]) + 2, sight: true }); });
 $('ex').onclick = eduClose;
}
renderTools();
window._eduLang = () => { renderTools(); if (EDU.tool === 'ruler') rulerRender(); };

 return {
  get EDU() { return EDU; }, set EDU(v) { EDU = v; },
  get ET() { return ET; },
  get edu() { return edu; },
  get eduClose() { return eduClose; }, set eduClose(v) { eduClose = v; },
  get eduOpen() { return eduOpen; },
  get escH() { return escH; },
  get openTool() { return openTool; }, set openTool(v) { openTool = v; },
  get realElev() { return realElev; },
  get renderTools() { return renderTools; }, set renderTools(v) { renderTools = v; },
  get trailsOpen() { return trailsOpen; },
 };
}
