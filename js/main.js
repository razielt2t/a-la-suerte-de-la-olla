// Paila criolla: flujo del juego, pantallas y dibujo.
import { VERSION, W, H, LINE, SPAWN, R, SC, CHI, SKINS, SEASONS, seasonFor, DANGER_TIME, DROP_COOLDOWN, SPAWN_MAX, G } from './config.js'; import { spDef } from './especies.js';
import { hash, dayKey, prevKey, fmtKey, dayIndex } from './rng.js';
import { D, save, wipe, statOf } from './store.js';
import { star, panuelo } from './draw.js';
import { MENUS } from './foods.js';
import { MENUS2 } from './foods2.js';
import { buildSprites, drawPiece, drawShadow } from './sprites.js';
import * as AU from './audio.js';
// Alto de pantalla congelado: en la app del celular la barra de arriba aparece y se esconde y cambia el alto visible;
// si la olla siguiera ese alto, se reajustaría a cada rato. Solo se recalcula al girar el teléfono o cambiar el ancho.
{ let w0 = 0, land = null; const fixVh = () => { const l = innerWidth > innerHeight; if (Math.abs(innerWidth - w0) > 40 || l !== land) { w0 = innerWidth; land = l; document.documentElement.style.setProperty('--vh0', innerHeight + 'px'); } }; fixVh(); addEventListener('resize', fixVh); addEventListener('orientationchange', () => setTimeout(() => { w0 = 0; fixVh(); }, 300)); }
const { aInit, setOn, suspend, musStart, musStop, SFX } = AU;
const sfx = (k, ...a) => { if (k === 'voice' && a[0] !== 'chef' && D.sp !== 'pudu') a[0] = D.sp; try { (SFX[k] || SFX.combo)(...a); } catch (e) { } };
import { buildDecor } from './decor.js';
import { step, rad } from './physics.js';
import { mkMission, mProg, mGoal } from './missions.js';
import { makeCode, readCode, applyCode } from './progreso.js';
import { installUI } from './instalar.js';
import { appShell } from './actualizar.js';
import { parseReto, linkFor, shareText, buildImage, shareImage } from './share.js';
import { rewarded } from './ads.js';
import { track } from './analytics.js';
import { drawAct, EXTRA } from './actions.js';
import { OUTFITS, progress as wProg } from './outfits.js';

let R3 = null, BG = null; // motor 3D y escenarios: si no cargan, el juego sigue en 2D con el fondo fijo
try { R3 = await import('./three3d.js'); } catch (e) { console.warn('3D no disponible', e); }
if (R3) document.body.classList.add('d3');
try { BG = await import('./scene.js'); document.body.classList.add('scenes'); } catch (e) { console.warn('escenarios no disponibles', e); }
// Con el motor 3D, los menús son las recetas (en el orden del recetario); sin él, los menús 2D de antes.
const ALL = R3 && R3.RECIPES.length
  ? (Object.assign(EXTRA, R3.ICONS), R3.IDS.filter(R3.has).map(id => { const r = R3.RECIPES.find(x => x.id === id); return { id, name: r.name, scene: r.scene, items: r.models.map(md => ({ n: md.n, p: md.p, f: md.f, act: md.act })) }; }))
  : [...MENUS, ...MENUS2];
// Orden del recetario propio de cada jugador: la fonda siempre primero, el resto sorteado, y los menús de fantasía
// repartidos uno por tercio (el primero aparece entre la 3.ª y la 6.ª receta) para que no se amontonen ni queden al final.
{ const FANT = ['alien', 'infierno', 'zombi'];
  if (!D.ord) { D.ord = 1 + Math.floor(Math.random() * 2147483646); try { save(); } catch (e) { } }
  let z = D.ord; const rnd = () => (z = (z * 48271) % 2147483647) / 2147483647, mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const first = ALL.filter(m => m.id === 'fonda'), fan = mix(ALL.filter(m => FANT.includes(m.id))), rest = mix(ALL.filter(m => m.id !== 'fonda' && !FANT.includes(m.id)));
  const out = [...first, ...rest], n = out.length + fan.length;
  fan.forEach((m, k) => { const lo = Math.max(2 + k, Math.round(n * k / fan.length) + 2), hi = Math.max(lo, Math.round(n * (k + 1) / fan.length) - 1); out.splice(Math.min(out.length, lo + Math.floor(rnd() * (hi - lo + 1))), 0, m); });
  if (out.length === ALL.length) ALL.splice(0, ALL.length, ...out); }
// Recetario: cada receta es una etapa que suma una mecánica nueva y sube la presión.
const MECH = [[1, 'patience', 'Hora punta'], [2, 'burn', 'La comida se quema'], [3, 'thief', 'Llegan ladrones'], [4, 'quake', 'Temblores'], [5, 'wind', 'Ventoleras'], [6, 'clock', 'Chef exigente'], [7, 'gold', 'Comida dorada'], [8, 'vip', 'Clientes VIP'], [9, 'chili', 'Ají del chef']];
function rulesFor(id) {
  const i = Math.max(0, ALL.findIndex(m => m.id === id)), r = { i, goal: Math.min(8, 6 + Math.floor(i / 3)), rise: 1.6 + i * .3 };
  for (const [k, f] of MECH) r[f] = i >= k; r.clock = i >= 6 ? 240 : 0; return r;
}
const unlocked = () => Math.max(1, Math.min(ALL.length, Math.floor(lvOpen() / 3) + 1));
// Niveles: 3 por receta. Cada nivel es un turno contra reloj: haz el máximo puntaje antes de que suene la campana.
// El caldo sube solo; las comandas del chef dan puntos extra. Bronce para pasar, plata y oro para lucirse.
const DUR = [60, 75, 90], TH = [[2000, 3200, 4400], [2600, 4000, 5400], [3000, 4600, 6200]];
const LVK = { rise: 13, drain: .4, serve: 1.6 }, POOL = [[5, 6], [5, 6, 7], [5, 6, 7]], TT = { 3: 14, 4: 18, 5: 22, 6: 34, 7: 55 }, GAP = [3, 7];
if (D.curve !== 2) { D.curve = 2; D.lv = 0; D.lst = {}; D.unlock = 1; try { save(); } catch (e) { } }   // curva nueva: se parte de nuevo desde el 1-1
function lvOpen() { if (D.lv == null) D.lv = Math.max(0, ((D.unlock || 1) - 1) * 3); return Math.min(ALL.length * 3 - 1, D.lv); }
// Curva de dificultad: los 6 primeros niveles son "sirve N platos" (lo logras y es oro al tiro);
// desde el 7.º son de puntos, con metas que parten bajas y suben despacio hasta el último nivel.
const GOAL_LV = [[[1, 3, 5], [5]], [[1, 3, 6], [5]], [[1, 4, 7], [5, 6]], [[1, 3, 6], [5]], [[2, 4, 6], [5]], [[2, 3, 5], [5, 6]]];   // al principio el primer plato ya es bronce   // [platos para bronce/plata/oro en un minuto, comidas que pide]
function levelOf(idx) {
  const i = Math.floor(idx / 3), k = idx % 3, G = GOAL_LV[idx];
  if (G) return { idx, i, k, menu: ALL[i].id, dur: 60, goal: 1, med: G[0], pool: G[1], t: G[1][G[1].length - 1], max: 1, tk: 1.6, easy: 1 };
  const n = ALL.length * 3, u = Math.min(1, (idx - GOAL_LV.length) / Math.max(1, n - GOAL_LV.length - 1)), pool = POOL[k], f = .3 + .55 * u;
  return { idx, i, k, menu: ALL[i].id, dur: DUR[k], med: TH[k].map(v => Math.round(v * f / 10) * 10), pool, t: pool[pool.length - 1], max: 1, tk: (1.35 - .5 * u), easy: Math.max(0, 1 - u * 3) };
}
const pv = (s = S) => s.L?.goal ? (s.got || 0) : s.score;   // lo que llena las medallas: platos servidos o puntos
const lvName = L => `${L.i + 1}-${L.k + 1}`;
const art = (t, un) => (items[t].f ?? /a$/.test(items[t].n)) ? (un ? 'una' : 'la') : (un ? 'un' : 'el');
const MEDAL = ['', 'bronce', 'plata', 'oro'], MCOL = ['', '#cd7f32', '#c9d1db', '#f2c230'];
const medalOf = (L, sc) => sc >= L.med[2] ? 3 : sc >= L.med[1] ? 2 : sc >= L.med[0] ? 1 : 0;
const MEDAL_SVG = (k, off) => `<svg viewBox="0 0 40 48" class="medal${off ? ' off' : ''}"><path d="M10 0h8l4 14-8 4zM30 0h-8l-4 14 8 4z" fill="${off ? 'rgba(0,0,0,.2)' : (k === 3 ? '#d52b1e' : k === 2 ? '#1d3f8f' : '#2f7d32')}"/><circle cx="20" cy="30" r="15" fill="${off ? 'rgba(0,0,0,.18)' : MCOL[k]}" stroke="${off ? 'none' : 'rgba(0,0,0,.25)'}" stroke-width="2"/><circle cx="20" cy="30" r="10" fill="none" stroke="${off ? 'none' : 'rgba(255,255,255,.55)'}" stroke-width="2"/>${[...Array(k)].map((_, i) => `<path transform="translate(${20 + (i - (k - 1) / 2) * 8.5} ${k === 3 && i === 1 ? 28 : 31}) scale(${k === 1 ? .62 : .42})" d="M0-9 2.6-3 9-2.8 4-1.2 5.6 6.5 0 2.8-5.6 6.5-4-1.2-9-2.8-2.6-3z" fill="${off ? 'rgba(0,0,0,.22)' : 'rgba(255,255,255,.9)'}" stroke="${off ? 'none' : 'rgba(0,0,0,.35)'}" stroke-width="1.6"/>`).join('')}</svg>`;   // estrellitas en vez de número: 1, 2, 3 se leía como "primer lugar"
// Chef títere: frases cortas, a la chilena.
const CHEF_L = {
  start: ['¡Ya po, a cocinar!', '¡Hora peak!', '¡Vamos que se puede!', '¡Prendan los fuegos!'],
  order: ['¡Marchando: %!', '¡Me piden %!', '¡Sale %, rapidito!', '¡Mesa nueve: %!'],
  serve: ['¡Eso, cabro!', '¡Bacán!', '¡Impeque!', '¡Así se hace!', '¡Qué rico!', '¡Al toque!'],
  combo: ['¡Combo!', '¡Está que arde!', '¡Imparable!', '¡Buena, buena!'],
  fever: ['¡FIEBRE DE COCINA!', '¡Esto es una fiesta!'],
  lost: ['¡Se enfrió, oh!', '¡Mi cliente se fue!', '¡No me hagai esto!'],
  danger: ['¡Ojo que se rebalsa!', '¡Cuidado con la línea!', '¡Junta, junta!'],
  ten: ['¡Diez segundos!', '¡Se acaba el turno!'],
  scold: ['¡Más rápido, cabro!', '¡Ni al bronce así!', '¡Faltan % puntos!', '¡Despierta!', '¡¿Qué es esto?!', '¡Mi abuela es más rápida!'],
  praise: ['¡Vas volando!', '¡Así me gusta!', '¡Esto huele a oro!'],
  heat: ['¡Subo el fuego!', '¡Más presión!', '¡Ahora se pone bueno!'],
};
const menuById = id => ALL.find(m => m.id === id) || ALL[0];
const $ = id => document.getElementById(id);
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cv = $('c'), ctx = cv.getContext('2d');
/* capas de la paila: abajo (sombras y brillos), la comida 3D directa del motor, y encima el lienzo de siempre.
   Antes la imagen 3D se copiaba al lienzo 2D cada cuadro, y esa copia hacía esperar al teléfono */
let cvU = null, ctxU = null, cv3 = null, lastLive = null, LAYERS = true;
/* el motor 3D también sirve para fotos (tablero para compartir, comidas): después se vuelve a dejar la paila como estaba */
const relive = () => { if (lastLive && R3) try { R3.render(...lastLive); } catch (e) { } };
function layersOn() {
  if (cvU || !R3?.glCanvas) return;
  cvU = document.createElement('canvas'); cvU.id = 'cU'; ctxU = cvU.getContext('2d'); cv3 = R3.glCanvas; cv3.id = 'c3';
  for (const e of [cvU, cv3]) e.setAttribute('aria-hidden', 'true');
  cv.before(cvU, cv3);
}
const STAR_SVG = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#0039a6"/><path d="M12 4l2.4 5.2 5.6.6-4.2 3.8 1.2 5.6L12 16.4 7 19.2l1.2-5.6L4 9.8l5.6-.6z" fill="#fff"/></svg>';
const AJI_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 7c1-3 5-4 7-1" stroke="#2f7d32" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M10 7c-5 6-4 16 6 22 2 1 4-1 2-3-5-6-4-12-1-17 1-2-5-4-7-2z" fill="#d52b1e"/><path d="M11.5 10c-2 4-1.5 9 1.5 13" stroke="#ff8a7a" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
const today = dayKey();
// Mientras no estén todos los menús en 3D, el desafío del día rota solo entre los que ya lo están.
const DAILY = R3 && ALL.some(m => R3.has(m.id)) ? ALL.filter(m => R3.has(m.id)) : ALL;
const dailyMenu = DAILY[((dayIndex(today) % DAILY.length) + DAILY.length) % DAILY.length].id;

/* ---------- temporada, menús y sprites ---------- */
let season, cache = {}, items, SPR, URLS;
function spritesFor(id) { if (!cache[id]) { cache[id] = R3 && R3.has(id) ? R3.sprites(id) : buildSprites(menuById(id).items, season); relive(); } return cache[id]; }
function applySeason() {
  season = SEASONS[D.prefs.season === 'auto' ? seasonFor() : D.prefs.season] || SEASONS.fonda; cache = {};
  buildDecor(season); $('sub').textContent = season.sub;
}
function renderStrip() {
  $('strip').innerHTML = items.map((it, i) => `${i ? '<i></i>' : ''}<img id="st${i}" alt="${it.n}" title="${it.n}" src="${URLS[i]}">`).join('');
}
function setMenu(id) {
  const m = menuById(id); items = m.items; ({ SPR, URLS } = spritesFor(m.id)); try { CH?.chefPersona?.(m.id); } catch (e) { }   /* el pudú no cambia con el menú: lleva el traje que eligió el jugador */ document.body.dataset.pot = 'metal';   // cada receta tiene su propio chef
  const th = R3?.POTS?.[m.id], st = document.querySelector('.stage'); if (th) { st.style.setProperty('--pa', th.rim[0]); st.style.setProperty('--pb', th.rim[1]); } else { st.style.removeProperty('--pa'); st.style.removeProperty('--pb'); }
  $('chainT').textContent = m.name;
  renderStrip();
  $('chain').innerHTML = items.map((it, i) => `<li id="ch${i}"><img alt="" src="${URLS[i]}"><span>${it.n}</span></li>`).join('');
}
function applySkin() { const s = SKINS.find(k => k.id === D.skin) || SKINS[0]; document.documentElement.style.setProperty('--pa', s.a); document.documentElement.style.setProperty('--pb', s.b); }

/* ---------- estado ---------- */
let fxCueca = 0, fxWind = 0, fxQuake = 0;
let S = null, scr = 'title', ax = W / 2, cool = 0, danger = 0, warnT = 0, grace = 0, parts = [], texts = [], rings = [], acts = [], shake = 0, combo = 0, lastM = -9, clock = 0, armed = false, shown = 0, aim = false, tut = 0, nid = 1, hold = 0;
// La comida en la mano baja de a poco y se suelta sola a los HOLD segundos (una presión suave). Parte después de la primera comida que sueltas.
const HOLD = 3, HOLD_DROP = 30;
// Pieza para soltar. Nunca es la comida que el chef está pidiendo (no tiene sentido pasarle su propio plato):
// esa hay que armarla juntando dos. Para compensar, con un pedido activo a veces sale justo la pieza que la arma.
const nextPiece = s => {
  const ban = new Set((s.ord || []).flatMap(o => o.ings || [o.t])), free = [...Array(SPAWN_MAX).keys()].filter(t => !ban.has(t));
  let t = Math.floor(hash(s.seed, (s.n++) * 2 + 1) * SPAWN_MAX);
  if (ban.has(t)) t = free[Math.floor(hash(s.seed, s.n * 2 + 5) * free.length)] ?? 0;
  const o = (s.ord || [])[0], miss = o ? (o.ings || [o.t]).find((t, i) => !(o.have || [])[i]) : null, h = miss != null ? miss - 1 : -1;
  if (h >= 0 && h < SPAWN_MAX && !ban.has(h) && hash(s.seed, s.n * 2 + 9) < HELPSPAWN) t = h;
  return t;
};
const HELPSPAWN = .3;
const swapBanned = () => { const ban = new Set(S.ord.flatMap(o => o.ings || [o.t])); if (ban.has(S.cur)) S.cur = nextPiece(S); if (ban.has(S.next)) S.next = nextPiece(S); };
function fresh(mode, menu, seed, target) {
  const s = { v: 1, mode, menu, seed, target: target || 0, practice: false, n: 0, mn: 0, b: [], score: 0, top: 0, done: 0, merges: 0, made: Array(10).fill(0), ms: [], spoons: 1, revived: false, time: 0, ended: false };
  s.R = rulesFor(menu); s.lvl = 0; s.left = s.R.clock; s.goalDone = false;
  if (mode === 'level') { s.L = levelOf(target); s.got = 0; s.lost = 0; s.ord = []; s.ordT = 2; s.left = s.L.dur; s.fev = 0; s.fever = 0; s.med = 0; s.heat = 0; s.paceT = 8; s.mood = 0; s.mile = 500; s.chT = 14; s.helpT = 12; s.magnet = 0; s.tip = null; s.wildNext = false; levelRules(s); }
  s.cur = nextPiece(s); s.next = nextPiece(s);
  const nm = mode === 'level' ? (s.R.patience ? 1 : 0) : 3;
  for (let i = 0; i < nm; i++) s.ms.push(mkMission(s, menuById(menu).items));
  s.ms.forEach(m => { m.id = nid++; if (s.R.patience) m.ttl = m.tt = 55; });
  return s;
}
// En los niveles la presión la ponen las comandas: sin reloj de cierre ni encargos aparte.
function levelRules(s) { s.R.rise = LVK.rise * (s.L.goal ? .3 : .35 + .4 * (1 - (s.L.easy || 0))) + (s.L.goal ? 0 : s.L.i * .12 + s.L.k * .15); s.R.clock = 0; s.R.patience = false; s.goalDone = true;
  // una regla a la vez: la nueva de esta receta; en el tercer nivel vuelve la de la receta anterior como repaso
  for (const [k, f] of MECH) if (f !== 'clock' && f !== 'patience') s.R[f] = k === s.L.i || (s.L.k === 2 && k === s.L.i - 1);
}
function startGame(mode, menuId, seed, target) {
  aInit(); setMenu(menuId); S = fresh(mode, menuId, seed, target);
  if (mode === 'daily' && D.daily[seed]) S.practice = true;
  evReset(); noirReset(); msgEnd = 0; msgPr = 0; msgQ = null; chipT = 0; $('evchip')?.classList.remove('on', 'mini'); danger = 0; grace = 0; parts = []; texts = []; rings = []; combo = 0; shown = 0; hold = 0; aim = false; cv.classList.remove('aim'); $('score').textContent = '0';
  { const wm = ['arabe', 'china', 'japon', 'alien', 'infierno', 'zombi'].includes(S.menu); AU.musMode?.(mode === 'level' ? (wm ? 'mundo' : S.L.i % 2 ? 'bistro' : 'arcade') : 'cueca', S.menu); } renderLadder(); renderMissions(); renderOrders(); ui();
  const go = () => { if (mode === 'level') newRecipe(); else show('play'); musStart(); };
  if (mode === 'level' && !storySeen() && CH && HP) { musStop(); story(go); } else go();   /* la primera vez: escena del chef y el pudú */
  D.stats.games++; if (!D.stats.menus.includes(menuId)) D.stats.menus.push(menuId); if (mode === 'free') D.menu = menuId; save();
  track('start', { mode, menu: menuId, practice: S.practice });
  tut = 0; if (!D.tut && mode !== 'level') { tut = 1; toast('Toca la olla', true, 3); }
}

/* ---------- pantallas ---------- */
const MENU_SCREENS = ['title', 'more', 'menus', 'skins', 'stats', 'set', 'move', 'inst', 'ward', 'pet'];
/* pantallas bajas (iPhone dentro de claude.ai, navegador de WhatsApp): si un menú no cabe, se achica entero en vez de cortarse */
function fitScr() {
  const sc = document.querySelector('.scr.on'), d = sc?.firstElementChild; if (!d) return; if (sc.id === 's-pet') return; if (sc.id === 's-ward') { d.style.zoom = ''; return; }   /* el armario se recorre con el dedo */
  d.style.zoom = ''; const cs = getComputedStyle(sc), avail = sc.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom), h = d.scrollHeight;
  if (h > avail + 2 && avail > 100) d.style.zoom = Math.max(.55, avail / h).toFixed(3);
}
addEventListener('resize', () => setTimeout(fitScr, 80));
function show(name) {
  if (scr === 'pet' && name !== 'pet') try { PET?.close(); } catch (e) { console.warn('mascota', e); }   /* devuelve el títere antes de armar la portada */
  scr = name; document.body.classList.toggle('menu', MENU_SCREENS.includes(name));
  document.querySelectorAll('.scr').forEach(e => e.classList.toggle('on', e.id === 's-' + name));
  if (name === 'title') renderTitle();
  requestAnimationFrame(fitScr); setTimeout(fitScr, 400);
  if (name === 'title') document.body.classList.remove('lvm'); else if (S?.mode === 'level' && !MENU_SCREENS.includes(name)) document.body.classList.add('lvm');
  titlePuppets(name === 'title');
  if (name === 'play' && (D.gripH || 0) < 3) { const gs = [...document.querySelectorAll('.stage>.shell,.stage>.rim,.stage>.pot')]; if (gs.length) { D.gripH = (D.gripH || 0) + 1; gs.forEach(g => g.classList.remove('hint')); void gs[0].offsetWidth; setTimeout(() => gs.forEach(g => g.classList.add('hint')), 900); } }   /* las primeras veces el mango se menea solo para que se note */
  if (name === 'pet') { AU.musMode?.('mascota'); AU.musIntensity?.(.5); }
  if (name === 'title' || name === 'menus') AU.musMode?.('bistro');   // portada y menús: vals de chef
  if (['title', 'menus', 'play', 'skins', 'stats', 'set', 'move', 'inst', 'ward', 'pet'].includes(name)) musStart(); else musStop();
  if (name === 'title' || name === 'over' || name === 'win') setTimeout(wardCheck, name === 'win' ? 3300 : 700);   /* ¿se ganó un traje nuevo? */
}
// Portada: los dos títeres en sus teatritos; el pudú cocina apurado y el chef lo reta y le da cucharazos de títere.
let tHome = null, tT = 2, tStep = 0;
function titlePuppets(on) {
  const ch = $('chefc'), hp = $('helperc'), bl = document.querySelector('.booth.bl'), br = document.querySelector('.booth.br'); if (!ch || !hp || !$('tsL') || !$('tsR')) return;
  if (on && !tHome) {
    tHome = [[ch, ch.parentNode, ch.nextSibling], [hp, hp.parentNode, hp.nextSibling]];
    $('tsL').append(ch); $('tsR').append(hp);
    { const tb = document.querySelector('#tpup .tbar'); if (tb) tb.textContent = $('sub')?.textContent || ''; }   // "edición …" va pintado en el mostrador
    if (!$('tpup').querySelector('.tpot')) import('./spoon3d.js').then(m => { try { const w = document.createElement('div'); w.className = 'tpotw'; w.innerHTML = '<i></i><i></i><i></i>'; $('tpup').append(w); m.potLive(w, 240); } catch (e) { } }).catch(() => { });   // la olla donde trabaja el pudú   // en la portada comparten un solo escenario (sin teatritos propios)
    document.body.classList.add('ttl'); tT = 1.2; tStep = 0;
    try { CH?.chefFace?.(1); HP?.helperFace?.(-1); HP?.helperHold?.(true); } catch (e) { }
  } else if (!on && tHome) {
    for (const [el, par, nx] of tHome) if (el && par) par.insertBefore(el, nx && nx.parentNode === par ? nx : null);
    tHome = null; document.body.classList.remove('ttl'); $('tbub').classList.remove('on');
  }
}
const T_LINES = ['¡Más rápido, pudú!', '¡Eso no se junta así!', '¡Se me quema todo!', '¡Despierta, hombre!', '¡Dos iguales, DOS!', '¡Mi abuela es más rápida!'];
let tLast = 0;
function titleShow(t, dt) {
  if (!tHome || !CH || !HP) return;
  { const n = performance.now() / 1000; dt = tLast ? Math.min(.5, n - tLast) : 0; tLast = n; }   // reloj propio: no depende del paso del juego
  try { HP.helperPace?.(1); HP.helperLook?.(-.35); if (Math.random() < dt * .8) HP.helperToss?.(); } catch (e) { }
  tT -= dt; if (tT > 0) return;
  const b = $('tbub');
  if (tStep === 0) {   // el chef reta
    b.textContent = T_LINES[Math.random() * T_LINES.length | 0]; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
    try { CH.chefMood('angry'); CH.chefScold?.(); CH.chefTalk(1.3); HP.helperMood('nervous'); } catch (e) { }
    sfx('voice', 'chef', 'angry', 1.2); tStep = 1; tT = 1.5;
  } else if (tStep === 1) {   // cucharazo
    try { CH.chefThrow(1); } catch (e) { } tStep = 2; tT = .38;
  } else if (tStep === 2) {   // ¡PUM!
    const p = $('pum'); p.classList.remove('on'); void p.offsetWidth; p.classList.add('on');
    $('tsR').classList.remove('hit'); void $('tsR').offsetWidth; $('tsR').classList.add('hit');
    sfx('thud', .9); try { HP.helperMood('cry'); HP.helperTalk(.9); HP.helperLook(-1); } catch (e) { } sfx('voice', 'pudu', 'cry', .8);
    tStep = 3; tT = 1.6;
  } else {   // vuelve a cocinar apurado
    b.classList.remove('on'); try { HP.helperMood('desperate'); CH.chefMood('idle'); } catch (e) { }
    tStep = 0; tT = 1.6 + Math.random() * 1.4;
  }
}
function renderTitle() {
  const st = D.streak, live = st.n > 0 && (st.last === today || st.last === prevKey(today));
  $('streak').hidden = !live; if (live) $('streak').innerHTML = `${AJI_SVG}Racha de ${st.n} ${st.n === 1 ? 'día' : 'días'}${st.last === today ? '' : ' · juega hoy para no perderla'}`;
  const dm = menuById(dailyMenu), done = D.daily[today];
  $('dailyS').textContent = done ? `Hoy: ${done.s} puntos` : dm.name;
  { const L = levelOf(lvOpen()), m = ALL[L.i]; $('freeS').textContent = `${m.name} · nivel ${lvName(L)}`; }
  $('dailyB').firstChild.textContent = 'Reto del día';
  $('contB').hidden = !(S && !S.ended && S.b.length);
  wardTitle();
  const rt = parseReto(location.hash), ok = rt && ALL.some(m => m.id === rt.menu);
  $('retoBox').hidden = $('retoB').hidden = !ok;
  if (ok) $('retoBox').textContent = `Te retaron: supera ${rt.target} puntos en ${menuById(rt.menu).name}, con las mismas piezas.`;
}
$('dailyB').onclick = () => { SFX.click(); startGame('daily', dailyMenu, today); };
// el navegador solo deja sonar después del primer toque: cualquier toque enciende el audio y, en la portada, la música
{ const EV = ['pointerup', 'touchend', 'click', 'keydown'];   // en pantallas táctiles el navegador solo deja encender el audio al LEVANTAR el dedo
  let lastT = -1e9, off = false;
  const done = () => { if (off || AU.aState?.() !== 'running') return; off = true; EV.forEach(e => removeEventListener(e, first, true)); };
  let ding = false;
  const first = e => {
    const bc = document.body.classList, wasHint = bc.contains('nosnd') && !bc.contains('snd') && !ding;
    bc.add('snd');   /* el cartel «Toca para empezar» se va con el primer toque, aunque el audio tarde en despertar */
    aInit(); AU.unlock?.();
    const now = performance.now(), fresh = now - lastT > 500; lastT = now;   /* un toque dispara pointerup, touchend y click: la música se reinicia una sola vez */
    if (fresh && (MENU_SCREENS.includes(scr) || scr === 'play') && AU.aState?.() !== 'running') { musStop(); musStart(); }
    if (wasHint && e.type !== 'keydown' && e.type !== 'click') { const eat = c => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', eat, true); setTimeout(() => removeEventListener('click', eat, true), 450); }   /* ese toque es solo para el cartel: que no apriete el botón que queda debajo */
    if (wasHint) { ding = true; let rung = false; const ring = () => { if (!rung && AU.aState?.() === 'running') { rung = true; SFX.neworder(); buzz(20); } }; ring(); [60, 250, 700, 1500].forEach(t => setTimeout(ring, t)); }   /* ¡din! de confirmación al tocar el cartel de inicio, apenas el celular deje sonar */
    [60, 250, 700, 1500].forEach(t => setTimeout(done, t));   /* algunos celulares tardan en dejar sonar */
  };
  EV.forEach(e => addEventListener(e, first, true)); }
{ const h = $('sndhint'); if (h) document.body.append(h); }   // la pantalla de entrada cubre todo (fuera de la tarjeta)
// intenta que la música de portada parta sola: si el navegador lo permite suena de inmediato; si no, queda lista y arranca al primer toque
setTimeout(() => { try { aInit(); if (scr === 'title') musStart(); const ok = () => AU.aState?.() === 'running' && document.body.classList.add('snd'); ok(); setTimeout(() => { ok(); if (!document.body.classList.contains('snd')) document.body.classList.add('nosnd'); }, 500); } catch (e) { } }, 300);
$('freeB').onclick = () => { aInit(); SFX.click(); const L = levelOf(lvOpen()); startGame('level', L.menu, Math.floor(Math.random() * 1e9), L.idx); };
$('menusB').onclick = () => { aInit(); SFX.click(); renderMenus(); show('menus'); };
$('retoB').onclick = () => { const rt = parseReto(location.hash); if (!rt) return; SFX.click(); startGame('reto', rt.menu, rt.seed, rt.target); };
$('contB').onclick = () => { aInit(); SFX.click(); show('play'); };
$('skinB').onclick = () => { aInit(); SFX.click(); renderSkins(); show('skins'); };
$('petB').onclick = () => { aInit(); SFX.click(); openPet(); };
$('statsB').onclick = () => { aInit(); SFX.click(); renderStats(); show('stats'); };
$('setB').onclick = () => { aInit(); SFX.click(); prefUI(); show('set'); };
document.querySelectorAll('[data-back]').forEach(b => b.onclick = () => { SFX.click(); show(['menus', 'skins', 'stats', 'set'].includes(scr) ? 'more' : 'title'); });
if ($('moreB')) $('moreB').onclick = () => { aInit(); SFX.click(); show('more'); };
if ($('moreBack')) $('moreBack').onclick = () => { SFX.click(); show('title'); };
$('resumeB').onclick = () => { aInit(); SFX.click(); show('play'); };
$('restartB').onclick = () => { SFX.click(); startGame(S.mode, S.menu, S.mode === 'free' || S.mode === 'level' ? Math.floor(Math.random() * 1e9) : S.seed, S.mode === 'level' ? S.L.idx : S.target); };
$('homeB').onclick = $('home2B').onclick = () => { SFX.click(); show('title'); };
$('againB').onclick = () => { SFX.click(); startGame(S.mode, S.menu, S.mode === 'free' ? Math.floor(Math.random() * 1e9) : S.seed, S.target); };
$('pauseB').onclick = () => { aInit(); SFX.click(); if (scr === 'play') show('pause'); };
if ($('goalSt')) $('goalSt').onclick = () => { if (scr === 'play') $('pauseB').onclick(); };   // en celular: tocar el reloj pausa
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (scr === 'play') show('pause'); suspend(); } });

