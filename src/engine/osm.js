/* ---------- real data from OpenStreetMap (Parvenec, Markovo) ---------- */
import { THREE } from './three.js';

/** @param {import('./context').EngineContext} E engine state and functions shared between the engine's modules */
export function installOsm(E) {
 const { B, BAL, C, ERA_INST, ERA_OBJS, FEN, GARD, GH, GLOW, H, MAJOR, MT0, MTN, OV, POOL, R, ROADMATS, SEG, SQ, VIL, VT, blocked, eraObj, inOld, near, onRoad, rise, riverZ, rnd, roadY, scene, segD, strD, vilC } = E;
const OR = [], OD = [], OCARS = [], CHURCH = [];
const inOSM = (x,z) => !!E.OSM && (E.OSM.reg || [[-975,-235,405,975]]).some(r => x > r[0]-5 && x < r[1]+5 && z > r[2]-5 && z < r[3]+5);
const VCORE = new Set(), vck = (x,z) => Math.round(x/6)+','+Math.round(z/6);
const pip = (x, z, p) => { let c = false; for (let i = 0, j = p.length-1; i < p.length; j = i++) { const [xi,zi] = p[i], [xj,zj] = p[j]; if ((zi > z) !== (zj > z) && x < (xj-xi)*(z-zi)/(zj-zi) + xi) c = !c; } return c; };
const sub = (p, st) => { const o = []; for (let i = 0; i < p.length-1; i++) { const [x1,z1] = p[i], [x2,z2] = p[i+1], n = Math.max(1, Math.ceil(Math.hypot(x2-x1,z2-z1)/st)); for (let k = 0; k < n; k++) o.push([x1+(x2-x1)*k/n, z1+(z2-z1)*k/n]); } o.push(p[p.length-1]); return o; };
const LUP = [];
let ORI = null;
const onOR = (x, z, m) => { if (!ORI) return false; const L = ORI.get(Math.floor(x/10)+','+Math.floor(z/10)); if (L) for (const s of L) if (segD(x,z,s) < s[4]/2 + m) return true; return false; };
if (E.OSM) {
 const RW = [1.1, .95, .8, .6, .38, .3, .16];
 E.OSM.r.forEach(([c, p]) => {
  const q = sub(p, 4);
  for (let i = 0; i < q.length-1; i++) { OR.push([q[i][0], q[i][1], q[i+1][0], q[i+1][1], RW[c], c]); if (c <= 2 && i % 2 === 0) OD.push([(q[i][0]+q[i+1][0])/2, (q[i][1]+q[i+1][1])/2, -Math.atan2(q[i+1][1]-q[i][1], q[i+1][0]-q[i][0])]); }
  if (c <= 3) { const L = [0]; for (let i = 1; i < q.length; i++) L.push(L[i-1] + Math.hypot(q[i][0]-q[i-1][0], q[i][1]-q[i-1][1])); if (L[L.length-1] > 25) OCARS.push({ p: q, L, k: .28, off: RW[c]*.25, w: c <= 2 ? 3 : 1 }); }
 });
 ORI = new Map();
 for (const s of OR) { const k = Math.floor((s[0]+s[2])/20)+','+Math.floor((s[1]+s[3])/20); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const kk = (Math.floor((s[0]+s[2])/20)+a)+','+(Math.floor((s[1]+s[3])/20)+b); if (!ORI.has(kk)) ORI.set(kk, []); ORI.get(kk).push(s); } }
 E.OSM.l.forEach(([c, p]) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; p.forEach(([x,z]) => { x0 = Math.min(x0,x); x1 = Math.max(x1,x); z0 = Math.min(z0,z); z1 = Math.max(z1,z); }); LUP.push({ c, p, x0, x1, z0, z1 }); });
 const luAt = (x, z) => { for (const l of LUP) if (x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1 && pip(x, z, l.p)) return l.c; return -1; };
 window._luAt = luAt;
 /* buildings */
 const occB = new Set(), ckB = (x,z) => Math.round(x/.6)+','+Math.round(z/.6);
 E.OSM.b.forEach(([x, z, w, d, ang, lv, ty]) => {
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) VCORE.add((Math.round(x/6)+a)+','+(Math.round(z/6)+b));
  if (w < .25 || d < .2) return;
  const rot = -ang, h = H(x,z), area = w*d;
  for (let a = -w/2; a <= w/2; a += .5) for (let b = -d/2; b <= d/2; b += .5) occB.add(ckB(x + a*Math.cos(ang) - b*Math.sin(ang), z + a*Math.sin(ang) + b*Math.cos(ang)));
  let ht, tag, col = vilC[rnd()*8|0];
  if (ty === 1) { ht = .7; tag = 'rc'; col = '#f3eee4'; CHURCH.push([x, z, h, w, d, rot]); }
  else if (ty === 3 || ty === 4 || area > 4.5) { ht = lv ? lv*.32 + .1 : .55 + rnd()*.25; tag = 'ri'; col = ['#d9d4cc','#c9c6bf','#e2ddd2'][rnd()*3|0]; }
  else if (area < .32) { ht = .26; tag = 'rs'; col = ['#cbbfa8','#b9b3a6','#d8cfbf'][rnd()*3|0]; }
  else { ht = lv ? lv*.32 + .1 : (rnd() < .5 ? .42 : .74); tag = 'r'; }
  const b = [x, z, h, w, d, ht, col, rot, tag];
  B.push(b); if (tag === 'r' || tag === 'rc' || (tag === 'rs' && rnd() < .5)) R.push(b);
 });
 /* town halls and community centres: highlight the real building */
 E.SIGHTS.forEach(([sx, sz, c]) => { if (c !== 'th' && c !== 'cc') return; let best = null, bd = 6; for (const b of B) { if (!b[8] || b[8][0] !== 'r') continue; const d = Math.hypot(b[0]-sx, b[1]-sz); if (d < bd) { bd = d; best = b; } } if (best) { best[6] = c === 'th' ? '#f0c060' : '#9cc4ea'; if (best[5] < .6) best[5] = .74; } });
 /* garden trees around houses */
 E.OSM.b.forEach(([x, z, w, d]) => { if (w*d > 3) return; for (let k = 0; k < 2; k++) { if (rnd() < .45) continue; const a = rnd()*6.28, r = Math.max(w,d)/2 + .7 + rnd()*1.1, tx = x + Math.cos(a)*r, tz = z + Math.sin(a)*r; if (occB.has(ckB(tx,tz)) || onOR(tx,tz,.35)) continue; VT.push([tx, tz, H(tx,tz), .3 + rnd()*.18, rnd()*3|0]); } });
 /* vineyards, orchards, forest, greenhouses inside land-use polygons */
 let nv = 0, no = 0, nf = 0;
 LUP.forEach(l => {
  const ar = (l.x1-l.x0)*(l.z1-l.z0);
  if (l.c === 2 && nv < 16000) { for (let z = l.z0; z < l.z1; z += 2) for (let x = l.x0; x < l.x1; x += 3) if (pip(x+1.5, z, l.p) && !onOR(x+1.5, z, .3)) { OV.push([x+1.5, z]); nv++; } }
  else if (l.c === 3 && no < 3500) { for (let z = l.z0; z < l.z1; z += 2) for (let x = l.x0; x < l.x1; x += 2) if (pip(x, z, l.p) && !onOR(x, z, .4)) { VT.push([x + (rnd()-.5)*.3, z, H(x,z), .28 + rnd()*.08, 1]); no++; } }
  else if (l.c === 4 && nf < 2500) { for (let z = l.z0; z < l.z1; z += 1.8) for (let x = l.x0; x < l.x1; x += 1.8) if (pip(x, z, l.p) && rnd() < .8) { VT.push([x + (rnd()-.5)*1.2, z + (rnd()-.5)*1.2, H(x,z), .45 + rnd()*.25, rnd()*3|0]); nf++; } }
  else if (l.c === 8) { for (let z = l.z0; z < l.z1; z += 1) for (let x = l.x0; x < l.x1; x += 3.2) if (pip(x+1.6, z, l.p)) GH.push([x+1.6, z, 0, 1]); }
 });
}
/* greenhouses on the fields */
if (VIL.length) for (let i = 0; i < 40; i++) { const v = VIL[i % 2], a = rnd()*6.28, d = v[2] + 12 + rnd()*60, cx = v[0] + Math.cos(a)*d, cz = v[1] + Math.sin(a)*d*.7, r = rnd()*.4; if (onRoad(cx,cz,6) || strD(cx,cz) < 10 || cz > MT0-10) continue; for (let k = 0; k < 3 + (rnd()*3|0); k++) GH.push([cx + Math.sin(r)*k*3.2, cz + Math.cos(r)*k*3.2, -r]); }
const facade = ['#e8e1d3','#d9cdb4','#c8c2b8','#efe6d0','#bfb6a6','#e2d6c2'];
const oldC = ['#e3b23c','#3f6d9e','#c0533a','#eadcc0','#7a9a5b','#d98a5a'];
const panel = ['#d8d4cc','#c9c3b5','#b9c1c6','#e0dbd0'];
for (let x = -340; x <= 340; x += 8) for (let z = -300; z <= 235; z += 8) {
 const px = x + (rnd()-.5)*3, pz = z + (rnd()-.5)*3, h = H(px,pz);
 if (inOld(px,pz) || blocked(px,pz,h)) continue;
 const r = Math.hypot(px, pz*1.15);
 if (px > 150 && px < 320 && pz > -20 && pz < 140) { if (rnd() < .55) B.push([px,pz,h,6+rnd()*3,2.2,4.5+rnd()*3.5,panel[rnd()*4|0],rnd()<.5?0:Math.PI/2,'p']); continue; }
 if (r < 95) { if (rnd() < .85) B.push([px,pz,h,5+rnd()*1.5,5+rnd()*1.5,1.6+rnd()*2.4,facade[rnd()*6|0],0]); }
 else if (r < 230) { if (rnd() < .7) { const w = 3.5+rnd()*2.5; B.push([px,pz,h,w,w*.9,.9+rnd()*1.8,facade[rnd()*6|0],0]); if (rnd() < .35) R.push(B[B.length-1]); } }
 else if (r < 320) { if (rnd() < .4) { const w = 3+rnd(); B.push([px,pz,h,w,w,.6+rnd()*.5,facade[rnd()*6|0],rnd()*.4,'v']); R.push(B[B.length-1]); } }
}
for (let x = 10; x <= 70; x += 4.5) for (let z = -78; z <= -34; z += 4.5) {
 const px = x + (rnd()-.5)*1.5, pz = z + (rnd()-.5)*1.5, h = H(px,pz);
 if (!inOld(px,pz) || h > 7.5 || near(px,pz,33,-37,9) || rnd() < .25) continue;
 const w = 2.4+rnd()*1.2; B.push([px,pz,h,w,w*.9,.7+rnd()*.5,oldC[rnd()*6|0],rnd()*Math.PI,'o']); R.push(B[B.length-1]);
}
for (let i = 0; i < 6; i++) B.push([-30+i*12,-190+(i%2)*14,H(0,-185),10,12,1.4,'#eef0f2',0]);
/* merge simple geometries with per-part vertex colours (non-indexed) */
function merge(parts){
 const P = [], N = [], Cc = [];
 for (const [geo, col] of parts) { const g2 = geo.index ? geo.toNonIndexed() : geo; g2.computeVertexNormals(); const c = C(col), pa = g2.attributes.position.array, na = g2.attributes.normal.array; for (let i = 0; i < pa.length; i++) { P.push(pa[i]); N.push(na[i]); } for (let i = 0; i < pa.length/3; i++) Cc.push(c.r, c.g, c.b); }
 const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P,3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N,3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc,3)); return g;
}
function tri(v){ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v,3)); return g; }
const o = .1, x0 = -.5-o, x1 = .5+o, z0 = -.5-o, z1 = .5+o;
const gableG = merge([
 [tri([x0,0,z0, x1,1,0, x1,0,z0,  x0,0,z0, x0,1,0, x1,1,0,  x0,0,z1, x1,0,z1, x1,1,0,  x0,0,z1, x1,1,0, x0,1,0]), '#ffffff'],
 [tri([-.5,0,-.5, -.5,0,.5, -.5,1,0,  .5,0,-.5, .5,1,0, .5,0,.5]), '#b9b2a6']
]);
const hipG = merge([[new THREE.ConeGeometry(.78, 1, 4, 1).rotateY(Math.PI/4).translate(0,.5,0), '#ffffff']]);
B.forEach(b => { const tag = b[8], d = Math.hypot(b[0] - 5, b[1] + 30);
 b[9] = tag === 'o' ? (rnd() < .3 ? 3 : 4) : tag === 'rc' ? 4 : (tag && tag[0] === 'r') || tag === 'v' || tag === 'w' ? (rnd() < .12 ? 4 : 5) : tag === 'p' ? 5 : (d < 80 && rnd() < .35 ? 2 : d < 130 && rnd() < .4 ? 4 : 5); });
