/* ---------- ground mode (walk / bike / drive at eye level) and guided tour ---------- */
import { EDT } from '../content/i18n';
import { bridge } from './bridge';

/** @param {import('./context').EngineContext} E engine state and functions shared between the engine's modules */
export function installGround(E) {
 const { $, ET, H, HOOKS, POI, camera, controls, edu, eduOpen, escH, flyTo, held, realElev, rotBy, trailsOpen } = E;
Object.assign(EDT, {
 walk: ['Explore','Разходка','Průzkum','Prieskum','Erkunden'], tour: ['Tour','Обиколка','Prohlídka','Prehliadka','Rundflug'],
 wfoot: ['On foot','Пеша','Pěšky','Pešo','Zu Fuß'], wbike: ['Bike','Колело','Kolo','Bicykel','Fahrrad'], wcar: ['Car','Кола','Auto','Auto','Auto'],
 whint: ['W/S or ↑/↓ to move, A/D or ←/→ to turn. You start where the map is centred.','W/S или ↑/↓ за движение, A/D или ←/→ за завой. Започваш там, където е центрирана картата.','W/S nebo ↑/↓ pohyb, A/D nebo ←/→ zatáčení. Začínáš tam, kde je mapa vystředěná.','W/S alebo ↑/↓ pohyb, A/D alebo ←/→ zatáčanie. Začínaš tam, kde je mapa vycentrovaná.','W/S oder ↑/↓ bewegen, A/D oder ←/→ drehen. Du startest in der Kartenmitte.'],
 alt: ['Altitude','Надморска височина','Nadmořská výška','Nadmorská výška','Höhe'], speed: ['Speed','Скорост','Rychlost','Rýchlosť','Tempo'],
 tstop: ['Stop tour','Спри обиколката','Ukončit prohlídku','Ukončiť prehliadku','Tour beenden'], tskip: ['Next stop','Следваща спирка','Další zastávka','Ďalšia zastávka','Nächster Halt']
});
const WALK = { on: false, x: 0, z: 0, a: 0, mode: 'wfoot', btn: {} }, WSP = { wfoot: [1.4, 1.7, 5], wbike: [5, 1.9, 18], wcar: [14, 1.6, 50] };
function walkOpen(){
 const tg = controls.target; WALK.on = true; WALK.x = tg.x; WALK.z = tg.z; WALK.a = Math.atan2(tg.z - camera.position.z, tg.x - camera.position.x); document.body.classList.add('walking'); walkRender();
}
function walkRender(){
 eduOpen(`<h3>🚶 ${ET('walk')}</h3><div class="seg" id="wmode">${['wfoot', 'wbike', 'wcar'].map(m => `<button data-m="${m}" aria-pressed="${WALK.mode === m}">${ET(m)}</button>`).join('')}</div><p class="eh">${ET('whint')}</p><div class="wpad"><span></span><button data-k="f">▲</button><span></span><button data-k="l">◀</button><button data-k="b">▼</button><button data-k="r">▶</button></div><p class="eh">${ET('alt')}: <b id="walt"></b> · ${ET('speed')}: <b>${WSP[WALK.mode][2]} km/h</b></p><div class="row"><button class="btn" id="ex">${ET('close')}</button></div>`);
 edu.querySelectorAll('#wmode button').forEach(b => b.onclick = () => { WALK.mode = b.dataset.m; walkRender(); });
 edu.querySelectorAll('.wpad button').forEach(b => { const k = b.dataset.k; b.addEventListener('pointerdown', (e) => { e.preventDefault(); WALK.btn[k] = true; }); ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, () => { WALK.btn[k] = false; })); });
 $('ex').onclick = E.eduClose;
}
function walkExit(){ if (!WALK.on) return; WALK.on = false; WALK.btn = {}; document.body.classList.remove('walking'); const y = H(WALK.x, WALK.z); controls.target.set(WALK.x + Math.cos(WALK.a)*12, H(WALK.x + Math.cos(WALK.a)*12, WALK.z + Math.sin(WALK.a)*12), WALK.z + Math.sin(WALK.a)*12); camera.position.set(WALK.x - Math.cos(WALK.a)*40, y + 35, WALK.z - Math.sin(WALK.a)*40); }
let waltT = 0;
window._walkStep = (dt) => {
 if (!WALK.on) return; const k = held, b = WALK.btn, sp = WSP[WALK.mode];
 const fwd = (k['w'] || k['arrowup'] || b.f) ? 1 : (k['s'] || k['arrowdown'] || b.b) ? -.6 : 0, turn = (k['d'] || k['arrowright'] || b.r) ? 1 : (k['a'] || k['arrowleft'] || b.l) ? -1 : 0;
 WALK.a += turn * 1.6 * dt; const nx = WALK.x + Math.cos(WALK.a)*fwd*sp[0]*dt, nz = WALK.z + Math.sin(WALK.a)*fwd*sp[0]*dt;
 if (H(nx, nz) > -.3 || H(WALK.x, WALK.z) <= -.3) { WALK.x = nx; WALK.z = nz; }
 const y = H(WALK.x, WALK.z) + sp[1] + (fwd && WALK.mode === 'wfoot' ? Math.abs(Math.sin(performance.now()*.008))*.06 : 0), ax = WALK.x + Math.cos(WALK.a)*10, az = WALK.z + Math.sin(WALK.a)*10, ay = H(ax, az) + sp[1];
 camera.position.set(WALK.x, y, WALK.z); camera.lookAt(ax, y + Math.max(-4, Math.min(4, (ay - y)*.6)), az); controls.target.set(ax, ay - sp[1], az);
 waltT += dt; if (waltT > .5) { waltT = 0; const el = $('walt'); if (el) el.textContent = realElev(H(WALK.x, WALK.z)) + ' m'; }
};
/* guided tour: flies between highlights with a caption; any click on the map stops it */
const TOUR_IDS = [2, 3, 10, 21, 73, 45, 57, 58, 61, 65, 67];
let TOURS = null;
function tourOpen(){ TOURS = { i: -1, t: 0, list: TOUR_IDS.map(id => POI.find(p => p.id === id)).filter(Boolean) }; tourNext(); }
function tourNext(){
 if (!TOURS) return; TOURS.i++; if (TOURS.i >= TOURS.list.length) { E.eduClose(); return; } const p = TOURS.list[TOURS.i]; TOURS.t = 0;
 flyTo({ x: p.x, z: p.z, y: H(p.x, p.z) + 2, sight: true });
 eduOpen(`<h3>🎬 ${escH(p.name)}</h3><div class="bar"><i style="width:${(TOURS.i + 1)/TOURS.list.length*100}%"></i></div><p class="eq">${escH(p.desc)}</p><div class="row"><button class="btn ghost" id="tn">${ET('tskip')}</button><button class="btn" id="ex">${ET('tstop')}</button></div>`);
 $('tn').onclick = tourNext; $('ex').onclick = E.eduClose;
}
window._tourStep = (dt) => { if (!TOURS) return; if (E.flight) return; TOURS.t += dt; rotBy(.12*dt); if (TOURS.t > 9) tourNext(); };
$('gl').addEventListener('pointerdown', () => { if (TOURS) E.eduClose(); });
{ const ec = E.eduClose; E.eduClose = function(){ walkExit(); TOURS = null; ec(); }; }
{ const ot = E.openTool; E.openTool = function(k){ if (k === 'walk' || k === 'tour' || k === 'trails') { E.eduClose(); E.EDU.tool = k; E.renderTools(); (k === 'walk' ? walkOpen : k === 'tour' ? tourOpen : trailsOpen)(); } else ot(k); }; }
{ const rt = E.renderTools; E.renderTools = function(){ rt(); HOOKS.tools = HOOKS.tools.concat([['walk', '🚶'], ['tour', '🎬'], ['trails', '🥾']].map(([k, icon]) => ({ k, icon, label: ET(k) }))); bridge.notify(); }; }
E.renderTools();
window.WALKON = () => WALK.on;
}
