/* ---------- villages: organic streets, plots, gardens, fences ---------- */


/** @param {import('./context').EngineContext} E engine state and functions shared between the engine's modules */
export function installVillages(E) {
 const { B, H, R, SEG, line, onRoad, riverZ, rnd, segD, strD } = E;
const VIL = E.OSM ? [] : [[-715,755,95,0],[-400,672,75,0],[-445,322,50,0]];
const SPINES = E.OSM ? [] : [
 [line([[-640,620],[-700,735],[-722,830]]), line([[-900,760],[-712,748]]), line([[-700,738],[-560,700]])],
 [line([[-420,480],[-404,655],[-398,800]]), line([[-560,700],[-404,655]])],
 [line([[-300,250],[-445,322],[-560,480]])]
];
const occ = new Set(), ck = (x,z) => Math.round(x/1.5)+','+Math.round(z/1.5);
const free = (x,z) => !occ.has(ck(x,z));
const mark = (x,z,r) => { for (let a = -r; a <= r; a += 1.5) for (let b = -r; b <= r; b += 1.5) if (a*a + b*b <= r*r) occ.add(ck(x+a, z+b)); };
[[-712,749,11],[-723,739,6],[-699,762,7],[-729,763,8],[-398,668,9],[-388,678,6]].forEach(c => mark(...c));
const inV = (v,x,z) => Math.hypot(x-v[0], z-v[1]) < v[2];
const STREETS = [];
function nearX(x, z, m, sx, sz){ onRoad(0,0,0); const cx = Math.floor(x/20), cz = Math.floor(z/20); for (let a = cx-1; a <= cx+1; a++) for (let b = cz-1; b <= cz+1; b++) { const L = E.SEGI.get(a+','+b); if (L) for (const s of L) if (segD(sx,sz,s) > 15 && segD(x,z,s) < s[4]/2 + m) return true; } return false; }
function grow(v, x, z, a, len, depth){
 const pts = [[x,z]]; let cx = x, cz = z;
 for (let L = 0; L < len; L += 7) { a += (rnd()-.5)*.2; const nx = cx + Math.cos(a)*7, nz = cz + Math.sin(a)*7; if (!inV(v,nx,nz) || strD(nx,nz) < 5 || Math.abs(nz - riverZ(nx)) < 25 || nearX(nx,nz,13.2,x,z)) break; pts.push([nx,nz]); cx = nx; cz = nz; }
 if (pts.length < 4) return;
 STREETS.push([pts, 1.2]);
 for (let i = 0; i < pts.length-1; i++) SEG.push([pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],2.4,1]);
 if (depth < 3) for (let i = 3; i < pts.length-1; i += 3) if (rnd() < .8) grow(v, pts[i][0], pts[i][1], a + (rnd() < .5 ? 1 : -1)*(Math.PI/2 + (rnd()-.5)*.3), 25 + rnd()*45, depth+1);
}
VIL.forEach((v,vi) => SPINES[vi].forEach(sp => {
 STREETS.push([sp.filter(p => inV(v,p[0],p[1])), 2.5]);
 for (let i = 1; i < sp.length-1; i += 1) { const p = sp[i]; if (rnd() < .35) continue; if (!inV(v,p[0],p[1])) continue; const a = Math.atan2(sp[i+1][1]-p[1], sp[i+1][0]-p[0]); for (const sg of [1,-1]) if (rnd() < .85) grow(v, p[0] + Math.cos(a+sg*Math.PI/2)*3, p[1] + Math.sin(a+sg*Math.PI/2)*3, a + sg*(Math.PI/2 + (rnd()-.5)*.35), 45 + rnd()*70, 0); }
}));
for (let round = 0; round < 4; round++) STREETS.slice().forEach(([pts, hw]) => { const v = VIL.find(q => inV(q, pts[0][0], pts[0][1])); if (!v) return; for (let i = 1; i < pts.length-1; i += 1) { const a = Math.atan2(pts[i+1][1]-pts[i][1], pts[i+1][0]-pts[i][0]); for (const sg of [1,-1]) if (rnd() < .5) grow(v, pts[i][0], pts[i][1], a + sg*(Math.PI/2 + (rnd()-.5)*.25), 25 + rnd()*45, 3); } const e = pts[pts.length-1], q = pts[pts.length-2]; if (rnd() < .6) grow(v, e[0], e[1], Math.atan2(e[1]-q[1], e[0]-q[0]) + (rnd()-.5)*1.2, 25 + rnd()*30, 3); });
const vilC = ['#f1ece2','#e9dcc4','#f3e3b5','#dfe6e8','#efd3c2','#e8e4da','#f0e0c8','#d9e2d0'];
const villaC = ['#f4f4f2','#e6e6e3','#d9d4cc','#cfd6da'];
const fenceC = ['#ece7dc','#a39a8a','#4e7a3a','#3d4044'];
const FEN = [], GARD = [], POOL = [], PARK = [], BAL = [], VT = [], GH = [], OV = [];
STREETS.forEach(([pts, hw]) => {
 const v = VIL.find(q => pts.length && inV(q, pts[0][0], pts[0][1])) || VIL[0], vi = VIL.indexOf(v);
 for (let i = 0; i < pts.length-1; i++) {
  const [x1,z1] = pts[i], [x2,z2] = pts[i+1], L = Math.hypot(x2-x1,z2-z1); if (L < 4) continue;
  const dx = (x2-x1)/L, dz = (z2-z1)/L, rot = -Math.atan2(dz,dx);
  for (let t = 3.1; t < L; t += 6.2) for (const sg of [1,-1]) {
   const nx = -dz*sg, nz = dx*sg, mx = x1 + dx*t, mz = z1 + dz*t, pw = 6, pd = 6.5 + rnd()*2.5, f0 = hw + 1;
   const P = (a, b) => [mx + nx*(f0+b) + dx*a, mz + nz*(f0+b) + dz*a];
   const probe = [P(0,1.5), P(0,pd/2), P(0,pd-1.5), P(-2.1,pd/2), P(2.1,pd/2)];
   if (!inV(v, ...P(0,pd/2)) || strD(...P(0,pd/2)) < 6) continue;
   if (!probe.every(q => free(...q) && !onRoad(q[0], q[1], .3))) continue;
   if (rnd() > .97 - Math.hypot(mx-v[0], mz-v[1])/v[2]*.3) continue;
   probe.forEach(q => mark(q[0], q[1], 1.8));
   const villa = vi === 1 && rnd() < .4, two = rnd() < (villa ? .7 : .45);
   const hw2 = Math.min(pw-.8, villa ? 4.4+rnd()*1.1 : 3+rnd()*1.4), hd = villa ? 3.6+rnd() : 2.8+rnd()*1.1, ht = two ? 1.05+rnd()*.25 : .62+rnd()*.18;
   const [hx,hz] = P((rnd()-.5)*.8, 1.3 + hd/2), gh = H(hx,hz);
   const b = [hx,hz,gh,hw2,hd,ht, villa ? villaC[rnd()*4|0] : vilC[rnd()*8|0], rot, villa ? 'w' : 'v'];
   B.push(b); if (!villa || rnd() < .35) R.push(b);
   if (two && rnd() < .6) { const [bx,bz] = P(0, 1.3 - .3); BAL.push([bx, bz, gh + ht*.52, rot + (sg > 0 ? 0 : Math.PI), hw2*.6]); }
   const fc = fenceC[rnd()*4|0], hedge = fc === '#4e7a3a', fh = hedge ? .55 : .38, ft = hedge ? .3 : .09, gate = (rnd()-.5)*2.4;
   const piece = (a1, a2, b1, b2) => { const [ax,az] = P(a1,b1), [bx,bz] = P(a2,b2); FEN.push([(ax+bx)/2, (az+bz)/2, -Math.atan2(bz-az, bx-ax), Math.hypot(bx-ax, bz-az), fh, ft, fc]); };
   piece(-pw/2, gate-.9, 0, 0); piece(gate+.9, pw/2, 0, 0); piece(-pw/2, -pw/2, 0, pd); piece(-pw/2, pw/2, pd, pd);
   const [gx,gz] = P(0, pd*.74); GARD.push([gx, gz, rot, pw-.6, pd*.44, ['#7fae55','#8a6a46','#6f9e4a','#9a7a52'][rnd()*4|0]]);
   if (rnd() < (villa ? .45 : .12)) { const [qx,qz] = P((rnd()-.5)*1.5, pd*.7); POOL.push([qx, qz, rot]); }
   else if (rnd() < .35) { const [sx,sz] = P(pw/2-1.2, pd-1.2); const sb = [sx, sz, H(sx,sz), 1.6, 1.4, .5, '#cbbfa8', rot, 'v']; B.push(sb); R.push(sb); }
   for (let k = 0; k < (rnd()*3|0); k++) { const [tx,tz] = P((rnd()-.5)*(pw-1.5), pd*.55 + rnd()*pd*.35); VT.push([tx, tz, H(tx,tz), .9 + rnd()*.6, rnd()*3|0]); }
   if (rnd() < .38) { const [cx2,cz2] = P(gate, .9); PARK.push([cx2, cz2, rot - Math.PI/2*sg, rnd()*8|0]); }
  }
 }
});
/* village centres */
const SQ = E.OSM ? [] : [[-712,749,.12],[-398,668,-.2]];
SQ.forEach(([x,z]) => { for (let k = 0; k < 8; k++) { const a = k/8*Math.PI*2; VT.push([x + Math.cos(a)*8, z + Math.sin(a)*6, H(x,z), 1.2, k%3]); } });
if (!E.OSM) {
B.push([-699,762,H(-699,762),8,5,1.1,'#e8d9b8',.12,'c']); R.push(B[B.length-1]);
B.push([-729,763,H(-729,763),11,3.6,1.45,'#f0e6cf',.12,'s']);
B.push([-734,769,H(-734,769),3.6,9,1.45,'#f0e6cf',.12,'s']);
B.push([-386,662,H(-386,662),7,4,.9,'#efe2c8',-.2,'c']); R.push(B[B.length-1]);
}
 return {
  get BAL() { return BAL; },
  get FEN() { return FEN; },
  get GARD() { return GARD; },
  get GH() { return GH; },
  get OV() { return OV; },
  get PARK() { return PARK; },
  get POOL() { return POOL; },
  get SQ() { return SQ; },
  get VIL() { return VIL; },
  get VT() { return VT; },
  get vilC() { return vilC; },
 };
}
