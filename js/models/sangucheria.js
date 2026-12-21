// La sanguchería en 3D: de la papa a la bandeja de la fuente de soda.
// Cada paso es lo que sale de cocinar dos del anterior; "act" es el globito de la acción.
// Cada modelo cabe en un círculo de radio 1 y mira a la cámara (+z). build(b, m): m = expresión.
const PI = Math.PI, TAU = PI * 2;
const CREAM = '#fff3df';
// Constructor desplazado y escalado: dibuja una pieza ya hecha en otra posición y tamaño.
function at(b, x, y, z, k) {
  const T = (o = {}) => ({ ...o, p: [(o.p ? o.p[0] : 0) * k + x, (o.p ? o.p[1] : 0) * k + y, (o.p ? o.p[2] : 0) * k + z] }), P = pts => pts.map(([a, c]) => [a * k, c * k]);
  return {
    sph: (r, o) => b.sph(r * k, T(o)), cyl: (rt, rb, h, o) => b.cyl(rt * k, rb * k, h * k, T(o)), cap: (r, l, o) => b.cap(r * k, l * k, T(o)),
    tor: (R0, r, a, o) => b.tor(R0 * k, r * k, a, T(o)), box: (w, h, d, o) => b.box(w * k, h * k, d * k, T(o)),
    lathe: (pts, o) => b.lathe(P(pts), T(o)), puff: (pts, d, bv, o) => b.puff(P(pts), d * k, bv * k, T(o)),
  };
}
const BREAD = '#ecb462', BREAD2 = '#a8621e', CRUMB = '#f8e6bc';
// bastón de papa frita
const fry = (b, x, y, z, len, rz, rx = 0, i = 0) => b.box(.12, len, .12, { p: [x, y, z], r: [rx, 0, rz], c: i % 3 ? '#ffde3a' : '#ffc81e', c2: '#e09a12', ax: 'y', mat: 'g' });
// montón de papas fritas; base = color de la base del montón (papel, plato o carne)
function friesPile(b, s = 1, bc = '#f8cf4a', bc2 = '#c8842a') {
  b.sph(.62, { p: [0, -.28, 0], s: [1.35, .72, 1], c: bc, c2: bc2, ax: 'y', n: .25, mat: 'g' });
  for (let i = 0; i < 18; i++) { const a = -1.1 + (i / 17) * 2.2, x = Math.sin(a) * .62, z = ((i * 7) % 5) * .1 - .2; fry(b, x, .05 + Math.cos(a) * .18 - Math.abs(x) * .2, z, .78 - (i % 4) * .08, -a * .55, (i % 3 - 1) * .2, i); }
}
// pan de completo con vienesa (vista de frente, un poco desde arriba)
function hotdog(b, o = {}) {
  const { meat = 'vienesa', bread = BREAD, bread2 = BREAD2, mc = '#e8735a', mc2 = '#a8402c' } = o;
  b.cap(.26, .5, { p: [0, .12, -.3], r: [0, 0, PI / 2], s: [1, 1.5, .8], c: bread, c2: bread2, ax: 'y', n: .1 });
  if (meat === 'vienesa') b.cap(.21, 1.5, { p: [0, -.04, -.02], r: [0, 0, PI / 2], c: mc, c2: mc2, ax: 'y', mat: 'g' });
  else for (let i = 0; i < 6; i++) b.box(.32, .1, .42, { p: [-.62 + i * .25, -.02 + (i % 2) * .04, -.05], r: [.2, 0, (i % 2 - .5) * .3], c: mc, c2: mc2, ax: 'y', n: .3, mat: 'g' });
  b.cap(.3, .55, { p: [0, -.3, .12], r: [0, 0, PI / 2], s: [1, 1.45, .9], c: bread, c2: bread2, ax: 'y', n: .1 });
  b.box(1.3, .05, .3, { p: [0, -.08, .1], c: CRUMB });
}
const tomatoCubes = (b, x0, x1, y, z, n = 6) => { for (let i = 0; i < n; i++) b.box(.15, .13, .15, { p: [x0 + (x1 - x0) * i / (n - 1), y + (i % 2) * .05, z + (i % 3) * .06 - .04], r: [i, i * 1.3, 0], c: '#e8341c', c2: '#a81a0c', ax: 'y', mat: 'g' }); };
const palta = (b, x, y, z, w, h = .2) => { b.sph(w, { p: [x, y, z], s: [1, h / w, .8], c: '#9ad04a', c2: '#5a8a22', ax: 'y', n: .2 }); for (let i = 0; i < 5; i++) b.sph(w * .3, { p: [x + (i - 2) * w * .35, y + h * .6, z + (i % 2) * .08], s: [1, .6, 1], c: '#b8e070' }); };
const mayo = (b, x0, x1, y, z) => { const n = 7; for (let i = 0; i < n; i++) b.cap(.045, .2, { p: [x0 + (x1 - x0) * i / (n - 1), y, z], r: [0, 0, i % 2 ? .9 : -.9], c: '#fffbea', mat: 'g' }); };
// sánguches redondos vistos un poco desde arriba: base, capas en disco y tapa en domo (sx = alargado en x)
function base(b, y, R, h, sx = 1) {
  b.lathe([[.001, -h], [R * .82, -h], [R, -h * .4], [R, 0], [.001, 0]], { p: [0, y, 0], s: [sx, 1, 1], c: BREAD, c2: BREAD2, ax: 'y', n: .1 });
  b.cyl(R * .96, R * .96, .02, { p: [0, y + .006, 0], s: [sx, 1, 1], c: CRUMB });
}
const layer = (b, y, R, h, c, c2, sx = 1, mat = 'm') => b.cyl(R, R * 1.02, h, { p: [0, y + h / 2, 0], s: [sx, 1, 1], c, c2, ax: 'y', n: .25, mat });
function drip(b, y, R, h, c, c2, sx = 1, n = 7, len = .22) {
  layer(b, y, R * 1.04, h, c, c2, sx, 'g');
  for (let i = 0; i < n; i++) { const a = -1.1 + 2.2 * i / (n - 1), l = len * (.55 + (i % 3) * .3); b.cap(.07, l, { p: [Math.sin(a) * R * sx, y - l / 2 + .02, Math.cos(a) * R * 1.02], c, c2, ax: 'y', mat: 'g' }); }
}
const domePts = (R, h) => Array.from({ length: 11 }, (_, i) => { const a = i / 10 * PI / 2; return [Math.max(.001, Math.cos(a) * R), Math.sin(a) * h]; });
const frica = (b, y, R, h, sx = 1, c = '#eeb050', c2 = '#9a5a1c') => b.lathe(domePts(R, h), { p: [0, y, 0], s: [sx, 1, 1], c, c2, ax: 'y', k: 1.2, n: .08 });
function marraquetaTop(b, y, R, h, c = '#f4cc7c') {
  for (const sd of [-1, 1]) { b.lathe(domePts(R * .56, h), { p: [sd * R * .44, y, 0], s: [1, 1, 1.45], c, c2: BREAD2, ax: 'y', k: 1.4, n: .1 }); b.box(.05, .05, R * 1.1, { p: [sd * R * .44, y + h * .72, 0], c: '#a8621e' }); b.box(R * .5, .05, .05, { p: [sd * R * .44, y + h * .72, R * .2], c: '#a8621e' }); }
}
function barrosLuco(b) { base(b, -.52, .82, .24, 1.12); layer(b, -.52, .8, .2, '#6a3016', '#3a1406', 1.12); drip(b, -.32, .98, .14, '#ffc414', '#f08a00', 1.12, 13, .52); marraquetaTop(b, -.23, .82, .56, '#efc070'); }
const glass = (b, x, y, z, s) => { b.lathe([[.001, 0], [.2 * s, 0], [.25 * s, .7 * s], [.001, .7 * s]], { p: [x, y, z], c: '#3a1a10', c2: '#1a0a04', ax: 'y', mat: 'g' }); b.lathe([[.23 * s, .55 * s], [.26 * s, .74 * s], [.255 * s, .74 * s], [.225 * s, .55 * s]], { p: [x, y, z], c: '#ffffff', mat: 'g' }); b.cyl(.02 * s, .02 * s, .6 * s, { p: [x + .08 * s, y + .85 * s, z], r: [0, 0, -.25], c: '#e8341c' }); };

