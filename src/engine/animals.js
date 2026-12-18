/* ---------- animals (3D + clickable) ---------- */
import { THREE } from './three.js';

/** @param {import('./context').EngineContext} E engine state and functions shared between the engine's modules */
export function installAnimals(E) {
 const { H, M, POI, VCORE, VEX, merge, rnd, scene, vck } = E;
{
 const sp = { bear: [], deer: [], stork: [] };
 let tries = 0;
 while ((sp.bear.length < 7 || sp.deer.length < 9) && tries++ < 4000) {
  const x = -1850 + rnd()*2650, z = 900 + rnd()*1700, h = H(x, z);
  if (VCORE.has(vck(x, z))) continue;
  if (h > 70*VEX && sp.bear.length < 7) sp.bear.push([x, z]); else if (h > 35*VEX && h < 70*VEX && sp.deer.length < 9) sp.deer.push([x, z]);
 }
 [21, 22, 28, 29, 34, 37, 40, 43].forEach(id => { const p = POI.find(q => q.id === id); if (p) sp.stork.push([p.x + 9, p.z + 7]); });
 const bearG = merge([[new THREE.BoxGeometry(1.6,.9,.8).translate(0,.95,0), '#5b3a24'], [new THREE.BoxGeometry(.6,.55,.55).translate(.95,1.2,0), '#5b3a24'], [new THREE.BoxGeometry(.25,.2,.3).translate(1.3,1.1,0), '#3b2618'], ...[[.5,.25],[.5,-.25],[-.5,.25],[-.5,-.25]].map(([a,b]) => [new THREE.BoxGeometry(.3,.6,.3).translate(a,.3,b), '#4a2f1d'])]);
 const deerG = merge([[new THREE.BoxGeometry(1.4,.6,.5).translate(0,1.1,0), '#9a6438'], [new THREE.BoxGeometry(.25,.7,.25).translate(.65,1.55,0).rotateZ(-.2), '#9a6438'], [new THREE.BoxGeometry(.45,.3,.3).translate(.95,1.95,0), '#8a5530'], [new THREE.BoxGeometry(.05,.5,.6).translate(.85,2.3,0), '#d9c7a8'], ...[[.5,.18],[.5,-.18],[-.5,.18],[-.5,-.18]].map(([a,b]) => [new THREE.BoxGeometry(.14,.85,.14).translate(a,.42,b), '#7a4a28'])]);
 const storkG = merge([[new THREE.CylinderGeometry(.08,.1,3.2,6).translate(0,1.6,0), '#8a8f94'], [new THREE.CylinderGeometry(.7,.55,.3,10).translate(0,3.3,0), '#7a5a38'], [new THREE.BoxGeometry(.7,.35,.35).translate(0,3.75,0), '#f4f4f0'], [new THREE.BoxGeometry(.5,.12,.4).translate(-.15,3.85,0), '#222'], [new THREE.BoxGeometry(.12,.4,.12).translate(.4,4,0), '#f4f4f0'], [new THREE.BoxGeometry(.35,.06,.06).translate(.6,4.15,0), '#d9472b'], [new THREE.BoxGeometry(.05,.35,.05).translate(.05,3.5,.08), '#d9472b']]);
 const mk = (geo, arr, k) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, arr.length)); arr.forEach(([x, z], i) => { M.position.set(x, H(x, z) - .05, z); M.rotation.set(0, (x*13 + z*7) % 6.28, 0); M.scale.set(k, k, k); M.updateMatrix(); m.setMatrixAt(i, M.matrix); }); m.count = arr.length; m.castShadow = true; scene.add(m); };
 mk(bearG, sp.bear, .55); mk(deerG, sp.deer, .5); mk(storkG, sp.stork, .5);
 for (const k in sp) sp[k].forEach(([x, z], i) => E.SIGHTS.push([x, z, 'an', '', '', 0, k, i]));
}
}
