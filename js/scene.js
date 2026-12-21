// Motor de escenarios de fondo: una capa estática en caché y una capa viva que se redibuja ~30 veces por segundo.
import { SCENES_A, THIEVES_A } from './scenesA.js';
import { SCENES_B, THIEVES_B } from './scenesB.js';
import { paintAmbient } from './ambient.js';

export const SCENES = { ...SCENES_A, ...SCENES_B };
export const THIEVES = { ...THIEVES_A, ...THIEVES_B };
// cocinas del mundo: cada escena en su archivo; si una no carga, esa receta usa el fondo por defecto
for (const r of await Promise.allSettled(['arabe', 'china', 'japon', 'alien', 'infierno', 'zombi'].map(id => import(`./scenes/${id}.js`).then(m => [id, m[id]])))) if (r.status === 'fulfilled' && r.value[1]) SCENES[r.value[0]] = r.value[1];

const cv = document.getElementById('bgc'), c = cv.getContext('2d');
let id = 'fonda', key = '', cache = null, dpr = 1, lastT = -1;
export function setScene(s) { if (SCENES[s] && s !== id) { id = s; key = ''; } }
export function sceneId() { return id; }

const COARSE = matchMedia('(pointer: coarse)');
export function renderBg(t, o, force) {
  if (!force && t - lastT < (o.lv ? 1 / 20 : 1 / 30)) return; const dt = Math.min(.1, Math.max(0, t - lastT)); lastT = t;
  const w = innerWidth, h = innerHeight, d = o.lv ? .36 : Math.min(COARSE.matches ? 1 : 1.5, devicePixelRatio || 1), sc = SCENES[id];
  if (!sc) return;
  const k = [id, w, h, d, o.dark, o.season.id].join();
  if (k !== key) {
    dpr = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d);
    cache = document.createElement('canvas'); cache.width = cv.width; cache.height = cv.height;
    const cc = cache.getContext('2d'); cc.scale(d, d);
    try { sc.paintStatic(cc, w, h, o); } catch (e) { console.error('escenario', id, e); }
    key = k;
  }
  const q = o.fx.quake || 0, sx = q ? (Math.random() - .5) * q * 14 : 0, sy = q ? (Math.random() - .5) * q * 8 : 0;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
  c.drawImage(cache, sx * dpr, sy * dpr);
  c.setTransform(dpr, 0, 0, dpr, sx * dpr, sy * dpr);
  try { sc.paintLive(c, w, h, t, o); } catch (e) { }
  try { paintAmbient(c, w, h, t, dt, o.lv); } catch (e) { }
  if (o.lv) {   // jugando: fondo profundo y contrastado (tinte multiplicado + viñeta), las luces siguen brillando y los personajes resaltan
    const W2 = cv.width, H2 = cv.height; c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = 'multiply'; const g = c.createLinearGradient(0, 0, 0, H2); g.addColorStop(0, '#5a4a8a'); g.addColorStop(.55, '#3a2a5a'); g.addColorStop(1, '#1a1024'); c.fillStyle = g; c.fillRect(0, 0, W2, H2);
    c.globalCompositeOperation = 'source-over'; const v = c.createRadialGradient(W2 / 2, H2 * .45, Math.min(W2, H2) * .25, W2 / 2, H2 * .45, Math.max(W2, H2) * .75); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.7)'); c.fillStyle = v; c.fillRect(0, 0, W2, H2);
  }   // jugando: fondo oscuro y borroso (baja resolución = desenfoque gratis), lo importante resalta
}
