/* ---------- street cats and dogs: a few wander around the settlement you are looking at ---------- */
import { THREE } from './three.js';

const MAX = 26, NEAR = 320, SPREAD = 55; // animals at once; how close the view must be to a settlement; how far they roam from it
const COATS = { dog: ['#c9a36b', '#6b4a2b', '#e8e2d4', '#2e2a26', '#a9733f'], cat: ['#e08a2e', '#3a3a3a', '#f1ede4', '#8d8d8d', '#c7b299'] };

function animal(kind, color) {
  const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color }), s = kind === 'dog' ? 1 : .62;
  const box = (w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w * s, h * s, d * s), m); b.position.set(x * s, y * s, z * s); b.castShadow = true; g.add(b); return b; };
  box(.7, .26, .24, 0, .36, 0); box(.24, .22, .22, .42, .52, 0);                                   // body, head
  if (kind === 'dog') { box(.16, .1, .12, .58, .47, 0); box(.06, .14, .05, .36, .68, .08); box(.06, .14, .05, .36, .68, -.08); box(.3, .06, .06, -.46, .46, 0); }
  else { box(.07, .1, .05, .44, .68, .07); box(.07, .1, .05, .44, .68, -.07); box(.07, .4, .07, -.38, .6, 0); }   // ears, tail up
  [[.24, .09], [.24, -.09], [-.26, .09], [-.26, -.09]].forEach(([x, z]) => box(.07, .26, .07, x, .13, z));          // legs
  return g;
}

/** @param {import('./context').EngineContext} E engine state and functions shared between the engine's modules */
export function installPets(E) {
  const { H, POI, VILIDS, camera, controls, scene, st } = E;
  const pets = []; let home = null, tk = 2;
  // the settlement nearest to the point looked at: diary villages, then towns and villages of the regions
  const nearest = (x, z) => { let best = null, bd = NEAR; const see = (px, pz) => { const d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; best = [px, pz]; } };
    POI.forEach((p) => { if (VILIDS.includes(p.id) || p.id <= 20) see(p.x, p.z); });
    (E.province ? E.province.REGIONS : []).forEach((r) => r.places.forEach((q) => { if (q[3] && q[2] !== 'peak') see(q[0], q[1]); }));
    return best; };
  const spot = (c) => { for (let i = 0; i < 8; i++) { const a = Math.random() * 6.283, d = 4 + Math.random() * SPREAD, x = c[0] + Math.cos(a) * d, z = c[1] + Math.sin(a) * d; if (H(x, z) > -.3) return [x, z]; } return [c[0], c[1]]; };
  const clear = () => { pets.forEach((p) => scene.remove(p.g)); pets.length = 0; home = null; };
  const populate = (c) => { clear(); home = c; for (let i = 0; i < MAX; i++) { const kind = Math.random() < .55 ? 'dog' : 'cat', coat = COATS[kind][Math.floor(Math.random() * 5)], g = animal(kind, coat), [x, z] = spot(c);
      g.scale.setScalar(1.5); g.position.set(x, H(x, z), z); scene.add(g); pets.push({ g, kind, x, z, to: spot(c), wait: Math.random() * 4, sp: kind === 'dog' ? 1.1 + Math.random() * .8 : .8 + Math.random() * .6, ph: Math.random() * 6 }); } };

  const s0 = window._sndStep; window._sndStep = (dt) => { if (s0) s0(dt); tk += dt;
    if (tk > 1.5) { tk = 0; const t = controls.target, close = st.layers.an && Math.hypot(camera.position.x - t.x, camera.position.y - t.y, camera.position.z - t.z) < 900, c = close ? nearest(t.x, t.z) : null;
      if (!c) { if (home) clear(); } else if (!home || Math.hypot(c[0] - home[0], c[1] - home[1]) > 1) populate(c); }
    if (!home) return; dt = Math.min(dt, .05);
    pets.forEach((p) => { if (p.wait > 0) { p.wait -= dt; return; }           // sitting or sniffing around
      const dx = p.to[0] - p.x, dz = p.to[1] - p.z, d = Math.hypot(dx, dz);
      if (d < .6) { p.to = spot(home); p.wait = 1 + Math.random() * (p.kind === 'cat' ? 9 : 4); return; }
      p.x += dx / d * p.sp * dt; p.z += dz / d * p.sp * dt; p.ph += dt * 14;
      p.g.position.set(p.x, H(p.x, p.z) + Math.abs(Math.sin(p.ph)) * .05, p.z); p.g.rotation.y = -Math.atan2(dz, dx); }); };
}
