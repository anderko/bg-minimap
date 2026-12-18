/* ---------- Stara Zagora province: coarse terrain, real roads, rivers, reservoirs, simplified villages ---------- */
import { THREE } from './three.js';

/** @param {import('./context').EngineContext} E engine state and functions shared between the engine's modules */
export function installProvince(E) {
 const { $, C, H, M, PATCHES, VEX, bgName, camera, lowpoly, merge, nz, patchH, pip, rock, scene, sm, snowC, st, urban } = E;
const REGIONS = [];
function buildRegion(PROV, subName){
 const PROVSTEP = { sub: subName };
 PROV.res = PROV.res.filter(p => p.length > 2); PROV.lu = PROV.lu.filter(([k, p]) => p.length > 2); PROV.water = PROV.water.filter(([n, p]) => p.length > 2);
 const D = PROV.dem, PW = (D.nx - 1)*D.dx, PD = (D.nz - 1)*D.dx, pv = new THREE.Group(); scene.add(pv);
 const COARSE = D.dx >= 100, dbox = (P) => [P.x0, P.x0 + (P.nx-1)*P.dx, P.z0, P.z0 + (P.nz-1)*P.dx], BOXES = E.RES_MAN.concat([E.PAMP && { key: 'pamporovo', bbox: dbox(E.PAMP.dem) }, E.CHEP && { key: 'chepelare', bbox: dbox(E.CHEP.dem) }].filter(Boolean));
 const inMain = (x, z) => x > -1899 && x < 879 && z > -479 && z < 2659, EARLY = PATCHES.slice(0, PATCHES.indexOf(PROV.dem)).filter(P => P.dx >= 25);
 const underT = (x, z) => inMain(x, z) || EARLY.some(P => x > P.x0 && x < P.x0 + (P.nx-1)*P.dx && z > P.z0 && z < P.z0 + (P.nz-1)*P.dx);
 const fine = (x, z) => inMain(x, z) || E.TOWN_MAN.some(m => x >= m.bbox[0] && x <= m.bbox[1] && z >= m.bbox[2] && z <= m.bbox[3]);
 PROV.places = PROV.places.filter(q => !inMain(q[0], q[1])); PROV.water = PROV.water.filter(([n, p]) => !inMain(p[0][0], p[0][1])); PROV.res = PROV.res.filter(p => !inMain(p[0][0], p[0][1]));
 const g = new THREE.PlaneGeometry(PW, PD, D.nx - 1, D.nz - 1); g.rotateX(-Math.PI/2); g.translate(D.x0 + PW/2, 0, D.z0 + PD/2);
 const seaY = h => D.dx >= 100 && h <= -15.95 ? -19 : h; const gp = g.attributes.position, TIDX = {}; for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i); gp.setY(i, seaY(patchH(D, x, z)) - (underT(x, z) ? 40 : 0)); for (const m of E.TOWN_MAN) if (x >= m.bbox[0] && x <= m.bbox[1] && z >= m.bbox[2] && z <= m.bbox[3]) (TIDX[m.key] = TIDX[m.key] || []).push(i); }
 const DROP = D.dx >= 100 ? 45 : 3; if (COARSE) { for (const m of BOXES) for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i); if (x >= m.bbox[0] && x <= m.bbox[1] && z >= m.bbox[2] && z <= m.bbox[3]) (TIDX[m.key] = TIDX[m.key] || []).push(i); } }
 PROVSTEP.lower = (key, on) => { (TIDX[key] || []).forEach(i => { const x = gp.getX(i), z = gp.getZ(i); gp.setY(i, seaY(patchH(D, x, z)) - (underT(x, z) ? 40 : on ? DROP : 0)); }); gp.needsUpdate = true; };
 PROVSTEP.addBox = (key, b) => { if (TIDX[key]) return; const a = []; if (b[1] > D.x0 && b[0] < D.x0 + PW && b[3] > D.z0 && b[2] < D.z0 + PD) for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i); if (x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3]) a.push(i); } TIDX[key] = a; };
 PROVSTEP.dropBox = (key) => { delete TIDX[key]; };
 if (COARSE) ['pamporovo', 'chepelare'].forEach(k => PROVSTEP.lower(k, true));
 g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(gp.count*3), 3));
 const ter = new THREE.Mesh(g, lowpoly(D.dx)); if (COARSE) { const sea = new THREE.Mesh(new THREE.PlaneGeometry(PW, PD).rotateX(-Math.PI/2).translate(D.x0 + PW/2, -15.9, D.z0 + PD/2), new THREE.MeshPhongMaterial({ color: '#6fb1cf', shininess: 50 })); pv.add(sea); const known = new Set(); REGIONS.forEach(r => r.places.forEach(q => known.add(q[3]))); PROV.places = PROV.places.filter(q => !known.has(q[3])); } ter.receiveShadow = true; pv.add(ter);
 /* land-use class per vertex: forest, vineyard, orchard, residential */
 const polys = PROV.lu.map(([k, p]) => ({ k, p })).concat(PROV.res.map(p => ({ k: 'r', p })));
 polys.forEach(o => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; o.p.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }); o.b = [x0, x1, z0, z1]; });
 const CLS = new Uint8Array(gp.count), KC = { w: 1, v: 2, o: 3, r: 4 };
 const cellIdx = (x, z) => [Math.round((x - D.x0)/D.dx), Math.round((z - D.z0)/D.dx)];
 polys.forEach(o => { const [i0, j0] = cellIdx(o.b[0], o.b[2]), [i1, j1] = cellIdx(o.b[1], o.b[3]);
  for (let j = Math.max(0, j0); j <= Math.min(D.nz - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(D.nx - 1, i1); i++) { const x = D.x0 + i*D.dx, z = D.z0 + j*D.dx; if (pip(x, z, o.p)) { const k = j*D.nx + i; if (KC[o.k] > CLS[k] || o.k === 'r') CLS[k] = KC[o.k]; } } });
 const mAt = (i) => patchH(D, gp.getX(i), gp.getZ(i))/VEX*10 + 160;
 /* forest trees on forest cells and high slopes */
 const TRE = []; let sd = 23; const rr = () => (sd = (sd*16807) % 2147483647) / 2147483647;
 for (let i = 0; i < gp.count && TRE.length < 26000 && !COARSE; i++) { const x = gp.getX(i), z = gp.getZ(i), m = mAt(i); if (fine(x, z) || underT(x, z)) continue;
  const forest = CLS[i] === 1 || (CLS[i] === 0 && m > 650 && m < 1750 && nz(x*.05, z*.05) > .85);
  if (!forest) continue; const n = m > 900 ? 3 : 2; for (let k = 0; k < n; k++) { const px = x + (rr() - .5)*D.dx, pz = z + (rr() - .5)*D.dx; TRE.push([px, H(px, pz), pz, 2 + rr()*1.6, m > 1000 ? 1 : rr() < .35 ? 1 : 0]); } }
 const conG = merge([[new THREE.CylinderGeometry(.1, .14, .6, 5).translate(0, .3, 0), '#5a4030'], [new THREE.ConeGeometry(.9, 1.7, 6).translate(0, 1.3, 0), '#ffffff'], [new THREE.ConeGeometry(.6, 1.2, 6).translate(0, 2.1, 0), '#ffffff']]);
 const decG = merge([[new THREE.CylinderGeometry(.1, .14, .8, 5).translate(0, .4, 0), '#6b4a2e'], [new THREE.IcosahedronGeometry(.9, 0).scale(1, .9, 1).translate(0, 1.5, 0), '#ffffff']]);
 const CON = TRE.filter(t => t[4]), DEC = TRE.filter(t => !t[4]);
 const mkT = (arr, geo) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, arr.length)); arr.forEach((t, i) => { M.position.set(t[0], t[1] - .1, t[2]); M.rotation.set(0, i, 0); M.scale.set(t[3], t[3], t[3]); M.updateMatrix(); m.setMatrixAt(i, M.matrix); m.setColorAt(i, C('#3f7f5f')); }); pv.add(m); return m; };
 const conM = mkT(CON, conG), decM = mkT(DEC, decG);
 /* ribbons: roads, rivers, railways */
 function ribbon(p, w, lift, col, out){ for (let k = 1; k < p.length; k++) { const a = p[k-1], b = p[k], dx = b[0]-a[0], dz = b[1]-a[1], l = Math.hypot(dx, dz); if (l < .01) continue; const n = Math.max(1, Math.ceil(l/6)), nx_ = -dz/l*w, nz_ = dx/l*w;
  for (let s = 0; s < n; s++) { const x1 = a[0] + dx*s/n, z1 = a[1] + dz*s/n, x2 = a[0] + dx*(s+1)/n, z2 = a[1] + dz*(s+1)/n; if ((COARSE ? underT : inMain)((x1 + x2)/2, (z1 + z2)/2)) continue; const q = [[x1 + nx_, z1 + nz_], [x1 - nx_, z1 - nz_], [x2 - nx_, z2 - nz_], [x2 + nx_, z2 + nz_]];
   for (const [qx, qz] of [q[0], q[1], q[2], q[0], q[2], q[3]]) { out.P.push(qx, H(qx, qz) + lift, qz); out.C.push(col.r, col.g, col.b); } } } }
 const mk = (fill, f) => { const o = { P: [], C: [] }; fill(o); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(o.P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(o.C, 3)); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: f })); m.receiveShadow = true; pv.add(m); return m; };
 const RWP = [1.3, 1.1, .9, .7, .55, .45], RCP = ['#646a86', '#6c7290', '#727894', '#7a8099', '#8187a0', '#7a8099'].map(C);
 mk(o => PROV.roads.forEach(([c, p]) => { if (p.every(([x, z]) => fine(x, z))) return; ribbon(p, RWP[c] || .5, .08, RCP[c] || RCP[4], o); }), -2);
 mk(o => PROV.rivers.forEach(([n, p]) => ribbon(p, .9, .05, C('#8cc4dc'), o)), -3);
 mk(o => PROV.rail.forEach(p => ribbon(p, .3, .1, C('#6a5a4c'), o)), -3);
 /* reservoirs and lakes */
 const WP = []; PROV.water.forEach(([n, p]) => { if (p.length < 4) return; let y = 1e9; p.forEach(([x, z]) => { y = Math.min(y, H(x, z)); }); const sh = new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, z))), sg_ = new THREE.ShapeGeometry(sh), a = sg_.attributes.position, idx = sg_.index ? sg_.index.array : null, n_ = idx ? idx.length : a.count; for (let i = 0; i < n_; i++) { const k = idx ? idx[i] : i; WP.push(a.getX(k), y + .25, a.getY(k)); } });
 const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(WP, 3)); wg.computeVertexNormals();
 const lakes = new THREE.Mesh(wg, new THREE.MeshPhongMaterial({ color: '#8cc4dc', shininess: 60, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); pv.add(lakes);
 /* life on the water: sailboats, rowing and motor boats, windsurfers, kitesurfers, swimmers, kayaks on rivers */
 const LAKES = []; PROV.water.forEach(([n, p]) => { if (p.length < 4) return; let A = 0, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y = 1e9; p.forEach((q, k) => { const r = p[(k+1) % p.length]; A += q[0]*r[1] - r[0]*q[1]; x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); y = Math.min(y, H(q[0], q[1])); }); A = Math.abs(A)/2; if (A > 350) LAKES.push({ n, p, A, b: [x0, x1, z0, z1], y: y + .25, cx: (x0 + x1)/2, cz: (z0 + z1)/2 }); });
 const inLake = (L, x, z) => x > L.b[0] && x < L.b[1] && z > L.b[2] && z < L.b[3] && pip(x, z, L.p);
 const shoreD = (L, x, z) => { let d = 1e9; for (let k = 0; k < L.p.length; k++) { const a = L.p[k], b = L.p[(k+1) % L.p.length], dx = b[0]-a[0], dz = b[1]-a[1], l = dx*dx + dz*dz || 1, t = Math.max(0, Math.min(1, ((x-a[0])*dx + (z-a[1])*dz)/l)); d = Math.min(d, Math.hypot(x - a[0] - dx*t, z - a[1] - dz*t)); } return d; };
 const spot = (L, near) => { for (let t = 0; t < 80; t++) { const x = L.b[0] + rr()*(L.b[1] - L.b[0]), z = L.b[2] + rr()*(L.b[3] - L.b[2]); if (!inLake(L, x, z)) continue; const d = shoreD(L, x, z); if (near ? d < 4 : d > 6) return [x, z]; } return null; };
 const CR = [], SW = [];
 LAKES.forEach(L => { const add = (kind, n, sp) => { for (let i = 0; i < n; i++) { const s = spot(L, false); if (s) CR.push({ L, kind, x: s[0], z: s[1], a: rr()*6.28, sp: sp*(.7 + rr()*.6), turn: 0 }); } };
  add('sail', Math.min(10, Math.floor(L.A/900)), 1.1); add('row', Math.min(6, Math.floor(L.A/1200) + 1), .35); add('motor', Math.min(4, Math.floor(L.A/2500)), 3);
  if (L.A > 2500) { add('wind', Math.min(6, Math.floor(L.A/2000)), 2); add('kite', Math.min(4, Math.floor(L.A/3000)), 3); }
  for (let i = 0; i < Math.min(14, Math.floor(L.A/150)); i++) { const s = spot(L, true); if (s) SW.push({ L, x: s[0], z: s[1], hx: s[0], hz: s[1], a: rr()*6.28, ph: rr()*6 }); } });
 const RIVK = []; PROV.rivers.forEach(([n, p]) => { if (p.length < 6) return; let len = 0; for (let k = 1; k < p.length; k++) len += Math.hypot(p[k][0]-p[k-1][0], p[k][1]-p[k-1][1]); if (len > 300 && rr() < .5) RIVK.push({ p, len, s: rr()*len, v: .8 + rr()*.5 }); });
 const hullG = merge([[new THREE.BoxGeometry(1.5, .26, .55).translate(0, .13, 0), '#f6f3ea'], [new THREE.ConeGeometry(.28, .5, 4).rotateZ(-Math.PI/2).rotateX(Math.PI/4).scale(1, .5, 1).translate(1, .13, 0), '#f6f3ea'], [new THREE.CylinderGeometry(.03, .03, 2.1, 5).translate(.2, 1.3, 0), '#d9d9d9']]);
 const sailShape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 1.85), new THREE.Vector2(-1.0, 0)]);
 const sailG = merge([[new THREE.ShapeGeometry(sailShape).translate(.2, .35, 0), '#ffffff']]);
 const rowG = merge([[new THREE.BoxGeometry(1.1, .22, .45).translate(0, .11, 0), '#8a5a3a'], [new THREE.BoxGeometry(.18, .3, .22).translate(0, .38, 0), '#ffffff'], [new THREE.SphereGeometry(.09, 6, 4).translate(0, .6, 0), '#e9c6a5'], [new THREE.BoxGeometry(.04, .02, 1.2).translate(.05, .3, 0).rotateY(.3), '#6b4a2e']]);
 const motorG = merge([[new THREE.BoxGeometry(1.4, .3, .6).translate(0, .15, 0), '#ffffff'], [new THREE.BoxGeometry(.5, .25, .5).translate(-.1, .42, 0), '#2a3a4a'], [new THREE.BoxGeometry(.2, .05, .62).translate(.4, .3, 0), '#ffffff']]);
 const surfer = [[new THREE.BoxGeometry(.11, .38, .08).translate(0, .24, .06), '#2d3640'], [new THREE.BoxGeometry(.11, .38, .08).translate(0, .24, -.06), '#2d3640'], [new THREE.BoxGeometry(.18, .36, .26).translate(0, .6, 0), '#ffffff'], [new THREE.SphereGeometry(.09, 6, 4).translate(0, .87, 0), '#e9c6a5']];
 const windG = merge([[new THREE.BoxGeometry(1.0, .05, .26).translate(0, .03, 0), '#f6f3ea'], ...surfer, [new THREE.CylinderGeometry(.02, .02, 1.7, 4).rotateX(-.25).translate(.15, .9, .25), '#d9d9d9']]);
 const wsailG = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 1.6), new THREE.Vector2(.9, .15)])).rotateX(-.25).translate(.15, .1, .32);
 const kiteBoardG = merge([[new THREE.BoxGeometry(.75, .05, .28).translate(0, .03, 0), '#f6f3ea'], ...surfer]);
 const kiteG = new THREE.SphereGeometry(1.2, 10, 4, 0, Math.PI*2, 0, .9).scale(1.6, .55, .7);
 const swimG = merge([[new THREE.SphereGeometry(.1, 7, 5).translate(0, .05, 0), '#e9c6a5'], [new THREE.SphereGeometry(.105, 7, 4, 0, 6.3, 0, 1.5).translate(0, .07, 0), '#ffffff'], [new THREE.BoxGeometry(.5, .04, .07).translate(.05, .0, .12), '#e9c6a5'], [new THREE.BoxGeometry(.5, .04, .07).translate(.05, .0, -.12), '#e9c6a5']]);
 const kayakG = merge([[new THREE.BoxGeometry(1.1, .14, .22).translate(0, .07, 0), '#f39c12'], [new THREE.BoxGeometry(.16, .24, .18).translate(0, .26, 0), '#c0392b'], [new THREE.SphereGeometry(.08, 6, 4).translate(0, .45, 0), '#e9c6a5'], [new THREE.BoxGeometry(.03, .02, .9).translate(0, .3, 0).rotateY(.8), '#333']]);
 const byKind = (k) => CR.filter(c => c.kind === k);
 const mkI = (geo, n, col, flat) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: flat ? THREE.DoubleSide : THREE.FrontSide }), Math.max(1, n)); for (let i = 0; i < Math.max(1, n); i++) m.setColorAt(i, C(col ? col[i % col.length] : '#ffffff')); m.castShadow = true; m.frustumCulled = false; pv.add(m); return m; };
 const SAILC = ['#e74c3c', '#f1c40f', '#ffffff', '#3498db', '#e67e22', '#9b59b6'], KITEC = ['#e84393', '#00b894', '#fdcb6e', '#0984e3', '#d63031'];
 const W = { sail: byKind('sail'), row: byKind('row'), motor: byKind('motor'), wind: byKind('wind'), kite: byKind('kite') };
 const WM = { sail: mkI(hullG, W.sail.length), sails: mkI(sailG, W.sail.length, SAILC, true), row: mkI(rowG, W.row.length), motor: mkI(motorG, W.motor.length), wind: mkI(windG, W.wind.length, ['#ffd166', '#06d6a0', '#ef476f']), wsail: mkI(wsailG, W.wind.length, SAILC, true), kite: mkI(kiteBoardG, W.kite.length, ['#118ab2', '#ef476f']), kites: mkI(kiteG, W.kite.length, KITEC, true), swim: mkI(swimG, SW.length, ['#e74c3c', '#f1c40f', '#3498db', '#ffffff', '#2ecc71']), kayak: mkI(kayakG, RIVK.length) };
 const lineG = new THREE.BufferGeometry(); lineG.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(W.kite.length*12), 3)); const kiteLines = new THREE.LineSegments(lineG, new THREE.LineBasicMaterial({ color: '#2a2a2a' })); kiteLines.frustumCulled = false; pv.add(kiteLines);
 const wind = { a: .7 };
 PROVSTEP.water = (dt, et) => {
  const cp = camera.position, warm = st.season === 'leto' || (st.season === 'jaro' && st.weather === 'jasno'), cold = st.season === 'zima', day = sm(-.12, .25, Math.sin((st.time-6)/12*Math.PI)), calm = st.weather !== 'dest' && st.weather !== 'snih';
  const show = { sail: !cold && day > .2, sails: !cold && day > .2, row: !cold && day > .2, motor: !cold && day > .2, wind: warm && day > .3 && calm, wsail: warm && day > .3 && calm, kite: warm && day > .3 && calm, kites: warm && day > .3 && calm, swim: st.season === 'leto' && day > .4 && calm, kayak: !cold && day > .2 };
  for (const k in WM) WM[k].visible = show[k]; kiteLines.visible = show.kite;
  if (!Object.values(show).some(Boolean)) return;
  const near = (x, z) => Math.hypot(x - cp.x, z - cp.z) < 1600;
  const move = (c, dt) => { const nx = c.x + Math.cos(c.a)*c.sp*dt, nz = c.z + Math.sin(c.a)*c.sp*dt; if (inLake(c.L, nx, nz) && shoreD(c.L, nx, nz) > 2.5) { c.x = nx; c.z = nz; if (rr() < dt*.1) c.turn = (rr() - .5)*.6; c.a += c.turn*dt; } else c.a += 1.5 + rr(); };
  const put = (m, i, x, y, z, ry, s, rz) => { M.position.set(x, y, z); M.rotation.set(0, ry, rz || 0); M.scale.set(s, s, s); M.updateMatrix(); m.setMatrixAt(i, M.matrix); };
  ['sail', 'row', 'motor', 'wind', 'kite'].forEach(k => { W[k].forEach((c, i) => { if (!near(c.x, c.z)) return; if (k === 'sail' || k === 'wind' || k === 'kite') { const da = ((wind.a + (Math.sin(c.a*3) > 0 ? 1.2 : -1.2)) - c.a); c.a += Math.sin(da)*dt*.3; } move(c, dt);
   const bob = Math.sin(et*2 + c.x)*.03, heel = k === 'sail' || k === 'wind' ? .15 : 0;
   put(WM[k], i, c.x, c.L.y + bob, c.z, -c.a, k === 'row' ? .9 : 1, heel);
   if (k === 'sail') put(WM.sails, i, c.x, c.L.y + bob, c.z, -c.a, 1, heel);
   if (k === 'wind') put(WM.wsail, i, c.x, c.L.y + bob, c.z, -c.a, 1, heel);
   if (k === 'kite') { const kx = c.x + Math.cos(wind.a)*9, kz = c.z + Math.sin(wind.a)*9, ky = c.L.y + 8 + Math.sin(et*.8 + i)*1.2; put(WM.kites, i, kx, ky, kz, -wind.a + Math.PI/2, 1, Math.sin(et*.8 + i)*.3);
    const la = lineG.attributes.position.array, o = i*12; la[o] = c.x; la[o+1] = c.L.y + .6; la[o+2] = c.z; la[o+3] = kx - .8; la[o+4] = ky - .3; la[o+5] = kz; la[o+6] = c.x; la[o+7] = c.L.y + .6; la[o+8] = c.z; la[o+9] = kx + .8; la[o+10] = ky - .3; la[o+11] = kz; } }); WM[k].instanceMatrix.needsUpdate = true; });
  WM.sails.instanceMatrix.needsUpdate = WM.wsail.instanceMatrix.needsUpdate = WM.kites.instanceMatrix.needsUpdate = true; lineG.attributes.position.needsUpdate = true;
  if (show.swim) { SW.forEach((s, i) => { if (!near(s.x, s.z)) return; const nx = s.x + Math.cos(s.a)*.25*dt, nz = s.z + Math.sin(s.a)*.25*dt; if (Math.hypot(nx - s.hx, nz - s.hz) < 4 && inLake(s.L, nx, nz)) { s.x = nx; s.z = nz; } else s.a += 2; put(WM.swim, i, s.x, s.L.y - .02 + Math.sin(et*3 + s.ph)*.03, s.z, -s.a, 1, 0); }); WM.swim.instanceMatrix.needsUpdate = true; }
  RIVK.forEach((k, i) => { k.s += k.v*dt; if (k.s > k.len) k.s = 0; let s = k.s, j = 1, acc = 0; const p = k.p; for (; j < p.length; j++) { const l = Math.hypot(p[j][0]-p[j-1][0], p[j][1]-p[j-1][1]); if (acc + l >= s) break; acc += l; } j = Math.min(j, p.length - 1); const a = p[j-1], b = p[j], l = Math.hypot(b[0]-a[0], b[1]-a[1]) || 1, f = Math.min(1, (s - acc)/l), x = a[0] + (b[0]-a[0])*f, z = a[1] + (b[1]-a[1])*f;
   put(WM.kayak, i, x, H(x, z) + .12, z, -Math.atan2(b[1]-a[1], b[0]-a[0]), 1, Math.sin(et*3 + i)*.08); }); WM.kayak.instanceMatrix.needsUpdate = true;
 };
 /* simplified houses in villages (towns with real buildings are skipped) */
 const HS = [], PL = PROV.places.filter(q => !isNaN(q[0]));
 const resB = PROV.res.map(p => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; p.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }); return { p, b: [x0, x1, z0, z1] }; });
 const roadNear = (() => { const G = 6, map = new Map(); PROV.roads.forEach(([c, p]) => { for (let k = 1; k < p.length; k++) { const a = p[k-1], b = p[k], l = Math.hypot(b[0]-a[0], b[1]-a[1]); for (let s = 0; s <= l; s += 3) { const x = a[0] + (b[0]-a[0])*s/l, z = a[1] + (b[1]-a[1])*s/l; map.set(Math.round(x/G) + ',' + Math.round(z/G), 1); } } }); return (x, z) => map.has(Math.round(x/G) + ',' + Math.round(z/G)); })();
 const addHouses = (x0, x1, z0, z1, inside, ang) => { const ca = Math.cos(ang), sa = Math.sin(ang), cx = (x0 + x1)/2, cz = (z0 + z1)/2, R = Math.hypot(x1 - x0, z1 - z0)/2;
  for (let u = -R; u <= R; u += 3.4) for (let w = -R; w <= R; w += 3.4) { if (rr() < .42) continue; const x = cx + u*ca - w*sa + (rr() - .5)*1.2, z = cz + u*sa + w*ca + (rr() - .5)*1.2; if (!inside(x, z) || fine(x, z) || roadNear(x, z)) continue; HS.push([x, H(x, z), z, ang + (rr() < .3 ? Math.PI/2 : 0), .8 + rr()*.45, Math.floor(rr()*8)]); if (HS.length > 70000) return; } };
 if (!COARSE) resB.forEach(o => { if (HS.length > 70000) return; addHouses(o.b[0], o.b[1], o.b[2], o.b[3], (x, z) => pip(x, z, o.p), rr()*3); });
 PL.forEach(([x, z, t]) => { if (COARSE || t === 'city' || fine(x, z)) return; if (resB.some(o => x > o.b[0] - 20 && x < o.b[1] + 20 && z > o.b[2] - 20 && z < o.b[3] + 20)) return; const r = t === 'town' ? 70 : t === 'village' ? 32 : 14; addHouses(x - r, x + r, z - r, z + r, (px, pz) => Math.hypot(px - x, pz - z) < r*(.8 + .3*nz(px*.2, pz*.2)), rr()*3); });
 const houseG = merge([[new THREE.BoxGeometry(1.2, .75, .95).translate(0, .37, 0), '#ffffff'], [new THREE.BoxGeometry(1.22, .12, .04).translate(0, .45, .48), '#3a3f4a'], [new THREE.BoxGeometry(.12, .3, .12).translate(.3, 1.15, .1), '#7a3b2e']]);
 const roofG = new THREE.ConeGeometry(.92, .62, 4).rotateY(Math.PI/4).scale(1.0, 1, .8).translate(0, 1.06, 0);
 const hM = new THREE.InstancedMesh(houseG, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, HS.length)), rM = new THREE.InstancedMesh(roofG, new THREE.MeshLambertMaterial(), Math.max(1, HS.length));
 const HW = ['#f2ead9', '#efe6d6', '#e8dcc4', '#f5efe2', '#e0cfb1', '#ece2cf', '#f0e4c8', '#e6d9bd'], HR = ['#b5532f', '#5d6680', '#d9773f', '#8a3f2e', '#6f7891', '#c0623a', '#4f5870', '#a4472b'];
 HS.forEach((h, i) => { M.position.set(h[0], h[1] - .15, h[2]); M.rotation.set(0, h[3], 0); M.scale.set(h[4], h[4], h[4]); M.updateMatrix(); hM.setMatrixAt(i, M.matrix); rM.setMatrixAt(i, M.matrix); hM.setColorAt(i, C(HW[h[5]])); rM.setColorAt(i, C(HR[h[5]])); });
 hM.castShadow = rM.castShadow = true; pv.add(hM, rM);
 /* settlement names */
 const VL = PL.filter(q => q[3]).map(([x, z, t, n, ne, pop]) => { const b = document.createElement('div'); b.className = 'vtx' + (t === 'city' || t === 'town' ? ' big' : ''); $('labels').appendChild(b); return { x, z, y: H(x, z) + 3, t, n, ne, el: b, far: COARSE && t === 'city' ? 60000 : COARSE && t === 'town' ? 9000 : (t === 'city' ? 3500 : t === 'town' ? 1800 : t === 'peak' ? 1500 : t === 'village' ? 700 : 300) * (COARSE && t !== 'peak' ? 2.2 : 1) }; });
 const relabelV = () => VL.forEach(l => { l.el.textContent = bgName(l.n, l.ne); }); relabelV();
 if (PROV.cycle) { const CP = []; PROVSTEP.cycle = PROV.cycle.map(c => { let L = 0; c.segs.forEach(sg => { for (let k = 1; k < sg.length; k++) { const a = sg[k-1], b = sg[k], l = Math.hypot(b[0]-a[0], b[1]-a[1]), n = Math.max(1, Math.ceil(l/20)); L += l; for (let q = 0; q < n; q++) { const x1 = a[0] + (b[0]-a[0])*q/n, z1 = a[1] + (b[1]-a[1])*q/n, x2 = a[0] + (b[0]-a[0])*(q+1)/n, z2 = a[1] + (b[1]-a[1])*(q+1)/n; CP.push(x1, H(x1, z1) + .9, z1, x2, H(x2, z2) + .9, z2); } } }); const mid = c.segs[Math.floor(c.segs.length/2)][0]; return { n: c.n, ne: c.ne, ref: c.ref, net: c.net, L, mid }; }).filter(c => c.L > 300).sort((a, b) => b.L - a.L);
  const cgm = new THREE.BufferGeometry(); cgm.setAttribute('position', new THREE.Float32BufferAttribute(CP, 3)); const cl = new THREE.LineSegments(cgm, new THREE.LineBasicMaterial({ color: '#19c37d' })); cl.frustumCulled = false; pv.add(cl); window._cycle = PROVSTEP.cycle; }
 PROVSTEP.relabel = relabelV; PROVSTEP.places = PL;
 PROVSTEP.paint = (P, snow) => { const col = g.attributes.color, tn = g.attributes.normal, c = new THREE.Color(), S = st.season;
  const vin = C({ jaro:'#8fb35a', leto:'#7c9a4c', podzim:'#b5853f', zima:'#9a8f73' }[S]), orc = C({ jaro:'#9fc874', leto:'#7fa652', podzim:'#b88c44', zima:'#9a9478' }[S]);
  for (let i = 0; i < gp.count; i++) { const x = gp.getX(i), z = gp.getZ(i), k = CLS[i], m = mAt(i), ny = tn.getY(i), fh = Math.abs(Math.sin(Math.floor(x/34)*12.9898 + Math.floor((z + x*.25)/26)*78.233)*43758.5) % 1;
   if (k === 1 || (k === 0 && m > 650 && m < 1750 && nz(x*.05, z*.05) > .85)) c.copy(P.mtn).lerp(P.hill, .25); else if (k === 2) c.copy(vin); else if (k === 3) c.copy(orc); else if (k === 4) c.copy(urban); else if (m > 1750) c.copy(P.hill).lerp(rock, .35); else if (m > 600) c.copy(P.grass).lerp(P.hill, .5); else c.copy(P.field[Math.floor(fh*4)]);
   c.lerp(rock, sm(.82, .6, ny)*.5); const line = S === 'zima' ? 300 : S === 'jaro' ? 1500 : S === 'podzim' ? 1800 : 9999; if (snow || m > line) c.lerp(snowC, Math.max(snow*.85, sm(line, line + 200, m)*.9)); c.multiplyScalar(.9 + .12*ny); col.setXYZ(i, c.r, c.g, c.b); }
  col.needsUpdate = true;
  CON.forEach((t, i) => { c.set(i % 3 ? '#2f6a58' : '#3f7f5f'); if (snow) c.lerp(snowC, .45); conM.setColorAt(i, c); }); conM.instanceColor.needsUpdate = true;
  DEC.forEach((t, i) => { c.set(S === 'podzim' ? (i % 3 ? '#e0913a' : '#c95f34') : S === 'zima' ? '#7d6c55' : S === 'jaro' ? '#86c063' : (i % 2 ? '#5f9e4f' : '#4f8a3a')); if (snow) c.lerp(snowC, .5); decM.setColorAt(i, c); }); decM.instanceColor.needsUpdate = true;
  HS.forEach((h, i) => { c.set(HR[h[5]]); if (snow) c.lerp(snowC, .88); rM.setColorAt(i, c); }); rM.instanceColor.needsUpdate = true;
 };
 PROVSTEP.tick = (dt, et) => { PROVSTEP.step(); if (pv.visible) PROVSTEP.water(dt || .016, et || 0); };
 PROVSTEP.step = () => { const cp = camera.position, W = innerWidth, Hh = innerHeight, inProv = COARSE || cp.x > D.x0 - 3000;
  pv.visible = inProv; VL.forEach(l => { if (!inProv) { if (l.vis) { l.el.style.display = 'none'; l.vis = false; } return; } const d = Math.hypot(l.x - cp.x, l.z - cp.z, l.y - cp.y); let vis = d < l.far; if (vis) { E.v.set(l.x, l.y, l.z).project(camera); vis = E.v.z < 1 && Math.abs(E.v.x) < 1.05 && Math.abs(E.v.y) < 1.05; if (vis) l.el.style.transform = `translate(${(E.v.x*.5+.5)*W}px, ${(-E.v.y*.5+.5)*Hh}px) translate(-50%,-50%)`; } if (vis !== l.vis) { l.el.style.display = vis ? 'block' : 'none'; l.vis = vis; } }); };
 PROVSTEP.pv = pv; REGIONS.push(PROVSTEP); return PROVSTEP;
}
/* These two regions lie outside the opening view and took half of the start-up time,
   so they are built one by one after the first frame (see the end of legacy.js). */
const PENDING = [];
if (E.PROV) PENDING.push([E.PROV, ['Stara Zagora province','Област Стара Загора','Oblast Stara Zagora','Oblasť Stara Zagora','Provinz Stara Sagora']]);
if (E.EAST) PENDING.push([E.EAST, ['Plovdiv province','Област Пловдив','Plovdivská oblast','Plovdivská oblasť','Provinz Plowdiw']]);
const buildPending = () => { const q = PENDING.shift(); return q ? buildRegion(q[0], q[1]) : null; };
window._provLower = (k, on) => REGIONS.forEach(r => r.lower(k, on)); window._provPaint = (P, snow) => REGIONS.forEach(r => r.paint(P, snow)); window._provStep = (dt, et) => REGIONS.forEach(r => r.tick(dt, et)); window._provRelabel = () => REGIONS.forEach(r => r.relabel());
 return {
  get REGIONS() { return REGIONS; },
  get buildRegion() { return buildRegion; },
  /** Builds the next waiting region and returns it, or null when none is left. */
  get buildPending() { return buildPending; },
 };
}
