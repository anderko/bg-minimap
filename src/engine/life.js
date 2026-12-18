/* ---------- life: pedestrians on streets, grazing herds and wild animals ---------- */
import { THREE } from './three.js';

/** @param {import('./context').EngineContext} E engine state and functions shared between the engine's modules */
export function installLife(E) {
 const { C, GLOW, H, M, MAJOR, OCARS, PARK, STR, VCORE, VEX, VIL, camera, controls, eraObj, line, merge, onOR, onRoad, rnd, roadY, scene, sm, st, vck } = E;
{
 const person = (o) => merge([
  [new THREE.BoxGeometry(.13, .42, .09).translate(0, .21, .07), o.leg || '#2d3640'], [new THREE.BoxGeometry(.13, .42, .09).translate(0, .21, -.07), o.leg || '#2d3640'],
  [new THREE.BoxGeometry(.2, .42, .32).translate(0, .62, 0).rotateZ(o.bend || 0), '#ffffff'],
  [new THREE.SphereGeometry(.1, 7, 5).translate((o.bend || 0)*-.75, .92, 0), '#e9c6a5'], [new THREE.SphereGeometry(.105, 7, 4, 0, 6.3, 0, 1.5).translate((o.bend || 0)*-.75, .95, 0), o.hair || '#4a3424'],
  ...(o.extra || [])]);
 const adultG = person({}), elderG = person({ bend: -.28, hair: '#d9d9d9', leg: '#5a5048', extra: [[new THREE.CylinderGeometry(.015, .015, .75, 5).translate(.28, .37, .12), '#6b4a2e']] });
 const kidG = person({ hair: '#8a5a2b', leg: '#3a5a8a', extra: [[new THREE.BoxGeometry(.1, .22, .22).translate(-.15, .65, 0), '#e67e22']] });
 const pramG = person({ extra: [[new THREE.BoxGeometry(.42, .2, .3).translate(.52, .42, 0), '#34495e'], [new THREE.SphereGeometry(.17, 8, 5, 0, 6.3, 0, 1.6).rotateZ(.6).translate(.42, .5, 0), '#34495e'], [new THREE.CylinderGeometry(.015, .015, .32, 4).rotateZ(.9).translate(.22, .6, 0), '#222'], ...[[.37, .13], [.37, -.13], [.68, .13], [.68, -.13]].map(([a, b]) => [new THREE.CylinderGeometry(.07, .07, .03, 8).rotateX(Math.PI/2).translate(a, .07, b), '#111'])] });
 const routes = [];
 const addR = (p, y, off, n) => { const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i-1] + Math.hypot(p[i][0]-p[i-1][0], p[i][1]-p[i-1][1])); if (L[L.length-1] > 12) routes.push({ p, L, len: L[L.length-1], y, off, n }); };
 addR([[5,-22],[4,-5],[3,10],[1,30],[0,45],[-3,62],[-6,75]], 'r', 0, 60);
 addR([[-20,-50],[-10,-38],[0,-30],[12,-34],[25,-44]], 'r', 0, 20);
 if (typeof MAJOR !== 'undefined') MAJOR.forEach(p => { const q = p.filter(([x, z]) => Math.hypot(x, z*1.15) < 280); if (q.length > 1) addR(q, 'r', 3.1, 8); });
 if (E.OSM) { const RW = [1.1, .95, .8, .6, .38, .3, .16]; let k = 0;
  E.OSM.r.forEach(([c, p]) => { if (c < 2 || c > 5 || p.length < 2) return; const m = p[Math.floor(p.length/2)]; if (!VIL.some(v => Math.hypot(m[0]-v[0], m[1]-v[1]) < v[2]*.9)) return; if (k++ % 3) return; addR(p, 'h', RW[c]/2 + .25, 2); }); }
 const totN = routes.reduce((a, r) => a + r.n, 0), KINDS = [];
 const PEDS = []; routes.forEach(r => { for (let i = 0; i < r.n; i++) { const u = rnd(), kind = u < .52 ? 0 : u < .7 ? 1 : u < .88 ? 2 : 3; PEDS.push({ r, s: rnd()*r.len, v: (kind === 1 ? .22 : kind === 2 ? .45 : .35) * (rnd() < .5 ? 1 : -1) * (.8 + rnd()*.4), side: (rnd() < .5 ? 1 : -1) * (r.off || (rnd() - .5)*3), kind, ph: rnd()*6.28, idx: 0 }); } });
 const geos = [adultG, elderG, kidG, pramG], sc = [.55, .52, .36, .55], cnt = [0, 0, 0, 0];
 PEDS.forEach(p => { p.idx = cnt[p.kind]++; });
 const JC = ['#c0392b','#2980b9','#27ae60','#8e44ad','#f39c12','#16a085','#7f8c8d','#d35400','#e84393','#2c3e50','#f1c40f','#ecf0f1'];
 const PM = geos.map((g, k) => { const m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, cnt[k])); for (let i = 0; i < cnt[k]; i++) m.setColorAt(i, C(JC[(i*5 + k*3) % JC.length])); m.castShadow = true; m.frustumCulled = false; scene.add(m); return m; });
 /* herds and wild animals wandering around a home spot */
 const sheepG = merge([[new THREE.SphereGeometry(.45, 8, 6).scale(1.35, .85, .9).translate(0, .62, 0), '#f1eee6'], [new THREE.BoxGeometry(.28, .28, .24).translate(.6, .72, 0), '#3a3430'], ...[[.3,.18],[.3,-.18],[-.3,.18],[-.3,-.18]].map(([a, b]) => [new THREE.BoxGeometry(.09, .36, .09).translate(a, .18, b), '#3a3430'])]);
 const cowG = merge([[new THREE.BoxGeometry(1.5, .75, .65).translate(0, .95, 0), '#ffffff'], [new THREE.BoxGeometry(.45, .4, .4).translate(.92, 1.15, 0), '#ffffff'], [new THREE.BoxGeometry(.25, .06, .06).translate(.95, 1.4, .18), '#e8e0d0'], [new THREE.BoxGeometry(.25, .06, .06).translate(.95, 1.4, -.18), '#e8e0d0'], [new THREE.BoxGeometry(.5, .3, .66).translate(-.2, 1.05, 0), '#3a2a20'], ...[[.55,.22],[.55,-.22],[-.55,.22],[-.55,-.22]].map(([a, b]) => [new THREE.BoxGeometry(.15, .6, .15).translate(a, .3, b), '#5a4a3a'])]);
 const horseG = merge([[new THREE.BoxGeometry(1.5, .6, .5).translate(0, 1.2, 0), '#ffffff'], [new THREE.BoxGeometry(.3, .75, .28).translate(.8, 1.6, 0).rotateZ(-.15), '#ffffff'], [new THREE.BoxGeometry(.5, .25, .25).translate(1.05, 1.95, 0), '#ffffff'], [new THREE.BoxGeometry(.6, .12, .1).translate(.6, 1.95, 0), '#2a1a10'], [new THREE.BoxGeometry(.08, .55, .08).translate(-.8, 1.05, 0).rotateZ(.25), '#2a1a10'], ...[[.55,.16],[.55,-.16],[-.55,.16],[-.55,-.16]].map(([a, b]) => [new THREE.BoxGeometry(.12, .95, .12).translate(a, .47, b), '#ffffff'])]);
 const boarG = merge([[new THREE.BoxGeometry(1.1, .55, .5).translate(0, .62, 0), '#4a3a2e'], [new THREE.BoxGeometry(.45, .4, .38).translate(.7, .6, 0), '#3e3026'], [new THREE.BoxGeometry(.18, .18, .22).translate(.98, .52, 0), '#2a201a'], [new THREE.BoxGeometry(.2, .05, .04).translate(.95, .55, .14), '#efe6d0'], [new THREE.BoxGeometry(.2, .05, .04).translate(.95, .55, -.14), '#efe6d0'], ...[[.35,.16],[.35,-.16],[-.35,.16],[-.35,-.16]].map(([a, b]) => [new THREE.BoxGeometry(.11, .4, .11).translate(a, .2, b), '#2a201a'])]);
 const foxG = merge([[new THREE.BoxGeometry(.8, .3, .26).translate(0, .45, 0), '#d2691e'], [new THREE.BoxGeometry(.3, .26, .24).translate(.5, .58, 0), '#d2691e'], [new THREE.BoxGeometry(.18, .12, .12).translate(.7, .54, 0), '#f4e9dc'], [new THREE.ConeGeometry(.06, .15, 4).translate(.48, .78, .07), '#3a2416'], [new THREE.ConeGeometry(.06, .15, 4).translate(.48, .78, -.07), '#3a2416'], [new THREE.CylinderGeometry(.09, .03, .6, 6).rotateZ(1.2).translate(-.62, .45, 0), '#d2691e'], [new THREE.SphereGeometry(.07, 6, 4).translate(-.9, .36, 0), '#f4e9dc'], ...[[.28,.09],[.28,-.09],[-.28,.09],[-.28,-.09]].map(([a, b]) => [new THREE.BoxGeometry(.07, .32, .07).translate(a, .16, b), '#2a1a10'])]);
 const shepG = person({ hair: '#3a2a1a', leg: '#4a3a2a', extra: [[new THREE.CylinderGeometry(.02, .02, 1.2, 5).translate(.25, .6, .1), '#6b4a2e']] });
 const HERD = { sheep: [], cow: [], horse: [], boar: [], fox: [], shep: [] };
 const okSpot = (x, z) => !VCORE.has(vck(x, z)) && !onRoad(x, z, 3) && !(typeof onOR === 'function' && onOR(x, z, 2)) && H(x, z) > .5;
 const findSpot = (test, n) => { const out = []; let t = 0; while (out.length < n && t++ < 6000) { const v = VIL[Math.floor(rnd()*VIL.length)] || [0, 0, 60]; const a = rnd()*6.28, d = (v[2] || 60) + 25 + rnd()*260, x = v[0] + Math.cos(a)*d, z = v[1] + Math.sin(a)*d; if (x < -1880 || x > 860 || z < -460 || z > 2640) continue; const h = H(x, z); if (okSpot(x, z) && test(h, x, z)) out.push([x, z]); } return out; };
 const flock = (kind, homes, n, spread, R) => homes.forEach(([x, z], g) => { for (let i = 0; i < n; i++) HERD[kind].push({ hx: x + (rnd() - .5)*spread, hz: z + (rnd() - .5)*spread, x: x, z: z, a: rnd()*6.28, R, sp: kind === 'fox' ? .9 : kind === 'boar' ? .5 : .12, wait: rnd()*5, g }); });
 const sheepHomes = findSpot((h) => h > 6*VEX && h < 60*VEX, 9), cowHomes = findSpot((h, x, z) => h < 12*VEX && Math.hypot(x, z*1.15) > 360, 7), horseHomes = findSpot((h) => h < 20*VEX, 5), boarHomes = findSpot((h) => h > 20*VEX, 7), foxHomes = findSpot(() => true, 9);
 flock('sheep', sheepHomes, 10, 9, 7); flock('cow', cowHomes, 5, 7, 6); flock('horse', horseHomes, 2, 4, 6); flock('boar', boarHomes, 3, 4, 12); flock('fox', foxHomes, 1, 0, 22);
 sheepHomes.forEach(([x, z]) => HERD.shep.push({ hx: x + 6, hz: z + 4, x: x + 6, z: z + 4, a: 0, R: 4, sp: .2, wait: 3 }));
 const COWC = ['#f4f1ea', '#7a4a2a', '#2d2a28', '#c8a070'], HORC = ['#7a4a2a', '#3a2a20', '#c9b08a', '#efe9df'];
 const HM = { sheep: [sheepG, .5], cow: [cowG, .5], horse: [horseG, .5], boar: [boarG, .5], fox: [foxG, .5], shep: [shepG, .55] };
 const HMM = {}; for (const k in HM) { const arr = HERD[k], m = new THREE.InstancedMesh(HM[k][0], new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, arr.length)); arr.forEach((q, i) => m.setColorAt(i, C(k === 'cow' ? COWC[i % 4] : k === 'horse' ? HORC[(i + q.g) % 4] : k === 'shep' ? '#6b5a3a' : '#ffffff'))); m.castShadow = true; m.frustumCulled = false; scene.add(m); HMM[k] = m; if (k !== 'shep') arr.forEach((q, i) => { if (k === 'fox' || i % (k === 'sheep' ? 10 : k === 'cow' ? 5 : k === 'horse' ? 2 : 3) === 0) E.SIGHTS.push([q.hx, q.hz, 'an', '', '', 0, k, i]); }); }
 window._lifeStep = (dt, et) => {
  const tg = controls.target, cd = camera.position.distanceTo(tg), show = cd < 650;
  const a = (st.time-6)/12*Math.PI, day = sm(-.12, .25, Math.sin(a)), wet = st.weather === 'dest' || st.weather === 'snih' ? .45 : 1, frac = Math.min(1, (.2 + .8*day) * wet);
  PM.forEach((m, k) => { m.visible = show; m.count = Math.max(0, Math.round(cnt[k]*frac)); });
  for (const k in HMM) HMM[k].visible = show && !(k === 'cow' || k === 'horse' || k === 'sheep' || k === 'shep') || (show && st.season !== 'zima');
  if (!show) return;
  PEDS.forEach(p => { if (p.idx >= PM[p.kind].count) return; const r = p.r; p.s += p.v*dt; if (p.s > r.len || p.s < 0) { p.v = -p.v; p.s = Math.max(0, Math.min(r.len, p.s)); }
   if (Math.abs(r.p[0][0] - tg.x) + Math.abs(r.p[0][1] - tg.z) > 900) return;
   let j = 1; while (j < r.p.length - 1 && r.L[j] < p.s) j++; const A = r.p[j-1], B = r.p[j], f = (p.s - r.L[j-1]) / Math.max(.001, r.L[j] - r.L[j-1]), dx = B[0]-A[0], dz = B[1]-A[1], l = Math.hypot(dx, dz) || 1;
   const side = r.off ? (p.v > 0 ? 1 : -1) * r.off : p.side, x = A[0] + dx*f - dz/l*side, z = A[1] + dz*f + dx/l*side, y = (r.y === 'r' ? roadY(x, z) + (r.off ? .32 : .06) : H(x, z) + .05) + Math.abs(Math.sin(et*7 + p.ph))*.025;
   const s = sc[p.kind]; M.position.set(x, y, z); M.rotation.set(0, -Math.atan2(dz*Math.sign(p.v), dx*Math.sign(p.v)), 0); M.scale.set(s, s, s); M.updateMatrix(); PM[p.kind].setMatrixAt(p.idx, M.matrix); });
  PM.forEach(m => { m.instanceMatrix.needsUpdate = true; });
  for (const k in HERD) { const m = HMM[k], s = HM[k][1]; if (!m.visible) continue; HERD[k].forEach((q, i) => {
   if (q.wait > 0) q.wait -= dt; else { q.x += Math.cos(q.a)*q.sp*dt*3; q.z += Math.sin(q.a)*q.sp*dt*3; const d = Math.hypot(q.x - q.hx, q.z - q.hz); if (d > q.R) q.a = Math.atan2(q.hz - q.z, q.hx - q.x) + (rnd() - .5); if (rnd() < dt*.4) { q.wait = 1 + rnd()*(k === 'fox' ? 2 : 6); q.a += (rnd() - .5)*2; } }
   const graze = q.wait > 0 && (k === 'sheep' || k === 'cow' || k === 'horse') ? .25 : 0;
   M.position.set(q.x, H(q.x, q.z) - .03, q.z); M.rotation.set(0, -q.a, -graze); M.scale.set(s, s, s); M.updateMatrix(); m.setMatrixAt(i, M.matrix); });
   m.instanceMatrix.needsUpdate = true; }
 };
}