const WALL = [], WALL2 = [], GAB = [], HIP = [], CAP = [], UNIT = [], CHIM = [];
const M = new THREE.Object3D();
const place = (b, dx, y, dz) => { M.position.set(b[0], 0, b[1]); M.rotation.set(0, b[7], 0); M.translateX(dx); M.translateZ(dz); M.position.y = y; };
const roofSet = new Set(R);
B.forEach(b => {
 const [x,z,h,w,d,ht,col,rot,tag] = b;
 if (tag === 'o') {
  WALL.push([b, 0, h-.3, 0, w, ht*.55+.3, d, col]);
  WALL.push([b, 0, h+ht*.55, 0, w+.5, ht*.45, d+.2, col]);
  (rnd() < .5 ? HIP : GAB).push([b, h+ht, w+.5, d+.2]);
  return;
 }
 (tag && tag[0] === 'r' ? WALL2 : WALL).push([b, 0, h-.3, 0, w, ht+.3, d, col]);
 if (roofSet.has(b)) {
  const hip = tag !== 'v' && tag !== 'rc' && tag !== 'rs' && rnd() < (tag === 'r' ? .28 : .45);
  (hip ? HIP : GAB).push([b, h+ht, w, d]);
  if (tag === 'r' ? rnd() < .6 : tag !== 'rs' && tag !== 'rc' && rnd() < .75) CHIM.push([b, (rnd()-.5)*w*.5, h+ht+Math.min(w,d)*.18, (rnd()-.5)*d*.3, tag === 'r' ? .3 : 1]);
 } else {
  CAP.push([b, h+ht, w, d]);
  const n = tag === 'p' ? 2 : ht > 1.5 ? 1 + (rnd()*2|0) : tag === 'ri' && w*d > 6 ? 1 + (rnd()*2|0) : 0;
  for (let k = 0; k < n; k++) UNIT.push([b, tag === 'p' ? (k ? -1 : 1)*w*.25 : (rnd()-.5)*w*.5, h+ht, (rnd()-.5)*d*.4, tag === 'p' ? 1.4 : tag === 'ri' ? .25+rnd()*.25 : .5+rnd()*.7]);
 }
});
const winU = { value: 0 };
function winMat(U, V, ni){
 const m = new THREE.MeshLambertMaterial();
 m.onBeforeCompile = (s) => {
  s.uniforms.uNight = winU;
  s.vertexShader = 'varying vec3 vWP; varying vec3 vWN;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWP = (modelMatrix * instanceMatrix * vec4(transformed,1.0)).xyz; vWN = normalize(mat3(modelMatrix * instanceMatrix) * objectNormal);'.replace(/ \* instanceMatrix/g, ni ? '' : ' * instanceMatrix'));
  s.fragmentShader = 'uniform float uNight; varying vec3 vWP; varying vec3 vWN;\nfloat hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n' + s.fragmentShader
   .replace('#include <color_fragment>', `#include <color_fragment>
 float side = 1.0 - step(0.5, abs(vWN.y));
 float uu = abs(vWN.x) > abs(vWN.z) ? vWP.z : vWP.x;
 float fx = fract(uu/${U.toFixed(3)}), fy = fract(vWP.y/${V.toFixed(3)});
 float win = side * step(0.28,fx) * step(fx,0.72) * step(0.32,fy) * step(fy,0.8);
 float lit = step(0.55, hs(vec2(floor(uu/${U.toFixed(3)}), floor(vWP.y/${V.toFixed(3)})) + floor(vWP.xz*0.07)));
 diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.22,0.27,0.33), win*0.7);`)
   .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += win * lit * uNight * vec3(1.0,0.72,0.38);');
 };
 return m;
}
const bMat = winMat(1.3, .45);
const bMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1).translate(0,.5,0), bMat, Math.max(1, WALL.length));
WALL.forEach((q,i) => { place(q[0], q[1], q[2], q[3]); M.scale.set(q[4], q[5], q[6]); M.updateMatrix(); bMesh.setMatrixAt(i, M.matrix); bMesh.setColorAt(i, C(q[7])); });
const b2Mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1).translate(0,.5,0), winMat(.42, .32), Math.max(1, WALL2.length));
WALL2.forEach((q,i) => { place(q[0], q[1], q[2], q[3]); M.scale.set(q[4], q[5], q[6]); M.updateMatrix(); b2Mesh.setMatrixAt(i, M.matrix); b2Mesh.setColorAt(i, C(q[7])); });
if (!WALL2.length) b2Mesh.setColorAt(0, C('#fff'));
const roofMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
const gMesh = new THREE.InstancedMesh(gableG, roofMat, Math.max(1, GAB.length));
GAB.forEach((q,i) => { const [b,y,w,d] = q, swap = d > w; place(b, 0, y, 0); if (swap) M.rotateY(Math.PI/2); M.scale.set(swap ? d : w, Math.min(w,d)*.38, swap ? w : d); M.updateMatrix(); gMesh.setMatrixAt(i, M.matrix); });
const hMesh = new THREE.InstancedMesh(hipG, roofMat, Math.max(1, HIP.length));
HIP.forEach((q,i) => { const [b,y,w,d] = q; place(b, 0, y, 0); M.scale.set(w*1.05, Math.min(w,d)*.36, d*1.05); M.updateMatrix(); hMesh.setMatrixAt(i, M.matrix); });
const capMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1).translate(0,.5,0), new THREE.MeshLambertMaterial({ color: '#8d9095' }), Math.max(1, CAP.length));
CAP.forEach((q,i) => { const [b,y,w,d] = q; place(b, 0, y, 0); M.scale.set(Math.max(.1, w - Math.min(.35, w*.12)), w < 2 ? .05 : .1, Math.max(.1, d - Math.min(.35, d*.12))); M.updateMatrix(); capMesh.setMatrixAt(i, M.matrix); });
const unitMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1).translate(0,.5,0), new THREE.MeshLambertMaterial({ color: '#c4c7ca' }), Math.max(1, UNIT.length));
UNIT.forEach((q,i) => { const [b,dx,y,dz,sz] = q; place(b, dx, y, dz); M.scale.set(sz, sz*.45, sz*.7); M.updateMatrix(); unitMesh.setMatrixAt(i, M.matrix); });
const chMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(.28,.7,.28).translate(0,.35,0), new THREE.MeshLambertMaterial({ color: '#7b4a36' }), Math.max(1, CHIM.length));
CHIM.forEach((q,i) => { const [b,dx,y,dz,k] = q; place(b, dx, y, dz); M.scale.set(k,k,k); M.updateMatrix(); chMesh.setMatrixAt(i, M.matrix); });
[[bMesh, WALL], [b2Mesh, WALL2], [gMesh, GAB], [hMesh, HIP], [capMesh, CAP], [unitMesh, UNIT], [chMesh, CHIM]].forEach(([m, L]) => ERA_INST.push([m, Uint8Array.from(L, q => q[0][9] || 5)]));
[bMesh, b2Mesh, gMesh, hMesh, capMesh, unitMesh, chMesh].forEach(m => { m.castShadow = true; m.receiveShadow = true; scene.add(m); });
/* road meshes */
/* roads: split into short pieces that tilt with the terrain, so they lie smoothly on slopes instead of stepping */
const roadPieces = (segs, yf, maxL) => { const out = []; segs.forEach((sg, si) => { const [x1, z1, x2, z2] = sg, L = Math.hypot(x2-x1, z2-z1), n = Math.max(1, Math.ceil(L/maxL));
 for (let k = 0; k < n; k++) { const ax = x1 + (x2-x1)*k/n, az = z1 + (z2-z1)*k/n, bx = x1 + (x2-x1)*(k+1)/n, bz = z1 + (z2-z1)*(k+1)/n; out.push([ax, az, bx, bz, yf(ax, az), yf(bx, bz), si]); } }); return out; };
