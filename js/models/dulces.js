// Los dulces en 3D: del huevo a la mesa de dulces chilenos.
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
const MPINK = '#f7a6c2', MPINK2 = '#d0608c', CHOCO = '#6e3a1a', CHOCO2 = '#3a1a08';
const MANJAR = '#9a5420', MANJAR2 = '#5e2c0c', MER = '#ffffff', MER2 = '#ece4d6', CUSTARD = '#f8d88a', CUSTARD2 = '#e0a848';
// merengue: copo con estrías y punta tostada
function merengue(b, { x = 0, y = 0, z = 0, s = 1 } = {}) {
  b.sph(.8 * s, { p: [x, y - .3 * s, z], s: [1, .4, 1], c: MPINK, c2: MPINK2, ax: 'y', mat: 'g' });
  for (const [h, R, r] of [[-.3, .62, .24], [-.02, .44, .21], [.22, .26, .17]]) for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + h * 3; b.sph(r * s, { p: [x + Math.cos(a) * R * s, y + h * s, z + Math.sin(a) * R * s], s: [1, 1.15, 1], c: MPINK, c2: MPINK2, ax: 'y', mat: 'g' }); }
  b.sph(.2 * s, { p: [x, y + .4 * s, z], c: MPINK, mat: 'g' }); b.cap(.08 * s, .18 * s, { p: [x + .04 * s, y + .6 * s, z], r: [0, 0, -.4], c: '#fbc4d6', c2: '#e07898', ax: 'y', mat: 'g' });
}
function picaron(b, { x = 0, y = 0, z = 0, s = 1, r = [PI / 2 - .4, 0, 0] } = {}) { b.tor(.6 * s, .3 * s, TAU, { p: [x, y, z], r, c: '#d27a28', c2: '#7a3410', ax: 'r', mat: 'g' }); }
function calzon(b, { x = 0, y = 0, z = 0, s = 1, rz = 0 } = {}) {
  b.cap(.14 * s, .9 * s, { p: [x, y, z], r: [0, 0, PI / 2 + rz], s: [1, 1, .6], c: '#eab052', c2: '#a8601e', ax: 'x' });
  b.tor(.2 * s, .1 * s, TAU, { p: [x + .05 * s, y + .1 * s, z + .05 * s], r: [.5, 0, rz], c: '#f2c064', mat: 'g' });
  for (let i = 0; i < 6; i++) b.sph(.03 * s, { p: [x - .4 * s + i * .16 * s, y + .12 * s, z + .1 * s], c: '#fff' });
}
function chilenito(b, { x = 0, y = 0, z = 0, s = 1 } = {}) {
  b.cyl(.8 * s, .78 * s, .14 * s, { p: [x, y - .4 * s, z], c: '#eab866', c2: '#b8782e', ax: 'r' });
  b.cyl(.8 * s, .8 * s, .12 * s, { p: [x, y - .28 * s, z], c: MANJAR, mat: 'g' });
  b.cyl(.78 * s, .78 * s, .12 * s, { p: [x, y - .17 * s, z], c: '#eab866', c2: '#b8782e', ax: 'r' });
  b.sph(.8 * s, { p: [x, y - .12 * s, z], s: [1, .8, 1], c: CHOCO, c2: CHOCO2, ax: 'y', k: 2, mat: 'g' });
}
function moteHuesillo(b, { x = 0, y = 0, z = 0, s = 1 } = {}) {
  b.lathe([[.001, -.6], [.3, -.6], [.36, -.5], [.42, .55], [.001, .55]].map(([a, c]) => [a * s, c * s]), { p: [x, y, z], c: '#e8a04a', c2: '#b0601a', ax: 'y', mat: 'g' });
  for (let i = 0; i < 12; i++) b.sph(.07 * s, { p: [x + Math.cos(i * 2.4) * .22 * s, y - .44 * s + (i % 3) * .07 * s, z + Math.sin(i * 2.4) * .22 * s + .1 * s], c: '#f6e6bc' });
  b.sph(.18 * s, { p: [x, y + .1 * s, z + .26 * s], s: [1, .85, .6], c: '#c8701e', c2: '#8a4010', ax: 'r', n: .4, mat: 'g' });
  b.cyl(.03 * s, .03 * s, .7 * s, { p: [x + .15 * s, y + .6 * s, z], r: [0, 0, -.25], c: '#c0c6cc', mat: 'x' });
}
function arrozLeche(b, { x = 0, y = 0, z = 0, s = 1 } = {}) {
  b.lathe([[.001, -.2], [.32, -.2], [.46, 0], [.5, .16], [.001, .1]].map(([a, c]) => [a * s, c * s]), { p: [x, y, z], c: '#ffffff', c2: '#d8dce4', ax: 'y', mat: 'g' });
  b.cyl(.46 * s, .46 * s, .03 * s, { p: [x, y + .14 * s, z], c: '#fbf1d8' });
  for (let i = 0; i < 10; i++) b.sph(.025 * s, { p: [x + Math.cos(i * 2.4) * .3 * s, y + .16 * s, z + Math.sin(i * 2.4) * .3 * s], c: '#9a5a22' });
  b.cyl(.04 * s, .04 * s, .6 * s, { p: [x + .1 * s, y + .2 * s, z], r: [0, .3, 1.3], c: '#7a3a14' });
}

