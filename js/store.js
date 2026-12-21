// Datos guardados en el navegador de cada jugador.
const KEY = 'paila-v1';
const DEF = () => ({
  prefs: { mus: true, sfx: true, vib: true, season: 'auto' },
  best: 0,
  stats: { games: 0, miss: 0, merges: 0, time: 0, menus: [] },
  tops: {},                    // mejor nivel alcanzado por menú
  daily: {},                   // AAAAMMDD -> { s, top, menu }
  streak: { n: 0, last: 0, max: 0 },
  skin: 'greda', menu: 'fonda', tut: false,
  unlock: 1,                   // recetas abiertas (versión anterior)
  lv: null,                    // último nivel abierto (0..29)
  lst: {},                     // estrellas por nivel
  hist: [],                    // mejores 10 partidas
  outfit: 'aprendiz',          // traje del pudú que eligió el jugador (js/outfits.js)
  wseen: ['aprendiz'],         // trajes cuyo aviso de desbloqueo ya se mostró
  wlook: ['aprendiz'],         // trajes ya vistos en el armario (los demás llevan «¡Nuevo!»)
  pet: {},                     // modo mascota «Tu pudú» (js/pet.js): la del personaje elegido
  sp: 'pudu', pets: {},        // personaje elegido (pudu | mono) y la mascota del que está esperando (js/mono.js)
  ord: 0,                      // semilla del orden de recetas de este jugador (0 = aún sin sortear)
  curve: 0,                    // versión de la curva de dificultad (al cambiarla se parte desde el 1-1 una vez)
});
// Reinicio general: cuando cambia RESET, cada jugador parte de cero UNA vez (ve la escena inicial, las instrucciones y el nivel 1).
const RESET = '1';
try { if (localStorage.getItem('paila-reset') !== RESET) { Object.keys(localStorage).filter(k => k.startsWith('paila')).forEach(k => localStorage.removeItem(k)); localStorage.setItem('paila-reset', RESET); } } catch (e) { }
export const D = load();
function load() {
  const d = DEF();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (raw) for (const k in d) if (k in raw) d[k] = (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k])) ? { ...d[k], ...raw[k] } : raw[k];
    else { // migración de la versión anterior
      d.best = +localStorage.getItem('paila-best') || 0;
      const s = JSON.parse(localStorage.getItem('paila-stats') || 'null'); if (s) { d.stats.games = s.games | 0; d.stats.miss = s.miss | 0; }
      const p = JSON.parse(localStorage.getItem('paila-prefs') || 'null'); if (p) Object.assign(d.prefs, p);
    }
  } catch (e) { }
  return d;
}
let frozen = false; export const freeze = () => { frozen = true; };
export function save() { if (frozen) return; try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { } }
export function wipe() { const d = DEF(); for (const k in D) delete D[k]; Object.assign(D, d);
  /* también las marcas guardadas aparte (escena inicial, instrucciones, consejos): así se vuelve a ver todo como la primera vez */
  try { Object.keys(localStorage).filter(k => k.startsWith('paila') && k !== KEY && k !== 'paila-reset').forEach(k => localStorage.removeItem(k)); } catch (e) { }
  save(); }
export const maxTop = () => Math.max(-1, ...Object.values(D.tops));
export function statOf(k) {
  if (k === 'streak') return D.streak.max; if (k === 'top') return maxTop(); if (k === 'menus') return D.stats.menus.length;
  if (k === 'best') return D.best; return D.stats[k] || 0;
}
