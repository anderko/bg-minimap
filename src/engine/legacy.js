// The map engine as it was in the single-file version, running unchanged inside one function.
// It is being split into modules step by step; see src/engine/README.md.
import { THREE } from './three.js';
import { installPamporovo } from './pamporovo.js';
import { installChirpan } from './chirpan.js';
import { installProvince } from './province.js';
import { installTools } from './tools.js';
import { installGround } from './ground.js';
import { installBorders } from './borders.js';
import { installGames } from './games.js';
import { installShare } from './share.js';
import { installSound } from './sound.js';
import { installTiles } from './tiles.js';

import { LANGS, TXT, LT, DYK, EDT, TIPS } from '../content/i18n';
import { POI_RAW, GROUPS, FACTS, CFACTS, PCAT, AREA, ERA, RANKS } from '../content/places';
import { ANIM, QUESTS, STORY, EVENTS, ARTE } from '../content/learning';
import { HEROES } from '../content/heroes';
import { TSTORY, HCRED } from '../content/history';
import { CHX, CHP } from '../content/challenge';

import { HT, TS_, CT } from '../content/games';
import { bridge } from './bridge';
import { TILES } from '../config';


export async function startEngine() {
/* What the engine's modules may read and change. Getters, so a module always sees the current value
   and nothing is touched before it exists. Add a name here when a module needs it. */
const E = {
 get ridge() { return ridge; },
 get ROADMATS() { return ROADMATS; },
 get carLM() { return carLM; },
 get hp() { return hp; },
 get lampM() { return lampM; },
 get makeProps() { return makeProps; },
 get toFlat() { return toFlat; },
 get triH() { return triH; },
 get winMat() { return winMat; },
 get C() { return C; },
 get M() { return M; },
 get PATCHES() { return PATCHES; },
 get lowpoly() { return lowpoly; },
 get merge() { return merge; },
 get nz() { return nz; },
 get pip() { return pip; },
 get rock() { return rock; },
 get snowC() { return snowC; },
 get urban() { return urban; },
 get MORE() { return MORE; }, set MORE(v) { MORE = v; },
 get VEX() { return VEX; },
 get applyEra() { return applyEra; },
 get norm() { return norm; },
 get questProg() { return questProg; }, set questProg(v) { questProg = v; },
 get renderQuests() { return renderQuests; },
 get shuffle() { return shuffle; },
 get v() { return v; },
 get EDU() { return tools.EDU; }, set EDU(v) { tools.EDU = v; },
 get ET() { return tools.ET; },
 get edu() { return tools.edu; },
 get eduClose() { return tools.eduClose; }, set eduClose(v) { tools.eduClose = v; },
 get eduOpen() { return tools.eduOpen; },
 get escH() { return tools.escH; },
 get held() { return held; },
 get openTool() { return tools.openTool; }, set openTool(v) { tools.openTool = v; },
 get realElev() { return tools.realElev; },
 get renderTools() { return tools.renderTools; }, set renderTools(v) { tools.renderTools = v; },
 get rotBy() { return rotBy; },
 get trailsOpen() { return tools.trailsOpen; },
 get $() { return $; },
 get BGC() { return BGC; }, set BGC(v) { BGC = v; },
 get CHEP() { return CHEP; }, set CHEP(v) { CHEP = v; },
 get EAST() { return EAST; }, set EAST(v) { EAST = v; },
 get H() { return H; },
 get HOOKS() { return HOOKS; },
 get LI() { return LI; },
 get LMK() { return LMK; },
 get PAMP() { return PAMP; }, set PAMP(v) { PAMP = v; },
 get POI() { return POI; },
 get PROV() { return PROV; }, set PROV(v) { PROV = v; },
 get REGIONS() { return province.REGIONS; },
 get RES_MAN() { return RES_MAN; }, set RES_MAN(v) { RES_MAN = v; },
 get SEASONS() { return SEASONS; },
 get SG() { return SG; },
 get TOWN_MAN() { return TOWN_MAN; }, set TOWN_MAN(v) { TOWN_MAN = v; },
 get WEATHER() { return WEATHER; },
 get applyLang() { return applyLang; },
 get bgName() { return bgName; },
 get camera() { return camera; },
 get controls() { return controls; },
 get flight() { return flight; }, set flight(v) { flight = v; },
 get flyTo() { return flyTo; },
 get installTown() { return chirpan.installTown; },
 get light() { return light; },
 get paint() { return paint; },
 get patchH() { return patchH; },
 get save() { return save; },
 get scene() { return scene; },
 get showErr() { return showErr; },
 get sm() { return sm; },
 get st() { return st; },
 get unloadTown() { return chirpan.unloadTown; },
};
const $ = (id) => document.getElementById(id);
let OSM = null;
let DEM = null, PHOTOS = {}, SIGHTS = [], PAMP = null, CHIR = null, PROV = null, EAST = null, CHEP = null, BGC = null, MORE = null, TOWN_MAN = [], RES_MAN = [];
const EXTRA_TOWNS = [];
/* the country base layer is big: it is fetched in parallel but built only after the first frames */
const BGP = fetch('bulgaria.json').then(r => r.ok ? r.json() : null).catch(() => null);
await Promise.all([
 fetch('poi.json').then(r => r.ok ? r.json() : []).then(j => { SIGHTS = (j || []).concat(SIGHTS); }).catch(() => {}),
 fetch('more.json').then(r => r.ok ? r.json() : null).then(j => { if (!j) return; MORE = j; SIGHTS = SIGHTS.concat(j.pois.filter(q => q[3]).map(q => [q[0], q[1], q[2], q[3], q[4] || '', 0, ''])); }).catch(() => {}),
 fetch('schools.json').then(r => r.ok ? r.json() : []).then(j => { SIGHTS = SIGHTS.concat((j || []).map(([x, z, a, n, ne]) => [x, z, a === 'kindergarten' ? 'kg' : a === 'school' ? 'sc' : 'un', n, ne, 0, ''])); }).catch(() => {}),
 fetch('photos/credits.json').then(r => r.ok ? r.json() : {}).then(j => { PHOTOS = j || {}; }).catch(() => {}),
 fetch('osm-rodopi.json').then(r => r.ok ? r.json() : null).then(j => { OSM = j; }).catch(() => {}),
 fetch('dem.json').then(r => r.ok ? r.json() : null).then(j => { DEM = j; }).catch(() => {}),
 fetch('resorts/chepelare.json').then(r => r.ok ? r.json() : null).then(j => { CHEP = j; }).catch(() => {}),
 fetch('resorts.json').then(r => r.ok ? r.json() : []).then(j => { RES_MAN = j || []; }).catch(() => {}),
 fetch('pamporovo.json').then(r => r.ok ? r.json() : null).then(j => { PAMP = j; }).catch(() => {}),
 fetch('province-sz.json').then(r => r.ok ? r.json() : null).then(j => { PROV = j; }).catch(() => {}),
 fetch('province-plovdiv.json').then(r => r.ok ? r.json() : null).catch(() => null).then(j => j || fetch('east-plovdiv.json').then(r => r.ok ? r.json() : null)).then(j => { EAST = j; }).catch(() => {}),
 fetch('towns.json').then(r => r.ok ? r.json() : []).then(j => { TOWN_MAN = j || []; }).catch(() => {})
]);


/* ---------- data ---------- */
const riverZ = (x) => -105 + 12 * Math.sin(x / 90) + 6 * Math.sin(x / 37);


/* id, x, z, names [en,bg,cs,sk,de], descriptions [en,bg,cs,sk,de] */
const POI = POI_RAW.map(([id,x,z,names,descs]) => ({ id, x, z: z === null ? riverZ(x) : z, names, descs }));

const NP = POI.length;
/* "Did you know?" facts: diary places by id, points of interest by category; [en,bg,cs,sk,de] */



/* ---------- learning features: modes, quests, quiz, timeline, animals ---------- */
const MODES = ['all','kids','students'];
const GRADES = ['all', 'g1', 'g2', 'g3'];

const lt = (k) => LT[k][LI()];


/* quests: id, icon, modes, names [en,bg,cs,sk,de] [name, desc], goal */




const CATS = { an: LT.animals, wi: ["Wineries", "Винарни", "Vinařství", "Vinárstva", "Weingüter"], fo: ["Restaurants", "Ресторанти", "Restaurace", "Reštaurácie", "Restaurants"], ca: ["Cafés", "Кафенета", "Kavárny", "Kaviarne", "Cafés"], st: ["Places to stay", "Места за настаняване", "Ubytování", "Ubytovanie", "Unterkünfte"], un: ["Universities & colleges", "Университети и колежи", "Univerzity a vysoké školy", "Univerzity a vysoké školy", "Universitäten & Hochschulen"], sc: ["Schools", "Училища", "Školy", "Školy", "Schulen"], kg: ["Kindergartens", "Детски градини", "Mateřské školy", "Materské školy", "Kindergärten"],
 "ch": ["Churches", "Църкви", "Kostely", "Kostoly", "Kirchen"], "th": ["Town halls", "Кметства", "Obecní úřady", "Obecné úrady", "Rathäuser"], "cc": ["Community centres", "Читалища", "Kulturní domy", "Kultúrne domy", "Kulturhäuser"], "mu": ["Museums", "Музеи", "Muzea", "Múzeá", "Museen"], "mo": ["Monuments", "Паметници", "Pomníky", "Pamätníky", "Denkmäler"], "ru": ["Ruins & fortresses", "Руини и крепости", "Zříceniny a pevnosti", "Zrúcaniny a pevnosti", "Ruinen & Festungen"], "wf": ["Waterfalls", "Водопади", "Vodopády", "Vodopády", "Wasserfälle"], "vp": ["Viewpoints", "Гледки", "Vyhlídky", "Vyhliadky", "Aussichtspunkte"], "cv": ["Caves", "Пещери", "Jeskyně", "Jaskyne", "Höhlen"], "hu": ["Huts", "Хижи", "Chaty", "Chaty", "Hütten"], "pk": ["Peaks", "Върхове", "Vrcholy", "Vrcholy", "Gipfel"], "sp": ["Springs", "Извори", "Prameny", "Pramene", "Quellen"], "at": ["Attractions", "Забележителности", "Zajímavosti", "Zaujímavosti", "Sehenswürdigkeiten"]};
const CATC = { wi:'#8e1b4a', fo:'#d35400', ca:'#8d6e63', st:'#00838f', un:'#6c3fb5', sc:'#2b6cd4', kg:'#e8589a', an:'#e67e22', ch:'#8e44ad', th:'#d4a017', cc:'#2e86c1', mu:'#b9770e', mo:'#7f8c8d', ru:'#a04000', wf:'#1f9bd1', vp:'#16a085', cv:'#5d4037', hu:'#6d8b3a', pk:'#455a64', sp:'#29b6f6', at:'#c0392b' };
const ICON = { wi:'<path d="M8 3h8c0 5-1 8-4 8s-4-3-4-8z"/><path d="M12 11v9M8 21h8"/>', fo:'<path d="M6 3v8M4 3v4a2 2 0 0 0 4 0V3M6 11v10M17 3c-2 2-2 7 0 9v9"/>', ca:'<path d="M4 8h12v6a5 5 0 0 1-10 0zM16 10h2a2 2 0 0 1 0 4h-2M5 21h12"/>', st:'<path d="M3 18v-8M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.5"/>', un:'<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/><path d="M22 9v6"/>', sc:'<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/><path d="M22 9v6"/>', kg:'<circle cx="12" cy="7" r="3"/><path d="M6 21v-4a6 6 0 0 1 12 0v4"/><path d="M3 21h18"/>', an:'<circle cx="8" cy="8" r="2"/><circle cx="16" cy="8" r="2"/><circle cx="5" cy="13" r="2"/><circle cx="19" cy="13" r="2"/><path d="M12 13c-3 0-5 3-5 5s2 2 5 2 5 0 5-2-2-5-5-5z"/>', ch:'<path d="M12 3v18M7 8h10"/>', th:'<path d="M6 21V4M6 4h11l-2 4 2 4H6"/>', cc:'<path d="M4 5h7v14H4zM13 5h7v14h-7z"/>', mu:'<path d="M3 21h18M5 21V10M10 21V10M14 21V10M19 21V10M2 10l10-6 10 6z"/>', mo:'<path d="M10 21l1-16h2l1 16zM7 21h10"/>', ru:'<path d="M3 21h18M5 21v-9h3v-3h3v6h3v-8h3v14"/>', wf:'<path d="M8 3v10M12 3v14M16 3v10M5 21c3-2 11-2 14 0"/>', vp:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', cv:'<path d="M3 20c0-9 4-15 9-15s9 6 9 15M9 20c0-4 1-7 3-7s3 3 3 7"/>', hu:'<path d="M3 12l9-8 9 8M6 10v10h12V10"/>', pk:'<path d="M2 20L9 7l4 6 2-3 7 10z"/>', sp:'<path d="M12 3c4 6 6 9 6 12a6 6 0 0 1-12 0c0-3 2-6 6-12z"/>', at:'<path d="M12 3l2.7 6 6.3.6-4.8 4.2 1.4 6.2L12 17l-5.6 3 1.4-6.2L3 9.6 9.3 9z"/>' };
const icon = (c) => `<i class="ic" style="background:${CATC[c] || '#555'}"><svg viewBox="0 0 24 24">${ICON[c] || ICON.at}</svg></i>`;


const SEASONS = ['jaro','leto','podzim','zima'];
const WEATHER = ['jasno','oblacno','mlha','dest','snih'];
let st = { visited:{}, season:'leto', weather:'jasno', time:15, lang:'en' };
try { Object.assign(st, JSON.parse(localStorage.getItem('rodopi3d') || localStorage.getItem('plovdiv3d') || '{}')); } catch(e) {}
if (!LANGS.includes(st.lang)) st.lang = 'en';
st.sv = st.sv || {}; st.an = st.an || {}; st.qok = st.qok || 0; st.badges = st.badges || {}; st.era = st.era || 0;
if (!['all','kids','students'].includes(st.mode)) st.mode = 'all';
if (!['all','g1','g2','g3'].includes(st.grade)) st.grade = st.mode === 'kids' ? 'g1' : st.mode === 'students' ? 'g3' : 'all';
document.body.classList.add('g-' + st.grade);
st.layers = Object.assign({ sc:1, un:1, kg:0, wi:1, fo:0, ca:0, st:0, an:1, ch:1, th:1, cc:1, mu:1, mo:1, ru:1, wf:1, vp:1, cv:1, hu:1, pk:0, sp:0, at:1 }, st.layers || {});
const TT = () => TXT[st.lang], LI = () => LANGS.indexOf(st.lang);
POI.forEach(p => { Object.defineProperty(p, 'name', { get: () => p.names[LI()] }); Object.defineProperty(p, 'desc', { get: () => p.descs[LI()] }); });
const save = () => { try { localStorage.setItem('rodopi3d', JSON.stringify(st)); } catch(e) {} };

/* ---------- terrain ---------- */
const g = (x,z,cx,cz,r,H) => H * Math.exp(-((x-cx)**2 + (z-cz)**2) / (2*r*r));
const HILLS = [[35,-80,12,9],[50,-54,11,7],[20,-48,10,7],[-30,-5,10,6],[-110,-40,16,11],[-120,60,17,9],[-62,-58,8,4]];
const nz = (x,z) => Math.sin(x*.05)*Math.cos(z*.043) + .5*Math.sin(x*.11 + z*.07);
const sm = (a,b,v) => { const t = Math.min(1, Math.max(0, (v-a)/(b-a))); return t*t*(3-2*t); };
const rise = (z) => 30 * sm(150, 860, z);
const MT0 = 930, VEX = 1.7;
const ridge = (x, z) => { let v = 0, a = 1, f = 1; for (let k = 0; k < 3; k++) { v += a * (1 - Math.abs(Math.sin(x*.021*f + Math.sin(z*.013*f)*1.7) * Math.cos(z*.019*f + Math.sin(x*.011*f)*1.3))); a *= .5; f *= 2.1; } return v; };
let STREAM = [[-790,1150],[-765,960],[-752,830],[-744,750],[-726,690],[-690,600],[-610,470],[-540,320],[-488,150],[-450,10],[-424,-70]];
function demH(x, z){
 const { x0, dx, nx, z0, dz, nz: NZ, el } = DEM;
 const fx = Math.min(nx - 1.001, Math.max(0, (x - x0)/dx)), fz = Math.min(NZ - 1.001, Math.max(0, (z - z0)/dz));
 const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, w = fz - j, e = (a, b) => el[b*nx + a];
 const d = ((e(i,j)*(1-u) + e(i+1,j)*u)*(1-w) + (e(i,j+1)*(1-u) + e(i+1,j+1)*u)*w - 160) / 10;
 return d > 0 ? d*VEX + sm(25, 70, d) * 7 * (ridge(x, z) - .9) : d;
}
function triH(D, x, z){ const fx = Math.max(0, Math.min(D.nx - 1.001, (x - D.x0)/D.dx)), fz = Math.max(0, Math.min(D.nz - 1.001, (z - D.z0)/D.dx)), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, w = fz - j;
 const h = (a, b) => patchH(D, D.x0 + a*D.dx, D.z0 + b*D.dx), h10 = h(i + 1, j), h01 = h(i, j + 1);
 if (u + w <= 1) { const h00 = h(i, j); return h00 + u*(h10 - h00) + w*(h01 - h00); } const h11 = h(i + 1, j + 1); return h11 + (1 - u)*(h01 - h11) + (1 - w)*(h10 - h11); }
/* landmark models placed inside detailed towns; OSM buildings under them are skipped */
const LMK = { sofia: [{ x: -11693.4, z: -6165, r: 4.2, k: 'nevsky' }], 'veliko-tarnovo': [{ x: 7457.9, z: -10475, r: 2, k: 'tsar' }, { x: 7464.9, z: -10448, r: 1, k: 'tower' }], shipka: [{ x: 4789.6, z: -6390.5, r: 2.6, k: 'shipka' }], varna: [{ x: 26100.1, z: -11835.7, r: 2.6, k: 'varnacat' }] };
function patchH(D, x, z){
 const fx = Math.min(D.nx - 1.001, Math.max(0, (x - D.x0)/D.dx)), fz = Math.min(D.nz - 1.001, Math.max(0, (z - D.z0)/D.dx));
 const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, w = fz - j, e = (a, b) => D.el[b*D.nx + a];
 const d = (((e(i,j)*(1-u) + e(i+1,j)*u)*(1-w) + (e(i,j+1)*(1-u) + e(i+1,j+1)*u)*w) - 160) / 10;
 if (D.flat) return d * VEX;
 return d > 0 ? d*VEX + sm(25, 70, d) * 7 * (ridge(x, z) - .9) : d;
}
const pampH = (x, z) => patchH(PAMP.dem, x, z), chirH = (x, z) => patchH(CHIR.dem, x, z);
if (PAMP) PAMP.dem.flat = true; if (CHEP) CHEP.dem.flat = true;
const PATCHES = [PAMP, CHEP, PROV, EAST, BGC].filter(Boolean).map(j => j.dem);
const patchClamp = (D, x, z) => [Math.min(D.x0 + (D.nx-1)*D.dx, Math.max(D.x0, x)), Math.min(D.z0 + (D.nz-1)*D.dx, Math.max(D.z0, z))];
const patchD = (x, z) => { let best = { d: 1e9, D: null }; for (const D of PATCHES) { const [cx, cz] = patchClamp(D, x, z), d = Math.hypot(x - cx, z - cz); if (d === 0) return { d, D }; if (d < best.d) best = { d, D }; } return best; };
const pampD = (x, z) => patchD(x, z).d;
const MTN = (x, z, h) => DEM ? sm(40*VEX, 62*VEX, h) * sm(380, 560, z) : sm(MT0-30, MT0+80, z);
function H(x,z){
 if (PATCHES.length && !(x > -1900 && x < 880 && z > -480 && z < 2660)) { const r = patchD(x, z); if (r.d === 0) return patchH(r.D, x, z); }
 if (DEM) { const w = Math.max(sm(260, 420, z), sm(430, 650, Math.hypot(x, z*1.15))); if (w > 0) { const p = w < 1 ? Hp(x, z) : 0; let h = p*(1-w) + (demH(x, z) + .25*nz(x, z))*w;
   if (EAST) { const E = EAST.dem, xa = E.x0, xb = E.x0 + (E.nx-1)*E.dx, za = E.z0, zb = E.z0 + (E.nz-1)*E.dx; let wb = 0; if (x > 760) wb = sm(760, 880, x); if (xa < -1900) { if (x < -1780) wb = Math.max(wb, sm(-1780, -1900, x)); if (z < -360) wb = Math.max(wb, sm(-360, -480, z)); if (z > 2540) wb = Math.max(wb, sm(2540, 2660, z)); }
    wb *= sm(zb, zb - 120, z) * sm(za, za + 120, z); if (wb > 0) h += (patchH(E, x, z) - h) * wb; }
   return h; } }
 return Hp(x, z);
}
function Hp(x,z){
 let h = .4 + .25*nz(x,z) + rise(z) + 3*nz(x*.31,z*.27)*sm(250,600,z);
 for (const k of HILLS) h += g(x,z,...k);
 const m = sm(MT0, MT0+230, z);
 if (m > 0) h += m * (95 + 40*Math.sin(x/70) + 25*nz(x*1.7,z*1.3) + 18*Math.sin(x/23+z/31));
 const d = Math.abs(z - riverZ(x));
 if (d < 16) h = Math.min(h, -1.6 + d*.13);
 if (x > -362 && x < -138 && z > -162 && z < -150) h = -1.6;
 return h;
}
const C = (hex) => new THREE.Color(hex);
const PAL = {
 jaro:{field:['#b9d47a','#cfe08a','#a9c96a','#d7d98f'],grass:C('#a3d26f'),hill:C('#7fbb60'),mtn:C('#5a975a'),tree:['#5fa45a','#86c063','#f2c4d6']},
 leto:{field:['#dcd690','#c9d580','#e6d08a','#bcd07c'],grass:C('#a9cf74'),hill:C('#80b864'),mtn:C('#5c995d'),tree:['#3f7f5f','#5f9e4f','#2f6a58']},
 podzim:{field:['#dcbb7c','#cba268','#e5cc8d','#bb8d5c'],grass:C('#c6c47c'),hill:C('#b49b57'),mtn:C('#7d8b53'),tree:['#e0913a','#c95f34','#e8b84a']},
 zima:{field:['#c9c6ae','#b9b59c','#d3d0bb','#bdb69c'],grass:C('#bdbb9e'),hill:C('#9a9a80'),mtn:C('#6f7a66'),tree:['#6b5a46','#7d6c55','#4f6a5a']}
};
for (const k in PAL) PAL[k].field = PAL[k].field.map(C);
const urban = C('#e8dfc9'), sand = C('#c9b98f'), snowC = C('#f1f4f7'), rock = C('#8d8a80');

const scene = new THREE.Scene();
const ERA_OBJS = [], ERA_INST = [];
const GLOW = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext && c.getContext('2d'); if (g) { const r = g.createRadialGradient(32,32,0,32,32,32); r.addColorStop(0,'rgba(255,255,255,1)'); r.addColorStop(.25,'rgba(255,255,255,.75)'); r.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0,0,64,64); } return new THREE.CanvasTexture(c); })();
const ROADMATS = [];
const eraObj = (o, f, t = 9) => { ERA_OBJS.push([o, f, t]); return o; };
const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true });
let PR = Math.min(1.5, devicePixelRatio);
renderer.setPixelRatio(PR);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const camera = new THREE.PerspectiveCamera(50, 1, 1, 120000);
camera.position.set(-500, 250, 500);
const controls = new THREE.MapControls(camera, renderer.domElement);
controls.target.set(-720, 30, 830);
controls.enableDamping = true; controls.dampingFactor = .08;
controls.maxPolarAngle = 1.42; controls.minDistance = 12; controls.maxDistance = 34000;
controls.screenSpacePanning = false;

