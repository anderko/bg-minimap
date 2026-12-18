/* ---------- Heroes of Bulgaria: collectible cards for primary-school children (album, guessing game, share) ---------- */
import { CHP, CHX } from '../content/challenge';
import { CT, HT } from '../content/games';
import { HEROES } from '../content/heroes';
import { THREE } from './three.js';
import { TSTORY } from '../content/history';
import { bridge } from './bridge';

/** @param {import('./context').EngineContext} E engine state and functions shared between the engine's modules */
export function installGames(E) {
 const { $, H, HOOKS, LI, POI, REGIONS, applyLang, bgName, camera, controls, flyTo, light, paint, patchH, save, st } = E;
{ 
 st.heroes = st.heroes || {}; const L = () => LI(), cnt = () => HEROES.filter((h, i) => st.heroes[i]).length;
 const confetti = () => { for (let k = 0; k < 46; k++) { const c = document.createElement('i'); c.className = 'cf'; c.style.left = Math.random()*100 + 'vw'; c.style.background = ['#e0245e', '#f5a623', '#17bf63', '#1da1f2', '#794bc4', '#ffd75e'][k % 6]; c.style.animationDuration = (1.2 + Math.random()*1.4) + 's'; c.style.animationDelay = Math.random()*.3 + 's'; document.body.appendChild(c); setTimeout(() => c.remove(), 3200); } };
 const flyH = (h) => { flyTo({ x: h.x, z: h.z, y: H(h.x, h.z) + 2, sight: true }); };
 const shareAlbum = async () => { const url = location.origin + location.pathname, text = HT.msg[L()].replace('{n}', cnt()).replace('{m}', HEROES.length); try { if (navigator.share) { await navigator.share({ title: HT.ttl[L()], text, url }); return; } } catch (e) {} try { await navigator.clipboard.writeText(text + ' ' + url); const t = $('toast'); t.textContent = '🔗 ✓'; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2500); } catch (e) {} };
 /* the panels of all three games are drawn by React (src/ui/Games.tsx) from HOOKS.hv / sv / cv */
 const setH = (v) => { HOOKS.hv = v; bridge.notify(); };
 const close = () => setH(null);
 const paintBtn = () => { HEROES.forEach((h, i) => { if (h.el) { h.el.classList.toggle('got', !!st.heroes[i]); h.el.title = h.n[L()]; } }); bridge.notify(); };
 const card = (i) => { const fresh = !st.heroes[i]; if (fresh) { st.heroes[i] = 1; save(); confetti(); } paintBtn(); setH({ view: 'card', i, fresh, next: HEROES.findIndex((q, k) => !st.heroes[k]) }); };
 const album = () => setH({ view: 'album' });
 const game = () => { const i = Math.floor(Math.random()*HEROES.length), o = [i]; while (o.length < 3) { const k = Math.floor(Math.random()*HEROES.length); if (!o.includes(k)) o.push(k); } o.sort(() => Math.random() - .5); setH({ view: 'quiz', i, options: o }); };
 const answer = (k) => { const v = HOOKS.hv; if (!v || v.view !== 'quiz') return; const ok = k === v.i; if (ok) { confetti(); st.heroQ = (st.heroQ || 0) + 1; save(); if (window.questProg) { try { window.questProg('quiz'); } catch (e) {} } } setH({ view: 'answer', i: v.i, ok }); };
 Object.assign(HOOKS, { heroAlbum: album, heroPick: (i) => { close(); if (st.heroes[i]) card(i); else flyH(HEROES[i]); }, heroGame: game, heroAnswer: answer, heroFly: (i) => { close(); flyH(HEROES[i]); }, heroClose: close, heroShare: shareAlbum });
 HEROES.forEach((h, i) => { const b = document.createElement('button'); b.className = 'hero'; b.textContent = h.e; b.onclick = (e) => { e.stopPropagation(); card(i); }; $('labels').appendChild(b); h.el = b; h.y = H(h.x, h.z) + 6; h.vis = false; });
 paintBtn(); let lang0 = L(), hv = new THREE.Vector3(), yk = 0;
 const s0 = window._sndStep; window._sndStep = (dt) => { if (s0) s0(dt); if (L() !== lang0) { lang0 = L(); paintBtn(); } const cp = camera.position, W = innerWidth, Hh = innerHeight; yk += dt; const re = yk > 3; if (re) yk = 0;
  HEROES.forEach(h => { if (re) h.y = H(h.x, h.z) + 6; const d = Math.hypot(h.x - cp.x, h.y - cp.y, h.z - cp.z); let vis = d < 9000; if (vis) { hv.set(h.x, h.y, h.z).project(camera); vis = hv.z < 1 && Math.abs(hv.x) < 1.05 && Math.abs(hv.y) < 1.05; } if (vis) { const sc = d > 2500 ? .7 : 1; h.el.style.transform = `translate(${(hv.x*.5+.5)*W}px, ${(-hv.y*.5+.5)*Hh}px) translate(-50%,-100%) scale(${sc})`; if (!h.vis) { h.el.style.display = 'block'; h.vis = true; } } else if (h.vis) { h.el.style.display = 'none'; h.vis = false; } }); };

 /* "History in 60 seconds": a flight through ten moments with short captions, like social-media stories */
 
 let si = -1, sT = 0, sOn = false; const DUR = 7, setS = (v) => { HOOKS.sv = v; bridge.notify(); };
 const sShow = (i) => { si = i; sT = 0; if (i >= TSTORY.length) { sOn = false; setS({ end: true }); confetti(); document.body.classList.remove('cine'); return; }
  const q = TSTORY[i], to = new THREE.Vector3(q.x, H(q.x, q.z), q.z), a = i*.9 + .6; E.flight = { t: 0, ft: controls.target.clone(), fc: camera.position.clone(), tt: to, tc: new THREE.Vector3(q.x + q.d*Math.sin(a)*.8, to.y + q.d*.5 + 60, q.z + q.d*Math.cos(a)*.8), p: null, dur: 3 };
  setS({ i }); };
 const sEnd = () => { sOn = false; setS(null); document.body.classList.remove('cine'); if (SP_) { sky(SP_[0], SP_[1]); SP_ = null; save(); } }; let SP_ = null;
 const sStart = () => { HOOKS.hv = null; HOOKS.cv = null; sOn = true; if (!SP_) SP_ = [st.weather, st.time]; sky('jasno', 14); document.body.classList.add('cine'); sShow(0); };
 Object.assign(HOOKS, { storyStart: sStart, storyGo: (d) => sShow(Math.max(0, si + d)), storyEnd: sEnd, storyHeroes: () => { sEnd(); album(); } });
 const s1 = window._sndStep; window._sndStep = (dt) => { if (s1) s1(dt); if (!sOn || si < 0 || si >= TSTORY.length) return; sT += dt; if (sT > DUR) sShow(si + 1); };

 /* Map challenge: a place is named, the player taps where it is; points by distance. Question pools depend on the school grade. */
 
 const DANUBE = [[-15455, -20524], [-12471, -18681], [-8419, -18180], [-451, -16685], [3112, -16762], [4913, -16431], [9951, -18992], [12031, -20058], [20733, -22000]], COAST = [[29800, -14200], [27200, -11700], [25800, -8200], [25000, -5700], [23500, -4000], [25200, -1200]];
 const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0])*dx + (z - a[1])*dz)/(dx*dx + dz*dz || 1))); return [a[0] + dx*t, a[1] + dz*t]; };
 const nearLine = (x, z, Lp) => { let best = null, bd = 1e12; for (let k = 1; k < Lp.length; k++) { const q = segD(x, z, Lp[k-1], Lp[k]), d = Math.hypot(q[0] - x, q[1] - z); if (d < bd) { bd = d; best = q; } } return best; };
 const setC = (v) => { HOOKS.cv = v; bridge.notify(); };
 const pinG = document.createElement('div'), pinT = document.createElement('div'); pinG.className = pinT.className = 'cpin'; pinG.textContent = '📍'; pinT.innerHTML = '✅<span></span>'; $('labels').appendChild(pinG); $('labels').appendChild(pinT);
 const CH = { on: false, wait: false, i: 0, sc: 0, list: [], g: null, t: null }; st.chalBest = st.chalBest || {};
 const cTarget = (id) => { if (typeof id === 'object') return id; if (typeof id === 'number') { const p = POI.find(q => q.id === id); return { x: p.x, z: p.z, n: p.name, r: 250, fact: p.desc }; } const q = CHX[id]; return { kind: typeof q[0] === 'string' ? q[0] : '', x: +q[0] || 0, z: q[1], n: q[2][L()], r: q[3] || 250, fact: '' }; };
 const overview = () => { if (CH.loc) { const y = H(CH.loc[0], CH.loc[1]); E.flight = { t: 0, ft: controls.target.clone(), fc: camera.position.clone(), tt: new THREE.Vector3(CH.loc[0], y, CH.loc[1]), tc: new THREE.Vector3(CH.loc[0], y + 5200, CH.loc[1] + 1500), p: null, dur: 1.4 }; return; } E.flight = { t: 0, ft: controls.target.clone(), fc: camera.position.clone(), tt: new THREE.Vector3(6150, 0, -6600), tc: new THREE.Vector3(6150, 27000, 9000), p: null, dur: 1.6 }; };
 const pickFar = (cx, cy) => { const r = $('gl').getBoundingClientRect(), v = new THREE.Vector3((cx - r.left)/r.width*2 - 1, -(cy - r.top)/r.height*2 + 1, .5).unproject(camera).sub(camera.position).normalize(), o = camera.position; let t = 0, prev = 0; for (let i = 0; i < 6000 && t < 90000; i++) { t += Math.max(2, t*.01); const x = o.x + v.x*t, y = o.y + v.y*t, z = o.z + v.z*t; if (y < Math.max(H(x, z), -15.9)) { let a = prev, b = t; for (let k = 0; k < 18; k++) { const m = (a + b)/2; if (o.y + v.y*m < Math.max(H(o.x + v.x*m, o.z + v.z*m), -15.9)) b = m; else a = m; } return [o.x + v.x*b, o.z + v.z*b]; } prev = t; } return null; };
 const cPaintBtn = () => bridge.notify();
 const sky = (w, t) => { st.weather = w; st.time = t; try { applyLang(); paint(); light(); } catch (e) {} };
 const cEndGame = () => { if (CH.prev) { sky(CH.prev[0], CH.prev[1]); CH.prev = null; save(); } CH.on = false; CH.wait = false; setC(null); pinG.style.display = pinT.style.display = 'none'; document.body.classList.remove('chal-h'); };
 const cAsk = () => { const id = CH.list[CH.i]; CH.t = cTarget(id); CH.g = null; CH.wait = true; pinG.style.display = pinT.style.display = 'none'; overview();
  setC({ view: 'ask', round: CH.i + 1, score: CH.sc, name: CH.t.n }); };
 const cAnswer = (x, z) => { const T_ = CH.t, g = st.grade || 'all', R_ = CH.loc ? (g === 'g1' ? 2500 : 1500) : g === 'g1' ? 9000 : g === 'g2' ? 6000 : 4000, r = T_.r + (g === 'g1' ? (CH.loc ? 80 : 800) : 0); let tx = T_.x, tz = T_.z;
  if (T_.kind === 'dan') { const q = nearLine(x, z, DANUBE); tx = q[0]; tz = q[1]; } else if (T_.kind === 'sea') { if (E.BGC && patchH(E.BGC.dem, x, z) <= -15.9 && x > 21000) { tx = x; tz = z; } else { const q = nearLine(x, z, COAST); tx = q[0]; tz = q[1]; } }
  const d = Math.hypot(tx - x, tz - z), pts = d <= r ? 100 : Math.max(0, Math.round(100*(1 - (d - r)/R_))), stars = pts >= 80 ? 3 : pts >= 50 ? 2 : pts >= 20 ? 1 : 0; CH.sc += pts; CH.wait = false; CH.g = [x, z]; CH.tp = [tx, tz]; pinT.lastChild.textContent = T_.n; if (pts >= 80) confetti();
  setC({ view: 'answer', round: CH.i + 1, score: CH.sc, hit: d <= r, km: d < 2000 ? (d/100).toFixed(1) : String(Math.round(d/100)), stars, pts, fact: T_.fact || '' }); };
 const cFinish = () => { CH.wait = false; pinG.style.display = pinT.style.display = 'none'; CH.g = null; const g = st.grade || 'all'; if (CH.sc > (st.chalBest[g] || 0)) { st.chalBest[g] = CH.sc; save(); } cPaintBtn(); bridge.emit('score', { game: 'challenge', grade: g, score: CH.sc }); if (CH.sc >= 300) confetti(); const stars = CH.sc >= 400 ? 3 : CH.sc >= 250 ? 2 : CH.sc >= 100 ? 1 : 0;
  setC({ view: 'end', score: CH.sc, best: st.chalBest[g] || CH.sc, stars }); };
 const cShare = async () => { const url = location.origin + location.pathname, text = CT.msg[L()].replace('{s}', CH.sc); try { if (navigator.share) { await navigator.share({ title: CT.ttl[L()], text, url }); return; } } catch (e) {} try { await navigator.clipboard.writeText(text + ' ' + url); const t = $('toast'); t.textContent = '🔗 ✓'; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2500); } catch (e) {} };
 const cStart = () => { const g = st.grade || 'all'; let pool = (g === 'all' ? CHP.g2.concat(CHP.g3) : CHP[g]).slice(); CH.loc = null;
  { const tg = controls.target, cp = camera.position, dist = Math.hypot(cp.x - tg.x, cp.y - tg.y, cp.z - tg.z); if (dist < 5000) { const near = []; REGIONS.forEach(r => r.places.forEach(q => { if (q[3] && q[2] !== 'peak' && q[2] !== 'hamlet' && Math.hypot(q[0] - tg.x, q[1] - tg.z) < 2600) near.push(q); })); if (near.length >= 8) { CH.loc = [tg.x, tg.z]; pool = near.map(q => ({ x: q[0], z: q[1], n: bgName(q[3], q[4]), r: 60, fact: '' })); } } } CH.list = []; while (CH.list.length < 5 && pool.length) CH.list.push(pool.splice(Math.floor(Math.random()*pool.length), 1)[0]); CH.i = 0; CH.sc = 0; CH.on = true; if (!CH.prev) CH.prev = [st.weather, st.time]; sky('jasno', 13); HOOKS.hv = null; sOn = false; HOOKS.sv = null; document.body.classList.toggle('chal-h', g !== 'g1' || !!CH.loc); if (innerWidth <= 700) $('brand').classList.add('min'); cAsk(); };
 Object.assign(HOOKS, { chalStart: cStart, chalNext: () => { CH.i++; if (CH.i >= 5) cFinish(); else cAsk(); }, chalEnd: cEndGame, chalShare: cShare });
 { let d0 = null; const gl = $('gl'); gl.addEventListener('pointerdown', e => { d0 = [e.clientX, e.clientY, performance.now()]; }); gl.addEventListener('pointerup', e => { if (!d0 || !CH.on || !CH.wait || E.flight) { d0 = null; return; } const mv = Math.hypot(e.clientX - d0[0], e.clientY - d0[1]), dt = performance.now() - d0[2]; d0 = null; if (mv > 8 || dt > 700) return; const q = pickFar(e.clientX, e.clientY); if (q) cAnswer(q[0], q[1]); }); }
 let cl_ = -1, cg_ = ''; const s2 = window._sndStep; window._sndStep = (dt) => { if (s2) s2(dt); if (cl_ !== L() || cg_ !== st.grade) { cl_ = L(); cg_ = st.grade; cPaintBtn(); } if (!CH.on || !CH.g) return; const W = innerWidth, Hh = innerHeight; [[pinG, CH.g], [pinT, CH.tp]].forEach(([el, q]) => { hv.set(q[0], Math.max(H(q[0], q[1]), -15.9), q[1]).project(camera); const vis = hv.z < 1 && Math.abs(hv.x) < 1.1 && Math.abs(hv.y) < 1.1; el.style.display = vis ? 'block' : 'none'; if (vis) el.style.transform = `translate(${(hv.x*.5+.5)*W}px, ${(-hv.y*.5+.5)*Hh}px) translate(-50%,-100%)`; }); };
}
}
