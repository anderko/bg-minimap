/* ---------- Pamporovo ski resort: real OSM pistes, lifts, buildings; skiers and chairlift riders ---------- */
import { THREE } from './three.js';

/** @param {import('./context').EngineContext} E engine state and functions shared between the engine's modules */
export function installPamporovo(E) {
 const { $, C, M, PATCHES, ROADMATS, VEX, bgName, camera, carLM, controls, lampM, lowpoly, merge, nz, patchH, ridge, rock, scene, sm, snowC, st, winMat } = E;
const RESORTS = [];
function buildResort(PAMP){
 const PSTEP = { on: false }, pampH = (x, z) => patchH(PAMP.dem, x, z), TLINE = PAMP.key === 'pamporovo' ? 1880 : PAMP.key === 'chepelare' ? 1900 : 2080;
 const D = PAMP.dem, PW = (D.nx - 1)*D.dx, PD = (D.nz - 1)*D.dx;
 const pg = new THREE.Group(); scene.add(pg);
 /* terrain patch on the exact DEM grid */
 const ptg = new THREE.PlaneGeometry(PW, PD, D.nx - 1, D.nz - 1); ptg.rotateX(-Math.PI/2); ptg.translate(D.x0 + PW/2, 0, D.z0 + PD/2);
 const ptp = ptg.attributes.position;
 for (let i = 0; i < ptp.count; i++) ptp.setY(i, pampH(ptp.getX(i), ptp.getZ(i)));
 ptg.computeVertexNormals(); ptg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(ptp.count*3), 3));
 const pTer = new THREE.Mesh(ptg, lowpoly(5)); pTer.receiveShadow = true; pg.add(pTer);
 /* occupancy grids (2.5 units) for pistes, lifts, roads, buildings */
 const G = 2.5, GX = Math.ceil(PW/G) + 1, GZ = Math.ceil(PD/G) + 1;
 const gPiste = new Uint8Array(GX*GZ), gClear = new Uint8Array(GX*GZ);
 const gi = (x, z) => { const i = Math.round((x - D.x0)/G), j = Math.round((z - D.z0)/G); return i < 0 || j < 0 || i >= GX || j >= GZ ? -1 : j*GX + i; };
 const segD = (px, pz, a, b) => { const dx = b[0]-a[0], dz = b[1]-a[1], l = dx*dx + dz*dz || 1, t = Math.max(0, Math.min(1, ((px-a[0])*dx + (pz-a[1])*dz)/l)); return Math.hypot(px - a[0] - dx*t, pz - a[1] - dz*t); };
 function stamp(arr, p, r, v){ for (let k = 1; k < p.length; k++) { const a = p[k-1], b = p[k];
  const i0 = Math.floor((Math.min(a[0],b[0]) - r - D.x0)/G), i1 = Math.ceil((Math.max(a[0],b[0]) + r - D.x0)/G), j0 = Math.floor((Math.min(a[1],b[1]) - r - D.z0)/G), j1 = Math.ceil((Math.max(a[1],b[1]) + r - D.z0)/G);
  for (let j = Math.max(0, j0); j <= Math.min(GZ-1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(GX-1, i1); i++) if (segD(D.x0 + i*G, D.z0 + j*G, a, b) < r) arr[j*GX + i] = Math.max(arr[j*GX + i], v); } }
 const PW_ = { novice: 2.8, easy: 2.8, intermediate: 2.4, advanced: 2.1, expert: 1.8, freeride: 1.8 };
 const PCOL = { novice: '#2e9b4f', easy: '#2f6fd6', intermediate: '#d23a2e', advanced: '#1d1d1d', expert: '#1d1d1d', freeride: '#e67e22', '': '#2f6fd6' };
 const pistes = PAMP.pistes.filter(p => p.ty === 'downhill' && p.p.length > 1);
 pistes.forEach(p => { p.w = PW_[p.d] || 2.6; stamp(gPiste, p.p, p.w, 1); stamp(gClear, p.p, p.w + 1.2, 1); });
 PAMP.lifts.forEach(l => stamp(gClear, l.p, 2.2, 1));
 PAMP.roads.forEach(r => stamp(gClear, r.p, r.t === 'path' || r.t === 'footway' || r.t === 'track' ? .9 : 1.8, 1));
 PAMP.bld.forEach(b => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; b.p.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }); for (let x = x0 - 1.5; x <= x1 + 1.5; x += G) for (let z = z0 - 1.5; z <= z1 + 1.5; z += G) { const k = gi(x, z); if (k >= 0) gClear[k] = 1; } });
 /* ribbons draped on the terrain */
 function ribbon(p, w, lift, cols){
  const pts = []; for (let k = 1; k < p.length; k++) { const a = p[k-1], b = p[k], n = Math.max(1, Math.ceil(Math.hypot(b[0]-a[0], b[1]-a[1])/1.5)); for (let s = 0; s < n; s++) pts.push([a[0] + (b[0]-a[0])*s/n, a[1] + (b[1]-a[1])*s/n]); }
  pts.push(p[p.length-1]); const P = [], Cc = [];
  const L = pts.map((q, k) => { const a = pts[Math.max(0, k-1)], b = pts[Math.min(pts.length-1, k+1)], dx = b[0]-a[0], dz = b[1]-a[1], l = Math.hypot(dx, dz) || 1; return [[q[0] - dz/l*w, q[1] + dx/l*w], [q[0] + dz/l*w, q[1] - dx/l*w]]; });
  for (let k = 1; k < L.length; k++) { const [a0, a1] = L[k-1], [b0, b1] = L[k]; for (const q of [a0, a1, b1, a0, b1, b0]) { P.push(q[0], pampH(q[0], q[1]) + lift, q[1]); Cc.push(...cols); } }
  return [P, Cc];
 }
 function ribbonMesh(list, mat){ const P = [], Cc = []; list.forEach(([pp, cc]) => { for (let i = 0; i < pp.length; i++) P.push(pp[i]); for (let i = 0; i < cc.length; i++) Cc.push(cc[i]); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; pg.add(m); return m; }
 const ribMat = () => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
 const pisteBase = pistes.map(p => { const c = C(PCOL[p.d] || '#2f6fd6'); return ribbon(p.p, p.w, .04, [c.r, c.g, c.b]); });
 const pisteMesh = ribbonMesh(pisteBase, ribMat());
 const pisteTint = pisteMesh.geometry.attributes.color.array.slice();
 const lineMesh = ribbonMesh(pistes.map(p => { const c = C(PCOL[p.d] || '#2f6fd6'); return ribbon(p.p, .32, .09, [c.r, c.g, c.b]); }), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
 const paved = PAMP.roads.filter(r => !['track','path','footway','steps','cycleway','construction'].includes(r.t)), tracks = PAMP.roads.filter(r => r.t === 'track' || r.t === 'path' || r.t === 'footway');
 const roadM = ribbonMesh(paved.map(r => ribbon(r.p, r.t === 'tertiary' || r.t === 'secondary' ? .55 : .4, .05, [1, 1, 1])), ribMat());
 const trackM = ribbonMesh(tracks.map(r => ribbon(r.p, .22, .05, [1, 1, 1])), ribMat());
 /* buildings: walls with windows lit at night, steep alpine roofs */
 const WP = [], WC = [], RP = [], RB = [];
 const wallCols = ['#e8dcc4', '#d9c3a0', '#8a5a3a', '#efe6d6', '#c9a67a'], roofCols = ['#5d6680', '#8a3f2e', '#4f5870', '#6e2f24'];
 PAMP.bld.forEach((b, n) => {
  let p = b.p.slice(); if (p.length > 2 && p[0][0] === p[p.length-1][0] && p[0][1] === p[p.length-1][1]) p.pop(); if (p.length < 3) return;
  let A = 0, cx = 0, cz = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, gmin = 1e9;
  p.forEach((q, k) => { const r = p[(k+1) % p.length]; A += q[0]*r[1] - r[0]*q[1]; cx += q[0]; cz += q[1]; x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); gmin = Math.min(gmin, pampH(q[0], q[1])); });
  A = Math.abs(A)/2; cx /= p.length; cz /= p.length;
  const lv = b.lv || (b.t === 'hotel' || A > 9 ? 5 : A > 4 ? 3 : 2), y0 = gmin - .4, y1 = gmin + lv*.32 + .2, rh = Math.min(x1 - x0, z1 - z0)*.42 + .15;
  const wc = C(b.t === 'hotel' || A > 9 ? wallCols[n % 2 ? 0 : 3] : wallCols[n % 5]);
  p.forEach((q, k) => { const r = p[(k+1) % p.length]; for (const [x, y, z] of [[q[0], y0, q[1]], [r[0], y0, r[1]], [r[0], y1, r[1]], [q[0], y0, q[1]], [r[0], y1, r[1]], [q[0], y1, q[1]]]) { WP.push(x, y, z); WC.push(wc.r, wc.g, wc.b); }
   RP.push(q[0], y1, q[1], r[0], y1, r[1], cx, y1 + rh, cz); RB.push(n % 4, n % 4, n % 4); });
 });
 const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(WP, 3)); wg.setAttribute('color', new THREE.Float32BufferAttribute(WC, 3)); wg.computeVertexNormals();
 const wm = winMat(.42, .32, true); wm.vertexColors = true; wm.side = THREE.DoubleSide;
 const walls = new THREE.Mesh(wg, wm); walls.castShadow = walls.receiveShadow = true; pg.add(walls);
 const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(RP, 3)); rg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(RP.length), 3)); rg.computeVertexNormals();
 const roofs = new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); roofs.castShadow = true; pg.add(roofs);
 /* spruce forest except on pistes, lift corridors, roads, buildings and the open summit */
 const spruce = merge([[new THREE.CylinderGeometry(.07, .09, .5, 5).translate(0, .25, 0), '#5a4030'], [new THREE.ConeGeometry(.75, 1.4, 7).translate(0, 1.05, 0), '#ffffff'], [new THREE.ConeGeometry(.55, 1.1, 7).translate(0, 1.7, 0), '#ffffff'], [new THREE.ConeGeometry(.33, .8, 7).translate(0, 2.3, 0), '#ffffff']]);
 const TR = []; let seed = 7; const rr = () => (seed = (seed*16807) % 2147483647) / 2147483647;
 const TS = Math.max(5, Math.sqrt(PW*PD/14000));
 for (let z = D.z0 + 3; z < D.z0 + PD - 3; z += TS) for (let x = D.x0 + 3; x < D.x0 + PW - 3; x += TS) {
  const px = x + (rr() - .5)*TS*.88, pz = z + (rr() - .5)*TS*.88, k = gi(px, pz); if (k < 0 || gClear[k]) continue;
  const h = pampH(px, pz), m = h/VEX*10 + 160; if (m > TLINE || nz(px*.4, pz*.4) > 1.15 || rr() < .08) continue;
  TR.push([px, h, pz, .8 + rr()*.6, rr()]);
 }
 const trM = new THREE.InstancedMesh(spruce, new THREE.MeshLambertMaterial({ vertexColors: true }), TR.length); trM.castShadow = true;
 TR.forEach((t, i) => { M.position.set(t[0], t[1] - .1, t[2]); M.rotation.set(0, t[4]*6.28, 0); M.scale.set(t[3], t[3]*(1.1 + t[4]*.3), t[3]); M.updateMatrix(); trM.setMatrixAt(i, M.matrix); trM.setColorAt(i, C('#2f5a35')); });
 pg.add(trM);
 /* lifts: pylons, cables, stations, moving chairs */
 const LIFTS = PAMP.lifts.map(l => { const chair = /chair|gondola|mixed/.test(l.t), drag = /bar|drag|platter|rope/.test(l.t), carpet = l.t === 'magic_carpet';
  const p = l.p.slice(); if (pampH(p[0][0], p[0][1]) > pampH(p[p.length-1][0], p[p.length-1][1])) p.reverse();
  const top = p.map((q, k) => pampH(q[0], q[1]) + (k === 0 || k === p.length - 1 ? (chair ? .9 : .6) : chair ? 1.35 : .8));
  const Lc = [0]; for (let k = 1; k < p.length; k++) Lc.push(Lc[k-1] + Math.hypot(p[k][0]-p[k-1][0], p[k][1]-p[k-1][1]));
  return { ...l, p, top, Lc, chair, drag, carpet, len: Lc[Lc.length-1] }; });
 const at = (L, s, side) => { const p = L.p, Lc = L.Lc; let k = 1; while (k < p.length - 1 && Lc[k] < s) k++; const a = p[k-1], b = p[k], f = Math.max(0, Math.min(1, (s - Lc[k-1]) / Math.max(.001, Lc[k] - Lc[k-1]))), dx = b[0]-a[0], dz = b[1]-a[1], l = Math.hypot(dx, dz) || 1;
  const x = a[0] + dx*f - dz/l*side, z = a[1] + dz*f + dx/l*side; return [x, Math.max(L.top[k-1] + (L.top[k] - L.top[k-1])*f, pampH(x, z) + (L.chair ? .7 : .45)), z, Math.atan2(dz, dx)]; };
 const PY = [], CAB = [], STA = [];
 LIFTS.forEach(L => { if (L.carpet) return;
  L.p.forEach((q, k) => { if (k === 0 || k === L.p.length - 1) STA.push([q[0], pampH(q[0], q[1]), q[1], L.chair ? 1 : .6]); else PY.push([q[0], pampH(q[0], q[1]), q[1], L.top[k] - pampH(q[0], q[1])]); });
  for (const side of L.chair ? [.38, -.38] : [0]) for (let s = 0; s < L.len; s += 3) { const a = at(L, s, side), b = at(L, Math.min(L.len, s + 3), side); CAB.push(a[0], a[1], a[2], b[0], b[1], b[2]); } });
 const pyM = new THREE.InstancedMesh(new THREE.CylinderGeometry(.06, .09, 1, 6).translate(0, .5, 0), new THREE.MeshLambertMaterial({ color: '#7d8590' }), PY.length);
 PY.forEach((q, i) => { M.position.set(q[0], q[1] - .1, q[2]); M.rotation.set(0, 0, 0); M.scale.set(1, q[3] + .15, 1); M.updateMatrix(); pyM.setMatrixAt(i, M.matrix); }); pg.add(pyM);
 const caG = new THREE.BufferGeometry(); caG.setAttribute('position', new THREE.Float32BufferAttribute(CAB, 3)); pg.add(new THREE.LineSegments(caG, new THREE.LineBasicMaterial({ color: '#3a3f46' })));
 const stM = new THREE.InstancedMesh(merge([[new THREE.BoxGeometry(1.6, .7, 1.2).translate(0, .35, 0), '#9aa3ad'], [new THREE.BoxGeometry(1.9, .12, 1.5).translate(0, .76, 0), '#c0392b']]), new THREE.MeshLambertMaterial({ vertexColors: true }), STA.length);
 STA.forEach((q, i) => { M.position.set(q[0], q[1] - .1, q[2]); M.scale.set(q[3], q[3], q[3]); M.updateMatrix(); stM.setMatrixAt(i, M.matrix); }); stM.castShadow = true; pg.add(stM);
 const CH = []; LIFTS.forEach((L, li) => { if (!L.chair) return; const n = Math.floor(2*L.len/6); for (let i = 0; i < n; i++) CH.push([li, i*6, i % 3 !== 2]); });
 const chM = new THREE.InstancedMesh(merge([[new THREE.BoxGeometry(.04, .55, .04).translate(0, -.27, 0), '#30343a'], [new THREE.BoxGeometry(.55, .05, .3).translate(0, -.55, .03), '#30343a'], [new THREE.BoxGeometry(.55, .28, .04).translate(0, -.42, -.12), '#c0392b']]), new THREE.MeshLambertMaterial({ vertexColors: true }), CH.length);
 const sitG = merge([[new THREE.BoxGeometry(.2, .26, .16).translate(0, -.38, -.04), '#ffffff'], [new THREE.SphereGeometry(.08, 6, 5).translate(0, -.18, -.04), '#e9c6a5'], [new THREE.BoxGeometry(.18, .06, .26).translate(0, -.53, .1), '#2d3640']]);
 const riM = new THREE.InstancedMesh(sitG, new THREE.MeshLambertMaterial({ vertexColors: true }), CH.length);
 const JK = ['#e74c3c', '#2980b9', '#f1c40f', '#8e44ad', '#16a085', '#e67e22', '#2c3e50', '#ff6fa8', '#27ae60', '#ecf0f1'];
 CH.forEach((c, i) => riM.setColorAt(i, C(JK[i % JK.length]))); pg.add(chM, riM);
 /* skiers going down the pistes, and skiers pulled up the drag lifts */
 const runs = pistes.map(p => { const q = p.p.slice(); if (pampH(q[0][0], q[0][1]) < pampH(q[q.length-1][0], q[q.length-1][1])) q.reverse(); const Lc = [0]; for (let k = 1; k < q.length; k++) Lc.push(Lc[k-1] + Math.hypot(q[k][0]-q[k-1][0], q[k][1]-q[k-1][1])); return { p: q, Lc, len: Lc[Lc.length-1], w: p.w, d: p.d }; }).filter(r => r.len > 8);
 const totLen = runs.reduce((a, r) => a + r.len, 0);
 const pickRun = () => { let x = rr()*totLen; for (const r of runs) { x -= r.len; if (x <= 0) return r; } return runs[0]; };
 const skierG = merge([[new THREE.BoxGeometry(.07, .5, .7).translate(-.09, .03, .1), '#22262b'], [new THREE.BoxGeometry(.07, .5, .7).translate(.09, .03, .1), '#22262b'], [new THREE.BoxGeometry(.24, .3, .14).translate(0, .22, 0), '#2d3640'], [new THREE.BoxGeometry(.28, .32, .18).translate(0, .5, -.02), '#ffffff'], [new THREE.SphereGeometry(.09, 7, 5).translate(0, .74, 0), '#e9c6a5'], [new THREE.SphereGeometry(.095, 7, 4, 0, 6.3, 0, 1.6).translate(0, .77, 0), '#ffffff']]);
 skierG.rotateY(Math.PI/2);
 const NS = runs.length ? 170 : 0, DRAGS = LIFTS.filter(L => L.drag && L.len > 6), ND = DRAGS.reduce((a, L) => a + Math.floor(L.len/9), 0);
 const skM = new THREE.InstancedMesh(skierG, new THREE.MeshLambertMaterial({ vertexColors: true }), NS + ND); skM.castShadow = true;
 const SK = []; for (let i = 0; i < NS; i++) { const r = pickRun(); SK.push({ r, s: rr()*r.len, v: (r.d === 'advanced' ? 2.6 : r.d === 'intermediate' ? 2.1 : 1.5) * (.7 + rr()*.6), ph: rr()*6.28, f: .9 + rr()*.9, kid: rr() < .22 }); skM.setColorAt(i, C(JK[(i*7) % JK.length])); }
 const DR = []; DRAGS.forEach(L => { for (let i = 0; i < Math.floor(L.len/9); i++) { DR.push({ L, s: i*9 }); skM.setColorAt(NS + DR.length - 1, C(JK[(DR.length*3) % JK.length])); } });
 pg.add(skM);
 const boardG = merge([[new THREE.BoxGeometry(1.0, .04, .26).translate(0, .02, 0), '#22262b'], [new THREE.BoxGeometry(.1, .42, .1).translate(-.14, .25, 0), '#2d3640'], [new THREE.BoxGeometry(.1, .42, .1).translate(.14, .25, 0), '#2d3640'], [new THREE.BoxGeometry(.18, .34, .3).translate(0, .6, 0), '#ffffff'], [new THREE.SphereGeometry(.09, 7, 5).translate(0, .85, 0), '#e9c6a5'], [new THREE.SphereGeometry(.1, 7, 4, 0, 6.3, 0, 1.6).translate(0, .87, 0), '#ffffff']]);
 const NB = runs.length ? 60 : 0, sbM = new THREE.InstancedMesh(boardG, new THREE.MeshLambertMaterial({ vertexColors: true }), NB); sbM.castShadow = true;
 const SB = []; for (let i = 0; i < NB; i++) { const r = pickRun(); SB.push({ r, s: rr()*r.len, v: 1.7 + rr()*1.2, ph: rr()*6.28, f: .6 + rr()*.5 }); sbM.setColorAt(i, C(JK[(i*5 + 3) % JK.length])); }
 pg.add(sbM);
 /* children sledging on gentle slopes near the resort */
 const gentle = runs.filter(r => r.d === 'novice' || r.d === 'easy');
 const sledG = merge([[new THREE.BoxGeometry(.6, .06, .32).translate(0, .1, 0), '#b5532f'], [new THREE.BoxGeometry(.6, .04, .04).translate(0, .03, .13), '#555'], [new THREE.BoxGeometry(.6, .04, .04).translate(0, .03, -.13), '#555'], [new THREE.BoxGeometry(.2, .24, .2).translate(-.05, .27, 0), '#ffffff'], [new THREE.SphereGeometry(.075, 7, 5).translate(-.05, .46, 0), '#e9c6a5'], [new THREE.ConeGeometry(.08, .14, 7).translate(-.05, .56, 0), '#c0392b']]);
 const NL = gentle.length ? 26 : 0, slM = new THREE.InstancedMesh(sledG, new THREE.MeshLambertMaterial({ vertexColors: true }), NL);
 const SL = []; for (let i = 0; i < NL; i++) { const r = gentle[i % gentle.length], st0 = Math.max(0, r.len - 14 - rr()*18); SL.push({ r, a: st0, s: st0 + rr()*12, v: .9 + rr()*.7, side: (rr() - .5)*1.6*r.w, wait: 0 }); slM.setColorAt(i, C(JK[(i*3 + 1) % JK.length])); }
 pg.add(slM);
 /* snow groomers on the pistes and snow ploughs on the roads, ping-pong along their routes */
 const groomG = merge([[new THREE.BoxGeometry(1.1, .32, .2).translate(0, .16, .3), '#2b2b2b'], [new THREE.BoxGeometry(1.1, .32, .2).translate(0, .16, -.3), '#2b2b2b'], [new THREE.BoxGeometry(.9, .28, .6).translate(-.05, .42, 0), '#e5541f'], [new THREE.BoxGeometry(.38, .3, .52).translate(.18, .7, 0), '#e5541f'], [new THREE.BoxGeometry(.34, .16, .5).translate(.2, .73, 0), '#2a3a4a'], [new THREE.BoxGeometry(.12, .3, 1.0).translate(.68, .18, 0), '#d0d3d6'], [new THREE.BoxGeometry(.3, .08, .9).translate(-.66, .1, 0), '#888']]);
 const plowG = merge([[new THREE.BoxGeometry(.5, .45, .5).translate(.45, .42, 0), '#f39c12'], [new THREE.BoxGeometry(.3, .2, .46).translate(.5, .55, 0), '#2a3a4a'], [new THREE.BoxGeometry(.95, .4, .55).translate(-.3, .42, 0), '#f39c12'], [new THREE.BoxGeometry(.1, .3, .9).translate(.82, .2, 0), '#c0c4c8'], ...[-.55, -.15, .4].flatMap(x => [[new THREE.CylinderGeometry(.13, .13, .62, 8).rotateX(Math.PI/2).translate(x, .13, 0), '#1b1b1b']]), [new THREE.BoxGeometry(.12, .06, .3).translate(.45, .68, 0), '#ffb000']]);
 const route = (p) => { const Lc = [0]; for (let k = 1; k < p.length; k++) Lc.push(Lc[k-1] + Math.hypot(p[k][0]-p[k-1][0], p[k][1]-p[k-1][1])); return { p, Lc, len: Lc[Lc.length-1] }; };
 const along = (r, s) => { const p = r.p; let j = 1; while (j < p.length - 1 && r.Lc[j] < s) j++; const a = p[j-1], b = p[j], f = Math.max(0, Math.min(1, (s - r.Lc[j-1]) / Math.max(.001, r.Lc[j] - r.Lc[j-1]))); return [a[0] + (b[0]-a[0])*f, a[1] + (b[1]-a[1])*f, Math.atan2(b[1]-a[1], b[0]-a[0])]; };
 const VE = [];
 runs.slice().sort((a, b) => b.len - a.len).slice(0, 4).forEach((r, i) => VE.push({ r, s: r.len*i/4, v: .8, g: 1, m: 0 }));
 paved.map(r => route(r.p)).sort((a, b) => b.len - a.len).slice(0, 3).forEach((r, i) => VE.push({ r, s: r.len*(.2 + i*.3), v: 1.6, g: 0, m: 1 }));
 const grM = new THREE.InstancedMesh(groomG, new THREE.MeshLambertMaterial({ vertexColors: true }), VE.filter(q => q.g).length), plM = new THREE.InstancedMesh(plowG, new THREE.MeshLambertMaterial({ vertexColors: true }), VE.filter(q => !q.g).length);
 grM.castShadow = plM.castShadow = true; pg.add(grM, plM);
 const vlG = new THREE.BufferGeometry(); vlG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(VE.length*6), 3)); const vLights = new THREE.Points(vlG, carLM); vLights.frustumCulled = false; pg.add(vLights);
 /* Snezhanka TV tower */
 const tw = PAMP.key === 'pamporovo' ? (PAMP.named.find(n => n[2] === 'tower') || PAMP.named.find(n => n[2] === 'peak' && n[5] > 1900)) : null;
 if (tw) { const ty = pampH(tw[0], tw[1]); const tower = new THREE.Mesh(merge([[new THREE.CylinderGeometry(.55, 1.1, 10, 12).translate(0, 5, 0), '#e6e8ea'], [new THREE.CylinderGeometry(1.5, 1.2, 1.3, 14).translate(0, 10.2, 0), '#c9cdd2'], [new THREE.CylinderGeometry(1.65, 1.65, .25, 14).translate(0, 11, 0), '#9aa3ad'], [new THREE.CylinderGeometry(.35, .5, 2.4, 8).translate(0, 12.3, 0), '#e6e8ea'], [new THREE.CylinderGeometry(.08, .14, 3.4, 6).translate(0, 15.2, 0), '#d0352b'], [new THREE.CylinderGeometry(.09, .09, .6, 6).translate(0, 14, 0), '#ffffff']]), new THREE.MeshLambertMaterial({ vertexColors: true }));
  tower.position.set(tw[0], ty - .2, tw[1]); tower.castShadow = true; pg.add(tower); }
 /* night lighting: floodlight poles along the pistes, lights at lift stations, red beacon on the tower, softly lit snow */
 { const PLMP = [], PPOL = [];
  pistes.forEach((p, pi) => { let acc = 0, n = 0; for (let k = 1; k < p.p.length; k++) { const a = p.p[k-1], b = p.p[k], l = Math.hypot(b[0]-a[0], b[1]-a[1]); if (l < .01) continue;
   for (let s = (9 - acc % 9); s < l; s += 9) { const side = (n++ % 2 ? 1 : -1) * (p.w + .35), x = a[0] + (b[0]-a[0])*s/l - (b[1]-a[1])/l*side, z = a[1] + (b[1]-a[1])*s/l + (b[0]-a[0])/l*side, y = pampH(x, z); PPOL.push([x, y, z]); PLMP.push(x, y + 1.75, z); } acc += l; } });
  STA.forEach(q => PLMP.push(q[0], q[1] + 1.2, q[2]));
  if (tw) { const ty = pampH(tw[0], tw[1]); PLMP.push(tw[0], ty + 16.6, tw[1], tw[0], ty + 11.2, tw[1] + 1.6, tw[0], ty + 11.2, tw[1] - 1.6); }
  const poleM = new THREE.InstancedMesh(new THREE.CylinderGeometry(.035, .05, 1.75, 5).translate(0, .87, 0), new THREE.MeshLambertMaterial({ color: '#59606a' }), Math.max(1, PPOL.length));
  PPOL.forEach((q, i) => { M.position.set(q[0], q[1] - .05, q[2]); M.rotation.set(0, 0, 0); M.scale.set(1, 1, 1); M.updateMatrix(); poleM.setMatrixAt(i, M.matrix); }); pg.add(poleM);
  const plG = new THREE.BufferGeometry(); plG.setAttribute('position', new THREE.Float32BufferAttribute(PLMP, 3)); const pl = new THREE.Points(plG, lampM); pl.frustumCulled = false; pg.add(pl);
  ROADMATS.push(pisteMesh.material, roadM.material); }
 /* labels for named lifts and pistes */
 const PL = [], seen = new Set();
 const addL = (x, z, n, ne, col, kind) => { const b = document.createElement('div'); b.className = 'plbl'; b.innerHTML = `<i style="background:${col}"></i><span></span>`; $('labels').appendChild(b); PL.push({ x, z, y: pampH(x, z) + 1.2, n, ne, el: b, kind }); };
 pistes.forEach(p => { if (!p.n || seen.has(p.n)) return; seen.add(p.n); const q = p.p[Math.floor(p.p.length/2)]; addL(q[0], q[1], p.n, p.ne, PCOL[p.d] || '#2f6fd6', 'p'); });
 LIFTS.forEach(L => { if (!L.n) return; const q = at(L, L.len*.55, 0); addL(q[0], q[2], L.n, L.ne, '#566573', 'l'); });
 PAMP.named.filter(n => n[2] === 'peak' && n[5]).forEach(n => addL(n[0], n[1], n[3] + ` ${n[5]} m`, n[4] ? n[4] + ` ${n[5]} m` : '', '#455a64', 'k'));
 const relabel = () => PL.forEach(l => { l.el.lastChild.textContent = bgName(l.n, l.ne); });
 PAMP.named.filter(n => n[2] === 'alpine_hut' || n[2] === 'lake' || n[2] === 'waterfall' || n[2] === 'town').forEach(n => addL(n[0], n[1], n[3], n[4], n[2] === 'alpine_hut' ? '#6d8b3a' : n[2] === 'town' ? '#14202e' : '#1f9bd1', 'k'));
 relabel();
 /* hikers on the paths all year round (with poles; in winter they are snowshoers) */
 const hikeR = tracks.map(r => { const Lc = [0]; for (let k = 1; k < r.p.length; k++) Lc.push(Lc[k-1] + Math.hypot(r.p[k][0]-r.p[k-1][0], r.p[k][1]-r.p[k-1][1])); return { p: r.p, Lc, len: Lc[Lc.length-1] }; }).filter(r => r.len > 20);
 const hikeTot = hikeR.reduce((a, r) => a + r.len, 0), HK = [];
 if (hikeR.length) for (let i = 0; i < Math.min(90, Math.round(hikeTot/60)); i++) { let x = rr()*hikeTot, r = hikeR[0]; for (const q of hikeR) { x -= q.len; if (x <= 0) { r = q; break; } } HK.push({ r, s: rr()*r.len, v: (.35 + rr()*.2) * (rr() < .5 ? 1 : -1), ph: rr()*6 }); }
 const hikerG = merge([[new THREE.BoxGeometry(.13, .42, .09).translate(0, .21, .07), '#3a3f4a'], [new THREE.BoxGeometry(.13, .42, .09).translate(0, .21, -.07), '#3a3f4a'], [new THREE.BoxGeometry(.2, .42, .32).translate(0, .62, 0), '#ffffff'], [new THREE.BoxGeometry(.14, .34, .26).translate(-.17, .66, 0), '#5d4037'], [new THREE.SphereGeometry(.1, 7, 5).translate(0, .92, 0), '#e9c6a5'], [new THREE.SphereGeometry(.105, 7, 4, 0, 6.3, 0, 1.5).translate(0, .95, 0), '#c0392b'], [new THREE.CylinderGeometry(.012, .012, .8, 4).rotateZ(.25).translate(.2, .4, .2), '#222'], [new THREE.CylinderGeometry(.012, .012, .8, 4).rotateZ(.25).translate(.2, .4, -.2), '#222']]);
 const hkM = new THREE.InstancedMesh(hikerG, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, HK.length)); HK.forEach((h, i) => hkM.setColorAt(i, C(JK[(i*3) % JK.length]))); hkM.castShadow = true; hkM.frustumCulled = false; pg.add(hkM);
 /* islands far from the main map get a skirt of surrounding mountains */
 let skirt = null, skG = null;
 if (PAMP.island && !E.BGC && window._noBG) { skG = new THREE.PlaneGeometry(PW + 1400, PD + 1400, 44, 44); skG.rotateX(-Math.PI/2); skG.translate(D.x0 + PW/2, 0, D.z0 + PD/2); const sp_ = skG.attributes.position; let mean = 0; for (let i = 0; i < ptp.count; i += 37) mean += ptp.getY(i); mean /= Math.ceil(ptp.count/37);
  for (let i = 0; i < sp_.count; i++) { const x = sp_.getX(i), z = sp_.getZ(i), cx = Math.min(D.x0 + PW, Math.max(D.x0, x)), cz = Math.min(D.z0 + PD, Math.max(D.z0, z)), d = Math.hypot(x - cx, z - cz), e = pampH(cx, cz); sp_.setY(i, d === 0 ? e - 14 : e + (mean*.8 - e)*sm(0, 700, d) + sm(0, 200, d)*12*(ridge(x*.6, z*.6) - .9)); }
  skG.computeVertexNormals(); skG.setAttribute('color', new THREE.BufferAttribute(new Float32Array(sp_.count*3), 3)); skirt = new THREE.Mesh(skG, lowpoly(30)); pg.add(skirt); }
 /* colours by season */
 PSTEP.paint = (P, snowMain) => {
  const snow = st.season === 'zima' || st.weather === 'snih' ? 1 : st.season === 'jaro' ? .8 : 0; PSTEP.snow = snow;
  const col = ptg.attributes.color, tn = ptg.attributes.normal, c = new THREE.Color();
  for (let i = 0; i < ptp.count; i++) { const x = ptp.getX(i), z = ptp.getZ(i), h = ptp.getY(i), ny = tn.getY(i), m = h/VEX*10 + 160, k = gi(x, z), op = k >= 0 && gPiste[k];
   c.copy(P.mtn).lerp(P.hill, op ? .7 : sm(TLINE - 80, TLINE + 20, m)*.6); if (m > TLINE + 150) c.lerp(rock, sm(TLINE + 150, TLINE + 500, m)*.7); c.lerp(rock, sm(.85, .62, ny)*.6);
   if (snow) c.lerp(snowC, snow * (op ? 1 : .92) * (.6 + .4*sm(.6, .85, ny)));
   c.multiplyScalar(.88 + .14*ny); col.setXYZ(i, c.r, c.g, c.b); }
  col.needsUpdate = true;
  const pc = pisteMesh.geometry.attributes.color, base = snow ? C('#f7f9fb') : P.hill.clone().lerp(C('#c9d98f'), .25);
  for (let i = 0; i < pc.count; i++) { c.r = pisteTint[i*3]; c.g = pisteTint[i*3+1]; c.b = pisteTint[i*3+2]; c.lerp(base, snow ? .86 : .8); pc.setXYZ(i, c.r, c.g, c.b); } pc.needsUpdate = true;
  lineMesh.visible = true; roadM.material.color.set(snow ? '#b9bec9' : '#7a8099'); trackM.material.color.set(snow ? '#e8ecf0' : '#d9c9a4');
  const rc = rg.attributes.color; for (let i = 0; i < rc.count; i++) { c.set(roofCols[RB[i]]); if (snow) c.lerp(snowC, .85); rc.setXYZ(i, c.r, c.g, c.b); } rc.needsUpdate = true;
  TR.forEach((t, i) => { c.set(t[4] < .2 ? '#2a4f30' : t[4] < .6 ? '#2f5a35' : '#38663c'); if (snow) c.lerp(snowC, .42*snow); trM.setColorAt(i, c); }); trM.instanceColor.needsUpdate = true;
  if (skirt) { const sc = skG.attributes.color, sp_ = skG.attributes.position; for (let i = 0; i < sp_.count; i++) { const mm = sp_.getY(i)/VEX*10 + 160; c.copy(P.mtn).lerp(rock, sm(TLINE, TLINE + 400, mm)*.6); if (snow) c.lerp(snowC, snow*.85); sc.setXYZ(i, c.r, c.g, c.b); } sc.needsUpdate = true; }
  skM.count = snow > .5 ? NS + ND : 0; sbM.count = snow > .5 ? NB : 0; slM.count = snow > .5 ? NL : 0; grM.visible = plM.visible = vLights.visible = snow > .5;
 };
 const PC = new THREE.Vector3(D.x0 + PW/2, 200, D.z0 + PD/2);
 PSTEP.step = (dt, et) => {
  const tg = controls.target, dc = Math.hypot(camera.position.x - PC.x, camera.position.z - PC.z);
  pg.visible = dc < 3800; const active = Math.hypot(tg.x - PC.x, tg.z - PC.z) < Math.max(700, Math.hypot(PW, PD)*.6) && camera.position.distanceTo(tg) < 900;
  const W = innerWidth, Hh = innerHeight, d0 = camera.position.distanceTo(tg);
  PL.forEach(l => { E.v.set(l.x, l.y, l.z); const d = E.v.distanceTo(camera.position); E.v.project(camera); const vis = active && E.v.z < 1 && d < (l.kind === 'p' ? 260 : 380) && Math.abs(E.v.x) < 1.05 && Math.abs(E.v.y) < 1.05; l.el.style.display = vis ? 'flex' : 'none'; if (vis) l.el.style.transform = `translate(${(E.v.x*.5+.5)*W}px, ${(-E.v.y*.5+.5)*Hh}px) translate(-50%,-50%)`; });
  if (!active) return;
  { const day = sm(-.12, .25, Math.sin((st.time-6)/12*Math.PI)); hkM.count = Math.round(HK.length * (.15 + .85*day) * (st.weather === 'dest' || st.weather === 'snih' ? .4 : 1) * (PSTEP.snow ? .5 : 1));
   HK.forEach((h, i) => { if (i >= hkM.count) return; h.s += h.v*dt; if (h.s > h.r.len || h.s < 0) { h.v = -h.v; h.s = Math.max(0, Math.min(h.r.len, h.s)); } const p = h.r.p; let j = 1; while (j < p.length - 1 && h.r.Lc[j] < h.s) j++; const a = p[j-1], b = p[j], f = (h.s - h.r.Lc[j-1]) / Math.max(.001, h.r.Lc[j] - h.r.Lc[j-1]), x = a[0] + (b[0]-a[0])*f, z = a[1] + (b[1]-a[1])*f;
    M.position.set(x, pampH(x, z) + .05 + Math.abs(Math.sin(et*6 + h.ph))*.02, z); M.rotation.set(0, -Math.atan2((b[1]-a[1])*Math.sign(h.v), (b[0]-a[0])*Math.sign(h.v)), 0); M.scale.set(.6, .6, .6); M.updateMatrix(); hkM.setMatrixAt(i, M.matrix); }); hkM.instanceMatrix.needsUpdate = true; }
  CH.forEach((c, i) => { const L = LIFTS[c[0]]; c[1] = (c[1] + dt*1.1) % (2*L.len); const up = c[1] < L.len, s = up ? c[1] : 2*L.len - c[1], q = at(L, s, up ? .38 : -.38);
   M.position.set(q[0], q[1], q[2]); M.rotation.set(0, -q[3] + (up ? 0 : Math.PI) + Math.PI/2, 0); M.scale.set(1, 1, 1); M.updateMatrix(); chM.setMatrixAt(i, M.matrix);
   if (!(c[2] && (up || !PSTEP.snow))) M.scale.set(0, 0, 0), M.updateMatrix(); riM.setMatrixAt(i, M.matrix); });
  chM.instanceMatrix.needsUpdate = riM.instanceMatrix.needsUpdate = true;
  if (skM.count) {
   SK.forEach((k, i) => { k.s += k.v*dt; if (k.s >= k.r.len) { k.r = pickRun(); k.s = 0; } const r = k.r, p = r.p; let j = 1; while (j < p.length - 1 && r.Lc[j] < k.s) j++;
    const a = p[j-1], b = p[j], f = (k.s - r.Lc[j-1]) / Math.max(.001, r.Lc[j] - r.Lc[j-1]), dx = b[0]-a[0], dz = b[1]-a[1], l = Math.hypot(dx, dz) || 1, wob = Math.sin(et*k.f + k.ph), off = wob * r.w * .6;
    const x = a[0] + dx*f - dz/l*off, z = a[1] + dz*f + dx/l*off, sc = k.kid ? .62 : 1;
    M.position.set(x, pampH(x, z) + .04, z); M.rotation.set(0, -Math.atan2(dz, dx) + Math.cos(et*k.f + k.ph)*.55, wob*.25); M.scale.set(sc, sc, sc); M.updateMatrix(); skM.setMatrixAt(i, M.matrix); });
   DR.forEach((k, i) => { k.s = (k.s + dt*.9) % k.L.len; const q = at(k.L, k.s, .5); M.position.set(q[0], pampH(q[0], q[2]) + .04, q[2]); M.rotation.set(0, -q[3], 0); M.scale.set(1, 1, 1); M.updateMatrix(); skM.setMatrixAt(NS + i, M.matrix); });
   skM.instanceMatrix.needsUpdate = true;
   SB.forEach((k, i) => { k.s += k.v*dt; if (k.s >= k.r.len) { k.r = pickRun(); k.s = 0; } const q = along(k.r, k.s), wob = Math.sin(et*k.f + k.ph), off = wob*k.r.w*.75, a = q[2];
    const x = q[0] - Math.sin(a)*off, z = q[1] + Math.cos(a)*off; M.position.set(x, pampH(x, z) + .04, z); M.rotation.set(0, -a + Math.PI/2 + Math.cos(et*k.f + k.ph)*.5, wob*.3); M.scale.set(1, 1, 1); M.updateMatrix(); sbM.setMatrixAt(i, M.matrix); });
   sbM.instanceMatrix.needsUpdate = true;
   SL.forEach((k, i) => { if (k.wait > 0) k.wait -= dt; else { k.s += k.v*dt; if (k.s >= k.r.len) { k.s = k.a; k.wait = 1 + rr()*3; } } const q = along(k.r, k.s), a = q[2], x = q[0] - Math.sin(a)*k.side, z = q[1] + Math.cos(a)*k.side;
    M.position.set(x, pampH(x, z) + .03, z); M.rotation.set(0, -a, 0); M.scale.set(1, 1, 1); M.updateMatrix(); slM.setMatrixAt(i, M.matrix); });
   slM.instanceMatrix.needsUpdate = true;
   const la = vlG.attributes.position.array; let gi_ = 0, pi_ = 0;
   VE.forEach((k, i) => { k.s += k.v*dt; if (k.s > k.r.len || k.s < 0) { k.v = -k.v; k.s = Math.max(0, Math.min(k.r.len, k.s)); } const q = along(k.r, k.s), dir = k.v > 0 ? 0 : Math.PI, off = k.g ? 0 : .5*(k.v > 0 ? 1 : -1), a = q[2];
    const x = q[0] - Math.sin(a)*off, z = q[1] + Math.cos(a)*off, y = pampH(x, z) + .03, sc = k.g ? 1.25 : 1.1; M.position.set(x, y, z); M.rotation.set(0, -a + dir, 0); M.scale.set(sc, sc, sc); M.updateMatrix();
    (k.g ? grM : plM).setMatrixAt(k.g ? gi_++ : pi_++, M.matrix); const fx = Math.cos(a)*(k.v > 0 ? 1 : -1), fz = Math.sin(a)*(k.v > 0 ? 1 : -1); la[i*6] = x + fx*1; la[i*6+1] = y + .75; la[i*6+2] = z + fz*1; la[i*6+3] = x + fx*1; la[i*6+4] = y + .75; la[i*6+5] = z + fz*1 + .01; });
   grM.instanceMatrix.needsUpdate = plM.instanceMatrix.needsUpdate = vlG.attributes.position.needsUpdate = true;
  }
 };
 { const by = [0, 0, 0, 0]; runs.forEach(r => { by[r.d === 'novice' ? 0 : r.d === 'easy' || !r.d ? 1 : r.d === 'intermediate' ? 2 : 3] += r.len/100; }); let lo = 1e9, hi = -1e9; pistes.forEach(p => p.p.forEach(q => { const m = pampH(q[0], q[1])/VEX*10 + 160; lo = Math.min(lo, m); hi = Math.max(hi, m); }));
  PSTEP.stats = { by, km: by.reduce((a, b) => a + b, 0), lifts: LIFTS.length, lo: Math.round(lo/10)*10, hi: Math.round(hi/10)*10, trail: hikeTot/100 }; }
 PSTEP.on = true; PSTEP.relabel = relabel; PSTEP.pg = pg; PSTEP.PL = PL; PSTEP.R = PAMP; RESORTS.push(PSTEP); return PSTEP;
}
if (E.PAMP) { E.PAMP.key = 'pamporovo'; buildResort(E.PAMP); }
if (E.CHEP) { E.CHEP.key = 'chepelare'; buildResort(E.CHEP); }
window._pp = (P, snow) => { window._lastP2 = [P, snow]; RESORTS.forEach(r => r.paint(P, snow)); }; window._pstep = (dt, et) => RESORTS.forEach(r => r.step(dt, et)); window._prelabel = () => RESORTS.forEach(r => r.relabel());
/* other resorts load when you fly close */
const RLOAD = {};
async function loadResort(m){
 RLOAD[m.key] = 'loading';
 try { const r = await fetch('resorts/' + m.key + '.json'); if (!r.ok) throw 0; const R_ = await r.json(); if (RLOAD[m.key] !== 'loading') return;
  R_.key = m.key; R_.island = !!m.island; R_.dem.flat = true; PATCHES.unshift(R_.dem); if (window._provLower) window._provLower(m.key, true); const h = buildResort(R_); E.toFlat(h.pg); if (window._lastP2) h.paint(...window._lastP2); RLOAD[m.key] = h;
 } catch (e) { RLOAD[m.key] = null; }
}
function unloadResort(m){ const h = RLOAD[m.key]; RLOAD[m.key] = null; if (!h || h === 'loading') return; if (window._provLower) window._provLower(m.key, false); scene.remove(h.pg); h.pg.traverse(o => { if (o.geometry) o.geometry.dispose(); }); h.PL.forEach(l => l.el.remove()); const i = RESORTS.indexOf(h); if (i >= 0) RESORTS.splice(i, 1); const di = PATCHES.indexOf(h.R.dem); if (di >= 0) PATCHES.splice(di, 1); }
let rmTick = 1;
window._resMgr = (dt) => { rmTick += dt; if (rmTick < .5) return; rmTick = 0; const tg = controls.target, far = Math.max(0, camera.position.distanceTo(tg) - 700)*.5;
 E.RES_MAN.forEach(m => { const bx = m.bbox, d = Math.hypot(Math.max(bx[0] - tg.x, 0, tg.x - bx[1]), Math.max(bx[2] - tg.z, 0, tg.z - bx[3])) + far; if (d < 1100 && !RLOAD[m.key]) loadResort(m); else if (d > 2600 && RLOAD[m.key]) unloadResort(m); }); };
const inResBox = (x, z) => E.RES_MAN.some(m => x > m.bbox[0] - 200 && x < m.bbox[1] + 200 && z > m.bbox[2] - 200 && z < m.bbox[3] + 200);

 return {
  get RESORTS() { return RESORTS; },
  get RLOAD() { return RLOAD; },
  get inResBox() { return inResBox; },
 };
}
