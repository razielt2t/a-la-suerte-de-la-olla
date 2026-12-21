// El bodegón zombi en 3D: del gusano de gomita al banquete de la fiesta de los muertos vivientes.
// Cada paso es lo que sale de cocinar dos del anterior; "act" es el globito de la acción.
// Cada modelo cabe en un círculo de radio 1 y mira a la cámara (+z). build(b, m): m = expresión.
const PI = Math.PI, TAU = PI * 2;
const CREAM = '#fff3df', GLOW = '#ffe066';
// sub-constructor desplazado y escalado (para poner piezas chicas dentro de otra)
function at(b, x, y, z, k) {
  const T = (o = {}) => ({ ...o, p: [(o.p ? o.p[0] : 0) * k + x, (o.p ? o.p[1] : 0) * k + y, (o.p ? o.p[2] : 0) * k + z] }), P = pts => pts.map(([a, c]) => [a * k, c * k]);
  return {
    sph: (r, o) => b.sph(r * k, T(o)), cyl: (rt, rb, h, o) => b.cyl(rt * k, rb * k, h * k, T(o)), cap: (r, l, o) => b.cap(r * k, l * k, T(o)),
    tor: (R0, r, a, o) => b.tor(R0 * k, r * k, a, T(o)), box: (w, h, d, o) => b.box(w * k, h * k, d * k, T(o)),
    lathe: (pts, o) => b.lathe(P(pts), T(o)), puff: (pts, d, bv, o) => b.puff(P(pts), d * k, bv * k, T(o)),
  };
}
const arcPts = (r, cx, cy, a0, a1, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
// gusano de gomita: mitad verde, mitad naranja, con azúcar; la cabeza queda en HEAD
const wormPt = u => [-.72 + u * 1.34, .28 * Math.sin(u * TAU * .9 + .3) - .05];
const HEAD = [...wormPt(1), .3];
function worm(b) {
  for (let i = 0; i <= 8; i++) { const u = i / 8, [x, y] = wormPt(u), r = i === 8 ? .3 : .19 + u * .06, gr = i < 5;
    b.sph(r, { p: [x, y, 0], s: [1, 1, .9], c: gr ? '#8af04e' : '#ffa23a', c2: gr ? '#3aa82a' : '#e8501a', ax: 'r', k: 1.3, mat: 'g' }); }
  for (let i = 0; i < 14; i++) { const u = (i * .618) % .85, [x, y] = wormPt(u), a = i * 2.3; b.box(.04, .04, .04, { p: [x + Math.cos(a) * .1, y + .12 + Math.sin(a) * .05, .17], r: [a, a, 0], c: '#ffffff', mat: 'g' }); }
}
// ojo de aceituna: globo blanco con una rodaja de aceituna de iris y morrón de pupila, en un palito de fiesta
function eyeball(b) {
  b.cyl(.025, .025, .5, { p: [.44, .58, -.1], r: [0, 0, -.65], c: '#e8c890' }); b.box(.16, .1, .01, { p: [.6, .74, -.1], r: [0, 0, -.2], c: '#9a4ad8' });
  b.sph(.82, { c: '#fffaf0', c2: '#e8d0c4', ax: 'r', k: 2.2, mat: 'g' });
  for (const [x, y, a] of [[-.55, .35, .6], [-.62, -.05, 1.4], [.58, .1, -1.3], [.45, -.45, -.6]]) { const z = Math.sqrt(Math.max(0, .82 * .82 - x * x - y * y)); b.cap(.016, .2, { p: [x, y, z - .01], r: [0, 0, a], c: '#f2849a' }); b.cap(.012, .1, { p: [x + .1 * Math.cos(a), y + .1 * Math.sin(a), z - .03], r: [0, 0, a + .8], c: '#f2849a' }); }
  b.sph(.36, { p: [0, .3, .7], r: [-.36, 0, 0], s: [1, 1, .28], c: '#8aaa2a', c2: '#4a6a12', ax: 'r', k: 1.4, mat: 'g' });
  b.sph(.16, { p: [0, .33, .79], r: [-.36, 0, 0], s: [1, 1, .4], c: '#ee2a2a', c2: '#a8100e', ax: 'r', mat: 'g' });
  b.sph(.05, { p: [-.07, .4, .84], c: '#ffffff', mat: 'g' });
}
// dedo de salchicha con uña de almendra
const FA = -.35, fax = (d, z = 0) => [Math.sin(-FA) * d, Math.cos(-FA) * d, z];
function finger(b) {
  b.cap(.36, 1.0, { r: [0, 0, FA], s: [1, 1, .95], c: '#e8a27a', c2: '#a8503a', ax: 'x', k: 1.2, n: .08, mat: 'g' });
  for (const d of [.18, .3, -.42]) for (const k of [-1, 1]) b.box(.26, .022, .02, { p: fax(d + k * .025, .34), r: [0, 0, FA + k * .06], c: '#a8503a' });
  b.sph(.22, { p: fax(.62, .22), r: [-.5, 0, FA], s: [.85, 1.15, .4], c: '#f6e0bc', c2: '#c8a070', ax: 'r', mat: 'g' });
}
// hueso de pan: barra con cuatro nudos y sésamo
function bone(b) {
  const o = { c: '#f4c47a', c2: '#b8742e', ax: 'r', k: 1.6, n: .16 };
  b.cap(.3, .9, { ...o, r: [0, 0, PI / 2 - .15], s: [1, 1, 1.05] });
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) b.sph(.29, { ...o, p: [sx * .6 + sy * .03, sy * .2 + sx * -.09, 0] });
  for (let i = 0; i < 9; i++) { const x = -.55 + i * .14, y = Math.sin(i * 2.1) * .14 - x * .15; if (Math.abs(x) < .3 && y < .1) continue; b.sph(.035, { p: [x, y + .12, .27], s: [1.4, .7, .5], r: [0, 0, i], c: '#fff6dc' }); }
}
// cerebro de gelatina rosada sobre un platito morado
function brain(b) {
  b.cyl(.8, .66, .08, { p: [0, -.55, 0], c: '#9a6ad8', c2: '#5a2a8a', ax: 'r', mat: 'g' });
  b.sph(.8, { p: [0, .05, 0], s: [1.1, .8, .85], c: '#ff9ab8', c2: '#d0406a', ax: 'r', k: 1.5, mat: 'g' });
  b.tor(1, .04, PI, { p: [0, .05, 0], r: [0, PI / 2, 0], s: [.68, .64, 1], c: '#c02a5a', mat: 'g' });
  for (let i = 0; i < 40; i++) { const x = -.8 + ((i * .618) % 1) * 1.6, y = -.5 + ((i * .382 + .1) % 1) * 1.1, q = 1 - (x / .88) ** 2 - (y / .64) ** 2;
    if (q < .08 || Math.abs(x) < .06 || (Math.abs(x) < .4 && y < -.02)) continue;
    b.sph(.16, { p: [x, y + .05, .68 * Math.sqrt(q) - .04], r: [0, 0, i * 1.7], s: [1.5, .55, .5], c: '#ffb4cc', c2: '#e05a84', ax: 'r', mat: 'g' }); }
  b.sph(.12, { p: [-.38, .42, .4], s: [1.4, .7, .4], r: [0, 0, .5], c: '#ffffff', mat: 'g' });
}
// mano de masa verdosa, saludando, con uñas moradas y harina
function hand(b) {
  const o = { c: '#d4e8a0', c2: '#8aa84a', ax: 'r', k: 1.5, n: .12 };
  b.puff([[-.3, -.55], [.3, -.55], [.4, -.45], [.42, .02], [.3, .1], [-.3, .1], [-.42, .02], [-.4, -.45]], .28, .1, { ...o, p: [0, -.12, 0] });
  [[-.3, .14], [-.1, .04], [.1, -.04], [.3, -.16]].forEach(([x, a], i) => { const L = [.36, .46, .44, .32][i], cy = .02 + L / 2 + .12;
    b.cap(.11, L, { ...o, p: [x + Math.sin(-a) * L * .4, cy, 0], r: [0, 0, a] });
    b.sph(.075, { p: [x + Math.sin(-a) * (L + .05), cy + L / 2 + .02, .1], r: [-.4, 0, a], s: [1, 1.2, .4], c: '#a86ad8', c2: '#6a2a9a', ax: 'r', mat: 'g' }); });
  b.cap(.12, .3, { ...o, p: [-.56, -.28, 0], r: [0, 0, 1.0] }); b.sph(.075, { p: [-.72, -.16, .08], r: [-.4, 0, 1], s: [1, 1.2, .4], c: '#a86ad8', mat: 'g' });
  for (let i = 0; i < 6; i++) b.sph(.03, { p: [.3 - i * .08, -.6 + (i % 2) * .08, .26], c: '#ffffff' });
}
// sándwich momia: dos panes con lechuga y queso, envuelto en vendas
function mummy(b) {
  const bread = [[-.6, -.6], [.6, -.6], [.64, .3], [.74, .46], [.62, .66], [.3, .72], [0, .7], [-.3, .72], [-.62, .66], [-.74, .46], [-.64, .3]];
  const cr = { c: '#f8e0a8', c2: '#c08a40', ax: 'r', k: 2.2, n: .1 };
  b.puff(bread, .12, .05, { ...cr, p: [0, 0, -.16] });
  b.puff(bread.map(([x, y]) => [x * 1.04, y * 1.02]), .05, .02, { p: [0, -.01, -.03], c: '#7ad040', c2: '#3a8a22', ax: 'r' });
  b.puff(bread.map(([x, y]) => [x * .98, y * .98 - .03]), .04, .015, { r: [0, 0, .05], p: [0, 0, .02], c: '#ffb020', mat: 'g' });
  b.puff(bread, .12, .05, { ...cr, p: [0, 0, .14] });
  const band = { c: '#f6f1e2', c2: '#d8ceb4', ax: 'y', n: .1 };
  for (const [y, a] of [[.58, .08], [.38, -.1], [.2, .05], [-.42, .06], [-.56, -.08]]) b.box(1.4, .14, .56, { ...band, p: [0, y, 0], r: [0, 0, a] });
  b.box(.12, .34, .02, { ...band, p: [.62, -.7, .29], r: [0, 0, .3] });
}
// calabaza naranja con la tapa corrida, rellena de dulces
function pumpkin(b) {
  const o = { c: '#ff8a1e', c2: '#c04a08', ax: 'r', k: 1.4, mat: 'g' };
  b.sph(.72, { ...o, p: [0, -.12, .05], s: [1.15, .9, 1] });
  for (const sd of [-1, 1]) { b.sph(.52, { ...o, p: [sd * .46, -.14, .08], s: [.8, 1.15, .9] }); b.sph(.5, { ...o, p: [sd * .22, -.12, .3], s: [.8, 1.2, .9] }); }
  for (let i = 0; i < 7; i++) { const a = i * .9; b.sph(.09, { p: [-.4 + i * .13, .56 + Math.sin(a) * .04, Math.cos(a) * .2], c: ['#9a4ad8', '#8af04e', '#ff4a8a', '#ffd21e'][i % 4], mat: 'g' }); }
  for (const [x, z] of [[-.2, .25], [.1, .3]]) { b.cyl(0, .08, .18, { p: [x, .6, z], r: [0, 0, x], c: '#ffffff', c2: '#ff8a1a', ax: 'y' }); b.cyl(.08, .08, .05, { p: [x - .02, .5, z], r: [0, 0, x], c: '#ffd21e' }); }
  b.sph(.5, { ...o, p: [.18, .66, -.05], r: [0, 0, -.3], s: [1.2, .34, 1] });
  b.cyl(.06, .09, .24, { p: [.24, .8, -.05], r: [0, 0, -.5], c: '#6a8a2a', c2: '#3a4a12', ax: 'y' });
  b.tor(.08, .02, PI * 1.5, { p: [.34, .8, 0], c: '#5aa83a' });
}
// torta de chocolate con tierra de galleta, lápida de galleta, gusanito y fantasma de malvavisco
function cake(b) {
  b.cyl(.76, .76, .5, { p: [0, -.33, 0], c: '#6a3a1e', c2: '#3a1a0a', ax: 'r', k: 1.5, n: .1 });
  b.tor(.75, .05, TAU, { p: [0, -.09, 0], r: [PI / 2, 0, 0], c: '#4a2410', mat: 'g' });
  for (let i = 0; i < 9; i++) { const a = PI * .15 + i * PI * .08, L = .05 + (i % 3) * .04; if (Math.abs(Math.cos(a)) < .2) continue; b.cap(.04, L, { p: [Math.cos(a) * .74, -.12 - L / 2, Math.sin(a) * .74], c: '#4a2410', mat: 'g' }); }
  b.cyl(.74, .74, .04, { p: [0, -.06, 0], c: '#3a2214', n: .5 });
  for (let i = 0; i < 26; i++) { const a = i * 2.4, q = .15 + (i % 6) * .11; b.sph(.05, { p: [Math.cos(a) * q, -.03, Math.sin(a) * q], r: [i, i, 0], s: [1.2, .6, 1], c: '#2a1608', n: .4 }); }
  for (let i = 0; i < 8; i++) { const a = PI * .1 + i * PI * .1; b.cap(.025, .08, { p: [Math.cos(a) * .66, -.01, Math.sin(a) * .66], r: [0, 0, (i % 3 - 1) * .4], c: '#6ad040' }); }
  b.puff([[-.26, -.36], [.26, -.36], ...arcPts(.26, 0, .08, 0, PI)], .1, .03, { p: [.3, .2, -.3], r: [0, 0, -.12], c: '#c4c0d4', c2: '#7a7690', ax: 'y', n: .15 });
  for (let i = 0; i < 3; i++) b.box(.26 - i * .06, .03, .02, { p: [.3 + i * .005, .3 - i * .1, -.22], r: [0, 0, -.12], c: '#5a5670' });
  b.sph(.2, { p: [-.46, .16, -.1], s: [1, 1.25, 1], c: '#ffffff', c2: '#e8e0f0', ax: 'y', mat: 'g' }); b.cap(.12, .14, { p: [-.46, -.02, -.1], c: '#ffffff' });
  for (const sd of [-1, 1]) b.sph(.03, { p: [-.46 + sd * .06, .2, .09], c: '#2b1408', mat: 'g' });
  b.tor(.1, .05, PI, { p: [-.12, -.03, .38], c: '#8af04e', mat: 'g' }); b.sph(.06, { p: [-.02, -.02, .38], c: '#ffa23a', mat: 'g' });
}