{ const bx = 828, bz = 2223, by = H(bx, bz), wall = '#efe6d6', roof = '#a4472b';
 const mon = new THREE.Mesh(merge([[new THREE.BoxGeometry(7, 1.6, .8).translate(0, .8, -3), wall], [new THREE.BoxGeometry(7, 1.6, .8).translate(0, .8, 3), wall], [new THREE.BoxGeometry(.8, 1.6, 6.8).translate(-3.5, .8, 0), wall], [new THREE.BoxGeometry(.8, 1.6, 6.8).translate(3.5, .8, 0), wall],
  [new THREE.BoxGeometry(7.3, .3, 1.1).translate(0, 1.75, -3), roof], [new THREE.BoxGeometry(7.3, .3, 1.1).translate(0, 1.75, 3), roof], [new THREE.BoxGeometry(1.1, .3, 7.1).translate(-3.5, 1.75, 0), roof], [new THREE.BoxGeometry(1.1, .3, 7.1).translate(3.5, 1.75, 0), roof],
  [new THREE.BoxGeometry(1.6, 1.8, 2.8).translate(0, .9, 0), '#d9b99a'], [new THREE.BoxGeometry(1.8, .3, 3).translate(0, 1.95, 0), roof], [new THREE.CylinderGeometry(.6, .6, 1, 8).translate(0, 2.5, 0), '#d9b99a'], [new THREE.SphereGeometry(.68, 8, 5, 0, 6.3, 0, 1.6).translate(0, 3, 0), '#6b8f71'], [new THREE.BoxGeometry(.06, .5, .06).translate(0, 3.9, 0), '#d4af37'], [new THREE.BoxGeometry(.3, .06, .06).translate(0, 3.95, 0), '#d4af37'],
  [new THREE.BoxGeometry(.9, 2.6, .9).translate(-1.8, 1.3, 1.6), '#d9b99a'], [new THREE.ConeGeometry(.75, .8, 4).rotateY(Math.PI/4).translate(-1.8, 3, 1.6), roof]]), new THREE.MeshLambertMaterial({ vertexColors: true }));
 mon.position.set(bx, by - .2, bz); mon.rotation.y = .3; mon.castShadow = true; scene.add(mon); eraObj(mon, 3); }
