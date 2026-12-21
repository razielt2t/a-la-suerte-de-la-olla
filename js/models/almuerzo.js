// El almuerzo en 3D: de la gota de agua a la mesa del almuerzo.
// Cada paso sale de juntar dos del anterior y cocinarlos (act = globito de acción).
// Cada modelo cabe en un círculo de radio 1 y mira a la cámara (+z). build(b, m): m = expresión.
const PI = Math.PI, TAU = PI * 2, CREAM = '#fff3df';
const arcPts = (r, cy, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [Math.cos(a) * r, cy + Math.sin(a) * r]; });
const ring = (r, n = 36) => arcPts(r, 0, 0, TAU, n).slice(0, n);
// Gota con punta arriba (lathe), centrada en p.
function drop(b, o) {
  const { s = 1, p = [0, 0, 0], c, c2, mat = 'g' } = o, pts = [];
  for (let i = 0; i <= 16; i++) { const a = -PI / 2 + i / 16 * PI * .72; pts.push([Math.max(.001, Math.cos(a) * .62 * s), Math.sin(a) * .62 * s]); }
  pts.push([.2 * s, .66 * s], [.001, 1.02 * s]); b.lathe(pts, { p, c, c2, ax: 'y', k: 1.4, mat });
}
// Vapor: bolitas blancas que suben.
function steam(b, x, y, z, s = 1) { for (let k = 0; k < 3; k++) b.sph((.08 - k * .015) * s, { p: [x + Math.sin(k * 2.3 + x * 4) * .06 * s, y + k * .14 * s, z], c: '#ffffff', c2: '#e8e0d4', mat: 'g' }); }
// Puntitos repartidos sobre una tapa circular (azúcar flor, granos...).
function sprinkle(b, n, R, y, z0, r, col, seed = 1, tilt = 0) { for (let i = 0; i < n; i++) { const a = i * 2.39996 + seed, d = Math.sqrt((i + .5) / n) * R; b.sph(r, { p: [Math.cos(a) * d, y + Math.sin(a) * d * tilt, z0 + Math.sin(a) * d], c: col }); } }

