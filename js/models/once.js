// La once en 3D: de la gota de leche a la mesa de la once.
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
const MANJAR = '#9a5420', MANJAR2 = '#5e2c0c', COOKIE = '#5e3018', COOKIE2 = '#2a1208';
// alfajor de pie, mirando a la cámara: dos galletas con manjar al medio
function alfajor(b, { x = 0, y = 0, z = 0, s = 1 } = {}) {
  for (const d of [-1, 1]) b.cyl(.86 * s, .86 * s, .26 * s, { p: [x, y, z + d * .23 * s], r: [PI / 2, 0, 0], c: COOKIE, c2: COOKIE2, ax: 'r', k: 2 });
  b.cyl(.8 * s, .8 * s, .22 * s, { p: [x, y, z], r: [PI / 2, 0, 0], c: MANJAR, c2: MANJAR2, mat: 'g' }); b.tor(.8 * s, .11 * s, TAU, { p: [x, y, z], c: MANJAR, c2: MANJAR2, ax: 'r', mat: 'g' });
  for (let i = 0; i < 16; i++) { const a = i * 2.4, d = Math.sqrt((i + .5) / 16) * .68 * s; b.sph(.035 * s, { p: [x + Math.cos(a) * d, y + Math.sin(a) * d, z + .37 * s], c: '#ffffff' }); }
}
function berlin(b, { x = 0, y = 0, z = 0, s = 1 } = {}) {
  b.sph(.9 * s, { p: [x, y, z], s: [1, .84, .96], c: '#f4bc32', c2: '#b8741a', ax: 'r', k: 1.6 });
  b.tor(.86 * s, .09 * s, TAU, { p: [x, y - .05 * s, z], r: [PI / 2, 0, 0], s: [1, 1, 1.1], c: '#fbe08a' });
  b.sph(.26 * s, { p: [x + .72 * s, y + .12 * s, z + .38 * s], s: [1, .8, .8], c: '#cc2040', c2: '#7a0a1e', mat: 'g' });
  for (let i = 0; i < 26; i++) { const a = i * 2.4, d = Math.sqrt((i + .5) / 26) * .62 * s, px = Math.cos(a) * d, pz = Math.sin(a) * d; b.sph(.032 * s, { p: [x + px, y + .755 * s * Math.sqrt(Math.max(0, 1 - (d / (.9 * s)) ** 2)) + .01, z + pz], c: '#ffffff' }); }
}
function marraqueta(b, { x = 0, y = 0, z = 0, s = 1, palta = false } = {}) {
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.sph(.34 * s, { p: [x + dx * .3 * s, y, z + dz * .2 * s], s: [1, .7, .8], c: '#f0bd6a', c2: '#b8742e', ax: 'y' });
  if (palta) for (const dx of [-1, 1]) { b.sph(.28 * s, { p: [x + dx * .3 * s, y + .16 * s, z + .2 * s], s: [1, .35, .8], c: '#9ccc4a', n: .25 }); }
}
function kuchen(b, { x = 0, y = 0, z = 0, s = 1 } = {}) {
  b.cyl(.9 * s, .86 * s, .3 * s, { p: [x, y, z], c: '#e8b060', c2: '#b07028', ax: 'y' }); b.tor(.86 * s, .08 * s, TAU, { p: [x, y + .15 * s, z], r: [PI / 2, 0, 0], c: '#f0c478' });
  b.cyl(.78 * s, .78 * s, .05 * s, { p: [x, y + .15 * s, z], c: '#a3183a', mat: 'g' });
  for (let i = 0; i < 14; i++) { const a = i * 2.4, d = Math.sqrt((i + .5) / 14) * .64 * s; b.sph(.11 * s, { p: [x + Math.cos(a) * d, y + .2 * s, z + Math.sin(a) * d], c: '#c4203f', c2: '#7a0a22', ax: 'y', mat: 'g' }); }
}
function picaron(b, { x = 0, y = 0, z = 0, s = 1, r = [PI / 2 - .4, 0, 0] } = {}) { b.tor(.6 * s, .3 * s, TAU, { p: [x, y, z], r, c: '#d27a28', c2: '#8a3e10', ax: 'r', mat: 'g' }); }
function calzon(b, { x = 0, y = 0, z = 0, s = 1, rz = 0 } = {}) {
  b.cap(.14 * s, .9 * s, { p: [x, y, z], r: [0, 0, PI / 2 + rz], s: [1, 1, .6], c: '#eab052', c2: '#a8601e', ax: 'x' });
  b.tor(.2 * s, .1 * s, TAU, { p: [x + .05 * s, y + .1 * s, z + .05 * s], r: [.5, 0, rz], c: '#f2c064', mat: 'g' });
  for (let i = 0; i < 6; i++) b.sph(.03 * s, { p: [x - .4 * s + i * .16 * s, y + .12 * s, z + .1 * s], c: '#fff' });
}
function tetera(b, { x = 0, y = 0, z = 0, s = 1 } = {}) {
  b.lathe([[.001, -.4], [.3, -.4], [.42, -.2], [.44, .05], [.34, .25], [.16, .32], [.001, .34]].map(([a, c]) => [a * s, c * s]), { p: [x, y, z], c: '#2f6db5', c2: '#1d4a8a', ax: 'r', mat: 'g' });
  b.sph(.08 * s, { p: [x, y + .38 * s, z], c: '#222' }); b.cap(.06 * s, .4 * s, { p: [x + .48 * s, y + .08 * s, z], r: [0, 0, -.9], c: '#2f6db5', mat: 'g' });
  b.tor(.18 * s, .045 * s, PI * 1.2, { p: [x - .44 * s, y + .02 * s, z], r: [0, 0, PI * .4], c: '#222' });
}

