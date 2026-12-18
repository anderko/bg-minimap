// The map engine as it was in the single-file version, running unchanged inside one function.
// It is being split into modules step by step; see src/engine/README.md.
import { THREE } from './three.js';
import { installPets } from './pets.js';
import { installRide } from './ride.js';
import { installExtras } from './extras.js';
import { installCity } from './city.js';
import { installVillages } from './villages.js';
import { installOsm } from './osm.js';
import { installAnimals } from './animals.js';
import { installLife } from './life.js';
import { installConditions } from './conditions.js';
import { installModes } from './modes.js';
import { installPlaces } from './places.js';
import { installNavigation } from './navigation.js';
import { installLoop } from './loop.js';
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
/* handles of the engine's modules; each is set where the module is installed, further down */
let city, villages, osm, life, conditions, modes, places, navigation, pamporovo, chirpan, province, tools, loop;
/* What the engine's modules may read and change. Getters, so a module always sees the current value
   and nothing is touched before it exists. Add a name here when a module needs it. */
const E = {
 get CATC() { return CATC; },
 get ICON() { return ICON; },
 get renderLayers() { return renderLayers; },
 get STREAM() { return STREAM; }, set STREAM(v) { STREAM = v; },
 get SEGI() { return city.SEGI; }, set SEGI(v) { city.SEGI = v; },
 get B() { return city.B; },
 get BAL() { return villages.BAL; },
 get FEN() { return villages.FEN; },
 get GH() { return villages.GH; },
 get MT0() { return MT0; },
 get OV() { return villages.OV; },
 get POOL() { return villages.POOL; },
 get R() { return city.R; },
 get SEG() { return city.SEG; },
 get SQ() { return villages.SQ; },
 get VT() { return villages.VT; },
 get blocked() { return city.blocked; },
 get inOld() { return city.inOld; },
 get near() { return city.near; },
 get riverZ() { return riverZ; },
 get segD() { return city.segD; },
 get strD() { return city.strD; },
 get vilC() { return villages.vilC; },
 get GLOW() { return GLOW; },
 get MAJOR() { return city.MAJOR; },
 get OCARS() { return osm.OCARS; },
 get PARK() { return villages.PARK; },
 get STR() { return city.STR; },
 get VCORE() { return osm.VCORE; },
 get eraObj() { return eraObj; },
 get line() { return city.line; },
 get onOR() { return osm.onOR; },
 get onRoad() { return city.onRoad; },
 get rnd() { return city.rnd; },
 get vck() { return osm.vck; },
 get DEM() { return DEM; }, set DEM(v) { DEM = v; },
 get GAB() { return osm.GAB; },
 get GARD() { return villages.GARD; },
 get HIP() { return osm.HIP; },
 get HZ() { return HZ; },
 get MTN() { return MTN; },
 get OSM() { return OSM; }, set OSM(v) { OSM = v; },
 get PAL() { return PAL; },
 get TC() { return osm.TC; },
 get TD() { return osm.TD; },
 get VIL() { return villages.VIL; },
 get cMat() { return life.cMat; },
 get cMesh() { return osm.cMesh; },
 get capMesh() { return osm.capMesh; },
 get gMesh() { return osm.gMesh; },
 get hMesh() { return osm.hMesh; },
 get hemi() { return life.hemi; },
 get hg() { return hg; },
 get inOSM() { return osm.inOSM; },
 get pMat() { return life.pMat; },
 get rise() { return rise; },
 get sand() { return sand; },
 get street() { return osm.street; },
 get tMesh() { return osm.tMesh; },
 get tg() { return tg; },
 get tp() { return tp; },
 get vMesh() { return osm.vMesh; },
 get winU() { return osm.winU; },
 get GRADES() { return GRADES; },
 get QDATA() { return QDATA; }, set QDATA(v) { QDATA = v; },
 get places() { return places; },
 get CATS() { return CATS; },
 get ERA_INST() { return ERA_INST; },
 get ERA_OBJS() { return ERA_OBJS; },
 get PHOTOS() { return PHOTOS; }, set PHOTOS(v) { PHOTOS = v; },
 get SIGHTS() { return SIGHTS; }, set SIGHTS(v) { SIGHTS = v; },
 get TT() { return TT; },
 get VILIDS() { return VILIDS; },
 get applyMode() { return modes.applyMode; },
 get cur() { return cur; }, set cur(v) { cur = v; },
 get factList() { return factList; },
 get icon() { return icon; },
 get lt() { return lt; },
 get province() { return province; },
 get relabelSG() { return relabelSG; },
 get selectSight() { return selectSight; },
 get showCard() { return showCard; },
 get translit() { return translit; },
 get visitorInfo() { return visitorInfo; },
 get PR() { return PR; }, set PR(v) { PR = v; },
 get loop() { return loop; },
 get PN() { return life.PN; },
 get balMesh() { return osm.balMesh; },
 get birdM() { return life.birdM; },
 get birds() { return life.birds; },
 get boats() { return life.boats; },
 get busM() { return life.busM; },
 get carLG() { return life.carLG; },
 get carM() { return life.carM; },
 get cars() { return life.cars; },
 get chMesh() { return osm.chMesh; },
 get clouds() { return life.clouds; },
 get collect() { return places.collect; },
 get dMesh() { return osm.dMesh; },
 get fenMesh() { return osm.fenMesh; },
 get gardMesh() { return osm.gardMesh; },
 get groundStep() { return navigation.groundStep; },
 get moonL() { return life.moonL; },
 get navStep() { return navigation.navStep; },
 get pampD() { return pampD; },
 get pamporovo() { return pamporovo; },
 get parkM() { return life.parkM; },
 get pg() { return life.pg; },
 get poolMesh() { return osm.poolMesh; },
 get postMesh() { return osm.postMesh; },
 get precip() { return life.precip; },
 get qualityStep() { return navigation.qualityStep; },
 get renderDiary() { return renderDiary; },
 get renderer() { return renderer; },
 get roadY() { return city.roadY; },
 get sightsStep() { return sightsStep; },
 get sun() { return life.sun; },
 get swMesh() { return osm.swMesh; },
 get train() { return life.train; },
 get unitMesh() { return osm.unitMesh; },
 get vrMesh() { return osm.vrMesh; },
 get water() { return water; },
 get ridge() { return ridge; },
 get ROADMATS() { return ROADMATS; },
 get carLM() { return life.carLM; },
 get hp() { return hp; },
 get lampM() { return osm.lampM; },
 get makeProps() { return life.makeProps; },
 get toFlat() { return loop.toFlat; },
 get triH() { return triH; },
 get winMat() { return osm.winMat; },
 get C() { return C; },
 get M() { return osm.M; },
 get PATCHES() { return PATCHES; },
 get lowpoly() { return lowpoly; },
 get merge() { return osm.merge; },
 get nz() { return nz; },
 get pip() { return osm.pip; },
 get rock() { return rock; },
 get snowC() { return snowC; },
 get urban() { return urban; },
 get MORE() { return MORE; }, set MORE(v) { MORE = v; },
 get VEX() { return VEX; },
 get applyEra() { return places.applyEra; },
 get norm() { return places.norm; },
 get questProg() { return modes.questProg; }, set questProg(v) { modes.questProg = v; },
 get renderQuests() { return modes.renderQuests; },
 get shuffle() { return places.shuffle; },
 get v() { return loop.v; },
 get EDU() { return tools.EDU; }, set EDU(v) { tools.EDU = v; },
 get ET() { return tools.ET; },
 get edu() { return tools.edu; },
 get eduClose() { return tools.eduClose; }, set eduClose(v) { tools.eduClose = v; },
 get eduOpen() { return tools.eduOpen; },
 get escH() { return tools.escH; },
 get held() { return navigation.held; },
 get openTool() { return tools.openTool; }, set openTool(v) { tools.openTool = v; },
 get realElev() { return tools.realElev; },
 get renderTools() { return tools.renderTools; }, set renderTools(v) { tools.renderTools = v; },
 get rotBy() { return navigation.rotBy; },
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
 get flight() { return places.flight; }, set flight(v) { places.flight = v; },
 get flyTo() { return places.flyTo; },
 get installTown() { return chirpan.installTown; },
 get light() { return conditions.light; },
 get paint() { return conditions.paint; },
 get patchH() { return patchH; },
 get save() { return save; },
 get scene() { return scene; },
 get showErr() { return loop.showErr; },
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

city = installCity(E);
villages = installVillages(E);
osm = installOsm(E);
installAnimals(E);
life = installLife(E);
conditions = installConditions(E);
/* ---------- UI ---------- */
function applyLang(){
 if (window._srchLang) window._srchLang();
 const t = TT(); document.documentElement.lang = st.lang; document.title = t.title;
 $('ttl').textContent = t.title; $('tag').textContent = t.tag.replace('{n}', NP); $('hint').textContent = t.hint;
 $('diary').setAttribute('aria-label', t.diary);
 $('bclean').title = t.clean; $('bclean').setAttribute('aria-label', t.clean);
 renderLayers();
 if (modes && places) { modes.renderQuests(); places.applyEra(); }

 bridge.notify();
 POI.forEach(p => { if (p.el) p.el.lastChild.textContent = p.name; });
 if (typeof renderDiary === 'function' && POI[0].el) renderDiary();
 if (cur) { if (cur.again) cur.again(); else if (cur.sight) selectSight(cur.sight, false); else places.select(cur, false); }
}

/* published to the React UI through the bridge */
let QDATA = { items: [], done: 0 }, LDATA = [];
const HOOKS = { setBorders() {}, bordersLabel: () => '', hv: null, sv: null, cv: null, quiz: null, tools: [], tool: null };
let cur = null;
const poiY = p => H(p.x, p.z) + (p.id === 10 ? 12 : p.id === 7 ? 10 : 4), sgY = q => H(q.x, q.z) + (q.c === 'wf' ? 7 : q.c === 'mo' ? 3.4 : q.c === 'an' ? (q.sp === 'stork' ? 3.2 : 1.8) : 2.5);
const labels = POI.map(p => { const b = document.createElement('button'); b.className = 'lbl' + ([21,22,23,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,54,58].includes(p.id) ? ' vil' : ''); b.innerHTML = `<span class="dot">${p.id}</span><span></span>`; b.lastChild.textContent = p.name; b.onclick = () => places.select(p, true); $('labels').appendChild(b); p.el = b; p.y = poiY(p); return b; });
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
 const pinG = osm.merge([[new THREE.CylinderGeometry(.06, .06, 3.2, 5).translate(0, 1.6, 0), '#f4f1e6'], [new THREE.BoxGeometry(.05, .8, 1.2).translate(0, 2.8, .62), '#ffffff'], [new THREE.SphereGeometry(.16, 6, 4).translate(0, 3.3, 0), '#f4d35e']]);
 const pinM = new THREE.InstancedMesh(pinG, new THREE.MeshLambertMaterial({ vertexColors: true }), Math.max(1, ED.length));
 ED.forEach((q, i) => { osm.M.position.set(q.x, H(q.x, q.z), q.z); osm.M.rotation.set(0, i, 0); osm.M.scale.set(1, 1, 1); osm.M.updateMatrix(); pinM.setMatrixAt(i, osm.M.matrix); pinM.setColorAt(i, C(CATC[q.c])); });
 pinM.castShadow = true; scene.add(pinM); window._edPins = pinM; }
