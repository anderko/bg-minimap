/* ---------- city ---------- */


/** @param {import('./context').EngineContext} E engine state and functions shared between the engine's modules */
export function installCity(E) {
 const { H, rise, riverZ } = E;
const rnd = (() => { let s = 7; return () => (s = (s*16807) % 2147483647) / 2147483647; })();
const near = (x,z,cx,cz,r) => (x-cx)**2 + (z-cz)**2 < r*r;
const inOld = (x,z) => ((x-38)/30)**2 + ((z-56+112)/24)**2 < 1;
const OPEN = [[33,-37,9],[5,-20,8],[10,48,8],[-25,58,16],[-10,140,10],[-30,-5,9],[-110,-40,14],[0,-180,35],[-110,-188,20],[240,172,24],[-265,-230,10]];
const B = [], R = [];
/* roads: major polylines (subdivided) + secondary grid */
const along = (fn, a, b, s = 10) => { const o = []; for (let t = a; t <= b; t += s) o.push(fn(t)); return o; };
const line = (pts) => { const o = []; for (let i = 0; i < pts.length-1; i++) { const [x1,z1] = pts[i], [x2,z2] = pts[i+1], n = Math.max(1, Math.ceil(Math.hypot(x2-x1,z2-z1)/10)); for (let k = 0; k < n; k++) o.push([x1+(x2-x1)*k/n, z1+(z2-z1)*k/n]); } o.push(pts[pts.length-1]); return o; };
const MAJOR = [
 along(x => [x, riverZ(x)+22], -340, 340), along(x => [x, riverZ(x)-24], -340, 340),
 line([[-6,32],[-120,28],[-200,22],[-340,18]]), line([[70,-26],[160,-24],[340,-22]]), line([[-40,-24],[-150,-22],[-340,-20]]),
 line([[-60,-320],[-60,240]]), line([[95,-320],[95,240]]), line([[-180,-130],[-180,240]]), line([[200,-320],[200,240]]),
 line([[-340,110],[340,110]]), line([[-340,-250],[340,-250]]), line([[-340,200],[340,200]]),
 ...(E.OSM ? [line([[-180,200],[-240,236],[-290,269]])] : [line([[-180,200],[-300,250],[-445,322],[-560,480],[-640,620],[-700,735],[-722,830]]), line([[-445,322],[-420,480],[-404,655],[-398,800]]), line([[-700,738],[-560,700],[-404,655]]), line([[-900,760],[-712,748]])])
];
const SEG = [];
MAJOR.forEach(p => { for (let i = 0; i < p.length-1; i++) SEG.push([p[i][0],p[i][1],p[i+1][0],p[i+1][1],5,0]); });
const GR = 24;
for (let a = -240; a <= 240; a += GR) for (let b = -240; b < 240; b += GR) {
 for (const [x1,z1,x2,z2] of [[a+4,b+4,a+4,b+4+GR],[b+4,a+4,b+4+GR,a+4]]) {
  const mx = (x1+x2)/2, mz = (z1+z2)/2;
  if (Math.hypot(mx, mz*1.15) > 235 || Math.abs(mz - riverZ(mx)) < 26 || H(mx,mz) - rise(mz) > 2.2 || inOld(mx,mz) || OPEN.some(o => near(mx,mz,...o))) continue;
  SEG.push([x1,z1,x2,z2,2.4,1]);
 }
}
const segD = (x,z,s) => { const [x1,z1,x2,z2] = s, dx = x2-x1, dz = z2-z1, t = Math.max(0, Math.min(1, ((x-x1)*dx + (z-z1)*dz)/(dx*dx+dz*dz))); return Math.hypot(x - x1 - t*dx, z - z1 - t*dz); };
let SEGI = null, SEGN = 0;
function onRoad(x,z,m){
 if (!SEGI || SEGN !== SEG.length) { SEGI = new Map(); SEGN = SEG.length; for (const s of SEG) { for (let a = Math.floor(Math.min(s[0],s[2])/20); a <= Math.floor(Math.max(s[0],s[2])/20); a++) for (let b = Math.floor(Math.min(s[1],s[3])/20); b <= Math.floor(Math.max(s[1],s[3])/20); b++) { const k = a+','+b; if (!SEGI.has(k)) SEGI.set(k, []); SEGI.get(k).push(s); } } }
 const cx = Math.floor(x/20), cz = Math.floor(z/20);
 for (let a = cx-1; a <= cx+1; a++) for (let b = cz-1; b <= cz+1; b++) { const L = SEGI.get(a+','+b); if (L) for (const s of L) if (segD(x,z,s) < s[4]/2 + m) return true; }
 return false;
}
const roadY = (x,z) => Math.max(H(x,z), .45) + .1;
function blocked(x,z,h){
 if (onRoad(x,z,2.6)) return true;
 if (Math.abs(z - riverZ(x)) < 20) return true;
 if (x > -370 && x < -130 && z > -172 && z < -140) return true;
 if (z > 143 && z < 157) return true;
 if (z > -20 && z < 42 && Math.abs(x - 2) < 4) return true;
 for (const o of OPEN) if (near(x,z,...o)) return true;
 return h - rise(z) > 2.4 && !inOld(x,z);
}
if (E.OSM) { const rv = E.OSM.w.find(q => q[2] === 'Тъмрашка река'); if (rv) E.STREAM = rv[1].filter(p => p[0] > -968 && p[0] < 528 && p[1] > -358 && p[1] < 1138); }
const STR = line(E.STREAM);
const strD = (x,z) => { let d = 1e9; for (let i = 0; i < STR.length-1; i++) { const s = [STR[i][0],STR[i][1],STR[i+1][0],STR[i+1][1]]; if (Math.abs(x-s[0]) < 40 && Math.abs(z-s[1]) < 40) d = Math.min(d, segD(x,z,s)); } return d; };
 return {
  get B() { return B; },
  get MAJOR() { return MAJOR; },
  get R() { return R; },
  get SEG() { return SEG; },
  get SEGI() { return SEGI; }, set SEGI(v) { SEGI = v; },
  get STR() { return STR; },
  get blocked() { return blocked; },
  get inOld() { return inOld; },
  get line() { return line; },
  get near() { return near; },
  get onRoad() { return onRoad; },
  get rnd() { return rnd; },
  get roadY() { return roadY; },
  get segD() { return segD; },
  get strD() { return strD; },
 };
}