function renderMenus() {
  const open = lvOpen(), lst = D.lst || {};
  $('menuGrid').innerHTML = ALL.map((m, i) => {
    const u = spritesFor(m.id).URLS, nw = MECH.find(([k, f]) => k === i && f !== 'clock' && f !== 'patience'), lock = i * 3 > open;
    const btn = [0, 1, 2].map(k => { const ix = i * 3 + k, st = lst[ix] || 0; return `<button data-l="${ix}" ${ix > open ? 'disabled' : ''} aria-label="Nivel ${i + 1}-${k + 1}${st ? ', ' + st + ' estrellas' : ''}">${k + 1}<span>${'★'.repeat(st)}${'☆'.repeat(3 - st)}</span></button>`; }).join('');
    return `<div class="lvc${lock ? ' lock' : ''}"><img alt="" src="${u[lock ? 0 : 7]}">${m.name}<small>${lock ? 'Gana la receta anterior' : nw ? 'Nuevo: ' + nw[2].toLowerCase() : 'Hasta: ' + m.items[7].n.toLowerCase()}</small>${(o => o ? `<small class="prize">Premio: traje ${o.name}${wState(o).ok ? ' ✓' : ''}</small>` : '')(OUTFITS.find(o => o.req?.k === 'menu' && o.req.id === m.id))}<div class="lvb">${btn}</div></div>`;
  }).join('');
  $('menuGrid').querySelectorAll('[data-l]').forEach(b => b.onclick = () => { if (b.disabled) return; SFX.click(); const L = levelOf(+b.dataset.l); startGame('level', L.menu, Math.floor(Math.random() * 1e9), L.idx); });
}
/* ---------- armario del pudú: trajes que se ganan jugando (js/outfits.js) y se eligen acá ---------- */
const wctx = () => ({ lst: D.lst || {}, stats: D.stats, daily: D.daily, levels: ALL.length * 3, menuAt: id => ALL.findIndex(m => m.id === id), menuName: id => menuById(id)?.name || id });
const wState = o => wProg(o, wctx());
const SNAP = {};
const snapOf = id => SNAP[id] || (HP?.helperSnap ? (SNAP[id] = HP.helperSnap(id, 256)) : null);
const snapLoad = id => (HP?.helperOutfitLoad ? HP.helperOutfitLoad(id) : Promise.resolve()).catch(() => { });   /* arma el traje antes de sacarle la foto */
function wNext() {   /* el traje bloqueado más cerca de salir (los de receta pesan menos: dependen del orden sorteado) */
  let best = null, bq = -1; for (const o of OUTFITS) { const p = wState(o); if (p.ok) continue; const q = p.have / p.need - (o.req.k === 'menu' ? .5 : 0) - (o.req.k === 'all' || o.req.k === 'allgold' ? .3 : 0); if (q > bq) { bq = q; best = { o, p }; } } return best;
}
function wardTitle() {
  const n = OUTFITS.filter(o => wState(o).ok && !D.wlook.includes(o.id)).length, b = $('wardBadge'), nx = wNext();
  if (b) { b.hidden = !n; b.textContent = n; }
  if ($('wardS')) $('wardS').textContent = nx ? `Próximo: ${nx.o.name} · ${nx.p.have}/${nx.p.need}` : '¡Todos los trajes!';
}
function wardHint(el) {   /* en la pantalla de fin: cuánto falta para el próximo traje */
  if (!el) return; const nx = wNext(); el.hidden = !nx; if (!nx) return;
  const img = SNAP[nx.o.id];
  if (!img) snapLoad(nx.o.id).then(() => { const u = snapOf(nx.o.id); HP?.helperSnapDone?.(); const s = el.querySelector('.wni'); if (u && s && !s.firstChild) s.innerHTML = `<img alt="" src="${u}">`; });
  el.innerHTML = `<span class="wni">${img ? `<img alt="" src="${img}">` : ''}</span><span class="wnt"><small>Próximo traje</small><b>${nx.o.name}</b><em>${nx.p.label}</em><i><u style="width:${(100 * nx.p.have / nx.p.need).toFixed(1)}%"></u></i></span><span class="wnn">${nx.p.have}/${nx.p.need}</span>`;
  HP?.helperSnapDone?.();
}
/* ---------- «Tu pudú»: modo mascota (js/pet.js). Se carga recién al entrar ---------- */
let PET = null, petBusy = false;
/* personajes (js/especies.js): cada uno con su propia mascota guardada; la ropa y el avance se comparten */
const spName = () => spDef(D.sp).n, Cap = s => s[0].toUpperCase() + s.slice(1);
function spTexts() {
  const d = spDef(D.sp), set = (id, n) => { const o = OUTFITS.find(x => x.id === id); if (o) o.name = n; }; set('superpudu', 'Súper ' + Cap(d.n)); set('oro', Cap(d.n) + ' de Oro');
  T_LINES[0] = `¡Más rápido, ${spName()}!`; $('petB').firstChild.textContent = `Tu ${spName()}`; document.querySelector('#s-ward h2').textContent = `Armario ${d.de}`; const l = document.querySelector('#helperCard small'); if (l) l.textContent = `${d.who}, ${d.el} ayudante`;
}
function pickSp(sp) {
  if (sp === D.sp) return; D.pets[D.sp] = D.pet; D.sp = sp; D.pet = D.pets[sp] || {}; delete D.pets[sp]; if (D.pet.v) D.pet.t = Date.now();   /* el que espera no pasa hambre */
  for (const k in SNAP) delete SNAP[k]; HP?.helperSpecies?.(sp); HP?.helperBody?.(D.pet, true); spTexts(); wardTitle(); save(); track('sp', { sp });
}
function petFoods(cb) {   /* despensa: 12 comidas de las recetas que ya abriste, distintas cada día */
  const ms = ALL.slice(0, unlocked()), k = dayIndex(today), pickM = [...new Set([0, 1, 2].map(i => ms[(k * 3 + i) % ms.length]))], per = Math.ceil(12 / pickM.length), L = [];
  const step = i => { if (scr !== 'pet') return; const m = pickM[i]; if (!m) return; try { const u = spritesFor(m.id).URLS; m.items.map((it, j) => ({ id: m.id + j, name: it.n, url: u[j] })).slice(2, 2 + per).forEach(f => f.url && L.push(f)); } catch (e) { console.warn('despensa', e); } cb([...L]); setTimeout(() => step(i + 1), 60); };
  setTimeout(() => step(0), 30);
}
const petApi = { pickSp, spSnap: sp => { const u = HP?.helperSpSnap?.(sp, sp === D.sp ? D.pet : D.pets[sp], D.outfit); return u; }, D, RM, save, mus: m => AU.musMode?.(m), ix: x => AU.musIntensity?.(x),
  chef: () => CH?.chefRig?.() || null, chefTake: g => CH.chefTake(g), chefGive: () => CH.chefGive(), persona: id => CH.chefPersona(id, true), foes: () => ALL.map((m, i) => ({ id: m.id, name: m.name, i, ok: i < unlocked() || !!(i && D.pet.wins?.[ALL[i - 1].id]) })),   /* se abren con las recetas o ganándole al anterior */
  sfx, buzz: n => buzz(n), exit: () => show('title'), foods: petFoods, take: h => HP.petTake(h), give: () => HP.petGive(), wear, outfitNow: () => D.outfit,
  outfits: () => OUTFITS.map(o => { const p = wState(o); return { ...o, ...p, on: o.id === D.outfit, nw: p.ok && !D.wlook.includes(o.id), img: SNAP[o.id] }; }),
  wardSeen: () => { D.wlook = OUTFITS.filter(o => wState(o).ok).map(o => o.id); save(); }, snap: id => snapLoad(id).then(() => snapOf(id)), snapDone: () => HP?.helperSnapDone?.() };
async function openPet() {
  if (petBusy) return; const rig = HP?.petRig?.(); if (!rig) { openWard(); return; }   /* sin 3D queda el armario de siempre */
  petBusy = true; try { PET ||= await import('./pet.js'); if (scr !== 'title') return; show('pet'); PET.open(rig, petApi, $('petR')); track('pet', {}); } catch (e) { console.warn('mascota', e); if (scr === 'pet') show('title'); } finally { petBusy = false; }
}
let wSel = null;
function openWard() { wSel = D.outfit; renderWard(); show('ward'); }
function wear(id) { if (D.outfit === id) return; D.outfit = id; save(); HP?.helperOutfit?.(id); try { SFX.spoon?.(); } catch (e) { } buzz(15); track('outfit', { id }); }
function renderWard() {
  const got = OUTFITS.filter(o => wState(o).ok);
  $('wCount').textContent = `${got.length} de ${OUTFITS.length} trajes`;
  $('wGrid').innerHTML = OUTFITS.map(o => { const p = wState(o), nw = p.ok && !D.wlook.includes(o.id);
    return `<button class="wc${p.ok ? '' : ' lock'}${o.id === D.outfit ? ' on' : ''}${o.id === wSel ? ' sel' : ''}" data-w="${o.id}" aria-label="${o.name}${p.ok ? '' : ', bloqueado'}"><span class="wi"><img alt="" data-wi="${o.id}"${SNAP[o.id] ? ` src="${SNAP[o.id]}"` : ''}>${p.ok ? '' : '<i class="wq">?</i>'}${nw ? '<em>¡Nuevo!</em>' : ''}</span><b>${o.name}</b>${p.ok ? `<small>${o.id === D.outfit ? '✓ Puesto' : 'Tocar para usar'}</small>` : `<small class="wr"><i style="width:${(100 * p.have / p.need).toFixed(1)}%"></i></small>`}</button>`; }).join('');
  $('wGrid').querySelectorAll('[data-w]').forEach(b => b.onclick = () => { wSel = b.dataset.w; const o = OUTFITS.find(x => x.id === wSel); if (wState(o).ok) wear(o.id); else SFX.click(); renderWard(); });
  wPrev(); wFill();
  D.wlook = got.map(o => o.id); save(); wardTitle();
}
function wPrev() {
  const o = OUTFITS.find(x => x.id === wSel) || OUTFITS[0], p = wState(o), im = $('wImg'), u = SNAP[o.id];
  if (u) im.src = u; else im.removeAttribute('src'); im.parentNode.classList.toggle('lock', !p.ok);
  $('wName').textContent = o.name; $('wTxt').textContent = o.txt;
  $('wProg').innerHTML = p.ok ? '' : `<span>${p.label}</span><i><u style="width:${(100 * p.have / p.need).toFixed(1)}%"></u></i><small>${p.have} de ${p.need}</small>`;
  $('wSt').textContent = p.ok ? (o.id === D.outfit ? '✓ Lo tienes puesto' : '') : '🔒 Bloqueado';
}
function wFill() {   /* fotos de a una por cuadro para no trabar la pantalla */
  const imgs = [...document.querySelectorAll('#wGrid img[data-wi]')].filter(i => !i.getAttribute('src')); let k = 0;
  const step = () => { if (scr !== 'ward') { HP?.helperSnapDone?.(); return; } const i = imgs[k++]; if (!i) { HP?.helperSnapDone?.(); return; }
    snapLoad(i.dataset.wi).then(() => { if (scr !== 'ward') { HP?.helperSnapDone?.(); return; } const u = snapOf(i.dataset.wi); if (u) { i.src = u; if (i.dataset.wi === wSel) wPrev(); } requestAnimationFrame(step); }); };
  requestAnimationFrame(step);
}
let wQ = [], wOpen = false;
function wardCheck() {   /* trajes recién ganados: se celebran uno por uno */
  if (wOpen || !HP || !['title', 'win', 'over', 'ward', 'more'].includes(scr)) return; const nw = OUTFITS.filter(o => !D.wseen.includes(o.id) && wState(o).ok); if (!nw.length) return;
  D.wseen.push(...nw.map(o => o.id)); save(); wQ.push(...nw); wPop();
}
function wPop() {
  const o = wQ.shift(); if (!o) { wOpen = false; HP?.helperSnapDone?.(); return; } wOpen = true;
  snapLoad(o.id).then(() => wPopShow(o));
}
function wPopShow(o) {
  const u = snapOf(o.id), el = document.createElement('div'); el.className = 'wpop';
  el.innerHTML = `<div class="wpc"><p class="wpk">¡Nuevo traje para tu ${spName()}!</p><div class="wpimg"><i class="wray"></i>${u ? `<img alt="" src="${u}">` : ''}</div><h3>${o.name}</h3><p>${o.txt}</p><button class="big" data-a="on">¡Me lo pongo!</button><button class="sm" data-a="no">Después</button></div>`;
  document.body.appendChild(el); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('on')));
  try { SFX.jackpot?.(); } catch (e) { } buzz([30, 40, 70]); try { flagBurst(); } catch (e) { }
  el.querySelectorAll('[data-a]').forEach(b => b.onclick = e => { e.stopPropagation(); SFX.click(); if (b.dataset.a === 'on') { wear(o.id); D.wlook.includes(o.id) || D.wlook.push(o.id); save(); } el.classList.remove('on'); setTimeout(() => { el.remove(); if (scr === 'title') wardTitle(); wPop(); }, 320); });
}
function renderSkins() {
  $('skinGrid').innerHTML = SKINS.map(k => {
    const okk = !k.req || statOf(k.req[0]) >= k.req[1];
    return `<button class="mc${D.skin === k.id ? ' sel' : ''}${okk ? '' : ' lock'}" data-k="${k.id}" ${okk ? '' : 'aria-disabled="true"'}><span class="pot-mini" style="border-color:${k.a} ${k.b} ${k.b} ${k.a};background:linear-gradient(#fff6df,#f6dfb0)"></span>${k.name}<small>${okk ? (D.skin === k.id ? 'En uso' : 'Usar') : 'Bloqueada · ' + k.txt}</small></button>`;
  }).join('');
  $('skinGrid').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = SKINS.find(s => s.id === b.dataset.k); if (k.req && statOf(k.req[0]) < k.req[1]) return; SFX.click(); D.skin = k.id; save(); applySkin(); renderSkins(); });
}
function renderStats() {
  const st = D.stats;
  $('stGrid').innerHTML = [[st.games, 'partidas'], [D.best, 'récord'], [st.miss, 'encargos'], [D.streak.max, 'mejor racha'], [st.merges, 'fusiones'], [Math.round(st.time / 60), 'minutos'], [st.menus.length + '/' + ALL.length, 'menús']].map(([v, l]) => `<div><b>${v}</b>${l}</div>`).join('');
  $('hist').innerHTML = D.hist.length ? D.hist.map(h => `<li>${h.s} puntos · ${menuById(h.menu).name} · ${fmtKey(h.k)}${h.mode === 'daily' ? ' · desafío' : ''}</li>`).join('') : '<li>Todavía no hay partidas.</li>';
}

/* ---------- ajustes ---------- */
function prefUI() {
  [['musB', 'mus'], ['sfxB', 'sfx'], ['musB2', 'mus'], ['sfxB2', 'sfx'], ['vibB', 'vib']].forEach(([id, k]) => { const b = $(id); b.setAttribute('aria-pressed', D.prefs[k]); if (id.endsWith('2') || id === 'vibB') b.textContent = D.prefs[k] ? 'Sí' : 'No'; });
  $('seasonS').value = D.prefs.season; $('ver').textContent = `Versión ${VERSION} · prototipo`;
}
function togglePref(k) { aInit(); D.prefs[k] = !D.prefs[k]; save(); if (k !== 'vib') setOn(k, D.prefs[k]); prefUI(); SFX.click(); }
['musB', 'musB2'].forEach(id => $(id).onclick = () => togglePref('mus'));
['sfxB', 'sfxB2'].forEach(id => $(id).onclick = () => togglePref('sfx'));
$('vibB').onclick = () => togglePref('vib');
$('seasonS').onchange = e => { D.prefs.season = e.target.value; save(); applySeason(); setMenu(S ? S.menu : D.menu); ui(); };
{ /* pasar el progreso a la app o a otro celular */
  let arm = null; const say = t => { $('mvMsg').textContent = t; }, reset = () => { arm = null; $('mvGo').textContent = 'Traer progreso'; };
  $('moveB').onclick = () => { SFX.click(); reset(); $('mvTxt').value = ''; say(''); show('move'); };
  $('mvBack').onclick = () => { SFX.click(); show('set'); };
  $('mvTxt').oninput = () => { reset(); say(''); };
  $('mvCopy').onclick = async () => { SFX.click(); reset(); const c = await makeCode();
    try { await navigator.clipboard.writeText(c); say('¡Copiado! Ahora pégalo en el otro lado.'); }
    catch (e) { const t = $('mvTxt'); t.value = c; t.focus(); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (er) { } say(ok ? '¡Copiado! Ahora pégalo en el otro lado.' : 'Mantén apretado el código y elige Copiar.'); } };
  $('mvGo').onclick = async () => { SFX.click(); if (arm) return applyCode(arm);
    const o = await readCode($('mvTxt').value); if (!o) return say('Ese código no está completo. Cópialo de nuevo.');
    arm = o; $('mvGo').textContent = 'Toca otra vez para traerlo'; say('Reemplaza lo que hayas jugado aquí.'); };
}
installUI({ show, click: () => SFX.click() });
let wipeArm = false;
$('wipeB').onclick = () => {
  if (!wipeArm) { wipeArm = true; $('wipeB').textContent = 'Toca otra vez para borrar todo'; setTimeout(() => { wipeArm = false; $('wipeB').textContent = 'Borrar mis datos'; }, 4000); return; }
  wipe(); S = null; for (const k in SNAP) delete SNAP[k]; HP?.helperSpecies?.(D.sp); spTexts(); HP?.helperOutfit?.(D.outfit); HP?.helperBody?.(D.pet, true); applySkin(); applySeason(); setMenu(D.menu); prefUI(); wipeArm = false; $('wipeB').textContent = 'Datos borrados'; track('wipe');
};
const buzz = ms => { if (D.prefs.vib) try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { } };

/* ---------- HUD y encargos ---------- */
/* el marcador se actualiza una vez por cuadro aunque en ese cuadro pasen varias mezclas, caídas y encargos */
let uiQ = false;
function ui() { if (uiQ) return; uiQ = true; queueMicrotask(uiRun); }
function uiRun() { uiQ = false; const _q = performance.now(); ui0(); PFa('ui', _q); }
function ui0() {
  if (!S) return;
  $('modeL').textContent = S.R?.clock && !S.ended ? `Cierra en ${Math.floor(S.left / 60)}:${String(Math.ceil(S.left % 60) % 60).padStart(2, '0')}` : S.mode === 'daily' ? (S.practice ? 'Práctica' : 'Desafío ' + fmtKey(S.seed)) : S.mode === 'reto' ? 'Reto' : 'Puntaje';
  const lv = S.mode === 'level'; document.body.classList.toggle('lvm', lv && scr !== 'title');   /* en la portada nunca el diseño de partida, aunque haya una guardada */ $('strip').hidden = lv; $('orders').hidden = !lv;
  $('bestL').textContent = lv ? 'Medalla' : S.mode === 'reto' ? 'Meta' : 'Récord';
  if (lv) { const m = medalOf(S.L, pv()); { const h = m ? MEDAL_SVG(m) : MEDAL_SVG(1, true), e = $('best'); if (e._h !== h) { e._h = h; e.innerHTML = h; } } } else $('best').textContent = S.mode === 'reto' ? S.target : Math.max(D.best, S.score);
  $('best').classList.remove('low');
  $('goalSt').hidden = !lv; { const h = document.querySelector('aside .card h2'); if (h) h.textContent = lv ? 'Tu meta' : 'Encargos'; } $('scoreSt').hidden = false;
  if (lv) updLadder();
  { // en niveles, puntos y tiempo van a los lados del pedido; en los otros modos vuelven a la barra de arriba
    const sc = $('scoreSt'), gs = $('goalSt'), ld = $('ladder'), nx = $('nextSt');
    if (lv && sc.parentNode !== ld.parentNode) { ld.before(sc); ld.after(gs); }
    else if (!lv && sc.parentNode === ld.parentNode) { nx.before(sc); nx.before(gs); }
  }
  if (lv) { $('modeL').textContent = 'Puntos'; const t = Math.max(0, Math.ceil(S.left)); $('goalSt').style.setProperty('--tp', (Math.max(0, S.left) / S.L.dur * 360).toFixed(1) + 'deg'); $('goalN').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; $('goalSt').classList.toggle('low', t <= 10 && !S.ended); medalBar(); }
  $('spoonN').textContent = S.spoons; $('spoonB').disabled = S.spoons <= 0;
  const n = $('nextc').getContext('2d'), sp = SPR[0][S.next]; n.clearRect(0, 0, 84, 84); const k = Math.min(78, sp.width) / sp.width; n.drawImage(sp, 42 - sp.width * k / 2, 42 - sp.width * k / 2, sp.width * k, sp.width * k);
  items.forEach((_, i) => { const got = i <= Math.max(S.top, SPAWN_MAX - 1); $('ch' + i)?.classList.toggle('got', got); const e = $('st' + i); if (e) { e.classList.toggle('got', got); e.classList.toggle('top', i === S.top); e.classList.toggle('goal', S.mode === 'level' ? S.L.pool.includes(i) : (S.mode === 'free' && i === S.R?.goal && !S.goalDone)); } });
}
function renderMissions() {
  const goal = S.mode === 'level' ? `<div class="ms goal" id="goalc">${MEDAL_SVG(1)}<div><b>Bronce: ${S.L.med[0]} puntos para pasar</b><small>Plata ${S.L.med[1]} · Oro ${S.L.med[2]}</small></div></div>` : '';
  $('miss').innerHTML = goal + S.ms.map(m => {
    const ic = m.t != null ? `<img alt="" src="${URLS[m.t]}">` : STAR_SVG;
    return `<div class="ms${m.fresh ? ' new' : ''}" id="ms${m.id}">${ic}<div><b>${m.l}</b><small>+${m.rw} pts</small><div class="bar"><i style="width:${Math.round(100 * m.p / mGoal(m))}%"></i></div>${m.ttl != null ? '<div class="tm"><i></i></div>' : ''}</div></div>`;
  }).join('');
  S.ms.forEach(m => m.fresh = 0);
}
/* ---------- turno: medallas, chef y comandas ---------- */
// Barra de medallas: se llena con el puntaje y marca bronce, plata y oro.
function medalBar() {
  const L = S.L, top = L.med[2] * 1.12, f = Math.min(1, pv() / top), el = $('mbFill'); if (!el) return;
  el.style.width = (f * 100).toFixed(1) + '%';
  const m = medalOf(L, pv()); if (m > (S.med || 0)) { S.med = m; if (scr === 'play') { banner(`¡${MEDAL[m].toUpperCase()}!`, MCOL[m], 3); sfx('medal', m); helperMood('cheer', true); coins(W / 2, 200, 10 + m * 6); } }
  $('mbTxt').textContent = m === 3 ? '¡Oro!' : L.goal ? `${L.med[m] - pv()} ${L.med[m] - pv() === 1 ? 'plato' : 'platos'} para ${MEDAL[m + 1]}` : `${L.med[m] - S.score} para ${MEDAL[m + 1]}`;
}
function layMedalBar() {
  const L = S.L, top = L.med[2] * 1.12; $('medalbar').querySelectorAll('.mk').forEach((e, i) => { e.style.left = (100 * L.med[i] / top) + '%'; e.innerHTML = MEDAL_SVG(i + 1);  });
}
// Chef títere: módulo 3D aparte; si no carga, el juego sigue sin él.
let CH = null;
let X3 = null; import('./extras3d.js').then(m => { X3 = m; m.setFood?.((t, ghost) => R3?.foodModel?.(S?.menu, t, ghost)); }).catch(() => { });   // mesero y perrito en 3D
/* chef y pudú aparecen JUNTOS, ya armados: antes uno salía primero y el otro después (parecía un glitch) */
document.body.classList.add('chwait'); let chN = 0;
const chOne = () => { if (++chN < 2) return; requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => { document.body.classList.remove('chwait'); chOne.done = performance.now(); }))); };
setTimeout(() => { chN = 9; document.body.classList.remove('chwait'); chOne.done = true; }, 7000);   /* por si uno no carga: igual se muestra el otro */
import('./chef.js').then(m => { try { if (m.initChef($('chefc'))) { CH = m; CH.chefFace?.(1); if (S) CH.chefPersona?.(S.menu); } } catch (e) { } chOne(); }).catch(() => chOne());
let sayT = 0, HP = null;
import('./helper.js').then(m => { try { if (m.initHelper($('helperc'))) { HP = m; HP.helperFace?.(-1); HP.helperHold?.(true); HP.helperSpecies?.(D.sp); HP.helperOutfit?.(D.outfit); HP.helperBody?.(D.pet, true); } } catch (e) { } chOne(); }).catch(() => chOne());
// Pancracio, el pudú: es tu personaje. Echa a la paila lo que sueltas y siente lo que pasa en el turno.
let hpMood = '';
let hpSaid = -9;
function helperMood(m, react) {
  if (!HP) return;
  try {
    if (react) { HP.helperMood(m); HP.helperTalk?.(.8); if (clock - hpSaid > .9) { hpSaid = clock; sfx('voice', 'pudu', m, .8); } }
    else if (m !== hpMood) { hpMood = m; HP.helperMood(m); if (m !== 'calm' && clock - hpSaid > 2) { hpSaid = clock; HP.helperTalk?.(.6); sfx('voice', 'pudu', m, .6); } }
  } catch (e) { }
}
function helperFeel() {
  if (!HP || S?.mode !== 'level') return;
  const st = S.dying ? (S.dying.why === 'over' ? 'cry' : medalOf(S.L, pv()) ? 'cheer' : 'cry') : danger > .4 || S.lvl > (H - LINE) * .7 ? 'desperate' : S.mood <= -2 || (S.left < 15 && !medalOf(S.L, S.score)) ? 'desperate' : S.mood < 0 ? 'nervous' : 'calm';
  if (st === 'cheer') helperMood('cheer', true); else helperMood(st);
}
{ const c = $('helperc'), st = document.querySelector('.stage'); if (c && st) st.appendChild(c); }
{ const mb = $('medalbar'), tp = document.querySelector('.top h1'); if (mb && tp) tp.after(mb); }   // medallas en la misma línea que puntos y tiempo
{ const sb = $('spoonB'), st = document.querySelector('.stage'); if (sb && st) { st.appendChild(sb); sb.insertAdjacentHTML('beforeend', '<span class="sbl">Sacar</span>'); } }   // cuchara junto a la paila
{ const st = document.querySelector('.stage'), mk = c => `<div class="booth ${c}" aria-hidden="true"><i class="bk"></i><i class="cur l"></i><i class="cur r"></i><i class="val"></i></div>`; if (st) { $('chefc')?.insertAdjacentHTML('beforebegin', mk('bl')); $('helperc')?.insertAdjacentHTML('beforebegin', mk('br')); } }   // teatrito propio de cada títere
let MD3 = null; setTimeout(() => import('./medal3d.js').then(m => { MD3 = m; }).catch(() => { }), 4000);   /* medallas 3D: se cargan después, sin atrasar el inicio */
import('./spoon3d.js').then(m => { try { const u = m.mittenURL(160); FINGER = `<img class="mit" alt="" src="${u}">`; const h = document.querySelector('#tapHint .hand'); if (h) h.innerHTML = FINGER; } catch (e) { } try { const b = $('spoonB'), sv = b.querySelector('svg'); const c = m.spoonLive(b); if (sv) sv.replaceWith(c); } catch (e) { } }).catch(() => { });   // cuchara 3D girando
{ const pb = $('pauseB'), st = document.querySelector('.stage'); if (pb && st) st.appendChild(pb); }   // puntos y tiempo junto al pedido; pausa junto a la paila
function chefSay(txt, mood, pr = 1) {
  const b = $('bubble'); if (!b || !gate(pr, 2.2, () => chefSay(txt, mood, pr))) return; b.textContent = txt; replay(b, 'on');
  clearTimeout(chefSay.t); chefSay.t = setTimeout(() => b.classList.remove('on'), 2200); sayT = clock;
  const vd = Math.min(1.6, .35 + txt.length * .045); CH?.chefTalk?.(vd); if (mood != null) CH?.chefMood?.(['idle', 'happy', 'angry', 'hype'][mood]); if (SFX.voice) sfx('voice', 'chef', ['idle', 'happy', 'angry', 'hype'][mood | 0], vd); else sfx('blah', mood === 2 ? 2 : mood ? 1 : 0);
}
const pick = (k, x) => { const a = CHEF_L[k]; return a[Math.floor(Math.random() * a.length)].replace('%', x || ''); };
// Cadena de manos: tú sueltas -> el pudú lo echa a la paila; luego el chef le pasa lo siguiente al pudú.
/* vuelo de una comida o un plato: mismas curvas que antes, pero como movimiento puro (transform). Animar left/top/width/height
   obligaba a recalcular la página en cada cuadro; así lo mueve la tarjeta gráfica sola */
const bez = (x1, y1, x2, y2) => u => { let lo = 0, hi = 1, s = u; for (let i = 0; i < 18; i++) { const x = 3 * (1 - s) ** 2 * s * x1 + 3 * (1 - s) * s * s * x2 + s ** 3; if (x < u) lo = s; else hi = s; s = (lo + hi) / 2; } return 3 * (1 - s) ** 2 * s * y1 + 3 * (1 - s) * s * s * y2 + s ** 3; };
const EZ = bez(.25, .1, .25, 1), FLYK = {   /* [duración, curva horizontal, curva vertical, curva de tamaño] */
  '': [800, bez(.5, -.3, .6, 1), bez(.3, -.6, .6, 1), EZ], pass: [450, bez(.2, -.8, .6, 1), bez(.4, -1.6, .6, 1), EZ],
  toss: [400, bez(.42, 0, 1, 1), bez(.5, -1, .7, 1), EZ], hop: [400, bez(.3, -.6, .6, 1), bez(.5, -1.4, .7, 1), EZ] };
