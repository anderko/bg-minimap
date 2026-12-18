/* ---------- area-specific quiz questions and extra "Did you know" facts; [en,bg,cs,sk,de] ---------- */
import { AREA, CFACTS, ERA, FACTS, GROUPS, PCAT } from '../content/places';
import { LT } from '../content/i18n';
import { THREE } from './three.js';
import { bridge } from './bridge';

/** @param {import('./context').EngineContext} E engine state and functions shared between the engine's modules */
export function installPlaces(E) {
 const { $, CATS, ERA_INST, ERA_OBJS, H, HOOKS, LI, POI, SG, TT, VEX, VILIDS, applyLang, applyMode, bgName, camera, controls, factList, icon, lt, relabelSG, renderDiary, renderQuests, save, selectSight, showCard, st, translit, visitorInfo } = E;

const inDem = (J, x, z) => { if (!J) return false; const D = J.dem; return x >= D.x0 && x <= D.x0 + (D.nx-1)*D.dx && z >= D.z0 && z <= D.z0 + (D.nz-1)*D.dx; };
const areaAt = (x, z) => {
 if (!(x > -1900 && x < 880 && z > -480 && z < 2660)) { if (E.RES_MAN.some(m => x > m.bbox[0] && x < m.bbox[1] && z > m.bbox[2] && z < m.bbox[3])) return 'ski'; if (inDem(E.PAMP, x, z) || inDem(E.CHEP, x, z)) return 'pam'; if (Math.hypot(x - 4762, z + 645) < 450) return 'chir'; if (inDem(E.PROV, x, z) && x > 2600) return 'sz'; if (inDem(E.EAST, x, z)) return 'pp'; return 'bg'; }
 if (Math.hypot(x, z*1.15) < 330) return 'plov'; let best = null, bd = 1e9; for (const p of POI) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } } return best && best.id >= 45 && best.id <= 53 ? 'nat' : z > 1500 ? 'nat' : 'rod'; };
const curArea = () => areaAt(controls.target.x, controls.target.z);

const QL = { near: ['Which place is closest to you right now?','Кое място е най-близо до теб в момента?','Které místo je ti teď nejblíž?','Ktoré miesto je ti teraz najbližšie?','Welcher Ort ist dir gerade am nächsten?'],
 around: ['Which of these can you find near you?','Кое от тези можеш да намериш наблизо?','Které z těchto míst najdeš poblíž?','Ktoré z týchto miest nájdeš neďaleko?','Welchen dieser Orte findest du in deiner Nähe?'],
 elev: ['Roughly how high above sea level are you?','Приблизително на каква надморска височина си?','Přibližně v jaké nadmořské výšce jsi?','Približne v akej nadmorskej výške si?','Wie hoch über dem Meer bist du ungefähr?'],
 more: ['More','Още','Další','Ďalej','Mehr'], search: ['Search a place…','Търси място…','Hledat místo…','Hľadať miesto…','Ort suchen…'], none: ['Nothing found','Няма резултати','Nic nenalezeno','Nič sa nenašlo','Nichts gefunden'] };
