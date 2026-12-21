// El sur (Chiloé) en 3D: de la papa al curanto en hoyo.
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
const PAPA = '#8a3e9e', PAPA2 = '#3e1650', MIL = '#ecbc68', MIL2 = '#a8682a', NALCA = '#3f8a2a', NALCA2 = '#1e5a16';
function papa(b, { x = 0, y = 0, z = 0, s = 1 } = {}) {
  b.sph(.5 * s, { p: [x, y, z], s: [1, .78, .82], c: PAPA, c2: PAPA2, ax: 'r', k: 1.5, n: .3 });
  for (const [dx, dy] of [[-.3, .2], [.34, .16], [.32, -.18]]) b.sph(.035 * s, { p: [x + dx * s, y + dy * s, z + .3 * s], c: '#f0d24a' });
}
function milcao(b, { x = 0, y = 0, z = 0, s = 1 } = {}) {
  b.cyl(.86 * s, .86 * s, .3 * s, { p: [x, y, z], r: [PI / 2, 0, 0], c: MIL, c2: MIL2, ax: 'r', k: 3, n: .25 });
  for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + (i % 2) * .2, d = .5 + (i % 3) * .1; if (i % 3 === 0) b.sph(.06 * s, { p: [x + Math.cos(a) * d * s, y + Math.sin(a) * d * s, z + .16 * s], s: [1.3, .9, .4], c: '#c8843a', c2: '#a06228', ax: 'r', mat: 'g' }); }
}
function chapalele(b, { x = 0, y = 0, z = 0, s = 1, fork = true } = {}) {
  const pts = [...arcPts(.9 * s, -.3 * s, PI, 0, 28), [.8 * s, -.42 * s], [-.8 * s, -.42 * s]].map(([a, c]) => [a + x, c + y]);
  b.puff(pts, .26 * s, .16 * s, { p: [0, 0, z], c: '#f4e2bc', c2: '#c8a470', ax: 'r', k: 2, mat: 'm' });   // chapalele hervido
  if (fork) for (let i = 0; i <= 10; i++) { const a = PI * .94 - i / 10 * PI * .88; for (const k of [-1, 0, 1]) b.box(.02 * s, .14 * s, .02 * s, { p: [x + Math.cos(a + k * .03) * .74 * s, y - .3 * s + Math.sin(a + k * .03) * .74 * s, z + .29 * s], r: [0, 0, a - PI / 2], c: '#5a2a08' }); }
}
function sopaipilla(b, { x = 0, y = 0, z = 0, s = 1 } = {}) {
  b.cyl(.86 * s, .86 * s, .22 * s, { p: [x, y, z], r: [PI / 2, 0, 0], c: '#ff8c1a', c2: '#c8500a', ax: 'r', k: 2.5, mat: 'g' });
  b.tor(.86 * s, .1 * s, TAU, { p: [x, y, z], c: '#e8680e', mat: 'g' });
  for (const [dx, dy] of [[-.32, .3], [.32, .3], [0, -.42]]) b.sph(.06 * s, { p: [x + dx * s, y + dy * s, z + .11 * s], s: [1, 1, .4], c: '#8a4a10' });
}
function rescoldo(b, { x = 0, y = 0, z = 0, s = 1 } = {}) {
  b.sph(.9 * s, { p: [x, y, z], s: [1, .9, .5], c: '#e2c48e', c2: '#8a6438', ax: 'r', k: 1.2, n: .3 });
  for (const [dx, dy, r] of [[-.4, .35, .24], [.35, -.3, .2], [.5, .38, .16], [-.25, -.45, .18]]) b.sph(r * s, { p: [x + dx * s, y + dy * s, z + .36 * s], s: [1.2, .9, .3], c: '#e6e2da', c2: '#aaa6a0', ax: 'r' });
  for (let i = 0; i < 9; i++) { const a = i * 2.4, q = .2 + (i % 4) * .14; if (i % 2) b.sph(.11 * s, { p: [x + Math.cos(a) * q * s, y + Math.sin(a) * q * s, z + .4 * s], s: [1.6, 1, .25], c: '#b8b0a4', c2: '#8a8278', ax: 'r' }); }
}
function chorito(b, { x = 0, y = 0, z = 0, s = 1, ry = 0 } = {}) {
  for (const d of [-1, 1]) b.sph(.4 * s, { p: [x + d * .16 * s * Math.cos(ry), y, z - d * .16 * s * Math.sin(ry)], r: [0, ry + d * .5, 0], s: [.5, 1, .18], c: '#1e1c2a', c2: '#3c3a54', ax: 'r', mat: 'g' });
  b.sph(.24 * s, { p: [x, y, z + .04 * s], r: [0, ry, 0], s: [.7, 1.2, .5], c: '#f08236', c2: '#c85a1a', ax: 'r', mat: 'g' });
}
function almeja(b, { x = 0, y = 0, z = 0, s = 1 } = {}) {
  b.sph(.36 * s, { p: [x, y, z], s: [1.1, .8, .45], c: '#e8dcc0', c2: '#b8a47e', ax: 'y', k: 2 });
  for (let i = 0; i < 5; i++) b.box(.02 * s, .5 * s, .02 * s, { p: [x + (i - 2) * .14 * s, y, z + .16 * s], r: [0, 0, (i - 2) * .25], c: '#b8a47e' });
}
function longaniza(b, { x = 0, y = 0, z = 0, s = 1, rz = 0 } = {}) { b.cap(.14 * s, .7 * s, { p: [x, y, z], r: [0, 0, PI / 2 + rz], c: '#b03a22', c2: '#6e1a0e', ax: 'x', mat: 'g' }); }
function hoja(b, { x = 0, y = 0, z = 0, s = 1, rz = 0, rx = 0 } = {}) {
  const pts = []; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, rr = (.8 + .14 * Math.cos(a * 5)) * s; pts.push([Math.cos(a) * rr, Math.sin(a) * rr * .8]); }
  b.puff(pts, .02 * s, .03 * s, { p: [x, y, z], r: [rx, 0, rz], c: NALCA, c2: NALCA2, ax: 'r', n: .15 });
  for (let k = 0; k < 5; k++) { const a = k * TAU / 5 + .3; b.box(.7 * s, .02 * s, .02 * s, { p: [x + Math.cos(a + rz) * .35 * s, y + Math.sin(a + rz) * .28 * s * Math.cos(rx), z + .05 * s - Math.sin(a) * .28 * s * Math.sin(rx)], r: [rx, 0, a + rz], c: '#8ac066' }); }
}