function flyTo(im, a, b, kind) {
  const [ms, ex, ey, es] = FLYK[kind] || FLYK[''], M = Math.max(a.width, b.width, a.height, b.height, 1), n = 32, K = [];
  for (let i = 0; i <= n; i++) { const u = i / n, qs = es(u), w = a.width + (b.width - a.width) * qs, h = a.height + (b.height - a.height) * qs, s = Math.min(w, h), x = a.left + (b.left - a.left) * ex(u) + (w - s) / 2, y = a.top + (b.top - a.top) * ey(u) + (h - s) / 2; K.push({ transform: `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${(s / M).toFixed(4)})` }); }
  Object.assign(im.style, { transition: 'none', transformOrigin: '0 0', left: '0px', top: '0px', width: M + 'px', height: M + 'px', transform: K[RM ? n : 0].transform });
  if (!RM && im.animate) im.animate(K, { duration: ms, fill: 'forwards' }); else im.style.transform = K[n].transform;
}
function flySprite(t, from, to, sz, ms, cls) {
  const im = document.createElement('img'); im.className = 'fly ' + cls; im.src = URLS[t]; im.alt = '';
  Object.assign(im.style, { left: from.x - sz * .3 + 'px', top: from.y - sz * .3 + 'px', width: sz * .6 + 'px', height: sz * .6 + 'px' }); document.body.appendChild(im);
  const z = sz * .6; flyTo(im, { left: from.x - sz * .3, top: from.y - sz * .3, width: z, height: z }, { left: to.x - to.s / 2, top: to.y - to.s / 2, width: to.s, height: to.s }, cls);
  setTimeout(() => im.remove(), ms);
}
const handOf = (P, fn, id) => { try { const h = P[fn](), r = $(id).getBoundingClientRect(); return { x: r.left + h.x, y: r.top + h.y }; } catch (e) { return null; } };
function puppetDrop(tDropped, x) {
  if (S.mode !== 'level' || RM) return; const b = cv.getBoundingClientRect(), k = b.width / W;
  if (HP) { try { HP.helperToss?.(); } catch (e) { } const h = handOf(HP, 'helperHand', 'helperc'), [qx, qy] = P3(x, SPAWN, R[tDropped]); if (h) flySprite(tDropped, h, { x: b.left + qx * k, y: b.top + qy * k, s: R[tDropped] * 2 * k }, R[tDropped] * 2 * k, DROP_COOLDOWN * 1000 + 30, 'toss'); }
  sfx('whoosh');
  // el chef le pasa al pudú la pieza que viene
  setTimeout(() => { if (S?.mode === 'level' && !S.ended) try { if (CH?.chefPass) CH.chefPass(); else CH?.chefThrow?.(1); } catch (e) { } }, 60);
  setTimeout(() => {
    if (!S || S.mode !== 'level' || S.ended) return; const t = S.next;   // el pudú se queda con la que sigue y te la lanza en tu próximo tiro
    const a = CH && handOf(CH, 'chefHand', 'chefc'), z = HP && handOf(HP, 'helperHand', 'helperc');
    if (a && z) { flySprite(t, a, { ...z, s: R[t] * 1.4 * k }, R[t] * 1.4 * k, 470, 'pass'); setTimeout(() => { try { HP?.helperCatch?.(); HP?.helperHold?.(true); } catch (e) { } }, 420); }
    else try { HP?.helperHold?.(true); } catch (e) { }
  }, 620);
}
// Número grande que salta con brillo (puntos).
function bigPop(x, y, s, c, z) { float(x, y, s, c, z); const p = texts[texts.length - 1]; if (p) { p.glow = c; p.big = 1; } }
// Chip "+N" que salta junto al marcador.
function gainChip(n) { const st = $('scoreSt'); if (!st || n <= 0) return; const e = document.createElement('i'); e.className = 'gain' + (n >= 100 ? ' big' : ''); e.textContent = '+' + n; st.appendChild(e); setTimeout(() => e.remove(), 900); replay(st, 'glow'); }
// Hitos de puntaje: cada 500 (luego cada 1000) un título grande con monedas y fanfarria.
function milestones() {
  if (S.mode !== 'level' || !S.mile || S.score < S.mile) return;
  const m = S.mile; S.mile = m < 2000 ? m + 500 : m + 1000;
  banner(`¡${m.toLocaleString('es-CL')} PUNTOS!`, '#ffd35a'); coins(W / 2, 220, 26); flash(.45); sfx('jackpot'); helperMood('cheer', true);
}
// Ají del chef: cae a la paila, hay que tocarlo antes de que reviente y suba el caldo.
function chiliTick(dt) {
  if (S.mode !== 'level' || !S.R.chili || S.dying) return;
  for (const o of S.b) if (o.chili) { o.fuse -= dt; if (o.fuse <= 0) { o.dead = 1; S.b = S.b.filter(q => q !== o); burst(o.x, o.y, 1, 24); rings.push({ x: o.x, y: o.y, r: 30, l: .45, c: '#d52b1e' }); S.lvl += 40; shake = 14; flash(.5); banner('¡REVENTÓ EL AJÍ!', '#ff6a4d', 3); sfx('warn'); helperMood('cry', true); return; } }
  S.chT -= dt; if (S.chT > 0 || S.left < 8) return; S.chT = 11 + Math.random() * 6;
  const x = 40 + Math.random() * (W - 80); S.b.push({ id: nid++, x, y: SPAWN, vx: (Math.random() - .5) * 60, vy: 80, t: 1, a: 0, age: 0, g: 1, sq: 0, sv: 0, burnt: true, chili: 1, fuse: 6 });
  try { CH?.chefThrow?.(1); } catch (e) { }  toast('¡Toca el ají!', false, 3);
}
function tapChili(p) {
  const o = S.b.find(o => o.chili && (() => { const [qx, qy] = P3(o.x, o.y, R[o.t]); return (qx - p.rx) ** 2 + (qy - p.y) ** 2 < (rad(o) + 14) ** 2; })());
  if (!o) return false; S.b = S.b.filter(q => q !== o); S.score += 50; burst(o.x, o.y, 1, 16); bigPop(o.x, o.y - 20, '¡Fuera! +50', '#7dff7a', 30); gainChip(50); sfx('coin', 4); helperMood('laugh', true); ui(); return true;
}
// Brillos: halo en la comida recién cocinada y en la dorada, remolino de la fusión, marca del ají.
// Franja clara arriba de la paila, donde cuelga la comida antes de soltarla: así la pieza se ve sobre cualquier fondo.
/* el fondo de la olla no cambia durante el nivel: se pinta una vez y se copia */
const DBC = { cv: null, key: '' };
function dropBand(c) {
  const k = c.canvas.width / W, [x0, y0] = P3(0, 0), [x1, y1] = P3(W, H), key = [k, c.canvas.height, x0, y0, x1, y1, P3(0, LINE)[1], S.L?.i ?? 0].join();
  if (DBC.key !== key) { const o = DBC.cv || (DBC.cv = document.createElement('canvas')); o.width = c.canvas.width; o.height = c.canvas.height; const x = o.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); dropBand0(x); DBC.key = key; }
  c.drawImage(DBC.cv, 0, 0, DBC.cv.width / k, DBC.cv.height / k);
}
function dropBand0(c) {
  // fondo propio de la paila: pared interior clara (tono según la receta), con baldosas suaves, y arriba la franja de tiro más clara
  const [x0, y0] = P3(0, 0), [x1, y1] = P3(W, H), [, yl] = P3(0, LINE), hue = ((S.L?.i ?? 0) * 41 + 20) % 360;
  c.save(); const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `hsl(${hue},40%,70%)`); g.addColorStop(1, `hsl(${hue},38%,52%)`);
  c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0);
  c.strokeStyle = `hsla(${hue},30%,40%,.12)`; c.lineWidth = 2; const tw = (x1 - x0) / 8;
  for (let y = yl + tw; y < y1; y += tw) { c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); }
  for (let x = x0 + tw; x < x1; x += tw) { c.beginPath(); c.moveTo(x, yl); c.lineTo(x, y1); c.stroke(); }
  c.fillStyle = 'rgba(255,250,240,.9)'; c.fillRect(x0, y0, x1 - x0, yl - y0);
  c.fillStyle = 'rgba(43,20,8,.3)'; c.fillRect(x0, yl - 3, x1 - x0, 3);
  c.restore();
}
let swirls = [];
// La paila viva: ondas de luz del caldo en la pared del fondo, vapor que sube y un brillo que cruza el vidrio.
// El color cambia con cada receta y nivel; con fiebre se vuelve arcoíris.
let steam = [];
function drawPot(c) {
  const [x0, y0] = P3(0, 0), [x1, y1] = P3(W, H), pw = x1 - x0, ph = y1 - y0, hue = S.fever > 0 ? (clock * 160) % 360 : (S.L.i * 41 + S.L.k * 110 + 20) % 360, sy = P3(0, H - (S.lvl || 0))[1];
  c.save(); c.beginPath(); c.rect(x0, y0, pw, ph); c.clip(); c.globalCompositeOperation = 'lighter';
  // (sin ondas de luz en la pared: no aportaban y ensuciaban la vista)
  const sw = ((clock * .25) % 1.6) - .3, gx = x0 + pw * sw; const g = c.createLinearGradient(gx - 60, 0, gx + 60, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.save(); c.translate(gx, y0); c.transform(1, 0, -.35, 1, 0, 0); c.fillRect(-60, 0, 120, ph); c.restore();
  c.globalCompositeOperation = 'source-over';
  if (false) steam.push({ x: x0 + Math.random() * pw, y: sy, r: 10 + Math.random() * 14, l: 1 });
  steam = steam.filter(p => (p.l -= .012) > 0); for (const p of steam) { p.y -= 1.1; p.x += Math.sin(clock * 2 + p.r) * .5; p.r += .25; c.fillStyle = `rgba(255,250,240,${.16 * p.l})`; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); }
  c.restore();
}
/* ---------- la cadena: el objetivo a la vista ---------- */
// Fila grande con cada paso de la receta, sus puntos y los platos que pide el chef marcados.
function renderLadder() { const el = $('ladder'); if (el) { el.innerHTML = ''; el.dataset.k = ''; } updLadder(); }
// Una tarjeta grande por pedido: [comida] + [comida] = [plato], con puntos y tiempo. Sin texto difícil.
function updLadder() {
  const el = $('ladder'); if (!el || !S || S.mode !== 'level') return;
  const k = (S.ord || []).map(o => o.id).join(), prev = (el.dataset.k || '').split(',');
  if (el.dataset.k === k) return; el.dataset.k = k;
  const keep = [...el.querySelectorAll('.lplate.done')];   // el plato terminado se queda a la vista aunque llegue el pedido siguiente
  if (!S.ord.length) { el.replaceChildren(...keep); return; }
  el.innerHTML = S.ord.map(o => { const g = o.ings || [o.t]; return `<div class="lplate n${g.length}${o.vip ? ' vip' : ''}${prev.includes(String(o.id)) ? '' : ' enter'}" id="ld${o.id}"><div class="pl">${g.map((t, i) => `<img class="ing${(o.have || [])[i] ? ' on' : ''}" id="sl${o.id}_${i}" alt="${items[t].n}" src="${URLS[t]}">`).join('')}</div></div>`; }).join('');
  for (const c of keep.reverse()) el.prepend(c);
}
function ladderPop(t) { const o = S?.ord?.find(o => (o.ings || [o.t]).includes(t)), e = o && $('ld' + o.id); if (!e) return; replay(e, 'pop'); }
/* ---------- oportunidades: eventos que te ayudan ---------- */
const HELP = [
  ['wild', '¡COMODÍN!', '#4fd2ff', '¡Te paso un comodín: se junta con lo que sea!'],
  ['magnet', '¡IMÁN!', '#ff4fd8', '¡Imán! Las iguales se buscan solitas.'],
  ['tip', '¡PROPINA!', '#f2c230', '¡Llegó una propina! Tócala rápido.'],
];
function helpTick(dt) {
  if (S.dying) return; if (S.magnet > 0) S.magnet = Math.max(0, S.magnet - dt);
  if (S.tip) { const q = S.tip; q.l -= dt; q.y -= 22 * dt; q.x += Math.sin(clock * 2 + q.s) * 30 * dt; if (q.l <= 0) S.tip = null; }
  S.helpT -= dt; if (S.helpT > 0 || S.left < 6 || S.L.goal) return; S.helpT = 22 + Math.random() * 8;
  // si el caldo está alto, lo más probable es que el chef ayude a enfriar
  const k = HELP[Math.floor(Math.random() * HELP.length)][0], h = HELP.find(x => x[0] === k);
  flash(.3); sfx('medal', 1); helperMood('cheer', true);
  if (k === 'wild') S.wildNext = true;
  if (k === 'magnet') S.magnet = 6;
  if (k === 'tip') S.tip = { x: 80 + Math.random() * (W - 160), y: H - Math.max(S.lvl, 60) - 30, l: 6, s: Math.random() * 6 };
}
// imán: las piezas iguales cercanas se atraen
function magnetPull(dt) {
  if (!S.magnet) return; const b = S.b;
  for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) { const A = b[i], B = b[j]; if (A.t !== B.t || A.burnt || B.burnt) continue; const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1; if (d > 220) continue; const f = 900 * dt / d; A.vx += dx * f; A.vy += dy * f; B.vx -= dx * f; B.vy -= dy * f; }
}
/* ---------- tareas que aparecen: cosas que hay que atender con el dedo para seguir jugando ---------- */
// Llegan de a poco según el nivel (nunca todas al principio) y una a la vez. Un toque simple sigue soltando comida:
// frotar (mancha, vapor) o deslizar hacia arriba (gato, bota) sobre la tarea la atiende y no suelta nada.
const CHORES = [[5, 'stain', '¡Frota la mancha!'], [9, 'fog', '¡Frota el vapor!'], [14, 'fly', '¡Aplasta la mosca!'], [19, 'cat', '¡Saca al gato! ↑'], [24, 'boot', '¡Saca la bota! ↑']];
const w2s = (x, y) => { const [qx, qy] = P3(x, y, 30), b = cv.getBoundingClientRect(); return [b.left + qx * b.width / W, b.top + qy * b.height / H]; };
const surfY = () => H - Math.max(S.lvl || 0, 46) + 6;
function rubLayer(kind) {   // capa que se borra de verdad donde pasa el dedo
  const o = document.createElement('canvas'); o.width = W; o.height = H; const g = o.getContext('2d');
  if (kind === 'fog') {   // vapor: nubes difusas sin bordes + gotitas de condensación
    g.filter = 'blur(18px)'; for (let k = 0; k < 26; k++) { const x = Math.random() * W, y = H * (.14 + Math.random() * .4), r = 50 + Math.random() * 70, rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, 'rgba(240,244,248,.55)'); rg.addColorStop(1, 'rgba(240,244,248,0)'); g.fillStyle = rg; g.fillRect(x - r, y - r, r * 2, r * 2); }
    g.filter = 'none'; for (let k = 0; k < 70; k++) { const x = Math.random() * W, y = H * (.15 + Math.random() * .38), r = 1.5 + Math.random() * 3; g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = 'rgba(120,140,160,.25)'; g.beginPath(); g.arc(x + r * .3, y + r * .4, r * .7, 0, 7); g.fill(); }
    g.globalCompositeOperation = 'destination-in'; const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(.06, 'rgba(0,0,0,0)'); v.addColorStop(.2, 'rgba(0,0,0,1)'); v.addColorStop(.45, 'rgba(0,0,0,1)'); v.addColorStop(.62, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    const h2 = g.createLinearGradient(0, 0, W, 0); h2.addColorStop(0, 'rgba(0,0,0,0)'); h2.addColorStop(.18, 'rgba(0,0,0,1)'); h2.addColorStop(.82, 'rgba(0,0,0,1)'); h2.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = h2; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    return { o, g, x: W / 2, y: H * .33, r: W * .55 }; }
  const x = 80 + Math.random() * (W - 160), y = H * (.22 + Math.random() * .28), r = 62; g.translate(x, y);
  g.fillStyle = 'rgba(92,58,16,.92)'; for (let k = 0; k < 10; k++) { const an = Math.random() * 7, d = Math.random() * r * .5; g.beginPath(); g.arc(Math.cos(an) * d, Math.sin(an) * d, r * (.28 + Math.random() * .3), 0, 7); g.fill(); }
  for (let k = 0; k < 4; k++) { const xx = (Math.random() - .5) * r, l = r * (.5 + Math.random() * .7); g.fillRect(xx - 5, 0, 10, l); g.beginPath(); g.arc(xx, l, 7, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(255,230,160,.45)'; g.beginPath(); g.ellipse(-r * .2, -r * .25, r * .24, r * .1, -.4, 0, 7); g.fill(); return { o, g, x, y, r };
}
function choreTick(dt) {
  if (S.mode !== 'level' || S.dying || S.ended) return; const C = S.ch || (S.ch = { t: 20 + Math.random() * 10, n: 0 });
  const k = C.cur; if (k) {
    if (k.kind === 'cat' || k.kind === 'boot') { k.l -= dt; k.x += Math.sin(clock * .9 + k.s) * 36 * dt; k.x = Math.max(60, Math.min(W - 60, k.x)); k.y = surfY(); const [sx, sy] = w2s(k.x, k.y); k.h?.move(sx, sy);
      if (k.kind === 'cat' && k.h?.swim() && (k.mt = (k.mt || 0) - dt) <= 0) { k.mt = 1.4 + Math.random(); sfx('meow'); }
      if (k.l <= 0) { if (k.kind === 'cat') { const v = S.b.filter(b => !b.dead).sort((a, b) => Math.abs(a.x - k.x) - Math.abs(b.x - k.x))[0]; if (v) { S.b = S.b.filter(b => b !== v); bigPop(k.x, k.y - 50, '¡Miau!', '#ffb36a', 26); } sfx('meow'); }
        else { S.lvl += 30; bigPop(k.x, k.y - 50, '¡Subió!', '#ffb36a', 26); }
        k.h?.out(k.x < W / 2 ? -1 : 1); helperMood('nervous', true); choreDone(); } }
    else if (k.kind === 'fly') { k.l -= dt; const tg = k.land; if (!tg) { k.x += Math.cos(clock * 3.1 + k.s) * 140 * dt + Math.sin(clock * 7) * 40 * dt; k.y += Math.sin(clock * 2.3 + k.s) * 110 * dt; k.x = Math.max(30, Math.min(W - 30, k.x)); k.y = Math.max(H * .12, Math.min(surfY() - 30, k.y));
        if (k.l <= 0) k.land = S.b.filter(b => !b.dead && !b.burnt).sort(() => Math.random() - .5)[0] || null; if (k.l <= 0 && !k.land) choreDone(); }
      else { k.x += (tg.x - k.x) * Math.min(1, dt * 4); k.y += (tg.y - R[tg.t] - k.y) * Math.min(1, dt * 4); if (Math.hypot(tg.x - k.x, tg.y - R[tg.t] - k.y) < 6) { tg.burnt = true; bigPop(k.x, k.y - 30, '¡Puaj!', '#ffb36a', 22); helperMood('nervous', true); choreDone(); } }
      if ((k.bz = (k.bz || 0) - dt) <= 0) { k.bz = .5; sfx('tick'); } }
    return; }
  const open = CHORES.filter(([lv]) => S.L.idx >= lv); if (!open.length) return;
  if ((C.t -= dt) > 0 || S.left < 12 || C.n >= 1 + Math.floor((S.L.idx - 5) / 10)) return;   // más tareas por nivel recién a medida que avanzas
  const [lv, kind, tip] = open[Math.floor(Math.random() * open.length)]; C.n++;
  const seen = JSON.parse(localStorage.getItem('paila-chores') || '{}'), first = !seen[kind]; if (first) { seen[kind] = 1; try { localStorage.setItem('paila-chores', JSON.stringify(seen)); } catch (e) { } }
  const say = t => { bigPop(W / 2, H * .3, t, '#ffd35a', first ? 28 : 24); if (first) banner('¡NUEVO!', '#ffd35a', 3); };
  if (kind === 'stain' || kind === 'fog') { const L = rubLayer(kind); C.cur = { kind, L, need: kind === 'fog' ? 1400 : 520, got: 0 }; sfx('splat'); say(tip); }
  else if (kind === 'fly') { C.cur = { kind, x: Math.random() < .5 ? 20 : W - 20, y: H * .2, l: first ? 14 : 10, s: Math.random() * 6 }; say(tip); }
  else { if ((kind === 'cat' && !X3?.cat) || (kind === 'boot' && !X3?.boot)) { C.t = 5; C.n--; return; } const x = 90 + Math.random() * (W - 180), [sx, sy] = w2s(x, surfY()), h = cv.getBoundingClientRect().width * .2;
    const hd = kind === 'cat' ? X3.cat(sx, sy, h) : X3.boot(sx, sy, h * .9); if (!hd) { C.t = 5; C.n--; return; }
    C.cur = { kind, h: hd, x, y: surfY(), l: first ? 12 : 9, s: Math.random() * 6 }; hd.onSplash(() => { sfx('splat'); if (kind === 'cat') sfx('meow'); rings.push({ x, y: surfY(), r: 30, l: .45, c: '#ffffff' }); }); say(tip); }
}
function choreDone(bonus, x, y, msg) { const C = S.ch; C.cur = null; C.t = 28 + Math.random() * 14; if (bonus) { const v = bonus * (S.fever > 0 ? 2 : 1); S.score += v; gainChip(v); bigPop(x, y, msg + ' +' + v, '#7dff7a', 28); sfx('coin', 3); buzz([20, 30, 20]); helperMood('laugh', true); ui(); } }
// gesto: al apoyar el dedo sobre una tarea se decide; tocar la mosca la aplasta, el resto espera ver si frotas o deslizas
let CG = null;
function choreDown(p) {
  const k = S.ch?.cur; if (!k) return 0;
  if (k.kind === 'fly') { const [qx, qy] = P3(k.x, k.y, 10); if ((qx - p.rx) ** 2 + (qy - p.y) ** 2 < 46 ** 2) { sfx('splat'); burst(k.x, k.y, 0, 6); choreDone(30, k.x, k.y, '¡Paf!'); return 2; } return 0; }
  if (k.kind === 'cat' || k.kind === 'boot') { if (!k.h?.swim()) return 0; const [qx, qy] = P3(k.x, k.y - 30, 30); if ((qx - p.rx) ** 2 + (qy - p.y) ** 2 < 75 ** 2) { CG = { k, y0: p.y, x0: p.rx }; return 2; } return 0; }
  const L = k.L, [qx, qy] = P3(L.x, L.y, 30); if ((qx - p.rx) ** 2 + (qy - p.y) ** 2 < (L.r + 20) ** 2 || (k.kind === 'fog' && p.y > H * .08 && p.y < H * .62)) { CG = { k, lx: p.rx, ly: p.y, x0: p.rx, y0: p.y, rub: false }; return 1; }
  return 0;
}
function choreMove(p) {
  if (!CG) return false; const k = CG.k;
  if (k.kind === 'cat' || k.kind === 'boot') { if (CG.y0 - p.y > 50) { k.h?.out(p.rx >= CG.x0 ? 1 : -1); choreDone(k.kind === 'cat' ? 100 : 60, k.x, k.y - 60, k.kind === 'cat' ? '¡Bien!' : '¡Fuera!'); if (k.kind === 'cat') sfx('meow'); CG = null; } return true; }
  if (!CG.rub && Math.hypot(p.rx - CG.x0, p.y - CG.y0) < 16) return false;
  if (!CG.rub) { CG.rub = true; armed = false; }   // ya no es un toque: es frotar, no se suelta comida
  const g = k.L.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; g.lineCap = 'round'; g.lineWidth = 46; g.filter = 'blur(6px)'; g.beginPath(); g.moveTo(CG.lx, CG.ly); g.lineTo(p.rx, p.y); g.stroke(); g.restore();
  k.got += Math.hypot(p.rx - CG.lx, p.y - CG.ly); CG.lx = p.rx; CG.ly = p.y; if ((k.sq = (k.sq || 0) + 1) % 6 === 0) sfx('squeak');
  if (k.got >= k.need) { choreDone(k.kind === 'fog' ? 50 : 40, k.L.x, k.L.y, '¡Limpio!'); CG = null; }
  return true;
}
function drawChores(c) {
  const k = S?.ch?.cur; if (!k) return;
  if (k.L) { const f = Math.max(0, 1 - k.got / k.need); c.save(); c.globalAlpha = .35 + .65 * f; c.drawImage(k.L.o, 0, 0, W, H); c.restore(); rubHint(c, k); }
  else if (k.kind === 'fly') { const [qx, qy] = P3(k.x, k.y, 10); c.save(); c.translate(qx, qy); c.fillStyle = 'rgba(220,235,255,.65)'; const fl = Math.sin(clock * 60) * .4; for (const sd of [-1, 1]) { c.beginPath(); c.ellipse(sd * 7, -6, 8, 4, sd * (.6 + fl), 0, 7); c.fill(); }
    c.fillStyle = '#1a1a1e'; c.beginPath(); c.ellipse(0, 0, 8, 6, 0, 0, 7); c.fill(); c.fillStyle = '#b02a2a'; for (const sd of [-1, 1]) { c.beginPath(); c.arc(sd * 4, -3, 2.6, 0, 7); c.fill(); } c.restore(); }
  else if (k.h?.swim()) { const [qx, qy] = P3(k.x, k.y - 30, 30), f = Math.max(0, k.l / 12); c.save(); c.lineWidth = 7; c.strokeStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.arc(qx, qy, 64, 0, 7); c.stroke();
    c.strokeStyle = f < .25 ? '#ff4a3a' : '#ffd35a'; c.beginPath(); c.arc(qx, qy, 64, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); c.stroke();
    const a = (clock * 1.6) % 1; c.globalAlpha = 1 - a; c.fillStyle = '#fff3dc'; c.strokeStyle = '#2b1408'; c.lineWidth = 4; c.beginPath(); const yy = qy - 80 - a * 26; c.moveTo(qx, yy - 16); c.lineTo(qx + 14, yy + 2); c.lineTo(qx - 14, yy + 2); c.closePath(); c.stroke(); c.fill(); c.restore(); }
}
/* indicador de limpiar: esponja que frota de lado a lado sobre la mancha y anillo que se llena a medida que queda limpio */
function rubHint(c, k) {
  const L = k.L, [qx, qy] = P3(L.x, L.y, 30), stain = k.kind === 'stain', pr = Math.min(1, k.got / k.need), rr = stain ? L.r + 14 : 0;
  c.save();
  if (stain) { const pu = 1 + .05 * Math.sin(clock * 6); c.lineWidth = 7; c.strokeStyle = 'rgba(43,20,8,.55)'; c.setLineDash([10, 9]); c.lineDashOffset = -clock * 30; c.beginPath(); c.arc(qx, qy, rr * pu, 0, 7); c.stroke(); c.setLineDash([]);
    c.strokeStyle = '#7dff7a'; c.lineWidth = 7; c.lineCap = 'round'; if (pr > .01) { c.beginPath(); c.arc(qx, qy, rr * pu, -Math.PI / 2, -Math.PI / 2 + pr * Math.PI * 2); c.stroke(); } }
  const fade = CG?.rub ? .25 : 1; c.globalAlpha = fade;
  const sw = Math.sin(clock * 5.5), sx = qx + sw * (stain ? L.r * .55 : 90), sy = qy + (stain ? 0 : 10) + Math.abs(Math.cos(clock * 5.5)) * -6;
  c.translate(sx, sy); c.rotate(sw * .18);
  c.fillStyle = 'rgba(0,0,0,.3)'; rrect(c, -26, -12, 54, 36, 9); c.fill();
  c.fillStyle = '#ffd84a'; c.strokeStyle = '#2b1408'; c.lineWidth = 3.5; rrect(c, -28, -16, 54, 34, 9); c.fill(); c.stroke();
  c.fillStyle = '#3fae4a'; rrect(c, -28, -16, 54, 11, { tl: 9, tr: 9, bl: 0, br: 0 }); c.fill(); c.stroke();
  c.fillStyle = 'rgba(180,130,10,.55)'; for (const [x, y] of [[-15, 5], [-2, 10], [11, 3], [16, 11], [-20, 12]]) { c.beginPath(); c.arc(x, y, 2.3, 0, 7); c.fill(); }
  c.rotate(-sw * .18); c.globalAlpha = fade * .9; c.fillStyle = '#ffffff'; for (let i = 0; i < 3; i++) { const a = (clock * 1.3 + i / 3) % 1; c.globalAlpha = fade * (1 - a); c.beginPath(); c.arc(-30 + i * 28, -24 - a * 30, 4 + a * 5, 0, 7); c.fill(); }
  c.restore();
}
function rrect(c, x, y, w, h, r) { if (typeof r === 'number') r = { tl: r, tr: r, bl: r, br: r }; c.beginPath(); c.moveTo(x + r.tl, y); c.lineTo(x + w - r.tr, y); c.quadraticCurveTo(x + w, y, x + w, y + r.tr); c.lineTo(x + w, y + h - r.br); c.quadraticCurveTo(x + w, y + h, x + w - r.br, y + h); c.lineTo(x + r.bl, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r.bl); c.lineTo(x, y + r.tl); c.quadraticCurveTo(x, y, x + r.tl, y); c.closePath(); }
function choreEnd() { const k = S?.ch?.cur; if (k?.h) k.h.remove(); if (S?.ch) S.ch.cur = null; CG = null; }
function tapTip(p) {
  const q = S.tip; if (!q) return false; const [qx, qy] = P3(q.x, q.y, 30); if ((qx - p.rx) ** 2 + (qy - p.y) ** 2 > 42 ** 2) return false;
  S.tip = null; const v = 150 * (S.fever > 0 ? 2 : 1); S.score += v; bigPop(q.x, q.y, `+${v}`, '#f2c230', 44); gainChip(v); coins(q.x, q.y, 24); sfx('jackpot'); helperMood('laugh', true);
  if (!S.fever) { S.fev = Math.min(1, S.fev + .5); if (S.fev >= 1) feverOn(); } ui(); return true;
}
function drawHelp(c) {
  // comodín: arcoíris girando alrededor
  for (const o of S.b) if (o.wild) { const [qx, qy] = P3(o.x, o.y, R[o.t]), r0 = rad(o) + 6; c.lineWidth = 5; for (let k = 0; k < 6; k++) { c.strokeStyle = `hsl(${(k * 60 + clock * 240) % 360},90%,60%)`; c.beginPath(); c.arc(qx, qy, r0, k * Math.PI / 3 + clock * 3, (k + 1) * Math.PI / 3 + clock * 3); c.stroke(); } c.font = "15px 'Lilita One',system-ui,sans-serif"; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#2b1408'; c.strokeText('comodín', qx, qy - r0 - 6); c.fillStyle = '#fff'; c.fillText('comodín', qx, qy - r0 - 6); }
  // pieza en la mano: si es comodín, que se vea antes de soltarla
  // imán: anillos que se cierran en las piezas
  if (S.magnet > 0) { c.save(); c.strokeStyle = '#ff4fd8'; c.lineWidth = 4; c.setLineDash([6, 6]); c.lineDashOffset = -clock * 40; const done = new Set();   // imán: una línea rosada une cada comida con su igual más cercana (se ve hacia dónde se van a juntar)
    for (const o of S.b) { if (o.dead || o.burnt || done.has(o)) continue; let best = null, bd = 1e9; for (const q of S.b) if (q !== o && q.t === o.t && !q.dead && !q.burnt) { const d = Math.hypot(q.x - o.x, q.y - o.y); if (d < bd) { bd = d; best = q; } } if (!best) continue; done.add(o); done.add(best); const [ax1, ay1] = P3(o.x, o.y, R[o.t]), [bx1, by1] = P3(best.x, best.y, R[best.t]); c.globalAlpha = .85; c.beginPath(); c.moveTo(ax1, ay1); c.lineTo(bx1, by1); c.stroke(); c.setLineDash([]); for (const [qx, qy, oo] of [[ax1, ay1, o], [bx1, by1, best]]) { c.beginPath(); c.arc(qx, qy, rad(oo) + 5, 0, 7); c.stroke(); } c.setLineDash([6, 6]); }
    c.restore(); }
  // propina: bolsita dorada que sube
  if (S.tip) { const q = S.tip, [qx, qy] = P3(q.x, q.y, 30), pl = 1 + .08 * Math.sin(clock * 10); c.save(); c.translate(qx, qy); c.scale(pl, pl); const g = c.createRadialGradient(0, 0, 4, 0, 0, 46); g.addColorStop(0, 'rgba(255,230,120,.8)'); g.addColorStop(1, 'rgba(255,230,120,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 46, 0, 7); c.fill(); c.fillStyle = '#c8901e'; c.beginPath(); c.ellipse(0, 6, 22, 20, 0, 0, 7); c.fill(); c.fillStyle = '#f2c230'; c.beginPath(); c.ellipse(0, 4, 20, 18, 0, 0, 7); c.fill(); c.fillStyle = '#a8741a'; c.fillRect(-8, -18, 16, 6); c.font = "20px 'Lilita One',system-ui,sans-serif"; c.textAlign = 'center'; c.fillStyle = '#6b4510'; c.fillText('$', 0, 12); c.lineWidth = 4; c.strokeStyle = '#2b1408'; c.font = "16px 'Lilita One',system-ui,sans-serif"; c.strokeText('¡tócala!', 0, -26); c.fillStyle = '#fff6df'; c.fillText('¡tócala!', 0, -26); c.restore(); }
}
function drawFx(c) {
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const o of S.b) {
    const g = Math.max(o.glow || 0, o.gold ? .55 + .25 * Math.sin(clock * 6 + o.id) : 0); if (g <= .02) continue;
    const [qx, qy] = P3(o.x, o.y, R[o.t]), rr = rad(o) * (1.5 + .3 * (1 - (o.glow || 0))), col = o.gold ? '255,205,60' : '255,240,170';
    const gr = c.createRadialGradient(qx, qy, rr * .3, qx, qy, rr); gr.addColorStop(0, `rgba(${col},${.55 * g})`); gr.addColorStop(1, `rgba(${col},0)`); c.fillStyle = gr; c.beginPath(); c.arc(qx, qy, rr, 0, 7); c.fill();
    if (o.gold || o.glow > .3) for (let k = 0; k < 3; k++) { const an = clock * 3 + k * 2.1 + o.id, px = qx + Math.cos(an) * rad(o) * 1.05, py = qy + Math.sin(an) * rad(o) * 1.05; c.fillStyle = `rgba(255,255,220,${.9 * g})`; c.save(); c.translate(px, py); c.rotate(an); star(c, 4 + 2 * g); c.restore(); }
  }
  for (const w of swirls) {
    const q = 1 - w.l / .32, e = q * q, [ax, ay] = P3(w.ax + (w.x - w.ax) * e, w.ay + (w.y - w.ay) * e, w.r), [bx, by] = P3(w.bx + (w.x - w.bx) * e, w.by + (w.y - w.by) * e, w.r), [cx, cy] = P3(w.x, w.y, w.r);
    c.globalAlpha = 1 - q; c.strokeStyle = w.c; c.lineWidth = 6; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(cx, cy - w.r, bx, by); c.stroke();
    const gr = c.createRadialGradient(cx, cy, 0, cx, cy, w.r * (1 + q)); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.beginPath(); c.arc(cx, cy, w.r * (1 + q), 0, 7); c.fill();
  }
  c.restore(); c.globalAlpha = 1;
  for (const o of S.b) if (o.chili) {
    const [qx, qy] = P3(o.x, o.y, R[o.t]), r0 = rad(o) + 6 + 3 * Math.sin(clock * (10 + (6 - o.fuse) * 3));
    c.strokeStyle = o.fuse < 2 ? '#ff2a1a' : '#ff8a3a'; c.lineWidth = 3; c.setLineDash([6, 5]); c.beginPath(); c.arc(qx, qy, r0, 0, 7); c.stroke(); c.setLineDash([]);
    c.save(); c.translate(qx, qy - r0 - 10); c.rotate(-.5); c.fillStyle = '#d52b1e'; c.beginPath(); c.ellipse(0, 0, 6, 13, 0, 0, 7); c.fill(); c.fillStyle = '#2f7d32'; c.fillRect(-2, -16, 4, 5); c.restore();
    c.font = "16px 'Lilita One',system-ui,sans-serif"; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#2b1408'; c.strokeText(Math.ceil(o.fuse), qx, qy + 5); c.fillStyle = '#fff6df'; c.fillText(Math.ceil(o.fuse), qx, qy + 5);
  }
}
// Letrero grande tipo tragamonedas.
/* reiniciar una animación CSS sin que el teléfono tenga que recalcular toda la página: antes cada efecto hacía
   "quitar clase + leer offsetWidth", y una mezcla grande hacía eso 6-8 veces seguidas en el mismo instante.
   Ahora se juntan y se reinician todas de una vez, al terminar lo que está pasando */
const RPQ = new Map(); let rpOn = false;
function replay(e, cls) { if (!e) return; RPQ.set(e, cls); if (!rpOn) { rpOn = true; queueMicrotask(rpFlush); } }
function rpFlush() {
  rpOn = false; const L = [...RPQ]; RPQ.clear();
  const again = L.filter(([e, cls]) => e.classList.contains(cls));
  for (const [e, cls] of L) if (!e.classList.contains(cls)) e.classList.add(cls);
  for (const [e] of again) for (const a of e.getAnimations()) if (a.effect?.getTiming().iterations !== Infinity) { a.cancel(); a.play(); }
}
function banner(txt, col, pr = 2) { mark('letrero'); const b = $('banner'); if (!b || !gate(pr, 1.3, () => banner(txt, col, pr))) return; b.textContent = txt; b.style.setProperty('--bc', col || '#ffd35a'); replay(b, 'on'); }
function flash(a) { mark('destello'); const f = $('flash'); if (!f || RM) return; f.style.setProperty('--fa', a || .5); if (!f.dataset.end) { f.dataset.end = 1; f.addEventListener('animationend', () => f.classList.remove('on')); } replay(f, 'on'); }   /* al terminar se apaga del todo: la mezcla de luz (screen) solo existe mientras brilla */
// Monedas que saltan y giran.
// Aviso de evento: una etiqueta fija en el borde de la olla que dice qué pasó y por qué (y cuánto dura si tiene tiempo).
const EVT = { wild: ['🌈', 'Comodín: se junta con cualquiera', 8], magnet: ['🧲', 'Imán: las iguales se acercan solas', 6], tip: ['💰', 'Propina: tócala (+150)', 6], fever: ['🔥', 'Fiebre: todo vale el doble', 8], serve: ['🍽️', '', 3.2], triple: ['✨', '3 iguales: subió dos niveles', 2.4] };
let chipT = 0, chipDur = 0;
function evChip(k, txt, pr = 2) { const e = $('evchip'), d = EVT[k]; if (!e || !d || !gate(pr, Math.min(d[2], 2.6), () => evChip(k, txt, pr))) return; e.classList.remove('mini'); e.innerHTML = `<b>${d[0]}</b><span>${txt || d[1]}</span><i></i>`; chipT = chipDur = d[2]; e.classList.add('on'); e.classList.toggle('timed', k !== 'serve' && k !== 'triple'); }
function evChipTick(dt) { if (chipT <= 0) return; chipT -= dt; const e = $('evchip'); if (!e) return; const bar = e.querySelector('i'); if (bar) bar.style.width = Math.max(0, 100 * chipT / chipDur) + '%'; if (chipDur - chipT > 2.6) e.classList.add('mini'); if (chipT <= 0) e.classList.remove('on'); }   // pasado su turno queda solo el ícono y la barra
// Turnos de texto: en pantalla hay UNA sola cosa escrita a la vez (aviso, cartel grande, globo del chef o etiqueta).
// Prioridad: 3 = instrucción o peligro (espera su turno si hay otra cosa), 2 = evento (se descarta si está ocupado),
// 1 = charla del chef (además, como mucho una cada 9 s). Entre un texto y el siguiente queda una pausa corta.
let msgEnd = 0, msgPr = 0, msgQ = null, chatT = -99;
const nowS = () => performance.now() / 1000;
function msgClear() { for (const id of ['toast', 'banner', 'bubble']) $(id)?.classList.remove('on', 'long'); const e = $('evchip'); if (e && !e.classList.contains('mini')) e.classList.remove('on'); }
function gate(pr, dur, again) {
  const t = nowS();
  if ($('tapHint')?.classList.contains('on') && pr < 3) return false;
  if (pr <= 1 && t - chatT < 9) return false;
  if (t < msgEnd && pr <= msgPr) { if (pr >= 3 && again) msgQ = { f: again, until: t + 6 }; return false; }
  if (t < msgEnd) msgClear();
  msgEnd = t + dur + .7; msgPr = pr; if (pr <= 1) chatT = t; return true;
}
function msgTick() { if (msgQ && nowS() >= msgEnd) { const q = msgQ; msgQ = null; if (nowS() < q.until) { msgPr = 0; q.f(); } } }
function coins(x, y, n) { mark('monedas'); if (RM) n = Math.min(n, 5); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, sp = 220 + Math.random() * 320; parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: 1 + Math.random() * .6, c: '#f2c230', r: 6 + Math.random() * 3, coin: 1, rot: Math.random() * 7, vr: 8 + Math.random() * 10, g: 900 }); } sfx('coin', Math.min(8, Math.ceil(n / 4))); }
// Comandas: cada una pide un plato con su barra; el plato se sirve solo apenas está en la paila.
function renderOrders() {
  const el = $('tks'); if (!el) return;
  if (!S || S.mode !== 'level') { el.innerHTML = ''; return; }
  const keep = new Set(S.ord.map(o => 'tk' + o.id));
  el.querySelectorAll('.tk:not(.done):not(.gone)').forEach(t => { if (!keep.has(t.id)) t.remove(); });
  for (const o of S.ord) {
    if ($('tk' + o.id)) continue;
    const d = document.createElement('div'); d.className = 'tk in' + (o.vip ? ' vip' : ''); d.id = 'tk' + o.id;
    d.innerHTML = `<img class="dish" alt="" src="${URLS[o.t]}"><div class="tx"><b>${items[o.t].n}</b><span>2 × <img alt="" src="${URLS[o.t - 1]}"> <em>+${o.pts}</em></span></div><div class="tb"><i></i></div>`;
    el.appendChild(d);
  }
  updLadder();
  if (!S.ord.length && !el.querySelector('.tk')) el.innerHTML = '<p class="tkw">El chef está pensando…</p>';
  else el.querySelector('.tkw')?.remove();
}
function newOrder() {
  // un pedido es una tarea: nada que te pase el pudú (bajo SPAWN_MAX) ni nada que ya esté en la olla o en otro pedido
  const L = S.L, inPot = new Set(S.b.filter(b => !b.dead).map(b => b.t)), busy = new Set(S.ord.flatMap(o => o.ings || [o.t]));
  const okT = k => k >= SPAWN_MAX && !inPot.has(k) && !busy.has(k), free = L.pool.filter(okT), opts = free.length ? free : [L.t + 1, L.t + 2].filter(k => k < items.length && okT(k));   // si ya está en la olla, pide el plato que sigue
  if (!opts.length) return;
  const t = S.got + S.lost === 0 && !S.ord.length ? opts[0] : opts[Math.floor(Math.random() * opts.length)];
  const nx = L.idx < 3 ? 1 : L.idx < 9 ? (Math.random() < .5 ? 1 : 2) : 2, low = [...Array(t).keys()].filter(k => k >= Math.max(SPAWN_MAX, t - 3) && okT(k)).sort(() => Math.random() - .5).slice(0, nx);
  const ings = [t, ...low].sort((a, b) => a - b), vip = S.R.vip && Math.random() < .35, tt = ((TT[t] || 70) * L.tk + 9 * low.length) * (vip ? .75 : 1);
  S.ord.push({ id: nid++, t, ings, have: ings.map(() => false), l: tt, tt, pts: Math.round((SC[t] + low.reduce((a, k) => a + SC[k], 0)) * (vip ? 12 : 5)), vip }); { const o = S.ord[S.ord.length - 1], S0 = S; setTimeout(() => { if (S === S0 && S.ord.includes(o) && (o.ings || [o.t]).every((_, i) => { const e = $('sl' + o.id + '_' + i); return e?.complete && e.naturalWidth; })) dishWarm(o); }, 1200); } swapBanned(); sfx('neworder');   // tarea nueva: su propio timbre
  sfx('whoosh'); buzz(15); renderOrders(); CH?.chefThrow?.(1);
}
function orderTick(dt) {
  if (S.dying || S.ended) return;
  S.ordT -= dt;
  if (S.ordT <= 0 && S.ord.length < S.L.max && S.left > 6) { newOrder(); S.ordT = S.ord.length < 2 ? GAP[0] : GAP[1]; }
  for (const o of [...S.ord]) {
    o.l -= dt; const f = Math.max(0, o.l / o.tt), el = $('tk' + o.id);
    $('ld' + o.id)?.classList.toggle('hurry', f < .25);
    if (el) { const b = el.querySelector('.tb i'); b.style.width = (f * 100).toFixed(1) + '%'; b.style.background = f < .25 ? '#d6271b' : f < .5 ? '#e8a23a' : '#4c9a2a'; el.classList.toggle('hurry', f < .25); }
    if (o.l <= 0) orderLost(o);
    else {   // la comida pedida tiene que caer y quedar apoyada; se marca un momento (anillo dorado + ✓) y recién ahí vuela al pedido
      const g = o.ings || [o.t]; o.have = o.have || g.map(() => false);
      g.forEach((t, i) => { if (o.have[i] || o.fin) return; const key = o.id + ':' + i;
        const p = S.b.find(b => b.t === t && !b.dead && !b.burnt && (!b.srvO || b.srvO === key));
        if (p) { const still = p.age > .45 && Math.hypot(p.vx, p.vy) < 110; if (still || p.srv) { p.srvO = key; p.srv = (p.srv || 0) + dt; if (p.srv >= .5) collect(p, o, i); } } });
    }
    if (S.dying) return;
  }
}
function orderLost(o) {
  S.ord = S.ord.filter(x => x !== o); S.lost++; madUp(1); const el = $('tk' + o.id);
  if (el) { el.classList.add('gone'); setTimeout(() => el.remove(), 900); }
  S.ordT = Math.max(1, S.ord.length ? S.ordT : Math.min(S.ordT, 2));
  SFX.warn(); buzz([60, 40, 60]); shake = 10; S.lvl += 12; helperMood('cry', true); S.fev = Math.max(0, S.fev - .3); renderOrders(); ui(); chefSay(pick('lost'), 2);
}
function checkMissions() {
  let hit = false;
  S.ms.forEach((m, i) => {
    m.p = mProg(S, m, combo);
    if (m.p >= mGoal(m)) {
      S.done++; D.stats.miss++; S.score += m.rw; hit = true;
      let extra = ''; /* cuchara desactivada por ahora */
      toast(`¡Encargo listo! +${m.rw}${extra}`);
      const nm = mkMission(S, items); nm.id = nid++; nm.fresh = 1; if (S.R.patience) nm.ttl = nm.tt = Math.max(30, 55 - S.done * 2); S.ms[i] = nm;
      flagBurst(); SFX.huifa(); buzz([30, 40, 30]); track('mission', { k: m.k, lv: S.done });
    }
  });
  if (hit) { save(); S.ms.forEach(m => m.p = mProg(S, m, combo)); renderMissions(); ui(); }
  else S.ms.forEach(m => { const el = $('ms' + m.id); if (el) el.querySelector('.bar i').style.width = Math.round(100 * m.p / mGoal(m)) + '%'; });
}
function toast(s, long, pr = 2) { const t = $('toast'); if (!gate(pr, long ? 4 : 2.2, () => toast(s, long, pr))) return; t.textContent = s; t.classList.toggle('long', !!long); replay(t, 'on'); }

/* ---------- control ---------- */
const is3 = () => !!(R3 && S && R3.has(S.menu));
const P3 = (x, y, r) => is3() ? R3.proj(x, y, r) : [x, y];
// x = posición en el mundo (para apuntar), rx/y = posición en el lienzo (para tocar piezas y ladrones)
function px(e) { const b = cv.getBoundingClientRect(), rx = (e.clientX - b.left) / b.width * W, y = (e.clientY - b.top) / b.height * H, x = is3() ? R3.unprojX(rx, SPAWN, R[S.cur]) : rx; return { x: Math.max(0, Math.min(W, x)), y, rx }; }
/* apuntar como una honda: sostienes una comida (la que espera o una de la olla), estiras hacia atrás y sale para el lado contrario.
   Mientras más atrás, más fuerza. La línea de puntos es el camino que va a hacer. */
let AIM = null;   // { o: comida de la olla | null = la que espera, sx, sy: dónde apoyó el dedo, x, y, on, k: fuerza 0..1, v: [vx, vy], path, hit }
const PULL0 = 12, HOP = 380;
function pieceAt(p) {
  let best = null, bd = 1e9; for (const o of S.b) { if (o.dead || o.chili) continue; const [qx, qy] = P3(o.x, o.y, R[o.t]), d = Math.hypot(qx - p.rx, qy - p.y), r = rad(o) * 1.15 + 6; if (d < r && d < bd) { bd = d; best = o; } } return best;
}
function waitXY() { const r = R[S.cur]; return [Math.max(r, Math.min(W - r, ax)), SPAWN + HOLD_DROP * Math.min(1, hold / HOLD), r]; }
/* ¿esta comida se junta con la que espera arriba? (misma comida, o alguna de las dos es comodín) */
const fitsCur = o => S.cur != null && !o.burnt && (o.t === S.cur || o.wild || S.wildNext);
function aimStart(p, e, o) {
  const b = cv.getBoundingClientRect(), k = W / b.width, room = (innerHeight - e.clientY - 10) * k;   /* cerca del borde de abajo no hay dónde estirar: ahí la fuerza llega antes */
  AIM = { o, sx: p.rx, sy: p.y, x: p.rx, y: p.y, room: Math.max(56, Math.min(125, room)), on: false, k: 0, v: [0, 0], t0: performance.now(), st: 0 };
}
function aimMove(p) {
  const g = AIM; g.x = p.rx; g.y = p.y; const dx = g.sx - p.rx, dy = g.sy - p.y, d = Math.hypot(dx, dy), max = PULL0 + (dy < 0 ? g.room + (125 - g.room) * Math.min(1, Math.abs(dx) / d) : 125);
  if (!g.on && d > PULL0 + 4) { g.on = true; tapHint(false); buzz(12); sfx('click'); if (g.o) g.o.sv += .25; }
  g.d = d; g.k = Math.max(0, Math.min(1, (d - PULL0) / (max - PULL0))); g.off = d < PULL0; if (!g.off) g.pull = 1; g.ux = d ? dx / d : 0; g.uy = d ? dy / d : 0;
  const q = Math.round(g.k * 6); if (g.on && q !== g.st) { if (q > g.st) { sfx('tick'); buzz(q === 6 ? 22 : 6); } g.st = q; }   /* se siente cómo se tensa */
}
/* puntería: si el lanzamiento ya iba bien hacia la comida igual de arriba y le faltaba poco, llega */
function assist(o, vx, vy) {
  if (!fitsCur(o) || vy > -250) return [vx, vy]; const [wx, wy, r] = waitXY(), d = Math.max(0, o.y - wy - r * .8), need = Math.sqrt(2 * G * d) + 80; if (-vy < need * .72) return [vx, vy];
  vy = Math.min(vy, -need); const t = (-vy - Math.sqrt(Math.max(0, vy * vy - 2 * G * d))) / G || .05, miss = wx - (o.x + vx * t); if (Math.abs(miss) < r * 2.6) vx += miss / Math.max(.05, t); return [vx, vy];
}
function aimCalc() {   // velocidad de salida y camino simulado con la misma gravedad de la olla
  const g = AIM, o = g.o, sp = o ? 330 + g.k * 1000 : 230 + g.k * 1150; let vx = g.ux * sp, vy = g.uy * sp, x, y, r, t, wild;
  if (o) { [vx, vy] = assist(o, vx, vy); x = o.x; y = o.y; r = rad(o); t = o.t; wild = o.wild; } else { [x, y, r] = waitXY(); t = S.cur; wild = S.wildNext; vy = Math.max(-HOP, vy); }
  g.v = [vx, vy]; const P = g.path = [[x, y]], dt = 1 / 90, fl = H - (S.lvl || 0) - r, wt = o && fitsCur(o) ? waitXY() : null, near = [], sv = Math.hypot(vx, vy) || 1; g.hit = null;
  for (const q of S.b) { if (q === o || q.dead) continue; const dx = q.x - x, dy = q.y - y, d = Math.hypot(dx, dy) || 1; if (d < r + rad(q) + 3) { if ((dx * vx + dy * vy) / (d * sv) < .6) continue; } near.push(q); }   /* las que ya toca y no están adelante no estorban */
  for (let i = 0, wall = 0; i < 130; i++) {
    vy += G * dt; x += vx * dt; y += vy * dt; if (x < r || x > W - r) { x = x < r ? r : W - r; vx *= -.35; if (++wall > 1) break; } if (y > fl) { P.push([x, fl]); break; } P.push([x, y]);
    if (wt && Math.hypot(x - wt[0], y - wt[1]) < r + wt[2] * .9) { g.hit = { x: wt[0], y: wt[1], r: wt[2], ok: true }; break; }
    const q = near.find(q => Math.hypot(q.x - x, q.y - y) < r + rad(q)); if (q) { g.hit = { x: q.x, y: q.y, r: rad(q), ok: !q.burnt && !o?.burnt && (q.t === t || q.wild || wild) }; break; }
  }
}
function aimEnd(e) {
  const g = AIM; AIM = null; if (!g) return; const tap = performance.now() - g.t0 < 260;
  if (!g.on) { if (tap && g.o) ax = px(e).x; if (tap || !g.o) drop(); return; }   /* toque corto: suelta comida como siempre */
  if (g.off) { if (!g.pull && !g.o) drop(); return; }   /* devolvió el dedo a donde partió: se arrepintió */
  AIM = g; aimCalc(); AIM = null; const [vx, vy] = g.v, o = g.o; sfx('whoosh'); buzz(10 + g.k * 20 | 0);
  if (o) { if (o.dead || !S.b.includes(o)) return; o.vx = vx; o.vy = vy; o.sv -= 1.5 * g.k; if (vy < -60) o.toss = clock; return; }
  const x0 = ax, go = () => { if (scr !== 'play' || !S || cool > 0) return; const n = S.b.length; ax = x0; drop(); const w = S.b[S.b.length - 1]; if (S.b.length > n && w.drop) { w.vx = vx; w.vy = vy; } }; cool > 0 ? setTimeout(go, cool * 1000 + 30) : go();
}
const aimStop = () => { AIM = null; armed = false; };
function aimDraw(c) {
  const g = AIM; if (!g?.on || (g.o && (g.o.dead || !S.b.includes(g.o)))) return; if (!g.off) aimCalc();
  const o = g.o, [wx, wy, wr] = o ? [o.x, o.y, rad(o)] : waitXY(), [qx, qy] = P3(wx, wy, wr), [ex] = P3(wx + wr, wy, wr), r = Math.abs(ex - qx) || wr, col = `hsl(${118 - g.k * 118},92%,${58 - g.k * 4}%)`, INK = '#2b1408';
  c.save(); c.lineCap = c.lineJoin = 'round'; c.setLineDash([]);
  if (g.off) { c.strokeStyle = INK; c.lineWidth = 9; const q = r + 8 + (RM ? 0 : 3 * Math.sin(clock * 9)); c.beginPath(); c.arc(qx, qy, q, 0, 7); c.stroke(); c.strokeStyle = '#ffd35a'; c.lineWidth = 5; c.stroke(); c.restore(); return; }   /* lista para estirar */
  // elástico: dos tiras desde la comida hasta donde va el dedo
  { const L = Math.min(g.d, 150), hx = qx - g.ux * L, hy = qy - g.uy * L, nx = -g.uy * r * .8, ny = g.ux * r * .8;
    for (const [w, k] of [[11, INK], [6, '#e8574a']]) { c.strokeStyle = k; c.lineWidth = w * (1 - g.k * .3); c.beginPath(); c.moveTo(qx + nx, qy + ny); c.lineTo(hx, hy); c.lineTo(qx - nx, qy - ny); c.stroke(); }
    c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(hx, hy, 11 + g.k * 4, 0, 7); c.fill(); c.stroke(); }
  // fuerza: anillo que se llena alrededor de la comida
  c.strokeStyle = 'rgba(43,20,8,.75)'; c.lineWidth = 10; c.beginPath(); c.arc(qx, qy, r + 8, 0, 7); c.stroke(); c.strokeStyle = col; c.lineWidth = 6; c.beginPath(); c.arc(qx, qy, r + 8, -Math.PI / 2, -Math.PI / 2 + Math.max(.03, g.k) * Math.PI * 2); c.stroke();
  // camino: puntos que avanzan, más gordos con más fuerza
  const pts = []; let acc = 0, px0 = qx, py0 = qy; const gap = 17, off = RM ? 0 : (clock * (50 + g.k * 90)) % gap; let next = r + 12 + off;
  for (let i = 1; i < g.path.length; i++) { const [x, y] = P3(g.path[i][0], g.path[i][1], wr), d = Math.hypot(x - px0, y - py0); while (d && acc + d >= next) { const k = (next - acc) / d; pts.push([px0 + (x - px0) * k, py0 + (y - py0) * k]); next += gap; } acc += d; px0 = x; py0 = y; }
  const n = pts.length, s0 = 4.2 + g.k * 2.4, rr = i => s0 * (1 - .45 * i / Math.max(8, n)); c.fillStyle = INK; for (let i = 0; i < n; i++) { c.beginPath(); c.arc(pts[i][0], pts[i][1], rr(i) + 2.4, 0, 7); c.fill(); } c.fillStyle = col; for (let i = 0; i < n; i++) { c.beginPath(); c.arc(pts[i][0], pts[i][1], rr(i), 0, 7); c.fill(); }
  // flecha a la salida
  { const vL = Math.hypot(...g.v) || 1, ux = g.v[0] / vL, uy = g.v[1] / vL, f = r + 20 + g.k * 16, tx = qx + ux * (f + 13), ty = qy + uy * (f + 13), z = 10 + g.k * 5; c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx - ux * z * 1.5 - uy * z, ty - uy * z * 1.5 + ux * z); c.lineTo(tx - ux * z * 1.5 + uy * z, ty - uy * z * 1.5 - ux * z); c.closePath(); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); c.fillStyle = col; c.fill(); }
  // adónde llega: anillo dorado si se van a juntar, silueta si no
  if (g.hit?.ok) { const [hx, hy] = P3(g.hit.x, g.hit.y, g.hit.r), rr = g.hit.r + 6 + (RM ? 0 : 3 * Math.sin(clock * 12)); for (const [w, k] of [[10, INK], [6, '#ffd35a']]) { c.lineWidth = w; c.strokeStyle = k; c.beginPath(); c.arc(hx, hy, rr, 0, 7); c.stroke(); } }
  else if (g.path.length > 9) { const e = g.path[g.path.length - 1], [hx, hy] = P3(e[0], e[1], wr); c.globalAlpha = .8; c.setLineDash([7, 7]); c.lineWidth = 4; c.strokeStyle = '#fff3dc'; c.beginPath(); c.arc(hx, hy, r * .9, 0, 7); c.stroke(); }
  c.restore();
}
/* en un espacio vacío: si deslizas al tiro, mueve la comida que espera; si sostienes el dedo un momento (o tiras hacia arriba o abajo), la estiras */
let SL = null;
function holdAim() { if (!armed || !SL || SL.mv || CG || cool > 0 || S.dying || performance.now() - SL.t < 260) return; armed = false; aimStart({ rx: SL.x, y: SL.y }, { clientY: SL.cy }, null); AIM.on = AIM.off = true; buzz(12); sfx('click'); tapHint(false); }
cv.addEventListener('pointermove', e => {
  const p = px(e); if (CG && choreMove(p)) { SL = null; return; } if (AIM) return aimMove(p);
  if (armed && SL && !CG && !S.dying) { if (Math.abs(p.y - SL.y) > 26 && Math.abs(p.y - SL.y) > Math.abs(p.rx - SL.x) * .9) { const y0 = SL.y; armed = false; aimStart({ rx: SL.x, y: y0 }, { clientY: e.clientY - (p.y - y0) * cv.getBoundingClientRect().height / H }, null); return aimMove(p); }
    if (Math.hypot(p.rx - SL.x, p.y - SL.y) > 9) SL.mv = 1; if (Math.abs(p.rx - SL.x) > 14) { SL.x = p.rx; SL.y += (p.y - SL.y) * .5; } }
  ax = p.x;
});
cv.addEventListener('pointerdown', e => {
  if (scr !== 'play' || AIM) return; e.preventDefault(); const p = px(e);
  if (scareThief(p)) return;
  if (S.mode === 'level' && (tapChili(p) || tapTip(p))) return;
  const cd = S.mode === 'level' ? choreDown(p) : 0; if (cd === 2) return;   // mosca aplastada o gato/bota agarrado: no se suelta comida
  if (aim) {
    const o = S.b.find(o => { const [qx, qy] = P3(o.x, o.y, R[o.t]); return (qx - p.rx) ** 2 + (qy - p.y) ** 2 < rad(o) ** 2; });
    if (o) { S.b = S.b.filter(x => x !== o); burst(o.x, o.y, o.t, 16); rings.push({ x: o.x, y: o.y, r: R[o.t] * .6, l: .45, c: '#ffffff' }); S.spoons--; SFX.spoon(); buzz(20); track('spoon', { t: o.t }); }
    aim = false; cv.classList.remove('aim'); $('spoonB').classList.remove('on'); ui(); return;
  }
  try { cv.setPointerCapture(e.pointerId); } catch (_) { }
  if (!S.dying && !cd) { const [wx, wy, r] = waitXY(), [qx, qy] = P3(wx, wy, r); if (cool <= 0 && Math.hypot(qx - p.rx, qy - p.y) < r * 1.25 + 12) return aimStart(p, e, null); const o = pieceAt(p); if (o) return aimStart(p, e, o); }
  armed = true; SL = { x: p.rx, y: p.y, cy: e.clientY, t: performance.now() }; ax = p.x;
});
cv.addEventListener('pointerup', e => { CG = null; if (AIM) return aimEnd(e); if (!armed) return; armed = false; ax = px(e).x; drop(); });
cv.addEventListener('pointercancel', () => { CG = null; aimStop(); });
$('spoonB').onclick = () => {
  if (scr !== 'play' || !S || S.spoons <= 0) return; aInit(); aim = !aim; cv.classList.toggle('aim', aim); $('spoonB').classList.toggle('on', aim);
  if (aim) toast('Toca la pieza que quieres sacar con la cuchara', false, 3);
};
addEventListener('keydown', e => {
  if (e.key === 'Escape' || e.key === 'p') { if (aim) { aim = false; cv.classList.remove('aim'); $('spoonB').classList.remove('on'); return; } if (scr === 'play') $('pauseB').click(); else if (scr === 'pause') $('resumeB').click(); return; }
  if (scr !== 'play') return;
  if (e.key === 'ArrowLeft') { ax -= 14; e.preventDefault(); } else if (e.key === 'ArrowRight') { ax += 14; e.preventDefault(); } else if (e.key === ' ' || e.key === 'ArrowDown') { drop(); e.preventDefault(); }
  ax = Math.max(0, Math.min(W, ax));
});
/* ---------- eventos de la partida ---------- */
const THIEF = { fonda: 'quiltro', sangucheria: 'quiltro', almuerzo: 'quiltro', once: 'gato', dulces: 'gato', pascua: 'gato', campo: 'zorro', costa: 'gaviota' };
const THIEF_N = { quiltro: 'un quiltro', gato: 'un gato', zorro: 'un zorro chilote', gaviota: 'una gaviota' };
const TY = 118;
let ev = null, evT = 30;
function evReset() { aimStop(); if (ev?.k === 'ladeo') cv.style.transform = ''; if (ev?.k === 'perrito') dogOut(); ev = null; evT = 26 + Math.random() * 14; fxWind = 0; fxQuake = 0; fxCueca = 0; }
function evStart() {
  const small = S.b.filter(o => o.t <= 1 && o.age > 2 && !o.burnt), opts = ['cueca'];
  if (S.R.quake) opts.push('temblor'); if (S.R.wind) opts.push('viento'); if (S.L?.idx >= 12) opts.push('hervor');   // el hervor llega recién en niveles más avanzados
  if (S.R.thief && small.length && BG?.THIEVES) opts.push('ladron', 'ladron');
  opts.push('ladeo', 'estornudo'); if (S.b.some(o => o.t <= 2 && o.age > 2 && !o.burnt)) opts.push('perrito');   // sorpresas random que pueden salir en cualquier receta
  const k = opts[Math.floor(Math.random() * opts.length)];
  if (k === 'ladeo') { const d = Math.random() < .5 ? -1 : 1; ev = { k, l: 4.5, d, a: 0 }; sfx('creak'); buzz([30, 60, 30]); toast('¡Se ladea la olla! ' + (d > 0 ? '→' : '←'), false, 3); }
  if (k === 'estornudo') { ev = { k, l: 2.6, t: 0, done: false }; try { CH?.chefMood?.('hype'); CH?.chefTalk?.(1.2); } catch (e) { } sfx('sneeze0'); }
  if (k === 'perrito') { const tg = S.b.filter(o => o.t <= 2 && o.age > 2 && !o.burnt).sort((a, b) => a.y - b.y).slice(0, 2); ev = { k, l: 4.6, tg, n: 0, t: 0 }; dogIn(tg[0]); }
  if (k === 'hervor') { ev = { k, l: 2.4, t: 0, done: false }; toast('¡Hierve!', false, 3); SFX.warn(); buzz([30, 30, 30]); }
  if (k === 'temblor') { ev = { k, l: 2.2 }; toast('¡Temblor!', false, 3); SFX.warn(); buzz([60, 40, 60]); shake = 16; for (const o of S.b) { o.vx += (Math.random() - .5) * 280; o.vy -= 60 + Math.random() * 140; } }
  if (k === 'viento') { const d = Math.random() < .5 ? -1 : 1; ev = { k, l: 5, d }; toast('¡Viento! ' + (d > 0 ? '→' : '←'), false, 3); }
  if (k === 'cueca') { ev = { k, l: 12 }; toast('¡Cueca! Puntos x2'); SFX.huifa(); }
  if (k === 'ladron') {
    const tg = small.sort((a, b) => a.y - b.y)[0], fromL = tg.x > W / 2, who = THIEF[S.menu] || 'quiltro';
    ev = { k, l: 14, x: fromL ? -50 : W + 50, dir: fromL ? 1 : -1, tg, got: null, who, back: false };
    toast('¡Tócalo!', true, 3);
  }
  track('event', { k });
}
/* ---------- humor negro: sorpresas raras, cortas y de caricatura (kétchup, balazos, RIP, chef matón) ---------- */
const NOIR = ['¡Dime "cazuela" otra vez!', 'Esta olla no perdona.', 'Yo ajusto cuentas.', 'Pidió sin sal. Ya no pide.', 'Es kétchup. Casi siempre.', 'Alguien se muere… de rico.', 'Si se quema, la entierro.', 'Aquí nadie sale vivo.'];
let noirT = 0, skitT = 0, skitsLeft = 0, skitOn = false;
function noirReset() { mad = 0; madCool = 0; noirT = 25 + Math.random() * 25; skitT = 7 + Math.random() * 8; skitsLeft = 2; skitOn = false; $('skit')?.replaceChildren(); }
// escenas cómicas ENTRE los títeres (no sobre la olla): cuchillazo, kétchupazo y duelo
const KNIFE = '<svg viewBox="0 0 60 16"><rect x="0" y="4.5" width="19" height="7" rx="3" fill="#5a3216"/><circle cx="6" cy="8" r="1.2" fill="#d8c090"/><circle cx="13" cy="8" r="1.2" fill="#d8c090"/><path d="M19 3 L57 7.3 Q59 8 57 8.7 L19 13Z" fill="#dfe4ea" stroke="#7d848c" stroke-width=".8"/></svg>';
const GUN = '<svg viewBox="0 0 44 28"><rect x="2" y="3" width="38" height="8" rx="2" fill="#26262b"/><rect x="36" y="1" width="4" height="4" fill="#26262b"/><path d="M4 9 h12 l-3 17 h-9z" fill="#6a3a1a"/><rect x="15" y="10" width="6" height="5" rx="2" fill="none" stroke="#26262b" stroke-width="2"/></svg>';
const BOTTLE = '<svg viewBox="0 0 22 50"><rect x="2" y="12" width="18" height="36" rx="7" fill="#d0141e"/><rect x="6" y="4" width="10" height="10" rx="2" fill="#fff"/><path d="M9 0 h4 l1 5 h-6z" fill="#fff"/><rect x="5" y="22" width="12" height="10" rx="2" fill="#fff3d6"/></svg>';
const SPLASH = () => { let d = ''; for (let i = 0; i <= 14; i++) { const a = i / 14 * 6.283, r = 16 * (.6 + Math.random() * .55); d += (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r).toFixed(1); } let x = ''; for (let i = 0; i < 3; i++) x += `<rect class="drip" x="${-9 + i * 7}" y="6" width="4" height="${16 + Math.random() * 16 | 0}" rx="2" fill="#c8101e" style="animation-delay:${(Math.random() * .3).toFixed(2)}s"/>`; return `<svg viewBox="-30 -30 60 80"><path d="${d}Z" fill="#c8101e"/>${x}</svg>`; };
function skitLayer() { let g = $('skit'); if (!g) { g = document.createElement('div'); g.id = 'skit'; g.setAttribute('aria-hidden', 'true'); document.body.appendChild(g); } return g; }
const puppetOK = id => { const e = $(id); if (!e) return null; const r = e.getBoundingClientRect(); return r.width > 40 && getComputedStyle(e).display !== 'none' && r.right > 0 && r.left < innerWidth ? r : null; };
const headPx = who => { const r = puppetOK(who === 'chef' ? 'chefc' : 'helperc'); if (!r) return null; const h = who === 'chef' ? CH?.chefHead?.() : HP?.helperHead?.(); return h ? { x: r.left + h.x, y: r.top + h.y, r: h.r } : null; };
function prop(html, cls, x, y, w) { const e = document.createElement('div'); e.className = 'prop ' + cls; e.innerHTML = html; Object.assign(e.style, { left: x + 'px', top: y + 'px', width: w + 'px' }); skitLayer().appendChild(e); return e; }
function follow(e, who, dx, dy, ms) { const t0 = performance.now(); const f = () => { if (!e.isConnected) return; const h = headPx(who); if (h) { e.style.left = h.x + dx * h.r + 'px'; e.style.top = h.y + dy * h.r + 'px'; } if (performance.now() - t0 < ms) requestAnimationFrame(f); else { e.classList.add('out'); setTimeout(() => e.remove(), 500); } }; f(); }
function skitKnife() {   // el chef le lanza un cuchillo al pudú: queda clavado en la cabeza un rato
  const a = puppetOK('chefc'), h = headPx('pudu'); if (!a || !h || !CH) return false; const hd = CH.chefHand?.() || { x: a.width / 2, y: a.height / 2 };
  try { CH.chefThrow?.(1); CH.chefMood?.('angry'); } catch (e) { }
  const w = Math.max(62, h.r * 2), k = prop(KNIFE, 'knife fly2', a.left + hd.x, a.top + hd.y, w); sfx('whoosh');
  requestAnimationFrame(() => requestAnimationFrame(() => { const t = headPx('pudu') || h; Object.assign(k.style, { left: t.x - .45 * t.r + 'px', top: t.y - .95 * t.r + 'px' }); }));
  setTimeout(() => { k.classList.remove('fly2'); k.classList.add('stuck'); sfx('stab'); buzz(30); try { HP?.helperMood?.('nervous'); HP?.helperTalk?.(.5); } catch (e) { }
    follow(k, 'pudu', -.45, -.95, 7000); const sp = prop(SPLASH(), 'splash', 0, 0, Math.max(22, h.r * .7)); follow(sp, 'pudu', -.12, -.8, 5000);
    setTimeout(() => { try { HP?.helperMood?.('laugh'); CH?.chefMood?.('happy'); } catch (e) { } }, 1600); }, 380);
  return true;
}
function skitKetchup() {   // el pudú le dispara kétchup en la cara al chef
  const b = puppetOK('helperc'), h = headPx('chef'); if (!b || !h || !HP) return false; const hd = HP.helperHand?.() || { x: b.width * .4, y: b.height * .4 }, sx = b.left + hd.x, sy = b.top + hd.y;
  const bt = prop(BOTTLE, 'bottle', sx, sy, 20 + h.r * .3); sfx('splat');
  for (let i = 0; i < 9; i++) setTimeout(() => { const d = prop('<i></i>', 'drop', sx - 10, sy - 6, 9); requestAnimationFrame(() => requestAnimationFrame(() => { const t = headPx('chef') || h; Object.assign(d.style, { left: t.x + (Math.random() - .5) * t.r * .5 + 'px', top: t.y + (Math.random() - .5) * t.r * .5 + 'px' }); })); setTimeout(() => d.remove(), 360); }, 200 + i * 45);
  setTimeout(() => { bt.classList.add('out'); setTimeout(() => bt.remove(), 500); const sp = prop(SPLASH(), 'splash big', 0, 0, h.r * 1.6); follow(sp, 'chef', 0, .05, 6000); sfx('splat'); try { CH?.chefMood?.('angry'); CH?.chefTalk?.(.8); HP?.helperMood?.('laugh'); } catch (e) { } }, 640);
  return true;
}
const PAN = '<svg viewBox="0 0 64 34"><rect x="34" y="13" width="30" height="7" rx="3.5" fill="#3a2010"/><ellipse cx="20" cy="17" rx="19" ry="15" fill="#2a2d33"/><ellipse cx="20" cy="15" rx="14" ry="11" fill="#4a4f58"/><ellipse cx="15" cy="11" rx="5" ry="3" fill="#8a929e" opacity=".7"/></svg>';
function skitBonk() {   // el pudú se enoja y le tira una sartén a la cabeza al chef: ¡BONK! y estrellitas
  const b = puppetOK('helperc'), h = headPx('chef'); if (!b || !h || !HP) return false; const hd = HP.helperHand?.() || { x: b.width * .4, y: b.height * .4 };
  try { HP.helperMood?.('desperate'); HP.helperTalk?.(.6); SFX.voice?.('helper', 'angry', .7); } catch (e) { }
  setTimeout(() => { try { HP?.helperToss?.(); } catch (e) { } const k = prop(PAN, 'knife fly2', b.left + hd.x, b.top + hd.y, Math.max(46, h.r * 1.5)); sfx('whoosh');
    requestAnimationFrame(() => requestAnimationFrame(() => { const t = headPx('chef') || h; Object.assign(k.style, { left: t.x + 'px', top: t.y - .5 * t.r + 'px' }); }));
    setTimeout(() => { sfx('thud'); buzz([40, 20, 40]); k.classList.remove('fly2'); k.classList.add('out'); setTimeout(() => k.remove(), 500);
      try { CH?.chefMood?.('angry'); CH?.chefTalk?.(.7); SFX.voice?.('chef', 'angry', .8); } catch (e) { }
      const st = prop('<b>★</b><b>★</b><b>★</b>', 'stars', 0, 0, h.r * 1.8); follow(st, 'chef', 0, -1.05, 2600); }, 380); }, 500);
  return true;
}
function skitDuel() {   // duelo: los dos sacan pistola, ¡BANG!, uno cae detrás del mesón con aureola y vuelve a asomar
  const a = puppetOK('chefc'), b = puppetOK('helperc'); if (!a || !b || !CH || !HP) return false;
  const ha = CH.chefHand?.(), hb = HP.helperHand?.(); if (!ha || !hb) return false;
  const ga = prop(GUN, 'gun', a.left + ha.x, a.top + ha.y, 34 + a.width * .08), gb = prop(GUN, 'gun flip', b.left + hb.x, b.top + hb.y, 34 + b.width * .08);
  try { CH.chefMood?.('angry'); HP.helperMood?.('nervous'); } catch (e) { } sfx('tick');
  const lose = Math.random() < .5 ? 'chef' : 'pudu';
  setTimeout(() => sfx('tick'), 450);
  setTimeout(() => { sfx('shot'); buzz([40, 30, 60]); const h = headPx(lose); (lose === 'chef' ? gb : ga).classList.add('fire');
    try { lose === 'chef' ? CH.chefDown?.(2.4) : HP.helperDown?.(2.4); (lose === 'chef' ? HP : CH)[lose === 'chef' ? 'helperMood' : 'chefMood']?.(lose === 'chef' ? 'laugh' : 'happy'); } catch (e) { }
    if (h) { const halo = prop('<svg viewBox="0 0 40 30"><ellipse cx="20" cy="10" rx="15" ry="5" fill="none" stroke="#ffe27a" stroke-width="3.5"/><text x="20" y="29" text-anchor="middle" font-size="13" font-weight="900" fill="#fff" stroke="#000" stroke-width=".6">R.I.P.</text></svg>', 'halo', h.x, h.y - h.r * .4, Math.max(36, h.r * 1.4)); setTimeout(() => halo.remove(), 2300); }
    setTimeout(() => { for (const g of [ga, gb]) { g.classList.add('out'); setTimeout(() => g.remove(), 500); } }, 900);
  }, 1000);
  return true;
}
// si fallas mucho (pedidos que se vencen, comida quemada), llega gente enojada a tirarles tomates al chef y al pudú
let mad = 0, madCool = 0;
function madUp(v) { if (!S || S.mode !== 'level') return; mad += v; DN?.mood('angry'); if (mad >= 2 && madCool <= 0 && scr === 'play' && !S.dying) { mad = 0; madCool = 25; angry(); } }
function angry() {
  const tg = [['chef', () => headPx('chef')], ['pudu', () => headPx('pudu')]].filter(([, f]) => f());
  if (!tg.length || !X3?.crowd) return; sfx('boo'); try { CH?.chefMood?.('angry'); HP?.helperMood?.('nervous'); } catch (e) { }
  X3.crowd({ n: 3, h: innerWidth < 700 ? 86 : Math.min(130, Math.max(90, innerWidth * .24)), targets: tg.map(([, f]) => f), onHit: i => { const who = tg[i][0], h = headPx(who); sfx('splat'); buzz(25);
    if (h) { const sp = prop(SPLASH(), 'splash', 0, 0, Math.max(30, h.r * 1.1)); follow(sp, who, (Math.random() - .5) * .6, (Math.random() - .5) * .5, 3500); }
    try { who === 'chef' ? CH?.chefMood?.('angry') : HP?.helperMood?.('cry'); } catch (e) { } } });
}
// comensales 3D: dos mesas en las esquinas de abajo (en computador, bajo los títeres); comen lo que cocinas
let DN = null, dnNext = 0, potEl = null, potK = 0, bkK = -1;
// más chicos que el chef y el pudú, pegados a los bordes para no tapar la olla
const NSPOT = 4;   /* siempre son 4 puestos; contarlos no necesita medir la página */
function dinerSpots() {
  const b = cv.getBoundingClientRect(), wide = b.left > 200, H0 = innerHeight;
  if (wide) { const h = Math.min(130, H0 * .18, b.left * .45); return [.22, .7].flatMap((f, i) => [{ x: b.left * f, y: H0 + 4 - i * 6, h: h * (i ? .9 : 1) }, { x: innerWidth - b.left * f, y: H0 + 4 - i * 6, h: h * (i ? .9 : 1) }]); }
  const h = 70, W0 = innerWidth, up = parseFloat(getComputedStyle(document.body).paddingBottom) || 0, x = h * .6;   /* enteros dentro de la pantalla; en la app suben un poco por las esquinas redondas */
  return [{ x, y: H0 - 2 - up, h }, { x: W0 - x, y: H0 - 2 - up, h }, { x: Math.max(x + h * .86, W0 * .3), y: H0 + 2 - up, h: h * .9 }, { x: Math.min(W0 - x - h * .86, W0 * .7), y: H0 + 2 - up, h: h * .9 }];
}
function stackSpot() {
  const b = cv.getBoundingClientRect(), H0 = innerHeight;
  if (b.left > 200) return { x: b.left * .82, y: H0 - 4, r: 18 };
  const a = $('spoonB')?.getBoundingClientRect(), z = $('pauseB')?.getBoundingClientRect();
  return a && z && z.width && z.left > a.right ? { x: (a.right + z.left) / 2, y: Math.max(a.bottom, z.bottom) - 2, r: Math.min(15, (z.left - a.right) * .45) } : { x: innerWidth / 2, y: H0 - 4, r: 18 };
}
let PL = null, plN = 0;
function plUI(pop) { let e = $('plN'); if (!e) { e = document.createElement('div'); e.id = 'plN'; document.body.appendChild(e); }
  e.hidden = true; return;   // sin número: la torre se ve crecer y basta
  e.hidden = !PL; if (!PL) return; const t = PL.top(); e.innerHTML = `<i>🍽</i><b>${plN}</b>`; e.style.left = t.x + 'px'; e.style.top = t.y - 8 + 'px'; if (pop) { replay(e, 'pop'); } }