function renderLayers(){
 if (!SG) return;
 LDATA = Object.keys(CATS).filter(c => SG.some(q => q.c === c)).map(c => ({ c, icon: icon(c), label: `${CATS[c][LI()]} (${SG.filter(q => q.c === c).length})`, on: !!st.layers[c] })).concat(HOOKS.extraLayers ? HOOKS.extraLayers() : []);
 bridge.notify();
}
renderLayers();
const VI = { alt: ['Altitude','Надморска височина','Nadmořská výška','Nadmorská výška','Höhe'], from: ['from Plovdiv centre (straight line)','от центъра на Пловдив (по права линия)','z centra Plovdivu (vzdušnou čarou)','z centra Plovdivu (vzdušnou čiarou)','vom Zentrum Plowdiws (Luftlinie)'], pistes: ['Pistes','Писти','Sjezdovky','Zjazdovky','Pisten'], lifts: ['lifts','лифта','vleků a lanovek','vlekov a lanoviek','Lifte'], trails: ['Paths & trails','Пътеки','Stezky','Chodníky','Wege'], tip: ['Tip','Съвет','Tip','Tip','Tipp'],
 dn: [['green','blue','red','black'],['зелени','сини','червени','черни'],['zelené','modré','červené','černé'],['zelené','modré','červené','čierne'],['grün','blau','rot','schwarz']] };

