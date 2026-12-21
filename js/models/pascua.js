// La Pascua en 3D: de la cereza de diciembre al pavo asado de la cena.
// Cada paso es lo que sale de cocinar dos del anterior; "act" es el globito de la acción.
// Cada modelo cabe en un círculo de radio 1 y mira a la cámara (+z). build(b, m): m = expresión.
const PI = Math.PI, TAU = PI * 2;
const CREAM = '#fff3df';
const cherry = (b, x, y, z, r) => { b.sph(r, { p: [x, y, z], s: [1.05, .95, 1], c: '#f0203a', c2: '#7a0010', ax: 'r', k: 1.2, mat: 'g' }); b.sph(r * .18, { p: [x, y + r * .9, z], s: [1, .4, 1], c: '#5a0a10' }); };
const leaf = (b, x, y, z, s, rz) => { b.puff([[-.5, 0], [-.2, .2], [.25, .18], [.55, 0], [.25, -.18], [-.2, -.2]].map(([a, c]) => [a * s, c * s]), .02, .03, { p: [x, y, z], r: [-.4, 0, rz], c: '#4aa83a', c2: '#2a6a1e', ax: 'x' }); b.box(.9 * s, .02, .02, { p: [x, y, z + .04], r: [0, 0, rz], c: '#7acf5a' }); };
const stem = (b, pts, w = .04, c = '#6a4a22') => { for (let i = 0; i < pts.length - 1; i++) { const [x0, y0, z0 = 0] = pts[i], [x1, y1, z1 = 0] = pts[i + 1], L = Math.hypot(x1 - x0, y1 - y0); b.cyl(w, w, L + w, { p: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], r: [0, 0, Math.atan2(y1 - y0, x1 - x0) - PI / 2], c }); } };
const groove = (b, R, z0 = 0, col = '#b84a10', tilt = .25) => b.tor(R * .995, .022 * R, PI * .9, { p: [0, 0, z0], r: [0, -(PI / 2 - tilt), PI * .55], c: col });
function strawberry(b, x, y, z, s) {
  b.lathe([[.001, -.92], [.28, -.78], [.58, -.42], [.76, .02], [.72, .32], [.5, .52], [.001, .56]].map(([a, c]) => [a * s, c * s]), { p: [x, y, z], c: '#ff3a3a', c2: '#b8101e', ax: 'y', mat: 'g' });
  for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { const yy = (-.6 + j * .22) * s, rr = [.42, .62, .74, .74, .62][j] * s, a = -1.1 + i * .44 + (j % 2) * .22; if (Math.abs(a) > 1.3) continue; b.sph(.035 * s, { p: [x + Math.sin(a) * rr, y + yy, z + Math.cos(a) * rr * .98], s: [.8, 1.2, .6], c: '#ffe24a' }); }
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6; b.sph(.2 * s, { p: [x + Math.cos(a) * .24 * s, y + .58 * s, z + Math.sin(a) * .24 * s], r: [0, -a, .5], s: [1.4, .25, .6], c: '#3f9a2f', c2: '#2a6a1e', ax: 'x' }); }
  b.cyl(.05 * s, .05 * s, .25 * s, { p: [x, y + .7 * s, z], c: '#3a7a2a' });
}
const peachHalf = (b, x, y, z, s) => { b.sph(.2 * s, { p: [x, y, z], s: [1, .45, 1], c: '#ffb040', c2: '#e86a20', ax: 'r', mat: 'g' }); b.sph(.08 * s, { p: [x, y + .06 * s, z], s: [1, .4, 1], c: '#c84a1a' }); };
const confit = (b, x, y, z, s, i) => b.box(.11 * s, .11 * s, .11 * s, { p: [x, y, z], r: [i, i * 1.3, 0], c: ['#e8202a', '#3ab03a', '#f2c21a', '#f08a1a'][i % 4], mat: 'g' });
function panDePascua(b, x, y, z, s) {
  b.lathe(Array.from({ length: 11 }, (_, i) => { const a = i / 10 * PI / 2; return [Math.max(.001, Math.cos(a) * .92 * s), Math.sin(a) * .7 * s]; }), { p: [x, y, z], c: '#8a4418', c2: '#3a1406', ax: 'y', k: .8, n: .3, mat: 'g' });
  for (let i = 0; i < 30; i++) { const a = i * 2.4, q = .15 + (i % 6) * .14, h = Math.sqrt(Math.max(0, 1 - (q / .92) ** 2)) * .7; const px = Math.cos(a) * q * s, pz = Math.sin(a) * q * s, py = h * s; if (Math.abs(px) < .45 * s && pz > .25 * s) continue;
    if (i % 4 === 3) b.sph(.08 * s, { p: [x + px, y + py, z + pz], s: [1.3, .6, 1], r: [0, a, 0], c: '#c89a5a', c2: '#8a5a2a', ax: 'x' }); else confit(b, x + px, y + py, z + pz, s, i); }
}
// pavo asado
function turkey(b, x, y, z, s) {
  b.sph(.62 * s, { p: [x, y, z], s: [1.25, .9, 1], c: '#eaa648', c2: '#9a4a14', ax: 'r', k: 1.5, n: .1, mat: 'g' });
  for (const sd of [-1, 1]) {
    b.sph(.3 * s, { p: [x + sd * .55 * s, y - .25 * s, z + .3 * s], s: [1, 1.35, 1], r: [0, 0, sd * .7], c: '#d8862e', c2: '#8a4214', ax: 'r', mat: 'g' });
    b.cap(.07 * s, .22 * s, { p: [x + sd * .82 * s, y - .58 * s, z + .38 * s], r: [0, 0, sd * .7], c: '#f4ead8' });
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; b.box(.03 * s, .1 * s, .03 * s, { p: [x + sd * .92 * s + Math.cos(a) * .07 * s, y - .72 * s + Math.sin(a) * .04 * s, z + .4 * s], r: [0, 0, sd * .7 + a], c: '#ffffff' }); }
    b.sph(.24 * s, { p: [x + sd * .7 * s, y + .12 * s, z - .1 * s], s: [.7, 1.3, .8], r: [0, 0, -sd * .4], c: '#c8742a', c2: '#7a3a10', ax: 'r', mat: 'g' });
  }
}

