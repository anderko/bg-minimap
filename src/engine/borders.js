/* ---------- borders of provinces and municipalities (built with the detail tiles: tiles/borders.json) ---------- */
import { THREE } from './three.js';
import { TILES } from '../config';
import { bridge } from './bridge';

/** @param {import('./context').EngineContext} E engine state and functions shared between the engine's modules */
export function installBorders(E) {
 const { $, H, HOOKS, LI, bgName, camera, controls, save, scene, st } = E;
{ const BT = ['Borders of provinces and municipalities','Граници на области и общини','Hranice oblastí a obcí','Hranice oblastí a obcí','Grenzen der Provinzen und Gemeinden']; let J_ = null, grp = null, bl_ = -1; const labs = [], bv = new THREE.Vector3(); if (st.borders === undefined) st.borders = true;
 fetch(TILES + 'borders.json').then(r => r.ok ? r.json() : null).then(j => { if (j && j.v === 1) J_ = j; }).catch(() => {});
 const build = () => { grp = new THREE.Group(); const hy = (x, z) => Math.max(H(x, z), -15.9) + 2;
  const mk = (L, col, op) => { const P = []; L.forEach(f => { for (let k = 2; k < f.length; k += 2) { const ax = f[k-2], az = f[k-1], bx = f[k], bz = f[k+1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az)/150)); for (let q = 0; q < n; q++) { const x1 = ax + (bx - ax)*q/n, z1 = az + (bz - az)*q/n, x2 = ax + (bx - ax)*(q + 1)/n, z2 = az + (bz - az)*(q + 1)/n; P.push(x1, hy(x1, z1), z1, x2, hy(x2, z2), z2); } } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: op, depthTest: false })); m.frustumCulled = false; m.renderOrder = 5; grp.add(m); };
  mk(J_.l8, '#7b3fa0', .5); mk(J_.l6, '#c0392b', .9); scene.add(grp); grp.visible = !!st.borders;
  [[J_.p, 'p'], [J_.m, 'm']].forEach(([L, k]) => L.forEach(q => labs.push({ x: q[0], z: q[1], y: H(q[0], q[1]) + 30, n: q[2], ne: q[3], k, el: null, vis: false }))); };
 HOOKS.setBorders = (on) => { st.borders = !!on; save(); if (grp) grp.visible = st.borders; bridge.notify(); }; HOOKS.bordersLabel = () => BT[LI()];
 const s3 = window._sndStep; window._sndStep = (dt) => { if (s3) s3(dt); if (bl_ !== LI()) { bl_ = LI(); bridge.notify(); labs.forEach(l => { if (l.el) l.el.textContent = bgName(l.n, l.ne); }); }
  if (!grp) { if (J_ && E.BGC) build(); return; } const cp = camera.position, tg = controls.target, dist = Math.hypot(cp.x - tg.x, cp.y - tg.y, cp.z - tg.z), W = innerWidth, Hh = innerHeight;
  labs.forEach(l => { let vis = st.borders && (l.k === 'p' ? dist > 1500 && dist < 60000 : dist > 300 && dist < 7000 && Math.hypot(l.x - tg.x, l.z - tg.z) < 5000); if (vis) { bv.set(l.x, l.y, l.z).project(camera); vis = bv.z < 1 && Math.abs(bv.x) < 1.05 && Math.abs(bv.y) < 1.05; }
   if (vis) { if (!l.el) { l.el = document.createElement('div'); l.el.className = 'adm' + (l.k === 'm' ? ' m' : ''); l.el.textContent = bgName(l.n, l.ne); $('labels').appendChild(l.el); } l.el.style.transform = `translate(${(bv.x*.5+.5)*W}px, ${(-bv.y*.5+.5)*Hh}px) translate(-50%,-50%)`; if (!l.vis) { l.el.style.display = 'block'; l.vis = true; } } else if (l.vis) { l.el.style.display = 'none'; l.vis = false; } }); };
}
}
