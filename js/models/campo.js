// El choclo en 3D: del grano de choclo a la mesa del campo.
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
const CORN = '#ffd23a', CORN2 = '#e89a10', HUSK = '#d2dc96', HUSK2 = '#96a656';
const kernel = (b, x, y, z, s, r = [0, 0, 0], c = CORN, c2 = CORN2) => b.sph(s, { p: [x, y, z], r, s: [1, .9, .75], c, c2, ax: 'r', mat: 'g' });
// choclo morado (granos morados) y choclo rojo (granos rojos): variedades del campo
const MORADO = '#8a3aa8', MORADO2 = '#4a1a66', ROJO = '#d8382a', ROJO2 = '#8a1a14';
// mazorca de pie con granos en hileras
function mazorca(b, { x = 0, y = 0, z = 0, s = 1, rz = 0, bare = 0, c = CORN, c2 = CORN2 } = {}) {
  b.cap(.32 * s, .9 * s, { p: [x, y, z], r: [0, 0, rz], c: '#f2e2a8', c2: '#d8c080', ax: 'y' });
  for (let row = 0; row < 9; row++) for (let k = 0; k < 10; k++) {
    if (row / 9 < bare) continue; const a = k * TAU / 10 + row * .3, ly = -.45 + row * .11, rr = .32 * Math.min(1, 1.25 - Math.abs(ly) * .6);
    const lx = Math.cos(a) * rr * s, lz = Math.sin(a) * rr * s, py = ly * s; kernel(b, x + lx * Math.cos(rz) - py * Math.sin(rz), y + lx * Math.sin(rz) + py * Math.cos(rz), z + lz, .085 * s, undefined, c, c2);
  }
}
function humita(b, { x = 0, y = 0, z = 0, s = 1, rz = 0 } = {}) {
  const pts = [[-.78, -.42], [.78, -.42], [.86, -.3], [.86, .3], [.78, .42], [-.78, .42], [-.86, .3], [-.86, -.3]].map(([a, c]) => [(a * Math.cos(rz) - c * Math.sin(rz)) * s + x, (a * Math.sin(rz) + c * Math.cos(rz)) * s + y]);
  b.puff(pts, .3 * s, .16 * s, { p: [0, 0, z], c: HUSK, c2: HUSK2, ax: 'r', k: 1.5, n: .1 });
  for (const d of [-.3, -.1, .1, .3]) b.box(1.5 * s, .025 * s, .02 * s, { p: [x - Math.sin(rz) * d * s, y + Math.cos(rz) * d * s, z + .32 * s], r: [0, 0, rz], c: '#8ab050' });
  for (const d of [-.5, .5]) { b.box(.1 * s, .98 * s, .04 * s, { p: [x + Math.cos(rz) * d * s, y + Math.sin(rz) * d * s, z + .33 * s], r: [0, 0, rz], c: '#f0ecc0' }); b.tor(.43 * s, .04 * s, TAU, { p: [x + Math.cos(rz) * d * s, y + Math.sin(rz) * d * s, z], r: [0, PI / 2, rz], s: [1, 1.15, .75], c: '#f0ecc0' }); }
  b.sph(.18 * s, { p: [x - Math.cos(rz) * .86 * s, y - Math.sin(rz) * .86 * s, z + .05 * s], s: [.5, 1, 1], c: CORN, mat: 'g' });
}
function pastel(b, { x = 0, y = 0, z = 0, s = 1 } = {}) { // paila de greda con el pastel tostado
  b.lathe([[.001, -.36], [.66, -.36], [.86, -.1], [.9, .2], [.8, .2], [.001, .1]].map(([a, c]) => [a * s, c * s]), { p: [x, y, z], c: '#b4502c', c2: '#6a2410', ax: 'y', n: .12 });
  b.sph(.8 * s, { p: [x, y + .16 * s, z], s: [1, .22, 1], c: '#e0a03c', c2: '#9a5218', ax: 'r', k: .8, n: .3, mat: 'g' });
  for (let i = 0; i < 12; i++) { const a = i * 2.4, d = Math.sqrt((i + .5) / 12) * .6 * s; b.sph(.08 * s, { p: [x + Math.cos(a) * d, y + .3 * s, z + Math.sin(a) * d], s: [1.3, .3, 1], c: '#8a4410', mat: 'g' }); }
}
function ensalada(b, { x = 0, y = 0, z = 0, s = 1 } = {}) {
  for (let i = 0; i < 5; i++) { const a = i * TAU / 5, px = x + Math.cos(a) * .3 * s, pz = z + Math.sin(a) * .3 * s; b.cyl(.22 * s, .22 * s, .06 * s, { p: [px, y + (i % 2) * .03 * s, pz], r: [.2, 0, 0], c: '#e8341e', c2: '#ff8a70', ax: 'r' }); }
  for (let i = 0; i < 4; i++) b.tor(.14 * s, .03 * s, TAU, { p: [x + (i - 1.5) * .16 * s, y + .08 * s, z], r: [PI / 2 - .2, 0, 0], c: '#ffffff' });
  for (let i = 0; i < 6; i++) b.sph(.03 * s, { p: [x + Math.cos(i * 2.4) * .25 * s, y + .1 * s, z + Math.sin(i * 2.4) * .25 * s], c: '#2f8a2a' });
}