const tg = new THREE.PlaneGeometry(2780, 3140, 347, 392);
tg.rotateX(-Math.PI/2); tg.translate(-510, 0, 1090);
const tp = tg.attributes.position;
for (let i = 0; i < tp.count; i++) tp.setY(i, H(tp.getX(i), tp.getZ(i)));
tg.computeVertexNormals();
tg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(tp.count*3), 3));
function lowpoly(cell){
 const m = new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 0, specular: 0x000000 });
 m.onBeforeCompile = (s) => {
  s.vertexShader = 'varying vec3 vLP;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vLP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  s.fragmentShader = 'varying vec3 vLP;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
 vec2 lg = vLP.xz / ${cell.toFixed(2)}; vec2 lf = fract(lg); float ltri = step(lf.x, lf.y);
 float lh = fract(sin(dot(floor(lg) + ltri*vec2(17.0, 3.0), vec2(127.1, 311.7))) * 43758.5453);
 diffuseColor.rgb *= 0.94 + 0.12*lh;`);
 };
 return m;
}
const terrain = new THREE.Mesh(tg, lowpoly(8.01));
terrain.receiveShadow = true; scene.add(terrain);
/* distant horizon: Rhodopes continue south, Sredna Gora and Stara Planina to the north */
const XA = -1900, XB = 880, ZA = -480, ZB = 2660;
const hg = new THREE.PlaneGeometry(12000, 12000, 150, 150); hg.rotateX(-Math.PI/2); hg.translate(-510, 0, 1090);
const hp = hg.attributes.position, HZ = new Float32Array(hp.count);
for (let i = 0; i < hp.count; i++) {
 const x = hp.getX(i), z = hp.getZ(i), cx = Math.min(XB, Math.max(XA, x)), cz = Math.min(ZB, Math.max(ZA, z)), d = Math.hypot(x - cx, z - cz);
 if (d < 1) { hp.setY(i, -40); continue; }
 const e = H(cx, cz), r = ridge(x*.5, z*.5);
 const south = sm(1400, 3600, z) * (150 + 70*r) * VEX, sredna = 95*VEX*Math.exp(-(((z + 3000)/800)**2)) * (.7 + .5*r), stara = 150*VEX*sm(-3900, -4800, z) * (.8 + .4*r);
 const west = sm(-1900, -4500, x) * sm(600, 2400, z) * 110 * VEX * (.7 + .5*r), plain = 2 + 4*nz(x*.3, z*.3);
 const tgt = Math.max(plain, south, sredna, stara, west);
 let y = e + (tgt - e) * sm(0, 900, d);
 const pr = patchD(x, z), dp = pr.d; if (dp < 520) { const D = pr.D; y = dp === 0 ? patchH(D, x, z) - 2.5 : patchH(D, ...patchClamp(D, x, z)) * (1 - sm(0, 520, dp)) + y * sm(0, 520, dp); }
 hp.setY(i, y); HZ[i] = y;
}
hg.computeVertexNormals();
hg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(hp.count*3), 3));
const horizon = new THREE.Mesh(hg, lowpoly(80)); scene.add(horizon);

const water = new THREE.Mesh(new THREE.PlaneGeometry(2780, 3140), new THREE.MeshPhongMaterial({ color: '#8cc4dc', shininess: 60, transparent: true, opacity: .93 }));
water.rotation.x = -Math.PI/2; water.position.set(-510, -.7, 1090); scene.add(water);

/* ---------- city ---------- */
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
 ...(OSM ? [line([[-180,200],[-240,236],[-290,269]])] : [line([[-180,200],[-300,250],[-445,322],[-560,480],[-640,620],[-700,735],[-722,830]]), line([[-445,322],[-420,480],[-404,655],[-398,800]]), line([[-700,738],[-560,700],[-404,655]]), line([[-900,760],[-712,748]])])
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
if (OSM) { const rv = OSM.w.find(q => q[2] === 'Тъмрашка река'); if (rv) STREAM = rv[1].filter(p => p[0] > -968 && p[0] < 528 && p[1] > -358 && p[1] < 1138); }
const STR = line(STREAM);
const strD = (x,z) => { let d = 1e9; for (let i = 0; i < STR.length-1; i++) { const s = [STR[i][0],STR[i][1],STR[i+1][0],STR[i+1][1]]; if (Math.abs(x-s[0]) < 40 && Math.abs(z-s[1]) < 40) d = Math.min(d, segD(x,z,s)); } return d; };
/* ---------- villages: organic streets, plots, gardens, fences ---------- */
const VIL = OSM ? [] : [[-715,755,95,0],[-400,672,75,0],[-445,322,50,0]];
const SPINES = OSM ? [] : [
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
function nearX(x, z, m, sx, sz){ onRoad(0,0,0); const cx = Math.floor(x/20), cz = Math.floor(z/20); for (let a = cx-1; a <= cx+1; a++) for (let b = cz-1; b <= cz+1; b++) { const L = SEGI.get(a+','+b); if (L) for (const s of L) if (segD(sx,sz,s) > 15 && segD(x,z,s) < s[4]/2 + m) return true; } return false; }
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
const SQ = OSM ? [] : [[-712,749,.12],[-398,668,-.2]];
SQ.forEach(([x,z]) => { for (let k = 0; k < 8; k++) { const a = k/8*Math.PI*2; VT.push([x + Math.cos(a)*8, z + Math.sin(a)*6, H(x,z), 1.2, k%3]); } });
if (!OSM) {
B.push([-699,762,H(-699,762),8,5,1.1,'#e8d9b8',.12,'c']); R.push(B[B.length-1]);
B.push([-729,763,H(-729,763),11,3.6,1.45,'#f0e6cf',.12,'s']);
B.push([-734,769,H(-734,769),3.6,9,1.45,'#f0e6cf',.12,'s']);
B.push([-386,662,H(-386,662),7,4,.9,'#efe2c8',-.2,'c']); R.push(B[B.length-1]);
}
/* ---------- real data from OpenStreetMap (Parvenec, Markovo) ---------- */
const OR = [], OD = [], OCARS = [], CHURCH = [];
const inOSM = (x,z) => !!OSM && (OSM.reg || [[-975,-235,405,975]]).some(r => x > r[0]-5 && x < r[1]+5 && z > r[2]-5 && z < r[3]+5);
const VCORE = new Set(), vck = (x,z) => Math.round(x/6)+','+Math.round(z/6);
const pip = (x, z, p) => { let c = false; for (let i = 0, j = p.length-1; i < p.length; j = i++) { const [xi,zi] = p[i], [xj,zj] = p[j]; if ((zi > z) !== (zj > z) && x < (xj-xi)*(z-zi)/(zj-zi) + xi) c = !c; } return c; };
const sub = (p, st) => { const o = []; for (let i = 0; i < p.length-1; i++) { const [x1,z1] = p[i], [x2,z2] = p[i+1], n = Math.max(1, Math.ceil(Math.hypot(x2-x1,z2-z1)/st)); for (let k = 0; k < n; k++) o.push([x1+(x2-x1)*k/n, z1+(z2-z1)*k/n]); } o.push(p[p.length-1]); return o; };
const LUP = [];
let ORI = null;
const onOR = (x, z, m) => { if (!ORI) return false; const L = ORI.get(Math.floor(x/10)+','+Math.floor(z/10)); if (L) for (const s of L) if (segD(x,z,s) < s[4]/2 + m) return true; return false; };
if (OSM) {
 const RW = [1.1, .95, .8, .6, .38, .3, .16];
 OSM.r.forEach(([c, p]) => {
  const q = sub(p, 4);
  for (let i = 0; i < q.length-1; i++) { OR.push([q[i][0], q[i][1], q[i+1][0], q[i+1][1], RW[c], c]); if (c <= 2 && i % 2 === 0) OD.push([(q[i][0]+q[i+1][0])/2, (q[i][1]+q[i+1][1])/2, -Math.atan2(q[i+1][1]-q[i][1], q[i+1][0]-q[i][0])]); }
  if (c <= 3) { const L = [0]; for (let i = 1; i < q.length; i++) L.push(L[i-1] + Math.hypot(q[i][0]-q[i-1][0], q[i][1]-q[i-1][1])); if (L[L.length-1] > 25) OCARS.push({ p: q, L, k: .28, off: RW[c]*.25, w: c <= 2 ? 3 : 1 }); }
 });
 ORI = new Map();
 for (const s of OR) { const k = Math.floor((s[0]+s[2])/20)+','+Math.floor((s[1]+s[3])/20); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const kk = (Math.floor((s[0]+s[2])/20)+a)+','+(Math.floor((s[1]+s[3])/20)+b); if (!ORI.has(kk)) ORI.set(kk, []); ORI.get(kk).push(s); } }
 OSM.l.forEach(([c, p]) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; p.forEach(([x,z]) => { x0 = Math.min(x0,x); x1 = Math.max(x1,x); z0 = Math.min(z0,z); z1 = Math.max(z1,z); }); LUP.push({ c, p, x0, x1, z0, z1 }); });
 const luAt = (x, z) => { for (const l of LUP) if (x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1 && pip(x, z, l.p)) return l.c; return -1; };
 window._luAt = luAt;
 /* buildings */
 const occB = new Set(), ckB = (x,z) => Math.round(x/.6)+','+Math.round(z/.6);
 OSM.b.forEach(([x, z, w, d, ang, lv, ty]) => {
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
 SIGHTS.forEach(([sx, sz, c]) => { if (c !== 'th' && c !== 'cc') return; let best = null, bd = 6; for (const b of B) { if (!b[8] || b[8][0] !== 'r') continue; const d = Math.hypot(b[0]-sx, b[1]-sz); if (d < bd) { bd = d; best = b; } } if (best) { best[6] = c === 'th' ? '#f0c060' : '#9cc4ea'; if (best[5] < .6) best[5] = .74; } });
 /* garden trees around houses */
 OSM.b.forEach(([x, z, w, d]) => { if (w*d > 3) return; for (let k = 0; k < 2; k++) { if (rnd() < .45) continue; const a = rnd()*6.28, r = Math.max(w,d)/2 + .7 + rnd()*1.1, tx = x + Math.cos(a)*r, tz = z + Math.sin(a)*r; if (occB.has(ckB(tx,tz)) || onOR(tx,tz,.35)) continue; VT.push([tx, tz, H(tx,tz), .3 + rnd()*.18, rnd()*3|0]); } });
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
 else if (OSM ? sd > .9 && sd < 2.6 : sd > 2.5 && sd < 7) ok = rnd() < .8;
 else if (vd > 0 && vd < 25) ok = rnd() < .3 && !onRoad(x,z,1.5);
 else if (z > 260 && !mt) ok = rnd() < .02;
 else if (dr > 13 && dr < 18.5) ok = rnd() < .7;
 else if (h - rise(z) > 2.4 && x > -360 && !inOld(x,z) && !near(x,z,35,-80,9) && !near(x,z,-30,-5,4) && !near(x,z,-110,-40,5) && !near(x,z,-120,60,4)) ok = true;
 else if (near(x,z,-25,58,15) || near(x,z,240,172,24) || near(x,z,-250,-166,14) && x > -360) ok = rnd() < .75;
 else if (Math.hypot(x, z*1.15) > 120 && Math.hypot(x, z*1.15) < 330 && z < 240 && rnd() < .12) ok = true;
 if (ok && !mt && onRoad(x,z,1.5)) ok = false;
 if (ok && inOSM(x,z) && !mt && !(sd > .9 && sd < 2.6)) ok = false;
 if (ok && inOSM(x,z) && onOR(x,z,.5)) ok = false;
 if (ok) T.push([x,z,h, mt ? (DEM ? 1.2+rnd()*.9 : 2.5+rnd()*2) : 1.3+rnd()*1.3, rnd()*3|0, undefined, mt]);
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
for (let i = 0; i < (OSM ? 0 : 160); i++) { const cx = -820 + rnd()*500, cz = 420 + rnd()*360; if (VIL.some(v => Math.hypot(cx-v[0], cz-v[1]) < v[2]+15) || strD(cx,cz) < 12 || onRoad(cx,cz,8)) continue; const a = Math.floor(rnd()*4)*Math.PI/4 * .25; for (let r = 0; r < 9; r++) VR.push([cx + Math.sin(a)*r*2.2, cz + Math.cos(a)*r*2.2, a]); }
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
/* ---------- animals (3D + clickable) ---------- */
{
 const sp = { bear: [], deer: [], stork: [] };
 let tries = 0;
 while ((sp.bear.length < 7 || sp.deer.length < 9) && tries++ < 4000) {
  const x = -1850 + rnd()*2650, z = 900 + rnd()*1700, h = H(x, z);
  if (VCORE.has(vck(x, z))) continue;
  if (h > 70*VEX && sp.bear.length < 7) sp.bear.push([x, z]); else if (h > 35*VEX && h < 70*VEX && sp.deer.length < 9) sp.deer.push([x, z]);
 }
 [21, 22, 28, 29, 34, 37, 40, 43].forEach(id => { const p = POI.find(q => q.id === id); if (p) sp.stork.push([p.x + 9, p.z + 7]); });
 const bearG = merge([[new THREE.BoxGeometry(1.6,.9,.8).translate(0,.95,0), '#5b3a24'], [new THREE.BoxGeometry(.6,.55,.55).translate(.95,1.2,0), '#5b3a24'], [new THREE.BoxGeometry(.25,.2,.3).translate(1.3,1.1,0), '#3b2618'], ...[[.5,.25],[.5,-.25],[-.5,.25],[-.5,-.25]].map(([a,b]) => [new THREE.BoxGeometry(.3,.6,.3).translate(a,.3,b), '#4a2f1d'])]);
 const deerG = merge([[new THREE.BoxGeometry(1.4,.6,.5).translate(0,1.1,0), '#9a6438'], [new THREE.BoxGeometry(.25,.7,.25).translate(.65,1.55,0).rotateZ(-.2), '#9a6438'], [new THREE.BoxGeometry(.45,.3,.3).translate(.95,1.95,0), '#8a5530'], [new THREE.BoxGeometry(.05,.5,.6).translate(.85,2.3,0), '#d9c7a8'], ...[[.5,.18],[.5,-.18],[-.5,.18],[-.5,-.18]].map(([a,b]) => [new THREE.BoxGeometry(.14,.85,.14).translate(a,.42,b), '#7a4a28'])]);
 const storkG = merge([[new THREE.CylinderGeometry(.08,.1,3.2,6).translate(0,1.6,0), '#8a8f94'], [new THREE.CylinderGeometry(.7,.55,.3,10).translate(0,3.3,0), '#7a5a38'], [new THREE.BoxGeometry(.7,.35,.35).translate(0,3.75,0), '#f4f4f0'], [new THREE.BoxGeometry(.5,.12,.4).translate(-.15,3.85,0), '#222'], [new THREE.BoxGeometry(.12,.4,.12).translate(.4,4,0), '#f4f4f0'], [new THREE.BoxGeometry(.35,.06,.06).translate(.6,4.15,0), '#d9472b'], [new THREE.BoxGeometry(.05,.35,.05).translate(.05,3.5,.08), '#d9472b']]);
 const mk = (geo, arr, k) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, arr.length)); arr.forEach(([x, z], i) => { M.position.set(x, H(x, z) - .05, z); M.rotation.set(0, (x*13 + z*7) % 6.28, 0); M.scale.set(k, k, k); M.updateMatrix(); m.setMatrixAt(i, M.matrix); }); m.count = arr.length; m.castShadow = true; scene.add(m); };
 mk(bearG, sp.bear, .55); mk(deerG, sp.deer, .5); mk(storkG, sp.stork, .5);
 for (const k in sp) sp[k].forEach(([x, z], i) => SIGHTS.push([x, z, 'an', '', '', 0, k, i]));
}
/* ---------- life: pedestrians on streets, grazing herds and wild animals ---------- */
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
 if (OSM) { const RW = [1.1, .95, .8, .6, .38, .3, .16]; let k = 0;
  OSM.r.forEach(([c, p]) => { if (c < 2 || c > 5 || p.length < 2) return; const m = p[Math.floor(p.length/2)]; if (!VIL.some(v => Math.hypot(m[0]-v[0], m[1]-v[1]) < v[2]*.9)) return; if (k++ % 3) return; addR(p, 'h', RW[c]/2 + .25, 2); }); }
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
 const HMM = {}; for (const k in HM) { const arr = HERD[k], m = new THREE.InstancedMesh(HM[k][0], new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, arr.length)); arr.forEach((q, i) => m.setColorAt(i, C(k === 'cow' ? COWC[i % 4] : k === 'horse' ? HORC[(i + q.g) % 4] : k === 'shep' ? '#6b5a3a' : '#ffffff'))); m.castShadow = true; m.frustumCulled = false; scene.add(m); HMM[k] = m; if (k !== 'shep') arr.forEach((q, i) => { if (k === 'fox' || i % (k === 'sheep' ? 10 : k === 'cow' ? 5 : k === 'horse' ? 2 : 3) === 0) SIGHTS.push([q.hx, q.hz, 'an', '', '', 0, k, i]); }); }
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
makeProps(SIGHTS.filter(q => q[0] > -1890 && q[0] < 870 && q[1] > -470 && q[1] < 2650), (x, z) => H(x, z) + .05, scene).forEach(m => eraObj(m, 5));
/* sights in 3D: ruins, monuments, waterfalls */
{
 const RU = [], MO = [], WF = [];
 SIGHTS.forEach(([x, z, c]) => { if (c === 'ru') RU.push([x, z]); else if (c === 'mo') MO.push([x, z]); else if (c === 'wf') WF.push([x, z]); });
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
 SIGHTS.filter(q => q[2] === 'ru' && /tumulus|thracian/.test(q[6] || '')).slice(0, 25).forEach(([x, z]) => { for (let k = 0; k < 3; k++) HUTS.push([x + 6 + (rnd()-.5)*8, z + (rnd()-.5)*8]); });
 const hutG = merge([[new THREE.CylinderGeometry(.9,.95,.8,10).translate(0,.4,0), '#b59a73'], [new THREE.ConeGeometry(1.15,1,10).translate(0,1.3,0), '#8f7a4c']]);
 const hutM = new THREE.InstancedMesh(hutG, new THREE.MeshLambertMaterial({ vertexColors: true }), HUTS.length);
 HUTS.forEach(([x, z], i) => { M.position.set(x, H(x, z) - .05, z); M.rotation.set(0, 0, 0); M.scale.set(1,1,1); M.updateMatrix(); hutM.setMatrixAt(i, M.matrix); });
 hutM.castShadow = true; scene.add(hutM); eraObj(hutM, 1, 1);
}
/* Parvenetska reka ribbon */
{ const pos = [], idx = []; STR.forEach(([x,z], i) => { const n = STR[Math.min(i+1, STR.length-1)], q = STR[Math.max(i-1,0)], dx = n[0]-q[0], dz = n[1]-q[1], l = Math.hypot(dx,dz) || 1, w = OSM ? .45 + i/STR.length*.5 : 1.8 + i/STR.length*1.5; const y = H(x,z) + .12; pos.push(x - dz/l*w, y, z + dx/l*w, x + dz/l*w, y, z - dx/l*w); if (i) { const a = (i-1)*2; idx.push(a, a+1, a+2, a+1, a+3, a+2); } });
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

/* ---------- conditions ---------- */
let LUV = null;
function paint(){
 bridge.notify();
 const P = PAL[st.season], snow = st.season === 'zima' ? 1 : st.weather === 'snih' ? .85 : 0;
 const line = (DEM ? { jaro:95*VEX, leto:999, podzim:100*VEX, zima:32*VEX } : { jaro:150, leto:400, podzim:165, zima:60 })[st.season] - (st.weather === 'snih' ? 30 : 0);
 const col = tg.attributes.color, c = new THREE.Color(), tn = tg.attributes.normal;
 if (OSM && !LUV) { LUV = new Int8Array(tp.count).fill(-1); for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), z = tp.getZ(i); if (inOSM(x,z)) LUV[i] = window._luAt(x,z); } }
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
   if (m > 0) { c.lerp(P.mtn, m); c.lerp(rock, (DEM ? sm(95*VEX,125*VEX,h) : sm(150,210,h))*.5); }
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

/* ---------- UI ---------- */
function applyLang(){
 if (window._srchLang) window._srchLang();
 const t = TT(); document.documentElement.lang = st.lang; document.title = t.title;
 $('ttl').textContent = t.title; $('tag').textContent = t.tag.replace('{n}', NP); $('hint').textContent = t.hint;
 $('diary').setAttribute('aria-label', t.diary);
 $('bclean').title = t.clean; $('bclean').setAttribute('aria-label', t.clean);
 renderLayers();
 if (typeof renderQuests === 'function') { renderQuests(); applyEra(); }

 bridge.notify();
 POI.forEach(p => { if (p.el) p.el.lastChild.textContent = p.name; });
 if (typeof renderDiary === 'function' && POI[0].el) renderDiary();
 if (cur) { if (cur.sight) selectSight(cur.sight, false); else select(cur, false); }
}

/* published to the React UI through the bridge */
let QDATA = { items: [], done: 0 }, LDATA = [];
const HOOKS = { setBorders() {}, bordersLabel: () => '', hv: null, sv: null, cv: null, quiz: null, tools: [], tool: null };
let cur = null;
const poiY = p => H(p.x, p.z) + (p.id === 10 ? 12 : p.id === 7 ? 10 : 4), sgY = q => H(q.x, q.z) + (q.c === 'wf' ? 7 : q.c === 'mo' ? 3.4 : q.c === 'an' ? (q.sp === 'stork' ? 3.2 : 1.8) : 2.5);
const labels = POI.map(p => { const b = document.createElement('button'); b.className = 'lbl' + ([21,22,23,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,54,58].includes(p.id) ? ' vil' : ''); b.innerHTML = `<span class="dot">${p.id}</span><span></span>`; b.lastChild.textContent = p.name; b.onclick = () => select(p, true); $('labels').appendChild(b); p.el = b; p.y = poiY(p); return b; });
applyLang();
function renderDiary(){
 /* the header, tabs and list of places are drawn by React (src/ui/Diary.tsx) */
 const n = POI.filter(p => st.visited[p.id]).length;
 st.grp = st.grp || { 0: true };
 if (!['p', 'q', 'm'].includes(st.dtab)) st.dtab = 'p';
 $('dbody').dataset.tab = st.dtab;
 POI.forEach(p => p.el.classList.toggle('on', !!st.visited[p.id]));
 $('dtoggle').innerHTML = `📖 <span class="w"></span>${n}/${NP}`; $('dtoggle').firstElementChild.textContent = TT().dbtn + ' '; $('dtoggle').setAttribute('aria-label', `${TT().dbtn} ${n}/${NP}`);
 bridge.notify();
}
$('dtoggle').onclick = () => { if (document.body.classList.contains('dh-off') && innerWidth > 700) { document.body.classList.remove('dh-off'); st.dHidden = false; save(); return; } const o = $('diary').classList.toggle('open'); $('dtoggle').setAttribute('aria-expanded', o); };
if (st.dCol) $('diary').classList.add('col');
if (st.dHidden) document.body.classList.add('dh-off');
if (st.clean) { document.body.classList.add('clean'); $('bclean').setAttribute('aria-pressed', true); }
/* points of interest layer */
var SG = SIGHTS.filter(q => q[0] > -1900 && q[0] < 880 && q[1] > -480 && q[1] < 2660).map(([x, z, c, name, nameEn, ele, civ, idx]) => (c === 'an' ? { x, z, c, sp: civ, i: idx, get name(){ return ANIM[civ].names[LI()]; }, nameEn: '', ele: 0, y: 0, el: null } : { x, z, c, name, nameEn, ele, civ, y: 0, el: null }));
SG.forEach(q => { q.y = sgY(q); const b = document.createElement('button'); b.className = 'sg'; b.innerHTML = icon(q.c) + '<span></span>'; b.onclick = (e) => { e.stopPropagation(); selectSight(q, false); }; $('sights').appendChild(b); q.el = b; });
const TRL = { а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sht',ъ:'a',ь:'y',ю:'yu',я:'ya' };
const translit = (s) => s.replace(/[а-яА-Я]/g, (ch) => { const lo = ch.toLowerCase(), t = TRL[lo] ?? ch; return ch === lo ? t : t.charAt(0).toUpperCase() + t.slice(1); });
const bgName = (n, ne) => st.lang === 'bg' ? n : (ne || translit(n));
const SING = { wi: ['Winery','Винарна','Vinařství','Vinárstvo','Weingut'], fo: ['Restaurant','Ресторант','Restaurace','Reštaurácia','Restaurant'], ca: ['Café','Кафене','Kavárna','Kaviareň','Café'], st: ['Accommodation','Настаняване','Ubytování','Ubytovanie','Unterkunft'], ch: ['Church','Църква','Kostel','Kostol','Kirche'], th: ['Town hall','Кметство','Obecní úřad','Obecný úrad','Rathaus'], cc: ['Community centre','Читалище','Kulturní dům','Kultúrny dom','Kulturhaus'], mu: ['Museum','Музей','Muzeum','Múzeum','Museum'], mo: ['Monument','Паметник','Pomník','Pamätník','Denkmal'], ru: ['Ruin','Руина','Zřícenina','Zrúcanina','Ruine'], wf: ['Waterfall','Водопад','Vodopád','Vodopád','Wasserfall'], vp: ['Viewpoint','Гледка','Vyhlídka','Vyhliadka','Aussichtspunkt'], cv: ['Cave','Пещера','Jeskyně','Jaskyňa','Höhle'], hu: ['Mountain hut','Хижа','Chata','Chata','Hütte'], pk: ['Peak','Връх','Vrchol','Vrchol','Gipfel'], sp: ['Spring','Извор','Pramen','Prameň','Quelle'], at: ['Sight','Забележителност','Zajímavost','Zaujímavosť','Sehenswürdigkeit'], sc: ['School','Училище','Škola','Škola','Schule'], un: ['University','Университет','Univerzita','Univerzita','Universität'], kg: ['Kindergarten','Детска градина','Mateřská škola','Materská škola','Kindergarten'] };
const VILIDS = [21,22,23,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,54];
SG.forEach(q => { if (q.c === 'an') return; let best = null, bd = 160; for (const p of POI) { if (!VILIDS.includes(p.id) && p.id !== 0) continue; const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < bd) { bd = d; best = p; } } q.vil = best; });
function sgLabel(q){ if (q.c === 'an') return q.name; if (q.name) return bgName(q.name, q.nameEn); const s = (SING[q.c] || SING.at)[LI()]; return q.vil ? s + ' · ' + q.vil.name : s; }
function relabelSG(){ SG.forEach(q => { let sp = q.el.children[1]; if (!sp) { sp = document.createElement('span'); q.el.appendChild(sp); } sp.textContent = sgLabel(q); }); }
{ const ED = SG.filter(q => q.c === 'sc' || q.c === 'un' || q.c === 'kg');
 const pinG = merge([[new THREE.CylinderGeometry(.06, .06, 3.2, 5).translate(0, 1.6, 0), '#f4f1e6'], [new THREE.BoxGeometry(.05, .8, 1.2).translate(0, 2.8, .62), '#ffffff'], [new THREE.SphereGeometry(.16, 6, 4).translate(0, 3.3, 0), '#f4d35e']]);
 const pinM = new THREE.InstancedMesh(pinG, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, ED.length));
 ED.forEach((q, i) => { M.position.set(q.x, H(q.x, q.z), q.z); M.rotation.set(0, i, 0); M.scale.set(1, 1, 1); M.updateMatrix(); pinM.setMatrixAt(i, M.matrix); pinM.setColorAt(i, C(CATC[q.c])); });
 pinM.castShadow = true; scene.add(pinM); window._edPins = pinM; }
function renderLayers(){
 if (!SG) return;
 LDATA = Object.keys(CATS).filter(c => SG.some(q => q.c === c)).map(c => ({ c, icon: icon(c), label: `${CATS[c][LI()]} (${SG.filter(q => q.c === c).length})`, on: !!st.layers[c] }));
 bridge.notify();
}
renderLayers();
const VI = { alt: ['Altitude','Надморска височина','Nadmořská výška','Nadmorská výška','Höhe'], from: ['from Plovdiv centre (straight line)','от центъра на Пловдив (по права линия)','z centra Plovdivu (vzdušnou čarou)','z centra Plovdivu (vzdušnou čiarou)','vom Zentrum Plowdiws (Luftlinie)'], pistes: ['Pistes','Писти','Sjezdovky','Zjazdovky','Pisten'], lifts: ['lifts','лифта','vleků a lanovek','vlekov a lanoviek','Lifte'], trails: ['Paths & trails','Пътеки','Stezky','Chodníky','Wege'], tip: ['Tip','Съвет','Tip','Tip','Tipp'],
 dn: [['green','blue','red','black'],['зелени','сини','червени','черни'],['zelené','modré','červené','černé'],['zelené','modré','červené','čierne'],['grün','blau','rot','schwarz']] };

function visitorInfo(x, z, cat, isVil){
 const L = LI(), km = Math.hypot(x, z)/100, rows = [`<div>⛰ ${VI.alt[L]}: <b>${Math.round(H(x, z) > 0 ? H(x, z)/VEX*10 + 160 : H(x, z)*10 + 160)} m</b> · 📍 <b>${km < 10 ? km.toFixed(1) : Math.round(km)} km</b> ${VI.from[L]}</div>`];
 const rs = typeof pamporovo.RESORTS !== 'undefined' ? pamporovo.RESORTS.find(r => { const D = r.R.dem; return x >= D.x0 - 20 && x <= D.x0 + (D.nx-1)*D.dx + 20 && z >= D.z0 - 20 && z <= D.z0 + (D.nz-1)*D.dx + 20; }) : null;
 if (rs && rs.stats) { const S = rs.stats, dn = VI.dn[L]; rows.push(`<div>🎿 ${VI.pistes[L]}: <b>${S.km.toFixed(1)} km</b> (${[0, 1, 2, 3].filter(i => S.by[i] > .05).map(i => dn[i] + ' ' + S.by[i].toFixed(1)).join(', ')}) · <b>${S.lifts}</b> ${VI.lifts[L]} · ${S.lo}–${S.hi} m</div><div>🥾 ${VI.trails[L]}: <b>${S.trail.toFixed(0)} km</b></div>`); }
 const tip = TIPS[rs ? 'ski' : isVil ? 'vil' : cat]; if (tip) rows.push(`<div>💡 <b>${VI.tip[L]}:</b> ${tip[L]}</div>`);
 return rows;
}
/* texts for the "Did you know?" box of a card, in the current language */
function factList(f, x, z){ const A = AREA[areaAt(x ?? controls.target.x, z ?? controls.target.z)]; return (f ? [f] : []).concat(A ? shuffle(A.f.slice()) : []).map(q => q[LI()]); }
/* the place card is drawn by React (src/ui/Card.tsx) from this object */
let CARD = null;
function showCard(c){ CARD = Object.assign({ factTitle: DYK[LI()], more: QL.more[LI()] + ' ›' }, c); $('card').style.display = 'block'; document.body.classList.add('card-on'); bridge.notify(); }
function selectSight(q, fly){
 cur = { sight: q };
 showCard({ name: sgLabel(q), sub: CATS[q.c][LI()] + (q.ele ? ` · ${q.ele} m` : ''), desc: q.nameEn && q.nameEn !== q.name ? q.nameEn : '',
  info: q.c === 'an' ? [] : visitorInfo(q.x, q.z, q.c, false), facts: factList(q.c === 'an' ? ANIM[q.sp].fact : CFACTS[q.c], q.x, q.z), photo: null });
 markSight(q);
 if (fly) flyTo({ x: q.x, y: q.y, z: q.z, id: 0, sight: true });
}
let sgTick = 0;
function sightsStep(){
 if (++sgTick % 2) return;
 const W = innerWidth, Hh = innerHeight, cp = camera.position;
 for (const q of SG) {
  const on = st.layers[q.c] && !(q.c === 'an' && st.mode === 'students'); let vis = false;
  if (on) { const dx = q.x - cp.x, dz = q.z - cp.z, dy = q.y - cp.y, d2 = dx*dx + dy*dy + dz*dz;
   if (d2 < 420*420) { v.set(q.x, q.y, q.z).project(camera); vis = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
    if (vis) { const d = Math.sqrt(d2); const ef = st.era && q.c !== 'an' && sightEra(q) !== st.era; q.el.style.transform = `translate(${(v.x*.5+.5)*W - 11}px, ${(-v.y*.5+.5)*Hh - 11}px)`; q.el.style.zIndex = String(900 - Math.round(d/2)); const lab = q.el.children[1]; if (lab) lab.style.display = d < (q.name ? 340 : 240) ? '' : 'none'; q.el.style.opacity = ef ? .2 : d > 300 ? .75 : 1; } } }
  if (q.vis !== vis) { q.el.style.display = vis ? 'flex' : 'none'; q.vis = vis; }
 }
}
/* ---------- modes, quests, quiz, timeline ---------- */
const sightEra = (q) => q.c === 'ru' ? (/thracian|tumulus|megalith/.test(q.civ || '') ? 1 : q.civ === 'palace' ? 5 : 0) : (q.c === 'mo' || q.c === 'cc') ? 5 : 0;
function applyGrade(){ if (!GRADES.includes(st.grade)) st.grade = st.mode === 'kids' ? 'g1' : st.mode === 'students' ? 'g3' : 'all'; st.mode = { all: 'all', g1: 'kids', g2: 'students', g3: 'students' }[st.grade]; document.body.classList.remove('g-all', 'g-g1', 'g-g2', 'g-g3'); document.body.classList.add('g-' + st.grade); save(); applyMode(); bridge.notify(); }
function applyMode(){
 document.body.classList.remove('m-all','m-kids','m-students'); document.body.classList.add('m-' + st.mode);
 if (st.mode === 'kids' && st.era) { st.era = 0; save(); if (typeof applyEra === 'function') applyEra(); }
 renderQuests();
}
function questProg(){
 const vis = POI.filter(p => st.visited[p.id]), sv = Object.values(st.sv);
 const eras = new Set([...vis.map(p => ERA[p.id]).filter(Boolean), ...sv.map(s => s.e).filter(Boolean)]);
 return {
  wf: sv.filter(s => s.c === 'wf').length + vis.filter(p => p.id === 45 || p.id === 46).length,
  ru: sv.filter(s => s.c === 'ru').length + vis.filter(p => p.id >= 47 && p.id <= 50).length,
  vil: vis.filter(p => GROUPS[1].ids(p.id)).length,
  plv: vis.filter(p => GROUPS[0].ids(p.id)).length,
  mtn: (vis.some(p => H(p.x, p.z) > 64) || sv.some(s => s.h > 64)) ? 1 : 0,
  an: Object.keys(st.an).length,
  ch: sv.filter(s => s.c === 'ch').length,
  qz: st.qok,
  era: eras.size
 };
}
function renderQuests(){
 const pr = questProg(), list = QUESTS.filter(q => q[2].includes(st.mode));
 /* drawn by React (src/ui/DiarySections.tsx) */
 const items = list.map(q => { const v = Math.min(q[4], pr[q[0]] || 0), nm = q[3][LI()]; return { icon: icon(q[1]), name: nm[0], desc: nm[1], value: v, goal: q[4], done: v >= q[4] }; });
 QDATA = { items, done: items.filter(i => i.done).length }; bridge.notify();
 list.forEach(q => { if ((pr[q[0]] || 0) >= q[4] && !st.badges[q[0]]) { st.badges[q[0]] = Date.now(); save(); const t = $('toast'); t.textContent = `${lt('badge')}: ${q[3][LI()][0]}`; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); } });
}
function markSight(q){
 if (q.c === 'an') { st.an[q.sp + q.i] = 1; } else st.sv[q.x + ',' + q.z] = { c: q.c, e: sightEra(q), h: q.y };
 save(); renderQuests();
}
/* quiz */
/* ---------- area-specific quiz questions and extra "Did you know" facts; [en,bg,cs,sk,de] ---------- */

const inDem = (J, x, z) => { if (!J) return false; const D = J.dem; return x >= D.x0 && x <= D.x0 + (D.nx-1)*D.dx && z >= D.z0 && z <= D.z0 + (D.nz-1)*D.dx; };
const areaAt = (x, z) => {
 if (!(x > -1900 && x < 880 && z > -480 && z < 2660)) { if (RES_MAN.some(m => x > m.bbox[0] && x < m.bbox[1] && z > m.bbox[2] && z < m.bbox[3])) return 'ski'; if (inDem(PAMP, x, z) || inDem(CHEP, x, z)) return 'pam'; if (Math.hypot(x - 4762, z + 645) < 450) return 'chir'; if (inDem(PROV, x, z) && x > 2600) return 'sz'; if (inDem(EAST, x, z)) return 'pp'; return 'bg'; }
 if (Math.hypot(x, z*1.15) < 330) return 'plov'; let best = null, bd = 1e9; for (const p of POI) { const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = p; } } return best && best.id >= 45 && best.id <= 53 ? 'nat' : z > 1500 ? 'nat' : 'rod'; };
const curArea = () => areaAt(controls.target.x, controls.target.z);

const QL = { near: ['Which place is closest to you right now?','Кое място е най-близо до теб в момента?','Které místo je ti teď nejblíž?','Ktoré miesto je ti teraz najbližšie?','Welcher Ort ist dir gerade am nächsten?'],
 around: ['Which of these can you find near you?','Кое от тези можеш да намериш наблизо?','Které z těchto míst najdeš poblíž?','Ktoré z týchto miest nájdeš neďaleko?','Welchen dieser Orte findest du in deiner Nähe?'],
 elev: ['Roughly how high above sea level are you?','Приблизително на каква надморска височина си?','Přibližně v jaké nadmořské výšce jsi?','Približne v akej nadmorskej výške si?','Wie hoch über dem Meer bist du ungefähr?'],
 more: ['More','Още','Další','Ďalej','Mehr'], search: ['Search a place…','Търси място…','Hledat místo…','Hľadať miesto…','Ort suchen…'], none: ['Nothing found','Няма резултати','Nic nenalezeno','Nič sa nenašlo','Nichts gefunden'] };
const realM = (x, z) => { const h = H(x, z); return Math.round(h > 0 ? h/VEX*10 + 160 : h*10 + 160); };
function localQuestion(){
 const L = LI(), tg = controls.target, area = curArea(), A = AREA[area], r = Math.random();
 if (r < .5 && A) { const q = pick(A.q, 1)[0], o = shuffle([0, 1, 2]); return { q: q[0][L], o: o.map(i => q[1][i][L]), a: o.indexOf(0) }; }
 if (r < .7 && area !== 'pam' && area !== 'chir') { const sorted = POI.filter(p => p.id !== 55 && p.id < 56).map(p => [p, Math.hypot(p.x - tg.x, p.z - tg.z)]).sort((a, b) => a[1] - b[1]); const near = sorted[0][0], far = pick(sorted.slice(4, 20).map(e => e[0]), 2); const o = shuffle([near, ...far]); return { q: QL.near[L], o: o.map(p => p.name), a: o.indexOf(near) }; }
 if (r < .88) { const nm = (q) => q[4] && L !== 1 ? q[4] : L === 1 ? q[3] : translit(q[3]);
  const named = SIGHTS.filter(q => q[2] !== 'an' && q[3]), near = named.filter(q => Math.hypot(q[0] - tg.x, q[1] - tg.z) < 160), far = named.filter(q => Math.hypot(q[0] - tg.x, q[1] - tg.z) > 700);
  if (near.length && far.length > 2) { const n = pick(near, 1)[0], f = pick(far, 2), o = shuffle([n, ...f]), names = o.map(nm); if (new Set(names).size === 3) return { q: QL.around[L], o: names, a: o.indexOf(n) }; } }
 const m = realM(tg.x, tg.z), rm = Math.max(50, Math.round(m/50)*50), opts = shuffle(rm < 450 ? [rm, rm + 300, rm + 650] : [rm, rm - 300, rm + 300]);
 const round = () => rm;
 return { q: QL.elev[L], o: opts.map(v => `~${v} m`), a: opts.indexOf(round(m)) };
}
const pick = (arr, n) => { const a = arr.slice(), o = []; while (a.length && o.length < n) o.push(a.splice((Math.random()*a.length)|0, 1)[0]); return o; };
const shuffle = (a) => a.sort(() => Math.random() - .5);
const VILL = () => POI.filter(p => GROUPS[1].ids(p.id) && p.id < 54 && p.id !== 23 && p.id !== 24 && p.id !== 25);
function makeQuestion(){
 const kidsQ = [], stuQ = [], L = LI();
 const base = POI.filter(p => p.id <= 44 || p.id === 54);
 kidsQ.push(() => { const p = pick(base, 1)[0]; const opts = shuffle([p, ...pick(base.filter(q => q !== p), 2)]); const bg = L === 1; return { q: lt('qBg').replace('{n}', bg ? p.names[1] : p.name), o: opts.map(q => bg ? q.names[0] : q.names[1]), a: opts.indexOf(p) }; });
 kidsQ.push(() => { const w = pick(POI.filter(p => p.id === 45 || p.id === 46), 1)[0]; const others = pick(VILL(), 2).map(p => p.name); const o = shuffle([w.name, ...others]); return { q: lt('qWf'), o, a: o.indexOf(w.name) }; });
 stuQ.push(() => { const ps = pick(base, 3), hs = ps.map(p => H(p.x, p.z)), best = hs.indexOf(Math.max(...hs)); return { q: lt('qHigh'), o: ps.map(p => p.name), a: best }; });
 stuQ.push(() => { const v = VILL(), p = pick(v, 1)[0], rest = v.filter(q => q !== p).sort((a, b) => Math.hypot(a.x-p.x, a.z-p.z) - Math.hypot(b.x-p.x, b.z-p.z)); const near = rest[0], o = shuffle([near, ...pick(rest.slice(3), 2)]); return { q: lt('qNear').replace('{n}', p.name), o: o.map(q => q.name), a: o.indexOf(near) }; });
 stuQ.push(() => { const ps = POI.filter(p => ERA[p.id]); const p = pick(ps, 1)[0], e = ERA[p.id], names = LT.eras[L], wrong = pick([1,2,3,4,5].filter(x => x !== e), 2), o = shuffle([e, ...wrong]); return { q: lt('qEra').replace('{n}', p.name), o: o.map(x => names[x]), a: o.indexOf(e) }; });
 if (Math.random() < .75) { const lq = localQuestion(); if (lq) return lq; }
 const pool = st.mode === 'kids' ? kidsQ : st.mode === 'students' ? stuQ : kidsQ.concat(stuQ);
 for (let k = 0; k < 6; k++) { const q = pick(pool, 1)[0](); if (q) return q; }
 return null;
}
/* the quiz panel is drawn by React (src/ui/Quiz.tsx); a new object is published for every question */
function showQuiz(){
 const q = makeQuestion(); if (!q) return;
 HOOKS.quiz = { q: q.q, options: q.o, answer: q.a }; $('quiz').hidden = false; bridge.notify();
}
/* search: diary places, points of interest, Pamporovo hotels, peaks, lifts and pistes */
const norm = (t) => translit(String(t || '')).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function searchIndex(){
 const out = [];
 POI.forEach(p => out.push({ keys: p.names.map(norm).join('|'), label: () => p.name, sub: () => (GROUPS.find(g => g.ids(p.id)) || GROUPS[0]).name[LI()], c: PCAT[p.id] || 'at', go: () => select(p, true) }));
 SG.forEach(q => { if (q.c === 'an' || !q.name) return; out.push({ keys: [q.name, q.nameEn].map(norm).join('|'), label: () => bgName(q.name, q.nameEn), sub: () => CATS[q.c][LI()], c: q.c, go: () => { selectSight(q, true); } }); });
 if (PAMP) { const sub = () => AREA.pam.n[LI()], fly = (x, z, n) => () => { flyTo({ x, z, y: H(x, z) + 2, sight: true }); const t = $('toast'); t.textContent = n(); t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2200); };
  PAMP.named.forEach(n => { const c = n[2] === 'peak' ? 'pk' : n[2] === 'alpine_hut' ? 'hu' : n[2] === 'viewpoint' ? 'vp' : 'at', lab = () => bgName(n[3], n[4]); out.push({ keys: [n[3], n[4]].map(norm).join('|'), label: lab, sub, c, go: fly(n[0], n[1], lab) }); });
  province.REGIONS.forEach(RG => { const psub = () => RG.sub[LI()]; RG.places.forEach(q => { if (!q[3]) return; const lab = () => bgName(q[3], q[4]); out.push({ keys: [q[3], q[4]].map(norm).join('|'), label: lab, sub: psub, c: q[2] === 'city' || q[2] === 'town' ? 'th' : 'at', go: fly(q[0], q[1], lab) }); }); });
  { const csub = () => AREA.sz.n[LI()]; const seenC = new Set(); TOWN_MAN.forEach(m => m.named.forEach(n => { if (seenC.has(n[3])) return; seenC.add(n[3]); const lab = () => bgName(n[3], n[4]); out.push({ keys: [n[3], n[4]].map(norm).join('|'), label: lab, sub: () => bgName(m.name, m.nameEn), c: n[2] === 'place_of_worship' ? 'ch' : n[2] === 'museum' ? 'mu' : n[2] === 'monument' || n[2] === 'memorial' ? 'mo' : n[2] === 'community_centre' ? 'cc' : n[2] === 'archaeological_site' ? 'ru' : n[2] === 'school' ? 'sc' : 'at', go: fly(n[0], n[1], lab) }); })); }
  const seenN = new Set(); [...PAMP.pistes, ...PAMP.lifts].forEach(e => { if (!e.n || seenN.has(e.n)) return; seenN.add(e.n); const q = e.p[Math.floor(e.p.length/2)], lab = () => bgName(e.n, e.ne); out.push({ keys: [e.n, e.ne].map(norm).join('|'), label: lab, sub, c: e.t ? 'at' : 'vp', go: fly(q[0], q[1], lab) }); }); }
 return out;
}
let SIDX = null, sHits = [];
/* the search box is drawn by React (src/ui/Search.tsx); it asks for hits and picks one by index */
function runSearch(text){
 const q = norm(String(text).trim()); if (!SIDX) SIDX = searchIndex();
 if (q.length < 2) { sHits = []; return null; }
 sHits = SIDX.filter(e => e.keys.includes(q)).sort((a, b) => (a.keys.startsWith(q) || a.keys.includes('|' + q) ? 0 : 1) - (b.keys.startsWith(q) || b.keys.includes('|' + q) ? 0 : 1)).slice(0, 10);
 return { hits: sHits.map(e => ({ label: e.label(), sub: e.sub(), icon: icon(e.c) })), none: QL.none[LI()] };
}
function goHit(i){ const e = sHits[i]; if (e) e.go(); }
window._srchLang = () => { if (window._prelabel) window._prelabel(); if (window._crelabel) window._crelabel(); relabelSG(); if (window._provRelabel) window._provRelabel(); if (window._eduLang) window._eduLang(); }; window._srchLang();
/* timeline */
function applyEraWorld(e){
 const E = e || 5;
 ERA_OBJS.forEach(([o, f, t]) => { const ok = E >= f && E <= t; o.userData.eraOk = ok; o.visible = ok; });
 ERA_INST.forEach(([m, eras]) => { const a = m.instanceMatrix.array; if (!m.userData.orig) m.userData.orig = a.slice(); const o = m.userData.orig; for (let i = 0; i < eras.length; i++) { const show = eras[i] <= E; for (let k = 0; k < 16; k++) a[i*16+k] = show ? o[i*16+k] : 0; } m.instanceMatrix.needsUpdate = true; });
}
function applyEra(){
 const e = st.era; bridge.notify();
 POI.forEach(p => { if (p.el) p.el.style.filter = e && ERA[p.id] !== e ? 'opacity(.3) grayscale(1)' : ''; });
 applyEraWorld(e);
}

applyMode(); applyLang();
function select(p, fly){
 cur = p; const ph = PHOTOS[p.id];
 showCard({ name: p.name, sub: st.lang === 'bg' ? p.names[0] : p.names[1], desc: p.desc, info: visitorInfo(p.x, p.z, PCAT[p.id], VILIDS.includes(p.id)),
  facts: factList(FACTS[p.id] || (PCAT[p.id] ? CFACTS[PCAT[p.id]] : null), p.x, p.z),
  photo: ph ? { src: ph.f, alt: p.name, credit: `${TT().photo}: ${ph.a} · ${ph.l} · Wikimedia Commons`, href: ph.u } : null });
 if (fly) { $('diary').classList.remove('open'); flyTo(p); }
}
let flight = null;
function flyTo(p){
 const to = new THREE.Vector3(p.x, p.y - 2, p.z);
 const dir = camera.position.clone().sub(controls.target).setLength(p.sight ? 45 : p.id > 111 ? 220 : p.id >= 92 ? 420 : p.id >= 86 && p.id <= 91 ? 500 : p.id >= 81 && p.id <= 85 ? 170 : p.id === 78 ? 180 : p.id === 79 || p.id === 80 ? 70 : p.id >= 74 && p.id <= 77 ? 200 : p.id === 61 ? 260 : p.id === 64 ? 200 : p.id === 69 ? 260 : p.id === 58 ? 160 : p.id === 56 ? 150 : p.id === 57 ? 80 : p.id >= 21 ? 55 : p.id === 14 || p.id === 15 ? 120 : 70);
 dir.y = Math.max(dir.y, 30);
 flight = { t:0, ft: controls.target.clone(), fc: camera.position.clone(), tt: to, tc: to.clone().add(dir), p: p.sight ? null : p, dur: Math.min(5.5, 1.4 + controls.target.distanceTo(to)/2600) };
}
let toastT;
function collect(p){
 if (st.visited[p.id]) return;
 st.visited[p.id] = Date.now(); save(); renderDiary();
 const t = $('toast'); t.textContent = `${TT().found}: ${p.name}`; t.classList.add('show');
 clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200);
 renderQuests(); if ((st.mode === 'kids' || st.mode === 'students') && innerWidth > 700 && performance.now() > 20000) setTimeout(showQuiz, 1400);
}

/* ---------- extra navigation: buttons, keys, ground following ---------- */
const HOME = { c: new THREE.Vector3(-500, 250, 500), t: new THREE.Vector3(-720, 30, 830) };
const nav = { rot: 0, zoom: 0, pan: [0, 0], tilt: 0 };
function zoomBy(f){ const d = camera.position.clone().sub(controls.target); const L = Math.min(controls.maxDistance, Math.max(controls.minDistance, d.length()*f)); camera.position.copy(controls.target).add(d.setLength(L)); }
function rotBy(a){ const d = camera.position.clone().sub(controls.target); d.applyAxisAngle(new THREE.Vector3(0,1,0), a); camera.position.copy(controls.target).add(d); }
function tiltBy(a){ const d = camera.position.clone().sub(controls.target), sph = new THREE.Spherical().setFromVector3(d); sph.phi = Math.min(controls.maxPolarAngle, Math.max(.15, sph.phi + a)); camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(sph)); }
const held = {};
$('nav').addEventListener('pointerdown', (e) => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); const a = b.dataset.a;
 if (a === 'clean') { const on = document.body.classList.toggle('clean'); b.setAttribute('aria-pressed', on); st.clean = on; save(); return; }
 if (a === 'home') { flight = { t:0, ft: controls.target.clone(), fc: camera.position.clone(), tt: HOME.t.clone(), tc: HOME.c.clone(), p: null }; return; }
 held.btn = a; });
addEventListener('pointerup', () => { held.btn = null; }); addEventListener('pointercancel', () => { held.btn = null; });
addEventListener('keydown', (e) => { if (e.target.closest && e.target.closest('input,textarea')) return; held[e.key.toLowerCase()] = true; });
addEventListener('keyup', (e) => { held[e.key.toLowerCase()] = false; });
addEventListener('blur', () => { for (const k in held) held[k] = false; });
function navStep(dt){
 const b = held.btn, k = held;
 const zin = b === 'in' || k['+'] || k['='], zout = b === 'out' || k['-'], rl = b === 'rl' || k['q'], rr = b === 'rr' || k['e'], tu = b === 'up' || k['r'], td = k['f'];
 if (zin) zoomBy(1 - 1.6*dt); if (zout) zoomBy(1 + 1.6*dt);
 if (rl) rotBy(1.2*dt); if (rr) rotBy(-1.2*dt);
 if (tu) tiltBy(-.8*dt); if (td) tiltBy(.8*dt);
 const fwd = (k['w'] || k['arrowup']) ? 1 : (k['s'] || k['arrowdown']) ? -1 : 0, side = (k['d'] || k['arrowright']) ? 1 : (k['a'] || k['arrowleft']) ? -1 : 0;
 if (fwd || side) { const dir = controls.target.clone().sub(camera.position); dir.y = 0; dir.normalize(); const rt = new THREE.Vector3(-dir.z, 0, dir.x), sp = camera.position.distanceTo(controls.target) * .9 * dt, mv = dir.multiplyScalar(fwd*sp).add(rt.multiplyScalar(side*sp)); controls.target.add(mv); camera.position.add(mv); }
}
function groundStep(dt){
 const t = controls.target, gy = H(t.x, t.z);
 const dy = (gy - t.y) * Math.min(1, dt*4); t.y += dy; camera.position.y += dy;
 const cg = H(camera.position.x, camera.position.z) + 4; if (camera.position.y < cg) camera.position.y = cg;
}
/* adaptive quality: drop shadows / resolution if the frame rate is low */
let fpsT = 0, fpsN = 0, quality = 2, settled = false, lastFps = 0;
function qualityStep(dt){
 fpsT += dt; fpsN++;
 if (fpsT > 1.5) { const fps = fpsN / fpsT; lastFps = fps; fpsT = 0; fpsN = 0; $('fps').textContent = `${fps.toFixed(0)} fps · q${quality} · ${renderer.info.render.calls} dc · ${(renderer.info.render.triangles/1e6).toFixed(1)}M tri`;
  if (settled || quality === 0) return;
  if (fps < 28) { quality--; if (quality === 1) { renderer.shadowMap.enabled = false; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); } else { PR = 1; renderer.setPixelRatio(1); resize(); } } else if (fps > 45) settled = true; }
}
const pamporovo = installPamporovo(E);
const chirpan = installChirpan(E);
const province = installProvince(E);
const tools = installTools(E);
installGround(E);
/* ---------- loop ---------- */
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
 if (flight) {
  flight.t = Math.min(1, flight.t + dt/(flight.dur || 1.6)); const e = flight.t < .5 ? 2*flight.t**2 : 1 - (-2*flight.t+2)**2/2;
  controls.target.lerpVectors(flight.ft, flight.tt, e); camera.position.lerpVectors(flight.fc, flight.tc, e);
  camera.position.y += Math.sin(e*Math.PI) * (flight.dur > 5 ? 2500 : flight.dur > 2.5 ? 400 : 40);
  if (flight.t >= 1) { if (flight.p) collect(flight.p); flight = null; }
 }
 if (!flight && !(window.WALKON && window.WALKON())) { navStep(dt); groundStep(dt); }
 if (window._tourStep) window._tourStep(dt);
 qualityStep(dt);
 if (!flight && (BGC || window._noBG) && pampD(controls.target.x, controls.target.z) > 120 && !pamporovo.inResBox(controls.target.x, controls.target.z)) { controls.target.x = Math.max(-1890, Math.min(870, controls.target.x)); controls.target.z = Math.max(-470, Math.min(2650, controls.target.z)); }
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
installSound(E);
installTiles(E);
installShare(E);
installGames(E);
installBorders(E);
/* ---------- every town and village can be collected by flying close to it ---------- */
{ const VT_ = ['Towns and villages visited','Посетени градове и села','Navštívená města a vesnice','Navštívené mestá a dediny','Besuchte Städte und Dörfer']; st.vil = st.vil || {}; let tk = 0, lg = -1, n0 = -1;
 const paintV = () => { const n = Object.keys(st.vil).length; lg = LI(); n0 = n; $('vilc').textContent = '🏘 ' + VT_[LI()] + ': ' + n; };
 const s4 = window._sndStep; window._sndStep = (dt) => { if (s4) s4(dt); if (lg !== LI()) paintV(); tk += dt; if (tk < 1) return; tk = 0; if (flight) return; const tg = controls.target, cp = camera.position; if (Math.hypot(cp.x - tg.x, cp.y - tg.y, cp.z - tg.z) > 260) return;
  let best = null, bd = 30; province.REGIONS.forEach(r => r.places.forEach(q => { if (!q[3] || q[2] === 'peak') return; const d = Math.hypot(q[0] - tg.x, q[1] - tg.z); if (d < bd) { bd = d; best = q; } })); if (!best) return; const key = best[3] + '@' + Math.round(best[0]/50) + ',' + Math.round(best[1]/50); if (st.vil[key]) return; st.vil[key] = 1; save(); paintV();
  const t = $('toast'); t.textContent = '🏘 ' + bgName(best[3], best[4]) + ' ✓ (' + Object.keys(st.vil).length + ')'; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2600); };
 paintV();
}
$('load').remove();
frame();
function addCountry(j){
 if (!j || BGC) { if (!j) window._noBG = true; return; }
 BGC = j; PATCHES.push(j.dem);
 const r = province.buildRegion(j, ['Bulgaria','България','Bulharsko','Bulharsko','Bulgarien']); toFlat(r.pv);
 [pamporovo.RLOAD, chirpan.TLOAD].forEach(L => Object.keys(L).forEach(k => { if (L[k] && L[k] !== 'loading') r.lower(k, true); }));
 if (window._lastPaint) r.paint(...window._lastPaint);
 const far = (x, z) => x < -1899 || x > 879 || z < -479 || z > 2659;
 POI.forEach(p => { if (far(p.x, p.z)) p.y = poiY(p); }); SG.forEach(q => { if (far(q.x, q.z)) q.y = sgY(q); });
 horizon.visible = false; SIDX = null; if (window._hv) { const dy = H(controls.target.x, controls.target.z) - controls.target.y; controls.target.y += dy; camera.position.y += dy; window._hv = 0; }
 fetch('bg-villages.json').then(q => q.ok ? q.json() : null).then(V => { try { if (V) addVillages(V, r); } catch (e) { showErr(e); } }).catch(() => {}).then(() => fetch(TILES + 'abroad.json')).then(q => q && q.ok ? q.json() : null).then(V => { try { if (V && V.length) addVillages(V, r); } catch (e) { showErr(e); } }).catch(() => {}).then(() => fetch(TILES + 'districts.json')).then(q => q && q.ok ? q.json() : null).then(V => { try { if (V && V.length) addVillages(V, r); } catch (e) { showErr(e); } }).catch(() => {});
}
/* every town, village and hamlet of the country: house clusters in map chunks and labels created only near the camera */
function addVillages(V, RG){
 const known = new Map(); province.REGIONS.forEach(q => q.places.forEach(p => { if (p[3]) (known.get(p[3]) || known.set(p[3], []).get(p[3])).push(p); }));
 const inMain = (x, z) => x > -1899 && x < 879 && z > -479 && z < 2659, box = P => [P.x0, P.x0 + (P.nx-1)*P.dx, P.z0, P.z0 + (P.nz-1)*P.dx], FB = [PROV, EAST].filter(Boolean).map(j => box(j.dem));
 const inFine = (x, z) => FB.some(b => x > b[0] && x < b[1] && z > b[2] && z < b[3]) || TOWN_MAN.some(m => x > m.bbox[0] - 30 && x < m.bbox[1] + 30 && z > m.bbox[2] - 30 && z < m.bbox[3] + 30);
 const CS = 4000, CH = new Map(), chunk = (x, z) => { const k = Math.floor(x/CS) + ',' + Math.floor(z/CS); let c = CH.get(k); if (!c) { c = { cx: (Math.floor(x/CS) + .5)*CS, cz: (Math.floor(z/CS) + .5)*CS, H: [], L: [], on: false }; CH.set(k, c); } return c; };
 let sd = 7; const rnd = () => { sd = (sd*1664525 + 1013904223) % 4294967296; return sd/4294967296; };
 const WALL = ['#f4efe4', '#efe6d2', '#f7f3ea', '#e9dfc9'].map(c => new THREE.Color(c)), ROOF = ['#b5533a', '#a8482f', '#c06a4a', '#9c4a36'].map(c => new THREE.Color(c));
 V.forEach(([x, z, t, n, ne, pop]) => { if (inMain(x, z) && t !== 'q') return; const dup = (known.get(n) || []).some(p => Math.hypot(p[0] - x, p[1] - z) < 150); if (dup && (t === 'v' || t === 'h' || t === 'q' || inFine(x, z))) return;
  const y0 = H(x, z); if (y0 < -15.9) return; const c = chunk(x, z);
  if (!dup) { c.L.push({ x, z, y: y0 + 3, n, ne, far: t === 'h' ? 1500 : t === 'q' ? 2500 : t === 'v' ? 4500 : 7000, pr: (t === 'h' ? 0 : t === 'q' ? 5e5 : t === 'v' ? 1e6 : 3e6) + (pop || 0), el: null, vis: false, sm: t === 'h' || t === 'q' }); RG.places.push([x, z, t === 'h' || t === 'q' ? 'hamlet' : t === 'v' ? 'village' : 'town', n, ne, pop]); }
  if (t === 'q' || (inFine(x, z) && (t === 't' || t === 'c'))) return;
  const cnt = t === 'c' ? 110 : t === 't' ? 45 : t === 'h' ? 4 : Math.max(6, Math.min(26, Math.round((pop || 500)/45))), Rr = 5 + Math.sqrt(cnt)*3.4, ang = rnd()*3.14, P = [];
  for (let k = 0, tr = 0; k < cnt && tr < cnt*6; tr++) { const a = rnd()*6.283, d = Math.sqrt(rnd())*Rr, hx = x + Math.cos(a)*d, hz = z + Math.sin(a)*d*.8; if (P.some(q => Math.abs(q[0] - hx) < 1.7 && Math.abs(q[1] - hz) < 1.5)) continue; const hy = H(hx, hz); if (hy < -15.9) continue; P.push([hx, hz]); c.H.push([hx, hy, hz, ang + (rnd() < .3 ? 1.57 : 0), Math.floor(rnd()*4), .85 + rnd()*.4]); k++; } });
 const vg = new THREE.Group(); RG.pv.add(vg); const wallG = new THREE.BoxGeometry(1.2, .75, .95).translate(0, .37, 0), roofG = new THREE.ConeGeometry(.92, .6, 4).rotateY(Math.PI/4).scale(1, 1, .8).translate(0, 1.05, 0), wM = new THREE.MeshLambertMaterial(), rM = new THREE.MeshLambertMaterial(), M = new THREE.Object3D();
 CH.forEach(c => { if (!c.H.length) return; const a = new THREE.InstancedMesh(wallG, wM, c.H.length), b = new THREE.InstancedMesh(roofG, rM, c.H.length);
  c.H.forEach((h, i) => { M.position.set(h[0], h[1] - .05, h[2]); M.rotation.set(0, h[3], 0); M.scale.set(h[5], h[5], h[5]); M.updateMatrix(); a.setMatrixAt(i, M.matrix); b.setMatrixAt(i, M.matrix); a.setColorAt(i, WALL[h[4]]); b.setColorAt(i, ROOF[h[4]]); });
  a.frustumCulled = b.frustumCulled = false; a.visible = b.visible = false; vg.add(a); vg.add(b); c.m = [a, b]; c.H = null; });
 toFlat(vg);
 const v3 = new THREE.Vector3(), CL = [...CH.values()]; let tk = 1;
 const hide = l => { if (l.vis) { l.el.style.display = 'none'; l.vis = false; } };
 const tick0 = RG.tick; RG.tick = (dt, et) => { tick0(dt, et); const cp = camera.position, tg = controls.target, W = innerWidth, Hh = innerHeight;
  tk += dt || .016; if (tk > .4) { tk = 0; CL.forEach(c => { const on = Math.hypot(c.cx - tg.x, c.cz - tg.z) < 7500 && cp.y < 6000; if (c.m) c.m[0].visible = c.m[1].visible = on; const lon = on && Math.hypot(c.cx - cp.x, c.cz - cp.z) < 7600; if (c.on && !lon) c.L.forEach(hide); c.on = lon; }); }
  const cand = []; CL.forEach(c => { if (!c.on) return; c.L.forEach(l => { const d = Math.hypot(l.x - cp.x, l.z - cp.z, l.y - cp.y); let vis = d < l.far; if (vis) { v3.set(l.x, l.y, l.z).project(camera); vis = v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05; } if (vis) { l.sx = (v3.x*.5+.5)*W; l.sy = (-v3.y*.5+.5)*Hh; l.d = d; cand.push(l); } else if (l.el) hide(l); }); });
  cand.sort((a, b) => (b.pr - b.d*40) - (a.pr - a.d*40)); const used = new Set(); let shown = 0;
  cand.forEach(l => { const gx = Math.floor(l.sx/120), gy = Math.floor(l.sy/22), k1 = gx + ',' + gy, k2 = (gx + (l.sx % 120 > 60 ? 1 : -1)) + ',' + gy; if (shown >= 110 || used.has(k1) || used.has(k2)) { if (l.el) hide(l); return; } used.add(k1); shown++;
   if (!l.el) { l.el = document.createElement('div'); l.el.className = 'vtx' + (l.sm ? ' sm' : ''); l.el.textContent = bgName(l.n, l.ne); $('labels').appendChild(l.el); } l.el.style.transform = `translate(${l.sx}px, ${l.sy}px) translate(-50%,-50%)`; l.el.style.fontSize = l.d > 2200 && !l.sm ? '12px' : ''; if (!l.vis) { l.el.style.display = 'block'; l.vis = true; } }); };
 const rl0 = RG.relabel; RG.relabel = () => { rl0(); CL.forEach(c => c.L.forEach(l => { if (l.el) l.el.textContent = bgName(l.n, l.ne); })); };
 SIDX = null; window._vilN = V.length;
}
/* everything the UI may read or call exists by now */
bridge.connect(() => ({ lang: st.lang, grade: st.grade, season: st.season, weather: st.weather, time: st.time,
  visited: Object.keys(st.visited).filter(k => st.visited[k]).sort((a, b) => a - b).join(','),
  diaryTab: st.dtab || 'p', openGroups: Object.keys(st.grp || { 0: true }).filter(k => (st.grp || { 0: true })[k]).join(','),
  card: CARD, searchPlaceholder: QL.search[LI()],
  quiz: HOOKS.quiz, tools: HOOKS.tools, activeTool: HOOKS.tool,
  hero: HOOKS.hv, story: HOOKS.sv, chal: HOOKS.cv, heroesGot: Object.keys(st.heroes || {}).filter(k => st.heroes[k]).join(','), chalBest: (st.chalBest || {})[st.grade || 'all'] || 0,
  diaryCollapsed: !!st.dCol, quests: QDATA, layers: LDATA, era: st.era || 0, borders: !!st.borders, bordersLabel: HOOKS.bordersLabel() }), {
 setLang(l) { st.lang = l; save(); applyLang(); },
 setGrade(g) { st.grade = g; save(); applyGrade(); },
 games: HOOKS,
 askQuiz() { showQuiz(); },
 quizCorrect() { st.qok++; save(); renderQuests(); },
 closeQuiz() { $('quiz').hidden = true; },
 toggleTool(k) { if (tools.EDU.tool === k) tools.eduClose(); else tools.openTool(k); },
 setEra(e) { st.era = e; save(); applyEra(); },
 toggleLayer(c) { st.layers[c] = st.layers[c] ? 0 : 1; save(); renderLayers(); },
 setBorders(on) { HOOKS.setBorders(on); },
 resetDiary() { st.visited = {}; save(); renderDiary(); },
 closeCard() { $('card').style.display = 'none'; document.body.classList.remove('card-on'); },
 flyToCard() { if (!cur) return; if (cur.sight) selectSight(cur.sight, true); else flyTo(cur); },
 search(text) { return runSearch(text); },
 pickHit(i) { goHit(i); },
 selectPlace(id) { const p = POI.find(q => q.id === id); if (p) select(p, true); },
 setDiaryTab(k) { st.dtab = k; save(); renderDiary(); },
 setGroupOpen(gi, open) { st.grp = open ? { [gi]: true } : Object.assign({}, st.grp, { [gi]: false }); save(); bridge.notify(); },
 flyOverview() { flight = { t: 0, ft: controls.target.clone(), fc: camera.position.clone(), tt: new THREE.Vector3(6150, 0, -6600), tc: new THREE.Vector3(6150, 27000, 9000), p: null, dur: 4 }; },
 toggleDiaryCollapsed() { st.dCol = $('diary').classList.toggle('col'); save(); bridge.notify(); },
 hideDiary() { document.body.classList.add('dh-off'); $('diary').classList.remove('open'); st.dHidden = true; save(); },
 setTime(t) { st.time = t; save(); light(); },
 setSeason(v) { st.season = v; save(); paint(); },
 setWeather(v) { st.weather = v; save(); paint(); },
});
BGP.then(j => setTimeout(() => { try { addCountry(j); } catch (e) { showErr(e); } }, 400));
}