export const ONCE3D = [
  { n: 'Gota de leche', p: 'gotas de leche', f: true, act: null, build(b, m) {
    drop(b, { p: [0, -.16, 0], c: '#ffffff', c2: '#c8d4e4' });
    b.sph(.14, { p: [-.24, .2, .38], s: [.8, 1.3, .4], c: '#ffffff', mat: 'g' });
    b.face(m, { y: -.26, z: .6, sph: .62, cy: -.16, s: .72, cheek: '#ffb0b0' });
  } },
  { n: 'Taza de leche', p: 'tazas de leche', f: true, act: 'juntar', build(b, m) {
    b.lathe([[.001, -.62], [.46, -.62], [.56, -.5], [.66, 0], [.68, .5], [.6, .5], [.58, 0], [.5, -.48], [.001, -.5]], { c: '#2f6db5', c2: '#1d4a8a', ax: 'y', mat: 'g' });
    b.tor(.66, .04, TAU, { p: [0, .5, 0], r: [PI / 2, 0, 0], c: '#ffffff', mat: 'g' });
    b.cyl(.6, .6, .04, { p: [0, .42, 0], c: '#ffffff', c2: '#ece6dc', ax: 'r' });
    b.tor(.2, .07, PI * 1.3, { p: [.7, .02, 0], r: [0, 0, -PI * .65], c: '#2f6db5', mat: 'g' });
    steam(b, -.15, .62, 0, 1.2); steam(b, .18, .66, -.1, 1);
    b.face(m, { y: -.06, z: .66, sph: .66, cy: -.06, s: .8, ink: CREAM });
  } },
  { n: 'Leche condensada', p: 'leches condensadas', f: true, act: 'hervir', build(b, m) {
    b.cyl(.6, .6, 1.1, { p: [0, -.05, 0], c: '#2f9a5a', c2: '#1a6236', ax: 'r' });
    b.cyl(.605, .605, .36, { p: [0, -.08, 0], c: '#f6cf44', c2: '#cc9a1c', ax: 'r' });
    for (const y of [-.62, .5]) b.cyl(.63, .63, .08, { p: [0, y, 0], c: '#c8ced4', c2: '#8a9098', ax: 'r', mat: 'x' });
    b.cyl(.55, .55, .04, { p: [0, .54, 0], c: '#fbf3df', c2: '#efe2c2', ax: 'r' });
    b.cyl(.4, .4, .03, { p: [.1, .78, -.4], r: [-1.25, 0, .15], c: '#d4dade', c2: '#8a9098', ax: 'r', mat: 'x' });
    b.cap(.08, .32, { p: [-.34, .32, .55], c: '#fffaf0', mat: 'g' }); b.sph(.1, { p: [-.34, .1, .57], c: '#fffaf0', mat: 'g' });
    b.face(m, { y: -.1, z: .6, sph: .6, cy: -.1, s: .72 });
  } },
  { n: 'Manjar', p: 'manjares', f: false, act: 'hervir', build(b, m) {
    b.lathe([[.001, -.7], [.5, -.7], [.62, -.6], [.66, -.2], [.64, .3], [.54, .44], [.5, .52], [.001, .52]], { p: [0, -.04, 0], c: MANJAR, c2: MANJAR2, ax: 'r', mat: 'g' });
    b.cyl(.665, .665, .5, { p: [0, -.24, 0], c: '#d63a2c', c2: '#8a1e12', ax: 'r' }); b.cyl(.67, .67, .05, { p: [0, -.02, 0], c: '#fff3df' }); b.cyl(.67, .67, .05, { p: [0, -.46, 0], c: '#fff3df' });
    b.tor(.5, .06, TAU, { p: [0, .5, 0], r: [PI / 2, 0, 0], c: '#e8eef2', mat: 'g' });
    for (const [y, R, r] of [[.56, .36, .14], [.7, .2, .12]]) b.tor(R, r, TAU, { p: [0, y, 0], r: [PI / 2, 0, 0], c: '#a8602a', c2: MANJAR2, ax: 'y', mat: 'g' });
    b.sph(.12, { p: [0, .8, 0], c: '#a8602a', mat: 'g' });
    b.cyl(.04, .04, .7, { p: [.36, .78, -.1], r: [0, 0, -.5], c: '#c0c6cc', mat: 'x' }); b.sph(.12, { p: [.2, .5, -.05], s: [1, .5, 1.3], c: '#c0c6cc', mat: 'x' });
    b.face(m, { y: -.26, z: .67, sph: .67, cy: -.26, s: .72 });
  } },
  { n: 'Alfajor', p: 'alfajores', f: false, act: 'rellenar', build(b, m) {
    alfajor(b, {}); b.face(m, { y: -.06, z: .4, s: .92 });
  } },
  { n: 'Berlín', p: 'berlines', f: false, act: 'freir', build(b, m) {
    berlin(b, {}); b.face(m, { y: -.12, z: .82, sph: .86, cy: -.1, s: .86 });
  } },
  { n: 'Brazo de reina', p: 'brazos de reina', f: false, act: 'enrollar', build(b, m) {
    b.cyl(.5, .5, 1.5, { r: [0, 0, PI / 2], c: '#f2c070', c2: '#b8782a', ax: 'y', mat: 'm' });
    b.cyl(.47, .47, .02, { p: [.755, 0, 0], r: [0, 0, PI / 2], c: '#f2cf8a' });
    for (let i = 0; i < 44; i++) { const a = i * .42, rr = .05 + i * .0095; b.sph(.045, { p: [.76, Math.sin(a) * rr, Math.cos(a) * rr], c: MANJAR, mat: 'g' }); }
    for (let i = 0; i < 30; i++) { const x = -.68 + (i % 10) * .15, a = -.6 + Math.floor(i / 10) * .6 + (i % 2) * .1; b.sph(.03, { p: [x, Math.cos(a) * .5 + .01, Math.sin(a) * .5], c: '#ffffff' }); }
    b.face(m, { y: -.06, z: .51, s: .74 });
  } },
  { n: 'Torta mil hojas', p: 'tortas mil hojas', f: true, act: 'apilar', build(b, m) {
    const pts = [[0, 0], ...arcPts(.84, 0, .42, TAU - .42, 44)];
    let y = -.5;
    for (let i = 0; i < 9; i++) { const hoj = i % 2 === 0, d = hoj ? .07 : .035, bv = hoj ? .03 : .014; y += (d + bv * 2) / 2; b.puff(pts, d, bv, { p: [0, y, 0], r: [-PI / 2, 0, 0], c: hoj ? '#eab868' : '#ec8a26', c2: hoj ? '#b8783a' : '#ad5214', ax: 'r', mat: hoj ? 'm' : 'g' }); y += (d + bv * 2) / 2; }
    b.puff(pts, .02, .02, { p: [0, y + .02, 0], r: [-PI / 2, 0, 0], c: '#ec8a26', c2: '#c0621a', mat: 'g' });
    for (let i = 0; i < 26; i++) { const a = .5 + i * 2.4 % (TAU - 1), d = Math.sqrt((i + .5) / 26) * .7; b.sph(.05, { p: [Math.cos(a) * d, y + .07, -Math.sin(a) * d], s: [1, .6, 1], c: '#f6d47a', n: .3 }); }
    for (const a of [1.6, 2.8, 4.2, 5.4]) b.sph(.09, { p: [Math.cos(a) * .55, y + .1, -Math.sin(a) * .55], s: [1, .7, 1.2], c: '#8a5a2a', n: .4 });
    b.face(m, { x: -.12, y: -.06, z: .86, sph: .88, cy: -.06, s: .78 });
  } },
  { n: 'Bandeja de la once', p: 'bandejas de la once', f: true, act: 'servir', build(b, m) {
    b.box(1.9, .1, 1.1, { p: [0, -.62, 0], r: [.35, 0, 0], c: '#2a9c98', c2: '#14605c', ax: 'z' });
    b.box(1.94, .16, .06, { p: [0, -.6, .53], r: [.35, 0, 0], c: '#1e7a76' }); b.box(1.94, .16, .06, { p: [0, -.24, -.5], r: [.35, 0, 0], c: '#1e7a76' });
    kuchen(b, { x: -.5, y: -.36, z: -.2, s: .45 });
    picaron(b, { x: .52, y: -.32, z: -.18, s: .4 }); picaron(b, { x: .6, y: -.14, z: -.3, s: .36 });
    calzon(b, { x: -.55, y: -.5, z: .3, s: .5, rz: .3 });
    berlin(b, { x: .1, y: -.18, z: .18, s: .52 });
    b.face(m, { x: .1, y: -.24, z: .66, sph: .45, cy: -.2, s: .5 });
  } },
  { n: 'Mesa de la once', p: 'mesas de la once', f: true, act: 'fiesta', build(b, m) {
    b.box(1.85, .09, 1.0, { p: [0, -.06, 0], c: '#d0363c', c2: '#901c24', ax: 'z' });
    b.box(1.85, .46, .04, { p: [0, -.31, .5], c: '#d0363c', c2: '#901c24', ax: 'y' });
    for (let i = 0; i < 14; i++) b.sph(.07, { p: [-.85 + i * .13, -.55, .51], s: [1, 1, .4], c: '#f6efe0' });
    for (const x of [-.78, .78]) b.box(.1, .36, .1, { p: [x, -.78, .4], c: '#8a5a2c' });
    tetera(b, { x: -.55, y: .36, z: -.15, s: .8 });
    b.lathe([[.001, 0], [.12, 0], [.16, .18], [.17, .2], [.001, .16]], { p: [.15, -.01, -.25], c: '#f2c230', mat: 'g' });
    marraqueta(b, { x: -.05, y: .1, z: .18, s: .5, palta: true });
    alfajor(b, { x: .62, y: .2, z: .2, s: .2 });
    b.box(.5, .3, .4, { p: [.55, .14, -.2], c: '#ecc88c', c2: '#c8944e', ax: 'y' }); b.box(.5, .04, .4, { p: [.55, .31, -.2], c: MANJAR, mat: 'g' });
    b.face(m, { y: -.3, z: .53, s: .8 });
  } },
];

export const RECIPE = { id: 'once', name: 'La once', scene: 'once', models: ONCE3D, icons: { hervir: IC.hervir, freir: IC.freir, enrollar: IC.enrollar, apilar: IC.apilar } };