function dinerAte(i, gag) {   // terminó un plato: suma puntos, el plato vacío vuela a la torre
  if (!S || S.mode !== 'level') return; const sp = DN?.spot(i); if (!sp) return;
  const v = 30; S.score += v; gainChip(v); ui();
  { const t = document.createElement('div'); t.className = 'nam'; t.textContent = '¡Ñam!'; Object.assign(t.style, { left: Math.max(44, Math.min(innerWidth - 44, sp.x)) + 'px', top: sp.y - sp.h * 1.35 + 'px' });   /* dentro de pantalla, a la altura de la cabeza */ document.body.appendChild(t); setTimeout(() => t.remove(), 1300); }   // que se entienda que se lo comió
  if (gag === 'plato') { plN++; plUI(true); sfx('coin'); return; }   // se comió el plato: no queda nada que apilar
  X3.flyPlate({ x: sp.x + (sp.x < innerWidth / 2 ? 1 : -1) * sp.h * .3, y: sp.y - sp.h * .55 }, () => PL?.top() || { x: innerWidth / 2, y: innerHeight }, () => {
    plN++; const fell = PL?.add(); sfx(fell ? 'crash' : 'plate'); if (fell) { shake = 6; buzz([30, 30, 30]); } plUI(true); });
}
// celular: la cuchara va en la esquina inferior derecha del puesto del pudú
function placeSpoon() { const sb = $('spoonB'), h = $('helperc'); if (!sb || !h) return;
  if (innerWidth > 700 || !(S?.mode === 'level')) { sb.style.removeProperty('position'); ['left', 'top', 'right', 'bottom'].forEach(k => sb.style.removeProperty(k)); return; }
  const r = h.getBoundingClientRect(); if (!r.width) return; const z = 38;
  sb.style.setProperty('position', 'fixed', 'important'); sb.style.setProperty('left', Math.min(innerWidth - z - 4, r.right - z - 4) + 'px', 'important'); sb.style.setProperty('top', r.bottom - z * .3 + 'px', 'important'); sb.style.setProperty('right', 'auto', 'important'); sb.style.setProperty('bottom', 'auto', 'important'); }
