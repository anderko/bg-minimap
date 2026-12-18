/* ---------- ride mode: an e-scooter or a snowmobile seen from behind, with a star hunt against the clock ---------- */
import { EDT } from '../content/i18n';
import { bridge } from './bridge';
import { THREE } from './three.js';

// [en, bg, cs, sk, de]
const T = {
  ride: ['Ride', 'Каране', 'Jízda', 'Jazda', 'Fahren'],
  scooter: ['E-scooter', 'Тротинетка', 'Koloběžka', 'Kolobežka', 'E-Scooter'],
  snow: ['Snowmobile', 'Моторна шейна', 'Sněžný skútr', 'Snežný skúter', 'Schneemobil'],
  hint: ['W or ↑ go, S or ↓ brake, A/D or ←/→ steer, Space hop. You start where the map is centred.', 'W или ↑ газ, S или ↓ спирачка, A/D или ←/→ завой, интервал – подскок. Започваш там, където е центрирана картата.', 'W nebo ↑ plyn, S nebo ↓ brzda, A/D nebo ←/→ zatáčení, mezerník skok. Začínáš tam, kde je mapa vystředěná.', 'W alebo ↑ plyn, S alebo ↓ brzda, A/D alebo ←/→ zatáčanie, medzerník skok. Začínaš tam, kde je mapa vycentrovaná.', 'W oder ↑ Gas, S oder ↓ Bremse, A/D oder ←/→ lenken, Leertaste hüpfen. Du startest in der Kartenmitte.'],
  hunt: ['Star hunt', 'Лов на звезди', 'Lov hvězd', 'Lov hviezd', 'Sternenjagd'],
  stars: ['Stars', 'Звезди', 'Hvězdy', 'Hviezdy', 'Sterne'], time: ['Time', 'Време', 'Čas', 'Čas', 'Zeit'], best: ['Best', 'Рекорд', 'Rekord', 'Rekord', 'Rekord'],
  done: ['All stars collected in', 'Всички звезди са събрани за', 'Všechny hvězdy sebrány za', 'Všetky hviezdy pozbierané za', 'Alle Sterne gesammelt in'],
  speed: ['Speed', 'Скорост', 'Rychlost', 'Rýchlosť', 'Tempo'],
};
// top speed (map units per second), acceleration, how well it climbs (1 = slopes do not matter), shown top speed in km/h
const VEH = { scooter: { max: 7, acc: 6, climb: .35, kmh: 25 }, snow: { max: 16, acc: 10, climb: 1, kmh: 60 } };
const STARS = 10;

function model(kind) {
  const g = new THREE.Group(), mat = (c) => new THREE.MeshLambertMaterial({ color: c });
  const box = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); g.add(m); return m; };
  const wheel = (x, r) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, .06, 12), mat('#1d1d1d')); m.rotation.x = Math.PI / 2; m.position.set(x, r, 0); g.add(m); };
  if (kind === 'snow') { box(1.5, .28, .5, '#d7263d', 0, .32, 0); box(.5, .25, .44, '#1d1d1d', -.35, .58, 0); box(.9, .08, .12, '#222', .35, .08, .22); box(.9, .08, .12, '#222', .35, .08, -.22); box(.7, .16, .4, '#333', -.45, .1, 0); box(.06, .3, .5, '#222', .45, .62, 0); }
  else { box(1.0, .06, .22, '#2b2f36', 0, .16, 0); wheel(.5, .13); wheel(-.5, .13); box(.06, .85, .06, '#9aa3ad', .46, .58, 0); box(.06, .06, .5, '#1d1d1d', .46, 1.0, 0); }
  // the rider: legs, body, arms, head and helmet
  const by = kind === 'snow' ? .72 : .2, bx = kind === 'snow' ? -.3 : -.1;
  box(.16, .55, .26, '#27364a', bx, by + .28, 0); box(.2, .5, .34, '#f2a81d', bx + .03, by + .8, 0); box(.42, .08, .08, '#f2a81d', bx + .26, by + .86, .16); box(.42, .08, .08, '#f2a81d', bx + .26, by + .86, -.16);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.14, 12, 10), mat('#e8b796')); head.position.set(bx + .05, by + 1.2, 0); g.add(head);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 10, 0, Math.PI * 2, 0, Math.PI / 1.8), mat('#17bf63')); helmet.position.copy(head.position); g.add(helmet);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