const MODELS = [
  { n: 'Gusano de gomita', p: 'gusanos de gomita', f: false, act: null, build(b, m) {
    worm(b);
    b.face(m, { x: HEAD[0], y: HEAD[1] - .04, z: .27, sph: .27, cy: HEAD[1], s: .46 });
  } },
  { n: 'Ojo de aceituna', p: 'ojos de aceituna', f: false, act: 'zom_rellenar', build(b, m) {
    eyeball(b);
    b.face(m, { y: -.34, z: .82, sph: .82, cy: 0, s: .6 });
  } },
  { n: 'Dedo de salchicha', p: 'dedos de salchicha', f: false, act: 'zom_asar', build(b, m) {
    finger(b);
    const [x, y] = fax(-.12); b.face(m, { x, y, z: .35, sph: .36, cy: y, s: .5 });
  } },
  { n: 'Hueso de pan', p: 'huesos de pan', f: false, act: 'zom_hornear', build(b, m) {
    bone(b);
    b.face(m, { y: -.02, z: .3, s: .5 });
  } },
  { n: 'Cerebro de gelatina', p: 'cerebros de gelatina', f: false, act: 'zom_cuajar', build(b, m) {
    brain(b);
    b.face(m, { y: -.22, z: .62, sph: .68, cy: .05, s: .56 });
  } },
  { n: 'Mano de masa', p: 'manos de masa', f: true, act: 'zom_amasar', build(b, m) {
    hand(b);
    b.face(m, { y: -.36, z: .24, s: .58 });
  } },
  { n: 'Sándwich momia', p: 'sándwiches momia', f: false, act: 'zom_vendar', build(b, m) {
    mummy(b);
    b.face(m, { y: -.12, z: .26, s: .56 });
  } },
  { n: 'Calabaza rellena', p: 'calabazas rellenas', f: true, act: 'zom_tallar', build(b, m) {
    pumpkin(b);
    b.face(m, { y: -.18, z: .79, sph: .8, cy: -.12, s: .72, ink: GLOW, cheek: '#ff5a2a' });
  } },
  { n: 'Torta tumba', p: 'tortas tumba', f: true, act: 'zom_enterrar', build(b, m) {
    cake(b);
    b.face(m, { y: -.4, z: .75, s: .6, ink: CREAM });
  } },
  { n: 'Banquete zombi', p: 'banquetes zombi', f: false, act: 'zom_fiesta', build(b, m) {
    b.cyl(.8, .7, .1, { p: [0, -.58, 0], s: [1, 1, .75], c: '#6a3a8a', c2: '#3a1a5a', ax: 'r', mat: 'g' });
    b.tor(.8, .035, TAU, { p: [0, -.53, 0], r: [PI / 2, 0, 0], s: [1, .75, 1], c: '#e8b53a', mat: 'x' });
    for (const sd of [-1, 1]) { b.cyl(.05, .05, .4, { p: [sd * .62, .25, -.35], c: '#f4ecd8', c2: '#c8bca0', ax: 'y' }); b.sph(.07, { p: [sd * .62, .5, -.35], s: [1, 1.6, 1], c: '#ffd84a', c2: '#ff7a1a', ax: 'y', mat: 'g' }); b.cyl(.09, .1, .05, { p: [sd * .62, .04, -.35], c: '#3a3a44', mat: 'x' }); }
    pumpkin(at(b, 0, .12, -.22, .5));
    brain(at(b, -.52, -.24, .02, .4));
    mummy(at(b, .54, -.22, .02, .36));
    finger(at(b, -.18, -.46, .3, .22)); finger(at(b, .3, -.48, .3, .2));
    eyeball(at(b, -.42, -.5, .42, .16)); eyeball(at(b, .08, -.52, .5, .15));
    worm(at(b, .2, -.36, .38, .26));
    b.face(m, { y: .06, z: .18, sph: .4, cy: .06, s: .36, ink: GLOW, cheek: '#ff5a2a' });
  } },
];