/* props that show what a building is for: parasols at restaurants and cafes, barrels at pubs and wineries, signs at hotels, crosses at pharmacies, columns at museums, canopies at fuel stations */
const PROPG = (() => { const par = (x, z, c) => [[new THREE.CylinderGeometry(.02, .02, .75, 5).translate(x, .37, z), '#e6e6e6'], [new THREE.ConeGeometry(.42, .22, 8).translate(x, .82, z), c], [new THREE.CylinderGeometry(.16, .16, .03, 8).translate(x, .32, z), '#f4f1e6'], [new THREE.BoxGeometry(.1, .2, .1).translate(x + .28, .1, z), '#6b4a2e'], [new THREE.BoxGeometry(.1, .2, .1).translate(x - .28, .1, z), '#6b4a2e']];
 const sign = (c, h) => [[new THREE.CylinderGeometry(.025, .025, h, 5).translate(0, h/2, 0), '#59606a'], [new THREE.BoxGeometry(.55, .36, .06).translate(0, h + .1, 0), c]];
 return {
  food: merge([...par(0, 0, '#d9432f'), ...par(.95, .25, '#f4f1e6'), ...par(.4, -.85, '#d9432f')]),
  cafe: merge([...par(0, 0, '#c59d5f'), ...par(.9, .2, '#6f4e37'), [new THREE.BoxGeometry(.5, .35, .05).translate(-.6, .5, 0), '#3a2a20']]),
  bar: merge([[new THREE.CylinderGeometry(.2, .2, .38, 10).translate(0, .19, 0), '#7a4a2a'], [new THREE.CylinderGeometry(.21, .21, .04, 10).translate(0, .1, 0), '#3a3f4a'], [new THREE.CylinderGeometry(.21, .21, .04, 10).translate(0, .28, 0), '#3a3f4a'], [new THREE.CylinderGeometry(.2, .2, .38, 10).rotateZ(Math.PI/2).translate(.55, .2, .1), '#8a5a3a'], ...sign('#8e1b4a', 1.1).map(([g, c]) => [g.translate(-.5, 0, 0), c])]),
  stay: merge([...sign('#00838f', 1.5), [new THREE.BoxGeometry(.06, .22, .07).translate(-.12, 1.6, 0), '#ffffff'], [new THREE.BoxGeometry(.06, .22, .07).translate(.12, 1.6, 0), '#ffffff'], [new THREE.BoxGeometry(.24, .06, .07).translate(0, 1.6, 0), '#ffffff'], [new THREE.CylinderGeometry(.015, .015, 1.9, 4).translate(.7, .95, 0), '#ddd'], [new THREE.BoxGeometry(.4, .24, .02).translate(.9, 1.75, 0), '#d9432f'], [new THREE.CylinderGeometry(.015, .015, 1.9, 4).translate(1.2, .95, 0), '#ddd'], [new THREE.BoxGeometry(.4, .24, .02).translate(1.4, 1.75, 0), '#2e86de']]),
  pharm: merge([[new THREE.CylinderGeometry(.025, .025, 1.3, 5).translate(0, .65, 0), '#59606a'], [new THREE.BoxGeometry(.5, .16, .08).translate(0, 1.45, 0), '#27ae60'], [new THREE.BoxGeometry(.16, .5, .08).translate(0, 1.45, 0), '#27ae60']]),
  culture: merge([...[-.6, -.2, .2, .6].map(x => [new THREE.CylinderGeometry(.07, .08, 1.1, 8).translate(x, .55, 0), '#f1ece2']), [new THREE.BoxGeometry(1.6, .12, .35).translate(0, 1.16, 0), '#f1ece2'], [new THREE.CylinderGeometry(.01, .9, .4, 3, 1).rotateY(Math.PI/2).scale(1, 1, .2).translate(0, 1.42, 0), '#e2d9c8'], [new THREE.BoxGeometry(1.7, .08, .5).translate(0, .04, 0), '#cfc6b4']]),
  fuel: merge([[new THREE.BoxGeometry(1.8, .1, 1.1).translate(0, 1.1, 0), '#d9432f'], [new THREE.BoxGeometry(1.7, .06, 1).translate(0, 1.02, 0), '#f4f1e6'], [new THREE.CylinderGeometry(.05, .05, 1.05, 6).translate(-.7, .52, 0), '#ddd'], [new THREE.CylinderGeometry(.05, .05, 1.05, 6).translate(.7, .52, 0), '#ddd'], [new THREE.BoxGeometry(.2, .45, .15).translate(-.2, .22, 0), '#2e86de'], [new THREE.BoxGeometry(.2, .45, .15).translate(.2, .22, 0), '#2e86de']])
 }; })();