// nube de pensamiento: un comensal 'pide' el plato del pedido (a color, transparente) para que se entienda que cocinas para ellos
let wantDi = -1; const dnRes = new Set(), dnQ = [];   /* dnQ: platos listos esperando a que un comensal se desocupe */   /* comensales a los que ya va el mesero: no reciben otro fantasma */
function dinerWant() {
  if (dnQ.length && DN && scr === 'play') { const nD = NSPOT, fr = [...Array(nD).keys()].filter(k => !DN.busy(k) && !dnRes.has(k));
    if (fr.length) { const q = dnQ.shift(), di = fr[Math.floor(Math.random() * fr.length)], sp = DN.spot(di), dir = sp.x < innerWidth / 2 ? -1 : 1, wh = sp.h * 1.2; dnRes.add(di); setTimeout(() => dnRes.delete(di), 12000); if (wantDi === di) { wantDi = -1; DN.want(-1, null); }
      try { const wt = X3.waiter({ x: innerWidth / 2, y: innerHeight - 2, h: wh, dish: q.DU, foods: q.foods, side: dir, rise: true }); if (!wt) { DN.serve(di, q.DU, q.foods); dnRes.delete(di); }
        else { wt.hold(.4); setTimeout(() => { wt.give(); sfx('click'); const gx = Math.max(20, Math.min(innerWidth - 20, sp.x - dir * wh * .62)); (wt.deliver || ((g, d, cb) => wt.place(d, cb)))(gx, dir, () => { DN?.serve(di, q.DU, q.foods); dnRes.delete(di); sfx('click'); }); }, 700); } } catch (e) { } } }   /* sale el siguiente plato de la cola */
  const o = S?.ord?.[0]; if (!DN?.want) return;
  if (!o || scr !== 'play') { if (wantDi >= 0) { DN.want(-1, null); wantDi = -1; } return; }
  const nD = NSPOT; if (wantDi < 0 || wantDi >= nD || DN.busy(wantDi) || dnRes.has(wantDi)) { const fr = [...Array(nD).keys()].filter(k => !DN.busy(k) && !dnRes.has(k)); if (!fr.length) { DN.want(-1, null); wantDi = -1; return; } wantDi = fr[Math.floor(Math.random() * fr.length)]; }
  DN.want(wantDi, URLS[o.t], o.ings || [o.t]);
}
function dinersSync() {
  const want = S?.mode === 'level' && (scr === 'play' || scr === 'pause') && !!X3?.diners;
  if (want && !DN) { placeSpoon(); DN = X3.diners(dinerSpots(), { onEat: dinerAte, sfx: k => sfx(k === 'bang' ? 'thud' : k), theme: S.menu });   /* aliens, diablitos o zombis según el menú */ PL = X3.plates?.(stackSpot()); plN = 0; plUI(); dnNext = 0; }
  else if (!want && DN) { DN.remove(); DN = null; dnQ.length = 0; dnRes.clear(); PL?.remove(); PL = null; plUI(); }
}
/* pantallas bajas (navegador dentro de WhatsApp/Instagram, con barras): la olla se achica para que los comensales no tapen su fondo */
function fitStage() {
  const st = document.querySelector('.stage'); if (!st) return; const on = document.body.classList.contains('lvm') && scr === 'play';
  if (!on) { if (st.style.maxWidth) { st.style.maxWidth = ''; } return; }
  const b = cv.getBoundingClientRect(); if (b.left > 200 || b.height < 50) { st.style.maxWidth = ''; return; }
  const room = innerHeight - 74 - (parseFloat(getComputedStyle(document.body).paddingBottom) || 0), over = b.bottom - room, w = st.getBoundingClientRect().width;
  const was = st.style.maxWidth;
  if (over > 3) st.style.maxWidth = Math.max(180, Math.floor(w * (b.height - over) / b.height)) + 'px';
  else if (was && over < -24) st.style.maxWidth = Math.floor(w * (b.height - over - 6) / b.height) + 'px';   /* si sobra espacio, vuelve a crecer */
  if (st.style.maxWidth !== was) setTimeout(() => dispatchEvent(new Event('resize')), 30);   /* recoloca comensales y botones */
}
setInterval(fitStage, 700);
addEventListener('resize', () => { setTimeout(fitStage, 60); setTimeout(placeSpoon, 130); if (DN) setTimeout(() => { DN?.layout(dinerSpots()); PL?.layout(stackSpot()); plUI(); }, 120); });
function noirTick(dt) {
  madCool = Math.max(0, madCool - dt);
  if (scr !== 'play' || (tut && tut < 3) || S.dying || S.won || S.time < 8) return;
  if ((noirT -= dt) <= 0) { noirT = 60 + Math.random() * 60; chefSay(NOIR[Math.random() * NOIR.length | 0], 2, 1); }
  if (skitsLeft > 0 && ev?.k !== 'estornudo' && (skitT -= dt) <= 0) { skitT = 18 + Math.random() * 10; const k = [skitKnife, skitKetchup, skitDuel, skitBonk][Math.random() * 4 | 0]; if (k()) skitsLeft--; }
}
// perrito goloso: un títere de perro (SVG) que se asoma por el borde de la olla
const DOG = '<svg viewBox="0 0 120 100"><ellipse cx="22" cy="40" rx="15" ry="28" fill="#6b3a1c" transform="rotate(18 22 40)"/><ellipse cx="98" cy="40" rx="15" ry="28" fill="#6b3a1c" transform="rotate(-18 98 40)"/><ellipse cx="60" cy="50" rx="38" ry="34" fill="#c98a4b"/><ellipse cx="60" cy="68" rx="22" ry="16" fill="#f1d3a8"/><circle cx="45" cy="42" r="7" fill="#fff"/><circle cx="75" cy="42" r="7" fill="#fff"/><circle cx="46" cy="43" r="4" fill="#1a1008"/><circle cx="76" cy="43" r="4" fill="#1a1008"/><ellipse cx="60" cy="60" rx="8" ry="6" fill="#1a1008"/><path class="tongue" d="M53 72 q7 18 14 0z" fill="#e8566a"/><ellipse cx="38" cy="94" rx="13" ry="8" fill="#c98a4b"/><ellipse cx="82" cy="94" rx="13" ry="8" fill="#c98a4b"/></svg>';
function dogEl() { let e = $('dog'); if (!e) { e = document.createElement('div'); e.id = 'dog'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = DOG; document.body.appendChild(e); } return e; }
function dogPos(x, y, sz) { const e = dogEl(), r = cv.getBoundingClientRect(), k = r.width / W, [px, py] = P3(x, y, 30); Object.assign(e.style, { left: r.left + px * k + 'px', top: r.top + py * k + 'px', width: sz * k + 'px' }); return e; }
const scrPt = (x, y) => { const r = cv.getBoundingClientRect(), k = r.width / W, [px, py] = P3(x, y, 30); return { x: r.left + px * k, y: r.top + py * k, k }; };
let dog3 = false;
function dogIn(o) { sfx('bark'); buzz(20); const p = scrPt(o ? o.x : W / 2, LINE - 10); dog3 = !!X3?.dogShow?.(p.x, p.y, 110 * p.k); if (dog3) return; const e = dogPos(o ? o.x : W / 2, LINE - 40, 120); e.className = 'in'; }
function dogTo(o) { if (dog3) { const p = scrPt(o.x, o.y - 20); X3.dogMove(p.x, p.y); setTimeout(() => X3?.dogBite?.(), 220); return; } const e = dogPos(o.x, o.y - 30, 120); e.classList.add('eat'); setTimeout(() => e.classList.remove('eat'), 450); }
function dogOut() { if (dog3) { X3?.dogHide?.(); dog3 = false; return; } const e = $('dog'); if (!e) return; e.className = 'out'; setTimeout(() => { if (e.className === 'out') e.remove(); }, 600); }
function evTick(dt) {
  if (scr !== 'play' || (tut && tut < 3)) { return; }
  if (!ev) { if (S.time > 20 && (evT -= dt) <= 0) evStart(); return; }
  ev.l -= dt;
  if (ev.k === 'temblor') { fxQuake = Math.max(0, ev.l / 2.2); if (Math.random() < .3) shake = Math.max(shake, 8); }
  if (ev.k === 'viento') { fxWind += (ev.d - fxWind) * Math.min(1, dt * 3); for (const o of S.b) o.vx += ev.d * 240 * dt; }
  if (ev.k === 'cueca') fxCueca = Math.min(1, fxCueca + dt * 2);
  if (ev.k === 'ladeo') {   // la olla se inclina: sube, se queda y vuelve; todo resbala hacia el lado bajo
    const u = 4.5 - ev.l, a = Math.min(1, u / .6, ev.l / .8) * ev.d; ev.a = a; cv.style.transform = `rotate(${(a * 5).toFixed(2)}deg)`;
    for (const o of S.b) o.vx += a * 420 * dt;
    if (ev.l <= dt) cv.style.transform = '';
  }
  if (ev.k === 'hervor') {   // el caldo burbujea y, de golpe, un borbotón tira la comida para arriba y la desordena
    ev.t += dt; if (!ev.done) shake = Math.max(shake, 3 + ev.t * 4);
    if (!ev.done && ev.t > .9) { ev.done = true; shake = 14; sfx('splat'); buzz([60, 30, 60]);
      for (const o of S.b) { if (o.dead) continue; o.vx += (Math.random() - .5) * 700; o.vy = -(900 + Math.random() * 500); }
      for (let k = 0; k < 6; k++) rings.push({ x: 40 + Math.random() * (W - 80), y: H - Math.max(S.lvl || 0, 46), r: 20 + Math.random() * 30, l: .45, c: '#fff6df' }); }
  }
  if (ev.k === 'estornudo') {   // a… a… ¡ACHÍS! del chef: soplido que empuja todo hacia el lado contrario al chef
    ev.t += dt; if (!ev.done && ev.t > 1.2) { ev.done = true; sfx('sneeze'); buzz([20, 10, 80]); shake = Math.max(shake, 10); try { CH?.chefMood?.('happy'); HP?.helperMood?.('nervous'); } catch (e) { }
      for (const o of S.b) { const f = 1 - Math.min(1, o.y / H) * .4; o.vx += (240 + Math.random() * 160) * f; o.vy -= 80 + Math.random() * 120; } }
  }
  if (ev.k === 'perrito') {   // el perrito se asoma por el borde y se come 1–2 comidas chicas
    ev.t += dt; const want = ev.tg.length;
    if (ev.n < want && ev.t > 1.1 + ev.n * 1.3) { const o = ev.tg[ev.n]; ev.n++; if (S.b.includes(o)) { dogTo(o); setTimeout(() => { if (!S || !S.b.includes(o)) return; S.b = S.b.filter(b => b !== o); burst(o.x, o.y, o.t, 8); float(o.x, o.y, '¡ñam!', '#8a4a1a', 18); sfx('chomp'); }, 260); } }
    if (ev.l <= dt) dogOut();
  }
  if (ev.k === 'ladron') {
    const sp = ev.back ? 150 : 85; ev.x += ev.dir * sp * dt;
    if (!ev.got && !ev.back) {
      if (!S.b.includes(ev.tg)) ev.back = true, ev.dir *= -1;
      else if (Math.abs(ev.x - ev.tg.x) < 6) { ev.got = ev.tg; S.b = S.b.filter(o => o !== ev.tg); burst(ev.tg.x, ev.tg.y, ev.tg.t, 8); ev.back = true; ev.dir *= -1; toast('¡Se llevó ' + ((items[ev.got.t].f ?? /a$/.test(items[ev.got.t].n)) ? 'una ' : 'un ') + items[ev.got.t].n.toLowerCase() + '!'); }
    }
    if (ev.x < -80 || ev.x > W + 80) ev.l = 0;
  }
  if (ev.l <= 0) evReset();
}
if (location.hostname === 'localhost') { window.__skit = n => [skitKnife, skitKetchup, skitDuel, skitBonk][n](); window.__angry = () => angry(); window.__serve = () => { const o = S.ord[0]; if (!o) return 0; const g = o.ings || [o.t]; o.have = g.map(() => true); finish(o, W / 2, H * .6, g[g.length - 1]); return 1; }; window.__cu = (p, d) => closeUp(p, d || (() => { })); window.__chore = kind => { choreEnd(); const i = CHORES.findIndex(c => c[1] === kind); const sv = S.L.idx; S.L.idx = CHORES[i][0]; S.ch = { t: 0, n: 0 }; const keep = CHORES.slice(); CHORES.splice(0, CHORES.length, CHORES[i]); choreTick(.01); CHORES.splice(0, CHORES.length, ...keep); S.L.idx = sv; }; }
if (location.hostname === 'localhost') window.__ev = k => { if (k === 'ladron') S.b.forEach(o => o.age = 5); evStart(); for (let i = 0; i < 40 && k && ev?.k !== k; i++) { evReset(); evStart(); } return ev?.k; }; // solo para pruebas locales
if (location.hostname === 'localhost') { window.__layers = v => { LAYERS = !!v; }; window.__draw = () => draw(); window.__merge = (a, b) => merge(a, b); window.__glowTxt = glowTxt;   /* pruebas: comparar con la copia de antes */
  window.__end = (win) => { if (win) { S.got = 99; S.score = 99999; } levelEnd('time'); }; }
function scareThief(p) {
  if (ev?.k !== 'ladron' || Math.hypot(p.rx - ev.x, p.y - TY) > 55) return false;
  if (ev.got) { const o = ev.got; S.b.push({ id: nid++, x: Math.max(R[o.t], Math.min(W - R[o.t], ev.x)), y: TY, vx: 0, vy: 0, t: o.t, a: 0, age: 1, g: 1, sq: 0, sv: 0 }); }
  S.score += 30; float(ev.x, TY - 40, '¡Fuera! +30', '#1d3f8f', 20); burst(ev.x, TY, 2, 14); SFX.combo(2); buzz(20);
  ev.got = null; ev.back = true; ev.l = 3; ev.dir = ev.x < W / 2 ? -1 : 1; ev.scared = true; ui(); return true;
}
function drawThief(c) {
  if (ev?.k !== 'ladron' || !BG?.THIEVES) return;
  const f = BG.THIEVES[ev.who]; if (!f) return;
  c.save(); c.translate(ev.x, TY + (ev.who === 'gaviota' ? Math.sin(clock * 6) * 6 : 0)); if (ev.dir < 0) c.scale(-1, 1);
  try { f(c, 84, clock * (ev.back ? 1.8 : 1)); } catch (e) { }
  if (ev.got) drawPiece(c, SPR, ev.got.t, 84 * .45, -84 * .05, 0, 16 / R[ev.got.t], 0, 2);
  c.restore();
}
// al empezar la olla ya trae comida abajo; justo al medio, una igual a la que tienes en la mano (para que la primera jugada junte)
function seedPot() {
  if (!S || S.b.length) return;
  const fl = H - (S.lvl || 0), others = [...Array(SPAWN_MAX).keys()].filter(t => t !== S.cur), xs = [.14, .34, .5, .68, .87];
  xs.forEach((f, i) => { const t = i === 2 ? S.cur : others[(i + (S.seed % others.length)) % others.length], r = R[t];
    S.b.push({ id: nid++, x: Math.max(r, Math.min(W - r, W * f)), y: fl - r - 2, vx: 0, vy: 0, t, a: (i - 2) * .2, age: 1, g: 1, sq: 0, sv: 0 }); });
  ax = W / 2;
}
// aviso de cómo jugar: mano que toca la olla, hasta la primera comida soltada
function tapHint(on) { const h = $('tapHint'); if (!h) return; if (on) { $('bubble')?.classList.remove('on'); clearTimeout(chefSay.t); } const was = h.classList.contains('on'); h.classList.toggle('on', !!on); if (was && !on && S?.introTip) { const tip = S.introTip; S.introTip = ''; setTimeout(() => chefSay(tip, 1, 3), 1600); } }
function drop(auto) { mark('caida');
  if (scr !== 'play' || cool > 0 || aim || S.dying || S.won) return;
  tapHint(false); S.lastDrop = clock;
  const r = R[S.cur], hy = SPAWN + HOLD_DROP * Math.min(1, hold / HOLD); hold = 0; S.b.push({ id: nid++, drop: 1, x: Math.max(r, Math.min(W - r, ax)), y: hy, vx: 0, vy: 60, t: S.cur, a: Math.sin(clock * 3) * .12, age: 0, g: 1, sq: -.12, sv: 0, gold: S.R.gold && Math.random() < .16 ? 1 : 0, wild: S.wildNext ? 1 : 0 }); S.wildNext = false;
  const dt0 = S.cur, dx = Math.max(r, Math.min(W - r, ax)); S.cur = S.next; S.next = nextPiece(S); cool = DROP_COOLDOWN; SFX.drop(); buzz(8);
  if (auto) { /* sin cartel '¡Se te cayó!': ya se ve caer */ if (!localStorage.getItem('paila-autotip')) { try { localStorage.setItem('paila-autotip', '1'); } catch (e) { } toast('Suelta antes del 3, 2, 1', true, 3); } } else puppetDrop(S.cur, dx);   // el pudú te pasa la comida que viene, a tu mano   // el muñeco solo la tira cuando tú la sueltas
  ui();
  if (tut === 1) { tut = 2; setTimeout(() => toast('Junta dos iguales', true, 3), 700); }
}

/* ---------- fusiones y fin ---------- */
const PSTEP = 1 / 360; let physAcc = 0;
const mergeP = (a, b) => { const q = performance.now(); mark('mezcla' + a.t); merge(a, b); PFa('merge', q); };   /* medidor */
function merge(a, b) {
  if (a.wild && !b.wild) a.t = b.t; else if (b.wild && !a.wild) b.t = a.t;
  if (a.wild || b.wild) flash(.3);
  // mezcla de tres: si la comida recién soltada cae entre dos iguales que están cerca (aunque no se toquen), se juntan las tres y sube dos niveles
  const fr = a.drop && a.age < 3 ? a : b.drop && b.age < 3 ? b : null;
  let tri = fr && !a.wild && !b.wild ? S.b.find(c => c !== a && c !== b && !c.dead && !c.burnt && !c.wild && c.t === a.t && Math.hypot(c.x - fr.x, c.y - fr.y) < (rad(fr) + rad(c)) * 1.6) : null;
  if (tri && a.t + 2 >= R.length) tri = null;
  a.dead = b.dead = 1; if (tri) tri.dead = 1;
  const t = a.t + (tri ? 2 : 1), x = tri ? (a.x + b.x + tri.x) / 3 : (a.x + b.x) / 2, y = tri ? Math.max(a.y, b.y, tri.y) - R[a.t + 2] * .5 : (a.y + b.y) / 2;
  if (tri) { swirls.push({ ax: tri.x, ay: tri.y, bx: fr.x, by: fr.y, x, y, r: R[t], l: .4, c: '#7dff7a' }); flash(.3); }
  combo = clock - lastM < 1 ? combo + 1 : 1; lastM = clock; const mult = Math.min(combo, 5); S.merges++;
  rings.push({ x, y, r: R[Math.min(t, 9)] * .6, l: .45, c: t >= 5 ? '#d52b1e' : '#ffffff' });
  if (tut === 2) { tut = 3; D.tut = true; save(); setTimeout(() => toast('¡Eso!', true), 300); }
  if (t >= R.length) { const p = 200 * mult; S.score += p; burst(x, y, 9, 80); flagBurst(); float(x, y, '+' + p, '#1d3f8f', 30); toast('¡Banquete completo!'); SFX.huifa(); shake = 14; buzz([40, 30, 80]); checkMissions(); ui(); return; }
  S.b.push({ id: nid++, mk: 1, x, y, vx: (a.vx + b.vx) / 2, vy: (a.vy + b.vy) / 2 - 40, t, a: (a.a + b.a) / 2, age: 1, g: 0, sq: 0, sv: .6, glow: 1 });   // mk: la armaste tú juntando
  swirls.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, x, y, r: R[t], l: .32, c: a.gold || b.gold ? '#f2c230' : PC[t % 6] });
  if (S.mode === 'level') ladderPop(t);
  S.made[t]++; S.lvl = Math.max(0, S.lvl - R[t] * (S.mode === 'level' ? LVK.drain * (1.6 + (S.L?.easy || 0)) : .8));
  if (!S.goalDone && t >= S.R.goal) goalReached();
  if (items[t].act) { acts = acts.filter(a => a.l > .3); acts.push({ x, y: y - R[t], k: items[t].act, l: 1 }); }
  const gd = a.gold || b.gold ? 3 : 1, fv = S.mode === 'level' && S.fever > 0 ? 2 : 1, p = SC[t] * mult * fv * gd * (ev?.k === 'cueca' ? 2 : 1); S.score += p; burst(x, y, t, 8 + t * 2);
  if (S.mode === 'level') { if (p >= 40 || gd > 1) bigPop(x, y - R[t], `+${p}`, gd > 1 ? '#f2c230' : fv > 1 ? '#ff4fd8' : '#ffd35a', Math.min(54, 24 + p / 6)); else float(x, y - R[t], '+' + p, fv > 1 ? '#d52b1e' : '#2b1408', 18 + t); gainChip(p); if (gd > 1) { banner('¡DORADO x3!', '#f2c230'); coins(x, y, 18); flash(.35); } if (combo >= 2) sfx('coin', Math.min(8, combo + 1)); }
  else float(x, y - R[t], '+' + p, fv > 1 ? '#d52b1e' : '#2b1408', 16 + t + (fv > 1 ? 4 : 0));
  if (combo > 1) { float(x, y - R[t] - 22, 'x' + mult, '#1d3f8f', 15 + mult * 2); SFX.combo(combo); }
  if (S.mode === 'level') {
    if (t >= 4 || combo >= 3) coins(x, y, Math.min(24, t * 2 + combo * 2));
    if (combo >= 3 || t >= 5) helperMood('laugh', true); try { HP?.helperLook?.(-1); CH?.chefLook?.(.4); } catch (e) { }
    if (combo >= 3) { banner(combo >= 5 ? `¡SÚPER COMBO x${mult}!` : `¡COMBO x${mult}!`, combo >= 5 ? '#ff4fd8' : '#ffd35a', 1); flash(.25); if (combo >= 5) sfx('jackpot'); }
    if (t >= 6) { flash(.4); for (const e of [cv, cvU, cv3]) replay(e, 'kick'); }   // el salto va en el dibujo, no en .stage: si .stage se transforma, los muñecos (fixed) se van para abajo
    if (!S.fever) { S.fev = Math.min(1, S.fev + .045 * mult + t * .01); if (S.fev >= 1) feverOn(); }
  }
  if (t > S.top) { S.top = t; if (t >= SPAWN_MAX) { reveal(t); if (S.mode === 'level') { sfx('medal', Math.min(3, t - 3)); flash(.5); coins(x, y, 20); } } if (t >= 5) SFX.huifa(); }
  if (/cortar|rallar|rellenar|envolver/.test(items[t]?.act || '')) try { HP?.helperChop?.(); } catch (e) { }   // pica solo cuando la receta corta
  SFX.merge(t); if (t >= 5) shake = Math.max(shake, t * 1.2); buzz(t >= 5 ? 30 : 12); checkMissions(); ui();
}
// Un ingrediente listo sale de la olla y se posa en su lugar del plato (el fantasma se llena)
function collect(p, o, i) { mark('plato');
  const { x, y, t } = p; S.b = S.b.filter(q => q !== p); o.have[i] = true; S.lvl = Math.max(0, S.lvl - R[t] * LVK.serve * .6); S.score += SC[t] * 2; gainChip(SC[t] * 2);
  const b = cv.getBoundingClientRect(), k = b.width / W, [qx, qy] = P3(x, y, R[t]), sz = R[t] * 2.3 * k, im = document.createElement('img');
  im.className = 'fly'; im.src = URLS[t]; im.alt = ''; Object.assign(im.style, { left: b.left + qx * k - sz / 2 + 'px', top: b.top + qy * k - sz / 2 + 'px', width: sz + 'px', height: sz + 'px' }); document.body.appendChild(im);
  const sl = $('sl' + o.id + '_' + i), g = (sl || $('score')).getBoundingClientRect(); burst(x, y, t, 6); sfx('whoosh');
  flyTo(im, { left: b.left + qx * k - sz / 2, top: b.top + qy * k - sz / 2, width: sz, height: sz }, g, '');
  setTimeout(() => { im.remove(); sl?.classList.add('on'); sfx('plate'); buzz(12); if (o.have.every(Boolean) && !o.fin) { o.fin = true; setTimeout(() => finish(o, x, y, t), 250); } }, 480);
  ui();
}
// el plato que armaste: dibuja los ingredientes juntos sobre un plato (sirve de textura para el mesero y los comensales)
/* convertir el plato a imagen toma varios milisegundos: se hace por adelantado, fuera del hilo del juego, al llegar el pedido */
const DISH = new Map(), dishKey = (o, plate) => S.menu + '|' + (o.ings || [o.t]).join() + '|' + plate;
function dishWarm(o) { for (const pl of [true, false]) { const k = dishKey(o, pl); if (DISH.has(k)) continue; if (DISH.size > 60) DISH.clear(); DISH.set(k, null);
  try { dishCv(o, pl).toBlob(b => { if (!b) return DISH.delete(k); const f = new FileReader(); f.onload = () => DISH.set(k, f.result); f.onerror = () => DISH.delete(k); f.readAsDataURL(b); }); } catch (e) { DISH.delete(k); } } }