const placePiece = (m, i, q, w, ext) => { const [ax, az, bx, bz, ya, yb] = q, L = Math.hypot(bx-ax, bz-az); M.position.set((ax+bx)/2, (ya+yb)/2, (az+bz)/2); M.rotation.set(0, -Math.atan2(bz-az, bx-ax), Math.atan2(yb-ya, L)); M.scale.set(L + ext, .04, w); M.updateMatrix(); m.setMatrixAt(i, M.matrix); };
const RDP = roadPieces(SEG, (x, z) => roadY(x, z) + .04, 3);
const rdMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1), new THREE.MeshLambertMaterial(), RDP.length); ROADMATS.push(rdMesh.material);
RDP.forEach((q, i) => { const sg = SEG[q[6]]; placePiece(rdMesh, i, q, sg[4], Math.min(.6, sg[4]*.5)); rdMesh.setColorAt(i, C(sg[5] ? '#9ea2b4' : '#767c96')); });
rdMesh.receiveShadow = true; scene.add(rdMesh); eraObj(rdMesh, 5);
if (OR.length) {
 const RCOL = ['#6c7290','#727894','#787e99','#8187a0','#9095ab','#d9c9a4','#e6dbc0'];
 const ORP = roadPieces(OR, (x, z) => H(x, z) + .1, 3);
 const orMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1), new THREE.MeshLambertMaterial(), ORP.length); ROADMATS.push(orMesh.material);
 ORP.forEach((q, i) => { const sg = OR[q[6]]; placePiece(orMesh, i, q, sg[4], sg[4]*.5); orMesh.setColorAt(i, C(RCOL[sg[5]])); });
 const odMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1), new THREE.MeshBasicMaterial({ color: '#ecebe4' }), Math.max(1, OD.length));
 OD.forEach((q,i) => { M.position.set(q[0], H(q[0],q[1]) + .16, q[1]); M.rotation.set(0,q[2],0); M.scale.set(.7, .01, .05); M.updateMatrix(); odMesh.setMatrixAt(i, M.matrix); });
 orMesh.receiveShadow = true; scene.add(orMesh, odMesh); eraObj(odMesh, 5); ERA_INST.push([orMesh, Uint8Array.from(ORP, q => OR[q[6]][5] >= 5 ? 3 : 5)]);
}
/* vineyard rows */
const vrMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1).translate(0,.5,0), new THREE.MeshLambertMaterial({ color: '#4f7a34' }), Math.max(1, OV.length));
OV.forEach((q,i) => { M.position.set(q[0], H(q[0],q[1]) - .02, q[1]); M.rotation.set(0,0,0); M.scale.set(2.6, .22, .3); M.updateMatrix(); vrMesh.setMatrixAt(i, M.matrix); });
scene.add(vrMesh);
const SW = [], DASH = [];
SEG.forEach(s => { const [x1,z1,x2,z2,w,minor] = s, L = Math.hypot(x2-x1,z2-z1), a = -Math.atan2(z2-z1, x2-x1), nx = -(z2-z1)/L, nz = (x2-x1)/L, mx = (x1+x2)/2, mz = (z1+z2)/2;
 const city = Math.hypot(mx, mz*1.15) < 300 || VIL.some(v => Math.hypot(mx-v[0], mz-v[1]) < v[2]);
 if (city) for (const sg of [1,-1]) SW.push([mx + nx*(w/2+.45)*sg, mz + nz*(w/2+.45)*sg, a, L+.6]);
 if (!minor) DASH.push([mx, mz, a]);
});
const swMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1), new THREE.MeshLambertMaterial({ color: '#cdc8bd' }), SW.length);
SW.forEach((q,i) => { M.position.set(q[0], roadY(q[0],q[1])+.04, q[1]); M.rotation.set(0,q[2],0); M.scale.set(q[3], .28, .9); M.updateMatrix(); swMesh.setMatrixAt(i, M.matrix); });
const dMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1), new THREE.MeshBasicMaterial({ color: '#eeeeea' }), DASH.length);
DASH.forEach((q,i) => { M.position.set(q[0], roadY(q[0],q[1])+.1, q[1]); M.rotation.set(0,q[2],0); M.scale.set(3, .02, .14); M.updateMatrix(); dMesh.setMatrixAt(i, M.matrix); });
swMesh.receiveShadow = true; scene.add(swMesh, dMesh); eraObj(swMesh, 5); eraObj(dMesh, 5);
/* village details */
const box1 = () => new THREE.BoxGeometry(1,1,1).translate(0,.5,0);
const fenMesh = new THREE.InstancedMesh(box1(), new THREE.MeshLambertMaterial(), Math.max(1, FEN.length));
FEN.forEach((q,i) => { M.position.set(q[0], H(q[0],q[1])-.05, q[1]); M.rotation.set(0,q[2],0); M.scale.set(q[3], q[4], q[5]); M.updateMatrix(); fenMesh.setMatrixAt(i, M.matrix); fenMesh.setColorAt(i, C(q[6])); });
const gardMesh = new THREE.InstancedMesh(box1(), new THREE.MeshLambertMaterial(), Math.max(1, GARD.length));
GARD.forEach((q,i) => { M.position.set(q[0], H(q[0],q[1])-.02, q[1]); M.rotation.set(0,q[2],0); M.scale.set(q[3], .07, q[4]); M.updateMatrix(); gardMesh.setMatrixAt(i, M.matrix); });
const poolG = merge([[new THREE.BoxGeometry(2.2,.12,1.3).translate(0,.06,0), '#e9e6df'], [new THREE.BoxGeometry(1.9,.04,1.0).translate(0,.13,0), '#3ea6d8']]);
const poolMesh = new THREE.InstancedMesh(poolG, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, POOL.length));
POOL.forEach((q,i) => { M.position.set(q[0], H(q[0],q[1]), q[1]); M.rotation.set(0,q[2],0); M.scale.set(1,1,1); M.updateMatrix(); poolMesh.setMatrixAt(i, M.matrix); });
const balG = merge([[new THREE.BoxGeometry(1,.07,.6), '#d8d4cc'], [new THREE.BoxGeometry(1,.3,.04).translate(0,.18,-.28), '#4f5357']]);
const balMesh = new THREE.InstancedMesh(balG, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, BAL.length));
BAL.forEach((q,i) => { M.position.set(q[0], q[2], q[1]); M.rotation.set(0,q[3],0); M.scale.set(q[4],1,1); M.updateMatrix(); balMesh.setMatrixAt(i, M.matrix); });
const ghMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,12,1,true,0,Math.PI).rotateZ(Math.PI/2), new THREE.MeshLambertMaterial({ color: '#eef3f2', transparent: true, opacity: .78, side: THREE.DoubleSide }), Math.max(1, GH.length));
GH.forEach((q,i) => { M.position.set(q[0], H(q[0],q[1]), q[1]); M.rotation.set(0,q[2],0); if (q[3]) M.scale.set(3.1, .32, .4); else M.scale.set(12, 1.25, 1.3); M.updateMatrix(); ghMesh.setMatrixAt(i, M.matrix); });
[fenMesh, gardMesh, poolMesh, balMesh, ghMesh].forEach(m => { m.receiveShadow = true; scene.add(m); eraObj(m, 5); });
/* street lamps: posts + glowing heads at night */
const LP = [], POST = [];
MAJOR.forEach(p => { for (let i = 0; i < p.length-1; i += 2) { const [x,z] = p[i], [x2,z2] = p[i+1], L = Math.hypot(x2-x,z2-z) || 1, nx = -(z2-z)/L, nz = (x2-x)/L, a = -Math.atan2(z2-z, x2-x); for (const sg of [1,-1]) { const px = x + nx*3.3*sg, pz = z + nz*3.3*sg; POST.push([px, pz, a + (sg > 0 ? Math.PI : 0)]); LP.push(px - nx*.6*sg, roadY(px,pz)+1.75, pz - nz*.6*sg); } } });
for (let i = 0; i < OR.length; i += 5) { const [x1,z1,x2,z2,w,c] = OR[i]; if (c > 3) continue; const L = Math.hypot(x2-x1,z2-z1) || 1, nx = -(z2-z1)/L, nz = (x2-x1)/L, sg = i % 2 ? 1 : -1, px = x1 + nx*(w/2+.15)*sg, pz = z1 + nz*(w/2+.15)*sg; POST.push([px, pz, -Math.atan2(z2-z1, x2-x1) + (sg > 0 ? Math.PI : 0), .4]); LP.push(px - nx*.25*sg, H(px,pz) + .72, pz - nz*.25*sg); }
const postG = merge([[new THREE.CylinderGeometry(.05,.07,1.8,5).translate(0,.9,0), '#5d6166'], [new THREE.BoxGeometry(.08,.06,.7).translate(0,1.8,.3), '#5d6166'], [new THREE.BoxGeometry(.2,.08,.25).translate(0,1.76,.6), '#e8e4d6']]);
const postMesh = new THREE.InstancedMesh(postG, new THREE.MeshLambertMaterial({ vertexColors: true }), POST.length);
POST.forEach((q,i) => { M.position.set(q[0], q[3] ? H(q[0],q[1]) : roadY(q[0],q[1]), q[1]); M.rotation.set(0, q[2] + Math.PI/2, 0); M.scale.set(q[3] || 1, q[3] || 1, q[3] || 1); M.updateMatrix(); postMesh.setMatrixAt(i, M.matrix); });
scene.add(postMesh); eraObj(postMesh, 5);
const lampG = new THREE.BufferGeometry(); lampG.setAttribute('position', new THREE.Float32BufferAttribute(LP, 3));
const lampM = new THREE.PointsMaterial({ color: '#ffcf87', size: 2.4, map: GLOW, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
eraObj(scene.add(new THREE.Points(lampG, lampM)).children[scene.children.length - 1], 5);

/* trees */
const T = [];
for (let i = 0; i < 70000 && T.length < 9500; i++) {
 const x = -1900 + rnd()*2770, z = -480 + rnd()*3130, h = H(x,z), dr = Math.abs(z - riverZ(x)), sd = strD(x,z), vd = Math.min(...VIL.map(v => Math.hypot(x-v[0], z-v[1]) - v[2]));
 let ok = false;
 const mt = MTN(x,z,h) > .5;
 if (mt) ok = rnd() < .45 && h < 190 && !VCORE.has(vck(x,z));
 else if (E.OSM ? sd > .9 && sd < 2.6 : sd > 2.5 && sd < 7) ok = rnd() < .8;
 else if (vd > 0 && vd < 25) ok = rnd() < .3 && !onRoad(x,z,1.5);
 else if (z > 260 && !mt) ok = rnd() < .02;
 else if (dr > 13 && dr < 18.5) ok = rnd() < .7;
 else if (h - rise(z) > 2.4 && x > -360 && !inOld(x,z) && !near(x,z,35,-80,9) && !near(x,z,-30,-5,4) && !near(x,z,-110,-40,5) && !near(x,z,-120,60,4)) ok = true;
 else if (near(x,z,-25,58,15) || near(x,z,240,172,24) || near(x,z,-250,-166,14) && x > -360) ok = rnd() < .75;
 else if (Math.hypot(x, z*1.15) > 120 && Math.hypot(x, z*1.15) < 330 && z < 240 && rnd() < .12) ok = true;
 if (ok && !mt && onRoad(x,z,1.5)) ok = false;
 if (ok && inOSM(x,z) && !mt && !(sd > .9 && sd < 2.6)) ok = false;
 if (ok && inOSM(x,z) && onOR(x,z,.5)) ok = false;
 if (ok) T.push([x,z,h, mt ? (E.DEM ? 1.2+rnd()*.9 : 2.5+rnd()*2) : 1.3+rnd()*1.3, rnd()*3|0, undefined, mt]);
}
VT.forEach(t => T.push(t));
const decG = merge([[new THREE.CylinderGeometry(.09,.14,1,5).translate(0,.5,0), '#6b4a32'], [new THREE.IcosahedronGeometry(.75,0).scale(1,.9,1).translate(0,1.35,0), '#ffffff'], [new THREE.IcosahedronGeometry(.5,0).translate(.35,1.75,.15), '#f2f2f2'], [new THREE.IcosahedronGeometry(.45,0).translate(-.3,1.65,-.25), '#e8e8e8']]);
const conG = merge([[new THREE.CylinderGeometry(.08,.12,.6,5).translate(0,.3,0), '#5a3e2a'], [new THREE.ConeGeometry(.75,1.1,7).translate(0,1,0), '#ffffff'], [new THREE.ConeGeometry(.58,.95,7).translate(0,1.55,0), '#f0f0f0'], [new THREE.ConeGeometry(.38,.8,7).translate(0,2.05,0), '#e6e6e6']]);
T.forEach(t => { t[5] = t[6] ? rnd() < .65 : t[1] > 250 && rnd() < .15; });
const TD = T.filter(t => !t[5]), TC = T.filter(t => t[5]);
const tMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const tMesh = new THREE.InstancedMesh(decG, tMat, Math.max(1, TD.length)), cMesh = new THREE.InstancedMesh(conG, tMat, Math.max(1, TC.length));
const putT = (mesh) => (t,i) => { M.position.set(t[0], t[2]-.1, t[1]); M.rotation.set(0, rnd()*6.28, 0); const k = t[3]*.85; M.scale.set(k, k*(1.1+rnd()*.3), k); M.updateMatrix(); mesh.setMatrixAt(i, M.matrix); };
TD.forEach(putT(tMesh)); TC.forEach(putT(cMesh));
scene.add(tMesh, cMesh);
/* vineyards and orchards around the villages */
const VR = [];
for (let i = 0; i < (E.OSM ? 0 : 160); i++) { const cx = -820 + rnd()*500, cz = 420 + rnd()*360; if (VIL.some(v => Math.hypot(cx-v[0], cz-v[1]) < v[2]+15) || strD(cx,cz) < 12 || onRoad(cx,cz,8)) continue; const a = Math.floor(rnd()*4)*Math.PI/4 * .25; for (let r = 0; r < 9; r++) VR.push([cx + Math.sin(a)*r*2.2, cz + Math.cos(a)*r*2.2, a]); }
const vMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1).translate(0,.5,0), new THREE.MeshLambertMaterial({ color: '#4f7a34' }), Math.max(1, VR.length));
VR.forEach((q,i) => { M.position.set(q[0], H(q[0],q[1])-.05, q[1]); M.rotation.set(0,q[2],0); M.scale.set(16, .7, .55); M.updateMatrix(); vMesh.setMatrixAt(i, M.matrix); });
scene.add(vMesh);

