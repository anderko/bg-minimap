/* ---------- shareable view: the address carries position, zoom, direction, season, time and weather ---------- */


/** @param {import('./context').EngineContext} E engine state and functions shared between the engine's modules */
export function installShare(E) {
 const { $, H, LI, SEASONS, WEATHER, applyLang, camera, controls, light, paint, st } = E;
{ const SL = { copied: ['Link to this view copied','Връзката към този изглед е копирана','Odkaz na tento pohled zkopírován','Odkaz na tento pohľad skopírovaný','Link zu dieser Ansicht kopiert'], share: ['Share this view','Сподели този изглед','Sdílet tento pohled','Zdieľať tento pohľad','Diese Ansicht teilen'] };
 const BASE = location.origin + location.pathname; // wherever the app is served from
 const viewHash = () => { const t = controls.target, c = camera.position, dx = c.x - t.x, dy = c.y - t.y, dz = c.z - t.z, d = Math.hypot(dx, dy, dz) || 1; return '#' + [(42.142 - t.z/11132).toFixed(5), (24.749 + t.x/8257).toFixed(5), Math.round(d*10), Math.round(Math.atan2(dx, dz)*180/Math.PI), Math.round(Math.acos(Math.max(-1, Math.min(1, dy/d)))*180/Math.PI), st.season, st.time, st.weather].join(','); };
 const applyHash = () => { const p = decodeURIComponent(location.hash.slice(1)).split(','); if (p.length < 5) return false; const lat = +p[0], lon = +p[1], d = Math.max(12, Math.min(34000, +p[2]/10)), az = +p[3]*Math.PI/180, po = Math.max(.05, Math.min(1.42, +p[4]*Math.PI/180)); if (![lat, lon, d, az, po].every(isFinite) || lat < 41 || lat > 44.5 || lon < 22 || lon > 29) return false;
  const x = (lon - 24.749)*8257, z = (42.142 - lat)*11132, y = H(x, z); controls.target.set(x, y, z); camera.position.set(x + d*Math.sin(po)*Math.sin(az), y + d*Math.cos(po), z + d*Math.sin(po)*Math.cos(az)); controls.update(); E.flight = null; if (!E.BGC) window._hv = 1;
  if (SEASONS.includes(p[5])) st.season = p[5]; if (isFinite(+p[6]) && p[6] !== undefined && p[6] !== '') st.time = Math.max(0, Math.min(24, +p[6])); if (WEATHER.includes(p[7])) st.weather = p[7];
  try { applyLang(); paint(); light(); } catch (e) {} return true; };
 try { if (location.hash.length > 8) applyHash(); } catch (e) {}
 addEventListener('hashchange', () => { try { if (location.hash !== last) applyHash(); } catch (e) {} });
 let last = '', tk = 0; const step0 = window._liveStep; window._liveStep = (dt) => { if (step0) step0(dt); tk += dt; if (tk < 1.2 || E.flight) return; tk = 0; const h = viewHash(); if (h !== last) { last = h; try { history.replaceState(null, '', h); } catch (e) {} } };
 const sh = $('shr'); sh.title = SL.share[LI()]; sh.onclick = async () => { const url = BASE + viewHash(), t = $('toast'), done = (m) => { t.textContent = m; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 3500); };
  try { if (navigator.share && /Mobi|Android|iPhone|iPad/.test(navigator.userAgent)) { await navigator.share({ title: document.title, url }); return; } } catch (e) {}
  try { await navigator.clipboard.writeText(url); done(SL.copied[LI()]); } catch (e) { const i = document.createElement('input'); i.value = url; i.style.cssText = 'position:fixed;left:10px;right:10px;bottom:10px;z-index:99999;padding:10px;font-size:14px'; document.body.appendChild(i); i.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e2) {} if (ok) { i.remove(); done(SL.copied[LI()]); } else { done(url); setTimeout(() => i.remove(), 15000); } } };
}

}