function dishURL(o, plate = true) { const k = dishKey(o, plate), h = DISH.get(k); if (h) return h; const u = dishCv(o, plate).toDataURL(); DISH.set(k, u); return u; }
function dishCv(o, plate = true) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d', { willReadFrequently: true }), g = o.ings || [o.t];   /* en memoria normal: traerlo de vuelta de la tarjeta gráfica congelaba el juego */
  if (plate) { x.fillStyle = '#e9e2d4'; x.beginPath(); x.ellipse(128, 150, 124, 100, 0, 0, 7); x.fill(); x.fillStyle = '#fffaf0'; x.beginPath(); x.ellipse(128, 144, 118, 94, 0, 0, 7); x.fill(); x.strokeStyle = '#e2d6bf'; x.lineWidth = 4; x.beginPath(); x.ellipse(128, 146, 82, 62, 0, 0, 7); x.stroke(); }
  const pos = g.length === 1 ? [[128, 120, 150]] : g.length === 2 ? [[92, 128, 118], [160, 112, 128]] : [[78, 138, 104], [178, 138, 104], [128, 92, 124]];
  g.forEach((t, i) => { const im = $('sl' + o.id + '_' + i) || SPR?.[0]?.[t]; const [px, py, s] = pos[i]; try { if (im) x.drawImage(im, px - s / 2, py - s / 2, s, s); } catch (e) { } });
  return c;
}
function finish(o, x, y, t) {
  const url = dishURL(o), card = $('ld' + o.id); if (card) { card.classList.add('done'); card.querySelector('.pl').innerHTML = `<img class="dishf" alt="" src="${dishURL(o, false)}">`; }   // la tarjeta ya es un plato: adentro va solo la comida
  serve({ x, y, t, url, card }, o);
}
// El plato pedido se sirve: sale volando de la paila a su comanda, deja espacio, baja el caldo y llueven monedas.
function serve(p, o) { mark('servir');
  const { x, y, t } = p, DU = p.url || URLS[t]; S.b = S.b.filter(q => q !== p); S.ord = S.ord.filter(q => q !== o);
  S.got = (S.got || 0) + 1; const fv = S.fever > 0 ? 2 : 1, tip = Math.round(8 * o.l), pts = (o.pts + tip) * fv; S.score += pts; S.lvl = Math.max(0, S.lvl - R[t] * LVK.serve);
  S.ordT = Math.max(2.4, S.ord.length ? S.ordT : Math.min(S.ordT, 2.6));   // pausa clara: primero se celebra el pedido listo, después llega el siguiente
  if (!S.fever) { S.fev = Math.min(1, S.fev + .35); if (S.fev >= 1) feverOn(); }
  const tk = $('tk' + o.id), b = cv.getBoundingClientRect(), im = document.createElement('img'), g = (p.card || tk?.querySelector('.dish') || $('score')).getBoundingClientRect();
  im.className = 'fly'; im.src = DU; im.alt = ''; Object.assign(im.style, { left: g.left + 'px', top: g.top + 'px', width: g.width + 'px', height: g.height + 'px' }); setTimeout(() => { document.body.appendChild(im); if (p.card) p.card.style.visibility = 'hidden'; }, 2800);   // nunca dos platos a la vez: la tarjeta se va cuando aparece el que vuela   // el plato armado se luce en la tarjeta antes de irse
  if (tk) tk.classList.add('done');
  sfx('served'); banner('¡PEDIDO LISTO!', '#7dff7a', 4);   // pedido completado: su sonido y su cartel; sin más efectos encima (que se lea claro)
  { const st = document.createElement('div'); st.className = 'stamp'; st.textContent = `✓ +${pts}`; Object.assign(st.style, { left: g.left + g.width / 2 + 'px', top: g.top + g.height / 2 + 'px' }); setTimeout(() => { document.body.appendChild(st); setTimeout(() => st.remove(), 1400); }, 760); }   // el pedido se marca en su propia tarjeta, no con una frase sobre la olla
  // el mesero 3D llega por el borde de la olla; el plato pasa por el pedido y salta a su bandeja; se lo lleva al comedor
  let wt = null, wh = Math.min(130, Math.max(92, b.width * .3)), di = -1;
  try {
    if (DN) {   // hay comensales: el mesero baja a la mesa que esté libre (o a la que toque) y deja el plato ahí
      const nD = NSPOT, fr = [...Array(nD).keys()].filter(k => !DN.busy(k) && !dnRes.has(k));
      if (!fr.length) dnQ.push({ DU, foods: o.ings || [o.t] });   /* todos comiendo: el plato queda en cola y se entrega cuando alguien termine */
      else { di = fr.includes(wantDi) ? wantDi : fr[Math.floor(Math.random() * fr.length)]; wantDi = -1; dnRes.add(di); DN.want(-1, null); setTimeout(() => dnRes.delete(di), 12000);   // le llega al que lo estaba pidiendo
        const sp = DN.spot(di), side = sp.x < innerWidth / 2 ? -1 : 1; wh = sp.h * 1.2;
        wt = X3.waiter({ x: innerWidth / 2, y: innerHeight - 2, h: wh, dish: DU, foods: o.ings || [o.t], side, rise: true }); wt?.hold(.6); }   // títere: sube por el hueco del centro, entrega y baja (no pasa por encima de nadie)
    } else wt = X3?.waiter?.({ x: b.left + b.width * .74, y: b.top + 12, h: wh, dish: DU, side: 1 });
  } catch (e) { }
  setTimeout(() => { tk?.classList.add('ok'); ui(); buzz([20, 30, 20]); if (p.card) p.card.style.visibility = 'hidden';
    if (!wt) return im.remove(); const tp = wt.tray(), s2 = wh * .34; flyTo(im, g, { left: tp.x - s2 / 2, top: tp.y - s2 / 2, width: s2, height: s2 }, 'hop');
    setTimeout(() => { im.remove(); wt.give(); sfx('click'); if (di >= 0) { const sp = DN.spot(di), dir = sp.x < innerWidth / 2 ? -1 : 1, gx = Math.max(20, Math.min(innerWidth - 20, sp.x - dir * wh * .62)); (wt.deliver || ((g, d, cb) => wt.place(d, cb)))(gx, dir, () => { DN?.serve(di, DU, o.ings || [o.t]); dnRes.delete(di); sfx('click'); }); } }, 420); }, 2900);   /* camina hasta ese comensal y se lo deja ahí */
  setTimeout(() => { tk?.remove(); p.card?.remove(); renderOrders(); }, 3400);
  helperMood('cheer', true); burst(x, y, t, 10); gainChip(pts); ui();
}
function feverOn() { mark('fiebre'); helperMood('cheer', true); S.fever = 8; S.fev = 1; flash(.6); sfx('jackpot'); document.body.classList.add('fever'); }
function reveal(t) {
  // ya no sale encima de la olla: se anuncia en la línea del nombre, arriba, un momento
  const h = $('held'); reveal.until = performance.now() + 2200; h.textContent = '¡Nueva: ' + items[t].n + '!'; h.classList.add('new'); h.classList.remove('off');
  clearTimeout(reveal.t); reveal.t = setTimeout(() => h.classList.remove('new'), 2200);
}
const STAR = on => `<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17.1l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z" fill="${on ? '#e8b53a' : 'rgba(0,0,0,.18)'}" stroke="${on ? '#a8741a' : 'none'}" stroke-width="1"/></svg>`;
function showWin() {
  const g = S.R.goal, par = 60 + g * 18, st = S.time <= par ? 3 : S.time <= par * 1.7 ? 2 : 1, nx = ALL[S.R.i + 1];
  D.stars = D.stars || {}; D.stars[S.menu] = Math.max(D.stars[S.menu] || 0, st); save();
  showWinImg(); $('winImg').src = URLS[g]; $('winImg').alt = items[g].n; $('wBar').innerHTML = ''; $('winName').textContent = 'Cocinaste ' + ((items[g].f ?? /a$/.test(items[g].n)) ? 'una ' : 'un ') + items[g].n.toLowerCase();
  $('winStars').innerHTML = [0, 1, 2].map(i => STAR(i < st)).join(''); $('winStars').setAttribute('aria-label', st + ' de 3 estrellas');
  $('wStats').innerHTML = [[S.score, 'puntos'], [Math.floor(S.time / 60) + ':' + String(Math.floor(S.time % 60)).padStart(2, '0'), 'tiempo'], [S.done, 'encargos']].map(([v, l]) => `<div><b>${v}</b>${l}</div>`).join('');
  $('nextB').hidden = !nx; if (nx) $('nextB').textContent = 'Siguiente: ' + nx.name;
  show('win'); SFX.huifa(); flagBurst();
}
/* mapa de avance: el pudú chibi salta del nivel ganado al siguiente (js/worldmap.js); corto, se salta con un toque */
let WM = null, mapBusy = false;
function mapHop(from, to) {
  if (to > ALL.length * 3 - 1) return Promise.resolve();
  const sfx = { whoosh: SFX.whoosh, pin: SFX.mapPin, step: SFX.mapStep, ready: SFX.mapReady, hop: SFX.mapHop, land: SFX.mapLand, arrive: SFX.mapArrive,
    fanfare: () => { SFX.mapArrive(); SFX.huifa(); }, music: d => SFX.mapMusic(d), musicStop: SFX.mapMusicStop };
  const go = m => m.playMap(document.body, { menus: ALL.map(m => m.id), names: Object.fromEntries(ALL.map(m => [m.id, m.name])), from, to, sp: D.sp, outfit: D.outfit, fat: Math.max(0, ((D.pet?.fat ?? .15) - .15) / .85),
    sfx, hold: true, curtain: getComputedStyle(document.body).backgroundColor || '#2a1812' }).catch(e => console.warn('mapa', e));
  return (WM ? go(WM) : import('./worldmap.js').then(m => { WM = m; return go(m); })).catch(() => { });
}
$('nextB').onclick = async () => { const L = S.L; if (!L || mapBusy) return; SFX.click(); const nx = levelOf(L.idx + 1);
  /* el mapa aparece encima de la pantalla de victoria y se va con una cortina que se abre cuando el nivel nuevo ya está armado
     (así nunca se ve el nivel anterior ni el siguiente a medio cargar) */
  let reveal = null; mapBusy = true; try { if ((D.lst?.[L.idx] || 0) > 0) { musStop(); reveal = await mapHop(L.idx, nx.idx); } } finally { mapBusy = false; }
  startGame('level', nx.menu, Math.floor(Math.random() * 1e9), nx.idx);
  if (typeof reveal === 'function') setTimeout(reveal, 250); };
$('keepB').onclick = () => { SFX.click(); startGame('level', S.menu, Math.floor(Math.random() * 1e9), S.L.idx); };
function showWinImg() { $('winImg').hidden = false; }
$('home3B').onclick = () => { SFX.click(); renderMenus(); show('menus'); };
// Pantalla de "¡Nueva receta!": sale al entrar por primera vez al primer nivel de cada receta (desde la 2.ª).
// Muestra la comida nueva, cuántas recetas van y qué dificultad trae; así el cambio se siente como un premio.
function newRecipe() {
  const L = S.L; let seen = []; try { seen = JSON.parse(localStorage.getItem('paila-rec') || '[]'); } catch (e) { }
  if (L.k !== 0 || L.i === 0 || seen.includes(S.menu)) return intro();
  seen.push(S.menu); try { localStorage.setItem('paila-rec', JSON.stringify(seen)); } catch (e) { }
  const m = menuById(S.menu), nw = MECH.find(([k, f]) => k === L.i && f !== 'clock' && f !== 'patience') || MECH.find(([k]) => k === L.i);
  $('nrName').textContent = m.name; $('nrNum').textContent = `Receta ${L.i + 1} de ${ALL.length}`;
  $('nrDish').innerHTML = items.map((it, i) => `<img src="${URLS[i]}" alt="${it.n}" style="animation-delay:${i * 60}ms">`).join('');
  $('nrNew').hidden = !nw; if (nw) $('nrNew').innerHTML = `<b>Nuevo:</b> ${nw[2]}<small>${MECH_TIP[nw[1]] || ''}</small>`;
  show('newrec'); sfx('jackpot', true); setTimeout(() => { if (scr === 'newrec') helperMood('cheer', true); }, 400);
}
$('nrB').onclick = () => { SFX.click(); intro(); };
/* ---------- ¿Cómo se juega?: 3 pasos con dibujos, uno a la vez. Sale solo la primera vez; después, desde un botón ---------- */
let FINGER = '<svg viewBox="0 0 40 48"><path d="M14 46 q-8-10-11-18 q-2-5 3-6 q3 0 5 4 l2 4 V6 q0-5 4.5-5 T22 6 v14 q4-2 6.5 1 q4-1 6 2 q4-.5 4.5 3 V34 q0 8-6 12z" fill="#fff3dc" stroke="#3a2238" stroke-width="2.2" stroke-linejoin="round"/></svg>';
let howI = 0, howNext = null;
function howSteps() { const it = Math.min(2, SPAWN_MAX - 1), o = (S?.ord || [])[0], dish = o ? o.t : Math.min(4, items.length - 1);
  return [
    ['¡Los comensales tienen hambre!', `<div class="hv h0"><img class="hd" alt="" src="${URLS[dish]}"><i class="htb"></i><i class="hpl"></i></div>`, 'Cocina en la olla lo que piden y el mesero se lo lleva.<br>¡Que <b>no se rebalse</b> la olla!'],
    ['Suelta la comida', `<div class="hv h1"><img class="hp" alt="" src="${URLS[1]}"><i class="hf">${FINGER}</i><b class="hl"></b></div>`, (matchMedia('(pointer: coarse)').matches ? '<b>Toca</b> la olla' : '<b>Haz clic</b> en la olla') + ' y la comida cae.'],
    ['Junta dos iguales', `<div class="demo go"><img class="da" alt="" src="${URLS[it]}"><img class="db" alt="" src="${URLS[it]}"><b class="dplus">+</b><i class="dfx"></i><img class="dc" alt="" src="${URLS[it + 1]}"></div>`, 'Dos <b>iguales</b> se juntan.'],
    ['Apunta y lanza', `<div class="hv hg"><svg viewBox="0 0 220 130"><path class="ge" d="M84 78 L44 108"/><path class="gl" d="M100 66 Q136 26 172 32"/></svg><img class="gs" alt="" src="${URLS[it]}"><span class="gm"><img class="gp" alt="" src="${URLS[it]}"></span><i class="gf">${FINGER}</i></div>`, '<b>Sostén</b> una comida, <b>estira hacia atrás</b> y suelta.<br>Más atrás, más fuerza.<br>Arrastra la <b>orilla</b> de la olla para agitarla.'],
    ['Arma el plato', `<div class="ladder hv3"><div class="lplate n2"><div class="pl"><img class="ing on" alt="" src="${URLS[Math.max(2, dish - 1)]}"><img class="ing" alt="" src="${URLS[dish]}"></div></div></div>`, 'Cocina lo que pide el <b>plato</b>.'],
  ]; }
function howShow(i) { const st = howSteps(), [t, vis, txt] = st[i]; howI = i;
  $('howSt').innerHTML = `<h2>${i + 1}. ${t}</h2>${vis}<p class="howtx">${txt}</p>`;
  $('howDots').innerHTML = st.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join(''); $('howB').textContent = i < st.length - 1 ? 'Siguiente' : '¡Entendido!'; }
function how(next) { howNext = next || null; show('how'); howShow(0); }
{ const e = $('howB'); if (e) e.onclick = () => { SFX.click(); if (howI < howSteps().length - 1) return howShow(howI + 1); try { localStorage.setItem('paila-how', '1'); } catch (e) { } const n = howNext; howNext = null; if (n) n(); else show('title'); }; }
{ const e = $('tHow'); if (e) e.onclick = () => { aInit(); SFX.click(); how(() => show('title')); }; }
{ const e = $('pHow'); if (e) e.onclick = () => { SFX.click(); how(() => show('pause')); }; }
{ const e = $('inHow'); if (e) e.onclick = () => { SFX.click(); how(() => intro()); }; }
const howSeen = () => { try { return !!localStorage.getItem('paila-how'); } catch (e) { return true; } };
// la meta en una frase, con el número del bronce
function metaTxt(L) { const b = L.med[0];
  return L.goal ? `Sirve <b>${b} ${b === 1 ? 'plato' : 'platos'}</b>` : `Suma <b>${b} puntos</b>`; }   // al mínimo: lo demás ya se ve jugando
