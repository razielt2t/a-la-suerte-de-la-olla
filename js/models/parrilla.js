// La parrilla en 3D: del carbón al asado dieciochero.
// Cada paso es lo que sale de cocinar dos del anterior; "act" es el globito de la acción.
// Cada modelo cabe en un círculo de radio 1 y mira a la cámara (+z). build(b, m): m = expresión.
const PI = Math.PI;
const CREAM = '#fff3df';
const TAU = PI * 2;

// trozo de carbón; hot = con grietas encendidas; pal = colores (cuerpo, trozos, ceniza)
const SLATE = { c: '#7e8ba2', c2: '#3a4352', l: '#6a778e', l2: '#323a48', ash: '#d2d6de' }; // carbón gris azulado
const EMBER = { c: '#ff8a2c', c2: '#b8280c', l: '#f2682a', l2: '#8e1e0a', ash: '#ffe08a' }; // brasa al rojo
function coal(b, x, y, z, s, hot, pal = SLATE) {
  b.sph(s, { p: [x, y, z], s: [1.1, .82, .9], c: pal.c, c2: pal.c2, ax: 'r', k: 1.2, n: .5 });
  for (const [dx, dy, r] of [[-.62, .2, .45], [.6, .25, .42], [.05, .55, .42], [-.5, -.4, .4], [.55, -.38, .38]]) b.sph(s * r, { p: [x + dx * s, y + dy * s * .8, z + .12 * s], s: [1, .9, .8], c: pal.l, c2: pal.l2, ax: 'r', n: .5 });
  for (let i = 0; i < 7; i++) { const a = i * 1.9 + .4, q = .3 + (i % 3) * .2; b.sph(s * .05, { p: [x + Math.cos(a) * q * s, y + Math.sin(a) * q * s * .7, z + s * .8 - q * s * .3], s: [1.6, .8, .5], c: pal.ash }); }
  if (hot) for (let i = 0; i < 16; i++) { const a = i * 2.4, q = .2 + (i % 5) * .15; b.sph(s * (.08 + (i % 3) * .03), { p: [x + Math.cos(a) * q * s, y + Math.sin(a) * q * s * .7, z + s * .78 - q * s * .2], s: [1.8, .7, .6], r: [0, 0, a], c: '#ffd23a', c2: '#ff5a10', ax: 'r', mat: 'g' }); }
}
// llama: conos naranjo y amarillo
function flame(b, x, y, z, s) {
  b.cyl(0, .22 * s, .6 * s, { p: [x, y + .3 * s, z], c: '#ffb020', c2: '#ff4a10', mat: 'g' });
  b.cyl(0, .12 * s, .36 * s, { p: [x, y + .22 * s, z + .1 * s], c: '#fff0a0', c2: '#ffc430', mat: 'g' });
}
// chorizo: cápsula con marcas de parrilla y amarras en las puntas
function chorizo(b, o) {
  const { x = 0, y = 0, z = 0, r = .3, len = 1, rz = 0, c = '#c4482a', c2 = '#7a2414', marks = true } = o;
  b.cap(r, len, { p: [x, y, z], r: [0, 0, PI / 2 + rz], c, c2, ax: 'y', n: .18, mat: 'g' });
  const ca = Math.cos(rz), sa = Math.sin(rz);
  for (const sd of [-1, 1]) b.sph(r * .32, { p: [x + ca * sd * (len / 2 + r * .95), y + sa * sd * (len / 2 + r * .95), z], c: '#e8d8b0' });
  if (marks) for (let i = -2; i <= 2; i++) { const t = i * len * .2; b.box(r * .16, r * 1.5, r * .3, { p: [x + ca * t, y + sa * t, z + r * .88], r: [0, 0, rz + .55], c: '#3a1408' }); }
}
// pan (marraqueta abierta): mitad de abajo o de arriba, perfil de costado extruido en z
function bun(b, o) {
  const { x = 0, y = 0, w = .9, h = .32, d = .7, top = false, c = '#eab463', c2 = '#b06a26', rz = 0 } = o, n = 20;
  const pts = Array.from({ length: n + 1 }, (_, i) => { const a = (top ? 0 : PI) + PI * i / n; return [Math.cos(a) * w, Math.sin(a) * h * (top ? 1 : .8)]; });
  b.puff(pts, d, .12, { p: [x, y, 0], r: [0, 0, rz], c: top ? c : '#f6e0b0', c2: top ? c2 : c, ax: 'y', n: .12 });
}
// rejilla de la parrilla (barras en x) inclinada hacia la cámara
function grill(b, y, w = 1.85, d = .9) {
  const n = 7;
  for (let i = 0; i < n; i++) { const zz = -d / 2 + i * d / (n - 1); b.cyl(.025, .025, w, { p: [0, y + zz * -.35, zz], r: [0, 0, PI / 2], c: '#6a6a72', c2: '#2a2a2e', mat: 'x' }); }
  for (const sd of [-1, 1]) b.box(.05, .05, d + .05, { p: [sd * w / 2, y, 0], r: [.35, 0, 0], c: '#3a3a40', mat: 'x' });
}
// brasero: caja enlozada de color (c, c2) con borde claro (rim)
function brasero(b, y, w = 1.8, h = .4, c = '#3a3a40', c2 = '#141418', rim = '#55555c') {
  b.box(w, h, .9, { p: [0, y, -.05], r: [.12, 0, 0], c, c2, ax: 'y', mat: 'x' });
  b.box(w + .06, .06, .96, { p: [0, y + h / 2, -.05], r: [.12, 0, 0], c: rim, mat: 'x' });
}
const glowBed = (b, y, w) => { for (let i = 0; i < 9; i++) b.sph(.09 + (i % 3) * .03, { p: [-w / 2 + .1 + i * (w - .2) / 8, y + (i % 2) * .04, .1 - (i % 3) * .15], s: [1.3, .7, 1], c: i % 2 ? '#ff7a1a' : '#7e8ba2', c2: i % 2 ? '#ffd23a' : '#3a4352', ax: 'r', mat: 'g' }); };
// trozos del anticucho
const beef = (b, x, y, z, s) => b.sph(s, { p: [x, y, z], s: [1.05, 1, .9], r: [0, 0, x * 2], c: '#9a5028', c2: '#4a1a0a', ax: 'r', n: .35, mat: 'g' });
function skewer(b, o) {
  const { x = 0, y = 0, z = 0, s: s0 = 1, a = .45, big = 1 } = o, s = s0, k = big, ca = Math.cos(a), sa = Math.sin(a);
  b.cyl(.035 * s, .035 * s, 1.95 * s, { p: [x, y, z], r: [0, 0, a - PI / 2], c: '#d8b070', c2: '#9a6a30' });
  const items = [[-.62, 'pan'], [-.36, 'cebolla'], [-.08, 'carne'], [.2, 'aji'], [.46, 'carne'], [.7, 'chorizo']];
  for (const [t, kd] of items) {
    const px = x + ca * t * s, py = y + sa * t * s;
    if (kd === 'carne') beef(b, px, py, z, (t > 0 ? .22 : .26) * s * k);
    else if (kd === 'cebolla') b.sph(.17 * s * k, { p: [px, py, z], s: [.7, 1.2, .9], c: '#e2a8dc', c2: '#8a2a86', ax: 'x', mat: 'g' });
    else if (kd === 'aji') b.sph(.16 * s * k, { p: [px, py, z], s: [.8, 1.1, .9], c: '#6cc040', c2: '#2a7a1c', ax: 'r', mat: 'g' });
    else if (kd === 'chorizo') b.cyl(.17 * s * k, .17 * s * k, .14 * s, { p: [px, py, z], r: [0, 0, a - PI / 2], c: '#c4482a', c2: '#7a2414', ax: 'r', mat: 'g' });
    else b.sph(.15 * s * k, { p: [px, py, z], s: [1, .9, .9], c: '#ffd84a', c2: '#e09a10', ax: 'y', mat: 'g' });
  }
}
// pollo asado
function chicken(b, x, y, z, s) {
  b.sph(.62 * s, { p: [x, y, z], s: [1.15, .85, .95], c: '#f6c24a', c2: '#b8661a', ax: 'r', k: 1.4, n: .12, mat: 'g' });
  for (const sd of [-1, 1]) {
    b.sph(.24 * s, { p: [x + sd * .52 * s, y - .25 * s, z + .2 * s], s: [1, 1.3, 1], r: [0, 0, sd * .6], c: '#f0b03a', c2: '#b0601a', ax: 'r', mat: 'g' });
    b.cap(.06 * s, .16 * s, { p: [x + sd * .7 * s, y - .5 * s, z + .25 * s], r: [0, 0, sd * .6], c: '#f4ead8' });
    b.sph(.2 * s, { p: [x + sd * .62 * s, y + .12 * s, z - .05 * s], s: [.8, 1.3, .8], r: [0, 0, -sd * .4], c: '#e8a032', c2: '#a05616', ax: 'r', mat: 'g' });
  }
}
// tira de asado: lonja con huesos en corte redondo
function tira(b, x, y, z, s, rz = 0) {
  const pts = [[-.95, -.3], [-.6, -.42], [-.1, -.36], [.4, -.44], [.92, -.32], [.98, .1], [.9, .36], [.4, .44], [-.2, .38], [-.7, .44], [-.97, .3]].map(([px, py]) => [px * s, py * s]);
  b.puff(pts, .24 * s, .1 * s, { p: [x, y + .03 * s, z - .03 * s], r: [-.25, 0, rz], s: [1.02, 1.1, 1], c: '#fbeed6', c2: '#e2c48e', ax: 'y' });
  b.puff(pts, .28 * s, .11 * s, { p: [x, y, z], r: [-.25, 0, rz], c: '#a85a30', c2: '#5a2210', ax: 'r', k: 1.2, n: .45, mat: 'g' });
  for (let i = 0; i < 6; i++) b.cap(.018 * s, .25 * s, { p: [x + (-.7 + i * .28) * s, y - .1 * s + (i % 2) * .12 * s, z + .27 * s], r: [0, 0, 1.2 + i * .3], c: '#f2d8b8' });
  for (let i = 0; i < 4; i++) { const bx = (-.66 + i * .44) * s; b.sph(.13 * s, { p: [x + bx, y + .12 * s, z + .2 * s], s: [1.15, .8, .5], c: '#fbf4e6', c2: '#d8c8a8', ax: 'r' }); b.sph(.06 * s, { p: [x + bx, y + .12 * s, z + .26 * s], s: [1.2, .8, .4], c: '#e88a7a', c2: '#a83a34', ax: 'r' }); }
  for (let i = 0; i < 5; i++) b.box(.05 * s, .62 * s, .03, { p: [x + (-.72 + i * .36) * s, y - .06 * s, z + .29 * s], r: [-.25, 0, rz + .6], c: '#5a1418' });
}
// cordero abierto en la cruz
function lamb(b, s = 1) {
  b.sph(.56 * s, { p: [0, .02 * s, .02], s: [.82, 1.1, .32], c: '#c06a34', c2: '#5e2a12', ax: 'r', k: 1.5, n: .25, mat: 'g' });
  for (let i = 0; i < 5; i++) b.tor(.36 * s, .028 * s, PI * .7, { p: [0, (-.3 + i * .15) * s, .14 * s], r: [0, 0, PI * 1.15], s: [1, .35, 1], c: '#5e2410' });
  for (const [sx, sy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const ang = sx * sy * -.8; b.cap(.13 * s, .34 * s, { p: [sx * .5 * s, (sy > 0 ? .56 : -.56) * s, .02], r: [0, 0, ang], c: '#b05e2c', c2: '#5a260e', ax: 'r', mat: 'g' }); b.sph(.08 * s, { p: [sx * .7 * s, (sy > 0 ? .78 : -.78) * s, .02], c: '#f4ead8' }); }
}
// banderita chilena en un palito
function flag(b, x, y, z, s = 1) {
  b.cyl(.015, .015, .6 * s, { p: [x, y, z], c: '#8a5a2c' });
  b.box(.34 * s, .1 * s, .015, { p: [x + .17 * s, y + .24 * s, z], c: '#ffffff' }); b.box(.34 * s, .1 * s, .015, { p: [x + .17 * s, y + .14 * s, z], c: '#d52b1e' });
  b.box(.11 * s, .1 * s, .02, { p: [x + .055 * s, y + .24 * s, z + .003], c: '#0039a6' });
}

const MODELS = [
  { n: 'Carbón', p: 'carbones', f: false, act: null, build(b, m, THREE) {
    b.add(new THREE.IcosahedronGeometry(.9, 0), { p: [0, -.04, 0], r: [.3, .5, .2], s: [1.12, .86, .8], c: '#45464e', c2: '#141418', ax: 'r', k: 1.3, n: .5 });
    for (const [x, y, r, q] of [[-.6, .3, .32, 1], [.62, .2, .3, 2], [.1, .58, .28, 3], [-.45, -.48, .27, 4], [.5, -.45, .25, 5]]) b.add(new THREE.DodecahedronGeometry(r, 0), { p: [x, y, .32], r: [q, q * 1.7, q * .6], c: '#3a3b42', c2: '#18181c', ax: 'r', n: .5 });
    for (let i = 0; i < 6; i++) { const a = i * 1.9 + .4, q = .25 + (i % 3) * .18; b.sph(.045, { p: [Math.cos(a) * q, Math.sin(a) * q * .7, .7 - q * .3], s: [1.6, .8, .5], c: '#cfd2d8' }); }
    b.face(m, { y: -.04, z: .74, s: 1.15, ink: CREAM });
  } },
  { n: 'Brasa', p: 'brasas', f: true, act: 'par_encender', build(b, m) {
    coal(b, 0, -.2, 0, .8, true, EMBER);
    flame(b, -.32, .32, .05, 1.05); flame(b, .3, .3, 0, .95); flame(b, 0, .42, -.12, 1.25);
    b.face(m, { y: -.26, z: .75, sph: .72, cy: -.2, s: .9, ink: CREAM });
  } },
  { n: 'Chorizo', p: 'chorizos', f: false, act: 'par_asar', build(b, m) {
    coal(b, -.5, -.66, -.1, .26, true); coal(b, 0, -.7, .05, .28, true); coal(b, .5, -.66, -.1, .26, true);
    chorizo(b, { y: -.02, r: .4, len: 1.05, rz: -.06, c: '#b84a2c', c2: '#5e1a0c' });
    for (const [x, y, r] of [[-.25, .62, .1], [-.18, .78, .08], [.3, .66, .09], [.36, .84, .07]]) b.sph(r, { p: [x, y, -.1], c: '#ffffff', c2: '#e2ddd6' });
    b.face(m, { y: -.02, z: .4, sph: .4, cy: -.02, s: .78, ink: CREAM });
  } },
  { n: 'Choripán', p: 'choripanes', f: false, act: 'par_pan', build(b, m) {
    bun(b, { y: -.3, w: .9, h: .4, d: .72 });
    chorizo(b, { y: -.08, r: .25, len: 1.38, marks: true });
    for (let i = 0; i < 7; i++) b.box(.07, .07, .07, { p: [-.42 + i * .14, .05, .28 - (i % 2) * .1], r: [i, i * 2, 0], c: i % 3 === 1 ? '#e0402a' : '#4aa832' });
    bun(b, { y: .1, w: .9, h: .5, d: .72, top: true, rz: .05 });
    for (const x of [-.4, 0, .4]) b.box(.18, .03, .3, { p: [x, .56, .12], r: [.9, 0, .4], c: '#9a5a1c' });
    b.face(m, { y: .26, z: .48, s: .78 });
  } },
  { n: 'Anticucho', p: 'anticuchos', f: false, act: 'par_ensartar', build(b, m) {
    skewer(b, { y: 0, s: 1.02, a: .55, big: 1.65 });
    beef(b, -.04, -.05, .1, .38);
    b.face(m, { x: -.04, y: -.08, z: .44, sph: .36, cy: -.05, s: .66, ink: CREAM });
  } },
  { n: 'Parrillada', p: 'parrilladas', f: true, act: 'par_juntar', build(b, m) {
    brasero(b, -.62, 1.8, .44, '#3f7fd0', '#173c7a', '#e8eef6'); glowBed(b, -.36, 1.6); grill(b, -.26, 1.85, .9);
    chorizo(b, { x: -.42, y: -.02, z: .2, r: .2, len: .62, rz: .1 });
    chorizo(b, { x: .42, y: -.02, z: .2, r: .21, len: .6, rz: -.08, c: '#6e2440', c2: '#2a0814' });
    skewer(b, { x: 0, y: .3, z: -.25, s: .62, a: .25 });
    b.face(m, { y: -.64, z: .48, s: .72, ink: CREAM });
  } },
  { n: 'Asado de tira', p: 'asados de tira', f: false, act: 'par_asar', build(b, m) {
    grill(b, -.62, 1.8, .5);
    tira(b, 0, .02, .05, 1.0, .04);
    b.face(m, { y: -.18, z: .42, s: .74, ink: CREAM });
  } },
  { n: 'Pollo asado', p: 'pollos asados', f: false, act: 'par_girar', build(b, m) {
    b.cyl(.045, .045, 2.0, { p: [0, .02, 0], r: [0, 0, PI / 2], c: '#d0d4da', c2: '#7a7e86', mat: 'x' });
    for (const sd of [-1, 1]) b.cyl(.09, .09, .12, { p: [sd * .92, .02, 0], r: [0, 0, PI / 2], c: '#2a2a2e', mat: 'x' });
    chicken(b, 0, 0, 0, 1.35);
    b.face(m, { y: .02, z: .78, sph: .8, s: .82 });
  } },
  { n: 'Cordero al palo', p: 'corderos al palo', f: false, act: 'par_fogon', build(b, m) {
    b.cyl(.05, .05, 1.95, { p: [0, 0, -.12], c: '#8a5a2c', c2: '#5a3414' });
    b.cyl(.04, .04, 1.5, { p: [0, .42, -.1], r: [0, 0, PI / 2], c: '#8a5a2c' }); b.cyl(.04, .04, 1.5, { p: [0, -.38, -.1], r: [0, 0, PI / 2], c: '#8a5a2c' });
    lamb(b, 1.05);
    for (const [x, s] of [[-.55, .9], [.55, .85], [-.25, .7], [.25, .75]]) flame(b, x, -.98, .25, s);
    b.face(m, { y: .02, z: .2, sph: .5, s: .7 });
  } },
  { n: 'Asado dieciochero', p: 'asados dieciocheros', f: false, act: 'fiesta', build(b, m) {
    brasero(b, -.66, 1.85, .4, '#46a84e', '#1c5c28', '#f4f0e4'); glowBed(b, -.42, 1.7); grill(b, -.34, 1.9, 1.0);
    tira(b, -.45, -.05, -.2, .42, .15);
    chicken(b, .45, -.02, -.2, .58);
    chorizo(b, { x: -.5, y: -.22, z: .25, r: .15, len: .45, rz: .05 }); chorizo(b, { x: -.05, y: -.22, z: .28, r: .15, len: .45, rz: -.05 });
    chorizo(b, { x: .4, y: -.24, z: .3, r: .15, len: .42, rz: .1, c: '#6e2440', c2: '#2a0814' });
    skewer(b, { x: .05, y: .3, z: -.45, s: .5, a: .2 });
    flag(b, .78, .45, -.3, 1.1);
    b.face(m, { y: -.68, z: .47, s: .72, ink: CREAM });
  } },
];

// ---------- íconos de acción (radio ~22, t de 0 a 1) ----------
const coalsIcon = (c, y) => { c.fillStyle = '#2e2a28'; for (const [x, r] of [[-9, 6], [0, 7], [9, 6]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } };
const fl = (c, x, y, h, f) => { c.fillStyle = '#ff7a1a'; c.beginPath(); c.moveTo(x - 5, y); c.quadraticCurveTo(x - 4, y - h * .6, x + f, y - h); c.quadraticCurveTo(x + 4, y - h * .6, x + 5, y); c.fill(); c.fillStyle = '#ffd34d'; c.beginPath(); c.moveTo(x - 2.5, y); c.quadraticCurveTo(x, y - h * .5 - f, x + 2.5, y); c.fill(); };
const ICONS = {
  par_encender(c, t) { // fósforo que enciende el carbón
    coalsIcon(c, 10); const k = Math.min(1, t * 2.2), h = 4 + k * 12;
    if (k > .3) { fl(c, -6, 6, h * .8, Math.sin(t * 30) * 2); fl(c, 5, 6, h, Math.sin(t * 27 + 1) * 2); }
    const mx = 14 - k * 6, my = -12 + k * 6; c.strokeStyle = '#e8d0a0'; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(mx + 8, my - 8); c.lineTo(mx, my); c.stroke();
    c.fillStyle = '#d63a22'; c.beginPath(); c.arc(mx, my, 3, 0, TAU); c.fill(); c.fillStyle = '#ffd34d'; c.beginPath(); c.arc(mx - 1, my - 3 + Math.sin(t * 40), 2.4, 0, TAU); c.fill();
  },
  par_asar(c, t) { // rejilla sobre llamas, chorizo que se da vuelta
    for (let i = 0; i < 3; i++) fl(c, -10 + i * 10, 16, 8 + Math.sin(t * 25 + i) * 3, Math.sin(t * 20 + i) * 1.5);
    c.strokeStyle = '#555'; c.lineWidth = 2; c.beginPath(); for (let i = -2; i <= 2; i++) { c.moveTo(-17, 6 + i * .1); c.lineTo(17, 6); } c.stroke(); c.beginPath(); c.moveTo(-17, 6); c.lineTo(17, 6); c.stroke();
    const f = Math.sin(t * 8) > 0; c.fillStyle = f ? '#c4482a' : '#8a2e18'; c.beginPath(); c.roundRect(-13, -2, 26, 8, 4); c.fill();
    c.strokeStyle = '#3a1408'; c.lineWidth = 1.5; if (f) { c.beginPath(); for (let i = -1; i <= 1; i++) { c.moveTo(i * 7 - 2, -1); c.lineTo(i * 7 + 2, 5); } c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 2; i++) { const y = -8 - ((t * 24 + i * 7) % 12); c.beginPath(); c.arc(-4 + i * 8, y, 2.5, 0, TAU); c.fill(); }
  },
  par_pan(c, t) { // pan que se cierra sobre el chorizo
    const o = Math.max(0, 1 - t * 1.6) * 8; c.fillStyle = '#e8a050'; c.beginPath(); c.ellipse(0, 9, 16, 5, 0, 0, PI); c.fill();
    c.fillStyle = '#c4482a'; c.beginPath(); c.roundRect(-17, 0, 34, 7, 3.5); c.fill();
    c.fillStyle = '#e8a050'; c.beginPath(); c.ellipse(0, -1 - o, 16, 8, 0, PI, TAU); c.fill(); c.fillStyle = '#9a5a1c'; c.fillRect(-6, -7 - o, 3, 2); c.fillRect(3, -7 - o, 3, 2);
  },
  par_ensartar(c, t) { // palito que atraviesa los trozos
    const x = -20 + Math.min(1, t * 1.8) * 30; c.fillStyle = '#9a4a22'; c.beginPath(); c.roundRect(-12, -4, 9, 9, 2); c.fill(); c.fillStyle = '#e8341c'; c.beginPath(); c.arc(4, 0, 4.5, 0, TAU); c.fill(); c.fillStyle = '#9a4a22'; c.beginPath(); c.roundRect(10, -4, 9, 9, 2); c.fill();
    c.strokeStyle = '#d8b070'; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 30, .5); c.lineTo(x, .5); c.stroke();
  },
  par_juntar(c, t) { // trozos que caen sobre la parrilla
    c.fillStyle = '#2e2e32'; c.fillRect(-17, 9, 34, 7); c.strokeStyle = '#777'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-18, 8); c.lineTo(18, 8); c.stroke();
    [['#c4482a', -10], ['#3a1820', 0], ['#9a4a22', 10]].forEach(([col, x], i) => { const k = Math.min(1, Math.max(0, t * 3 - i * .6)), y = 3 - (1 - k) * 16; c.fillStyle = col; c.beginPath(); c.roundRect(x - 4.5, y - 3, 9, 6, 3); c.fill(); });
  },
  par_girar(c, t) { // asador que gira sobre el fuego
    fl(c, -6, 17, 8 + Math.sin(t * 25) * 2, 0); fl(c, 6, 17, 9 + Math.sin(t * 22) * 2, 0);
    c.strokeStyle = '#999'; c.lineWidth = 2; c.beginPath(); c.moveTo(-19, -2); c.lineTo(19, -2); c.stroke();
    c.save(); c.translate(0, -2); c.rotate(t * 9); c.fillStyle = '#d8862e'; c.beginPath(); c.ellipse(0, 0, 11, 8, 0, 0, TAU); c.fill(); c.fillStyle = '#8a4214'; c.beginPath(); c.arc(6, 3, 3, 0, TAU); c.fill(); c.restore();
  },
  par_fogon(c, t) { // cordero en la cruz junto al fogón
    c.strokeStyle = '#8a5a2c'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-4, 17); c.lineTo(-4, -17); c.moveTo(-13, -8); c.lineTo(5, -8); c.stroke();
    c.fillStyle = '#c8742a'; c.beginPath(); c.ellipse(-4, -2, 7, 10, 0, 0, TAU); c.fill();
    fl(c, 10, 17, 12 + Math.sin(t * 28) * 3, Math.sin(t * 20) * 2); fl(c, 16, 17, 8 + Math.sin(t * 24) * 2, 0);
  },
};

export const RECIPE = { id: 'parrilla', name: 'La parrilla', scene: 'fonda', models: MODELS, icons: ICONS };
