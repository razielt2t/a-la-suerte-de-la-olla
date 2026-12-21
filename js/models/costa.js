// La caleta en 3D: de la concha a la mesa de la caleta.
// Cada paso es lo que sale de cocinar dos del anterior; "act" es el globito de la acción.
// Cada modelo cabe en un círculo de radio 1 y mira a la cámara (+z). build(b, m): m = expresión.
const PI = Math.PI, TAU = PI * 2;
const CREAM = '#fff3df';
function at(b, x, y, z, k) {
  const T = (o = {}) => ({ ...o, p: [(o.p ? o.p[0] : 0) * k + x, (o.p ? o.p[1] : 0) * k + y, (o.p ? o.p[2] : 0) * k + z] }), P = pts => pts.map(([a, c]) => [a * k, c * k]);
  return {
    sph: (r, o) => b.sph(r * k, T(o)), cyl: (rt, rb, h, o) => b.cyl(rt * k, rb * k, h * k, T(o)), cap: (r, l, o) => b.cap(r * k, l * k, T(o)),
    tor: (R0, r, a, o) => b.tor(R0 * k, r * k, a, T(o)), box: (w, h, d, o) => b.box(w * k, h * k, d * k, T(o)),
    lathe: (pts, o) => b.lathe(P(pts), T(o)), puff: (pts, d, bv, o) => b.puff(P(pts), d * k, bv * k, T(o)),
  };
}
const arcPts = (r, cy, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [Math.cos(a) * r, cy + Math.sin(a) * r]; });
const SHELL = '#ffc0a4', SHELL2 = '#c4583a';
const MACHA = ['#f4ece0', '#b8a49a', '#d8c4c8']; // macha: valva amarilla dorada
// valva de macha (elipsoide alargado con líneas de crecimiento)
// col = [color, sombra, anillo]
function valve(b, x, y, z, s, rz = 0, rx = 0, col = [SHELL, SHELL2, '#e88a6e']) {
  b.sph(.9 * s, { p: [x, y, z], r: [rx, 0, rz], s: [1, .5, .5], c: col[0], c2: col[1], ax: 'r', k: 1.3, mat: 'g' });
  for (let i = 1; i <= 2; i++) b.sph(.9 * s * (1 - i * .22), { p: [x, y - .06 * s * i, z + .03 * s * i], r: [rx, 0, rz], s: [1, .5, .5], c: i % 2 ? col[2] : col[0], c2: col[1], ax: 'r', k: 1.3, mat: 'g' });
}
// erizo: esfera morada con púas
function urchin(b, x, y, z, s) {
  b.sph(.55 * s, { p: [x, y, z], c: '#6a2a6e', c2: '#2e1033', ax: 'r', k: 1.2, mat: 'g' });
  for (let i = 0; i < 26; i++) { const u = (i + .5) / 26, th = Math.acos(1 - 2 * u), ph = i * 2.4, dx = Math.sin(th) * Math.cos(ph), dy = Math.cos(th), dz = Math.sin(th) * Math.sin(ph); if (dz < -.3) continue;
    b.cyl(0, .05 * s, .32 * s, { p: [x + dx * .66 * s, y + dy * .66 * s, z + dz * .66 * s], r: [Math.atan2(dz, dy), 0, -Math.atan2(dx, Math.hypot(dy, dz))], c: '#4a1a50' }); }
  for (let i = 0; i < 5; i++) { const a = i * TAU / 5; b.sph(.1 * s, { p: [x + Math.cos(a) * .16 * s, y + Math.sin(a) * .16 * s, z + .52 * s], s: [1.4, .6, .5], r: [0, 0, a], c: '#ff9a2a', c2: '#e86a10', mat: 'g' }); }
}
// empanada frita
function empanada(b, o) {
  const { x = 0, y = 0, z = 0, s = 1, rz = 0 } = o;
  const pts = [...arcPts(.9 * s, -.3 * s, PI, 0), [.78 * s, -.44 * s], [0, -.48 * s], [-.78 * s, -.44 * s]].map(([px, py]) => [px * Math.cos(rz) - py * Math.sin(rz) + x, px * Math.sin(rz) + py * Math.cos(rz) + y]);
  b.puff(pts, .12 * s, .17 * s, { p: [0, 0, z], c: '#f6a838', c2: '#b8601a', ax: 'r', k: 1.6, n: .2, mat: 'g' });
  for (let i = 0; i <= 11; i++) { const a = PI * .96 - i / 11 * PI * .92, px = Math.cos(a) * .97 * s, py = -.32 * s + Math.sin(a) * .97 * s; b.sph(.12 * s, { p: [px * Math.cos(rz) - py * Math.sin(rz) + x, px * Math.sin(rz) + py * Math.cos(rz) + y, z], r: [0, 0, a + PI / 2 + rz], s: [1.45, .85, .95], c: '#e08a2a', c2: '#9a4a14', ax: 'y', mat: 'g' }); }
  for (let i = 0; i < 16; i++) { const a = i * 2.4, q = .2 + (i % 5) * .12; b.sph((.035 + (i % 3) * .012) * s, { p: [x + Math.cos(a) * q * s * 1.3, y + (-.12 + Math.sin(a) * q * .7) * s, z + .3 * s], s: [1, 1, .6], c: '#ffd88a', mat: 'g' }); }
}
// paila de greda con asas; devuelve la altura del borde
function paila(b, x, y, z, s, broth = '#e8742a', broth2 = '#c84a14', clay = '#c8653b', clay2 = '#7a2e14', ear = '#a8462a') {
  b.lathe([[.001, -.42], [.6, -.42], [.82, -.2], [.9, .1], [.92, .16], [.86, .17], [.8, .06], [.001, .06]].map(([a, c]) => [a * s, c * s]), { p: [x, y, z], c: clay, c2: clay2, ax: 'y', n: .15 });
  b.cyl(.81 * s, .81 * s, .02, { p: [x, y + .1 * s, z], c: broth, c2: broth2, ax: 'r', mat: 'g' });
  for (const sd of [-1, 1]) b.tor(.12 * s, .045 * s, PI, { p: [x + sd * .94 * s, y + .06 * s, z], r: [PI / 2, 0, sd * -PI / 2], c: ear });
  return y + .11 * s;
}
const mussel = (b, x, y, z, s, r = 0) => { b.sph(.2 * s, { p: [x, y, z], r: [-.9, 0, r], s: [1.5, .7, .4], c: '#2a2a3a', c2: '#0e0e18', ax: 'r', mat: 'g' }); b.sph(.12 * s, { p: [x, y + .02 * s, z + .04 * s], r: [-.9, 0, r], s: [1.5, .6, .4], c: '#f29a4a', mat: 'g' }); };
const cilantro = (b, x, y, z, s) => { for (let i = 0; i < 3; i++) b.sph(.05 * s, { p: [x + (i - 1) * .06 * s, y, z + (i % 2) * .04 * s], s: [1, .4, 1], c: '#3f9a2f' }); };
const lemonWedge = (b, x, y, z, s, rz = 0, c = '#f2d21e', c2 = '#c8a010') => { b.cyl(.28 * s, .28 * s, .12 * s, { p: [x, y, z], r: [PI / 2, 0, rz], c, c2, ax: 'r' }); b.cyl(.23 * s, .23 * s, .13 * s, { p: [x, y, z + .005], r: [PI / 2, 0, rz], c: '#fff6b0', c2: '#f6e070', ax: 'r', mat: 'g' }); };
// filete de merluza frita
const fillet = (b, x, y, z, s, rz = 0) => b.puff([[-.9, 0], [-.6, .28], [0, .34], [.55, .22], [.9, .05], [.6, -.2], [0, -.3], [-.6, -.22]].map(([a, c]) => [a * s, c * s]), .18 * s, .1 * s, { p: [x, y, z], r: [-.4, 0, rz], c: '#f2b04a', c2: '#b8661c', ax: 'r', n: .35, mat: 'g' });