function intro() {
  if (!howSeen()) return how(() => intro());   // primera vez: antes de jugar, los 3 pasos
  const L = S.L, m = menuById(S.menu), nw = MECH.find(([k]) => k === L.i);
  $('inLv').textContent = `${m.name} · nivel ${L.k + 1} de 3`;
  // la demostración usa la comida de esta receta: dos iguales se juntan y sale la siguiente
  const da = Math.min(2 + L.k, SPAWN_MAX - 1), dm = $('inDemo'); dm.querySelector('.da').src = dm.querySelector('.db').src = URLS[da]; dm.querySelector('.dc').src = URLS[da + 1];
  dm.classList.remove('go'); void dm.offsetWidth; dm.classList.add('go');
  $('inGoal').innerHTML = L.goal ? [1, 2, 3].map(m => `<span class="gm">${MEDAL_SVG(m)}<b>${L.med[m - 1]}</b></span>`).join('') : [1, 2, 3].map(m => `<span class="gm">${MEDAL_SVG(m)}<b>${L.med[m - 1]}</b></span>`).join('');
  $('inRule').innerHTML = `<span class="clk" aria-hidden="true"></span><b>${L.dur}</b> segundos`; $('inMeta').innerHTML = metaTxt(L);
  setTimeout(() => { if (scr === 'intro') { helperMood('cheer', true); } }, 500);
  const rv = L.k === 2 ? MECH.find(m => m[0] === L.i - 1 && m[1] !== 'clock' && m[1] !== 'patience') : null, nm = nw && nw[1] !== 'clock' && nw[1] !== 'patience' ? nw : null;
  $('inNew').hidden = true; S.introTip = nm ? `¡Ojo! ${nm[2]}` : '';   // lo nuevo lo cuenta el chef al empezar (la tarjeta queda simple)
  $('inNew').innerHTML = (nm ? `<b>${L.k === 0 ? '¡NUEVO!' : 'Ojo:'}</b> ${nm[2]}<small>${MECH_TIP[nm[1]] || ''}</small>` : '') ;   // sin 'Repaso': menos texto
  show('intro');
}
const MECH_TIP = { gold: 'vale x3', vip: 'más rápido, más premio', chili: 'tócalos', patience: 'hasta 3 platos', clock: 'menos tiempo', burn: 'no la dejes quieta', thief: 'tócalo', quake: 'todo se mueve', wind: 'empuja la comida' };
$('goB').onclick = () => { askMotion(); SFX.click(); show('play'); seedPot(); tapHint(true); layMedalBar(); ui(); };   // el chef no habla mientras está el aviso de tocar; lo nuevo lo cuenta después de la primera comida
$('inBack').onclick = $('fBack').onclick = () => { SFX.click(); choreEnd(); S.ended = true; renderMenus(); show('menus'); };
$('retryB').onclick = () => { SFX.click(); startGame('level', S.menu, Math.floor(Math.random() * 1e9), S.L.idx); };
// Al terminar, el pudú se acerca muchísimo a la cámara: llora a gritos si pierdes, se ríe de felicidad si ganas.
spTexts();
/* ---------- escena de la primera vez: el chef le pregunta al pudú, en serio (de mentira), si quiere ser el mejor chef del mundo ---------- */
function storySeen() { try { return !!localStorage.getItem('paila-story'); } catch (e) { return true; } }
function story(done, opt = {}) {
  try { localStorage.setItem('paila-story', '1'); } catch (e) { }
  show('story');   /* primero: así los títeres ya volvieron de la portada a su lugar de juego */
  const ch = $('chefc'), hp = $('helperc'), home = [[ch, ch.parentNode, ch.nextSibling], [hp, hp.parentNode, hp.nextSibling]];
  const bd = document.createElement('div'); bd.className = 'story'; bd.innerHTML = '<i class="sbg"></i><i class="sspot l"></i><i class="sspot r"></i><i class="slines"></i><i class="stint"></i><i class="sbar t"></i><i class="sbar b"></i><div class="ssub"></div><div class="stitle"></div><button class="sskip" type="button">Saltar ›</button>';
  document.body.appendChild(bd); bd.append(ch, hp);   /* dentro de la escena: los subtítulos y el estallido quedan encima */
  const put = (el, o) => { for (const q in o) el.style.setProperty(q, o[q], 'important'); };
  /* encuadres de cada lienzo (los cambios son cortes secos, sin transición) */
  const BOX = {
    full: { left: '0px', top: '0px', width: '100vw', height: '100dvh' },
    wideL: { left: 'max(0px,calc(50vw - min(52vw,520px) + 4vw))', top: '20dvh', width: 'min(52vw,520px)', height: '62dvh' },
    wideR: { left: 'min(48vw,calc(50vw - 4vw))', top: '20dvh', width: 'min(52vw,520px)', height: '62dvh' },
    otsFG: { left: '-34vw', top: '6dvh', width: '86vw', height: '104dvh' },
    otsBG: { left: '34vw', top: '24dvh', width: '62vw', height: '62dvh' },
  };
  const frame = (el, box, f) => { if (!box) { put(el, { visibility: 'hidden' }); return; } put(el, { position: 'fixed', right: 'auto', bottom: 'auto', transform: 'none', opacity: '1', visibility: 'visible', '-webkit-mask-image': 'none', 'mask-image': 'none', transition: 'none', 'z-index': box === 'otsFG' ? '63' : '62', filter: f || 'none', ...BOX[box] ? BOX[box] : box }); };
  try { CH.chefFace?.(1); CH.chefMood?.('idle'); HP.helperFace?.(-1); HP.helperZoom?.(0); HP.helperMood?.('calm'); HP.helperHold?.(false); } catch (e) { }
  const sub = bd.querySelector('.ssub'), ttl = bd.querySelector('.stitle'); let tms = [], over = false;
  const say = (who, txt, lv = 0) => {   /* subtítulo de cine: el chef en amarillo; el pudú, cada vez más grande */
    if (!who) { sub.className = 'ssub'; return; }
    sub.className = 'ssub on ' + who + ' l' + lv; sub.textContent = txt; void sub.offsetWidth; sub.classList.add('pop');
    try { if (who === 'chef') { CH.chefTalk?.(Math.min(2.2, .5 + txt.length * .05)); SFX.voice?.('chef', lv ? 'angry' : 'idle', Math.min(2, .45 + txt.length * .045)); }
      else { HP.helperTalk?.(.35 + lv * .35); HP.helperMood?.(lv >= 2 ? 'cheer' : 'calm'); sfx('voice', 'pudu', lv >= 1 ? 'cheer' : 'calm', .3 + lv * .5); } } catch (e) { }
    if (who === 'pudu' && lv >= 1) { bd.classList.remove('jolt'); void bd.offsetWidth; bd.classList.add('jolt'); buzz(lv * 25); }
  };
  const clunk = () => { try { SFX.thud?.(1); } catch (e) { } buzz(25); };
  /* plano a plano: quién se ve, cómo, desde dónde se mueve la cámara y qué pasa */
  const ws = [.35, -.35];   /* el chef mira a la derecha y el pudú a la izquierda: de 3/4 cada uno */
  const SH = [
    { ms: 1500, bg: 'dark', c: ['wideL', 'brightness(.1)'], h: ['wideR', 'brightness(.1)'], go() { CH.chefCam?.(null); HP.helperCam?.(null); tms.push(setTimeout(() => { if (over) return; bd.querySelector('.sspot.l').classList.add('on'); put(ch, { filter: 'none' }); clunk(); }, 700)); } },
    { ms: 1700, bg: 'chef', c: ['full'], go() { CH.chefCam({ d: 10, yaw: ws[0] + .15, pitch: -.3, ty: -.3 }, { d: 8, yaw: ws[0], pitch: -.26, ty: -.2 }, 1.7); say('chef', Cap(spName()) + '.'); } },
    { ms: 1300, bg: 'pudu', h: ['full'], go() { HP.helperCam({ d: 5.2, yaw: ws[1], pitch: .04, ty: -.25 }, { d: 4.6, yaw: ws[1] - .05, pitch: .04, ty: -.22 }, 1.3); clunk(); say(); HP.helperLook?.(-1); } },
    { ms: 2100, bg: 'pudu', c: ['otsFG', 'blur(3px) brightness(.55)'], h: ['otsBG'], go() { CH.chefCam({ d: 7, yaw: -2.1, pitch: .05, ty: -.2 }, { d: 6.6, yaw: -2.15, pitch: .05, ty: -.2 }, 2.1); HP.helperCam({ d: 5.8, yaw: ws[1] - .1, pitch: .02, ty: -.25 }, { d: 5.3, yaw: ws[1] - .1, pitch: .02, ty: -.25 }, 2.1); say('chef', '¿Quieres cocinar?'); } },
    { ms: 1200, bg: 'pudu', h: ['full'], go() { HP.helperCam({ d: 4.4, yaw: ws[1], pitch: .03, ty: -.22 }, { d: 4.2, yaw: ws[1], pitch: .03, ty: -.22 }, 1.2); say('pudu', 'Sí.', 0); } },
    { ms: 2300, bg: 'chef', c: ['full'], go() { CH.chefCam({ d: 5.8, yaw: ws[0] - .05, pitch: -.05, ty: .1, roll: .14 }, { d: 5, yaw: ws[0] - .05, pitch: -.05, ty: .1, roll: .2 }, 2.3); say('chef', '¿Quieres sudar en la cocina?'); } },
    { ms: 1400, bg: 'pudu', h: ['full'], go() { HP.helperCam({ d: 6, yaw: ws[1] + .1, pitch: -.18, ty: -.35 }, { d: 5.4, yaw: ws[1] + .1, pitch: -.18, ty: -.35 }, 1.4); say('pudu', 'Sí, chef.', 1); } },
    { ms: 2800, bg: 'red', c: ['full'], go() { CH.chefMood?.('angry'); CH.chefCam({ d: 9, yaw: ws[0] - .5, pitch: -.42, ty: -.4 }, { d: 6.6, yaw: ws[0] - .35, pitch: -.36, ty: -.25 }, 2.8); say('chef', '¿Quieres ser… el MEJOR chef del mundo?', 1); } },
    { ms: 600, bg: 'pudu', h: ['full'], go() { say(); HP.helperCam({ d: 2.5, yaw: ws[1], pitch: .02, ty: .12, sh: 1 }, { d: 2.3, yaw: ws[1], pitch: .02, ty: .12, sh: 1 }, .6); } },
    { ms: 1300, bg: 'pudu', h: ['full'], go() { HP.helperCam({ d: 3.4, yaw: ws[1] + .15, pitch: .05, ty: -.15, sh: .6 }, { d: 4.2, yaw: ws[1] + .1, pitch: .05, ty: -.18, sh: .4 }, .4); say('pudu', '¡SÍ, CHEF!', 2); } },
    { ms: 1500, bg: 'chef', c: ['full'], go() { CH.chefCam({ d: 7.6, yaw: 1.15, pitch: .05, ty: .05 }, { d: 7, yaw: 1.1, pitch: .05, ty: .05 }, 1.5); say('chef', 'No te escucho.', 1); } },
    { ms: 300, bg: 'dark', go() { say(); try { SFX.whoosh?.(); } catch (e) { } } },
    { ms: 1900, bg: 'boom', h: ['full'], go() { HP.helperCam({ d: 7, yaw: ws[1], pitch: .02, ty: -.25, sh: 1.5 }, { d: 3.9, yaw: ws[1], pitch: .02, ty: -.12, sh: 2 }, .35); say('pudu', '¡¡SIIIIIII CHEEEEEF!!', 3); bd.classList.add('boom');
      try { SFX.jackpot?.(); HP.helperMood?.('cheer'); HP.helperTalk?.(2); SFX.voice?.('helper', 'cheer', 2.2); } catch (e) { } buzz([60, 40, 120]); } },
    { ms: 2600, bg: 'dark', c: ['wideL'], h: ['wideR'], go() { say(); bd.classList.remove('boom'); bd.querySelectorAll('.sspot').forEach(e => e.classList.add('on', 'party')); CH.chefCam?.(null); HP.helperCam?.(null); try { CH.chefMood?.('hype'); HP.helperMood?.('cheer'); } catch (e) { }
      ttl.textContent = '¡A cocinar!'; ttl.classList.add('on');
      const cols = ['#ffd35a', '#ff6a4d', '#7dff7a', '#58c8ff', '#ff4fd8', '#fff3dc']; for (let i = 0; i < 46; i++) { const c = document.createElement('i'); c.className = 'sconf'; c.style.left = (Math.random() * 100) + 'vw'; c.style.background = cols[i % cols.length]; c.style.animationDelay = (Math.random() * .4) + 's'; c.style.setProperty('--dx', ((Math.random() - .5) * 30) + 'vw'); c.style.setProperty('--r', (Math.random() * 1080 - 540) + 'deg'); bd.appendChild(c); } } },
  ];
  const end = () => { if (over) return; over = true; tms.forEach(clearTimeout); try { AU.storyStop?.(); } catch (e) { } bd.classList.add('out'); try { CH.chefCam?.(null); HP.helperCam?.(null); } catch (e) { }
    setTimeout(() => { for (const [el, par, nx] of home) { el.removeAttribute('style'); par.insertBefore(el, nx && nx.parentNode === par ? nx : null); } bd.remove(); try { HP.helperHold?.(true); } catch (e) { } done(); }, 450); };
  const cut = i => {   /* corte seco al plano i */
    if (over) return; if (i >= SH.length) return end(); const sh = SH[i]; window.__shotNow = i;
    bd.dataset.bg = sh.bg || 'dark'; bd.querySelectorAll('.sspot').forEach(e => e.style.display = sh.c?.[0]?.startsWith?.('wide') ? '' : 'none');
    frame(ch, sh.c?.[0], sh.c?.[1]); frame(hp, sh.h?.[0], sh.h?.[1]);
    try { sh.go(); } catch (e) { console.warn('escena', i, e); } try { AU.storyCue?.(i); } catch (e) { }   /* música de la escena */
    if (!opt.hold && !window.__storyHold) tms.push(setTimeout(() => cut(i + 1), sh.ms));
  };
  window.__shot = i => { tms.forEach(clearTimeout); tms = []; cut(i); };
  bd.querySelector('.sskip').onclick = e => { e.stopPropagation(); SFX.click(); end(); };
  cut(opt.from || 0);
}
function closeUp(pass, done) {
  const cv = $('helperc'), hd = HP?.helperHead?.(); if (!cv || !hd || !hd.r) return done();
  const bd = document.createElement('div'); bd.className = 'cuBack' + (pass ? ' win' : ''); document.body.appendChild(bd);
  const ph = cv.parentNode, nx = cv.nextSibling; document.body.appendChild(cv); cv.classList.add('cu');
  const r0 = cv.getBoundingClientRect(), put = o => { for (const q in o) cv.style.setProperty(q, o[q], 'important'); };   // hay reglas con !important para su tamaño
  /* tamaño final de una vez (cambiar el tamaño del lienzo cuadro a cuadro se veía glitcheado); entra con fundido y escala */
  put({ left: '0px', top: '24dvh', width: '100vw', height: '76dvh', opacity: '0', transform: 'translateY(40px) scale(.8)' }); void cv.offsetWidth;
  const bonk = !pass && !!CH?.chefBonk; requestAnimationFrame(() => requestAnimationFrame(() => put({ opacity: '1', transform: bonk ? `translate(30vw,9dvh) scale(${PU_S})` : 'none' })));   /* al perder el pudú se corre: deja lugar al chef */
  const bar = document.createElement('div'); bar.className = 'cuBar'; document.body.appendChild(bar);   /* mostrador de títere: tapa donde termina el cuerpo */
  HP?.helperZoom?.(1);
  const mood = pass ? 'laugh' : 'cry'; HP?.helperMood?.(pass ? 'cheer' : 'cry'); HP?.helperFace?.(-1);
  const iv = setInterval(() => { if (pass) HP?.helperMood?.('laugh'); HP?.helperTalk?.(.6); }, 500);
  setTimeout(() => { try { SFX.voice?.('helper', mood, 2); if (!pass) SFX.boo?.(); } catch (e) { } buzz(pass ? [30, 40, 30] : [80, 50, 120]); }, 350);
  const chefOut = bonk ? chefBonks(cv) : null;   /* al perder: el chef entra y le pega con el uslero */
  setTimeout(() => { clearInterval(iv); chefOut?.(); HP?.helperZoom?.(0); bd.classList.add('out'); bar.remove(); cv.classList.remove('cu'); cv.removeAttribute('style'); ph.insertBefore(cv, nx); setTimeout(() => bd.remove(), 400); done(); }, pass ? 2700 : (window.__cuT || 4200));
}
function chefBonks(hc) {
  const cc = $('chefc'); if (!cc || !CH?.chefBonk || !CH.chefBonkTip) return null;
  const ph = cc.parentNode, nx = cc.nextSibling, put = o => { for (const q in o) cc.style.setProperty(q, o[q], 'important'); };
  document.body.appendChild(cc);
  put({ position: 'fixed', left: '-80vw', top: '50.2dvh', right: 'auto', bottom: 'auto', width: '160vw', height: '40dvh', 'z-index': '60', opacity: '0', transform: 'translate(-40vw,0)', transition: 'opacity .35s ease-out, transform .5s cubic-bezier(.2,1.2,.4,1)' });
  let on = true, ox = 0, oy = 0;
  let tip = null, iv = 0;
  const aim = () => {   /* la punta del uslero cae sobre la coronilla del pudú; se repite porque la cámara del pudú se acerca de a poco */
    tip = CH.chefBonkTip();   /* sin guardar: el lienzo del chef cambia de tamaño al llegar */ const hp = puHead(hc, .85); if (!tip || !hp) return;
    /* chef en left -80vw/top 50.2dvh (lienzo ancho: el uslero no se corta) */
    ox = hp.x - (-80 * innerWidth / 100 + tip.x); oy = hp.y - (50.2 * innerHeight / 100 + tip.y);
    ox = Math.max(-innerWidth * .1, Math.min(innerWidth * .6, ox)); oy = Math.max(-innerHeight * .14, Math.min(innerHeight * .08, oy));
    put({ opacity: '1', transform: `translate(${ox.toFixed(0)}px,${oy.toFixed(0)}px)` });
  };
  setTimeout(() => { if (!on) return; aim(); iv = setInterval(() => { if (!on) return; put({ transition: 'opacity .35s ease-out, transform .3s ease-out' }); aim(); }, 150); CH.chefBonk(true, i => {
    if (!on) return; try { SFX.thud(1); sfx('splat'); if (i % 2 === 0) SFX.voice?.('helper', 'cry', .7); } catch (e) { } buzz(35);
    HP?.helperMood?.('cry'); HP?.helperTalk?.(.4); shakeEl(hc, i);   /* el pudú se encoge, se hunde un poco y se queja */
    const hp = puHead(hc, .8); if (hp) for (let i = 0; i < 3; i++) { const e = document.createElement('i'); e.className = 'bonkStar'; e.textContent = '★'; e.style.left = hp.x + 'px'; e.style.top = hp.y + 'px'; e.style.setProperty('--a', (-150 + i * 60) + 'deg'); document.body.appendChild(e); setTimeout(() => e.remove(), 700); }
  }); }, 650);
  return () => { on = false; clearInterval(iv); CH.chefBonk(false); put({ opacity: '0', transform: 'translate(-40vw,0)' }); setTimeout(() => { cc.removeAttribute('style'); ph.insertBefore(cc, nx); }, 380); };
}
const PU_S = .78;
function puHead(c, up) {   /* cabeza del pudú en pantalla, con su posición final de la escena (left 0, top 24dvh, corrido 30vw/9dvh y achicado PU_S), sin contar sacudones */
  const h = HP?.helperHead?.(); if (!h || !h.r) return null; const cw = c.clientWidth, ch = c.clientHeight;
  return { x: cw / 2 + (h.x - cw / 2) * PU_S + 30 * innerWidth / 100, y: 24 * innerHeight / 100 + ch / 2 + (h.y - h.r * up - ch / 2) * PU_S + 9 * innerHeight / 100 };
}
function shakeEl(el, i = 0) { const d = i % 2 ? 1 : -1; try { el.animate([{ translate: '0 0', scale: '1 1', rotate: '0deg' }, { translate: '0 5vh', scale: '1.1 .84', rotate: d * 4 + 'deg', offset: .25 }, { translate: '0 -1vh', scale: '.96 1.05', rotate: -d * 2 + 'deg', offset: .6 }, { translate: '0 0', scale: '1 1', rotate: '0deg' }], { duration: 420, easing: 'ease-out', composite: 'add' }); } catch (e) { } }
function levelEnd(why) {
  choreEnd();
  if (S.ended) return; if (S.cuDone && S.L && S.L.idx + 1 < ALL.length * 3 && medalOf(S.L, pv()) > 0) setTimeout(() => (WM ? Promise.resolve(WM) : import('./worldmap.js').then(m => (WM = m))).then(m => m.preloadMap({ menus: ALL.map(x => x.id), warm: true })).catch(() => { }), 1800);   /* el mapa se prepara mientras se celebra */
  if (!S.cuDone) { S.ended = true; closeUp(medalOf(S.L, pv()) > 0, () => { S.cuDone = true; S.ended = false; levelEnd(why); }); return; } S.ended = true; document.body.classList.remove('fever'); const L = S.L, m = medalOf(L, pv()), pass = m > 0;
  if (pass) { D.lst = D.lst || {}; D.lst[L.idx] = Math.max(D.lst[L.idx] || 0, m); if (lvOpen() <= L.idx) D.lv = L.idx + 1; }
  save();
  const nx = L.idx + 1 < ALL.length * 3 ? levelOf(L.idx + 1) : null;
  $('winT').textContent = why === 'over' ? '¡Se rebalsó!' : medalOf(L, pv()) > 0 ? '¡Bien hecho!' : '¡Casi!';   // corto: lo demás lo dicen las medallas
  $('winImg').hidden = true; $('winName').textContent = why === 'over' ? 'El turno terminó antes, pero tus puntos cuentan.' : `Serviste ${S.got} ${S.got === 1 ? 'comanda' : 'comandas'}`;
  $('winStars').innerHTML = [1, 2, 3].map(k => MEDAL_SVG(k, true)).join(''); $('s-win').classList.toggle('m3', !!(MD3 && MD3.show($('s-win').firstElementChild, 0)));   /* medallas 3D encima de las SVG */ $('winStars').setAttribute('aria-label', pass ? 'Medalla de ' + MEDAL[m] : 'Sin medalla');
  const top = L.med[2] * 1.12; $('wBar').innerHTML = `<i id="wFill"></i>${L.med.map((v, i) => `<span class="mk" style="left:${100 * v / top}%">${MEDAL_SVG(i + 1)}</span>`).join('')}<b id="wScore">0</b>`;
  $('wStats').innerHTML = [[S.got, S.got === 1 ? 'plato' : 'platos'], [items[S.top].n, 'mejor plato']].map(([v, l]) => `<div><b>${v}</b>${l}</div>`).join('');
  wardHint($('wNext'));
  $('nextB').hidden = !pass; $('nextB').textContent = '¡Siguiente!'; $('keepB').textContent = pass ? 'Repetir nivel' : 'Reintentar';

  helperMood(pass ? 'cheer' : 'cry', true); if (pass) setTimeout(() => helperMood('laugh'), 1800); else helperMood('cry');
  track('level_end', { lv: L.idx, m, score: S.score, why }); show('win'); AU.musIntensity?.(0);
  // conteo: el puntaje sube como tragamonedas y al pasar cada marca se enciende la medalla
  let v = 0, got = 0; const PV = pv(), T0 = performance.now(), dur = L.goal ? 1500 : Math.min(2600, 900 + S.score * .8);
  const roll = () => {
    if (scr !== 'win') return; const q = Math.min(1, (performance.now() - T0) / dur), e = 1 - (1 - q) ** 3; v = Math.round(PV * e);
    $('wScore').textContent = v; $('wFill').style.width = Math.min(100, 100 * v / top) + '%'; 
    const mm = medalOf(L, v); while (mm > got) { got++; const sv = $('winStars').children[got - 1]; if (sv) sv.outerHTML = MEDAL_SVG(got).replace('class="medal"', 'class="medal pop"'); MD3?.earn(got); sfx('medal', got); flagBurst(); }
    if (q < 1) requestAnimationFrame(roll);
    else { $('winName').textContent = L.goal ? (pass ? `¡Medalla de ${MEDAL[m]}! Serviste ${S.got} ${S.got === 1 ? 'plato' : 'platos'}` : `Te faltaron ${L.med[0] - S.got} ${L.med[0] - S.got === 1 ? 'plato' : 'platos'} para el bronce`) : pass ? `¡Medalla de ${MEDAL[m]}! ${S.score} puntos` : `Te faltaron ${L.med[0] - S.score} puntos para el bronce`; if (pass) { sfx('jackpot', true); flagBurst(); $('nextB').hidden = !nx; if (nx) $('nextB').textContent = '¡Siguiente!'; } else SFX.over(false); }
  };
  requestAnimationFrame(roll); buzz([30, 40, 30]);
}
function goalReached() {
  S.goalDone = true; const nx = ALL[S.R.i + 1];
  if (nx && unlocked() <= S.R.i + 1) { D.unlock = S.R.i + 2; save(); }
  track('goal', { menu: S.menu }); ui();
  if (S.mode === 'free') setTimeout(() => { if (scr === 'play') showWin(); }, 1700);   // el plato nuevo se luce antes
  else toast('¡Meta!');
}
// Presión: el caldo sube, los clientes esperan, la comida se quema y el reloj corre.
function pressure(dt) {
  if ((tut && tut < 3) || scr !== 'play' || S.dying) return;
  const rise = S.mode === 'level' ? S.R.rise * (1 + .12 * (S.heat || 0)) * (S.fever > 0 ? .3 : 1) : S.R.rise * (1 + S.time / 150); S.lvl = Math.min(H - LINE - 30, S.lvl + rise * dt);
  if (S.R.patience) S.ms.forEach((m, i) => {
    if (m.ttl == null) return; m.ttl -= dt;
    const el = $('ms' + m.id); if (el) { const f = Math.max(0, m.ttl / m.tt); const b = el.querySelector('.tm i'); if (b) { b.style.width = (f * 100).toFixed(1) + '%'; b.style.background = f < .25 ? '#d6271b' : f < .5 ? '#e8a23a' : '#4c9a2a'; } }
    if (m.ttl <= 0) { S.lvl += 45; toast('¡Se fue!'); SFX.warn(); buzz([40, 30, 40]); const nm = mkMission(S, items); nm.id = nid++; nm.fresh = 1; nm.ttl = nm.tt = Math.max(30, 55 - S.done * 2); S.ms[i] = nm; renderMissions(); }
  });
  if (S.R.burn) for (const o of S.b) {
    if (o.burnt) continue; const still = Math.abs(o.vx) + Math.abs(o.vy) < 25 && o.age > 2, hot = o.y + rad(o) > H - S.lvl - 8;
    o.heat = (o.heat || 0) + (still ? (hot ? 1 : .3) : -.5) * dt; o.heat = Math.max(0, o.heat);
    if (o.heat > 22) { o.burnt = true; madUp(.5); burst(o.x, o.y, 9, 10); float(o.x, o.y - rad(o), '¡Se quemó!', '#3a2c24', 16); SFX.warn(); }
  }
  if (S.mode === 'level') {
    orderTick(dt); chiliTick(dt); helpTick(dt); choreTick(dt); evChipTick(dt); msgTick(); noirTick(dt); const was = Math.ceil(S.left); S.left -= dt; const now = Math.ceil(S.left);
    if (now !== was) { ui(); if (now <= 10 && now > 0) { sfx('tick'); if (now === 10) { banner('¡10 SEGUNDOS!', '#ff6a4d', 3); } } if (now === 30) banner('¡30 SEGUNDOS!', '#ffd35a', 1); }
    if (S.fever > 0) { S.fever -= dt; if (S.fever <= 0) { S.fever = 0; S.fev = 0; document.body.classList.remove('fever'); } } else S.fev = Math.max(0, S.fev - .05 * dt);
    const el = S.L.dur - S.left, hz = Math.floor(el / 20);
    if (hz > (S.heat || 0) && S.left > 8 && !S.L.goal) { S.heat = hz; banner('¡FUEGO MÁS FUERTE!', '#ff6a4d'); flash(.35); }
    S.paceT -= dt;
    if (S.paceT <= 0 && S.left > 3 && !S.L.goal) {   // en los niveles de platos el chef no reta ni sube el fuego
      const want = S.L.med[0] * Math.min(1, el / (S.L.dur * .92)), r = S.score / Math.max(1, want);
      S.mood = r < .55 ? -2 : r < .85 ? -1 : r > 1.35 ? 1 : 0;
      if (S.mood < 0) { chefSay(pick('scold', Math.max(0, S.L.med[0] - S.score)), 2); CH?.chefScold?.(); try { HP?.helperLook?.(-1); HP?.helperTalk?.(.4); } catch (e) { } S.paceT = S.mood < -1 ? 5 : 7; }
      else if (S.mood > 0 && S.med < 3) { chefSay(pick('praise'), 1); S.paceT = 11; } else S.paceT = 6;
    }
    if (S.mood < 0 && Math.random() < dt * 1.2) CH?.chefMood?.('angry');
    if (S.left <= 0 && !S.dying) { S.left = 0; S.dying = { t: 1.6, why: 'time' }; sfx('jackpot', true); flash(.7); }
  }
  if (S.R.clock) { const was = Math.ceil(S.left); S.left -= dt; if (Math.ceil(S.left) !== was) ui(); if (S.left <= 10 && Math.ceil(S.left) !== was) SFX.warn(); if (S.left <= 0) { S.left = 0; if (S.mode === 'level') { if (!S.dying && !S.won) { S.dying = { t: 1.4, why: 'clock' }; toast('¡Hora de cierre!'); SFX.warn(); } return; } toast('¡Hora de cierre!'); finalize(); } }
}
function lose() { if (S.won || S.dying) return; S.dying = { t: 1.8, why: 'over' }; toast('¡Se rebalsa la paila!', false, 3); SFX.warn(); shake = 18; buzz([80, 40, 80]); }
function died(why) {
  S.dying = null;
  if (S.mode === 'level') return levelEnd(why);
  if (!S.revived) { show('save'); } else finalize();
}
$('saveB').onclick = () => {
  SFX.click();
  rewarded('revive').then(okk => {
    if (!okk) return finalize();
    S.revived = true; const sorted = [...S.b].sort((a, b) => (a.y - rad(a)) - (b.y - rad(b)));
    const kill = sorted.filter((o, i) => i < 4 || o.y - rad(o) < LINE + 120); kill.forEach(o => burst(o.x, o.y, o.t, 10));
    S.b = S.b.filter(o => !kill.includes(o)); danger = 0; grace = 2; S.lvl = Math.min(S.lvl, 40); show('play'); toast('¡Paila salvada!', false, 3); SFX.spoon(); track('revive');
  });
};
$('endB').onclick = () => { SFX.click(); finalize(); };
function streakUp(k) { const st = D.streak; if (st.last === k) return; st.n = st.last === prevKey(k) ? st.n + 1 : 1; st.last = k; st.max = Math.max(st.max, st.n); }
function finalize() {
  S.ended = true; const rec = S.score > D.best && S.score > 0; if (rec) D.best = S.score;
  D.tops[S.menu] = Math.max(D.tops[S.menu] ?? -1, S.top); D.stats.time += Math.round(S.time); D.stats.merges += S.merges;
  D.hist.push({ s: S.score, top: S.top, menu: S.menu, mode: S.mode, k: today }); D.hist.sort((a, b) => b.s - a.s); D.hist = D.hist.slice(0, 10);
  let msg = '', won = S.mode === 'reto' && S.score > S.target;
  if (S.mode === 'daily' && !S.practice) { D.daily[S.seed] = { s: S.score, top: S.top, menu: S.menu }; streakUp(S.seed); msg = `Quedó registrado tu desafío del ${fmtKey(S.seed)}. Racha: ${D.streak.n} ${D.streak.n === 1 ? 'día' : 'días'}.`; }
  else if (S.mode === 'daily') msg = `Fue de práctica. Tu marca oficial de hoy: ${D.daily[S.seed].s}.`;
  if (S.mode === 'reto') msg = won ? `¡Le ganaste al reto por ${S.score - S.target} puntos!` : `Te faltaron ${S.target - S.score + 1} puntos para ganar el reto.`;
  save(); track('over', { mode: S.mode, menu: S.menu, score: S.score, top: S.top, time: Math.round(S.time), revived: S.revived });
  $('ovT').textContent = won ? '¡Ganaste el reto!' : '¡Se rebalsó la paila!';
  $('rec').hidden = !rec; $('ovimg').src = URLS[S.top]; $('ovimg').alt = items[S.top].n;
  $('oStats').innerHTML = `<div><b>${S.score}</b>puntos</div><div><b>${S.done}</b>encargos</div><div><b>${items[S.top].n}</b>mejor pieza</div>`;
  $('ovMsg').hidden = !msg; $('ovMsg').textContent = msg;
  const text = shareText(S, items), link = linkFor(S);
  $('waB').href = 'https://wa.me/?text=' + encodeURIComponent(`${text} ${link}`);
  SFX.over(rec || won); buzz([60, 40, 120]); show('over');
}
$('copyB').onclick = () => {
  SFX.click(); const b = $('copyB');
  navigator.clipboard.writeText(`${shareText(S, items)} ${linkFor(S)}`).then(() => { b.textContent = '¡Copiado!'; }, () => { b.textContent = 'No se pudo copiar'; }).finally(() => setTimeout(() => b.textContent = 'Copiar enlace', 1800));
};
$('shareB').onclick = () => {
  SFX.click(); const skin = SKINS.find(k => k.id === D.skin) || SKINS[0];
  const img = buildImage({
    S, items, menuName: menuById(S.menu).name, sprites: SPR[0], skin,
    label: S.mode === 'daily' ? `Desafío del ${fmtKey(S.seed)}` : S.mode === 'reto' ? 'Reto' : 'Partida libre',
    drawBoard: (c, x, y, k) => { c.save(); c.translate(x, y); c.scale(k, k); drawScene(c, false); c.restore(); },
  });
  track('share', { mode: S.mode });
  shareImage(img, shareText(S, items), linkFor(S)).then(r => {
    if (r === 'copied') { $('ovMsg').hidden = false; $('ovMsg').textContent = 'Imagen copiada. Pégala en WhatsApp o donde quieras, junto con el enlace.'; }
    else if (r === 'show') { $('shareImg').src = img.toDataURL('image/png'); show('img'); }
  });
};
$('imgClose').onclick = () => { SFX.click(); show('over'); };

/* ---------- efectos ---------- */
const PC = ['#ffd35a', '#ff6a4d', '#cfe27a', '#ffffff', '#f0b04c', '#7fb0ff'];
function burst(x, y, t, n) { if (RM) n = Math.min(n, 6); for (let i = 0; i < n; i++) { const a = Math.random() * 7, s = 80 + Math.random() * 240; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, l: .6 + Math.random() * .5, c: PC[(i + t) % 6], r: 2 + Math.random() * 3.5, st: i % 4 === 0, rot: Math.random() * 7, vr: (Math.random() - .5) * 10 }); } }
/* estampas: cada moneda, chispa y estrella se pinta una vez en una lámina y después solo se copia. En una mezcla grande eran
   unas 400 figuras dibujadas a mano por cuadro; ahora son copias de una misma imagen, que la tarjeta gráfica hace de una vez */
const AT = { cv: null, x: null, k: 0, m: new Map(), px: 0, py: 0, row: 0 };
function stampOf(kind, col, r, k) {
  if (!AT.cv) { AT.cv = document.createElement('canvas'); AT.cv.width = AT.cv.height = 512; AT.x = AT.cv.getContext('2d'); }
  const q = kind === 'fl' ? r : Math.ceil(r * 2) / 2, key = kind + (kind === 'coin' || kind === 'bub' ? '' : col) + q;
  if (AT.k !== k) { AT.k = k; AT.m.clear(); AT.px = AT.py = AT.row = 0; AT.x.setTransform(1, 0, 0, 1, 0, 0); AT.x.clearRect(0, 0, 512, 512); }
  let t = AT.m.get(key); if (t) return t;
  const w = Math.ceil((kind === 'fl' ? 14 : kind === 'st' ? q * 1.8 + 1 : q + 2.5) * k) * 2 + 2, x = AT.x;
  if (AT.px + w > 512) { AT.px = 0; AT.py += AT.row + 1; AT.row = 0; }
  if (AT.py + w > 512) { AT.k = 0; return stampOf(kind, col, r, k); }
  AT.bad = true; t = { x: AT.px, y: AT.py, w, r: q }; AT.px += w + 1; AT.row = Math.max(AT.row, w); AT.m.set(key, t);
  x.setTransform(k, 0, 0, k, t.x + w / 2, t.y + w / 2); x.fillStyle = col;
  const ci = (cx, cy, rr) => { x.beginPath(); x.arc(cx, cy, rr, 0, 7); x.fill(); };
  if (kind === 'coin') { x.fillStyle = '#a8741a'; ci(0, 1.5, q); x.fillStyle = '#f2c230'; ci(0, 0, q); x.fillStyle = '#fff2a8'; ci(-q * .3, -q * .3, q * .35); }
  else if (kind === 'bub') { x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 1.5; x.beginPath(); x.arc(0, 0, q, 0, 7); x.stroke(); }
  else if (kind === 'fl') { x.beginPath(); x.moveTo(-6, 0); x.lineTo(6, 0); x.lineTo(0, 13); x.fill(); }
  else if (kind === 'st') star(x, q * 1.8); else ci(0, 0, q);
  return t;
}
/* la lámina se copia como imagen fija: copiar desde un lienzo vivo obliga al navegador a revisarlo en cada moneda */
function stampImg() {
  if (!AT.bad && AT.im) return AT.im; AT.bad = false; AT.im?.close?.(); AT.im = null;
  try { const o = new OffscreenCanvas(512, 512); o.getContext('2d').drawImage(AT.cv, 0, 0); AT.im = o.transferToImageBitmap(); } catch (e) { return AT.cv; }
  return AT.im;
}
function stampWarm(k) { { const x = document.createElement('canvas').getContext('2d'); for (const z of [14, 16, 18, 20, 30]) { x.font = `900 ${z}px system-ui,sans-serif`; x.fillText('✓', 0, 20); x.font = `400 ${z}px 'Lilita One',system-ui,sans-serif`; x.fillText('✓+x0123456789', 0, 20); } }   /* la primera vez que se escribe el ✓ el navegador busca la letra en todo el sistema */
  for (let r = 6; r <= 9; r += .5) stampOf('coin', '#f2c230', r, k); for (const c of PC) for (let r = 2; r <= 5.5; r += .5) { stampOf('dot', c, r, k); stampOf('st', c, r, k); } }   /* todas las de monedas y chispas, listas antes de la primera mezcla */
/* textos chicos (x5, +30...): se escriben una vez y se copian */
const TXC = new Map();
function smallTxt(p, c) {
  const k = Math.max(1, cv.width / W) * 1.1, key = p.s + '|' + p.z + '|' + p.c + '|' + k; let g = TXC.get(key); if (g) return g;
  const m = c.measureText(p.s), pad = 6, w = m.width + pad * 2, h = p.z * 1.5 + pad * 2, o = document.createElement('canvas'); o.width = Math.ceil(w * k); o.height = Math.ceil(h * k);
  const x = o.getContext('2d'); x.scale(k, k); x.font = c.font; x.textAlign = 'center'; x.textBaseline = c.textBaseline; x.lineJoin = c.lineJoin; const ox = w / 2, oy = pad + p.z * 1.1;
  x.lineWidth = 5; x.strokeStyle = '#fff6df'; x.strokeText(p.s, ox, oy); x.fillStyle = p.c; x.fillText(p.s, ox, oy);
  if (TXC.size > 50) TXC.clear(); g = { cv: o, k, ox: ox * k, oy: oy * k }; TXC.set(key, g); return g;
}
function flagBurst() { const n = RM ? 8 : 36, cols = season.pen; for (let i = 0; i < n; i++) parts.push({ x: Math.random() * W, y: -10 - Math.random() * 60, vx: (Math.random() - .5) * 80, vy: 60 + Math.random() * 120, l: 1.6 + Math.random(), c: cols[i % 3], r: 5, fl: 1, rot: Math.random() * 7, vr: (Math.random() - .5) * 8, g: 120 }); }
/* el borde con resplandor de los puntajes grandes: el desenfoque (shadowBlur) es carísimo en el celular y se repetía
   cada cuadro; ahora se pinta una vez por texto, a la resolución de pantalla, y después solo se estampa */
const GLC = new Map();
function glowTxt(p, c) {
  const km = Math.max(1, cv.width / W), k = km * 1.1;   /* se pinta a su tamaño más grande (escala 1.1) para que no se vea borroso */
  if (p.gs && p.gs.k === k) return p.gs;
  const gk = p.s + '|' + p.z + '|' + p.glow + '|' + k, g0 = GLC.get(gk); if (g0) return (p.gs = g0);   /* el mismo puntaje se repite mucho: se reusa */
  const m = c.measureText(p.s), pad = 34, w = m.width + pad * 2, h = p.z * 1.4 + pad * 2, o = document.createElement('canvas');
  o.width = Math.ceil(w * k); o.height = Math.ceil(h * k); const x = o.getContext('2d'); x.scale(k, k);
  x.font = c.font; x.textAlign = 'center'; x.textBaseline = c.textBaseline; x.lineJoin = 'round'; x.shadowColor = p.glow; x.shadowBlur = 22 * k / (km * 1.05);   /* shadowBlur va en píxeles de pantalla: mismo halo que antes a tamaño normal */ x.lineWidth = 9; x.strokeStyle = '#2b1408';
  const ox = w / 2, oy = pad + p.z; x.strokeText(p.s, ox, oy);
  if (GLC.size > 40) GLC.clear(); GLC.set(gk, p.gs = { cv: o, k, ox: ox * k, oy: oy * k }); return p.gs;
}
function float(x, y, s, c, z) { x = Math.max(70, Math.min(W - 70, x)); for (let i = 0; i < 4; i++) if (texts.some(p => Math.abs(p.x - x) < 90 && Math.abs(p.y - y) < z + 6)) y -= z + 8; texts.push({ x, y, s, c, z, l: 1.1 }); }

