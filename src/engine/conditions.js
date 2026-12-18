/* ---------- conditions ---------- */
import { THREE } from './three.js';
import { bridge } from './bridge';

/** @param {import('./context').EngineContext} E engine state and functions shared between the engine's modules */
export function installConditions(E) {
 const { C, GAB, GARD, HIP, HZ, MTN, PAL, ROADMATS, TC, TD, VEX, VIL, cMat, cMesh, capMesh, carLM, clouds, gMesh, gardMesh, hMesh, hemi, hg, hp, inOSM, lampM, moonL, pMat, precip, rise, rock, sand, scene, sm, snowC, st, street, sun, tMesh, tg, tp, urban, vMesh, vrMesh, winU } = E;
let LUV = null;
function paint(){
 bridge.notify();
 const P = PAL[st.season], snow = st.season === 'zima' ? 1 : st.weather === 'snih' ? .85 : 0;
 const line = (E.DEM ? { jaro:95*VEX, leto:999, podzim:100*VEX, zima:32*VEX } : { jaro:150, leto:400, podzim:165, zima:60 })[st.season] - (st.weather === 'snih' ? 30 : 0);
 const col = tg.attributes.color, c = new THREE.Color(), tn = tg.attributes.normal;
 if (E.OSM && !LUV) { LUV = new Int8Array(tp.count).fill(-1); for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), z = tp.getZ(i); if (inOSM(x,z)) LUV[i] = window._luAt(x,z); } }
 for (let i = 0; i < tp.count; i++) {
  const x = tp.getX(i), z = tp.getZ(i), h = tp.getY(i);
  if (h < -.4) c.copy(sand);
  else {
   const r = Math.hypot(x, z*1.15), uw = Math.max((1 - sm(120,330,r)) * .75, ...VIL.map(v => (1 - sm(v[2]*.6, v[2]*1.05, Math.hypot(x-v[0], z-v[1]))) * .3));
   const fh = Math.abs(Math.sin(Math.floor(x/38)*12.9898 + Math.floor((z + x*.15)/27)*78.233) * 43758.5) % 1;
   c.copy(P.grass);
   const m = MTN(x, z, h);
   if (r > 300 && m < .5) c.lerp(P.field[Math.floor(fh*4)], .85 * sm(300, 380, r));
   c.lerp(P.hill, sm(1.5,5,h - rise(z)));
   if (LUV && LUV[i] >= 0) { const u = LUV[i]; const S = st.season;
    const LC = { 0: '#a9b07a', 2: { jaro:'#8aa05a', leto:'#6f8c45', podzim:'#a87e3a', zima:'#8f846a' }[S], 3: { jaro:'#8fbf6a', leto:'#6f9a48', podzim:'#a8823e', zima:'#8f8a73' }[S], 4: '#4a6a36', 5: { jaro:'#93c060', leto:'#a9b45a', podzim:'#a8994e', zima:'#9a9677' }[S], 6: '#b8b2a5', 7: '#8a9a78', 8: '#c9ccc4', 9: '#6fa84f' }[u];
    if (LC) c.set(LC); }
   c.lerp(urban, uw);
   if (m > 0) { c.lerp(P.mtn, m); c.lerp(rock, (E.DEM ? sm(95*VEX,125*VEX,h) : sm(150,210,h))*.5); }
   if (h > 4) { const ny = tn.getY(i); c.lerp(rock, sm(.9, .68, ny) * .6 * (1 - uw)); c.multiplyScalar(.9 + .14*sm(.75, 1, ny)); }
   if (m > .3 && h > line) c.lerp(snowC, sm(line, line+25, h) * (.55 + .45*sm(.7, .9, tn.getY(i))));
  }
  if (snow && h > -.4 && MTN(x,z,h) < .5) c.lerp(snowC, snow*.85);
  col.setXYZ(i, c.r, c.g, c.b);
 }
 col.needsUpdate = true;
 { const hc = hg.attributes.color; for (let i = 0; i < hp.count; i++) { const y = HZ[i]; c.copy(P.field[i % 4]).lerp(P.grass, .5).lerp(P.hill, sm(8, 40, y)).lerp(P.mtn, sm(40, 120, y)).lerp(rock, sm(200, 280, y) * .4); if (y > line && st.season !== 'leto') c.lerp(snowC, sm(line, line + 40, y)); if (snow) c.lerp(snowC, snow * .8); hc.setXYZ(i, c.r, c.g, c.b); } hc.needsUpdate = true; }
 const tcol = (t) => { const tc = C(t[6] && st.season !== 'podzim' ? (t[5] ? '#2f5530' : '#4a6b36') : t[5] ? '#355e35' : P.tree[t[4]]); if (snow) tc.lerp(snowC, .55); return tc; };
 if (window._pp) window._pp(P, snow);
 if (window._cp) window._cp(P, snow);
 if (window._provPaint) window._provPaint(P, snow);
 TD.forEach((t,i) => tMesh.setColorAt(i, tcol(t))); TC.forEach((t,i) => cMesh.setColorAt(i, tcol(t)));
 const roofC = (i) => { const rc = C(['#b5532f','#5d6680','#d9773f','#8a3f2e','#6f7891','#c0623a','#4f5870','#a4472b'][i%8]); if (snow) rc.lerp(snowC, .9); return rc; };
 GAB.forEach((q,i) => gMesh.setColorAt(i, roofC(i))); HIP.forEach((q,i) => hMesh.setColorAt(i, roofC(i+1)));
 if (!GAB.length) gMesh.setColorAt(0, roofC(0)); if (!HIP.length) hMesh.setColorAt(0, roofC(0)); if (!TD.length) tMesh.setColorAt(0, C('#fff')); if (!TC.length) cMesh.setColorAt(0, C('#fff'));
 GARD.forEach((q,i) => { const gc = C(q[5]); if (st.season === 'podzim') gc.lerp(C('#a8834a'), .5); if (st.season === 'zima') gc.lerp(C('#8f8a73'), .6); if (snow) gc.lerp(snowC, .9); gardMesh.setColorAt(i, gc); });
 if (!GARD.length) gardMesh.setColorAt(0, C('#fff'));
 [tMesh, cMesh, gMesh, hMesh, gardMesh].forEach(m => m.instanceColor.needsUpdate = true);
 capMesh.material.color.set(snow ? '#eef1f4' : '#8d9095'); vMesh.material.color.set({ jaro:'#6e9a3e', leto:'#4f7a34', podzim:'#a5782e', zima:'#6b5a46' }[st.season]); vrMesh.material.color.copy(vMesh.material.color);
 street.material.color.set(snow ? '#f4f6f8' : '#e9dfcc');
 light();
}
const NIGHT = C('#14243a'), DAY = C('#bcdbe6'), DUSK = C('#ee9a6a'), GREY = C('#a3abb3');
function light(){
 const t = st.time, a = (t-6)/12*Math.PI, elev = Math.sin(a), day = sm(-.12, .25, elev);
 const ow = { jasno:0, oblacno:.6, mlha:.8, dest:.75, snih:.7 }[st.weather];
 const sky = NIGHT.clone().lerp(DAY, day).lerp(DUSK, Math.exp(-((elev/.13)**2)) * .65 * (1-ow));
 sky.lerp(GREY.clone().multiplyScalar(.25 + .75*day), ow*.85);
 scene.background = sky; scene.fog.color.copy(sky);
 const f = { jasno:[900,4600], oblacno:[500,2200], mlha:[25,230], dest:[140,620], snih:[110,520] }[st.weather];
 scene.fog.near = f[0]; scene.fog.far = f[1]; window._fogB = f;
 sun.intensity = day * (1 - ow*.75) * 1.05;
 sun.color.set(elev < .25 ? '#ffc58f' : '#fff3dc');
 hemi.intensity = .42 + .3*day;
 hemi.color.set(day > .3 ? '#cfe6ff' : '#7f93c4'); hemi.groundColor.set(day > .3 ? '#6b5a3a' : '#3a3550');
 moonL.intensity = (1-day) * (st.weather === 'jasno' ? .55 : .3);
 ROADMATS.forEach(m => m.emissive.set('#c08a4a').multiplyScalar((1-day) * .22));
 winU.value = (1-day) * 1.1;
 lampM.opacity = carLM.opacity = sm(.25, .8, 1-day);
 clouds.visible = st.weather !== 'mlha';
 clouds.children.forEach(c => { c.visible = st.weather !== 'jasno' || c.userData.k < 6; });
 cMat.color.set(ow > .5 ? '#c3c8cd' : '#ffffff').multiplyScalar(.35 + .65*day);
 const p = st.weather === 'dest' || st.weather === 'snih';
 precip.visible = p;
 pMat.size = st.weather === 'snih' ? 1.1 : .45;
 pMat.color.set(st.weather === 'snih' ? '#ffffff' : '#b9cde0');
 window._sunDir = new THREE.Vector3(Math.cos(a)*300, Math.max(30, elev*300), 140);
 bridge.notify();
}

 return {
  get light() { return light; },
  get paint() { return paint; },
 };
}