const MODELS = [
  { n: 'Concha', p: 'conchas', f: true, act: null, build(b, m) {
    const rz = .38;
    b.sph(.98, { p: [0, 0, -.08], r: [0, 0, rz], s: [.64, 1.02, .3], c: '#dfe4f8', c2: '#8a94c8', ax: 'r', k: 1.4, mat: 'g' });   /* borde nacarado */
    b.sph(.92, { p: [0, 0, 0], r: [0, 0, rz], s: [.6, 1, .44], c: '#3c4ea0', c2: '#0e1430', ax: 'r', k: 1.1, mat: 'g' });        /* valva azul negra */
    b.cyl(0, .2, .34, { p: [-Math.sin(rz) * .98, Math.cos(rz) * .98, 0], r: [0, 0, rz], c: '#24306a', c2: '#3c4ea0', mat: 'g' });  /* punta */
    for (const k of [.8, .6, .4]) b.tor(.92 * k, .022, PI * .9, { p: [Math.sin(rz) * .92 * (1 - k), -Math.cos(rz) * .92 * (1 - k), .36 * k + .04], r: [0, 0, rz + PI * 1.05], s: [.6, 1, .5], c: '#7084d8', mat: 'g' });
    b.face(m, { x: .06, y: -.12, z: .4, s: .82, ink: CREAM });
  } },
  { n: 'Macha', p: 'machas', f: true, act: 'cos_pescar', build(b, m) {
    valve(b, 0, -.3, -.02, 1.02, 0, 0, MACHA);
    b.cap(.17, .5, { p: [.45, -.12, .2], r: [0, 0, PI / 2 - .25], c: '#e8382a', c2: '#a81a12', ax: 'y', mat: 'g' });
    valve(b, -.05, .2, .02, 1.0, .12, -.15, MACHA);
    b.face(m, { y: .18, z: .5, sph: .5, cy: .2, s: .86 });
  } },
  { n: 'Ostión', p: 'ostiones', f: false, act: 'cos_abrir', build(b, m) {
    const fan = []; for (let i = 0; i <= 40; i++) { const a = PI * 1.12 - i / 40 * PI * 1.24, q = (i % 4 < 2 ? .92 : .86); fan.push([Math.cos(a) * q, .05 + Math.sin(a) * q * -1]); }
    b.puff([[-.25, -.86], [.25, -.86], ...fan.map(([x, y]) => [x, -y]).reverse()], .08, .06, { p: [0, .02, -.25], r: [-.3, 0, 0], c: '#f8c8a8', c2: '#c87a5a', ax: 'r', k: 1.4 });
    for (let i = 0; i < 9; i++) { const a = PI * .15 + i * PI * .0875; b.box(.04, .8, .03, { p: [Math.cos(a) * .48, -.42 + Math.sin(a) * .48 + .02, -.15], r: [-.3, 0, a - PI / 2], c: '#d8906a' }); }
    b.box(.6, .22, .12, { p: [0, -.84, -.05], c: '#d8906a' });
    b.tor(.4, .13, PI * 1.1, { p: [.02, -.15, .2], r: [0, 0, PI * .95], s: [1, 1, .7], c: '#ff8a2a', c2: '#d8561a', ax: 'r', mat: 'g' });
    b.cyl(.36, .38, .3, { p: [0, .06, .2], r: [PI / 2, 0, 0], c: '#fffdf6', c2: '#ece4d4', ax: 'r', mat: 'g' });
    b.face(m, { y: .04, z: .36, s: .66 });
  } },
  { n: 'Loco', p: 'locos', f: false, act: 'cos_ablandar', build(b, m) {
    b.lathe([[.001, -.2], [.6, -.2], [.95, .02], [.98, .1], [.9, .1], [.6, -.08], [.001, -.08]], { p: [0, -.45, 0], s: [1, 1, .75], r: [.3, 0, 0], c: '#5a7a2a', c2: '#26360e', ax: 'r', n: .5 });
    b.sph(.72, { p: [0, -.08, .05], s: [1.1, .72, .75], c: '#b8c060', c2: '#6a7a28', ax: 'r', k: 1.4, n: .15 });
    b.tor(.6, .05, TAU, { p: [0, -.28, .05], r: [PI / 2 - .3, 0, 0], s: [1.2, 1, 1], c: '#4a6a1e' });
    for (const [x, y, r] of [[0, .42, .26], [-.2, .36, .18], [.22, .36, .19], [.02, .6, .14]]) b.sph(r, { p: [x, y, .02], s: [1, .75, 1], c: '#8ab84a', c2: '#4e7a22', ax: 'y', mat: 'g' });
    b.face(m, { y: -.14, z: .54, sph: .6, cy: -.08, s: .82 });
  } },
  { n: 'Ceviche', p: 'ceviches', f: false, act: 'cos_limon', build(b, m) {
    b.sph(.8, { p: [0, -.25, 0], s: [1.15, .78, .85], c: '#2aa8b0', c2: '#10626e', ax: 'y', n: .1 }); // fuente enlozada turquesa
    for (let i = 0; i < 16; i++) { const a = i * 2.4, q = .25 + (i % 4) * .17, x = Math.cos(a) * q * 1.1, y = -.05 + Math.sin(a) * q * .55; b.box(.2, .2, .2, { p: [x, y + .15, .48 - q * .3], r: [i, i * 1.7, 0], c: '#ffffff', c2: '#dedbd0', ax: 'y' }); }
    for (let i = 0; i < 6; i++) b.tor(.16, .03, PI, { p: [-.55 + i * .22, .25 + (i % 2) * .15, .35 - (i % 3) * .2], r: [.6, i, i], c: '#a8307e', mat: 'g' });
    for (let i = 0; i < 6; i++) cilantro(b, -.5 + i * .2, .4 + (i % 2) * .1, .25 - (i % 3) * .15, 1);
    lemonWedge(b, .62, -.5, .5, 1.05, .3, '#6ab02c', '#3f7a14');
    b.face(m, { y: -.3, z: .66, sph: .7, cy: -.25, s: .78 });
  } },
  { n: 'Empanada de mariscos', p: 'empanadas de mariscos', f: true, act: 'cos_freir', build(b, m) {
    empanada(b, { y: -.02 });
    b.cap(.07, .18, { p: [.72, -.48, .2], r: [0, 0, .9], c: '#e8382a', mat: 'g' });
    b.face(m, { y: -.14, z: .4, s: .95 });
  } },
  { n: 'Pastel de jaiba', p: 'pasteles de jaiba', f: false, act: 'hornear', build(b, m) {
    b.lathe([[.001, -.4], [.55, -.4], [.85, -.18], [.95, .06], [.001, .06]], { p: [0, -.25, 0], s: [1, 1, .8], c: '#c8281e', c2: '#6a1008', ax: 'y' });
    for (let i = 0; i < 12; i++) { const a = -PI * .95 + i * PI * .17; b.cyl(0, .07, .2, { p: [Math.cos(a) * .95, -.19, Math.sin(a) * .76 * -1], r: [0, 0, -a + PI / 2], c: '#d8401e' }); }
    b.sph(.9, { p: [0, -.19, 0], s: [1, .32, .8], c: '#f0583a', c2: '#a82812', ax: 'r', n: .3, mat: 'g' });
    for (let i = 0; i < 10; i++) { const a = i * 2.4, q = .2 + (i % 4) * .15; b.sph(.08, { p: [Math.cos(a) * q, -.02, Math.sin(a) * q * .7], s: [1.4, .4, 1], c: '#ffb84a' }); }
    b.sph(.24, { p: [.05, .2, -.1], s: [1.3, .75, .7], r: [0, 0, -.3], c: '#e8461c', c2: '#a82e12', ax: 'r', mat: 'g' });
    for (const [dy, a] of [[.12, .3], [-.06, -.2]]) b.cap(.08, .38, { p: [.38, .3 + dy, -.1], r: [0, 0, -PI / 2 + a], c: '#e8461c', c2: '#2a0e06', ax: 'x', mat: 'g' });
    b.face(m, { y: -.48, z: .6, sph: .7, cy: -.4, s: .7, ink: CREAM });
  } },
  { n: 'Chupe de locos', p: 'chupes de locos', f: false, act: 'hornear', build(b, m) {
    b.lathe([[.001, -.6], [.6, -.6], [.82, -.3], [.9, .1], [.92, .16], [.85, .16], [.001, .1]], { p: [0, -.25, 0], c: '#2e6ab8', c2: '#14306a', ax: 'y', n: .15 }); // fuente enlozada azul
    b.sph(.84, { p: [0, -.12, 0], s: [1, .28, 1], c: '#f8cc3a', c2: '#c8861a', ax: 'r', n: .35, mat: 'g' });
    for (let i = 0; i < 24; i++) { const a = i * 2.4, q = .1 + (i % 6) * .12; b.sph(.035, { p: [Math.cos(a) * q, .1, Math.sin(a) * q], c: i % 2 ? '#8a4a16' : '#f2d080' }); }
    b.lathe([[.001, 0], [.3, 0], [.36, .06], [.001, .1]], { p: [.15, .1, -.15], r: [.5, 0, .2], s: [1.2, 1, .8], c: '#6e5a42', c2: '#3e3424', ax: 'r', n: .5 });
    b.sph(.2, { p: [.15, .2, -.08], s: [1.2, .5, .8], c: '#e8d6e6', c2: '#b8c8e0', ax: 'r', mat: 'g' });
    b.face(m, { y: -.48, z: .82, sph: .86, cy: -.45, s: .74, ink: CREAM });
  } },
  { n: 'Paila marina', p: 'pailas marinas', f: true, act: 'cos_hervir', build(b, m) {
    const top = paila(b, 0, -.28, 0, 1, '#d8341e', '#8a140c', '#3a3030', '#100c0c', '#2a2222'); // greda negra, caldo rojo
    for (const [x, z, r] of [[-.45, .1, .5], [.4, .3, -.4], [.1, -.35, 1.2], [-.2, .45, .2], [.5, -.2, 2]]) mussel(b, x, top + .03, z, 1, r);
    valve(b, .02, top + .06, .05, .32, .2, -1.3);
    b.cap(.07, .2, { p: [-.05, top + .08, .2], r: [0, 0, PI / 2], c: '#e8382a', mat: 'g' });
    b.box(.32, .1, .22, { p: [-.45, top + .05, -.3], r: [0, .4, 0], c: '#fff4ec', c2: '#f2c8b8', ax: 'y' });
    for (let i = 0; i < 6; i++) cilantro(b, -.5 + i * .2, top + .06, .1 - (i % 3) * .2, 1);
    lemonWedge(b, .55, top + .08, .4, .6, 0);
    for (const [x, y] of [[-.3, .62], [-.2, .8], [.25, .68], [.32, .86]]) b.sph(.09, { p: [x, y, -.2], c: '#ffffff', c2: '#e6e2da' });
    b.face(m, { y: -.36, z: .84, sph: .9, cy: -.3, s: .8, ink: CREAM });
  } },
  { n: 'Mesa de la caleta', p: 'mesas de la caleta', f: true, act: 'fiesta', build(b, m) {
    b.box(1.9, .1, 1.0, { p: [0, -.15, 0], c: '#3a9a62', c2: '#1e6a3e', ax: 'z' });
    b.box(1.9, .42, .04, { p: [0, -.4, .5], c: '#4ab070', c2: '#2a7a48', ax: 'y' });
    for (let i = 0; i < 6; i++) b.box(.04, .42, .045, { p: [-.8 + i * .32, -.4, .51], c: '#ffffff' });
    for (const x of [-.8, .8]) b.box(.1, .4, .1, { p: [x, -.78, .4], c: '#8a5a2c' });
    paila(at(b, -.38, .1, -.1, .45), 0, 0, 0, 1);
    for (const [x, z] of [[-.5, -.05], [-.28, .05]]) mussel(b, x, .15, z, .45);
    fillet(b, .38, .02, .2, .42, .15); lemonWedge(b, .6, .02, .36, .3, .4);
    urchin(b, .55, .14, -.25, .32); urchin(b, .15, .1, -.3, .26);
    empanada(b, { x: -.02, y: .1, z: .3, s: .26 });
    b.cyl(.012, .012, .6, { p: [.82, .4, -.3], c: '#8a5a2c' });
    b.box(.3, .09, .01, { p: [.97, .63, -.3], c: '#ffffff' }); b.box(.3, .09, .01, { p: [.97, .54, -.3], c: '#d52b1e' }); b.box(.1, .09, .012, { p: [.87, .63, -.295], c: '#0039a6' });
    b.face(m, { y: -.4, z: .53, s: .78 });
  } },
];

