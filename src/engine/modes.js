/* ---------- modes, quests, quiz, timeline ---------- */
import { ERA, GROUPS } from '../content/places';
import { QUESTS } from '../content/learning';
import { bridge } from './bridge';

/** @param {import('./context').EngineContext} E engine state and functions shared between the engine's modules */
export function installModes(E) {
 const { $, GRADES, H, LI, POI, icon, lt, save, st } = E;
const sightEra = (q) => q.c === 'ru' ? (/thracian|tumulus|megalith/.test(q.civ || '') ? 1 : q.civ === 'palace' ? 5 : 0) : (q.c === 'mo' || q.c === 'cc') ? 5 : 0;
function applyGrade(){ if (!GRADES.includes(st.grade)) st.grade = st.mode === 'kids' ? 'g1' : st.mode === 'students' ? 'g3' : 'all'; st.mode = { all: 'all', g1: 'kids', g2: 'students', g3: 'students' }[st.grade]; document.body.classList.remove('g-all', 'g-g1', 'g-g2', 'g-g3'); document.body.classList.add('g-' + st.grade); save(); applyMode(); bridge.notify(); }
function applyMode(){
 document.body.classList.remove('m-all','m-kids','m-students'); document.body.classList.add('m-' + st.mode);
 if (st.mode === 'kids' && st.era) { st.era = 0; save(); if (typeof E.places.applyEra === 'function') E.places.applyEra(); }
 renderQuests();
}
function questProg(){
 const vis = POI.filter(p => st.visited[p.id]), sv = Object.values(st.sv);
 const eras = new Set([...vis.map(p => ERA[p.id]).filter(Boolean), ...sv.map(s => s.e).filter(Boolean)]);
 return {
  wf: sv.filter(s => s.c === 'wf').length + vis.filter(p => p.id === 45 || p.id === 46).length,
  ru: sv.filter(s => s.c === 'ru').length + vis.filter(p => p.id >= 47 && p.id <= 50).length,
  vil: vis.filter(p => GROUPS[1].ids(p.id)).length,
  plv: vis.filter(p => GROUPS[0].ids(p.id)).length,
  mtn: (vis.some(p => H(p.x, p.z) > 64) || sv.some(s => s.h > 64)) ? 1 : 0,
  an: Object.keys(st.an).length,
  ch: sv.filter(s => s.c === 'ch').length,
  qz: st.qok,
  era: eras.size
 };
}
function renderQuests(){
 const pr = questProg(), list = QUESTS.filter(q => q[2].includes(st.mode));
 /* drawn by React (src/ui/DiarySections.tsx) */
 const items = list.map(q => { const v = Math.min(q[4], pr[q[0]] || 0), nm = q[3][LI()]; return { icon: icon(q[1]), name: nm[0], desc: nm[1], value: v, goal: q[4], done: v >= q[4] }; });
 E.QDATA = { items, done: items.filter(i => i.done).length }; bridge.notify();
 list.forEach(q => { if ((pr[q[0]] || 0) >= q[4] && !st.badges[q[0]]) { st.badges[q[0]] = Date.now(); save(); const t = $('toast'); t.textContent = `${lt('badge')}: ${q[3][LI()][0]}`; t.classList.add('show'); clearTimeout(E.places.toastT); E.places.toastT = setTimeout(() => t.classList.remove('show'), 2600); } });
}
function markSight(q){
 if (q.c === 'an') { st.an[q.sp + q.i] = 1; } else st.sv[q.x + ',' + q.z] = { c: q.c, e: sightEra(q), h: q.y };
 save(); renderQuests();
}
/* quiz */
 return {
  get applyGrade() { return applyGrade; },
  get applyMode() { return applyMode; },
  get markSight() { return markSight; },
  get questProg() { return questProg; }, set questProg(v) { questProg = v; },
  get renderQuests() { return renderQuests; },
  get sightEra() { return sightEra; },
 };
}