/* ---------- dibujo ---------- */
function dark() { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; }
const BGC = {};
function bgFor(dk) {
  if (BGC[dk]) return BGC[dk];
  const o = document.createElement('canvas'); o.width = W * 2; o.height = H * 2; const c = o.getContext('2d'); c.scale(2, 2);
  let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, dk ? '#55301f' : '#fff3d8'); g.addColorStop(1, dk ? '#2f1a10' : '#f0d3a0'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(90,30,10,.32)'); g.addColorStop(.22, 'rgba(90,30,10,0)'); g.addColorStop(.7, 'rgba(90,30,10,0)'); g.addColorStop(1, 'rgba(90,30,10,.4)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  g = c.createLinearGradient(0, 0, 0, 60); g.addColorStop(0, 'rgba(60,20,5,.35)'); g.addColorStop(1, 'rgba(60,20,5,0)'); c.fillStyle = g; c.fillRect(0, 0, W, 60);
  c.fillStyle = 'rgba(90,30,10,.18)'; c.beginPath(); c.ellipse(W / 2, H + 10, W * .62, 70, 0, 0, 7); c.fill();
  const rr = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
  for (let i = 0; i < 260; i++) { c.fillStyle = rr() < .5 ? 'rgba(120,50,20,.07)' : 'rgba(255,255,255,.08)'; c.beginPath(); c.arc(rr() * W, rr() * H, .6 + rr() * 1.6, 0, 7); c.fill(); }
  c.globalAlpha = dk ? .05 : .07; c.fillStyle = dk ? '#fff' : '#a8462a'; for (let i = 0; i < 9; i++) { c.save(); c.translate(30 + i * 42, H - 30 - (i % 2) * 30); star(c, 10); c.restore(); }
  return BGC[dk] = o;
}
// Dibuja el interior de la paila en coordenadas del mundo (W×H). live=false para la imagen de compartir.
function drawScene(c, live) {
  const dk = live ? dark() : false, d3 = is3(), showAim = live && (scr === 'play' || scr === 'pause') && !aim;
  const line = () => { const pulse = danger > 0 ? .55 + .45 * Math.sin(clock * 16) : .35, [x0, y0] = P3(0, LINE), [x1, y1] = P3(W, LINE); c.globalAlpha = pulse; c.strokeStyle = danger > 0 ? '#d6271b' : (d3 ? '#ffe2b8' : '#a8462a'); c.lineWidth = danger > 0 ? 3.5 : 2.5; c.setLineDash([10, 8]); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; if (danger > 0) { c.fillStyle = `rgba(214,39,27,${Math.min(.18, danger * .08)})`; c.fillRect(0, 0, W, H); } };
  const L = S.b.map(o => ({ id: o.id, t: o.t, x: o.x, y: o.y, a: o.a, s: .75 + .25 * o.g + (o.g < 1 ? Math.sin(o.g * Math.PI) * .18 : 0), sq: o.sq || 0, b: o.burnt ? 2 : (o.heat > 14 ? 1 : 0), m: o.burnt || o.heat > 14 || (live && danger > 0 && o.y - R[o.t] < LINE + 50) ? 2 : (o.bt < 0 ? 1 : 0) }));
  const r = R[S.cur], axc = Math.max(r, Math.min(W - r, ax)), hk = Math.min(1, hold / HOLD), ay = SPAWN + HOLD_DROP * hk + (cool > 0 ? -6 * cool : 0) + (RM ? 0 : Math.sin(clock * 4) * 2 * (1 - hk)) + (hk > .66 && !RM ? Math.sin(clock * 40) * 1.6 * (hk - .66) * 3 : 0);
  const guide = () => { const [x0, y0] = P3(axc, SPAWN + r, r), [x1, y1] = P3(axc, H, r); c.globalAlpha = .3; c.strokeStyle = d3 ? '#ffe9c8' : (dk ? '#fbe7c6' : '#7d2f19'); c.lineWidth = 2; c.setLineDash([4, 6]); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; };
  // cuenta regresiva junto a la comida en la mano: 3, 2, 1 con un anillo que se vacía (para que se entienda que es un timer)
  const holdTimer = () => {
    const left = HOLD - hold; if (AIM?.on || !showAim || cool > 0 || S.lastDrop == null || hold <= .15) return;
    const side = axc > W - 100 ? -1 : 1, [qx, qy] = P3(axc + side * (r + 18), ay, r), [ex] = P3(axc + side * (r + 18) + 13, ay, r), rr = Math.max(10, Math.abs(ex - qx)),   /* contador chico */ n = Math.ceil(left), f = left / HOLD, pop = 1 + .12 * Math.max(0, (left % 1) - .75) * 4;
    c.save(); c.translate(qx, qy); c.scale(pop, pop);
    c.fillStyle = 'rgba(43,20,8,.88)'; c.beginPath(); c.arc(0, 0, rr, 0, Math.PI * 2); c.fill();
    c.strokeStyle = n <= 1 ? '#ff6a4d' : '#ffd35a'; c.lineWidth = rr * .22; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, rr * .82, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f); c.stroke();
    c.fillStyle = '#fff6df'; c.font = `400 ${Math.round(rr * 1.15)}px 'Lilita One',system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, 0, rr * .06);
    c.restore();
  };
  // primeros niveles: un anillo verde que late marca en la olla las comidas iguales a la que tienes en la mano ("suéltala aquí")
  const wildHeld = () => { if (!showAim || cool > 0 || !S.wildNext) return; c.save(); c.lineWidth = 6; const [hx, hy] = P3(axc, ay, r), r0 = (Math.abs(P3(axc + r, ay, r)[0] - hx) || r) + 8; for (let k = 0; k < 6; k++) { c.strokeStyle = `hsl(${(k * 60 + clock * 240) % 360},90%,60%)`; c.beginPath(); c.arc(hx, hy, r0, k * Math.PI / 3 + clock * 3, (k + 1) * Math.PI / 3 + clock * 3); c.stroke(); } c.restore(); };   // comodín: la comida en la mano brilla en arcoíris
  // nombre de la comida en la mano, escrito justo debajo de ella (la sigue al apuntar; ahí nunca hay nada más)
  const heldName = () => {
    return;   // el nombre va fijo arriba de la olla (#held), lejos de la pieza
    if (!showAim || cool > 0 || !items[S.cur] || $('tapHint')?.classList.contains('on')) return; const nm = items[S.cur].n + (S.wildNext ? ' · comodín' : ''); let [hx, hy] = P3(axc, ay + r + 17, r); const [ex] = P3(axc + 100, ay, r), k = Math.abs(ex - hx) / 100 || 1, fz = Math.round(21 * k);
    c.save(); c.font = `400 ${fz}px 'Lilita One',system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; const tw = c.measureText(nm).width, [lx] = P3(8, ay, r), [rx] = P3(W - 8, ay, r);
    // al costado contrario del contador (que va a la derecha salvo en el borde), a la altura de la pieza: abajo se mezclaba con lo que cae
    const sd = axc > W - 100 ? 1 : -1, [px0, py0] = P3(axc + sd * (r + 10), ay, r); let x = px0 + sd * tw / 2; if (x - tw / 2 < lx || x + tw / 2 > rx) x = P3(axc - sd * (r + 66), ay, r)[0] - sd * tw / 2;   // sin espacio: pasa al otro lado, más allá del contador
    x = Math.max(lx + tw / 2, Math.min(rx - tw / 2, x)); hy = py0;
    c.lineJoin = 'round'; c.lineWidth = fz * .32; c.strokeStyle = 'rgba(43,20,8,.85)'; c.strokeText(nm, x, hy); c.fillStyle = S.wildNext ? '#ffd35a' : '#fff6df'; c.fillText(nm, x, hy); c.restore();
  };
  // comida que es justo la del pedido: anillo dorado que se cierra y un ✓ antes de volar al "¡DAME!"
  const srvMark = () => { for (const o of S.b) if (o.srv > 0 && !o.dead) { const [qx, qy] = P3(o.x, o.y, R[o.t]), f = Math.min(1, o.srv / .5), rr = rad(o) + 6; c.save(); c.lineWidth = 6; c.strokeStyle = '#ffd35a'; c.beginPath(); c.arc(qx, qy, rr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f); c.stroke(); c.fillStyle = '#2fa84f'; c.beginPath(); c.arc(qx + rr * .75, qy - rr * .75, 13, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = "400 18px 'Lilita One',system-ui,sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('✓', qx + rr * .75, qy - rr * .75 + 1); c.restore(); } };
  const pairHint = () => {
    return;   // sin anillo verde: la comida igual ya brilla como aviso
    if (!showAim || cool > 0 || !S.L?.goal) return; c.save(); c.lineWidth = 4; c.setLineDash([8, 6]); c.lineDashOffset = -clock * 30;
    for (const o of S.b) if (o.t === S.cur && !o.dead && !o.burnt && o.age > .6) { const [qx, qy] = P3(o.x, o.y, R[o.t]), p = .5 + .5 * Math.sin(clock * 5); c.globalAlpha = .55 + .4 * p; c.strokeStyle = '#7dff7a'; c.beginPath(); c.arc(qx, qy, rad(o) + 6 + 3 * p, 0, Math.PI * 2); c.stroke(); }
    c.restore();
  };
  if (d3) {
    if (showAim && cool <= 0) L.push({ id: -1, t: S.cur, x: axc, y: ay, a: RM ? 0 : Math.sin(clock * 3) * .12, s: 1, sq: 0, m: Math.sin(clock * 1.3) > .97 ? 1 : 0 });
    const lay = live && ctxU && LAYERS, c0 = c; if (lay) c = ctxU;   /* lo que va bajo la comida se pinta en la capa de abajo */
    dropBand(c);
    // cada comida con su sombra de contacto y una silueta oscura detrás: se separa del fondo y de las demás
    for (const o of S.b) { const [qx, qy] = P3(o.x, o.y, R[o.t]), r0 = rad(o);
      c.fillStyle = 'rgba(30,12,4,.38)'; c.beginPath(); c.ellipse(qx, qy + r0 * .88, r0 * .95, r0 * .26, 0, 0, 7); c.fill();
    }
    // pista suave: de vez en cuando (y si llevas rato sin soltar) brillan un momento las comidas iguales a la de tu mano
    const idle = clock - (S.lastDrop ?? clock), ph = clock % 8, env = Math.max(ph < 1.6 ? Math.sin(ph / 1.6 * Math.PI) : 0, idle > 5 ? .6 + .4 * Math.sin(clock * 4) : 0);
    const hint = live && scr === 'play' && !S.dying && env > .02 && !$('tapHint')?.classList.contains('on') ? S.b.filter(o => o.t === S.cur && !o.burnt && o.age > .25 && o.y > LINE) : [];
    for (const o of hint) { const [qx, qy] = P3(o.x, o.y, R[o.t]), r0 = rad(o), rr = r0 * (1.35 + .15 * env), g = c.createRadialGradient(qx, qy, r0 * .6, qx, qy, rr);
      g.addColorStop(0, `rgba(255,236,150,${.7 * env})`); g.addColorStop(1, 'rgba(255,210,80,0)'); c.fillStyle = g; c.beginPath(); c.arc(qx, qy, rr, 0, 7); c.fill(); }
    c = c0;
    { const img = R3.render(S.menu, L, live ? cv.width : W * 2, live ? cv.height : H * 2, live ? clock : 0, { beat: live ? potK || 0 : 0, lvl: S.lvl || 0, heat: Math.min(1, (S.lvl || 0) / (H - LINE)) });
      if (!lay) c.drawImage(img, 0, 0, W, H); else lastLive = [S.menu, L, cv.width, cv.height, clock, { beat: potK || 0, lvl: S.lvl || 0, heat: Math.min(1, (S.lvl || 0) / (H - LINE)) }]; }
    if (!live && ctxU && LAYERS) relive();
    // (sin anillo ni flecha: era demasiado)
    if (live) { if (S.mode === 'level') drawPot(c); line(); drawFx(c); if (S.mode === 'level') { drawHelp(c); drawChores(c); } } if (showAim) AIM?.on ? aimDraw(c) : guide(); srvMark(); wildHeld(); pairHint(); heldName(); holdTimer();
  } else {
    c.drawImage(bgFor(dk), 0, 0, W, H); dropBand(c); if (live) line();
    for (const o of S.b) drawShadow(c, o.t, o.x, o.y, .75 + .25 * o.g);
    if (showAim) { if (!AIM?.on) guide(); c.globalAlpha = cool > 0 ? .45 : 1; drawPiece(c, SPR, S.cur, axc, ay, RM ? 0 : Math.sin(clock * 3) * .12, 1, 0, Math.sin(clock * 1.3) > .97 ? 1 : 0); c.globalAlpha = 1; } srvMark(); wildHeld(); pairHint(); heldName(); holdTimer();
    for (const o of L) drawPiece(c, SPR, o.t, o.x, o.y, o.a, o.s, o.sq, o.m);
    if (showAim) aimDraw(c);
    if (S.lvl > .5) { c.fillStyle = 'rgba(231,166,60,.8)'; c.fillRect(0, H - S.lvl, W, S.lvl); }
  }
  if (!live) return;
  if (S.dying) { const d = S.dying, msg = { over: '¡Se rebalsa!', time: '¡CAMPANA!', clock: '¡Hora de cierre!', goal: '¡LO LOGRASTE!' }[d.why], k = Math.min(1, (1.8 - d.t) * 4); c.fillStyle = d.why === 'time' || d.why === 'goal' ? 'rgba(255,211,90,.25)' : `rgba(214,39,27,${d.why === 'over' ? .3 : .15})`; c.fillRect(0, 0, W, H);
    c.save(); c.translate(W / 2, 200); c.rotate(-.06); c.scale(.5 + k * .5, .5 + k * .5); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = "54px 'Lilita One',system-ui,sans-serif"; { const f = Math.min(1, (W - 50) / c.measureText(msg).width); c.scale(f, f); } c.lineJoin = 'round'; c.lineWidth = 12; c.strokeStyle = '#2b1408'; c.strokeText(msg, 0, 0); c.fillStyle = '#fff6df'; c.fillText(msg, 0, 0); c.restore(); }
  else if (danger > 0) { const n = Math.max(1, Math.ceil(DANGER_TIME - danger)), f = (DANGER_TIME - danger) % 1; c.save(); c.translate(W / 2, 190); c.scale(1 + f * .4, 1 + f * .4); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = "72px 'Lilita One',system-ui,sans-serif"; c.lineJoin = 'round'; c.lineWidth = 10; c.strokeStyle = '#fff6df'; c.strokeText(n, 0, 0); c.fillStyle = '#d6271b'; c.fillText(n, 0, 0); c.font = "18px 'Lilita One',system-ui,sans-serif"; c.lineWidth = 5; c.strokeText('¡Pasó la línea!', 0, 50); c.fillText('¡Pasó la línea!', 0, 50); c.restore(); }
  if (!d3) { drawFx(c); if (S.mode === 'level') { drawHelp(c); drawChores(c); } }
  drawThief(c);
  if (aim) { c.fillStyle = 'rgba(29,63,143,.12)'; c.fillRect(0, 0, W, H); }
  for (const p of rings) { const q = 1 - p.l / .45, [qx, qy] = P3(p.x, p.y, p.r * 1.6); c.globalAlpha = Math.min(1, p.l / .45); c.strokeStyle = p.c; c.lineWidth = 6 * (1 - q) + 1; c.beginPath(); c.arc(qx, qy, Math.max(1, p.r + q * 60), 0, 7); c.stroke(); }
  if (live && AT.wk !== cv.width) { AT.wk = cv.width; stampWarm(c.getTransform().a); stampImg(); }
  if (parts.length) { const m = c.getTransform(), B = m.a, ox = m.e, oy = m.f; for (const p of parts) p.sp = stampOf(p.coin ? 'coin' : p.bub ? 'bub' : p.fl ? 'fl' : p.st ? 'st' : 'dot', p.c, p.r, B); const im = stampImg();
    for (const p of parts) { const [qx, qy] = P3(p.x, p.y), t = p.sp, q = p.r / t.r;
      c.globalAlpha = p.bub ? Math.min(.7, p.l) : Math.min(1, p.l * 2);
      const cs = (p.fl || p.st) ? Math.cos(p.rot) : 1, sn = (p.fl || p.st) ? Math.sin(p.rot) : 0, wx = p.coin ? Math.cos(p.rot) : 1;
      c.setTransform(q * cs * wx, q * sn, -q * sn, q * cs, qx * B + ox, qy * B + oy); c.drawImage(im, t.x, t.y, t.w, t.w, -t.w / 2, -t.w / 2, t.w, t.w); }
    c.setTransform(m); }
  c.textAlign = 'center'; c.lineJoin = 'round';
  for (const p of texts) { const a = 1.1 - p.l, sc = a < .12 ? .5 + a / .12 * .6 : 1.1 - Math.min(.1, a - .12); const [qx, qy] = P3(p.x, p.y); c.globalAlpha = Math.min(1, p.l * 2); c.save(); c.translate(qx, qy); c.scale(sc, sc); c.font = `${p.z}px 'Lilita One',system-ui,sans-serif`; if (p.big) { c.rotate(Math.sin(p.l * 9) * .06); const g = glowTxt(p, c); c.drawImage(g.cv, -g.ox / g.k, -g.oy / g.k, g.cv.width / g.k, g.cv.height / g.k); c.fillStyle = p.c; c.fillText(p.s, 0, 0); c.globalAlpha *= .6; c.fillStyle = '#fff'; c.fillText(p.s, 0, -2); } else { const g = smallTxt(p, c); c.drawImage(g.cv, -g.ox / g.k, -g.oy / g.k, g.cv.width / g.k, g.cv.height / g.k); } c.restore(); }
  { const h = $('held'), nm = items[S.cur].n; if (performance.now() < (reveal.until || 0)) { } else if (h.textContent !== nm) h.textContent = nm; h.classList.toggle('off', performance.now() >= (reveal.until || 0) && (!showAim || cool > 0) || $('tapHint')?.classList.contains('on')); }
  for (const a of acts) { const [qx, qy] = P3(a.x, a.y); drawAct(c, { ...a, x: Math.max(30, Math.min(W - 30, qx)), y: Math.max(34, qy - 34) }); }
  c.globalAlpha = 1;
}
let itQ = '';
const COARSE = matchMedia('(pointer: coarse)');
let cvWd = 0, cvBad = true, cvRO = null; try { cvRO = new ResizeObserver(() => { cvBad = true; }); cvRO.observe(cv); } catch (e) { }
const cvWide = () => { if (cvBad || !cvRO) { cvWd = cv.clientWidth; cvBad = false; } return cvWd; };
function draw() {
  const dpr = Math.min(COARSE.matches ? 1.2 : 2, devicePixelRatio || 1), cw = Math.round(cvWide() * dpr) || W;
  if (cv.width !== cw) { cv.width = cw; cv.height = Math.round(cw * H / W); }
  const k = cv.width / W, sx = RM ? 0 : (Math.random() - .5) * shake, sy = RM ? 0 : (Math.random() - .5) * shake;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
  const on3 = is3() && LAYERS; if (on3 && !cvU) layersOn();
  if (cvU) { const dsp = on3 ? '' : 'none'; if (cvU.style.display !== dsp) cvU.style.display = cv3.style.display = dsp; }
  if (cvU && on3) { if (cvU.width !== cv.width || cvU.height !== cv.height) { cvU.width = cv.width; cvU.height = cv.height; }
    ctxU.setTransform(1, 0, 0, 1, 0, 0); ctxU.clearRect(0, 0, cvU.width, cvU.height); ctxU.setTransform(k, 0, 0, k, sx * k, sy * k);
    const tr = sx || sy ? `translate(${(sx / W * 100).toFixed(3)}%,${(sy / H * 100).toFixed(3)}%)` : ''; if (cv3.style.transform !== tr) cv3.style.transform = tr; }
  ctx.setTransform(k, 0, 0, k, sx * k, sy * k); drawScene(ctx, true);
}

/* ---------- portada: dos comidas bailando cueca con pañuelo ---------- */
const tcv = $('tcv'), tc = tcv.getContext('2d');
function drawTitle(t) {
  const sp = spritesFor(dailyMenu).SPR; tc.clearRect(0, 0, 660, 330);
  const T = RM ? 0 : t, fl = tc.createRadialGradient(330, 250, 20, 330, 250, 260); fl.addColorStop(0, 'rgba(255,255,255,.4)'); fl.addColorStop(1, 'rgba(255,255,255,0)'); tc.fillStyle = fl; tc.beginPath(); tc.ellipse(330, 250, 250, 55, 0, 0, 7); tc.fill();
  [0, 1, 2, 3, 4, 6, 7, 8].forEach((p, i) => { const x = 40 + i * 83, hop = Math.abs(Math.sin(T * 5.5 + i * .8)) * 8, s = 26 / R[p] * (p > 4 ? 1.15 : 1); tc.fillStyle = 'rgba(0,0,0,.15)'; tc.beginPath(); tc.ellipse(x, 316, 20, 5, 0, 0, 7); tc.fill(); drawPiece(tc, sp, p, x, 292 - hop, 0, s, 0, Math.sin(T * .7 + i * 2) > .96 ? 1 : 0); });
  const order = [[5, 0, 1], [9, Math.PI, -1]].map(([p, ph, dir]) => { const th = T * 1.3 + ph; return { p, dir, ph, x: 330 + Math.cos(th) * 150, y: 205 + Math.sin(th) * 32 }; }).sort((a, b) => a.y - b.y);
  order.forEach(d => {
    const sc = .85 + (d.y - 173) / 64 * .3, w = 118 * sc, hop = Math.abs(Math.sin(T * 5.5 + d.ph)) * 14, y = d.y - hop;
    tc.fillStyle = 'rgba(0,0,0,.2)'; tc.beginPath(); tc.ellipse(d.x, d.y + w * .42, w * .38, w * .09, 0, 0, 7); tc.fill();
    drawPiece(tc, sp, d.p, d.x, y, Math.sin(T * 2.75 + d.ph) * .18, w / 2 / R[d.p], 0, Math.sin(T * 1.1 + d.ph) > .95 ? 1 : 0);
    panuelo(tc, d.x + d.dir * w * .38, y - w * .32, T, d.ph, d.dir);
  });
}

/* comida lanzada desde la olla que choca con la que espera arriba: si son iguales, se juntan */
function tossMerge() {
  if (cool > .25 || S.dying || S.won || S.cur == null) return; const [wx, wy, r] = waitXY();
  // se junta si la lanzaste hace poco (aunque ya venga cayendo) o si va subiendo
  const o = S.b.find(o => !o.dead && o.age > .3 && fitsCur(o) && (clock - (o.toss ?? -9) < 1.2 || (cool <= 0 && o.vy < -60)) && Math.hypot(o.x - wx, o.y - wy) < rad(o) + r * .9);
  if (!o) return;
  const w = { id: nid++, drop: 1, x: wx, y: wy, vx: 0, vy: 0, t: S.cur, a: 0, age: 0, g: 1, sq: 0, sv: 0, wild: S.wildNext ? 1 : 0 }; S.wildNext = false; S.b.push(w);
  S.cur = S.next; S.next = nextPiece(S); cool = DROP_COOLDOWN; hold = 0; S.lastDrop = clock; o.vy *= .3;
  const n0 = S.b.length; merge(o, w); const nw = S.b.length > n0 ? S.b[S.b.length - 1] : null; if (nw) { nw.age = 0; nw.vy = Math.max(nw.vy, 260); } grace = Math.max(grace, .8); try { puppetDrop(S.cur, wx); } catch (e) { } ui();   /* la nueva cae: no cuenta como pasada de línea */
}
/* ---------- agitar la olla tomándola de la orilla de arriba (para cuando el celular no avisa que lo agitan) ---------- */
{ let PH = null; const grip = document.querySelector('.stage>.rim'), parts = [...document.querySelectorAll('.stage>.shell,.stage>.rim,.stage>.pot')];
  const mv = (x, y, tr) => { for (const el of parts) { if (!el) continue; el.style.transition = tr || 'none'; el.style.translate = x || y ? `${x.toFixed(1)}px ${y.toFixed(1)}px` : ''; } };   /* solo la olla se mueve: los personajes quedan en su sitio */
  if (grip) {
    grip.addEventListener('pointerdown', e => { if (scr !== 'play' || !S) return; e.preventDefault(); e.stopPropagation(); parts.forEach(g => g.classList.remove('hint')); PH = { x: e.clientX, y: e.clientY, off: 0, dir: 0 }; try { grip.setPointerCapture(e.pointerId); } catch (_) { } buzz(10); });
    grip.addEventListener('pointermove', e => {
      if (!PH || !S || scr !== 'play' || S.dying || S.won) return; const k = W / (cv.getBoundingClientRect().width || W), dx = (e.clientX - PH.x) * k, dy = (e.clientY - PH.y) * k; PH.x = e.clientX; PH.y = e.clientY;
      if (Math.abs(dx) + Math.abs(dy) < .5) return;
      for (const o of S.b) { if (o.dead) continue; const q = .7 + Math.random() * .6; o.vx = Math.max(-850, Math.min(850, o.vx + dx * 14 * q)); o.vy = Math.max(-800, o.vy + (dy * 10 - Math.abs(dx) * 5) * q); }
      PH.off = Math.max(-16, Math.min(16, PH.off + dx / k * .5)); mv(PH.off, Math.max(-8, Math.min(8, dy)));
      const d = Math.sign(dx); if (Math.abs(dx) > 6 && d && d !== PH.dir) { PH.dir = d; sfx('splat'); buzz(15); shake = Math.max(shake, 5); }
    });
    const up = () => { if (!PH) return; PH = null; mv(0, 0, 'translate .25s cubic-bezier(.3,1.6,.5,1)'); }; grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
  } }
/* ---------- agitar el celular: la comida salta y se reacomoda ---------- */
let shakeCool = 0, motionAsked = false, shakeG = null;
function askMotion() { if (motionAsked) return; motionAsked = true; try { const rp = window.DeviceMotionEvent?.requestPermission; if (rp) rp.call(DeviceMotionEvent).catch(() => { }); } catch (e) { } }   /* iPhone pide permiso una vez, al tocar Jugar */
addEventListener('devicemotion', e => {
  /* hay celulares que no dan la aceleración "limpia": entonces se mide el cambio brusco de la que incluye gravedad */
  let a = e.acceleration?.x != null ? e.acceleration : null, m = a ? Math.hypot(a.x || 0, a.y || 0, a.z || 0) : 0; const g = e.accelerationIncludingGravity;
  if (g?.x != null) { const p = shakeG; shakeG = { x: g.x, y: g.y, z: g.z }; if (p) { const d = { x: g.x - p.x, y: g.y - p.y, z: g.z - p.z }, dm = Math.hypot(d.x, d.y, d.z); if (dm > m) { m = dm; a = d; } } }
  if (!a || !S || scr !== 'play' || S.dying || S.won) return;
  const now = performance.now(); if (m < 13 || now < shakeCool) return;   /* solo un sacudón fuerte, no el pulso normal */
  shakeCool = now + 650; const dx = Math.max(-1, Math.min(1, -(a.x || 0) / 25));
  for (const o of S.b) { if (o.dead) continue; o.vx += dx * 520 + (Math.random() - .5) * 420; o.vy = Math.min(o.vy, -(380 + Math.random() * 420)); }
  shake = Math.max(shake, 10); sfx('splat'); buzz(40);
});
/* ---------- ciclo ---------- */
let last = performance.now(), tt = 0;
/* filtra un arreglo sin crear uno nuevo cada cuadro (menos basura que limpiar = menos pausas en el celular) */
function keep(a, f) { let j = 0; for (let i = 0; i < a.length; i++) if (f(a[i])) a[j++] = a[i]; a.length = j; return a; }
function frame(now, manual) {
  const _f0 = performance.now(); frameIn(now, manual); FJ = performance.now() - _f0;
}
function frameIn(now, manual) {
  const dt = Math.max(0, Math.min(.033, (now - last) / 1000)); last = now; tt += dt; if (AIM && scr !== 'play') aimStop(); if (armed && scr === 'play' && S) holdAim();
  if (S && scr === 'play') {
    clock += dt; S.time += dt; cool = Math.max(0, cool - dt); grace = Math.max(0, grace - dt);
    if (cool <= 0 && !aim && !S.dying && !S.won && S.lastDrop != null && !(tut && tut < 3) && !(AIM?.on && !AIM.o)) { hold += dt; if (hold >= HOLD) drop(true); } else if (cool > 0) hold = 0;
    evTick(dt); pressure(dt); if (scr !== 'play') { if (!manual) requestAnimationFrame(frame); return; }
    if (S.dying) {   // rebalse animado: el líquido sube de golpe y la comida salta fuera de la paila
      const d = S.dying; d.t -= dt;
      if (d.why === 'over') { S.lvl = Math.min(H - 60, S.lvl + 320 * dt); for (const o of S.b) { o.vy -= 900 * dt * (.6 + Math.random()); o.vx += (Math.random() - .5) * 600 * dt; } shake = Math.max(shake, 8); }
      if (d.t <= 0) { died(d.why); if (!manual) requestAnimationFrame(frame); return; }
    }
    if (S.mode === 'level') magnetPull(dt);
    { const _q = performance.now(); let th = 0;
      /* paso fijo de 1/360 s: el mismo que tenía a 60 Hz (6 pasos por cuadro). Antes, a 120 Hz se hacían 6 pasos igual en cada
         cuadro: el doble de física (y de choques y mezclas revisadas) por segundo, sin ninguna diferencia en cómo se mueve */
      physAcc = Math.min(physAcc + dt, PSTEP * 12); while (physAcc >= PSTEP * .999) { physAcc -= PSTEP; th = Math.max(th, step(S, PSTEP, mergeP)); }
      if (th > .1) SFX.thud(th); PFa('phys', _q); }
    tossMerge();
    const risky = !S.dying && !S.won && grace <= 0 && S.b.some(o => o.age > 1.2 && o.y - R[o.t] < LINE);
    danger = risky ? danger + dt : Math.max(0, danger - dt * 2);
    if (danger > 0) { warnT -= dt; if (warnT <= 0) { SFX.warn(); warnT = .45; } }
    if (S.ms.some(m => m.k === 'score')) checkMissions();
    if (danger > DANGER_TIME) { danger = 0; lose(); }
  }
  if (S) {
    for (const o of S.b) { o.bt = (o.bt ?? 1 + Math.random() * 4) - dt; if (o.bt < -.14) o.bt = 2 + Math.random() * 4; }
    if (shown !== S.score) { shown = shown < S.score ? Math.min(S.score, shown + Math.max(1, Math.ceil((S.score - shown) * .15))) : S.score; const el = $('score'); el.textContent = shown; el.dataset.n = String(shown).length; if (!el.classList.contains('bump')) { el.classList.add('bump'); setTimeout(() => el.classList.remove('bump'), 300); } }
  }
  if (S && scr === 'play' && !RM && S.lvl > 4 && Math.random() < dt * 1.5) parts.push({ x: 10 + Math.random() * (W - 20), y: H - Math.random() * S.lvl, vx: (Math.random() - .5) * 10, vy: -40 - Math.random() * 60, l: .5 + Math.random() * .8, r: 2 + Math.random() * 4, bub: 1, g: 0 });
  if (S && S.mode === 'level' && scr === 'play') { const it = Math.max(1 - S.left / S.L.dur, danger / DANGER_TIME, S.fever > 0 ? .9 : 0, Math.min(1, S.lvl / (H - LINE - 60))); AU.musIntensity?.(it); { const iq = (Math.round(it * 20) / 20).toFixed(2); if (iq !== itQ) { itQ = iq; document.body.style.setProperty('--it', iq); } }   /* solo al cambiar: tocar una variable del body recalcula el estilo de toda la página */ const fb = $('fevFill'); if (fb) { const fw = (Math.round((S.fever > 0 ? S.fever / 8 * 100 : S.fev * 100) * 2) / 2) + '%'; if (fb._w !== fw) fb.style.width = fb._w = fw; } if (danger > .3 && clock - sayT > 5) chefSay(pick('danger'), 2); }
  if (scr === 'title') titleShow(tt, dt);
  { const bp = AU.beatPhase?.(); try { CH?.chefBeat?.(bp); HP?.helperBeat?.(bp); X3?.beat?.(bp); } catch (e) { } dinersSync(); if (S) dinerWant();
    { const pe = potEl || (potEl = document.querySelector('.stage .pot')), k = bp == null || scr !== 'play' ? 0 : Math.pow(1 - bp, 4); if (pe && Math.abs(k - (potK || 0)) > .004) { potK = k; { const kk = Math.round(k * 20) / 20; if (kk !== bkK) { bkK = kk; ($('orders') || document.body).style.setProperty('--bk', kk); } }   /* solo en la barra de arriba y con pocos pasos: ponerlo en <body> cada cuadro recalculaba toda la página */ pe.style.transform = k ? `scale(${1 + k * .014},${1 - k * .01})` : ''; } } }   // la olla rebota al ritmo   // bailan al ritmo
  { const _q = performance.now(); if (CH && !window.__fast && (scr === 'title' || (S?.mode === 'level' && !MENU_SCREENS.includes(scr)))) try { CH.chefTick(tt, dt); } catch (e) { } PFa('chef', _q); }
  if (HP && !window.__fast && scr === 'title') try { HP.helperTick(tt, dt); } catch (e) { }
  { const _q = performance.now();  if (HP && !window.__fast && S?.mode === 'level' && !MENU_SCREENS.includes(scr)) try { if (scr === 'play') { HP.helperPace?.(Math.min(1, Math.max(1 - S.left / S.L.dur, S.lvl / (H - LINE)))); if ((tt * 4 | 0) !== ((tt - dt) * 4 | 0)) helperFeel(); } HP.helperTick(tt, dt); } catch (e) { } PFa('helper', _q); }
  keep(parts, p => (p.l -= dt) > 0); parts.forEach(p => { p.vy += (p.g ?? 900) * dt; p.x += p.vx * dt + (p.fl ? Math.sin(p.l * 5) * 30 * dt : 0); p.y += p.vy * dt; p.rot += p.vr * dt; });
  keep(texts, p => (p.l -= dt) > 0); texts.forEach(p => { p.y -= 40 * dt; });
  keep(rings, p => (p.l -= dt) > 0); keep(swirls, w => (w.l -= dt) > 0); if (S) for (const o of S.b) if (o.glow) o.glow = Math.max(0, o.glow - dt / 1.3); acts = acts.filter(a => (a.l -= dt / 1.1) > 0); shake = Math.max(0, shake - dt * 40);
  { const _q = performance.now(); if (S && !MENU_SCREENS.includes(scr) && !window.__fast) draw(); PFa('draw', _q); }
  if (scr === 'title') drawTitle(tt);
  if (scr === 'pet' && PET) { PET.tick(tt, dt); if (!manual) requestAnimationFrame(frame); return; }   /* tapa toda la pantalla: no hace falta el fondo */
  { const _q = performance.now();  if (BG) { { const mid = S && !MENU_SCREENS.includes(scr) ? S.menu : (scr === 'title' ? dailyMenu : D.menu); BG.setScene(menuById(mid).scene || mid); } BG.renderBg(tt, { dark: dark(), season, fx: { cueca: fxCueca, wind: fxWind, quake: fxQuake }, lv: S?.mode === 'level' && !MENU_SCREENS.includes(scr) ? { k: S.L.k, i: S.L.i, it: Math.max(0, 1 - S.left / S.L.dur), fev: S.fever > 0 } : null }); } PFa('bg', _q); }
  if (!manual) requestAnimationFrame(frame);
}

if (location.hostname === 'localhost') window.__cfg = { DUR, TH, POOL, TT, GAP, LVK }, window.__S = () => S, window.__lose = () => lose(), window.__ax = x => { ax = x; drop(); }, window.__tick = n => { for (let i = 0; i < n; i++) { last = performance.now() - 16.7; frame(performance.now(), true); } }; // pruebas locales con la pestaña oculta
/* medición local de cuánto cuesta cada parte del cuadro */
const PF = {};
/* registro de tirones del medidor: qué pasó en los últimos cuadros antes de cada cuadro lento */
let EVF = [], FJ = 0; const HLOG = [];
function mark(k) { if (fpsEl) EVF.push(k); }
function PFa(k, t0) { PF[k] = (PF[k] || 0) + performance.now() - t0; }
if (location.hostname === 'localhost') window.__pf = PF;
/* medidor de rendimiento escondido: 5 toques en "Versión…" (Más opciones). Muestra cuadros por segundo, el peor tirón y qué pesa */
let fpsEl = null;
function fpsMeter(on) {
  if (!on) { fpsEl?.remove(); fpsEl = null; return; } if (fpsEl) return;
  fpsEl = document.createElement('div'); fpsEl.style.cssText = 'position:fixed;left:4px;top:4px;z-index:10050;pointer-events:none;background:rgba(0,0,0,.72);color:#9f9;font:10px/1.25 monospace;padding:4px 6px;border-radius:6px;white-space:pre-wrap;max-width:calc(100vw - 8px)';
  document.body.appendChild(fpsEl);
  let n = 0, worst = 0, last = performance.now(), t0 = last, hitch = 0, ivs = [], ev1 = '';
  const tick = now => { if (!fpsEl) return; const d = now - last; last = now; n++; worst = Math.max(worst, d); if (d > 50) hitch++;
    /* cuadro saltado = más de 1,6 veces lo normal de esta pantalla (8 ms a 120 Hz, 16 ms a 60 Hz) */
    ivs.push(d); if (ivs.length > 90) ivs.shift(); const med = [...ivs].sort((a, b) => a - b)[ivs.length >> 1] || 16;
    const ev0 = EVF.join(','); EVF = [];
    if (ivs.length > 30 && d > med * 1.6) { HLOG.unshift(`${d.toFixed(0)}ms js${FJ.toFixed(1)} c${S?.b?.length ?? 0} p${parts.length} t${texts.length} ${[ev1, ev0].filter(Boolean).join(' | ') || '-'}`.slice(0, 90)); HLOG.length = Math.min(HLOG.length, 8); }
    ev1 = ev0;
    if (now - t0 >= 1000) { const sec = (now - t0) / 1000, parts = Object.entries(PF).map(([k, v]) => `${k} ${(v / n).toFixed(1)}`).join(' · ');
      fpsEl.textContent = `${Math.round(n / sec)} fps · peor ${worst.toFixed(0)} ms · tirones ${hitch}\n${parts}\n${scr}\nCUADROS LENTOS (ms · js · comidas · partículas · textos · qué pasó):\n${HLOG.join('\n')}`; fpsEl.style.color = n / sec < 40 || hitch ? '#ff8' : '#9f9';
      n = 0; worst = 0; hitch = 0; t0 = now; for (const k in PF) PF[k] = 0; }
    requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
{ let taps = 0, tt = 0; document.addEventListener('click', e => { if (e.target?.id !== 'ver') return; const now = Date.now(); taps = now - tt < 600 ? taps + 1 : 1; tt = now;
  if (taps >= 5) { taps = 0; const on = !fpsEl; try { on ? localStorage.setItem('paila-fps', '1') : localStorage.removeItem('paila-fps'); } catch (er) { } fpsMeter(on); } }); }
try { if (localStorage.getItem('paila-fps')) setTimeout(() => fpsMeter(true), 1500); } catch (e) { }
/* ---------- arranque ---------- */
function snapshot() {
  return { scr, S: S && !S.ended ? { ...S, b: S.b.map(o => ({ id: o.id, x: o.x, y: o.y, vx: o.vx, vy: o.vy, t: o.t, a: o.a, age: o.age, g: 1, sq: 0, sv: 0 })), ms: S.ms.map(m => ({ ...m })), ord: S.ord?.map(o => ({ ...o })) } : null };
}
function boot(d) {
  applySeason(); applySkin(); prefUI(); setOn('mus', D.prefs.mus); setOn('sfx', D.prefs.sfx);
  if (d && d.S && d.S.v === 1 && ALL.some(m => m.id === d.S.menu)) { S = d.S; S.R = rulesFor(S.menu); if (S.mode === 'level' && S.L) { if (!S.ord || S.fev == null) { S = null; return boot(null); } S.L = levelOf(S.L.idx); levelRules(S); layMedalBar(); } S.lvl = S.lvl || 0; if (S.left == null) S.left = S.R.clock; setMenu(S.menu); S.b.forEach(o => o.id = nid++); S.ms.forEach(m => m.id = nid++); (S.ord || []).forEach(o => o.id = nid++); shown = S.score; $('score').textContent = S.score; renderMissions(); renderOrders(); ui(); show(d.scr === 'play' || d.scr === 'pause' ? 'pause' : 'title'); }
  else { setMenu(D.menu); show('title'); }
  { const bt = $('boot'); const out = () => { bt.classList.add('out'); setTimeout(() => bt.remove(), 600); }; const t0 = performance.now(); const wait = () => (chOne.done || performance.now() - t0 > 4500) ? out() : setTimeout(wait, 100); setTimeout(wait, Math.max(0, 2200 - performance.now())); }   /* la portada espera a que estén los dos personajes (máx. 4,5 s más) */ requestAnimationFrame(frame);
}
window.claude?.hot?.snapshot?.(snapshot);
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
addEventListener('hashchange', () => { if (scr === 'title') renderTitle(); });
appShell({ screen: () => scr, show, version: VERSION });