const MODELS = [
  { n: 'Papa', p: 'papas', f: true, act: null, build(b, m) {
    b.sph(.95, { p: [0, -.02, 0], s: [1.04, .8, .85], c: '#dcae6a', c2: '#8a5826', ax: 'r', k: 1.4, n: .35 });
    for (const [x, y, r] of [[-.62, .34, .3], [.58, -.3, .28], [.4, .45, .22]]) b.sph(r, { p: [x, y, .22], c: '#d0a060', c2: '#8a5826', ax: 'r', n: .3 });
    for (const [x, y] of [[-.66, .2], [.55, .38], [.66, -.28], [-.52, -.42], [.08, .6], [-.2, .5]]) b.sph(.06, { p: [x, y, .6], s: [1.4, .8, .5], c: '#5e3a18' });
    b.face(m, { y: -.08, z: .81, sph: .82, s: 1.05 });
  } },
  { n: 'Papas fritas', p: 'papas fritas', f: true, act: 'san_freir', build(b, m) {
    friesPile(b, 1, '#ffd82a', '#e8a010');
    b.face(m, { y: -.3, z: .66, sph: .66, cy: -.3, s: .85 });
  } },
  { n: 'Chorrillana', p: 'chorrillanas', f: true, act: 'san_saltear', build(b, m) {
    friesPile(b, 1, '#8a3e1a', '#4a1a08');
    for (let i = 0; i < 7; i++) b.box(.28, .07, .12, { p: [-.6 + i * .2, .12 + (i % 2) * .1, .1 + (i % 3) * .12], r: [.4, i, .3 * (i % 2 ? 1 : -1)], c: '#7a2a12', c2: '#3a1006', ax: 'y', mat: 'g' });
    for (let i = 0; i < 6; i++) b.tor(.08, .025, PI * 1.2, { p: [-.5 + i * .2, .22, .2 - (i % 2) * .2], r: [1, i, 0], c: '#c8642a', mat: 'g' });
    for (const x of [-.45, .5]) b.cyl(.12, .12, .05, { p: [x, .12, .45], r: [PI / 2 - .3, 0, 0], c: '#f08a7a', c2: '#c8604a', ax: 'r' });
    b.puff([[-.4, 0], [-.2, .16], [.15, .2], [.42, .05], [.38, -.16], [.05, -.22], [-.32, -.16]], .05, .04, { p: [.02, .42, .05], r: [-1.1, 0, 0], c: '#fffdf4', c2: '#f0e6d0', ax: 'r' });
    b.sph(.15, { p: [.04, .5, .1], s: [1, .75, 1], c: '#ffd230', c2: '#f09a10', ax: 'r', mat: 'g' });
    b.face(m, { y: -.32, z: .66, sph: .66, cy: -.3, s: .85 });
  } },
  { n: 'Completo', p: 'completos', f: false, act: 'san_pan', build(b, m) {
    hotdog(b, { bread: '#f6d698', bread2: '#c08a46', mc: '#e2402c', mc2: '#9a1e12' });
    tomatoCubes(b, -.62, .62, .12, .05, 9);
    for (let i = 0; i < 8; i++) b.cap(.02, .16, { p: [-.55 + i * .16, .2, -.08], r: [0, 0, 1 + i], c: '#efe2a0' });
    mayo(b, -.6, .6, .24, .1);
    b.face(m, { y: -.32, z: .38, s: .66 });
  } },
  { n: 'Italiano', p: 'italianos', f: false, act: 'san_untar', build(b, m) {
    hotdog(b, { bread: '#f6d698', bread2: '#c08a46' });
    palta(b, -.4, .15, .02, .44, .2);
    b.sph(.3, { p: [0, .14, .02], s: [1, .5, .8], c: '#fffdf2', c2: '#efe6cc', ax: 'y', mat: 'g' });
    tomatoCubes(b, .3, .62, .14, .06, 4);
    b.face(m, { y: -.32, z: .38, s: .66 });
  } },
  { n: 'As', p: 'ases', f: false, act: 'san_plancha', build(b, m) {
    hotdog(b, { meat: 'churrasco', bread: '#c8743a', bread2: '#6e2e0e', mc: '#9a3418', mc2: '#4e1206' });
    palta(b, -.1, .18, .0, .4, .14);
    tomatoCubes(b, -.55, .55, .26, .12, 6);
    b.face(m, { y: -.32, z: .38, s: .66 });
  } },
  { n: 'Barros luco', p: 'barros luco', f: false, act: 'san_fundir', build(b, m) {
    barrosLuco(b);
    b.face(m, { y: .02, z: .66, sph: .7, cy: -.08, s: .66 });
  } },
  { n: 'Chacarero', p: 'chacareros', f: false, act: 'san_cortar', build(b, m) {
    base(b, -.56, .8, .24);
    layer(b, -.56, .78, .14, '#6a3016', '#3a1406');
    for (let i = 0; i < 6; i++) { const a = -1.2 + i * .48; b.cyl(.19, .19, .05, { p: [Math.sin(a) * .88, -.34, Math.cos(a) * .88], r: [PI / 2, 0, 0], s: [1, 1, 1], c: '#e8341c', c2: '#a81a0c', ax: 'r', mat: 'g' }); }
    layer(b, -.42, .86, .1, '#e8341c', '#a81a0c');
    for (let i = 0; i < 9; i++) { const a = -1.5 + i * .37; b.cap(.085, .66, { p: [Math.sin(a) * .92, -.26 + (i % 2) * .05, Math.cos(a) * .78], r: [0, a, PI / 2 + (i % 3 - 1) * .2], c: '#3cb02a', c2: '#1e6a12', ax: 'y', mat: 'g' }); }
    for (const [x, z] of [[-.35, .62], [.15, .7], [.5, .5]]) b.tor(.07, .032, TAU, { p: [x, -.18, z], r: [.3, 0, 0], c: '#9ad83a', mat: 'g' });
    frica(b, -.2, .8, .66, 1, '#c8642a', '#6e2810');
    b.face(m, { y: .08, z: .72, sph: .78, cy: -.1, s: .7 });
  } },
  { n: 'Lomito', p: 'lomitos', f: false, act: 'san_untar', build(b, m) {
    base(b, -.7, .72, .22);
    for (let i = 0; i < 3; i++) layer(b, -.72 + i * .13, .98 + (i % 2) * .04, .13, i % 2 ? '#d8506a' : '#ee7a8e', '#9a3044');
    for (let i = 0; i < 12; i++) { const a = -1.3 + i * .23; b.cap(.025, .16, { p: [Math.sin(a) * .76, -.39, Math.cos(a) * .76], r: [0, 0, 1 + i * .7], c: '#f0e49a' }); }
    layer(b, -.4, .86, .15, '#94cc44', '#5a8a22');
    drip(b, -.25, .76, .1, '#fffdf0', '#eee6cc', 1, 8, .34);
    frica(b, -.15, .74, .78, 1, '#f2c88a', '#b07a3a');
    b.face(m, { y: .14, z: .66, sph: .72, cy: -.05, s: .7 });
  } },
  { n: 'Bandeja de la fuente de soda', p: 'bandejas de la fuente de soda', f: true, act: 'fiesta', build(b, m) {
    b.box(1.95, .1, 1.0, { p: [0, -.6, 0], r: [.35, 0, 0], c: '#d63a2a', c2: '#8a1a12', ax: 'z', mat: 'g' });
    b.box(1.95, .16, .06, { p: [0, -.62, .5], r: [.35, 0, 0], c: '#e8564a', mat: 'g' });
    const c1 = at(b, -.5, -.2, -.15, .5); hotdog(c1); tomatoCubes(c1, -.5, .5, .12, .05, 5); mayo(c1, -.5, .5, .24, .1);
    barrosLuco(at(b, .3, -.08, .05, .42));
    const c3 = at(b, -.25, .05, -.45, .45); friesPile(c3);
    glass(b, .75, -.42, -.15, 1.05);
    b.face(m, { y: -.63, z: .53, s: .7, ink: CREAM });
  } },
];