export const CAMPO3D = [
  { n: 'Grano de choclo', p: 'granos de choclo', f: false, act: null, build(b, m) {
    b.puff([...arcPts(.72, .2, 0, PI, 16), [-.72, .05], [-.5, -.45], [-.16, -.84], [.16, -.84], [.5, -.45], [.72, .05]], .46, .3, { c: CORN, c2: CORN2, ax: 'r', k: 1.6, mat: 'g' });
    b.sph(.24, { p: [0, -.6, .42], s: [1.1, 1, .4], c: '#fff8d8', c2: '#f4e2a0', ax: 'y' });
    b.sph(.14, { p: [-.3, .55, .5], s: [1.3, .7, .4], c: '#fff6c8', mat: 'g' });
    b.face(m, { y: .08, z: .6, s: .95 });
  } },
  { n: 'Choclo', p: 'choclos', f: false, act: 'crecer', build(b, m) {
    for (const d of [-1, 1]) { b.sph(.5, { p: [d * .42, -.32, -.12], r: [0, 0, d * .5], s: [.42, 1.25, .3], c: HUSK, c2: HUSK2, ax: 'y' }); }
    b.sph(.5, { p: [0, -.38, -.28], s: [.6, 1.1, .3], c: '#7ab840', c2: '#4a7a24', ax: 'y' });
    mazorca(b, { y: .04, s: 1.02, c: '#fbe27a', c2: '#d8a83a' });
    for (let i = 0; i < 6; i++) b.cyl(.02, .02, .3, { p: [-.1 + i * .04, .86, 0], r: [0, 0, -.5 + i * .2], c: '#a8743a' });
    b.face(m, { y: -.06, z: .41, sph: .41, cy: -.06, s: .66 });
  } },
  { n: 'Choclo desgranado', p: 'choclos desgranados', f: false, act: 'cortar', build(b, m) {
    b.sph(.9, { p: [0, -.38, 0], s: [1, .55, .85], c: ROJO, c2: ROJO2, ax: 'r' });
    for (let i = 0; i < 46; i++) { const a = i * 2.39996, d = Math.sqrt((i + .5) / 46) * .82, h = .5 * Math.sqrt(Math.max(0, 1 - (d / .9) ** 2)); kernel(b, Math.cos(a) * d, -.38 + h, Math.sin(a) * d * .85, .1, [i, i * .7, 0]); }
    b.cap(.16, .9, { p: [.05, .3, -.25], r: [0, .3, PI / 2 - .25], c: '#f2e2a8', c2: '#d8c080', ax: 'y' });
    for (let i = 0; i < 5; i++) kernel(b, -.3 + i * .15, .4 + i * .04, -.08, .09);
    b.face(m, { y: -.3, z: .78, sph: .8, cy: -.3, s: .82 });
  } },
  { n: 'Pasta de choclo', p: 'pastas de choclo', f: true, act: 'moler', build(b, m) {
    b.box(1.8, .3, 1.0, { p: [0, -.56, 0], c: '#9a9aa2', c2: '#62626a', ax: 'y', n: .25 });
    b.sph(.82, { p: [0, -.36, .04], s: [1, .58, .62], c: '#f8e08a', c2: '#d8b048', ax: 'r', n: .08, mat: 'g' }); // pasta de choclo
    for (const [x, z, a] of [[-.42, .18, .5], [.38, .12, -.7]]) b.sph(.16, { p: [x, .06, z], r: [0, a, .3], s: [1.4, .25, .6], c: '#2f8a2a', mat: 'g' });
    b.cyl(.15, .15, 1.2, { p: [0, .26, -.3], r: [0, 0, PI / 2 - .1], c: '#a8a8b0', c2: '#6a6a72', ax: 'y', n: .2 });
    b.face(m, { y: -.36, z: .55, sph: .58, cy: -.4, s: .78 });
  } },
  { n: 'Humita', p: 'humitas', f: true, act: 'envolver', build(b, m) {
    humita(b, { y: -.02 }); b.face(m, { y: -.06, z: .5, s: .8 });
  } },
  { n: 'Olla de humitas', p: 'ollas de humitas', f: true, act: 'hervir', build(b, m) {
    b.cyl(.76, .7, .9, { p: [0, -.38, 0], c: '#2f6fc0', c2: '#1a3f80', ax: 'y', mat: 'g' }); b.tor(.76, .05, TAU, { p: [0, .07, 0], r: [PI / 2, 0, 0], c: '#eef2f6', mat: 'g' }); // olla enlozada azul
    for (const d of [-1, 1]) b.box(.22, .08, .3, { p: [d * .84, -.04, 0], c: '#2e2e34', mat: 'g' });
    humita(b, { x: -.28, y: .26, z: -.12, s: .42, rz: 1.2 }); humita(b, { x: .26, y: .28, z: -.05, s: .42, rz: 1.9 }); humita(b, { x: 0, y: .2, z: .2, s: .4, rz: 1.55 });
    steam(b, -.5, .4, -.2, 1.3); steam(b, .55, .42, -.2, 1.2);
    b.face(m, { y: -.42, z: .74, sph: .74, cy: -.42, s: .74 });
  } },
  { n: 'Pastel de choclo', p: 'pasteles de choclo', f: false, act: 'hornear', build(b, m) {
    pastel(b, { y: -.12, s: 1.05 }); steam(b, -.2, .32, -.3, 1.2); steam(b, .25, .3, -.2, 1);
    b.face(m, { y: -.3, z: .88, sph: .9, cy: -.3, s: .76, ink: CREAM });
  } },
  { n: 'Horno de barro', p: 'hornos de barro', f: false, act: 'juntar', build(b, m) {
    b.box(1.9, .26, 1.1, { p: [0, -.74, 0], c: '#b8b0a0', c2: '#7a7468', ax: 'y', n: .2 });
    b.sph(.86, { p: [0, -.6, 0], s: [1.05, 1.1, .95], c: '#c8432c', c2: '#7a1e12', ax: 'y', n: .15 });
    b.cyl(.1, .12, .3, { p: [.3, .38, -.2], c: '#9a2e1c' });
    b.puff(arcPts(.42, -.1, 0, PI, 16), .3, .04, { p: [0, -.52, .78], c: '#1e0c06' });
    b.sph(.22, { p: [0, -.44, .82], s: [1.2, .7, .3], c: '#ff8a2a', mat: 'g' }); b.sph(.12, { p: [0, -.42, .86], s: [1, .9, .3], c: '#ffd34d', mat: 'g' });
    pastel(b, { x: -.5, y: -.48, z: .72, s: .26 }); pastel(b, { x: .52, y: -.48, z: .72, s: .26 });
    b.face(m, { y: .05, z: .84, sph: .9, cy: -.1, s: .7 });
  } },
  { n: 'Pastel con ensalada', p: 'pasteles con ensalada', f: false, act: 'servir', build(b, m) {
    b.box(1.9, .12, 1.0, { p: [0, -.62, 0], r: [.3, 0, 0], c: '#3a9a56', c2: '#1f6a38', ax: 'z', n: .15 }); // paño a cuadros verde
    for (let i = 0; i < 6; i++) b.box(.07, .125, 1.0, { p: [-.8 + i * .32, -.62, 0], r: [.3, 0, 0], c: '#2a6ab8' });
    for (const d of [-.3, 0, .3]) b.box(1.9, .125, .07, { p: [0, -.62 - d * Math.sin(.3), d * Math.cos(.3)], r: [.3, 0, 0], c: '#2a6ab8' });
    pastel(b, { x: -.32, y: -.3, z: .05, s: .62 });
    ensalada(b, { x: .55, y: -.42, z: .05, s: .7 });
    b.face(m, { x: -.32, y: -.4, z: .58, sph: .58, cy: -.4, s: .52, ink: CREAM });
  } },
  { n: 'Mesa del campo', p: 'mesas del campo', f: true, act: 'fiesta', build(b, m) {
    b.box(1.85, .09, 1.0, { p: [0, -.06, 0], c: '#ffffff', c2: '#e6dfd2', ax: 'z' });
    b.box(1.85, .48, .04, { p: [0, -.32, .5], c: '#d63a2e', c2: '#9a2218', ax: 'y' }); // faldón rojo con listas blancas
    for (let i = 0; i < 9; i++) b.box(.04, .48, .045, { p: [-.8 + i * .2, -.32, .505], c: '#ffffff' });
    for (const x of [-.78, .78]) b.box(.1, .36, .1, { p: [x, -.78, .4], c: '#8a5a2c' });
    pastel(b, { x: -.5, y: .14, z: -.1, s: .4 });
    humita(b, { x: .05, y: .12, z: .22, s: .28, rz: .2 }); humita(b, { x: .22, y: .14, z: -.05, s: .26, rz: -.3 });
    ensalada(b, { x: .6, y: .04, z: .2, s: .35 });
    mazorca(b, { x: .62, y: .4, z: -.25, s: .3, rz: -.3 });
    b.cyl(.012, .012, .55, { p: [-.2, .48, -.3], c: '#8a5a2c' });
    b.box(.3, .1, .01, { p: [-.04, .68, -.3], c: '#ffffff' }); b.box(.3, .1, .01, { p: [-.04, .58, -.3], c: '#d52b1e' }); b.box(.1, .1, .012, { p: [-.14, .68, -.295], c: '#0039a6' });
    b.face(m, { y: -.3, z: .53, s: .8, ink: CREAM });
  } },
];

export const RECIPE = { id: 'campo', name: 'El choclo', scene: 'almuerzo', models: CAMPO3D, icons: { cortar: IC.cortar, envolver: IC.envolver, hervir: IC.hervir } };
