/* ---------- extra navigation: buttons, keys, ground following ---------- */
import { THREE } from './three.js';

/** @param {import('./context').EngineContext} E engine state and functions shared between the engine's modules */
export function installNavigation(E) {
 const { $, H, camera, controls, renderer, save, scene, st } = E;
const HOME = { c: new THREE.Vector3(-500, 250, 500), t: new THREE.Vector3(-720, 30, 830) };
const nav = { rot: 0, zoom: 0, pan: [0, 0], tilt: 0 };
function zoomBy(f){ const d = camera.position.clone().sub(controls.target); const L = Math.min(controls.maxDistance, Math.max(controls.minDistance, d.length()*f)); camera.position.copy(controls.target).add(d.setLength(L)); }
function rotBy(a){ const d = camera.position.clone().sub(controls.target); d.applyAxisAngle(new THREE.Vector3(0,1,0), a); camera.position.copy(controls.target).add(d); }
function tiltBy(a){ const d = camera.position.clone().sub(controls.target), sph = new THREE.Spherical().setFromVector3(d); sph.phi = Math.min(controls.maxPolarAngle, Math.max(.15, sph.phi + a)); camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sph)); }
const held = {};
$('nav').addEventListener('pointerdown', (e) => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); const a = b.dataset.a;
 if (a === 'clean') { const on = document.body.classList.toggle('clean'); b.setAttribute('aria-pressed', on); st.clean = on; save(); return; }
 if (a === 'home') { E.flight = { t:0, ft: controls.target.clone(), fc: camera.position.clone(), tt: HOME.t.clone(), tc: HOME.c.clone(), p: null }; return; }
 held.btn = a; });
addEventListener('pointerup', () => { held.btn = null; }); addEventListener('pointercancel', () => { held.btn = null; });
addEventListener('keydown', (e) => { if (e.target.closest && e.target.closest('input,textarea')) return; held[e.key.toLowerCase()] = true; });
addEventListener('keyup', (e) => { held[e.key.toLowerCase()] = false; });
addEventListener('blur', () => { for (const k in held) held[k] = false; });
function navStep(dt){
 const b = held.btn, k = held;
 const zin = b === 'in' || k['+'] || k['='], zout = b === 'out' || k['-'], rl = b === 'rl' || k['q'], rr = b === 'rr' || k['e'], tu = b === 'up' || k['r'], td = k['f'];
 if (zin) zoomBy(1 - 1.6*dt); if (zout) zoomBy(1 + 1.6*dt);
 if (rl) rotBy(1.2*dt); if (rr) rotBy(-1.2*dt);
 if (tu) tiltBy(-.8*dt); if (td) tiltBy(.8*dt);
 const fwd = (k['w'] || k['arrowup']) ? 1 : (k['s'] || k['arrowdown']) ? -1 : 0, side = (k['d'] || k['arrowright']) ? 1 : (k['a'] || k['arrowleft']) ? -1 : 0;
 if (fwd || side) { const dir = controls.target.clone().sub(camera.position); dir.y = 0; dir.normalize(); const rt = new THREE.Vector3(-dir.z, 0, dir.x), sp = camera.position.distanceTo(controls.target) * .9 * dt, mv = dir.multiplyScalar(fwd*sp).add(rt.multiplyScalar(side*sp)); controls.target.add(mv); camera.position.add(mv); }
}
function groundStep(dt){
 const t = controls.target, gy = H(t.x, t.z);
 const dy = (gy - t.y) * Math.min(1, dt*4); t.y += dy; camera.position.y += dy;
 const cg = H(camera.position.x, camera.position.z) + 4; if (camera.position.y < cg) camera.position.y = cg;
}
/* adaptive quality: drop shadows / resolution if the frame rate is low */
let fpsT = 0, fpsN = 0, quality = 2, settled = false, lastFps = 0;
function qualityStep(dt){
 fpsT += dt; fpsN++;
 if (fpsT > 1.5) { const fps = fpsN / fpsT; lastFps = fps; fpsT = 0; fpsN = 0; $('fps').textContent = `${fps.toFixed(0)} fps · q${quality} · ${renderer.info.render.calls} dc · ${(renderer.info.render.triangles/1e6).toFixed(1)}M tri`;
  if (settled || quality === 0) return;
  if (fps < 28) { quality--; if (quality === 1) { renderer.shadowMap.enabled = false; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); } else { E.PR = 1; renderer.setPixelRatio(1); E.loop.resize(); } } else if (fps > 45) settled = true; }
}
 return {
  get groundStep() { return groundStep; },
  get held() { return held; },
  get navStep() { return navStep; },
  get qualityStep() { return qualityStep; },
  get rotBy() { return rotBy; },
 };
}