/* landmarks */
let LME = 5;
const lm = (geo, color, x, z, y = 0, ry = 0) => { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color })); m.position.set(x, H(x,z)+y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; scene.add(m); ERA_OBJS.push([m, LME, 9]); return m; };
LME = 4;
lm(new THREE.BoxGeometry(1.4,7,1.4).translate(0,3.5,0), '#d9cdb4', -30, -5);
lm(new THREE.ConeGeometry(1.2,2,4).translate(0,8,0), '#6e4a35', -30, -5, 0, Math.PI/4);
LME = 5;
lm(new THREE.BoxGeometry(3,3,3).translate(0,1.5,0), '#9a9a95', -110, -40);
lm(new THREE.CylinderGeometry(.7,.9,8,8).translate(0,7,0), '#7b7d80', -110, -40);
LME = 2;
for (let k = 0; k < 6; k++) lm(new THREE.CylinderGeometry(9-k*1.2, 9-k*1.2, .6, 24, 1, false, 0, Math.PI).translate(0,k*.55,0), '#e9e4d8', 33, -37, -1, Math.PI);
lm(new THREE.BoxGeometry(6,.5,16).translate(0,.25,0), '#d8cfbd', 5, -24);
LME = 4;
lm(new THREE.BoxGeometry(5,2.4,5).translate(0,1.2,0), '#d7c7a8', 9, -15);
lm(new THREE.SphereGeometry(2.2,12,8,0,Math.PI*2,0,Math.PI/2).translate(0,2.4,0), '#8a8f94', 9, -15);
lm(new THREE.CylinderGeometry(.35,.4,7,8).translate(0,3.5,0), '#e6dccb', 12.5, -12);
LME = 5;
lm(new THREE.BoxGeometry(5,1.2,32).translate(0,.6,0), '#7a5b3d', -15, riverZ(-15), .3);
lm(new THREE.BoxGeometry(5.6,1.2,32).translate(0,1.8,0), '#b9a27a', -15, riverZ(-15), .3);
lm(new THREE.BoxGeometry(32,2.2,8).translate(0,1.1,0), '#e7e0d0', -10, 138);
lm(new THREE.BoxGeometry(800,.4,2).translate(0,.2,0), '#4b4038', 0, 150);
LME = 1;
lm(new THREE.BoxGeometry(6,1.6,6).translate(0,.8,0), '#b9a98d', 35, -80);
LME = 5;
lm(new THREE.CylinderGeometry(4,4,.3,24), '#7fb3d6', -25, 58, .1);
LME = 2;
for (let k = 0; k < 9; k++) lm(new THREE.CylinderGeometry(.35,.35,1.6,6).translate(0,.8,0), '#ece6da', 4+(k%3)*3, 44+(k/3|0)*3);
LME = 5;
const street = lm(new THREE.BoxGeometry(5,.15,62), '#e9dfcc', 2, 11, .05);
/* Hisar Kapia + church */
LME = 3;
lm(new THREE.BoxGeometry(1.2,3,2).translate(-1.6,1.5,0), '#a99a82', 40, -63);
lm(new THREE.BoxGeometry(1.2,3,2).translate(1.6,1.5,0), '#a99a82', 40, -63);
lm(new THREE.BoxGeometry(4.6,1.1,2).translate(0,3.4,0), '#a99a82', 40, -63);
LME = 4;
lm(new THREE.BoxGeometry(3,2.4,5).translate(0,1.2,0), '#efe7d6', 45, -68);
lm(new THREE.BoxGeometry(1.3,5,1.3).translate(0,2.5,3), '#efe7d6', 45, -68);
lm(new THREE.SphereGeometry(1,10,6,0,Math.PI*2,0,Math.PI/2).translate(0,2.4,-.5), '#7b8a5e', 45, -68);
/* Nebet tepe walls */
LME = 1;
for (let k = 0; k < 11; k++) { const a = k/11*Math.PI*2, x = 35 + Math.cos(a)*7.5, z = -80 + Math.sin(a)*6; if (k === 4) continue; lm(new THREE.BoxGeometry(4.2,1.5,.9).translate(0,.5,0), '#b4a68c', x, z, 0, -a + Math.PI/2); }
/* TV tower on Mladezhki halm */
LME = 5;
lm(new THREE.CylinderGeometry(.35,.6,26,8).translate(0,13,0), '#e8e8e6', -116, 57);
lm(new THREE.CylinderGeometry(1.6,1.2,2,10).translate(0,19,0), '#c84a3a', -116, 57);
lm(new THREE.CylinderGeometry(.15,.15,6,6).translate(0,29,0), '#c84a3a', -116, 57);
/* Stadion Plovdiv */
const sb = lm(new THREE.CylinderGeometry(1,1.3,2.2,40,1,true).translate(0,1.1,0), '#c9cdd2', -110, -188); sb.scale.set(14,1,9); sb.material.side = THREE.DoubleSide;
const sf = lm(new THREE.CylinderGeometry(1,1,.2,40), '#4f9a45', -110, -188, .1); sf.scale.set(12.6,1,7.6);
/* Roman aqueduct */
LME = 2;
for (let k = 0; k < 15; k++) lm(new THREE.BoxGeometry(1.2,3.2,1.6).translate(0,1.6,0), '#b8a07e', -300 + k*5, -230 + k*.6);
lm(new THREE.BoxGeometry(72,1,1.8).translate(0,3.6,0), '#b8a07e', -265, -225.8, 0, -Math.atan2(.6,5));
LME = 5;
/* village squares, churches, fountains */
function church(x, z, r, big){
 const k = big ? 1 : .8;
 lm(new THREE.BoxGeometry(6.5*k,2.8*k,3.2*k).translate(0,1.4*k,0), '#f3eee4', x, z, 0, r);
 lm(gableG.clone().scale(6.9*k,1.3*k,3.5*k).translate(0,2.8*k,0), '#a84a2e', x, z, 0, r);
 lm(new THREE.CylinderGeometry(1.5*k,1.5*k,2.4*k,12,1,false,0,Math.PI).translate(0,1.2*k,0).translate(3.25*k,0,0), '#f3eee4', x, z, 0, r);
 lm(new THREE.BoxGeometry(1.7*k,6.2*k,1.7*k).translate(-4*k,3.1*k,0), '#f3eee4', x, z, 0, r);
 lm(new THREE.CylinderGeometry(.9*k,.9*k,.8*k,10).translate(-4*k,6.6*k,0), '#f3eee4', x, z, 0, r);
 lm(new THREE.SphereGeometry(.95*k,12,8,0,Math.PI*2,0,Math.PI/2).translate(-4*k,7*k,0), '#8aa07a', x, z, 0, r);
 lm(new THREE.BoxGeometry(.08,.9,.08).translate(-4*k,8.4*k,0), '#d4af37', x, z, 0, r);
}
church(-723, 739, .12 + Math.PI/2, true); church(-388, 678, -.2, false);
SQ.forEach(([x,z,r]) => {
 lm(new THREE.BoxGeometry(18,.22,14), '#d6ccb9', x, z, .05, r);
 lm(new THREE.CylinderGeometry(1.7,1.8,.45,16).translate(0,.22,0), '#cfc6b6', x, z, .1);
 lm(new THREE.CylinderGeometry(1.45,1.45,.05,16).translate(0,.42,0), '#6fb0d8', x, z, .1);
 lm(new THREE.CylinderGeometry(.18,.25,1.3,8).translate(0,.9,0), '#cfc6b6', x, z, .1);
 lm(new THREE.BoxGeometry(2.4,1.1,.9).translate(0,.55,0), '#7d8a94', x + 8, z - 7, 0, r);
});
for (let k = 0; k < 4; k++) lm(new THREE.CylinderGeometry(.16,.16,1.1,8).translate(0,.55,0), '#f6f1e6', -701.5 + k*1.4, 758.9 + k*.17);
/* churches: bell tower + dome on the real church footprints */
 LME = 4;
 CHURCH.forEach(([x, z, h, w, d, rot]) => { const L = Math.max(w,d), tw = Math.min(w,d)*.55, th = 1.9, ang = w >= d ? rot : rot + Math.PI/2;
  lm(new THREE.BoxGeometry(tw, th, tw).translate(-L/2 + tw/2, th/2, 0), '#f3eee4', x, z, 0, ang);
  lm(new THREE.SphereGeometry(tw*.55, 12, 8, 0, Math.PI*2, 0, Math.PI/2).translate(-L/2 + tw/2, th, 0), '#8aa07a', x, z, 0, ang);
  lm(new THREE.BoxGeometry(.04, .35, .04).translate(-L/2 + tw/2, th + tw*.55 + .15, 0), '#d4af37', x, z, 0, ang); });
 return {
  get GAB() { return GAB; },
  get HIP() { return HIP; },
  get M() { return M; },
  get OCARS() { return OCARS; },
  get TC() { return TC; },
  get TD() { return TD; },
  get VCORE() { return VCORE; },
  get balMesh() { return balMesh; },
  get cMesh() { return cMesh; },
  get capMesh() { return capMesh; },
  get chMesh() { return chMesh; },
  get dMesh() { return dMesh; },
  get fenMesh() { return fenMesh; },
  get gMesh() { return gMesh; },
  get gardMesh() { return gardMesh; },
  get hMesh() { return hMesh; },
  get inOSM() { return inOSM; },
  get lampM() { return lampM; },
  get merge() { return merge; },
  get onOR() { return onOR; },
  get pip() { return pip; },
  get poolMesh() { return poolMesh; },
  get postMesh() { return postMesh; },
  get street() { return street; },
  get swMesh() { return swMesh; },
  get tMesh() { return tMesh; },
  get unitMesh() { return unitMesh; },
  get vMesh() { return vMesh; },
  get vck() { return vck; },
  get vrMesh() { return vrMesh; },
  get winMat() { return winMat; },
  get winU() { return winU; },
 };
}
