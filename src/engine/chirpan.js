/* ---------- Chirpan (Stara Zagora province): real OSM town, terrain, traffic and people ---------- */
import { THREE } from './three.js';

/** @param {import('./context').EngineContext} E engine state and functions shared between the engine's modules */
export function installChirpan(E) {
 const { $, C, LMK, M, PATCHES, ROADMATS, bgName, camera, carLM, controls, hp, lampM, lowpoly, makeProps, merge, patchH, pip, scene, sm, snowC, st, triH, urban, winMat } = E;
const TOWNS = [];
function buildTown(T){
 const chirH = (x, z) => patchH(T.dem, x, z);
 { const L = LMK[T.key] || []; if (L.length) T.bld = T.bld.filter(b => !L.some(l => Math.hypot(b.p[0][0] - l.x, b.p[0][1] - l.z) < l.r)); }
 { const tp = T.named.find(n => n[2] === 'town' || n[2] === 'city'); const D0 = T.dem; T.cx = tp ? tp[0] : D0.x0 + (D0.nx-1)*D0.dx/2; T.cz = tp ? tp[1] : D0.z0 + (D0.nz-1)*D0.dx/2;
  const ds = T.bld.map(b => Math.hypot(b.p[0][0] - T.cx, b.p[0][1] - T.cz)).sort((a, b) => a - b); T.r = Math.max(120, ds[Math.floor(ds.length*.8)] || 175); }
 const TCX = T.cx, TCZ = T.cz, TR_ = T.r;
 const D = T.dem, PW = (D.nx - 1)*D.dx, PD = (D.nz - 1)*D.dx, cg = new THREE.Group(); scene.add(cg);
 const ctg = new THREE.PlaneGeometry(PW, PD, D.nx - 1, D.nz - 1); ctg.rotateX(-Math.PI/2); ctg.translate(D.x0 + PW/2, 0, D.z0 + PD/2);
 const ctp = ctg.attributes.position, SEA = T.dem.el.some(e => e <= 0); for (let i = 0; i < ctp.count; i++) { const y = chirH(ctp.getX(i), ctp.getZ(i)); ctp.setY(i, SEA && y <= -15.95 ? -19 : y); }
 ctg.computeVertexNormals(); ctg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(ctp.count*3), 3));
 const cTer = new THREE.Mesh(ctg, lowpoly(5)); cTer.receiveShadow = true; cg.add(cTer);
 if (SEA) cg.add(new THREE.Mesh(new THREE.PlaneGeometry(PW, PD).rotateX(-Math.PI/2).translate(D.x0 + PW/2, -15.97, D.z0 + PD/2), new THREE.MeshPhongMaterial({ color: '#6fb1cf', shininess: 50 })));
 /* land use per terrain vertex (polygon test with bounding boxes) */
 const LU = T.lu.map(([k, p]) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; p.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }); return { k, p, b: [x0, x1, z0, z1] }; });
 const luAt = (x, z) => { for (const l of LU) if (x > l.b[0] && x < l.b[1] && z > l.b[2] && z < l.b[3] && pip(x, z, l.p)) return l.k; return ''; };
 const CLU = new Array(ctp.count); for (let i = 0; i < ctp.count; i++) CLU[i] = luAt(ctp.getX(i), ctp.getZ(i));
 const G = 2.5, GX = Math.ceil(PW/G) + 1, GZ = Math.ceil(PD/G) + 1, gBuilt = new Uint8Array(GX*GZ), gRoad = new Uint8Array(GX*GZ);
 const gi = (x, z) => { const i = Math.round((x - D.x0)/G), j = Math.round((z - D.z0)/G); return i < 0 || j < 0 || i >= GX || j >= GZ ? -1 : j*GX + i; };
 const segD2 = (px, pz, a, b) => { const dx = b[0]-a[0], dz = b[1]-a[1], l = dx*dx + dz*dz || 1, t = Math.max(0, Math.min(1, ((px-a[0])*dx + (pz-a[1])*dz)/l)); return Math.hypot(px - a[0] - dx*t, pz - a[1] - dz*t); };
 function stamp(arr, p, r){ for (let k = 1; k < p.length; k++) { const a = p[k-1], b = p[k];
  for (let j = Math.max(0, Math.floor((Math.min(a[1],b[1]) - r - D.z0)/G)); j <= Math.min(GZ-1, Math.ceil((Math.max(a[1],b[1]) + r - D.z0)/G)); j++) for (let i = Math.max(0, Math.floor((Math.min(a[0],b[0]) - r - D.x0)/G)); i <= Math.min(GX-1, Math.ceil((Math.max(a[0],b[0]) + r - D.x0)/G)); i++) if (segD2(D.x0 + i*G, D.z0 + j*G, a, b) < r) arr[j*GX + i] = 1; } }
 const RWD = { motorway: 1.1, motorway_link: .5, trunk: .9, primary: .8, secondary: .65, secondary_link: .45, tertiary: .55, unclassified: .42, residential: .4, living_street: .35, service: .26, pedestrian: .45, footway: .14, path: .12, track: .22, steps: .14, cycleway: .14 };
 T.roads.forEach(r => stamp(gRoad, r.p, (RWD[r.t] || .3) + .3));
 function ribbon(p, w, lift, cols){ const pts = []; for (let k = 1; k < p.length; k++) { const a = p[k-1], b = p[k], n = Math.max(1, Math.ceil(Math.hypot(b[0]-a[0], b[1]-a[1])/2)); for (let s = 0; s < n; s++) pts.push([a[0] + (b[0]-a[0])*s/n, a[1] + (b[1]-a[1])*s/n]); } pts.push(p[p.length-1]);
  const L = pts.map((q, k) => { const a = pts[Math.max(0, k-1)], b = pts[Math.min(pts.length-1, k+1)], dx = b[0]-a[0], dz = b[1]-a[1], l = Math.hypot(dx, dz) || 1; return [[q[0] - dz/l*w, q[1] + dx/l*w], [q[0] + dz/l*w, q[1] - dx/l*w]]; }), P = [], Cc = [];
  for (let k = 1; k < L.length; k++) { const [a0, a1] = L[k-1], [b0, b1] = L[k]; for (const q of [a0, a1, b1, a0, b1, b0]) { P.push(q[0], chirH(q[0], q[1]) + lift, q[1]); Cc.push(...cols); } } return [P, Cc]; }
 function ribbonMesh(list, mat){ const P = [], Cc = []; list.forEach(([pp, cc]) => { for (const v of pp) P.push(v); for (const v of cc) Cc.push(v); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; cg.add(m); return m; }
 const ribMat = (f) => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: f || -2, polygonOffsetUnits: f || -2 });
 const rc = (t) => C(t === 'motorway' || t === 'motorway_link' ? '#646a86' : t === 'track' || t === 'path' ? '#d9c9a4' : t === 'footway' || t === 'pedestrian' || t === 'steps' || t === 'cycleway' ? '#eadfc6' : '#7a8099');
 const roadsM = ribbonMesh(T.roads.map(r => { const c = rc(r.t); return ribbon(r.p, RWD[r.t] || .3, .05, [c.r, c.g, c.b]); }), ribMat(-2));
 ROADMATS.push(roadsM.material);
 const waterM = ribbonMesh(T.wl.map(w => ribbon(w.p, w.t === 'river' ? 1 : .45, .03, [.31, .53, .69])), ribMat(-3));
 const railM = ribbonMesh(T.rail.map(p => ribbon(p, .28, .07, [.36, .3, .26])), ribMat(-3));
 /* buildings: houses with red tiled hip roofs, blocks of flats with flat roofs and lit windows at night */
 const WP = [], WC = [], RP = [], RC = [], FL = [];
 const wallC = ['#efe6d6', '#e8dcc4', '#f2ead9', '#e0cfb1', '#d9c7a8', '#ece2cf'], roofC = ['#b5532f', '#5d6680', '#d9773f', '#6f7891'];
 T.bld.forEach((b, n) => {
  let p = b.p.slice(); if (p.length > 2 && p[0][0] === p[p.length-1][0] && p[0][1] === p[p.length-1][1]) p.pop(); if (p.length < 3) return;
  let A = 0, cx = 0, cz = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, gmin = 1e9;
  p.forEach((q, k) => { const r = p[(k+1) % p.length]; A += q[0]*r[1] - r[0]*q[1]; cx += q[0]; cz += q[1]; x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); gmin = Math.min(gmin, chirH(q[0], q[1])); });
  A = Math.abs(A)/2; cx /= p.length; cz /= p.length; if (A < .25) return;
  for (let x = x0; x <= x1 + .1; x += G) for (let z = z0; z <= z1 + .1; z += G) { const k = gi(x, z); if (k >= 0) gBuilt[k] = 1; }
  const big = b.t === 'apartments' || A > 6, ind = ['hangar', 'industrial', 'warehouse', 'roof', 'supermarket', 'retail'].includes(b.t) || A > 14, church = b.t === 'church' || b.a === 'place_of_worship';
  const hsh = Math.abs(Math.sin(n*12.9898)*43758.5) % 1, lv = b.lv || (ind ? 2 : big ? (A > 9 ? 6 + Math.floor(hsh*3) : 4) : A > 2.2 ? 2 + Math.floor(hsh*2) : hsh < .35 ? 1 : 2);
  const y0 = gmin - .3, y1 = gmin + lv*.3 + (ind ? .4 : .15), wc = C(ind ? '#c9cdd2' : big ? (hsh < .5 ? '#e9e4da' : '#d8d2c4') : wallC[n % wallC.length]);
  p.forEach((q, k) => { const r = p[(k+1) % p.length]; for (const [x, y, z] of [[q[0], y0, q[1]], [r[0], y0, r[1]], [r[0], y1, r[1]], [q[0], y0, q[1]], [r[0], y1, r[1]], [q[0], y1, q[1]]]) { WP.push(x, y, z); WC.push(wc.r, wc.g, wc.b); } });
  if (big || ind) { FL.push([p, y1 + .02, ind ? '#9aa0a6' : '#8d9095']); }
  else { const rh = Math.min(x1 - x0, z1 - z0)*.32 + .12, ci = church ? 3 : n % 4; p.forEach((q, k) => { const r = p[(k+1) % p.length]; RP.push(q[0], y1, q[1], r[0], y1, r[1], cx, y1 + rh, cz); RC.push(ci, ci, ci); }); }
  if (church) { const tw = merge([[new THREE.BoxGeometry(.9, 2.2, .9).translate(0, 1.1, 0), '#f1ece2'], [new THREE.ConeGeometry(.7, 1.1, 4).rotateY(Math.PI/4).translate(0, 2.75, 0), '#6b4a3a'], [new THREE.BoxGeometry(.06, .5, .06).translate(0, 3.5, 0), '#d4af37'], [new THREE.BoxGeometry(.3, .06, .06).translate(0, 3.55, 0), '#d4af37']]);
   const m = new THREE.Mesh(tw, new THREE.MeshLambertMaterial({ vertexColors: true })); m.position.set(x0 + .5, gmin + lv*.3, (z0 + z1)/2); m.castShadow = true; cg.add(m); }
 });
 const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(WP, 3)); wg.setAttribute('color', new THREE.Float32BufferAttribute(WC, 3)); wg.computeVertexNormals();
 const wm = winMat(.42, .3, true); wm.vertexColors = true; wm.side = THREE.DoubleSide; const walls = new THREE.Mesh(wg, wm); walls.castShadow = walls.receiveShadow = true; cg.add(walls);
 const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(RP, 3)); rg.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(RP.length), 3)); rg.computeVertexNormals();
 const roofs = new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); roofs.castShadow = true; cg.add(roofs);
 const FP = []; FL.forEach(([p, y]) => { const sh = new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, z))), g = new THREE.ShapeGeometry(sh), a = g.attributes.position; const idx = g.index ? g.index.array : null, n = idx ? idx.length : a.count; for (let i = 0; i < n; i++) { const k = idx ? idx[i] : i; FP.push(a.getX(k), y, a.getY(k)); } });
 const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(FP, 3)); fg.computeVertexNormals();
 const flats = new THREE.Mesh(fg, new THREE.MeshLambertMaterial({ color: '#8d9095', side: THREE.DoubleSide })); cg.add(flats);
 /* trees: parks, gardens between houses, street trees, woods */
 const TRS = []; let sd = 11; const rr = () => (sd = (sd*16807) % 2147483647) / 2147483647;
 for (let z = D.z0 + 2; z < D.z0 + PD - 2; z += 3.2) for (let x = D.x0 + 2; x < D.x0 + PW - 2; x += 3.2) {
  const px = x + (rr() - .5)*2.6, pz = z + (rr() - .5)*2.6, k = gi(px, pz); if (k < 0 || gBuilt[k] || gRoad[k]) continue;
  const lu = luAt(px, pz), town = Math.hypot(px - TCX, (pz - TCZ)*1.1) < TR_;
  const pr = lu === 'p' ? .75 : lu === 'w' ? .9 : lu === 'cm' ? .5 : lu === 'f' || lu === 'v' || lu === 's' || lu === 'i' ? 0 : town ? .3 : .05;
  if (rr() < pr) TRS.push([px, chirH(px, pz), pz, .55 + rr()*.5, rr()]); }
 const treeG = merge([[new THREE.CylinderGeometry(.06, .09, .7, 5).translate(0, .35, 0), '#6b4a2e'], [new THREE.SphereGeometry(.55, 7, 5).scale(1, 1.1, 1).translate(0, 1.1, 0), '#ffffff']]);
 const ctM = new THREE.InstancedMesh(treeG, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, TRS.length)); ctM.castShadow = true;
 TRS.forEach((t, i) => { M.position.set(t[0], t[1] - .05, t[2]); M.rotation.set(0, t[4]*6, 0); M.scale.set(t[3], t[3], t[3]); M.updateMatrix(); ctM.setMatrixAt(i, M.matrix); ctM.setColorAt(i, C('#5e8f3e')); }); cg.add(ctM);
 /* towns with few mapped buildings: fill residential areas with simple houses */
 if (T.bld.length < 1500) { const HSx = [];
  LU.filter(l => l.k === 'r').forEach(l => { for (let x = l.b[0]; x <= l.b[1]; x += 3.4) for (let z = l.b[2]; z <= l.b[3]; z += 3.4) { if (rr() < .4) continue; const px = x + (rr() - .5)*1.2, pz = z + (rr() - .5)*1.2, k = gi(px, pz); if (k < 0 || gBuilt[k] || gRoad[k] || !pip(px, pz, l.p)) continue; HSx.push([px, chirH(px, pz), pz, rr()*.4, .8 + rr()*.4, Math.floor(rr()*8)]); } });
  if (HSx.length) { const hg_ = merge([[new THREE.BoxGeometry(1.2, .75, .95).translate(0, .37, 0), '#ffffff'], [new THREE.BoxGeometry(1.22, .12, .04).translate(0, .45, .48), '#3a3f4a']]), rg_ = new THREE.ConeGeometry(.92, .62, 4).rotateY(Math.PI/4).scale(1, 1, .8).translate(0, 1.06, 0);
   const hm = new THREE.InstancedMesh(hg_, new THREE.MeshLambertMaterial({ vertexColors: true }), HSx.length), rm = new THREE.InstancedMesh(rg_, new THREE.MeshLambertMaterial(), HSx.length);
   HSx.forEach((h, i) => { M.position.set(h[0], h[1] - .15, h[2]); M.rotation.set(0, h[3], 0); M.scale.set(h[4], h[4], h[4]); M.updateMatrix(); hm.setMatrixAt(i, M.matrix); rm.setMatrixAt(i, M.matrix); hm.setColorAt(i, C(wallC[h[5] % wallC.length])); rm.setColorAt(i, C(roofC[h[5] % roofC.length])); });
   hm.castShadow = rm.castShadow = true; cg.add(hm, rm); } }
 (LMK[T.key] || []).forEach(l => { const W = '#e9e2d0', GR = '#5f8f7a', GO = '#d4af37', P = [], dome = (r, x, y, z, c) => P.push([new THREE.SphereGeometry(r, 10, 6, 0, 6.3, 0, 1.6).translate(x, y, z), c]), box = (w, h, d, x, y, z, c) => P.push([new THREE.BoxGeometry(w, h, d).translate(x, y, z), c]), cyl = (r, h, x, y, z, c, n) => P.push([new THREE.CylinderGeometry(r, r, h, n || 10).translate(x, y, z), c]);
  const cathedral = (wall, roof, big, small) => { box(4.6, 2.2, 6.4, 0, 1.1, 0, wall); box(6.4, 2, 3, 0, 1, .4, wall); box(4.8, .25, 6.6, 0, 2.3, 0, roof); box(6.6, .25, 3.2, 0, 2.1, .4, roof);
   cyl(1.5, 1.6, 0, 3.2, .4, wall, 12); dome(1.6, 0, 4, .4, big); box(.07, .7, .07, 0, 5.9, .4, GO); box(.36, .07, .07, 0, 6, .4, GO);
   box(1.5, 4.6, 1.5, 0, 2.3, -3.4, wall); cyl(.6, .7, 0, 4.95, -3.4, wall); dome(.72, 0, 5.3, -3.4, big); box(.06, .5, .06, 0, 6.2, -3.4, GO);
   [[-1.7, -1.3], [1.7, -1.3], [-1.7, 2.1], [1.7, 2.1]].forEach(([x, z]) => { cyl(.55, .7, x, 2.75, z, wall); dome(.62, x, 3.1, z, small); });
   cyl(1.2, 1.8, 0, .9, 3.5, wall); dome(1.2, 0, 1.8, 3.5, roof); };
  let sc = 1, rot = Math.PI/2;
  if (l.k === 'nevsky') cathedral(W, GR, GO, GR);
  else if (l.k === 'varnacat') { cathedral('#d9cdb8', '#7a8f8a', GO, '#9aa9a4'); sc = .62; }
  else if (l.k === 'shipka') { cathedral('#e8b9a8', '#3f7f5f', GO, GO); sc = .5; rot = 0; }
  else if (l.k === 'tsar') { box(1.5, 1.7, 2.6, 0, .85, 0, '#cdbfa8'); box(1.7, .3, 2.8, 0, 1.85, 0, '#a4472b'); box(.9, 3.4, .9, 0, 1.7, -1.8, '#cdbfa8'); P.push([new THREE.ConeGeometry(.8, .9, 4).rotateY(Math.PI/4).translate(0, 3.85, -1.8), '#a4472b']); cyl(.6, 1.2, 0, .6, 1.6, '#cdbfa8'); for (let a = 0; a < 9; a++) { const t = a/9*6.283, wx = Math.cos(t)*4.2, wz = Math.sin(t)*3.4; P.push([new THREE.BoxGeometry(2.6, .9, .35).rotateY(-t + Math.PI/2).translate(wx, .2, wz), '#9a917f']); } }
  else if (l.k === 'tower') { box(.9, 2, .9, 0, 1, 0, '#9a917f'); box(1.1, .3, 1.1, 0, 2.1, 0, '#8a8272'); [[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]].forEach(([x, z]) => box(.25, .3, .25, x, 2.4, z, '#8a8272')); }
  const m = new THREE.Mesh(merge(P), new THREE.MeshLambertMaterial({ vertexColors: true })); m.position.set(l.x, chirH(l.x, l.z) - .1, l.z); m.rotation.y = rot; m.scale.set(sc, sc, sc); m.castShadow = true; cg.add(m); });
 if (T.key === 'asenovgrad') { const fx = 1026, fz = 1730, fy = chirH(fx, fz);
  const fort = new THREE.Mesh(merge([[new THREE.CylinderGeometry(3.2, 4.6, 5, 7).translate(0, -2.2, 0), '#8d8a80'], [new THREE.BoxGeometry(1.5, 1.5, 3.4).translate(0, 1.05, 0), '#c9b79a'], [new THREE.BoxGeometry(1.6, .5, 3.5).translate(0, 2.05, 0), '#a85a3a'], [new THREE.CylinderGeometry(.62, .62, 1.3, 8).translate(0, 2.7, -.5), '#c9b79a'], [new THREE.SphereGeometry(.68, 8, 5, 0, 6.3, 0, 1.6).translate(0, 3.35, -.5), '#a85a3a'], [new THREE.BoxGeometry(.9, 2.6, .9).translate(0, 1.6, 1.9), '#c9b79a'], [new THREE.ConeGeometry(.75, .7, 4).rotateY(Math.PI/4).translate(0, 3.25, 1.9), '#a85a3a'], [new THREE.BoxGeometry(5.2, .9, .35).translate(0, .4, -2.6), '#9a917f'], [new THREE.BoxGeometry(.35, .9, 4.4).translate(2.5, .4, -.4), '#9a917f'], [new THREE.BoxGeometry(.7, 1.6, .7).translate(2.5, .8, -2.6), '#9a917f']]), new THREE.MeshLambertMaterial({ vertexColors: true }));
  fort.position.set(fx, fy + .3, fz); fort.rotation.y = .5; fort.scale.set(1.3, 1.3, 1.3); fort.castShadow = true; cg.add(fort); }
 makeProps(T.named, (x, z) => chirH(x, z) + .05, cg);
 /* street lamps along town streets */
 const LP = []; T.roads.forEach(r => { if (!['residential', 'tertiary', 'secondary', 'pedestrian', 'unclassified', 'living_street'].includes(r.t)) return; let acc = 0; for (let k = 1; k < r.p.length; k++) { const a = r.p[k-1], b = r.p[k], l = Math.hypot(b[0]-a[0], b[1]-a[1]); for (let s = (8 - acc % 8); s < l; s += 8) { const x = a[0] + (b[0]-a[0])*s/l + (b[1]-a[1])/l*.7, z = a[1] + (b[1]-a[1])*s/l - (b[0]-a[0])/l*.7; LP.push(x, chirH(x, z) + .9, z); } acc += l; } });
 const lampG = new THREE.BufferGeometry(); lampG.setAttribute('position', new THREE.Float32BufferAttribute(LP, 3)); cg.add(new THREE.Points(lampG, lampM));
 /* cars and people moving along the real streets */
 const route = (p) => { const L = [0]; for (let k = 1; k < p.length; k++) L.push(L[k-1] + Math.hypot(p[k][0]-p[k-1][0], p[k][1]-p[k-1][1])); return { p, L, len: L[L.length-1] }; };
 const along = (r, s) => { const p = r.p; let j = 1; while (j < p.length - 1 && r.L[j] < s) j++; const a = p[j-1], b = p[j], f = Math.max(0, Math.min(1, (s - r.L[j-1]) / Math.max(.001, r.L[j] - r.L[j-1]))); return [a[0] + (b[0]-a[0])*f, a[1] + (b[1]-a[1])*f, Math.atan2(b[1]-a[1], b[0]-a[0])]; };
 const carRoutes = T.roads.filter(r => ['motorway', 'secondary', 'tertiary', 'residential', 'unclassified'].includes(r.t)).map(r => Object.assign(route(r.p), { t: r.t })).filter(r => r.len > 15);
 const walkRoutes = T.roads.filter(r => ['footway', 'pedestrian', 'residential', 'living_street'].includes(r.t)).map(r => Object.assign(route(r.p), { t: r.t })).filter(r => r.len > 10 && Math.hypot(r.p[0][0] - TCX, r.p[0][1] - TCZ) < TR_*1.25);
 const cg2 = merge([[new THREE.BoxGeometry(2.0, .5, .9).translate(0, .4, 0), '#ffffff'], [new THREE.BoxGeometry(1.1, .4, .82).translate(-.15, .82, 0), '#2a3540'], ...[[.65, .45], [.65, -.45], [-.65, .45], [-.65, -.45]].map(([a, b]) => [new THREE.CylinderGeometry(.2, .2, .12, 8).rotateX(Math.PI/2).translate(a, .2, b), '#111'])]);
 const CARS = []; carRoutes.forEach(r => { const n = r.t === 'motorway' ? Math.ceil(r.len/40) : r.t === 'residential' ? (rr() < .5 ? 1 : 0) : Math.ceil(r.len/60); for (let i = 0; i < n; i++) CARS.push({ r, s: rr()*r.len, v: (r.t === 'motorway' ? 9 : r.t === 'residential' ? 2.2 : 4) * (rr() < .5 ? 1 : -1) }); });
 const CC = ['#c0392b', '#ecf0f1', '#2c3e50', '#7f8c8d', '#2980b9', '#f1c40f', '#27ae60', '#bdc3c7', '#8e44ad'];
 const ccM = new THREE.InstancedMesh(cg2, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, CARS.length)); CARS.forEach((c, i) => ccM.setColorAt(i, C(CC[i % CC.length]))); ccM.castShadow = true; cg.add(ccM);
 const clG = new THREE.BufferGeometry(); clG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(CARS.length*3), 3)); const cLights = new THREE.Points(clG, carLM); cLights.frustumCulled = false; cg.add(cLights);
 const pedG = merge([[new THREE.BoxGeometry(.13, .42, .09).translate(0, .21, .07), '#2d3640'], [new THREE.BoxGeometry(.13, .42, .09).translate(0, .21, -.07), '#2d3640'], [new THREE.BoxGeometry(.2, .42, .32).translate(0, .62, 0), '#ffffff'], [new THREE.SphereGeometry(.1, 7, 5).translate(0, .92, 0), '#e9c6a5']]);
 const PEDS = []; walkRoutes.forEach(r => { const n = r.t === 'pedestrian' ? 8 : r.t === 'footway' ? 2 : 1; for (let i = 0; i < n; i++) PEDS.push({ r, s: rr()*r.len, v: (.3 + rr()*.2) * (rr() < .5 ? 1 : -1), side: (rr() - .5)*(RWD[r.t] || .4)*2 + (r.t === 'residential' ? (rr() < .5 ? .55 : -.55) : 0), kid: rr() < .2, ph: rr()*6 }); });
 const cpM = new THREE.InstancedMesh(pedG, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, PEDS.length)); PEDS.forEach((p, i) => cpM.setColorAt(i, C(CC[(i*7) % CC.length]))); cpM.castShadow = true; cg.add(cpM);
 /* train on the railway */
 const railR = T.rail.map(route).sort((a, b) => b.len - a.len)[0];
 const trainG = merge([[new THREE.BoxGeometry(3.4, .9, .8).translate(0, .75, 0), '#2e7d4f'], [new THREE.BoxGeometry(3.4, .12, .82).translate(0, 1.25, 0), '#d9d9d9'], [new THREE.BoxGeometry(3.42, .25, .84).translate(0, .85, 0), '#e8e2c8']]);
 const trM = new THREE.InstancedMesh(trainG, new THREE.MeshLambertMaterial({ vertexColors: true }), 4); trM.castShadow = true; cg.add(trM); const TRN = { s: 0, v: 5 };
 /* labels for the named places */
 const CL = [], MINOR = ['restaurant', 'cafe', 'bar', 'pub', 'fast_food', 'hotel', 'guest_house', 'bakery', 'ice_cream', 'pharmacy', 'cinema', 'fountain', 'viewpoint', 'artwork', 'archaeological_site', 'castle', 'ruins', 'monastery', 'townhall', 'university', 'stadium', 'sports_centre', 'swimming_pool', 'playground'], KEEP = [...MINOR, 'museum', 'place_of_worship', 'monument', 'memorial', 'community_centre', 'park', 'marketplace', 'theatre', 'hospital', 'school', 'town', 'attraction', 'arts_centre', 'library'];
 const lc = { restaurant: '#d35400', fast_food: '#d35400', cafe: '#8d6e63', bar: '#8e1b4a', pub: '#8e1b4a', bakery: '#c59d5f', ice_cream: '#e8589a', hotel: '#00838f', guest_house: '#00838f', castle: '#a04000', ruins: '#a04000', archaeological_site: '#a04000', monastery: '#8e44ad', viewpoint: '#16a085', museum: '#b9770e', place_of_worship: '#8e44ad', monument: '#7f8c8d', memorial: '#7f8c8d', community_centre: '#2e86c1', park: '#27ae60', marketplace: '#d35400', school: '#5d6d7e', hospital: '#c0392b', town: '#14202e' };
 const seenC = new Set(); T.named.forEach(n => { if (!KEEP.includes(n[2]) || seenC.has(n[3])) return; seenC.add(n[3]); const b = document.createElement('div'); b.className = 'plbl'; b.innerHTML = `<i style="background:${lc[n[2]] || '#566573'}"></i><span></span>`; $('labels').appendChild(b); CL.push({ x: n[0], z: n[1], y: chirH(n[0], n[1]) + 1.6, n: n[3], ne: n[4], el: b, town: n[2] === 'town' || n[2] === 'city', minor: ['restaurant', 'cafe', 'bar', 'pub', 'fast_food', 'hotel', 'guest_house', 'bakery', 'ice_cream', 'pharmacy', 'playground'].includes(n[2]) }); });
 const relabel = () => CL.forEach(l => { l.el.lastChild.textContent = bgName(l.n, l.ne); }); relabel();
 const paintT = (P, snow) => {
  const col = ctg.attributes.color, tn = ctg.attributes.normal, c = new THREE.Color(), S = st.season;
  const LC = { f: P.field, v: { jaro:'#7fa04f', leto:'#6f8c45', podzim:'#a87e3a', zima:'#8f846a' }[S], o: { jaro:'#8fbf6a', leto:'#6f9a48', podzim:'#a8823e', zima:'#8f8a73' }[S], p: '#6fa84f', s: '#6fa84f', cm: '#7f9a6a', g: P.grass, w: '#4a6a36', r: '#cfc5ae', i: '#b8b2a5', c: '#c9c2b2' };
  for (let i = 0; i < ctp.count; i++) { const x = ctp.getX(i), z = ctp.getZ(i), k = CLU[i], r = Math.hypot(x - TCX, (z - TCZ)*1.1);
   const fh = Math.abs(Math.sin(Math.floor(x/30)*12.9898 + Math.floor((z + x*.2)/22)*78.233)*43758.5) % 1;
   if (k === 'f' || (!k && r > TR_*1.15)) c.copy(P.field[Math.floor(fh*4)]); else if (k && LC[k]) c.set(LC[k]); else c.copy(P.grass).lerp(urban, sm(TR_*1.5, TR_*.7, r)*.7);
   if (snow) c.lerp(snowC, snow*.85); c.multiplyScalar(.9 + .12*tn.getY(i)); col.setXYZ(i, c.r, c.g, c.b); }
  col.needsUpdate = true;
  const rca = rg.attributes.color; for (let i = 0; i < rca.count; i++) { c.set(roofC[RC[i]]); if (snow) c.lerp(snowC, .88); rca.setXYZ(i, c.r, c.g, c.b); } rca.needsUpdate = true;
  flats.material.color.set(snow ? '#eef1f4' : '#8d9095');
  TRS.forEach((t, i) => { c.copy(C(S === 'zima' ? '#6b5a46' : S === 'podzim' ? (t[4] < .5 ? '#d98a2b' : '#c2552d') : S === 'jaro' ? (t[4] < .2 ? '#f2c4d6' : '#7cbf55') : (t[4] < .5 ? '#4f8a3a' : '#6a9e43'))); if (snow) c.lerp(snowC, .5); ctM.setColorAt(i, c); }); ctM.instanceColor.needsUpdate = true;
 };
 const CPC = { x: D.x0 + PW/2, z: D.z0 + PD/2 };
 const stepT = (dt, et) => {
  const tg = controls.target, dc = Math.hypot(camera.position.x - CPC.x, camera.position.z - CPC.z); cg.visible = dc < 3800;
  const active = Math.hypot(tg.x - CPC.x, tg.z - CPC.z) < Math.max(600, PW*.6) && camera.position.distanceTo(tg) < 800, W = innerWidth, Hh = innerHeight;
  CL.forEach(l => { E.v.set(l.x, l.y, l.z); const d = E.v.distanceTo(camera.position); E.v.project(camera); const vis = active && E.v.z < 1 && d < (l.town ? 700 : l.minor ? 90 : 260) && Math.abs(E.v.x) < 1.05 && Math.abs(E.v.y) < 1.05; l.el.style.display = vis ? 'flex' : 'none'; if (vis) l.el.style.transform = `translate(${(E.v.x*.5+.5)*W}px, ${(-E.v.y*.5+.5)*Hh}px) translate(-50%,-50%)`; });
  if (!active) return;
  const la = clG.attributes.position.array;
  CARS.forEach((c, i) => { c.s += c.v*dt; if (c.s > c.r.len || c.s < 0) { c.v = -c.v; c.s = Math.max(0, Math.min(c.r.len, c.s)); } const q = along(c.r, c.s), a = q[2], sg = Math.sign(c.v), off = (RWD[c.r.t] || .4)*.45*sg, x = q[0] - Math.sin(a)*off, z = q[1] + Math.cos(a)*off, y = chirH(x, z) + .06;
   M.position.set(x, y, z); M.rotation.set(0, -a + (sg < 0 ? Math.PI : 0), 0); M.scale.set(.32, .32, .32); M.updateMatrix(); ccM.setMatrixAt(i, M.matrix); la[i*3] = x + Math.cos(a)*sg*.35; la[i*3+1] = y + .15; la[i*3+2] = z + Math.sin(a)*sg*.35; });
  ccM.instanceMatrix.needsUpdate = clG.attributes.position.needsUpdate = true;
  const day = sm(-.12, .25, Math.sin((st.time-6)/12*Math.PI)); cpM.count = Math.round(PEDS.length * Math.min(1, (.2 + .8*day) * (st.weather === 'dest' || st.weather === 'snih' ? .45 : 1)));
  PEDS.forEach((p, i) => { if (i >= cpM.count) return; p.s += p.v*dt; if (p.s > p.r.len || p.s < 0) { p.v = -p.v; p.s = Math.max(0, Math.min(p.r.len, p.s)); } const q = along(p.r, p.s), a = q[2], x = q[0] - Math.sin(a)*p.side, z = q[1] + Math.cos(a)*p.side, s = p.kid ? .36 : .55;
   M.position.set(x, chirH(x, z) + .06 + Math.abs(Math.sin(et*7 + p.ph))*.02, z); M.rotation.set(0, -a + (p.v < 0 ? Math.PI : 0), 0); M.scale.set(s, s, s); M.updateMatrix(); cpM.setMatrixAt(i, M.matrix); });
  cpM.instanceMatrix.needsUpdate = true;
  if (railR) { TRN.s += TRN.v*dt; if (TRN.s > railR.len + 60 || TRN.s < -60) TRN.v = -TRN.v; for (let k = 0; k < 4; k++) { const s = TRN.s - k*3.6*Math.sign(TRN.v), q = along(railR, Math.max(0, Math.min(railR.len, s))); M.position.set(q[0], chirH(q[0], q[1]) + .07, q[1]); M.rotation.set(0, -q[2], 0); M.scale.set(1, 1, 1); M.updateMatrix(); if (s < 0 || s > railR.len) { M.scale.set(0, 0, 0); M.updateMatrix(); } trM.setMatrixAt(k, M.matrix); } trM.instanceMatrix.needsUpdate = true; }
 };
 const hT = { T, paint: paintT, step: stepT, relabel, cg, CL, mats: [roadsM.material] }; TOWNS.push(hT); return hT;
}
/* towns are built when you fly close and removed again when you leave, to keep the map fast */
const TLOAD = {}, HSAVE = {};
function horizLower(m, on){ const b = m.bbox; if (on) { const sv = []; for (let i = 0; i < hp.count; i++) { const x = hp.getX(i), z = hp.getZ(i); if (x > b[0] - 90 && x < b[1] + 90 && z > b[2] - 90 && z < b[3] + 90) { sv.push([i, hp.getY(i)]); hp.setY(i, hp.getY(i) - 45); } } HSAVE[m.key] = sv; } else (HSAVE[m.key] || []).forEach(([i, y]) => hp.setY(i, y)); hp.needsUpdate = true; }
async function loadTown(m){
 TLOAD[m.key] = 'loading';
 try { const r = await fetch('towns/' + m.key + '.json'); if (!r.ok) throw 0; const T = await r.json(); if (TLOAD[m.key] !== 'loading') return;
  installTown(m, T);
 } catch (e) { TLOAD[m.key] = null; }
}
function installTown(m, T){
 {
  T.key = m.key; PATCHES.unshift(T.dem); if (window._provLower) window._provLower(m.key, true); horizLower(m, true);
  const h = buildTown(T);
  if (m.island && E.BGC) { const BASE = m.base || E.BGC.dem; const b = m.bbox, ax = [], az = [], M_ = 140, st_ = 20; const axis = (a0, a1, out) => { for (let v = a0 - M_; v < a0 - .01; v += st_) out.push(v); const n = Math.max(1, Math.round((a1 - a0)/st_)); for (let k = 0; k <= n; k++) out.push(a0 + (a1 - a0)*k/n); for (let v = a1 + st_; v < a1 + M_ + .01; v += st_) out.push(v); };
   axis(b[0], b[1], ax); axis(b[2], b[3], az); const AP = [], hy = (x, z) => { const cx = Math.min(b[1] - .01, Math.max(b[0] + .01, x)), cz = Math.min(b[3] - .01, Math.max(b[2] + .01, z)), d = Math.hypot(x - cx, z - cz), e = patchH(T.dem, cx, cz), c = triH(BASE, x, z); if (c <= -15.95 && e <= -15.95) return -17; const t = sm(0, 40, d); return e + (c - e)*t + .25*t; };
   const inn = (x, z) => x > b[0] - .01 && x < b[1] + .01 && z > b[2] - .01 && z < b[3] + .01;
   for (let i = 0; i < ax.length - 1; i++) for (let j = 0; j < az.length - 1; j++) { const x0 = ax[i], x1 = ax[i+1], z0 = az[j], z1 = az[j+1]; if (inn(x0, z0) && inn(x1, z1)) continue; const q = [[x0, z0], [x0, z1], [x1, z0], [x1, z0], [x0, z1], [x1, z1]]; q.forEach(([x, z]) => AP.push(x, hy(x, z), z)); }
   const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.Float32BufferAttribute(AP, 3)); ag.computeVertexNormals(); const apron = new THREE.Mesh(ag, new THREE.MeshLambertMaterial({ color: '#b9c98a' })); apron.receiveShadow = true; h.cg.add(apron); h.apron = apron; }
  const MAPm = E.toFlat(h.cg); if (h.apron) { const am = h.apron.material, p0 = h.paint; h.paint = (P, snow) => { p0(P, snow); am.color.set(snow ? '#eef2f4' : P.field || '#b9c98a'); }; } h.mats = h.mats.map(x => MAPm.get(x) || x); if (window._lastPaint) h.paint(...window._lastPaint); TLOAD[m.key] = h; return h;
 }
}
function unloadTown(m){
 const h = TLOAD[m.key]; TLOAD[m.key] = null; if (!h || h === 'loading') return;
 scene.remove(h.cg); h.cg.traverse(o => { if (o.geometry) o.geometry.dispose(); });
 h.CL.forEach(l => l.el.remove()); const ti = TOWNS.indexOf(h); if (ti >= 0) TOWNS.splice(ti, 1);
 const di = PATCHES.indexOf(h.T.dem); if (di >= 0) PATCHES.splice(di, 1);
 h.mats.forEach(mt => { const k = ROADMATS.indexOf(mt); if (k >= 0) ROADMATS.splice(k, 1); });
 if (window._provLower) window._provLower(m.key, false); horizLower(m, false);
}
let tmTick = 1;
window._townMgr = (dt) => { tmTick += dt; if (tmTick < .5) return; tmTick = 0; const tg = controls.target, cp = camera.position, far = Math.max(0, cp.distanceTo(tg) - 600)*.5;
 E.TOWN_MAN.forEach(m => { const bx = m.bbox, d = Math.hypot(Math.max(bx[0] - tg.x, 0, tg.x - bx[1]), Math.max(bx[2] - tg.z, 0, tg.z - bx[3])) + far;
  if (d < 900 && !TLOAD[m.key]) loadTown(m); else if (d > 2000 && TLOAD[m.key]) unloadTown(m); }); };
window._cp = (P, snow) => { window._lastPaint = [P, snow]; TOWNS.forEach(t => t.paint(P, snow)); }; window._cstep = (dt, et) => TOWNS.forEach(t => t.step(dt, et)); window._crelabel = () => TOWNS.forEach(t => t.relabel());
 return {
  get TLOAD() { return TLOAD; },
  get installTown() { return installTown; },
  get unloadTown() { return unloadTown; },
 };
}