function visitorInfo(x, z, cat, isVil){
 const L = LI(), km = Math.hypot(x, z)/100, rows = [`<div>⛰ ${VI.alt[L]}: <b>${Math.round(H(x, z) > 0 ? H(x, z)/VEX*10 + 160 : H(x, z)*10 + 160)} m</b> · 📍 <b>${km < 10 ? km.toFixed(1) : Math.round(km)} km</b> ${VI.from[L]}</div>`];
 const rs = pamporovo && pamporovo.RESORTS ? pamporovo.RESORTS.find(r => { const D = r.R.dem; return x >= D.x0 - 20 && x <= D.x0 + (D.nx-1)*D.dx + 20 && z >= D.z0 - 20 && z <= D.z0 + (D.nz-1)*D.dx + 20; }) : null;
 if (rs && rs.stats) { const S = rs.stats, dn = VI.dn[L]; rows.push(`<div>🎿 ${VI.pistes[L]}: <b>${S.km.toFixed(1)} km</b> (${[0, 1, 2, 3].filter(i => S.by[i] > .05).map(i => dn[i] + ' ' + S.by[i].toFixed(1)).join(', ')}) · <b>${S.lifts}</b> ${VI.lifts[L]} · ${S.lo}–${S.hi} m</div><div>🥾 ${VI.trails[L]}: <b>${S.trail.toFixed(0)} km</b></div>`); }
 const tip = TIPS[rs ? 'ski' : isVil ? 'vil' : cat]; if (tip) rows.push(`<div>💡 <b>${VI.tip[L]}:</b> ${tip[L]}</div>`);
 return rows;
}
/* texts for the "Did you know?" box of a card, in the current language */
function factList(f, x, z){ const A = AREA[places.areaAt(x ?? controls.target.x, z ?? controls.target.z)]; return (f ? [f] : []).concat(A ? places.shuffle(A.f.slice()) : []).map(q => q[LI()]); }
/* the place card is drawn by React (src/ui/Card.tsx) from this object */
let CARD = null;
function showCard(c){ CARD = Object.assign({ factTitle: DYK[LI()], more: places.QL.more[LI()] + ' ›' }, c); $('card').style.display = 'block'; document.body.classList.add('card-on'); bridge.notify(); }
function selectSight(q, fly){
 cur = { sight: q };
 showCard({ name: sgLabel(q), sub: CATS[q.c][LI()] + (q.ele ? ` · ${q.ele} m` : ''), desc: q.nameEn && q.nameEn !== q.name ? q.nameEn : '',
  info: q.c === 'an' ? [] : visitorInfo(q.x, q.z, q.c, false), facts: factList(q.c === 'an' ? ANIM[q.sp].fact : CFACTS[q.c], q.x, q.z), photo: null });
 modes.markSight(q);
 if (fly) places.flyTo({ x: q.x, y: q.y, z: q.z, id: 0, sight: true });
}
let sgTick = 0;
function sightsStep(){
 if (++sgTick % 2) return;
 const W = innerWidth, Hh = innerHeight, cp = camera.position;
 for (const q of SG) {
  const on = st.layers[q.c] && !(q.c === 'an' && st.mode === 'students'); let vis = false;
  if (on) { const dx = q.x - cp.x, dz = q.z - cp.z, dy = q.y - cp.y, d2 = dx*dx + dy*dy + dz*dz;
   if (d2 < 420*420) { loop.v.set(q.x, q.y, q.z).project(camera); vis = loop.v.z < 1 && Math.abs(loop.v.x) < 1.05 && Math.abs(loop.v.y) < 1.05;
    if (vis) { const d = Math.sqrt(d2); const ef = st.era && q.c !== 'an' && modes.sightEra(q) !== st.era; q.el.style.transform = `translate(${(loop.v.x*.5+.5)*W - 11}px, ${(-loop.v.y*.5+.5)*Hh - 11}px)`; q.el.style.zIndex = String(900 - Math.round(d/2)); const lab = q.el.children[1]; if (lab) lab.style.display = d < (q.name ? 340 : 240) ? '' : 'none'; q.el.style.opacity = ef ? .2 : d > 300 ? .75 : 1; } } }
  if (q.vis !== vis) { q.el.style.display = vis ? 'flex' : 'none'; q.vis = vis; }
 }
}
modes = installModes(E);
places = installPlaces(E);
/* the first applyLang() ran before these two modules existed */
modes.renderQuests(); places.applyEra();
navigation = installNavigation(E);
pamporovo = installPamporovo(E);
chirpan = installChirpan(E);
province = installProvince(E);
tools = installTools(E);
installGround(E);
loop = installLoop(E);
installSound(E);
installTiles(E);
installShare(E);
installGames(E);
installBorders(E);
installExtras(E);
installRide(E); /* after the sound module, which starts the chain of per-frame hooks */
installPets(E);
/* ---------- every town and village can be collected by flying close to it ---------- */
{ const VT_ = ['Towns and villages visited','Посетени градове и села','Navštívená města a vesnice','Navštívené mestá a dediny','Besuchte Städte und Dörfer']; st.vil = st.vil || {}; let tk = 0, lg = -1, n0 = -1;
 const paintV = () => { const n = Object.keys(st.vil).length; lg = LI(); n0 = n; $('vilc').textContent = '🏘 ' + VT_[LI()] + ': ' + n; };
 const s4 = window._sndStep; window._sndStep = (dt) => { if (s4) s4(dt); if (lg !== LI()) paintV(); tk += dt; if (tk < 1) return; tk = 0; if (places.flight) return; const tg = controls.target, cp = camera.position; if (Math.hypot(cp.x - tg.x, cp.y - tg.y, cp.z - tg.z) > 260) return;
  let best = null, bd = 30; province.REGIONS.forEach(r => r.places.forEach(q => { if (!q[3] || q[2] === 'peak') return; const d = Math.hypot(q[0] - tg.x, q[1] - tg.z); if (d < bd) { bd = d; best = q; } })); if (!best) return; const key = best[3] + '@' + Math.round(best[0]/50) + ',' + Math.round(best[1]/50); if (st.vil[key]) return; st.vil[key] = 1; save(); paintV();
  const t = $('toast'); t.textContent = '🏘 ' + bgName(best[3], best[4]) + ' ✓ (' + Object.keys(st.vil).length + ')'; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2600); };
 paintV();
}
$('load').remove();
loop.frame();
/* The map is on screen. Now build what is not in the opening view: first the two province regions,
   one per task so the page stays responsive, then (below) the country layer with every settlement. */