// ---- Íconos de acción (radio ~22, t de 0 a 1) ----
const rrp = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const ell = (c, x, y, rx, ry, col, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };
const IC = {
  hervir(c, t) { // olla sobre la llama, con burbujas y vapor
    const f = Math.sin(t * 30) * 1.5; c.fillStyle = '#ff8a2a'; for (const x of [-7, 0, 7]) { c.beginPath(); c.moveTo(x - 4, 18); c.quadraticCurveTo(x, 9 + f, x + 4, 18); c.fill(); }
    c.fillStyle = '#8d939b'; rrp(c, -15, -2, 30, 15, 4); c.fill(); c.fillStyle = '#b5bac2'; c.fillRect(-17, -4, 34, 4); c.fillRect(-20, 0, 4, 3); c.fillRect(16, 0, 4, 3);
    ell(c, 0, -3, 14, 3, '#9fd3f0');
    c.fillStyle = '#ffffff'; for (let i = 0; i < 4; i++) { const p = (t * 2.5 + i * .25) % 1; c.globalAlpha = 1 - p; c.beginPath(); c.arc(-9 + i * 6, -6 - p * 14, 2 + p * 2, 0, TAU); c.fill(); } c.globalAlpha = 1;
  },
  freir(c, t) { // sartén con aceite que chispea y una masa que se dora
    ell(c, 0, 7, 16, 7, '#2e2e34'); c.fillStyle = '#2e2e34'; c.fillRect(14, 4, 10, 4); ell(c, 0, 6, 13, 5, '#e8b040');
    const b = Math.abs(Math.sin(t * 14)) * 2; ell(c, 0, 4 - b, 8, 3.5, t < .5 ? '#f2c66a' : '#d9862a'); ell(c, -2, 3 - b, 4, 1.4, 'rgba(255,255,255,.4)');
    c.fillStyle = '#ffd34d'; for (let i = 0; i < 5; i++) { const p = (t * 3 + i * .2) % 1, x = -12 + i * 6; c.beginPath(); c.arc(x + Math.sin(i) * 3, 2 - p * 16, 1.6, 0, TAU); c.fill(); }
  },
  cortar(c, t) { // tabla, algo que se parte y cuchillo que baja
    c.fillStyle = '#c8924a'; rrp(c, -18, 8, 36, 8, 3); c.fill(); const k = Math.abs(Math.sin(t * 10)), sep = 1 + (1 - k) * 3;
    c.fillStyle = '#e8402a'; c.beginPath(); c.arc(-sep, 6, 9, PI / 2, PI * 1.5); c.fill(); c.beginPath(); c.arc(sep, 6, 9, -PI / 2, PI / 2); c.fill();
    c.fillStyle = '#ffb3a0'; c.fillRect(-sep - 1, -2, 1, 16); c.fillRect(sep, -2, 1, 16);
    const y = -18 + k * 14; c.fillStyle = '#d6dbe0'; c.beginPath(); c.moveTo(-1, y); c.lineTo(1, y + 16); c.lineTo(9, y + 6); c.lineTo(9, y); c.fill(); c.fillStyle = '#6b4423'; rrp(c, 6, y - 10, 5, 11, 2); c.fill();
  },
  envolver(c, t) { // hoja verde que se cierra sobre la masa amarilla
    ell(c, 0, 8, 17, 7, '#7ab840'); ell(c, 0, 5, 9, 5, '#f7d24a');
    const k = (Math.sin(t * 8) + 1) / 2; c.save(); c.translate(-14, 8); c.rotate(-1.2 * (1 - k)); ell(c, 10, -3, 12, 5, '#5c9e2e', -.3); c.restore();
    c.save(); c.translate(14, 8); c.rotate(1.2 * (1 - k)); ell(c, -10, -3, 12, 5, '#8ac64e', .3); c.restore();
    c.strokeStyle = '#e8e2b0'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -3); c.lineTo(0, 14); c.stroke();
  },
  echar(c, t) { // trozos que caen a la olla
    c.fillStyle = '#a8542e'; rrp(c, -15, 2, 30, 14, 5); c.fill(); ell(c, 0, 2, 15, 4, '#e8a23a');
    const cols = ['#4f9a2a', '#f08a1e', '#f3e7c8', '#f7cf2e']; for (let i = 0; i < 4; i++) { const p = (t * 1.6 + i * .25) % 1; c.fillStyle = cols[i]; c.beginPath(); c.arc(-8 + i * 5, -20 + p * 22, 3, 0, TAU); c.fill(); }
  },
  pisar(c, t) { // pisapapas que aplasta el puré
    c.fillStyle = '#a8542e'; rrp(c, -16, 4, 32, 12, 5); c.fill(); const k = Math.abs(Math.sin(t * 9)); ell(c, 0, 4, 15, 4 + k, '#f29a3a');
    const y = -16 + k * 14; c.fillStyle = '#9aa0a8'; c.fillRect(-1.5, y - 10, 3, 12); c.fillStyle = '#6b4423'; rrp(c, -6, y - 14, 12, 5, 2); c.fill();
    c.strokeStyle = '#9aa0a8'; c.lineWidth = 2; c.beginPath(); c.moveTo(-9, y + 2); c.lineTo(9, y + 2); for (let i = -8; i <= 8; i += 4) { c.moveTo(i, y); c.lineTo(i, y + 4); } c.stroke();
  },
  batir(c, t) { // batidor que gira en un bol con espuma
    c.fillStyle = '#c9ccd2'; c.beginPath(); c.moveTo(-16, 2); c.quadraticCurveTo(0, 22, 16, 2); c.fill(); c.fillStyle = '#ffffff'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(-10 + i * 5, 2 - Math.abs(Math.sin(t * 12 + i)) * 3, 4, 0, TAU); c.fill(); }
    const a = Math.sin(t * 18) * .4; c.save(); c.translate(0, -2); c.rotate(a); c.strokeStyle = '#8d939b'; c.lineWidth = 1.6; for (const w of [3, 6]) { c.beginPath(); c.ellipse(0, -6, w, 9, 0, 0, TAU); c.stroke(); } c.fillStyle = '#6b4423'; rrp(c, -2, -24, 4, 10, 2); c.fill(); c.restore();
  },
  exprimir(c, t) { // limón partido que suelta gotas
    c.fillStyle = '#d8d42a'; c.beginPath(); c.arc(0, -2, 14, PI, 0); c.fill(); c.fillStyle = '#f8f090'; c.beginPath(); c.arc(0, -2, 11, PI, 0); c.fill();
    c.strokeStyle = '#fffbd0'; c.lineWidth = 1.5; for (let k = 1; k < 4; k++) { const a = PI + k * PI / 4; c.beginPath(); c.moveTo(0, -2); c.lineTo(Math.cos(a) * 10, -2 + Math.sin(a) * 10); c.stroke(); }
    c.fillStyle = '#f2e24a'; for (let i = 0; i < 3; i++) { const p = (t * 2 + i / 3) % 1; c.beginPath(); c.ellipse(-6 + i * 6, 2 + p * 16, 2, 3, 0, 0, TAU); c.fill(); }
  },
  apilar(c, t) { // capas que caen una sobre otra
    const cols = ['#e9c58a', '#8a4a1a', '#e9c58a', '#8a4a1a', '#e9c58a']; const n = 1 + Math.floor(t * 4.99);
    for (let i = 0; i < n; i++) { const fall = i === n - 1 ? (1 - ((t * 4.99) % 1)) * 10 : 0; c.fillStyle = cols[i]; rrp(c, -15, 12 - i * 5 - fall, 30, i % 2 ? 3 : 5, 2); c.fill(); }
  },
  enrollar(c, t) { // lámina de bizcocho que se enrolla
    const x = -14 + t * 22; c.fillStyle = '#f2d49a'; c.fillRect(x, 8, 16 - x, 5); c.fillStyle = '#8a4a1a'; c.fillRect(x, 7, 16 - x, 1.5);
    const r = 4 + t * 6; ell(c, x, 10 - r + 3, r, r, '#f2d49a'); c.strokeStyle = '#8a4a1a'; c.lineWidth = 1.5; c.beginPath(); for (let a = 0; a < 10; a += .3) c.lineTo(x + Math.cos(a + t * 12) * a / 10 * r, 13 - r + Math.sin(a + t * 12) * a / 10 * r); c.stroke();
  },
  rallar(c, t) { // rallador con una papa que sube y baja
    c.fillStyle = '#b5bac2'; c.beginPath(); c.moveTo(-8, -16); c.lineTo(8, -16); c.lineTo(12, 14); c.lineTo(-12, 14); c.fill(); c.fillStyle = '#6b7078'; for (let i = 0; i < 9; i++) c.fillRect(-6 + (i % 3) * 5, -10 + Math.floor(i / 3) * 8, 3, 2);
    const y = -6 + Math.sin(t * 12) * 7; ell(c, 13, y, 7, 5, '#c9a066'); ell(c, 12, y - 1, 4, 2.5, '#e8cc96');
    c.fillStyle = '#f3e7c8'; for (let i = 0; i < 3; i++) { const p = (t * 3 + i / 3) % 1; c.fillRect(-14 + i * 3, 4 + p * 12, 2, 4); }
  },
  banar(c, t) { // jarro que vierte leche sobre un bizcocho
    c.fillStyle = '#f2d49a'; rrp(c, -15, 6, 30, 10, 3); c.fill(); const k = Math.min(1, t * 1.5); c.fillStyle = '#fffaf0'; rrp(c, -15, 4, 30, 2 + k * 4, 2); c.fill();
    c.save(); c.translate(8, -12); c.rotate(-.5 - Math.sin(t * 6) * .1); c.fillStyle = '#2f6db5'; rrp(c, -6, -7, 12, 14, 3); c.fill(); c.fillStyle = '#fff'; c.fillRect(-6, -7, 12, 3); c.restore();
    c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(1, -14); c.quadraticCurveTo(-3, -6, -2, 4); c.stroke();
  },
};
const ALU = '#c4cad0', ALU2 = '#7e868e';
// olla de aluminio con asas; liq = color del contenido
function olla(b, { y = 0, s = 1, liq = '#8fd0f2', liq2 = '#4a9ad0', c = ALU, c2 = ALU2, mat = 'x' } = {}) {
  b.cyl(.74 * s, .68 * s, .95 * s, { p: [0, y, 0], c, c2, ax: 'y', mat });
  b.tor(.74 * s, .05 * s, TAU, { p: [0, y + .475 * s, 0], r: [PI / 2, 0, 0], c, mat });
  b.cyl(.72 * s, .72 * s, .04 * s, { p: [0, y + .49 * s, 0], c: liq, c2: liq2, ax: 'r', k: 2, mat: 'g' });
  for (const d of [-1, 1]) b.box(.22 * s, .08 * s, .3 * s, { p: [d * .82 * s, y + .3 * s, 0], c: '#2e2e34', mat: 'g' });
}
// pocillo/olla de greda (lathe) con borde
function greda(b, { y = 0, s = 1, h = .8, top = .78, c = '#c2683c', c2 = '#7a3418', rim = '#d07a4a', mat } = {}) {
  b.lathe([[.001, -h / 2], [top * .7, -h / 2], [top * .95, -h * .2], [top, h * .3], [top * .96, h / 2], [top * .88, h / 2], [top * .9, h * .2], [.001, h * .2]].map(([a, c]) => [a * s, c * s]), { p: [0, y, 0], c, c2, ax: 'y', n: .12, mat });
  b.tor(top * .92 * s, .05 * s, TAU, { p: [0, y + h / 2 * s, 0], r: [PI / 2, 0, 0], c: rim, mat });
}
const cubes = (b, n, R, y, z, sz, cols, seed = 0) => { for (let i = 0; i < n; i++) { const a = i * 2.39996 + seed, d = Math.sqrt((i + .5) / n) * R; b.box(sz, sz, sz, { p: [Math.cos(a) * d, y + (i % 3) * .02, z + Math.sin(a) * d], r: [i, i * 1.7, i * .3], c: cols[i % cols.length] }); } };
function huevoDuro(b, { x = 0, y = 0, z = 0, s = 1, rz = 0 } = {}) {
  b.sph(.5 * s, { p: [x, y, z], r: [0, 0, rz], s: [.78, 1, .5], c: '#ffffff', c2: '#e6ddcc', ax: 'r' });
  b.sph(.24 * s, { p: [x + Math.sin(-rz) * .08 * s, y - .08 * s, z + .2 * s], s: [1, 1, .45], c: '#f8c428', c2: '#e89a10', ax: 'r' });
}
function tomate(b, { x = 0, y = 0, z = 0, s = 1 } = {}) {
  b.sph(.5 * s, { p: [x, y, z], s: [1, .86, 1], c: '#e8341e', c2: '#a8180c', ax: 'r', mat: 'g' });
  for (let i = 0; i < 5; i++) { const a = i * TAU / 5; b.sph(.1 * s, { p: [x + Math.cos(a) * .1 * s, y + .42 * s, z + Math.sin(a) * .1 * s], s: [1.6, .3, .6], r: [0, -a, 0], c: '#2f7d32' }); }
}
function pebre(b, { x = 0, y = 0, z = 0, s = 1 } = {}) {
  b.lathe([[.001, -.25], [.4, -.25], [.5, 0], [.52, .2], [.001, .2]].map(([a, c]) => [a * s, c * s]), { p: [x, y, z], c: '#b85a30', c2: '#6e2a10', ax: 'y' });
  b.cyl(.48 * s, .48 * s, .04 * s, { p: [x, y + .2 * s, z], c: '#c8301e' });
  for (let i = 0; i < 18; i++) { const a = i * 2.4, d = Math.sqrt((i + .5) / 18) * .4 * s; b.box(.09 * s, .06 * s, .09 * s, { p: [x + Math.cos(a) * d, y + .23 * s, z + Math.sin(a) * d], r: [0, i, 0], c: ['#f0402a', '#3a8f2a', '#f6f2e2'][i % 3] }); }
}
function presa(b, { x = 0, y = 0, z = 0, s = 1, rz = 0 } = {}) {
  b.sph(.4 * s, { p: [x, y, z], r: [0, 0, rz], s: [1.3, .8, .9], c: '#d09450', c2: '#9a5a22', ax: 'r', mat: 'g' });
  b.cap(.07 * s, .4 * s, { p: [x + Math.cos(rz) * .6 * s, y + Math.sin(rz) * .6 * s, z], r: [0, 0, PI / 2 + rz], c: '#f4ead2' });
}
function choclo(b, { x = 0, y = 0, z = 0, s = 1 } = {}) {
  b.cyl(.3 * s, .3 * s, .24 * s, { p: [x, y, z], c: '#f4c63a', c2: '#c8901a', ax: 'r' });
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12; b.sph(.08 * s, { p: [x + Math.cos(a) * .28 * s, y + .12 * s, z + Math.sin(a) * .28 * s], c: '#ffd84a' }); }
  b.cyl(.12 * s, .12 * s, .26 * s, { p: [x, y, z], c: '#f2e2a8' });
}