// ---------- íconos de acción (radio ~22, t de 0 a 1) ----------
const waves = (c, t, y) => { c.strokeStyle = '#3a88c8'; c.lineWidth = 2.5; c.beginPath(); for (let x = -18; x <= 18; x += 2) c.lineTo(x, y + Math.sin(x * .45 + t * 12) * 2); c.stroke(); };
const ICONS = {
  cos_pescar(c, t) { // red que sale del agua con conchas
    waves(c, t, 10); const y = 6 - Math.min(1, t * 1.8) * 12;
    c.strokeStyle = '#8a6a3a'; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(-10 + i * 7, y - 6); c.lineTo(-13 + i * 7, y + 8); c.moveTo(-14, y - 2 + i * 3); c.lineTo(12, y - 2 + i * 3); } c.stroke();
    c.fillStyle = '#f6d2c0'; c.beginPath(); c.ellipse(-4, y + 3, 5, 2.6, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(5, y + 5, 5, 2.6, .3, 0, TAU); c.fill();
    c.strokeStyle = '#8a6a3a'; c.beginPath(); c.moveTo(-1, y - 6); c.lineTo(0, -20); c.stroke();
  },
  cos_abrir(c, t) { // cuchillo que abre la concha
    const o = Math.min(1, t * 1.8) * .6; c.fillStyle = '#e8a07a'; c.beginPath(); c.ellipse(0, 8, 15, 5, 0, 0, PI); c.fill();
    c.save(); c.translate(-14, 8); c.rotate(-o); c.beginPath(); c.ellipse(14, 0, 15, 5, 0, PI, TAU); c.fill(); c.restore();
    c.fillStyle = '#ff8a2a'; c.beginPath(); c.arc(0, 7, 4, 0, TAU); c.fill(); c.fillStyle = '#fffdf6'; c.beginPath(); c.arc(2, 6, 2.5, 0, TAU); c.fill();
    c.fillStyle = '#c8ccd4'; c.beginPath(); c.moveTo(4, 6); c.lineTo(16, -2); c.lineTo(17, 1); c.closePath(); c.fill(); c.fillStyle = '#6a4a2a'; c.fillRect(15, -6, 4, 7);
  },
  cos_ablandar(c, t) { // mazo que golpea el loco
    c.fillStyle = '#f2ddb4'; c.beginPath(); c.ellipse(0, 11, 14 + Math.max(0, Math.sin(t * 12)) * 2, 5, 0, 0, TAU); c.fill();
    c.save(); c.translate(10, 2); c.rotate(-.9 + Math.abs(Math.sin(t * 12)) * .9); c.fillStyle = '#8a5a2c'; c.fillRect(-1.5, -18, 3, 18); c.fillStyle = '#a8a8b0'; c.beginPath(); c.roundRect(-8, -22, 16, 7, 2); c.fill(); c.restore();
  },
  cos_limon(c, t) { // limón exprimido con gotas
    c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(0, 12, 14, 4, 0, 0, TAU); c.fill(); c.fillStyle = '#ece8dc'; for (let i = 0; i < 4; i++) c.fillRect(-9 + i * 5, 8, 4, 4);
    const sq = Math.abs(Math.sin(t * 8)); c.fillStyle = '#6ab02c'; c.beginPath(); c.ellipse(0, -10, 10 - sq * 2, 6 + sq, 0, 0, PI); c.fill(); c.fillStyle = '#d9ef8c'; c.beginPath(); c.ellipse(0, -10, 8 - sq * 2, 2, 0, 0, TAU); c.fill();
    c.fillStyle = '#e8f5a0'; for (let i = 0; i < 3; i++) { const y = -4 + ((t * 30 + i * 5) % 13); c.beginPath(); c.arc(-3 + i * 3, y, 1.6, 0, TAU); c.fill(); }
  },
  cos_freir(c, t) { // empanada en aceite que burbujea
    c.fillStyle = '#3a3a40'; c.beginPath(); c.ellipse(0, 8, 17, 7, 0, 0, TAU); c.fill(); c.fillStyle = '#f2b81a'; c.beginPath(); c.ellipse(0, 6, 14, 4.5, 0, 0, TAU); c.fill();
    c.fillStyle = '#e08a2a'; c.beginPath(); c.arc(0, 6, 8, PI, 0); c.fill();
    c.fillStyle = '#fff6c0'; for (let i = 0; i < 6; i++) { const y = 5 - ((t * 26 + i * 3) % 7); c.beginPath(); c.arc(-12 + i * 5, y, 1.5, 0, TAU); c.fill(); }
  },
  cos_hervir(c, t) { // paila de greda hirviendo con vapor
    c.fillStyle = '#c8653b'; c.beginPath(); c.moveTo(-16, 2); c.lineTo(16, 2); c.lineTo(12, 14); c.lineTo(-12, 14); c.fill(); c.fillStyle = '#e8742a'; c.beginPath(); c.ellipse(0, 2, 16, 4, 0, 0, TAU); c.fill();
    c.fillStyle = '#ffb070'; for (let i = 0; i < 4; i++) { const r = 1 + ((t * 8 + i * .3) % 1) * 2; c.beginPath(); c.arc(-9 + i * 6, 2, r, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 3; i++) { const y = -4 - ((t * 22 + i * 5) % 14); c.beginPath(); c.arc(-7 + i * 7 + Math.sin(t * 9 + i) * 2, y, 2.6, 0, TAU); c.fill(); }
  },
};

export const RECIPE = { id: 'costa', name: 'La caleta', scene: 'costa', models: MODELS, icons: ICONS };
