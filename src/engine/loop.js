/* ---------- loop ---------- */
import { THREE } from './three.js';

/** @param {import('./context').EngineContext} E engine state and functions shared between the engine's modules */
export function installLoop(E) {
 const { $, H, M, PN, POI, ROADMATS, balMesh, birdM, birds, boats, busM, camera, carLG, carM, cars, chMesh, clouds, collect, controls, dMesh, fenMesh, gardMesh, groundStep, moonL, navStep, paint, pampD, pamporovo, parkM, pg, poolMesh, postMesh, precip, qualityStep, renderDiary, renderer, roadY, scene, sightsStep, st, sun, swMesh, train, unitMesh, vrMesh, water } = E;
function resize(){ const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w/h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
function toFlat(root){ const MAP = new Map(); root.traverse(o => { const m = o.material; if (!m || !m.isMeshLambertMaterial || String(m.onBeforeCompile).includes('uNight')) return;
  let n = MAP.get(m); if (!n) { n = new THREE.MeshPhongMaterial({ color: m.color, vertexColors: m.vertexColors, side: m.side, transparent: m.transparent, opacity: m.opacity, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits, emissive: m.emissive, flatShading: true, shininess: 0, specular: 0x000000, depthWrite: m.depthWrite }); MAP.set(m, n); }
  o.material = n; });
 for (let i = 0; i < ROADMATS.length; i++) if (MAP.has(ROADMATS[i])) ROADMATS[i] = MAP.get(ROADMATS[i]);
 root.traverse(o => { if (o.isInstancedMesh && !o.instanceColor) for (let i = 0; i < o.count; i++) o.setColorAt(i, new THREE.Color('#ffffff')); });
 return MAP; }
toFlat(scene);
scene.traverse(o => { if (o.isInstancedMesh) { if (!o.instanceColor) { for (let i = 0; i < o.count; i++) o.setColorAt(i, new THREE.Color('#ffffff')); } } });
paint(); renderDiary();
const v = new THREE.Vector3(), clock = new THREE.Clock();
let errShown = 0;
function showErr(e){ if (errShown++ > 3) return; let b = $('err'); if (!b) { b = document.createElement('pre'); b.id = 'err'; b.style.cssText = 'position:absolute;left:14px;top:140px;max-width:min(520px,calc(100% - 28px));max-height:40%;overflow:auto;background:#fff3f0;color:#7a1f10;border:1px solid #e0a090;border-radius:10px;padding:10px;font:12px/1.4 monospace;white-space:pre-wrap;z-index:9;pointer-events:auto'; document.getElementById('app').appendChild(b); } b.textContent += String(e && (e.stack || e.message) || e).slice(0, 600) + '\n'; }
addEventListener('error', (e) => showErr(e.error || e.message));
addEventListener('unhandledrejection', (e) => showErr(e.reason));
function frame(){
 requestAnimationFrame(frame);
 try { frameBody(); } catch (e) { showErr(e); }
}
function frameBody(){
 const dt = Math.min(.05, clock.getDelta());
 if (E.flight) {
  E.flight.t = Math.min(1, E.flight.t + dt/(E.flight.dur || 1.6)); const e = E.flight.t < .5 ? 2*E.flight.t**2 : 1 - (-2*E.flight.t+2)**2/2;
  controls.target.lerpVectors(E.flight.ft, E.flight.tt, e); camera.position.lerpVectors(E.flight.fc, E.flight.tc, e);
  camera.position.y += Math.sin(e*Math.PI) * (E.flight.dur > 5 ? 2500 : E.flight.dur > 2.5 ? 400 : 40);
  if (E.flight.t >= 1) { if (E.flight.p) collect(E.flight.p); E.flight = null; }
 }
 if (!E.flight && !(window.WALKON && window.WALKON())) { navStep(dt); groundStep(dt); }
 if (window._tourStep) window._tourStep(dt);
 qualityStep(dt);
 if (!E.flight && (E.BGC || window._noBG) && pampD(controls.target.x, controls.target.z) > 120 && !pamporovo.inResBox(controls.target.x, controls.target.z)) { controls.target.x = Math.max(-1890, Math.min(870, controls.target.x)); controls.target.z = Math.max(-470, Math.min(2650, controls.target.z)); }
 controls.update();
 if (window._fogB) { const fd_ = camera.position.distanceTo(controls.target), fk = Math.max(1, fd_/1500)*(fd_ > 5000 ? 5 : 1); scene.fog.near = window._fogB[0]*fk; scene.fog.far = window._fogB[1]*fk; }
 if (window._walkStep) window._walkStep(dt);
 const tgt = controls.target, dist = camera.position.distanceTo(tgt);
 { const nn = dist > 6000 ? 40 : dist > 1500 ? 6 : 1; if (camera.near !== nn) { camera.near = nn; camera.updateProjectionMatrix(); } }
 for (const p of POI) if (!st.visited[p.id] && dist < 120 && Math.hypot(tgt.x-p.x, tgt.z-p.z) < 18) collect(p);
 if (window._sunDir) { sun.position.copy(tgt).add(window._sunDir); sun.target.position.copy(tgt); moonL.position.set(tgt.x - window._sunDir.x, tgt.y + 260, tgt.z - window._sunDir.z + 80); moonL.target.position.copy(tgt); }
 if (precip.visible) {
  const sp = st.weather === 'snih' ? 9 : 70, a = pg.attributes.position.array;
  for (let i = 0; i < PN; i++) { a[i*3+1] -= sp*dt*(.7 + (i%5)*.1); if (st.weather === 'snih') a[i*3] += Math.sin(i + clock.elapsedTime)*dt*1.5; if (a[i*3+1] < 0) a[i*3+1] = 140; }
  pg.attributes.position.needsUpdate = true; precip.position.set(tgt.x, 0, tgt.z);
 }
 water.material.color.set(st.season === 'zima' ? '#a9c4d4' : '#8cc4dc');
 const et = clock.elapsedTime;
 train.position.x += 22*dt; if (train.position.x > 440) train.position.x = -440;
 boats.forEach((b,k) => { b.position.x += (k%2 ? -4 : 4.5)*dt; if (b.position.x > -142) b.position.x = -358; if (b.position.x < -358) b.position.x = -142; });
 const la = carLG.attributes.position.array;
 cars.forEach((c,i) => {
  const L = c.r.L, tot = L[L.length-1]; c.s += c.v*dt; if (c.r.k) { if (c.s > tot) { c.s = tot; c.v = -c.v; } if (c.s < 0) { c.s = 0; c.v = -c.v; } } else c.s = (c.s + tot) % tot;
  let k = 1; while (k < L.length-1 && L[k] < c.s) k++;
  const a = c.r.p[k-1], b = c.r.p[k], f = (c.s - L[k-1]) / Math.max(.001, L[k]-L[k-1]);
  const dx = b[0]-a[0], dz = b[1]-a[1], len = Math.hypot(dx,dz) || 1, side = (c.v > 0 ? 1 : -1) * (c.r.off || 1.2);
  const x = a[0] + dx*f - dz/len*side, z = a[1] + dz*f + dx/len*side, y = c.r.k ? H(x,z) + .14 : roadY(x,z) + .09;
  M.position.set(x, y, z); M.rotation.set(0, -Math.atan2(dz*Math.sign(c.v), dx*Math.sign(c.v)), 0); if (c.bus === undefined) { const k = c.r.k || .5; M.scale.set(k,k,k); M.updateMatrix(); carM.setMatrixAt(i, M.matrix); } else { M.scale.set(.62,.62,.62); M.updateMatrix(); busM.setMatrixAt(c.bus, M.matrix); }
  const lf = c.bus === undefined ? 1.1*(c.r.k || .5) : .85; la[i*3] = x + dx/len*Math.sign(c.v)*lf; la[i*3+1] = y + .4*(c.r.k || .5); la[i*3+2] = z + dz/len*Math.sign(c.v)*lf;
 });
 carM.instanceMatrix.needsUpdate = busM.instanceMatrix.needsUpdate = true; carLG.attributes.position.needsUpdate = true;
 birds.forEach((b,i) => {
  b.a += b.sp*dt; const [fx,fz,fr,fh] = b.f, x = fx + Math.cos(b.a)*fr*b.r, z = fz + Math.sin(b.a)*fr*b.r;
  M.position.set(x, H(fx,fz) + fh + b.h + Math.sin(et*.8+i)*1.5, z); M.rotation.set(0, -b.a, 0);
  M.scale.set(.9 * (.35 + .65*Math.abs(Math.sin(et*7 + i))), 1, .9); M.updateMatrix(); birdM.setMatrixAt(i, M.matrix);
 });
 birdM.instanceMatrix.needsUpdate = true;
 clouds.children.forEach(c => { c.position.x += 3*dt; if (c.position.x > 900) c.position.x = -1920; });
 const W = innerWidth, Hh = innerHeight;
 for (const p of POI) {
  v.set(p.x, p.y, p.z); const d = v.distanceTo(camera.position); v.project(camera);
  const vis = v.z < 1 && d < 520 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
  p.el.style.display = vis ? 'flex' : 'none';
  if (vis) { p.el.style.transform = `translate(${(v.x*.5+.5)*W}px, ${(-v.y*.5+.5)*Hh}px) translate(-50%, ${p.el.classList.contains('vil') ? '-50%' : 'calc(-100% - 25px)'})`; p.el.style.opacity = d > 330 ? .7 : 1; p.el.style.zIndex = String(1000 - Math.round(d)); }
 }
 const near = dist < 380; [vrMesh, postMesh, fenMesh, gardMesh, poolMesh, balMesh, swMesh, dMesh, chMesh, unitMesh, parkM].forEach(m => { if (m) m.visible = near && m.userData.eraOk !== false; });
 sightsStep();
 if (window._pstep) window._pstep(dt, et);
 if (window._lifeStep) window._lifeStep(dt, et);
 if (window._cstep) window._cstep(dt, et);
 if (window._provStep) window._provStep(dt, et);
 if (window._townMgr) window._townMgr(dt);
 if (window._resMgr) window._resMgr(dt);
 if (window._eduStep) window._eduStep();
 if (window._sndStep) window._sndStep(dt);
 if (window._liveStep) window._liveStep(dt);
 renderer.render(scene, camera);
}
 return {
  get frame() { return frame; },
  get resize() { return resize; },
  get showErr() { return showErr; },
  get toFlat() { return toFlat; },
  get v() { return v; },
 };
}