const PROPKIND = { restaurant: 'food', fast_food: 'food', food_court: 'food', cafe: 'cafe', ice_cream: 'cafe', bakery: 'cafe', bar: 'bar', pub: 'bar', winery: 'bar', hotel: 'stay', guest_house: 'stay', hostel: 'stay', motel: 'stay', pharmacy: 'pharm', hospital: 'pharm', clinic: 'pharm', doctors: 'pharm', museum: 'culture', theatre: 'culture', library: 'culture', arts_centre: 'culture', community_centre: 'culture', townhall: 'culture', fuel: 'fuel', fo: 'food', ca: 'cafe', st: 'stay', wi: 'bar', mu: 'culture', cc: 'culture' };
function makeProps(items, hf, parent){ const by = {}; items.forEach(([x, z, t]) => { const k = PROPKIND[t]; if (k) (by[k] = by[k] || []).push([x, z]); }); const out = [];
 for (const k in by) { const m = new THREE.InstancedMesh(PROPG[k], new THREE.MeshLambertMaterial({ vertexColors: true }), by[k].length); by[k].forEach(([x, z], i) => { const a = (x*7.3 + z*3.1) % 6.28, px = x + Math.cos(a)*.5, pz = z + Math.sin(a)*.5; M.position.set(px, hf(px, pz), pz); M.rotation.set(0, a, 0); M.scale.set(1.15, 1.15, 1.15); M.updateMatrix(); m.setMatrixAt(i, M.matrix); m.setColorAt(i, C('#ffffff')); }); m.castShadow = true; parent.add(m); out.push(m); }
 return out; }