const MODELS = [
  { n: 'Cereza', p: 'cerezas', f: true, act: null, build(b, m) {
    stem(b, [[-.4, .05], [-.15, .5], [.12, .86]]); stem(b, [[.36, .05], [.24, .5], [.12, .86]]);
    leaf(b, .45, .78, -.05, .7, .3);
    cherry(b, -.42, -.32, -.05, .5); cherry(b, .38, -.34, .08, .56);
    b.face(m, { x: .38, y: -.38, z: .62, sph: .56, cy: -.34, s: .62, ink: CREAM });
  } },
  { n: 'Frutilla', p: 'frutillas', f: true, act: 'crecer', build(b, m) {
    strawberry(b, 0, .02, 0, 1.08);
    b.face(m, { y: -.06, z: .8, sph: .8, cy: 0, s: .82, ink: CREAM });
  } },
  { n: 'Damasco', p: 'damascos', f: false, act: 'crecer', build(b, m) {
    b.sph(.9, { s: [1, .95, .92], c: '#ff9a1e', c2: '#d8500a', ax: 'r', k: 1.3, n: .06 });
    groove(b, .9, 0, '#b8460a', .5);
    stem(b, [[0, .8], [.06, .98]], .045);
    b.face(m, { x: -.12, y: -.08, z: .83, sph: .86, cy: 0, s: .86 });
  } },
  { n: 'Durazno', p: 'duraznos', f: false, act: 'crecer', build(b, m) {
    b.sph(.86, { p: [0, -.08, 0], s: [1.05, 1, .95], c: '#ffd24a', c2: '#e8382a', ax: 'x', k: 1.6, n: .12 });
    b.tor(.85, .02, PI * .9, { p: [0, -.08, 0], r: [0, -(PI / 2 - .5), PI * .55], c: '#c8582a' });
    stem(b, [[0, .72], [.05, .9]], .045);
    leaf(b, .4, .82, .05, .9, .35);
    b.face(m, { x: -.15, y: -.16, z: .81, sph: .84, cy: -.08, s: .84 });
  } },
  { n: 'Chirimoya alegre', p: 'chirimoyas alegres', f: true, act: 'pas_exprimir', build(b, m) {
    b.sph(.8, { p: [-.08, .04, -.5], s: [1, 1.08, .7], c: '#9ac85a', c2: '#4a7a22', ax: 'r', k: 1.4 });
    for (let i = 0; i < 26; i++) { const a = i * TAU / 26; b.sph(.1, { p: [-.08 + Math.cos(a) * .8, .04 + Math.sin(a) * .86, -.02], s: [1, 1, .6], c: '#7aaa42', c2: '#4a7a22', ax: 'r' }); }
    b.cyl(.72, .74, .1, { p: [-.08, .04, .12], r: [PI / 2, 0, 0], s: [1, 1, 1.08], c: '#fffdf2', c2: '#ece2c4', ax: 'r' });
    for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + .2, q = .5; b.sph(.07, { p: [-.08 + Math.cos(a) * q, .04 + Math.sin(a) * q * 1.08, .18], s: [.7, 1.2, .5], r: [0, 0, a], c: '#1e1610', mat: 'g' }); }
    b.sph(.36, { p: [.62, -.6, .2], s: [1, .62, 1], c: '#ff9a1e', c2: '#e86a0a', ax: 'r', mat: 'g' });
    b.cyl(.3, .3, .03, { p: [.62, -.42, .2], c: '#ffc04a', c2: '#ff9a1e', ax: 'r', mat: 'g' });
    for (let i = 0; i < 3; i++) b.sph(.05, { p: [.3 - i * .08, -.5 + i * .1, .4], s: [1, 1.3, 1], c: '#ffb030', mat: 'g' });
    b.face(m, { x: -.08, y: .06, z: .2, s: .82 });
  } },
  { n: 'Ponche', p: 'ponches', f: false, act: 'pas_macerar', build(b, m) {
    b.lathe([[.001, -.88], [.32, -.88], [.3, -.78], [.12, -.7], [.5, -.62], [.85, -.3], [.96, .1], [.98, .2], [.92, .2], [.82, -.18], [.001, -.18]], { p: [0, .02, 0], c: '#e6f4f8', c2: '#9cc4d4', ax: 'y', mat: 'g' });
    b.cyl(.9, .9, .02, { p: [0, .12, 0], c: '#f0607a', c2: '#b8203e', ax: 'r', mat: 'g' });
    b.sph(.84, { p: [0, -.24, .02], s: [1, .4, 1], c: '#e8506a', c2: '#a8183a', ax: 'y', mat: 'g' });
    for (const [x, z] of [[-.45, .2], [.4, -.3], [-.1, -.45]]) peachHalf(b, x, .15, z, 1);
    strawberry(b, .38, .2, .3, .22); strawberry(b, -.5, .2, -.25, .2); cherry(b, .05, .18, .35, .1);
    b.cyl(.03, .03, 1.0, { p: [.55, .55, -.2], r: [.2, 0, -.6], c: '#c8ccd4', mat: 'x' });
    b.face(m, { y: -.25, z: .84, sph: .86, cy: -.25, s: .78 });
  } },
  { n: 'Pan de pascua', p: 'panes de pascua', f: false, act: 'hornear', build(b, m) {
    panDePascua(b, 0, -.5, 0, 1.05);
    b.face(m, { y: -.26, z: .93, s: .76, ink: CREAM });
  } },
  { n: 'Cola de mono', p: 'colas de mono', f: true, act: 'pas_batir', build(b, m) {
    b.lathe([[.001, -.92], [.42, -.92], [.46, -.86], [.47, .1], [.38, .3], [.16, .42], [.13, .72], [.15, .78], [.001, .78]], { p: [-.15, 0, 0], c: '#d4a06a', c2: '#8a5a2c', ax: 'y', mat: 'g' });
    b.cyl(.16, .16, .12, { p: [-.15, .82, 0], c: '#c8202a' });
    b.cyl(.48, .48, .3, { p: [-.15, -.36, 0], c: '#f6efe0', c2: '#e2d6c0', ax: 'y' });
    b.tor(.14, .05, TAU, { p: [-.15, .44, .02], r: [PI / 2, 0, 0], c: '#d4202a' }); for (const sd of [-1, 1]) b.sph(.1, { p: [-.15 + sd * .12, .48, .15], s: [1.4, .7, .5], r: [0, 0, sd * .5], c: '#d4202a', mat: 'g' });
    b.lathe([[.001, -.92], [.22, -.92], [.27, -.3], [.001, -.3]], { p: [.62, 0, .15], c: '#c8945a', c2: '#8a5a2c', ax: 'y', mat: 'g' });
    b.cyl(.27, .27, .03, { p: [.62, -.3, .15], c: '#d8b080' });
    b.cap(.035, .5, { p: [.72, -.05, .1], r: [0, 0, -.35], c: '#8a4a22' });
    b.face(m, { x: -.15, y: -.38, z: .48, sph: .48, cy: -.38, s: .7 });
  } },
  { n: 'Pernil', p: 'perniles', f: false, act: 'hornear', build(b, m) {
    b.lathe([[.001, -.95], [.38, -.85], [.62, -.55], [.72, -.15], [.62, .25], [.4, .55], [.22, .78], [.001, .82]], { p: [-.12, -.02, 0], r: [0, 0, -.75], s: [1, 1, .75], c: '#d87a2e', c2: '#7a2a0c', ax: 'r', k: 1.2, n: .15, mat: 'g' });
    for (let i = -3; i <= 3; i++) { b.box(.025, 1.0, .02, { p: [-.12 + i * .17, -.04, .52], r: [0, 0, .7], c: '#7a2a0c' }); b.box(.025, 1.0, .02, { p: [-.12 + i * .17, -.04, .52], r: [0, 0, -.7], c: '#7a2a0c' }); }
    b.cyl(.09, .09, .4, { p: [.58, .6, 0], r: [0, 0, -.75], c: '#f6efe0', c2: '#d8c8a8', ax: 'y' });
    b.sph(.11, { p: [.72, .78, .02], c: '#fbf6ea' }); b.sph(.11, { p: [.82, .66, .02], c: '#fbf6ea' });
    b.tor(.16, .06, TAU, { p: [-.48, .3, .45], c: '#ffd84a', c2: '#e8a81a', ax: 'r', mat: 'g' }); cherry(b, -.48, .3, .48, .07);
    b.face(m, { x: -.12, y: -.12, z: .52, s: .8, ink: CREAM });
  } },
  { n: 'Pavo asado', p: 'pavos asados', f: false, act: 'pas_fiesta', build(b, m) {
    for (let i = 0; i < 9; i++) { const a = PI * 1.05 + i * PI * .11; b.sph(.17, { p: [Math.cos(a) * .82, -.55 + Math.sin(a) * -.12, .2 + Math.sin(a) * -.3], s: [1.4, .4, 1], r: [0, a, 0], c: '#4aa83a', c2: '#2a6a1e', ax: 'x' }); }
    turkey(b, 0, .02, -.05, 1.05);
    cherry(b, -.62, -.62, .42, .12); cherry(b, -.45, -.68, .5, .11); peachHalf(b, .55, -.66, .48, .9); cherry(b, .78, -.6, .3, .11);
    b.cyl(.012, .012, .3, { p: [0, .68, -.1], c: '#8a5a2c' }); b.sph(.09, { p: [0, .86, -.1], c: '#f2c21a', mat: 'g' });
    b.face(m, { y: .02, z: .57, sph: .62, cy: .02, s: .84 });
  } },
];