/** @param {import('./context').EngineContext} E engine state and functions shared between the engine's modules */
export function installRide(E) {
  const { $, H, HOOKS, camera, controls, scene, st } = E;
  const L = () => E.LI();
  Object.assign(EDT, { ride: T.ride });
  st.rideBest = st.rideBest || {};
  const R = { on: false, kind: 'scooter', x: 0, z: 0, a: 0, v: 0, hop: 0, vy: 0, lean: 0, btn: {}, mesh: null, stars: [], got: 0, t: 0, hunting: false };
  const starGeo = new THREE.OctahedronGeometry(.9), starMat = new THREE.MeshBasicMaterial({ color: '#ffd23f' });
  const dry = (x, z) => H(x, z) > -.3;

  const setKind = (k) => { R.kind = k; if (R.mesh) scene.remove(R.mesh); R.mesh = model(k); R.mesh.scale.setScalar(1.6); scene.add(R.mesh); R.v = Math.min(R.v, VEH[k].max); };
  const clearStars = () => { R.stars.forEach((s) => scene.remove(s)); R.stars = []; R.hunting = false; };
  const startHunt = () => { clearStars(); R.got = 0; R.t = 0; R.hunting = true;
    for (let i = 0, tries = 0; i < STARS && tries < 400; tries++) { const a = Math.random() * 6.283, d = 25 + Math.random() * 110, x = R.x + Math.cos(a) * d, z = R.z + Math.sin(a) * d; if (!dry(x, z)) continue;
      const s = new THREE.Mesh(starGeo, starMat); s.position.set(x, H(x, z) + 2.2, z); scene.add(s); R.stars.push(s); i++; }
    render(); };
  const finish = () => { R.hunting = false; const sec = Math.round(R.t * 10) / 10, k = R.kind; if (!st.rideBest[k] || sec < st.rideBest[k]) { st.rideBest[k] = sec; E.save(); }
    const t = $('toast'); t.textContent = `🏁 ${T.done[L()]} ${sec} s`; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3500); render(); };

  function render() {
    const best = st.rideBest[R.kind];
    E.eduOpen(`<h3>🛴 ${T.ride[L()]}</h3><div class="seg" id="rkind">${['scooter', 'snow'].map((k) => `<button data-m="${k}" aria-pressed="${R.kind === k}">${T[k][L()]}</button>`).join('')}</div><p class="eh">${T.hint[L()]}</p>
<div class="wpad"><button data-k="j">⤒</button><button data-k="f">▲</button><span></span><button data-k="l">◀</button><button data-k="b">▼</button><button data-k="r">▶</button></div>
<p class="eh">${T.speed[L()]}: <b id="rspd">0</b> km/h · ${T.stars[L()]}: <b id="rstar">${R.hunting ? R.got + '/' + R.stars.length : '–'}</b> · ${T.time[L()]}: <b id="rtime">${R.hunting ? '0.0' : '–'}</b>${best ? ` · ${T.best[L()]}: <b>${best} s</b>` : ''}</p>
<div class="row"><button class="btn" id="rhunt">⭐ ${T.hunt[L()]}</button><button class="btn ghost" id="ex">${E.ET('close')}</button></div>`);
    E.edu.querySelectorAll('#rkind button').forEach((b) => { b.onclick = () => { setKind(b.dataset.m); render(); }; });
    E.edu.querySelectorAll('.wpad button').forEach((b) => { const k = b.dataset.k; b.addEventListener('pointerdown', (e) => { e.preventDefault(); R.btn[k] = true; }); ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => b.addEventListener(ev, () => { R.btn[k] = false; })); });
    $('rhunt').onclick = startHunt; $('ex').onclick = E.eduClose;
  }

  function open() { E.flight = null; /* a flight in progress would keep moving the camera */ const tg = controls.target; R.on = true; R.x = tg.x; R.z = tg.z; R.v = 0; R.hop = 0; R.vy = 0; R.a = Math.atan2(tg.z - camera.position.z, tg.x - camera.position.x); document.body.classList.add('walking'); setKind(R.kind); render(); }
  function exit() { if (!R.on) return; R.on = false; R.btn = {}; clearStars(); if (R.mesh) { scene.remove(R.mesh); R.mesh = null; } document.body.classList.remove('walking');
    const y = H(R.x, R.z); controls.target.set(R.x, y, R.z); camera.position.set(R.x - Math.cos(R.a) * 40, y + 35, R.z - Math.sin(R.a) * 40); }

  let hud = 0; const want = new THREE.Vector3();
  const s0 = window._sndStep; window._sndStep = (dt) => { if (s0) s0(dt); if (!R.on) return; const k = E.held, b = R.btn, V = VEH[R.kind]; dt = Math.min(dt, .05);
    const gas = (k.w || k.arrowup || b.f) ? 1 : 0, brake = (k.s || k.arrowdown || b.b) ? 1 : 0, turn = (k.d || k.arrowright || b.r) ? 1 : (k.a || k.arrowleft || b.l) ? -1 : 0;
    // slope ahead slows a scooter uphill and speeds it downhill; a snowmobile does not care
    const ahead = H(R.x + Math.cos(R.a) * 2, R.z + Math.sin(R.a) * 2) - H(R.x, R.z), top = V.max * Math.max(.35, Math.min(1.3, 1 - ahead * (1 - V.climb) * .9));
    if (gas) R.v = Math.min(top, R.v + V.acc * dt); else if (brake) R.v = Math.max(-V.max * .3, R.v - V.acc * 1.6 * dt); else R.v *= Math.max(0, 1 - 1.2 * dt); if (R.v > top) R.v = Math.max(top, R.v - V.acc * dt);
    R.a += turn * (1.1 + 1.2 * (1 - Math.abs(R.v) / V.max)) * dt * (R.v < -.2 ? -1 : Math.min(1, Math.abs(R.v) / 1.5)); R.lean += (turn * Math.min(1, Math.abs(R.v) / V.max) * .35 - R.lean) * Math.min(1, 8 * dt);
    const nx = R.x + Math.cos(R.a) * R.v * dt, nz = R.z + Math.sin(R.a) * R.v * dt; if (dry(nx, nz) || !dry(R.x, R.z)) { R.x = nx; R.z = nz; } else R.v = 0;
    if ((k[' '] || b.j) && R.hop === 0) R.vy = 7; if (R.vy || R.hop) { R.hop = Math.max(0, R.hop + R.vy * dt); R.vy = R.hop > 0 ? R.vy - 22 * dt : 0; }
    const gy = H(R.x, R.z), m = R.mesh; m.position.set(R.x, gy + R.hop, R.z); m.rotation.set(0, -R.a, 0); m.rotateX(R.lean); m.rotateZ(Math.atan2(ahead, 2) * .8);
    // chase camera: behind and above, never under the ground
    const dist = 7 + Math.abs(R.v) * .25; want.set(R.x - Math.cos(R.a) * dist, gy + 3.2 + R.hop * .5, R.z - Math.sin(R.a) * dist); want.y = Math.max(want.y, H(want.x, want.z) + 1.2);
    camera.position.lerp(want, 1 - Math.exp(-5 * dt)); const lx = R.x + Math.cos(R.a) * 6, lz = R.z + Math.sin(R.a) * 6; camera.lookAt(lx, gy + 1.6, lz); controls.target.set(lx, H(lx, lz), lz);
    if (R.hunting) { R.t += dt; for (let i = R.stars.length - 1; i >= 0; i--) { const s = R.stars[i]; s.rotation.y += 3 * dt; if (Math.hypot(s.position.x - R.x, s.position.z - R.z) < 3.2) { scene.remove(s); R.stars.splice(i, 1); R.got++; } } if (!R.stars.length) finish(); }
    hud += dt; if (hud > .2) { hud = 0; const a = $('rspd'), c = $('rstar'), d = $('rtime'); if (a) a.textContent = String(Math.round(Math.abs(R.v) / V.max * V.kmh)); if (c && R.hunting) c.textContent = R.got + '/' + (R.got + R.stars.length); if (d && R.hunting) d.textContent = R.t.toFixed(1); } };

  { const w0 = window.WALKON; window.WALKON = () => R.on || (w0 ? w0() : false); }
  { const ec = E.eduClose; E.eduClose = function () { exit(); ec(); }; }
  { const ot = E.openTool; E.openTool = function (k) { if (k === 'ride') { E.eduClose(); E.EDU.tool = k; E.renderTools(); open(); } else ot(k); }; }
  { const rt = E.renderTools; E.renderTools = function () { rt(); HOOKS.tools = HOOKS.tools.concat([{ k: 'ride', icon: '🛴', label: T.ride[L()] }]); bridge.notify(); }; }
  E.renderTools();
}