makeProps(E.SIGHTS.filter(q => q[0] > -1890 && q[0] < 870 && q[1] > -470 && q[1] < 2650), (x, z) => H(x, z) + .05, scene).forEach(m => eraObj(m, 5));
/* sights in 3D: ruins, monuments, waterfalls */
{
 const RU = [], MO = [], WF = [];
 E.SIGHTS.forEach(([x, z, c]) => { if (c === 'ru') RU.push([x, z]); else if (c === 'mo') MO.push([x, z]); else if (c === 'wf') WF.push([x, z]); });
 const ruG = merge([[new THREE.BoxGeometry(2.2,.9,.45).translate(0,.45,-1), '#b3a68e'], [new THREE.BoxGeometry(.45,1.4,2.2).translate(-1,.7,0), '#a89c84'], [new THREE.BoxGeometry(1.2,.5,.45).translate(.6,.25,1), '#b8ab93'], [new THREE.BoxGeometry(.6,1.9,.6).translate(-1,.95,-1), '#9e927b'], [new THREE.BoxGeometry(.5,.35,.5).translate(1.1,.17,-.2), '#a89c84']]);
 const ruM = new THREE.InstancedMesh(ruG, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, RU.length));
 RU.forEach(([x, z], i) => { M.position.set(x, H(x, z) - .1, z); M.rotation.set(0, (x*7 + z*3) % 6.28, 0); M.scale.set(1.3,1.3,1.3); M.updateMatrix(); ruM.setMatrixAt(i, M.matrix); });
 ruM.count = RU.length;
 const moG = merge([[new THREE.BoxGeometry(1.1,.35,1.1).translate(0,.17,0), '#c9c4b8'], [new THREE.CylinderGeometry(.18,.32,2.6,4).rotateY(Math.PI/4).translate(0,1.65,0), '#e6e1d6']]);
 const moM = new THREE.InstancedMesh(moG, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, MO.length));
 MO.forEach(([x, z], i) => { M.position.set(x, H(x, z), z); M.rotation.set(0,0,0); M.scale.set(1,1,1); M.updateMatrix(); moM.setMatrixAt(i, M.matrix); });
 moM.count = MO.length;
 const wfMat = new THREE.MeshBasicMaterial({ color: '#dff1fb', transparent: true, opacity: .85, side: THREE.DoubleSide });
 WF.forEach(([x, z]) => { const y = H(x, z); const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 6), wfMat); pl.position.set(x, y + 3, z); pl.rotation.y = (x + z) % 3; scene.add(pl); const pool = new THREE.Mesh(new THREE.CircleGeometry(1.6, 14), new THREE.MeshLambertMaterial({ color: '#6fb0d8' })); pool.rotation.x = -Math.PI/2; pool.position.set(x, y + .15, z); scene.add(pool); });
 ruM.castShadow = moM.castShadow = true; scene.add(ruM, moM); eraObj(ruM, 1); eraObj(moM, 5);
 /* Via Diagonalis – the Roman road through Philippopolis (approximate line) */
 const vd = line([[-1900,-130],[-1300,-90],[-800,-50],[-300,-10],[0,15],[400,40],[880,60]]), VDs = [];
 for (let i = 0; i < vd.length-1; i++) VDs.push([vd[i], vd[i+1]]);
 const vdM = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1), new THREE.MeshLambertMaterial({ color: '#a39684' }), VDs.length);
 VDs.forEach(([a, b], i) => { const mx = (a[0]+b[0])/2, mz = (a[1]+b[1])/2; M.position.set(mx, Math.max(H(mx, mz), .2) + .12, mz); M.rotation.set(0, -Math.atan2(b[1]-a[1], b[0]-a[0]), 0); M.scale.set(Math.hypot(b[0]-a[0], b[1]-a[1]) + .5, .15, 1.4); M.updateMatrix(); vdM.setMatrixAt(i, M.matrix); });
 scene.add(vdM); eraObj(vdM, 2, 4);
 /* Thracian huts around Nebet Tepe and the burial mounds */
 const HUTS = [];
 for (let k = 0; k < 14; k++) { const a = k/14*6.28 + rnd()*.3, r = 13 + rnd()*9; HUTS.push([35 + Math.cos(a)*r, -80 + Math.sin(a)*r]); }
 E.SIGHTS.filter(q => q[2] === 'ru' && /tumulus|thracian/.test(q[6] || '')).slice(0, 25).forEach(([x, z]) => { for (let k = 0; k < 3; k++) HUTS.push([x + 6 + (rnd()-.5)*8, z + (rnd()-.5)*8]); });
 const hutG = merge([[new THREE.CylinderGeometry(.9,.95,.8,10).translate(0,.4,0), '#b59a73'], [new THREE.ConeGeometry(1.15,1,10).translate(0,1.3,0), '#8f7a4c']]);
 const hutM = new THREE.InstancedMesh(hutG, new THREE.MeshLambertMaterial({ vertexColors: true }), HUTS.length);
 HUTS.forEach(([x, z], i) => { M.position.set(x, H(x, z) - .05, z); M.rotation.set(0, 0, 0); M.scale.set(1,1,1); M.updateMatrix(); hutM.setMatrixAt(i, M.matrix); });
 hutM.castShadow = true; scene.add(hutM); eraObj(hutM, 1, 1);
}
/* Parvenetska reka ribbon */
{ const pos = [], idx = []; STR.forEach(([x,z], i) => { const n = STR[Math.min(i+1, STR.length-1)], q = STR[Math.max(i-1,0)], dx = n[0]-q[0], dz = n[1]-q[1], l = Math.hypot(dx,dz) || 1, w = E.OSM ? .45 + i/STR.length*.5 : 1.8 + i/STR.length*1.5; const y = H(x,z) + .12; pos.push(x - dz/l*w, y, z + dx/l*w, x + dz/l*w, y, z - dx/l*w); if (i) { const a = (i-1)*2; idx.push(a, a+1, a+2, a+1, a+3, a+2); } });
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setIndex(idx); sg.computeVertexNormals();
  scene.add(new THREE.Mesh(sg, new THREE.MeshLambertMaterial({ color: '#5a8fb8', side: THREE.DoubleSide }))); }