const realM = (x, z) => { const h = H(x, z); return Math.round(h > 0 ? h/VEX*10 + 160 : h*10 + 160); };
function localQuestion(){
 const L = LI(), tg = controls.target, area = curArea(), A = AREA[area], r = Math.random();
 if (r < .5 && A) { const q = pick(A.q, 1)[0], o = shuffle([0, 1, 2]); return { q: q[0][L], o: o.map(i => q[1][i][L]), a: o.indexOf(0) }; }
 if (r < .7 && area !== 'pam' && area !== 'chir') { const sorted = POI.filter(p => p.id !== 55 && p.id < 56).map(p => [p, Math.hypot(p.x - tg.x, p.z - tg.z)]).sort((a, b) => a[1] - b[1]); const near = sorted[0][0], far = pick(sorted.slice(4, 20).map(e => e[0]), 2); const o = shuffle([near, ...far]); return { q: QL.near[L], o: o.map(p => p.name), a: o.indexOf(near) }; }
 if (r < .88) { const nm = (q) => q[4] && L !== 1 ? q[4] : L === 1 ? q[3] : translit(q[3]);
  const named = E.SIGHTS.filter(q => q[2] !== 'an' && q[3]), near = named.filter(q => Math.hypot(q[0] - tg.x, q[1] - tg.z) < 160), far = named.filter(q => Math.hypot(q[0] - tg.x, q[1] - tg.z) > 700);
  if (near.length && far.length > 2) { const n = pick(near, 1)[0], f = pick(far, 2), o = shuffle([n, ...f]), names = o.map(nm); if (new Set(names).size === 3) return { q: QL.around[L], o: names, a: o.indexOf(n) }; } }
 const m = realM(tg.x, tg.z), rm = Math.max(50, Math.round(m/50)*50), opts = shuffle(rm < 450 ? [rm, rm + 300, rm + 650] : [rm, rm - 300, rm + 300]);
 const round = () => rm;
 return { q: QL.elev[L], o: opts.map(v => `~${v} m`), a: opts.indexOf(round(m)) };
}
const pick = (arr, n) => { const a = arr.slice(), o = []; while (a.length && o.length < n) o.push(a.splice((Math.random()*a.length)|0, 1)[0]); return o; };
const shuffle = (a) => a.sort(() => Math.random() - .5);
const VILL = () => POI.filter(p => GROUPS[1].ids(p.id) && p.id < 54 && p.id !== 23 && p.id !== 24 && p.id !== 25);
function makeQuestion(){
 const kidsQ = [], stuQ = [], L = LI();
 const base = POI.filter(p => p.id <= 44 || p.id === 54);
 kidsQ.push(() => { const p = pick(base, 1)[0]; const opts = shuffle([p, ...pick(base.filter(q => q !== p), 2)]); const bg = L === 1; return { q: lt('qBg').replace('{n}', bg ? p.names[1] : p.name), o: opts.map(q => bg ? q.names[0] : q.names[1]), a: opts.indexOf(p) }; });
 kidsQ.push(() => { const w = pick(POI.filter(p => p.id === 45 || p.id === 46), 1)[0]; const others = pick(VILL(), 2).map(p => p.name); const o = shuffle([w.name, ...others]); return { q: lt('qWf'), o, a: o.indexOf(w.name) }; });
 stuQ.push(() => { const ps = pick(base, 3), hs = ps.map(p => H(p.x, p.z)), best = hs.indexOf(Math.max(...hs)); return { q: lt('qHigh'), o: ps.map(p => p.name), a: best }; });
 stuQ.push(() => { const v = VILL(), p = pick(v, 1)[0], rest = v.filter(q => q !== p).sort((a, b) => Math.hypot(a.x-p.x, a.z-p.z) - Math.hypot(b.x-p.x, b.z-p.z)); const near = rest[0], o = shuffle([near, ...pick(rest.slice(3), 2)]); return { q: lt('qNear').replace('{n}', p.name), o: o.map(q => q.name), a: o.indexOf(near) }; });
 stuQ.push(() => { const ps = POI.filter(p => ERA[p.id]); const p = pick(ps, 1)[0], e = ERA[p.id], names = LT.eras[L], wrong = pick([1,2,3,4,5].filter(x => x !== e), 2), o = shuffle([e, ...wrong]); return { q: lt('qEra').replace('{n}', p.name), o: o.map(x => names[x]), a: o.indexOf(e) }; });
 if (Math.random() < .75) { const lq = localQuestion(); if (lq) return lq; }
 const pool = st.mode === 'kids' ? kidsQ : st.mode === 'students' ? stuQ : kidsQ.concat(stuQ);
 for (let k = 0; k < 6; k++) { const q = pick(pool, 1)[0](); if (q) return q; }
 return null;
}
/* the quiz panel is drawn by React (src/ui/Quiz.tsx); a new object is published for every question */
function showQuiz(){
 const q = makeQuestion(); if (!q) return;
 HOOKS.quiz = { q: q.q, options: q.o, answer: q.a }; $('quiz').hidden = false; bridge.notify();
}
/* search: diary places, points of interest, Pamporovo hotels, peaks, lifts and pistes */
const norm = (t) => translit(String(t || '')).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function searchIndex(){
 const out = [];
 POI.forEach(p => out.push({ keys: p.names.map(norm).join('|'), label: () => p.name, sub: () => (GROUPS.find(g => g.ids(p.id)) || GROUPS[0]).name[LI()], c: PCAT[p.id] || 'at', go: () => select(p, true) }));
 SG.forEach(q => { if (q.c === 'an' || !q.name) return; out.push({ keys: [q.name, q.nameEn].map(norm).join('|'), label: () => bgName(q.name, q.nameEn), sub: () => CATS[q.c][LI()], c: q.c, go: () => { selectSight(q, true); } }); });
 if (E.PAMP) { const sub = () => AREA.pam.n[LI()], fly = (x, z, n) => () => { flyTo({ x, z, y: H(x, z) + 2, sight: true }); const t = $('toast'); t.textContent = n(); t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2200); };
  E.PAMP.named.forEach(n => { const c = n[2] === 'peak' ? 'pk' : n[2] === 'alpine_hut' ? 'hu' : n[2] === 'viewpoint' ? 'vp' : 'at', lab = () => bgName(n[3], n[4]); out.push({ keys: [n[3], n[4]].map(norm).join('|'), label: lab, sub, c, go: fly(n[0], n[1], lab) }); });
  E.province.REGIONS.forEach(RG => { const psub = () => RG.sub[LI()]; RG.places.forEach(q => { if (!q[3]) return; const lab = () => bgName(q[3], q[4]); out.push({ keys: [q[3], q[4]].map(norm).join('|'), label: lab, sub: psub, c: q[2] === 'city' || q[2] === 'town' ? 'th' : 'at', go: fly(q[0], q[1], lab) }); }); });
  { const csub = () => AREA.sz.n[LI()]; const seenC = new Set(); E.TOWN_MAN.forEach(m => m.named.forEach(n => { if (seenC.has(n[3])) return; seenC.add(n[3]); const lab = () => bgName(n[3], n[4]); out.push({ keys: [n[3], n[4]].map(norm).join('|'), label: lab, sub: () => bgName(m.name, m.nameEn), c: n[2] === 'place_of_worship' ? 'ch' : n[2] === 'museum' ? 'mu' : n[2] === 'monument' || n[2] === 'memorial' ? 'mo' : n[2] === 'community_centre' ? 'cc' : n[2] === 'archaeological_site' ? 'ru' : n[2] === 'school' ? 'sc' : 'at', go: fly(n[0], n[1], lab) }); })); }
  const seenN = new Set(); [...E.PAMP.pistes, ...E.PAMP.lifts].forEach(e => { if (!e.n || seenN.has(e.n)) return; seenN.add(e.n); const q = e.p[Math.floor(e.p.length/2)], lab = () => bgName(e.n, e.ne); out.push({ keys: [e.n, e.ne].map(norm).join('|'), label: lab, sub, c: e.t ? 'at' : 'vp', go: fly(q[0], q[1], lab) }); }); }
 return out;
}
let SIDX = null, sHits = [];
/* the search box is drawn by React (src/ui/Search.tsx); it asks for hits and picks one by index */
function runSearch(text){
 const q = norm(String(text).trim()); if (!SIDX) SIDX = searchIndex();
 if (q.length < 2) { sHits = []; return null; }
 sHits = SIDX.filter(e => e.keys.includes(q)).sort((a, b) => (a.keys.startsWith(q) || a.keys.includes('|' + q) ? 0 : 1) - (b.keys.startsWith(q) || b.keys.includes('|' + q) ? 0 : 1)).slice(0, 10);
 return { hits: sHits.map(e => ({ label: e.label(), sub: e.sub(), icon: icon(e.c) })), none: QL.none[LI()] };
}
function goHit(i){ const e = sHits[i]; if (e) e.go(); }
window._srchLang = () => { if (window._prelabel) window._prelabel(); if (window._crelabel) window._crelabel(); relabelSG(); if (window._provRelabel) window._provRelabel(); if (window._eduLang) window._eduLang(); }; window._srchLang();
/* timeline */
function applyEraWorld(e){
 const E = e || 5;
 ERA_OBJS.forEach(([o, f, t]) => { const ok = E >= f && E <= t; o.userData.eraOk = ok; o.visible = ok; });
 ERA_INST.forEach(([m, eras]) => { const a = m.instanceMatrix.array; if (!m.userData.orig) m.userData.orig = a.slice(); const o = m.userData.orig; for (let i = 0; i < eras.length; i++) { const show = eras[i] <= E; for (let k = 0; k < 16; k++) a[i*16+k] = show ? o[i*16+k] : 0; } m.instanceMatrix.needsUpdate = true; });
}
function applyEra(){
 const e = st.era; bridge.notify();
 POI.forEach(p => { if (p.el) p.el.style.filter = e && ERA[p.id] !== e ? 'opacity(.3) grayscale(1)' : ''; });
 applyEraWorld(e);
}