// ---------- íconos de acción (radio ~22, t de 0 a 1) ----------
const ICONS = {
  san_freir(c, t) { // canasto de papas que baja al aceite con burbujas
    c.fillStyle = '#7a7a82'; c.beginPath(); c.roundRect(-17, 2, 34, 14, 4); c.fill(); c.fillStyle = '#f2b81a'; c.fillRect(-15, 4, 30, 5);
    const y = -12 + Math.min(1, t * 2) * 10; c.strokeStyle = '#333'; c.lineWidth = 1.5; c.strokeRect(-9, y, 18, 10); c.beginPath(); c.moveTo(9, y); c.lineTo(17, y - 8); c.stroke();
    c.fillStyle = '#ffd650'; for (let i = 0; i < 4; i++) c.fillRect(-7 + i * 4, y - 4, 2.5, 10);
    c.fillStyle = '#fff6c0'; for (let i = 0; i < 5; i++) { const by = 6 - ((t * 30 + i * 4) % 8); c.beginPath(); c.arc(-12 + i * 6, by, 1.6, 0, TAU); c.fill(); }
  },
  san_saltear(c, t) { // sartén que salta carne y cebolla
    c.fillStyle = '#2e2e32'; c.beginPath(); c.ellipse(-2, 9, 14, 5, 0, 0, TAU); c.fill(); c.strokeStyle = '#2e2e32'; c.lineWidth = 3; c.beginPath(); c.moveTo(11, 8); c.lineTo(21, 4); c.stroke();
    const j = Math.abs(Math.sin(t * 9)) * 12; [['#6a3016', -6], ['#d89a4a', 0], ['#ffd650', 6]].forEach(([col, x], i) => { c.fillStyle = col; c.beginPath(); c.arc(x, 5 - j * (1 - i * .25), 3, 0, TAU); c.fill(); });
  },
  san_pan(c, t) { // pan largo que se cierra sobre la vienesa
    const o = Math.max(0, 1 - t * 1.6) * 7; c.fillStyle = '#ecb462'; c.beginPath(); c.roundRect(-17, 4, 34, 9, 4.5); c.fill();
    c.fillStyle = '#e8735a'; c.beginPath(); c.roundRect(-19, -1, 38, 7, 3.5); c.fill();
    c.fillStyle = '#ecb462'; c.beginPath(); c.roundRect(-16, -9 - o, 32, 9, 4.5); c.fill();
  },
  san_untar(c, t) { // cuchillo que unta palta y mayo
    c.fillStyle = '#ecb462'; c.beginPath(); c.roundRect(-17, 4, 34, 9, 4.5); c.fill(); c.fillStyle = '#9ad04a'; c.fillRect(-14, 1, 12, 4); c.fillStyle = '#fffbea'; c.fillRect(-2, 1, 8, 4); c.fillStyle = '#e8341c'; c.fillRect(6, 1, 8, 4);
    const x = Math.sin(t * 9) * 9; c.fillStyle = '#c8ccd4'; c.save(); c.translate(x, -6); c.rotate(-.3); c.beginPath(); c.roundRect(-9, -2, 15, 4, 2); c.fill(); c.fillStyle = '#6a4a2a'; c.fillRect(6, -2, 9, 4); c.restore();
  },
  san_plancha(c, t) { // espátula que aplasta la carne en la plancha, con vapor
    c.fillStyle = '#4a4a50'; c.fillRect(-18, 8, 36, 6); const p = Math.abs(Math.sin(t * 8)); c.fillStyle = '#8a4422'; c.beginPath(); c.roundRect(-10, 8 - 4 + p, 20, 4 - p, 2); c.fill();
    c.fillStyle = '#c8ccd4'; c.fillRect(-9, -2 + p * 3, 18, 3); c.strokeStyle = '#6a4a2a'; c.lineWidth = 3; c.beginPath(); c.moveTo(6, -1 + p * 3); c.lineTo(16, -12 + p * 3); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 2; i++) { const y = -6 - ((t * 22 + i * 6) % 12); c.beginPath(); c.arc(-12 + i * 5, y, 2.5, 0, TAU); c.fill(); }
  },
  san_fundir(c, t) { // queso que se derrite sobre la carne
    c.fillStyle = '#ecb462'; c.beginPath(); c.ellipse(0, 11, 17, 5, 0, 0, TAU); c.fill(); c.fillStyle = '#6a3016'; c.fillRect(-15, 4, 30, 4);
    c.fillStyle = '#ffd23a'; c.fillRect(-14, -1, 28, 5); for (let i = 0; i < 4; i++) { const l = 3 + Math.min(1, t * 1.5) * (4 + (i % 2) * 4); c.beginPath(); c.roundRect(-11 + i * 7, 2, 4, l, 2); c.fill(); }
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.6; for (let i = 0; i < 2; i++) { const y = -6 - ((t * 20 + i * 6) % 10); c.beginPath(); c.moveTo(-4 + i * 8, y); c.quadraticCurveTo(-1 + i * 8, y - 3, -4 + i * 8, y - 6); c.stroke(); }
  },
  san_cortar(c, t) { // cuchillo que corta tomate y porotos verdes
    c.fillStyle = '#e8341c'; c.beginPath(); c.arc(-6, 8, 7, 0, TAU); c.fill(); c.fillStyle = '#ff9a80'; c.beginPath(); c.arc(-6, 8, 4, 0, TAU); c.fill();
    c.strokeStyle = '#4aa02a'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(6, 13); c.lineTo(18, 7); c.moveTo(5, 8); c.lineTo(17, 2); c.stroke();
    const y = -16 + Math.abs(Math.sin(t * 10)) * 14; c.fillStyle = '#c8ccd4'; c.beginPath(); c.moveTo(-2, y); c.lineTo(14, y); c.lineTo(14, y + 6); c.closePath(); c.fill(); c.fillStyle = '#3a2a1a'; c.fillRect(-12, y - 1, 10, 4);
  },
};

export const RECIPE = { id: 'sangucheria', name: 'La sanguchería', scene: 'sangucheria', models: MODELS, icons: ICONS };