/* train, boats, cars, birds, clouds */
const train = new THREE.Group();
for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(7,1.6,1.6), new THREE.MeshLambertMaterial({ color: k ? '#2f6a8f' : '#d9472b' })); m.position.x = -k*7.6; m.castShadow = true; train.add(m); }
train.position.set(-400, H(0,150)+1.2, 150); scene.add(train); eraObj(train, 5);
const boats = [0,1,2,3].map(k => { const m = new THREE.Mesh(new THREE.BoxGeometry(4,.35,.6), new THREE.MeshLambertMaterial({ color: k%2 ? '#f2f2ee' : '#e3a21a' })); m.position.set(-350 + k*55, -1.35, -156 + (k%2 ? 2 : -2)); scene.add(m); eraObj(m, 5); return m; });
const CARS = MAJOR.map(p => { const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i-1] + Math.hypot(p[i][0]-p[i-1][0], p[i][1]-p[i-1][1])); return { p, L }; });
const prof = new THREE.Shape(); [[-1,.18],[1.02,.18],[1.05,.48],[.55,.55],[.28,.88],[-.55,.88],[-.85,.55],[-1.05,.5]].forEach(([a,b],i) => i ? prof.lineTo(a,b) : prof.moveTo(a,b)); prof.closePath();
const body = new THREE.ExtrudeGeometry(prof, { depth: .86, bevelEnabled: true, bevelThickness: .06, bevelSize: .05, bevelSegments: 2 }).translate(0,0,-.43);
const wheel = (x,z) => [new THREE.CylinderGeometry(.21,.21,.16,10).rotateX(Math.PI/2).translate(x,.21,z), '#1d1f22'];
const carG = merge([[body, '#ffffff'], [new THREE.BoxGeometry(.75,.28,1.0).translate(-.13,.7,0), '#2a3540'], [new THREE.BoxGeometry(.05,.2,.8).translate(1.08,.38,0), '#f4f0d0'], wheel(.62,.46), wheel(.62,-.46), wheel(-.62,.46), wheel(-.62,-.46)]);
const busG = merge([[new THREE.BoxGeometry(2.6,1,1).translate(0,.72,0), '#ffffff'], [new THREE.BoxGeometry(2.5,.32,1.04).translate(0,.95,0), '#25313b'], [new THREE.BoxGeometry(.05,.55,.9).translate(1.31,.85,0), '#25313b'], wheel(.85,.48), wheel(.85,-.48), wheel(-.8,.48), wheel(-.8,-.48)]);
const NC = 280, NBUS = 26, carMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const carM = new THREE.InstancedMesh(carG, carMat, NC), busM = new THREE.InstancedMesh(busG, carMat, NBUS);
for (let i = 0; i < NBUS; i++) busM.setColorAt(i, C(i % 3 ? '#e3b21f' : '#f2f2ee'));
busM.castShadow = true; scene.add(busM); eraObj(busM, 5);
const parkM = new THREE.InstancedMesh(carG, carMat, Math.max(1, PARK.length));
const parkCols = ['#c8372b','#f2f2ee','#2b2f36','#2f5d8e','#9aa1a8','#d8d4cc','#4a6e3c','#7a1f2b'];
PARK.forEach((q,i) => { M.position.set(q[0], H(q[0],q[1]), q[1]); M.rotation.set(0,q[2],0); M.scale.set(.5,.5,.5); M.updateMatrix(); parkM.setMatrixAt(i, M.matrix); parkM.setColorAt(i, C(parkCols[q[3]])); });
if (!PARK.length) { parkM.setColorAt(0, C('#fff')); parkM.count = 0; }
scene.add(parkM); eraObj(parkM, 5);
const cars = []; const carCols = ['#c8372b','#f2f2ee','#2b2f36','#2f5d8e','#9aa1a8','#d8d4cc','#4a6e3c','#7a1f2b'];
const OCW = OCARS.flatMap(r => Array(r.w).fill(r));
for (let i = 0; i < NC; i++) { const r = i >= 150 && OCW.length ? OCW[(rnd()*OCW.length)|0] : CARS[i % CARS.length]; cars.push({ r, s: rnd()*r.L[r.L.length-1], v: (6 + rnd()*7) * (rnd() < .5 ? 1 : -1) }); carM.setColorAt(i, C(carCols[i % 8])); }
for (let j = 0; j < NBUS; j++) { const r = CARS[(j*5) % CARS.length]; cars.push({ r, s: rnd()*r.L[r.L.length-1], v: (5 + rnd()*2) * (j % 2 ? 1 : -1), bus: j }); }
scene.add(carM); eraObj(carM, 5);
const carLG = new THREE.BufferGeometry(); carLG.setAttribute('position', new THREE.BufferAttribute(new Float32Array((NC+NBUS)*3), 3));
const carLM = new THREE.PointsMaterial({ color: '#fff1c4', size: 1.1, map: GLOW, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
const carL = new THREE.Points(carLG, carLM); carL.frustumCulled = false; scene.add(carL); eraObj(carL, 5);
const birdG = new THREE.BufferGeometry(); birdG.setAttribute('position', new THREE.Float32BufferAttribute([-1,0,-.4, 0,0,.5, 0,0,-.2, 0,0,-.2, 0,0,.5, 1,0,-.4], 3)); birdG.computeVertexNormals();
const FLOCKS = [[35,-80,26,22],[-838,1071,40,20],[-712,748,45,20]];
const NB = 45, birdM = new THREE.InstancedMesh(birdG, new THREE.MeshBasicMaterial({ color: '#2b2f36', side: THREE.DoubleSide }), NB);
birdM.frustumCulled = false; scene.add(birdM);
const birds = Array.from({ length: NB }, (_, i) => ({ f: FLOCKS[i % 3], a: rnd()*6.28, r: .6 + rnd()*.5, h: rnd()*6, sp: .25 + rnd()*.2 }));
const clouds = new THREE.Group(), cMat = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: .9 });
for (let k = 0; k < 44; k++) { const c = new THREE.Group(); for (let j = 0; j < 5; j++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(8 + rnd()*7, 1), cMat); m.position.set(j*9 - 18, rnd()*4, (rnd()-.5)*10); m.scale.y = .55; c.add(m); } c.position.set(-1900 + rnd()*2780, 260 + rnd()*70, -480 + rnd()*3140); c.userData.k = k; clouds.add(c); }
scene.add(clouds);