export const SUR3D = [
  { n: 'Papa', p: 'papas', f: true, act: null, build(b, m) {
    papa(b, { s: 1.9 }); b.face(m, { y: -.06, z: .78, sph: .78, cy: -.06, s: .86, ink: CREAM });
  } },
  { n: 'Papa rallada', p: 'papas ralladas', f: true, act: 'rallar', build(b, m) {
    b.sph(.92, { p: [0, -.38, 0], s: [1, .6, .86], c: '#f7cc2a', c2: '#c8901a', ax: 'r' });
    for (let i = 0; i < 40; i++) { const a = i * 2.39996, d = Math.sqrt((i + .5) / 40) * .8, h = .55 * Math.sqrt(Math.max(0, 1 - (d / .92) ** 2)); b.cap(.035, .22, { p: [Math.cos(a) * d, -.38 + h, Math.sin(a) * d * .86], r: [i * .7, i * 1.3, i * .4], c: i % 3 ? '#ffd83a' : '#e8a81e' }); }
    papa(b, { x: .48, y: .28, z: -.25, s: .7 });
    b.face(m, { y: -.32, z: .78, sph: .8, cy: -.36, s: .8 });
  } },
  { n: 'Milcao', p: 'milcaos', f: false, act: 'amasar', build(b, m) {
    milcao(b, { s: 1.08 }); b.face(m, { y: -.04, z: .34, s: .92 });
  } },
  { n: 'Chapalele', p: 'chapaleles', f: false, act: 'hervir', build(b, m) {
    chapalele(b, { y: .1, s: 1.06 }); b.face(m, { y: -.06, z: .3, s: .9 });
  } },
  { n: 'Tortilla de rescoldo', p: 'tortillas de rescoldo', f: true, act: 'hornear', build(b, m) {
    rescoldo(b, { s: 1.06 }); b.face(m, { y: -.06, z: .5, sph: .9, cy: -.06, s: .84, ink: CREAM });
  } },
  { n: 'Sopaipilla', p: 'sopaipillas', f: true, act: 'freir', build(b, m) {
    sopaipilla(b, { s: 1.08 }); b.face(m, { y: -.02, z: .13, s: .92 });
  } },
  { n: 'Canasto chilote', p: 'canastos chilotes', f: false, act: 'juntar', build(b, m) {
    b.lathe([[.001, -.85], [.72, -.85], [.88, -.55], [.95, -.2], [.9, -.18], [.001, -.18]], { c: '#2f78c8', c2: '#163c78', ax: 'y', n: .45 });
    for (const h of [-.7, -.5, -.3]) b.tor(.82 + (h + .85) * .18, .035, TAU, { p: [0, h, 0], r: [PI / 2, 0, 0], c: h === -.5 ? '#d8302a' : '#f2c62e' });
    b.tor(.93, .07, TAU, { p: [0, -.18, 0], r: [PI / 2, 0, 0], c: '#d8302a' });
    rescoldo(b, { x: -.4, y: .12, z: -.2, s: .42 }); milcao(b, { x: .4, y: .1, z: -.2, s: .4 });
    chapalele(b, { x: -.12, y: .02, z: .25, s: .4, fork: false }); sopaipilla(b, { x: .42, y: -.02, z: .3, s: .34 });
    b.face(m, { y: -.55, z: .9, sph: .9, cy: -.5, s: .7 });
  } },
  { n: 'Atado de nalca', p: 'atados de nalca', f: false, act: 'envolver', build(b, m) {
    b.sph(.86, { p: [0, -.08, 0], s: [1, .82, .82], c: NALCA, c2: NALCA2, ax: 'r', n: .12 });
    for (const [rz, x, y] of [[.4, -.3, .3], [-.5, .32, .32], [2.6, -.1, -.4]]) hoja(b, { x, y, z: .4, s: .62, rz, rx: -.3 });
    chorito(b, { x: .1, y: .7, z: -.05, s: .55 }); longaniza(b, { x: -.42, y: .62, z: -.1, s: .7, rz: .5 });
    b.cap(.05, 1.6, { p: [0, -.05, .1], r: [0, 0, PI / 2], s: [1, 1, 1], c: '#c8b070' }); b.tor(.84, .05, TAU, { p: [0, -.08, 0], r: [0, PI / 2, 0], s: [1, .82, .82], c: '#c8b070' });
    b.face(m, { y: -.16, z: .74, sph: .72, cy: -.16, s: .76, ink: CREAM });
  } },
  { n: 'Curanto en olla', p: 'curantos en olla', f: false, act: 'hervir', build(b, m) {
    b.cyl(.8, .74, .9, { p: [0, -.42, 0], c: '#d0322a', c2: '#781410', ax: 'y', mat: 'g' }); b.tor(.8, .06, TAU, { p: [0, .03, 0], r: [PI / 2, 0, 0], c: '#f0f0ec', mat: 'g' });
    for (const d of [-1, 1]) b.box(.2, .08, .3, { p: [d * .9, -.06, 0], c: '#2a2a30', mat: 'g' });
    for (const [x, z, ry] of [[-.4, -.1, .4], [.35, -.25, -.4], [.05, .25, 0]]) chorito(b, { x, y: .15, z, s: .5, ry });
    almeja(b, { x: -.15, y: .1, z: -.35, s: .6 }); almeja(b, { x: .5, y: .1, z: .2, s: .55 });
    longaniza(b, { x: -.38, y: .1, z: .3, s: .8, rz: -.3 }); papa(b, { x: .25, y: .14, z: -.05, s: .55 });
    steam(b, -.5, .36, -.3, 1.3); steam(b, .5, .38, -.3, 1.2);
    b.face(m, { y: -.48, z: .78, sph: .78, cy: -.48, s: .76, ink: CREAM });
  } },
  { n: 'Curanto en hoyo', p: 'curantos en hoyo', f: false, act: 'fiesta', build(b, m) {
    b.cyl(1, .9, .3, { p: [0, -.72, 0], c: '#6a4a2e', c2: '#3a2614', ax: 'y', n: .3 });
    for (let i = 0; i < 16; i++) { const a = i * TAU / 16; b.sph(.15, { p: [Math.cos(a) * .86, -.52, Math.sin(a) * .7], s: [1.2, .8, 1], c: '#8a8a90', c2: '#5a5a60', ax: 'y', n: .3 }); }
    for (const [rz, x, z] of [[.3, -.42, -.1], [-.4, .42, -.15], [1.6, 0, .2]]) hoja(b, { x, y: -.42, z, s: .62, rz, rx: -PI / 2 + .25 });
    for (const [x, z, ry] of [[-.5, .05, .5], [.5, .0, -.4], [-.1, -.35, .1], [.25, -.3, -.2]]) chorito(b, { x, y: -.18, z, s: .45, ry });
    almeja(b, { x: .1, y: -.22, z: .05, s: .55 }); almeja(b, { x: -.62, y: -.28, z: -.35, s: .45 });
    longaniza(b, { x: .52, y: -.26, z: .3, s: .7, rz: .4 }); papa(b, { x: -.42, y: -.24, z: .32, s: .45 });
    milcao(b, { x: .02, y: -.02, z: -.45, s: .3 }); chapalele(b, { x: .45, y: .02, z: -.45, s: .3, fork: false });
    steam(b, -.3, .1, -.2, 1.6); steam(b, .3, .14, -.3, 1.5); steam(b, 0, .2, -.5, 1.4);
    b.cyl(.012, .012, .55, { p: [-.7, .1, -.4], c: '#8a5a2c' });
    b.box(.3, .1, .01, { p: [-.54, .3, -.4], c: '#ffffff' }); b.box(.3, .1, .01, { p: [-.54, .2, -.4], c: '#d52b1e' }); b.box(.1, .1, .012, { p: [-.64, .3, -.395], c: '#0039a6' });
    hoja(b, { x: 0, y: -.3, z: .62, s: .5, rz: 0, rx: -.5 });
    b.face(m, { y: -.32, z: .72, s: .62, ink: CREAM });
  } },
];

export const RECIPE = { id: 'sur', name: 'El sur', scene: 'campo', models: SUR3D, icons: { rallar: IC.rallar, hervir: IC.hervir, freir: IC.freir, envolver: IC.envolver } };