applyMode(); applyLang();
function select(p, fly){
 E.cur = p; const ph = E.PHOTOS[p.id];
 showCard({ name: p.name, sub: st.lang === 'bg' ? p.names[0] : p.names[1], desc: p.desc, info: visitorInfo(p.x, p.z, PCAT[p.id], VILIDS.includes(p.id)),
  facts: factList(FACTS[p.id] || (PCAT[p.id] ? CFACTS[PCAT[p.id]] : null), p.x, p.z),
  photo: ph ? { src: ph.f, alt: p.name, credit: `${TT().photo}: ${ph.a} · ${ph.l} · Wikimedia Commons`, href: ph.u } : null });
 if (fly) { $('diary').classList.remove('open'); flyTo(p); }
}
let flight = null;
function flyTo(p){
 const to = new THREE.Vector3(p.x, p.y - 2, p.z);
 const dir = camera.position.clone().sub(controls.target).setLength(p.sight ? 45 : p.id > 111 ? 220 : p.id >= 92 ? 420 : p.id >= 86 && p.id <= 91 ? 500 : p.id >= 81 && p.id <= 85 ? 170 : p.id === 78 ? 180 : p.id === 79 || p.id === 80 ? 70 : p.id >= 74 && p.id <= 77 ? 200 : p.id === 61 ? 260 : p.id === 64 ? 200 : p.id === 69 ? 260 : p.id === 58 ? 160 : p.id === 56 ? 150 : p.id === 57 ? 80 : p.id >= 21 ? 55 : p.id === 14 || p.id === 15 ? 120 : 70);
 dir.y = Math.max(dir.y, 30);
 flight = { t:0, ft: controls.target.clone(), fc: camera.position.clone(), tt: to, tc: to.clone().add(dir), p: p.sight ? null : p, dur: Math.min(5.5, 1.4 + controls.target.distanceTo(to)/2600) };
}
let toastT;
function collect(p){
 if (st.visited[p.id]) return;
 st.visited[p.id] = Date.now(); save(); renderDiary();
 const t = $('toast'); t.textContent = `${TT().found}: ${p.name}`; t.classList.add('show');
 clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200);
 renderQuests(); if ((st.mode === 'kids' || st.mode === 'students') && innerWidth > 700 && performance.now() > 20000) setTimeout(showQuiz, 1400);
}

 return {
  get QL() { return QL; },
  get SIDX() { return SIDX; }, set SIDX(v) { SIDX = v; },
  get applyEra() { return applyEra; },
  get areaAt() { return areaAt; },
  get collect() { return collect; },
  get flight() { return flight; }, set flight(v) { flight = v; },
  get flyTo() { return flyTo; },
  get goHit() { return goHit; },
  get norm() { return norm; },
  get runSearch() { return runSearch; },
  get select() { return select; },
  get showQuiz() { return showQuiz; },
  get shuffle() { return shuffle; },
  get toastT() { return toastT; }, set toastT(v) { toastT = v; },
 };
}