/* precipitation */
const PN = 5000, pg = new THREE.BufferGeometry(), pp = new Float32Array(PN*3);
for (let i = 0; i < PN; i++) { pp[i*3] = (rnd()-.5)*300; pp[i*3+1] = rnd()*140; pp[i*3+2] = (rnd()-.5)*300; }
pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
const pMat = new THREE.PointsMaterial({ color: '#ffffff', size: 1, transparent: true, opacity: .8, depthWrite: false });
const precip = new THREE.Points(pg, pMat); precip.frustumCulled = false; scene.add(precip);

/* lights */
const hemi = new THREE.HemisphereLight('#cfe6ff', '#6b5a3a', .6); scene.add(hemi);
const moonL = new THREE.DirectionalLight('#a9bde8', 0); scene.add(moonL, moonL.target);
const sun = new THREE.DirectionalLight('#fff3dc', 1); sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left:-110, right:110, top:110, bottom:-110, near:10, far:900 });
sun.shadow.bias = -.0008; scene.add(sun, sun.target);
scene.fog = new THREE.Fog('#93c6ea', 400, 1200);

 return {
  get PN() { return PN; },
  get birdM() { return birdM; },
  get birds() { return birds; },
  get boats() { return boats; },
  get busM() { return busM; },
  get cMat() { return cMat; },
  get carLG() { return carLG; },
  get carLM() { return carLM; },
  get carM() { return carM; },
  get cars() { return cars; },
  get clouds() { return clouds; },
  get hemi() { return hemi; },
  get makeProps() { return makeProps; },
  get moonL() { return moonL; },
  get pMat() { return pMat; },
  get parkM() { return parkM; },
  get pg() { return pg; },
  get precip() { return precip; },
  get sun() { return sun; },
  get train() { return train; },
 };
}