const regionsReady = new Promise(done => { const next = () => { let r = null; try { r = province.buildPending(); } catch (e) { loop.showErr(e); }
  if (!r) { done(); return; }
  loop.toFlat(r.pv); [pamporovo.RLOAD, chirpan.TLOAD].forEach(L => Object.keys(L).forEach(k => { if (L[k] && L[k] !== 'loading') r.lower(k, true); }));
  if (window._lastPaint) r.paint(...window._lastPaint); r.relabel(); places.SIDX = null; setTimeout(next, 30); };
 setTimeout(next, 60); });
function addCountry(j){
 if (!j || BGC) { if (!j) window._noBG = true; return; }
 BGC = j; PATCHES.push(j.dem);
 const r = province.buildRegion(j, ['Bulgaria','България','Bulharsko','Bulharsko','Bulgarien']); loop.toFlat(r.pv);
 [pamporovo.RLOAD, chirpan.TLOAD].forEach(L => Object.keys(L).forEach(k => { if (L[k] && L[k] !== 'loading') r.lower(k, true); }));
 if (window._lastPaint) r.paint(...window._lastPaint);
 const far = (x, z) => x < -1899 || x > 879 || z < -479 || z > 2659;
 POI.forEach(p => { if (far(p.x, p.z)) p.y = poiY(p); }); SG.forEach(q => { if (far(q.x, q.z)) q.y = sgY(q); });
 horizon.visible = false; places.SIDX = null; if (window._hv) { const dy = H(controls.target.x, controls.target.z) - controls.target.y; controls.target.y += dy; camera.position.y += dy; window._hv = 0; }
 fetch('bg-villages.json').then(q => q.ok ? q.json() : null).then(V => { try { if (V) addVillages(V, r); } catch (e) { loop.showErr(e); } }).catch(() => {}).then(() => fetch(TILES + 'abroad.json')).then(q => q && q.ok ? q.json() : null).then(V => { try { if (V && V.length) addVillages(V, r); } catch (e) { loop.showErr(e); } }).catch(() => {}).then(() => fetch(TILES + 'districts.json')).then(q => q && q.ok ? q.json() : null).then(V => { try { if (V && V.length) addVillages(V, r); } catch (e) { loop.showErr(e); } }).catch(() => {});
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
 loop.toFlat(vg);
 const v3 = new THREE.Vector3(), CL = [...CH.values()]; let tk = 1;
 const hide = l => { if (l.vis) { l.el.style.display = 'none'; l.vis = false; } };
 const tick0 = RG.tick; RG.tick = (dt, et) => { tick0(dt, et); const cp = camera.position, tg = controls.target, W = innerWidth, Hh = innerHeight;
  tk += dt || .016; if (tk > .4) { tk = 0; CL.forEach(c => { const on = Math.hypot(c.cx - tg.x, c.cz - tg.z) < 7500 && cp.y < 6000; if (c.m) c.m[0].visible = c.m[1].visible = on; const lon = on && Math.hypot(c.cx - cp.x, c.cz - cp.z) < 7600; if (c.on && !lon) c.L.forEach(hide); c.on = lon; }); }
  const cand = []; CL.forEach(c => { if (!c.on) return; c.L.forEach(l => { const d = Math.hypot(l.x - cp.x, l.z - cp.z, l.y - cp.y); let vis = d < l.far; if (vis) { v3.set(l.x, l.y, l.z).project(camera); vis = v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05; } if (vis) { l.sx = (v3.x*.5+.5)*W; l.sy = (-v3.y*.5+.5)*Hh; l.d = d; cand.push(l); } else if (l.el) hide(l); }); });
  cand.sort((a, b) => (b.pr - b.d*40) - (a.pr - a.d*40)); const used = new Set(); let shown = 0;
  cand.forEach(l => { const gx = Math.floor(l.sx/120), gy = Math.floor(l.sy/22), k1 = gx + ',' + gy, k2 = (gx + (l.sx % 120 > 60 ? 1 : -1)) + ',' + gy; if (shown >= 110 || used.has(k1) || used.has(k2)) { if (l.el) hide(l); return; } used.add(k1); shown++;
   if (!l.el) { l.el = document.createElement('div'); l.el.className = 'vtx' + (l.sm ? ' sm' : ''); l.el.textContent = bgName(l.n, l.ne); $('labels').appendChild(l.el); } l.el.style.transform = `translate(${l.sx}px, ${l.sy}px) translate(-50%,-50%)`; l.el.style.fontSize = l.d > 2200 && !l.sm ? '12px' : ''; if (!l.vis) { l.el.style.display = 'block'; l.vis = true; } }); };
 const rl0 = RG.relabel; RG.relabel = () => { rl0(); CL.forEach(c => c.L.forEach(l => { if (l.el) l.el.textContent = bgName(l.n, l.ne); })); };
 places.SIDX = null; window._vilN = V.length;
}
/* everything the UI may read or call exists by now */
bridge.connect(() => ({ lang: st.lang, grade: st.grade, season: st.season, weather: st.weather, time: st.time,
  visited: Object.keys(st.visited).filter(k => st.visited[k]).sort((a, b) => a - b).join(','),
  diaryTab: st.dtab || 'p', openGroups: Object.keys(st.grp || { 0: true }).filter(k => (st.grp || { 0: true })[k]).join(','),
  card: CARD, searchPlaceholder: places.QL.search[LI()],
  quiz: HOOKS.quiz, tools: HOOKS.tools, activeTool: HOOKS.tool,
  hero: HOOKS.hv, story: HOOKS.sv, chal: HOOKS.cv, heroesGot: Object.keys(st.heroes || {}).filter(k => st.heroes[k]).join(','), chalBest: (st.chalBest || {})[st.grade || 'all'] || 0,
  diaryCollapsed: !!st.dCol, quests: QDATA, layers: LDATA, era: st.era || 0, borders: !!st.borders, bordersLabel: HOOKS.bordersLabel() }), {
 setLang(l) { st.lang = l; save(); applyLang(); },
 setGrade(g) { st.grade = g; save(); modes.applyGrade(); },
 games: HOOKS,
 askQuiz() { places.showQuiz(); },
 quizCorrect() { st.qok++; save(); modes.renderQuests(); },
 closeQuiz() { $('quiz').hidden = true; },
 toggleTool(k) { if (tools.EDU.tool === k) tools.eduClose(); else tools.openTool(k); },
 setEra(e) { st.era = e; save(); places.applyEra(); },
 toggleLayer(c) { st.layers[c] = st.layers[c] ? 0 : 1; save(); renderLayers(); },
 setBorders(on) { HOOKS.setBorders(on); },
 resetDiary() { st.visited = {}; save(); renderDiary(); },
 closeCard() { $('card').style.display = 'none'; document.body.classList.remove('card-on'); },
 flyToCard() { if (!cur) return; if (cur.go) cur.go(); else if (cur.sight) selectSight(cur.sight, true); else places.flyTo(cur); },
 search(text) { return places.runSearch(text); },
 pickHit(i) { places.goHit(i); },
 selectPlace(id) { const p = POI.find(q => q.id === id); if (p) places.select(p, true); },
 setDiaryTab(k) { st.dtab = k; save(); renderDiary(); },
 setGroupOpen(gi, open) { st.grp = open ? { [gi]: true } : Object.assign({}, st.grp, { [gi]: false }); save(); bridge.notify(); },
 flyOverview() { places.flight = { t: 0, ft: controls.target.clone(), fc: camera.position.clone(), tt: new THREE.Vector3(6150, 0, -6600), tc: new THREE.Vector3(6150, 27000, 9000), p: null, dur: 4 }; },
 toggleDiaryCollapsed() { st.dCol = $('diary').classList.toggle('col'); save(); bridge.notify(); },
 hideDiary() { document.body.classList.add('dh-off'); $('diary').classList.remove('open'); st.dHidden = true; save(); },
 setTime(t) { st.time = t; save(); conditions.light(); },
 setSeason(v) { st.season = v; save(); conditions.paint(); },
 setWeather(v) { st.weather = v; save(); conditions.paint(); },
});
BGP.then(j => regionsReady.then(() => setTimeout(() => { try { addCountry(j); } catch (e) { loop.showErr(e); } }, 100)));
}