export const ALMUERZO3D = [
  { n: 'Gota de agua', p: 'gotas de agua', f: true, act: null, build(b, m) {
    drop(b, { p: [0, -.16, 0], c: '#62bdf0', c2: '#1f6cc0' });
    b.sph(.14, { p: [-.24, .2, .38], s: [.8, 1.3, .4], c: '#ffffff', mat: 'g' });
    b.face(m, { y: -.26, z: .6, sph: .62, cy: -.16, s: .72 });
  } },
  { n: 'Olla con agua', p: 'ollas con agua', f: true, act: 'juntar', build(b, m) {
    olla(b, { y: -.14, c: '#e0392a', c2: '#8a1a10', mat: 'g', liq: '#7cc8f4', liq2: '#3a8ad0' }); // olla enlozada roja
    for (let i = 0; i < 3; i++) b.sph(.08, { p: [-.3 + i * .3, .33, .1 - i * .1], s: [1, .5, 1], c: '#c8eaff', mat: 'g' });
    b.face(m, { y: -.2, z: .72, sph: .72, cy: -.2, s: .8 });
  } },
  { n: 'Caldo', p: 'caldos', f: false, act: 'hervir', build(b, m) {
    olla(b, { y: -.12, c: '#2f62c0', c2: '#163470', mat: 'g', liq: '#f8c830', liq2: '#d89010' }); // olla enlozada azul
    b.cap(.09, .5, { p: [.2, .42, -.15], r: [.3, 0, -.7], c: '#f4ead2' }); b.sph(.13, { p: [.42, .62, -.2], c: '#f4ead2' });
    for (const [x, z] of [[-.4, .1], [-.1, .25], [.2, .3]]) b.cyl(.1, .1, .04, { p: [x, .3, z], c: '#f07a1c' });
    steam(b, -.3, .46, -.1, 1.4); steam(b, .05, .5, -.2, 1.2);
    b.face(m, { y: -.22, z: .72, sph: .72, cy: -.22, s: .8 });
  } },
  { n: 'Porotos granados', p: 'porotos granados', f: false, act: 'echar', build(b, m) {
    greda(b, { y: -.22, h: .9, top: .8, c: '#3f9a4a', c2: '#1e5a26', rim: '#5ab45e', mat: 'g' }); // pocillo verde vidriado
    b.sph(.7, { p: [0, .2, 0], s: [1, .32, 1], c: '#f6c632', c2: '#d8961a', ax: 'r' }); // zapallo amarillo
    for (let i = 0; i < 26; i++) { const a = i * 2.39996, d = Math.sqrt((i + .5) / 26) * .62; b.sph(.08, { p: [Math.cos(a) * d, .3 - d * .12, Math.sin(a) * d], r: [0, i, 0], s: [1.4, .8, .9], c: '#f6ebcf', c2: '#d8c08a', ax: 'r' }); }
    cubes(b, 6, .5, .32, 0, .2, ['#f2861c', '#e8761a'], 1);
    for (const [x, z, a] of [[-.3, .2, .4], [.25, -.2, -.6], [.05, .45, 1.2], [-.45, -.15, 2.1], [.42, .18, .9], [-.05, -.4, -1.3], [.3, .5, 2.6]]) b.sph(.16, { p: [x, .4, z], r: [0, a, 0], s: [1.3, .2, .6], c: '#3aa030', c2: '#1f6a1c', ax: 'r', mat: 'g' }); // albahaca
    b.face(m, { y: -.3, z: .8, sph: .8, cy: -.3, s: .8, ink: CREAM });
  } },
  { n: 'Charquicán', p: 'charquicanes', f: false, act: 'pisar', build(b, m) {
    b.sph(.92, { p: [0, -.32, 0], s: [1, .62, .92], c: '#f7861e', c2: '#d0560a', ax: 'r', n: .18 });
    for (let i = 0; i < 16; i++) { const a = i * 2.4, d = .35 + (i % 4) * .12; b.sph(.065, { p: [Math.cos(a) * d, -.32 + .52 * Math.sqrt(Math.max(0, 1 - (d / .92) ** 2)) + .02, Math.sin(a) * d * .92], c: i % 3 ? '#4f9a22' : '#ffd84a' }); }
    b.puff(ring(.5, 20).map(([x, y], i) => [x * (1 + .12 * Math.sin(i * 2.7)), y * (1 + .12 * Math.sin(i * 2.7))]), .04, .04, { p: [0, .26, 0], r: [-PI / 2, 0, 0], c: '#ffffff', c2: '#f2e8d4', ax: 'r' });
    b.sph(.2, { p: [.06, .32, -.05], s: [1, .6, 1], c: '#ffb020', c2: '#f08a10', ax: 'r', mat: 'g' });
    b.face(m, { y: -.34, z: .82, sph: .84, cy: -.34, s: .82 });
  } },
  { n: 'Guatita', p: 'guatitas', f: true, act: 'cortar', build(b, m) {
    b.lathe([[.001, -.3], [.7, -.3], [.92, -.05], [.96, .18], [.86, .18], [.8, -.05], [.001, -.05]], { p: [0, -.2, 0], s: [1, 1, .9], c: '#2a9a96', c2: '#105a58', ax: 'y', n: .12, mat: 'g' }); // fuente turquesa
    b.sph(.86, { p: [0, -.08, 0], s: [1, .2, .82], c: '#f0b040', c2: '#c07818', ax: 'r', mat: 'g' }); // salsa amarilla
    for (let i = 0; i < 11; i++) { const a = i * 2.4, d = Math.sqrt((i + .5) / 11) * .58; b.cap(.07, .26, { p: [Math.cos(a) * d, .1, Math.sin(a) * d * .82], r: [PI / 2, 0, a * 1.3], s: [1, 1, .7], c: '#f7ead0', c2: '#d8c098', ax: 'y' }); }
    for (let i = 0; i < 8; i++) { const a = i * 2.4 + 1, d = .3 + (i % 3) * .15; b.sph(.05, { p: [Math.cos(a) * d, .14, Math.sin(a) * d * .8], c: i % 2 ? '#4f9a22' : '#ff9a1a' }); }
    b.face(m, { y: -.3, z: .86, s: .78, ink: CREAM });
  } },
  { n: 'Carbonada', p: 'carbonadas', f: true, act: 'echar', build(b, m) {
    olla(b, { y: -.16, c: '#8a3f8f', c2: '#40164a', mat: 'g', liq: '#f0a830', liq2: '#c0701a' }); // olla enlozada morada
    cubes(b, 14, .56, .3, 0, .17, ['#f3e0a6', '#f27a1c', '#6a2e14'], 2);
    for (let i = 0; i < 10; i++) { const a = i * 2.4, d = Math.sqrt((i + .5) / 10) * .55; b.sph(.035, { p: [Math.cos(a) * d, .36, Math.sin(a) * d], c: '#3c9a2c' }); }
    steam(b, -.35, .48, -.2, 1.2);
    b.face(m, { y: -.26, z: .72, sph: .72, cy: -.26, s: .8, ink: CREAM });
  } },
  { n: 'Cazuela', p: 'cazuelas', f: true, act: 'hervir', build(b, m) {
    greda(b, { y: -.4, h: .66, top: .92 });
    b.cyl(.84, .84, .04, { p: [0, -.12, 0], c: '#f8cc30', c2: '#dc9a10', ax: 'r', mat: 'g' });
    presa(b, { x: -.28, y: .02, z: -.15, s: .8, rz: .5 });
    choclo(b, { x: .34, y: .02, z: -.1, s: .9 });
    b.sph(.2, { p: [.38, -.05, .38], s: [1, .8, 1], c: '#ecd49a', c2: '#c8a860', ax: 'r' });
    b.box(.34, .2, .22, { p: [-.3, -.04, .4], r: [0, .5, 0], c: '#f2861c' }); b.box(.34, .04, .22, { p: [-.3, .07, .4], r: [0, .5, 0], c: '#5a7a2a' });
    for (let i = 0; i < 9; i++) { const a = i * 2.4, d = .2 + (i % 3) * .2; b.sph(.05, { p: [Math.cos(a) * d, -.08, Math.sin(a) * d], s: [1.5, .4, 1], c: '#2f8a2a' }); }
    steam(b, 0, .3, -.4, 1.3);
    b.face(m, { y: -.48, z: .92, sph: .92, cy: -.48, s: .7, ink: CREAM });
  } },
  { n: 'Bandeja del almuerzo', p: 'bandejas del almuerzo', f: true, act: 'servir', build(b, m) {
    b.box(1.9, .1, 1.1, { p: [0, -.62, 0], r: [.35, 0, 0], c: '#5aa84e', c2: '#2e6a2a', ax: 'z' }); // bandeja verde
    pebre(b, { x: -.55, y: -.3, z: -.2, s: .6 });
    for (const [x, z] of [[.4, -.2], [.66, -.05]]) tomate(b, { x, y: -.24, z, s: .55 });
    huevoDuro(b, { x: -.08, y: -.3, z: .2, s: .6, rz: .25 }); huevoDuro(b, { x: .34, y: -.36, z: .34, s: .6, rz: -.2 });
    b.face(m, { x: -.08, y: -.3, z: .38, s: .42 });
  } },
  { n: 'Mesa del almuerzo', p: 'mesas del almuerzo', f: true, act: 'fiesta', build(b, m) {
    b.box(1.85, .09, 1.0, { p: [0, -.06, 0], c: '#f6f1e6', c2: '#e2d8c4', ax: 'z' });
    b.box(1.85, .48, .04, { p: [0, -.32, .5], c: '#e8402a', c2: '#b8281a', ax: 'y' });
    for (let i = 0; i < 9; i++) b.box(.1, .48, .045, { p: [-.8 + i * .2, -.32, .505], c: '#ffffff' });
    for (const x of [-.78, .78]) b.box(.1, .36, .1, { p: [x, -.78, .4], c: '#8a5a2c' });
    b.cyl(.36, .32, .42, { p: [-.5, .2, -.15], c: '#c2683c', c2: '#7a3418', ax: 'y' }); b.cyl(.33, .33, .03, { p: [-.5, .41, -.15], c: '#f6c84a', mat: 'g' }); steam(b, -.5, .5, -.15, 1.1);
    pebre(b, { x: .02, y: .1, z: .2, s: .42 });
    tomate(b, { x: .42, y: .16, z: .25, s: .3 }); huevoDuro(b, { x: .1, y: .1, z: -.2, s: .36, rz: .3 });
    b.lathe([[.001, 0], [.16, 0], [.2, .2], [.12, .4], [.12, .5], [.001, .5]], { p: [.6, -.02, -.15], c: '#7a1a2a', c2: '#3a0a12', ax: 'y', mat: 'g' });
    b.face(m, { y: -.3, z: .53, s: .8 });
  } },
];

export const RECIPE = { id: 'almuerzo', name: 'El almuerzo', scene: 'almuerzo', models: ALMUERZO3D, icons: { hervir: IC.hervir, echar: IC.echar, pisar: IC.pisar, cortar: IC.cortar } };