export const DULCES3D = [
  { n: 'Huevo', p: 'huevos', f: false, act: null, build(b, m) {
    b.sph(1, { p: [0, -.02, 0], s: [.76, .96, .74], c: '#fff8ec', c2: '#d8bc94', ax: 'r', k: 1.6, mat: 'g' });
    b.sph(.12, { p: [-.28, .4, .52], s: [.8, 1.3, .4], c: '#fff6e8', mat: 'g' });
    b.face(m, { y: -.14, z: .72, sph: .74, cy: -.14, s: .82 });
  } },
  { n: 'Merengue', p: 'merengues', f: false, act: 'batir', build(b, m) {
    b.lathe([[0, -.8], [.78, -.8], [.86, -.66], [.74, -.3], [.48, .12], [.22, .5], [.06, .78], [0, .86]], { c: '#fff0f4', c2: '#f7a6c2', ax: 'y', mat: 'g' });
    for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + PI / 8; b.cap(.13, 1.15, { p: [Math.cos(a) * .48, -.12, Math.sin(a) * .48], r: [0, -a, .55], c: '#fff4f8', c2: '#f4a0bc', ax: 'y', mat: 'g' }); }
    b.cyl(.8, .84, .1, { p: [0, -.8, 0], c: '#e8b070', c2: '#b87838', mat: 'm' });
    b.face(m, { y: -.42, z: .74, s: .7 });
  } },
  { n: 'Leche nevada', p: 'leches nevadas', f: true, act: 'hervir', build(b, m) {
    b.lathe([[.001, -.72], [.36, -.72], [.4, -.62], [.2, -.5], [.24, -.36], [.66, -.2], [.84, .3], [.86, .36], [.8, .34], [.001, .28]], { p: [0, -.02, 0], c: '#4f86d4', c2: '#23508e', ax: 'y', mat: 'g' });
    b.cyl(.8, .8, .04, { p: [0, .3, 0], c: CUSTARD, c2: CUSTARD2, ax: 'r', mat: 'g' });
    for (const [x, z, r] of [[-.3, -.1, .28], [.28, -.2, .24], [.05, .32, .26]]) b.sph(r, { p: [x, .34, z], s: [1, .55, 1], c: MER, c2: MER2, ax: 'y', mat: 'g' });
    for (let i = 0; i < 10; i++) b.sph(.025, { p: [Math.cos(i * 2.4) * .5, .42, Math.sin(i * 2.4) * .5], c: '#8a4a1a' });
    b.cyl(.6, .3, .3, { p: [0, -.08, 0], c: CUSTARD, c2: CUSTARD2, ax: 'y' });
    b.face(m, { y: -.02, z: .74, sph: .78, cy: 0, s: .72 });
  } },
  { n: 'Leche asada', p: 'leches asadas', f: true, act: 'hornear', build(b, m) {
    b.cyl(.66, .86, .9, { p: [0, -.22, 0], c: '#d8862e', c2: '#8e4612', ax: 'y', mat: 'g' });
    b.tor(.84, .08, TAU, { p: [0, -.64, 0], r: [PI / 2, 0, 0], c: '#9a4a10', mat: 'g' });
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .3; b.cap(.05, .14, { p: [Math.cos(a) * .82, -.56, Math.sin(a) * .82], c: '#a8561a', mat: 'g' }); }
    b.cyl(.66, .66, .04, { p: [0, .23, 0], c: '#a85618', c2: '#6a2c08', ax: 'r', n: .4 });
    for (let i = 0; i < 9; i++) { const a = i * 2.4, d = Math.sqrt((i + .5) / 9) * .5; b.sph(.1, { p: [Math.cos(a) * d, .25, Math.sin(a) * d], s: [1.3, .25, 1], c: '#6e3410', mat: 'g' }); }
    b.face(m, { y: -.26, z: .79, s: .82 });
  } },
  { n: 'Pie de limón', p: 'pies de limón', f: false, act: 'exprimir', build(b, m) {
    b.cyl(.92, .86, .3, { p: [0, -.6, 0], c: '#e8a858', c2: '#a8682a', ax: 'y' });
    for (let i = 0; i < 18; i++) { const a = i * TAU / 18; b.sph(.1, { p: [Math.cos(a) * .9, -.44, Math.sin(a) * .9], c: '#eeb468' }); }
    b.cyl(.84, .84, .12, { p: [0, -.4, 0], c: '#f6e04a', c2: '#d8b81a', ax: 'r', mat: 'g' });
    b.sph(.82, { p: [0, -.34, 0], s: [1, .62, 1], c: '#fbe46a', c2: '#d8a822', ax: 'y', k: 4, mat: 'g' });
    for (let i = 0; i < 7; i++) { const a = i * TAU / 7; b.sph(.12, { p: [Math.cos(a) * .48, .02, Math.sin(a) * .48], s: [1, 1.2, 1], c: '#fff09a', c2: '#d89a20', ax: 'y', k: 3, mat: 'g' }); }
    b.cyl(.22, .22, .04, { p: [0, .2, 0], r: [.3, 0, .4], c: '#f6e04a', c2: '#c8c020', ax: 'r' });
    b.face(m, { y: -.28, z: .76, sph: .8, cy: -.3, s: .8 });
  } },
  { n: 'Chilenito', p: 'chilenitos', f: false, act: 'rellenar', build(b, m) {
    chilenito(b, { y: .02, s: 1.08 }); b.face(m, { y: -.12, z: .86, sph: .86, cy: -.14, s: .8 });
  } },
  { n: 'Torta tres leches', p: 'tortas tres leches', f: true, act: 'banar', build(b, m) {
    b.box(1.5, .7, 1.1, { p: [0, -.3, 0], c: '#fbeed8', c2: '#e8c890', ax: 'y' });
    b.box(1.6, .06, 1.2, { p: [0, -.66, 0], c: '#f2c23a', mat: 'g' });
    b.box(1.52, .2, 1.12, { p: [0, .14, 0], c: '#ffffff', c2: '#f0e8dc', ax: 'y' });
    for (let i = 0; i < 8; i++) { const x = -.6 + (i % 4) * .4, z = i < 4 ? -.3 : .3; b.sph(.12, { p: [x, .3, z], s: [1, .9, 1], c: MER, mat: 'g' }); b.sph(.07, { p: [x, .42, z], c: '#d81e3a', mat: 'g' }); }
    for (let i = 0; i < 12; i++) b.sph(.022, { p: [-.66 + i * .12, .25, .12 * Math.sin(i)], c: '#9a5a22' });
    b.face(m, { y: -.3, z: .56, s: .9 });
  } },
  { n: 'Torta de panqueque', p: 'tortas de panqueque', f: true, act: 'apilar', build(b, m) {
    const pts = [[0, 0], ...arcPts(.84, 0, .42, TAU - .42, 44)]; let y = -.56;
    for (let i = 0; i < 15; i++) { const pan = i % 2 === 0, d = pan ? .035 : .02, bv = .012; y += (d + bv * 2) / 2; b.puff(pts, d, bv, { p: [0, y, 0], r: [-PI / 2, 0, 0], c: pan ? '#e8a448' : (i % 4 === 1 ? MANJAR : '#f08a1e'), c2: pan ? '#a8641e' : MANJAR2, ax: 'r', mat: pan ? 'm' : 'g' }); y += (d + bv * 2) / 2; }
    b.puff(pts, .04, .03, { p: [0, y + .04, 0], r: [-PI / 2, 0, 0], c: '#f07414', c2: '#b84a08', ax: 'r', mat: 'g' });
    for (const a of [1.2, 2.4, 3.6, 4.8]) b.cyl(.14, .14, .04, { p: [Math.cos(a) * .5, y + .1, -Math.sin(a) * .5], r: [.2, 0, 0], c: '#ffa030', c2: '#e86a10', ax: 'r', mat: 'g' });
    b.face(m, { x: -.12, y: -.08, z: .87, sph: .88, cy: -.08, s: .76 });
  } },
  { n: 'Bandeja de dulces', p: 'bandejas de dulces', f: true, act: 'servir', build(b, m) {
    b.box(1.9, .1, 1.1, { p: [0, -.62, 0], r: [.35, 0, 0], c: '#3aa47c', c2: '#1c6a4e', ax: 'z', mat: 'g' });
    picaron(b, { x: -.55, y: -.3, z: -.2, s: .36 }); picaron(b, { x: -.3, y: -.18, z: -.36, s: .32 });
    calzon(b, { x: .5, y: -.38, z: .2, s: .48, rz: -.3 });
    for (let i = 0; i < 3; i++) { b.cap(.08, .5, { p: [.35 + i * .1, -.22, -.25 + i * .06], r: [0, 0, PI / 2 + .2], c: '#ecc278', c2: '#b8843a', ax: 'x', mat: 'g' }); b.sph(.07, { p: [.08 + i * .1, -.27, -.25 + i * .06], c: MANJAR, mat: 'g' }); }
    b.sph(.3, { p: [-.48, -.46, .26], s: [1, .4, 1], c: '#7a3212', c2: '#4a1a08', ax: 'r', mat: 'g' });
    b.box(.4, .22, .22, { p: [.1, -.36, -.1], c: '#c88a4a' }); b.box(.4, .05, .22, { p: [.1, -.24, -.1], c: '#f4ead2' });
    chilenito(b, { x: .02, y: -.1, z: .26, s: .4 });
    b.face(m, { x: .02, y: -.18, z: .58, sph: .34, cy: -.16, s: .38 });
  } },
  { n: 'Mesa de dulces', p: 'mesas de dulces', f: true, act: 'fiesta', build(b, m) {
    b.box(1.85, .09, 1.0, { p: [0, -.06, 0], c: '#3c6cc4', c2: '#24468a', ax: 'z' });
    b.box(1.85, .48, .04, { p: [0, -.32, .5], c: '#d8303c', c2: '#981a24', ax: 'y' });
    for (let i = 0; i < 14; i++) b.sph(.07, { p: [-.85 + i * .13, -.55, .51], s: [1, 1, .4], c: '#ffffff' });
    for (const x of [-.78, .78]) b.box(.1, .36, .1, { p: [x, -.78, .4], c: '#8a5a2c' });
    b.cyl(.42, .42, .36, { p: [-.25, .16, -.18], c: '#f6dca0', c2: '#d8a058', ax: 'y' }); b.cyl(.44, .44, .08, { p: [-.25, .36, -.18], c: '#ffffff', mat: 'g' });
    for (let i = 0; i < 3; i++) { b.cyl(.025, .025, .22, { p: [-.4 + i * .15, .5, -.18], c: ['#e8402a', '#2f6db5', '#f2c23a'][i] }); b.sph(.035, { p: [-.4 + i * .15, .64, -.18], s: [1, 1.6, 1], c: '#ffd34d', mat: 'g' }); }
    moteHuesillo(b, { x: .55, y: .26, z: -.12, s: .4 });
    arrozLeche(b, { x: .3, y: .06, z: .24, s: .45 });
    chilenito(b, { x: -.62, y: .1, z: .25, s: .22 });
    b.face(m, { y: -.3, z: .53, s: .8 });
  } },
];

export const RECIPE = { id: 'dulces', name: 'Los dulces', scene: 'dulces', models: DULCES3D, icons: { batir: IC.batir, hervir: IC.hervir, exprimir: IC.exprimir, banar: IC.banar, apilar: IC.apilar } };