// ---------- íconos de acción (radio ~22, t de 0 a 1) ----------
const ICONS = {
  pas_exprimir(c, t) { // naranja exprimida que cae sobre la chirimoya
    c.fillStyle = '#7aaa42'; c.beginPath(); c.arc(0, 11, 11, PI, 0); c.fill(); c.fillStyle = '#fffdf2'; c.beginPath(); c.ellipse(0, 11, 9, 3, 0, 0, TAU); c.fill(); c.fillStyle = '#1e1610'; c.fillRect(-4, 10, 2, 2); c.fillRect(3, 10, 2, 2);
    const sq = Math.abs(Math.sin(t * 8)); c.fillStyle = '#ff9a1e'; c.beginPath(); c.ellipse(0, -11, 10 - sq * 2, 6 + sq, 0, 0, PI); c.fill(); c.fillStyle = '#ffc04a'; c.beginPath(); c.ellipse(0, -11, 8 - sq * 2, 2, 0, 0, TAU); c.fill();
    c.fillStyle = '#ffb030'; for (let i = 0; i < 3; i++) { const y = -5 + ((t * 30 + i * 5) % 13); c.beginPath(); c.arc(-3 + i * 3, y, 1.7, 0, TAU); c.fill(); }
  },
  pas_macerar(c, t) { // frutas que caen a la ponchera
    c.fillStyle = '#cfe6ee'; c.beginPath(); c.arc(0, 4, 16, 0, PI); c.fill(); c.fillStyle = '#e8506a'; c.beginPath(); c.ellipse(0, 4, 16, 4, 0, 0, TAU); c.fill();
    [['#ffb040', -6], ['#f0203a', 4]].forEach(([col, x], i) => { const k = (t * 1.6 + i * .5) % 1, y = -18 + k * 22; c.fillStyle = col; c.beginPath(); c.arc(x, Math.min(y, 3), 3.5, 0, TAU); c.fill(); });
    c.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 3; i++) { const r = ((t * 4 + i * .33) % 1) * 3; c.beginPath(); c.arc(-8 + i * 8, 3, r, 0, TAU); c.fill(); }
  },
  pas_batir(c, t) { // batidor en el vaso de cola de mono, con canela
    c.fillStyle = '#e6f4f8'; c.beginPath(); c.moveTo(-10, -6); c.lineTo(10, -6); c.lineTo(8, 16); c.lineTo(-8, 16); c.fill(); c.fillStyle = '#c8945a'; c.beginPath(); c.moveTo(-9.4, 0); c.lineTo(9.4, 0); c.lineTo(8, 16); c.lineTo(-8, 16); c.fill();
    const a = Math.sin(t * 14) * .35; c.save(); c.translate(0, 2); c.rotate(a); c.strokeStyle = '#a8acb4'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(0, 6, 4, 8, 0, 0, TAU); c.moveTo(0, -2); c.lineTo(0, -20); c.stroke(); c.restore();
    c.fillStyle = '#8a4a22'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-6 + i * 4, 1 + Math.sin(t * 20 + i) * .8, 1, 0, TAU); c.fill(); }
  },
  pas_fiesta(c, t) { // estrella de Pascua que brilla sobre un regalo
    c.fillStyle = '#c4122f'; c.fillRect(-10, 2, 20, 14); c.fillStyle = '#1f7a3a'; c.fillRect(-2, 2, 4, 14); c.fillRect(-10, 7, 20, 4);
    c.strokeStyle = '#1f7a3a'; c.lineWidth = 2; c.beginPath(); c.ellipse(-4, 0, 4, 2.5, .4, 0, TAU); c.ellipse(4, 0, 4, 2.5, -.4, 0, TAU); c.stroke();
    const s = 6 + Math.sin(t * 14) * 1.5; c.fillStyle = '#ffd34d'; c.save(); c.translate(0, -12); c.rotate(t * 2); c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, q = i % 2 ? s * .45 : s; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); c.restore();
    c.fillStyle = '#fff6c0'; for (let i = 0; i < 4; i++) { const a = t * 6 + i * PI / 2; c.beginPath(); c.arc(Math.cos(a) * 15, -10 + Math.sin(a) * 6, 1.4, 0, TAU); c.fill(); }
  },
};

export const RECIPE = { id: 'pascua', name: 'La Pascua', scene: 'pascua', models: MODELS, icons: ICONS };