// ---------- íconos de acción (radio ~22, t de 0 a 1) ----------
const ICONS = {
  zom_rellenar(c, t) { // el morrón entra en la aceituna, que se vuelve ojo
    c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(0, 6, 13, 0, TAU); c.fill(); c.fillStyle = '#8aaa2a'; c.beginPath(); c.arc(0, 4, 7, 0, TAU); c.fill();
    const k = Math.min(1, (t * 1.6) % 1.4), y = -18 + k * 22; c.fillStyle = '#ee2a2a'; c.beginPath(); c.arc(0, Math.min(y, 4), 3.2, 0, TAU); c.fill();
    c.strokeStyle = '#f2849a'; c.lineWidth = 1; c.beginPath(); c.moveTo(-12, 10); c.lineTo(-8, 8); c.moveTo(11, 0); c.lineTo(8, 2); c.stroke();
  },
  zom_asar(c, t) { // salchicha en un tenedor sobre la fogata
    const f = Math.sin(t * 22) * 1.5; c.fillStyle = '#9a4ad8'; c.beginPath(); c.moveTo(-8, 18); c.quadraticCurveTo(-9, 8, f, 3); c.quadraticCurveTo(9, 8, 8, 18); c.fill();
    c.fillStyle = '#8af04e'; c.beginPath(); c.moveTo(-4, 18); c.quadraticCurveTo(-4, 12, f * .6, 9); c.quadraticCurveTo(4, 12, 4, 18); c.fill();
    c.save(); c.translate(0, -6); c.rotate(-.5 + Math.sin(t * 8) * .15); c.fillStyle = '#e8a27a'; c.beginPath(); c.roundRect(-12, -4, 20, 8, 4); c.fill(); c.fillStyle = '#f6e0bc'; c.beginPath(); c.ellipse(-8, 0, 3, 2.4, 0, 0, TAU); c.fill();
    c.fillStyle = '#a8acb4'; c.fillRect(8, -1, 14, 2); c.restore();
  },
  zom_hornear(c, t) { // hueso de pan que se infla en el horno
    c.fillStyle = '#3a3a44'; c.beginPath(); c.roundRect(-18, -12, 36, 28, 4); c.fill(); c.fillStyle = '#ff8a1a'; c.fillRect(-14, -8, 28, 18);
    const s = 1 + Math.abs(Math.sin(t * 8)) * .18; c.save(); c.translate(0, 2); c.scale(s, s); c.fillStyle = '#f4c47a';
    c.fillRect(-7, -2, 14, 4); for (const [x, y] of [[-8, -3], [-8, 3], [8, -3], [8, 3]]) { c.beginPath(); c.arc(x, y, 3, 0, TAU); c.fill(); } c.restore();
    c.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 2; i++) { const y = -14 - ((t * 20 + i * 6) % 10); c.beginPath(); c.arc(-4 + i * 8, y, 2.2, 0, TAU); c.fill(); }
  },
  zom_cuajar(c, t) { // molde de gelatina que tiembla al desmoldar
    const w = Math.sin(t * 24) * 2.5; c.fillStyle = '#9a6ad8'; c.beginPath(); c.ellipse(0, 15, 18, 4, 0, 0, TAU); c.fill();
    c.fillStyle = '#ff9ab8'; c.beginPath(); c.moveTo(-13, 14); c.quadraticCurveTo(-14 + w, -12, 0, -12); c.quadraticCurveTo(14 + w, -12, 13, 14); c.closePath(); c.fill();
    c.strokeStyle = '#d0406a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(w * .4, -11); c.lineTo(0, 12); for (const d of [-1, 1]) { c.moveTo(d * 4, -6); c.quadraticCurveTo(d * 10, -2, d * 5, 3); c.quadraticCurveTo(d * 10, 7, d * 6, 11); } c.stroke();
    c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(-6 + w * .5, -5, 2.5, 4, .4, 0, TAU); c.fill();
  },
  zom_amasar(c, t) { // uslero que estira la masa verdosa
    const x = Math.sin(t * TAU * 2) * 6; c.fillStyle = '#d4e8a0'; c.beginPath(); c.ellipse(0, 10, 16 + Math.abs(x) * .3, 6, 0, 0, TAU); c.fill();
    c.fillStyle = '#c8945a'; c.beginPath(); c.roundRect(-12 + x, -1, 24, 7, 3.5); c.fill(); c.fillStyle = '#8a5a2c'; c.fillRect(-19 + x, 1, 7, 3); c.fillRect(12 + x, 1, 7, 3);
    c.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 4; i++) { const y = -4 - ((t * 18 + i * 4) % 12); c.beginPath(); c.arc(-9 + i * 6, y, 1.3, 0, TAU); c.fill(); }
  },
  zom_vendar(c, t) { // la venda da vueltas alrededor del sándwich
    c.fillStyle = '#f8e0a8'; c.beginPath(); c.roundRect(-12, -12, 24, 26, 5); c.fill(); c.fillStyle = '#7ad040'; c.fillRect(-13, 1, 26, 2);
    const u = Math.min(1, t * 1.3); c.fillStyle = '#f6f1e2'; for (let i = 0; i < 4; i++) { const k = Math.max(0, Math.min(1, u * 4 - i)); if (k > 0) { c.save(); c.translate(0, -9 + i * 7); c.rotate((i % 2 ? -.12 : .12)); c.fillRect(-14, -2, 28 * k, 4); c.restore(); } }
    c.fillStyle = '#2b1408'; c.beginPath(); c.arc(-4, -2, 1.6, 0, TAU); c.arc(4, -2, 1.6, 0, TAU); c.fill();
  },
  zom_tallar(c, t) { // cuchillo que talla la calabaza y se enciende por dentro
    c.fillStyle = '#ff8a1e'; c.beginPath(); c.ellipse(-3, 6, 15, 12, 0, 0, TAU); c.fill(); c.fillStyle = '#6a8a2a'; c.fillRect(-5, -9, 4, 5);
    const g = .5 + .5 * Math.sin(t * 14); c.fillStyle = `rgba(255,224,102,${.4 + g * .6})`; c.beginPath(); c.moveTo(-10, 2); c.lineTo(-6, -2); c.lineTo(-3, 2); c.moveTo(4, 2); c.lineTo(0, -2); c.lineTo(-3, 2); c.fill(); c.beginPath(); c.ellipse(-3, 10, 7, 3, 0, 0, PI); c.fill();
    const y = -10 + Math.abs(Math.sin(t * PI * 3)) * 6; c.fillStyle = '#d8dce4'; c.beginPath(); c.moveTo(9, y + 6); c.lineTo(12, y - 12); c.lineTo(15, y - 12); c.lineTo(14, y + 6); c.closePath(); c.fill(); c.fillStyle = '#3a2416'; c.fillRect(11.5, y - 20, 5, 9);
  },
  zom_enterrar(c, t) { // pala que echa tierra de galleta sobre la torta
    c.fillStyle = '#6a3a1e'; c.fillRect(-15, 2, 30, 14); c.fillStyle = '#2a1608'; c.fillRect(-15, 0, 30, 4); c.fillStyle = '#c4c0d4'; c.beginPath(); c.roundRect(4, -10, 8, 12, [4, 4, 0, 0]); c.fill();
    const a = -.6 + Math.sin(t * TAU * 2) * .4; c.save(); c.translate(-6, -6); c.rotate(a); c.fillStyle = '#a8acb4'; c.beginPath(); c.ellipse(0, 0, 5, 3.5, 0, 0, TAU); c.fill(); c.fillStyle = '#8a5a2c'; c.fillRect(-1, -16, 2, 14); c.restore();
    c.fillStyle = '#2a1608'; for (let i = 0; i < 4; i++) { const y = -4 + ((t * 30 + i * 3) % 6); c.fillRect(-8 + i * 3, y, 2, 2); }
  },
  zom_fiesta(c, t) { // manito zombi que sale de la tierra y saluda bajo la luna, con murciélagos
    c.fillStyle = '#fff2cc'; c.beginPath(); c.arc(9, -12, 7, 0, TAU); c.fill();
    c.fillStyle = '#2a1a3a'; for (let i = 0; i < 2; i++) { const a = t * TAU + i * PI, x = Math.cos(a) * 14, y = -14 + Math.sin(a * 2) * 3, f = Math.sin(t * 40 + i) * 3; c.beginPath(); c.moveTo(x - 6, y - f); c.lineTo(x, y + 2); c.lineTo(x + 6, y - f); c.lineTo(x, y - 1); c.fill(); }
    const up = Math.min(1, t * 2.5), wv = Math.sin(t * 16) * .35; c.save(); c.translate(-2, 16 - up * 10); c.rotate(wv); c.fillStyle = '#8ac65a';
    c.fillRect(-3, -4, 6, 10); c.beginPath(); c.ellipse(0, -7, 5, 5, 0, 0, TAU); c.fill(); for (let i = 0; i < 4; i++) c.fillRect(-4.5 + i * 2.6, -16 + Math.abs(i - 1.5), 2, 7); c.restore();
    c.fillStyle = '#4a2a1a'; c.beginPath(); c.ellipse(-2, 17, 13, 5, 0, PI, TAU); c.fill();
  },
};

export const RECIPE = { id: 'zombi', name: 'El bodegón zombi', scene: 'zombi', models: MODELS, icons: ICONS };
