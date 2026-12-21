// La casa japonesa en 3D: del grano de arroz al barco de sushi.
// Cada paso es lo que sale de cocinar dos del anterior; "act" es el globito de la acción.
// Cada modelo cabe en un círculo de radio 1 y mira a la cámara (+z). build(b, m): m = expresión.
const PI = Math.PI, TAU = PI * 2;
const CREAM = '#fff3df';
const RICE = '#fffdf6', RICE2 = '#e4dccb', NORI = '#1c3022', NORI2 = '#0b170e', SALMON = '#ff9050', SALMON2 = '#e0501c';
// sub-constructor desplazado y escalado (para poner piezas chicas dentro de otra)
function at(b, x, y, z, k) {
  const T = (o = {}) => ({ ...o, p: [(o.p ? o.p[0] : 0) * k + x, (o.p ? o.p[1] : 0) * k + y, (o.p ? o.p[2] : 0) * k + z] }), P = pts => pts.map(([a, c]) => [a * k, c * k]);
  return {
    sph: (r, o) => b.sph(r * k, T(o)), cyl: (rt, rb, h, o) => b.cyl(rt * k, rb * k, h * k, T(o)), cap: (r, l, o) => b.cap(r * k, l * k, T(o)),
    tor: (R0, r, a, o) => b.tor(R0 * k, r * k, a, T(o)), box: (w, h, d, o) => b.box(w * k, h * k, d * k, T(o)),
    lathe: (pts, o) => b.lathe(P(pts), T(o)), puff: (pts, d, bv, o) => b.puff(P(pts), d * k, bv * k, T(o)),
  };
}
const arcPts = (r, cy, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [Math.cos(a) * r, cy + Math.sin(a) * r]; });
// polígono convexo (antihorario) con esquinas redondeadas de radio r alrededor de cada vértice
function roundPoly(V, r, n = 6) {
  const out = [], N = V.length;
  for (let i = 0; i < N; i++) {
    const [px, py] = V[(i - 1 + N) % N], [x, y] = V[i], [nx, ny] = V[(i + 1) % N];
    const a0 = Math.atan2(-(x - px), y - py); let a1 = Math.atan2(-(nx - x), ny - y); while (a1 < a0) a1 += TAU;
    for (let j = 0; j <= n; j++) { const a = a0 + (a1 - a0) * j / n; out.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); }
  }
  return out;
}
// rollo de maki visto de frente (relleno de salmón y pepino arriba, cara abajo)
function makiPiece(b) {
  b.cyl(.84, .84, .56, { r: [PI / 2, 0, 0], c: NORI, c2: NORI2, ax: 'r', k: 1.5, mat: 'g' });
  b.cyl(.74, .74, .6, { r: [PI / 2, 0, 0], c: RICE, c2: RICE2, ax: 'r', k: 2.2, n: .18 });
  b.cyl(.24, .24, .62, { p: [-.1, .3, 0], r: [PI / 2, 0, 0], c: SALMON, c2: SALMON2, ax: 'r', mat: 'g' });
  b.cyl(.13, .13, .62, { p: [.24, .22, 0], r: [PI / 2, 0, 0], c: '#86d850', c2: '#3f8a24', ax: 'r', mat: 'g' });
  for (let i = 0; i < 9; i++) { const a = -PI * .1 + i * TAU / 9.6; b.sph(.06, { p: [Math.cos(a) * .62, Math.sin(a) * .62, .29], s: [1.4, .8, .5], r: [0, 0, a + PI / 2], c: '#ffffff' }); }
}
// nigiri: bloque de arroz con lámina de salmón veteada
function nigiriPiece(b) {
  b.sph(.7, { p: [0, -.26, 0], s: [1.25, .6, .78], c: RICE, c2: RICE2, ax: 'r', k: 2, n: .18 });
  b.sph(.72, { p: [0, .1, .04], s: [1.32, .4, .88], r: [0, 0, -.06], c: SALMON, c2: SALMON2, ax: 'y', mat: 'g' });
  for (const x of [-.55, -.2, .15, .5]) { const z = .04 + .72 * .88 * Math.sqrt(Math.max(0, 1 - (x / .95) ** 2)); b.sph(.3, { p: [x + .04, .12, z - .05], r: [0, 0, .55], s: [.09, .6, .12], c: '#ffd8c0', mat: 'g' }); }
}
// camarón tempura en diagonal (rz = inclinación); avoid = deja libre el centro para la cara
const TEMP = [[.001, -.82], [.2, -.76], [.33, -.58], [.4, -.3], [.4, 0], [.34, .3], [.24, .52], [.12, .64], [.001, .68]];
const tempR = a => { for (let i = 1; i < TEMP.length; i++) if (a <= TEMP[i][1]) { const [r0, y0] = TEMP[i - 1], [r1, y1] = TEMP[i]; return r0 + (r1 - r0) * (a - y0) / (y1 - y0); } return 0; };
function tempuraPiece(b, rz = -.75, nb = 12, avoid = true) {
  const cs = Math.cos(rz), sn = Math.sin(rz), rot = (x, y) => [x * cs - y * sn, x * sn + y * cs];
  b.lathe(TEMP, { r: [0, 0, rz], c: '#f8bc48', c2: '#c06e14', ax: 'r', k: 1.3, n: .3, mat: 'g' });
  for (let i = 0; i < nb; i++) {
    const a = -.66 + ((i * .618) % 1) * 1.16, th = (((i * .37) % 1) - .5) * 2.4;
    if (avoid && Math.abs(a + .15) < .26 && Math.abs(th) < .8) continue;
    const r = tempR(a), [X, Y] = rot(Math.sin(th) * r, a);
    b.sph(.075, { p: [X, Y, Math.cos(th) * r], s: [1, 1, .7], c: '#ffd47a', c2: '#e8a030', ax: 'r', mat: 'g' });
  }
  const [tx, ty] = rot(0, .6);
  b.puff([[0, 0], [-.24, .3], [-.08, .24], [0, .34], [.08, .24], [.24, .3]], .04, .03, { p: [tx, ty, 0], r: [0, 0, rz], c: '#ff5a2e', c2: '#a8200e', ax: 'y', mat: 'g' });
}
// gyoza: media luna con pliegues arriba y base dorada
function gyozaPiece(b) {
  const pts = [...arcPts(.8, -.28, PI, 0), [.74, -.4], [.4, -.5], [0, -.53], [-.4, -.5], [-.74, -.4]];
  b.puff(pts, .3, .16, { c: '#fff4dc', c2: '#c07a28', ax: 'y', k: 3, n: .12 });
  for (let i = 0; i < 7; i++) { const a = PI * .18 + i * PI * .64 / 6; b.sph(.13, { p: [Math.cos(a) * .82, -.28 + Math.sin(a) * .82, .04], r: [0, 0, a - PI / 2 + .35], s: [.55, 1.25, 1.2], c: '#fff8e6', c2: '#e2c898', ax: 'x' }); }
  for (let i = 0; i < 5; i++) { const a = PI * .25 + i * PI * .5 / 4; b.box(.03, .22, .02, { p: [Math.cos(a) * .62, -.28 + Math.sin(a) * .62, .31], r: [0, 0, a - PI / 2 + .25], c: '#e6cc9c' }); }
}

const MODELS = [
  { n: 'Grano de arroz', p: 'granos de arroz', f: false, act: null, build(b, m) {
    b.sph(.9, { s: [.66, 1, .6], r: [0, 0, -.15], c: RICE, c2: '#e2d8c0', ax: 'r', k: 1.6, mat: 'g' });
    b.sph(.1, { p: [.16, -.8, .2], s: [1, .6, .6], c: '#efe0b0' });
    b.sph(.12, { p: [-.22, .5, .4], s: [.8, 1.4, .4], c: '#ffffff', mat: 'g' });
    b.face(m, { y: -.06, z: .5, s: .7 });
  } },
  { n: 'Edamame', p: 'edamames', f: false, act: 'jap_hervir', build(b, m) {
    const P = [[-.46, -.12], [0, .08], [.46, -.12]];
    for (let i = 0; i < 2; i++) { const [x0, y0] = P[i], [x1, y1] = P[i + 1]; b.cap(.3, .3, { p: [(x0 + x1) / 2, (y0 + y1) / 2 - .04, -.02], r: [0, 0, Math.atan2(y1 - y0, x1 - x0) - PI / 2], s: [1, 1, .8], c: '#72c044', c2: '#3c8a22', ax: 'y' }); }
    P.forEach(([x, y]) => b.sph(.4, { p: [x, y, 0], s: [1.05, 1, .82], c: '#8ad456', c2: '#3c8a22', ax: 'r', k: 1.4 }));
    b.cyl(0, .1, .16, { p: [-.9, -.2, 0], r: [0, 0, PI / 2 + .25], c: '#5a9a2a' });
    b.cyl(.05, .05, .16, { p: [.9, -.2, 0], r: [0, 0, -PI / 2 - .3], c: '#4a7a22' });
    for (const [x, y] of [[-.5, .08], [-.38, -.3], [.42, .06], [.55, -.28], [.2, .32]]) b.box(.05, .05, .05, { p: [x, y, .32], r: [x, y, .5], c: '#ffffff', mat: 'g' });
    b.face(m, { y: .06, z: .33, sph: .4, cy: .08, s: .62 });
  } },
  { n: 'Alga nori', p: 'algas nori', f: true, act: 'jap_tostar', build(b, m) {
    const sq = roundPoly([[-.56, -.56], [.56, -.56], [.56, .56], [-.56, .56]], .12);
    b.puff(sq, .05, .03, { p: [.08, .06, -.14], r: [0, 0, .2], c: '#2e5434', c2: '#16301c', ax: 'r', mat: 'g' });
    b.puff(sq, .06, .03, { r: [0, 0, -.08], c: '#24402a', c2: NORI2, ax: 'r', k: 1.4, n: .25, mat: 'g' });
    for (let i = 0; i < 4; i++) b.box(1.0, .018, .01, { p: [0, -.45 + i * .3, .065], r: [0, 0, -.08 + (i % 2 ? .03 : -.02)], c: '#3a6640' });
    b.face(m, { y: -.04, z: .07, s: .82, ink: CREAM });
  } },
  { n: 'Onigiri', p: 'onigiris', f: false, act: 'jap_moldear', build(b, m) {
    b.puff(roundPoly([[0, .45], [-.45, -.38], [.45, -.38]], .3), .5, .13, { c: RICE, c2: RICE2, ax: 'r', k: 2, n: .14 });
    b.box(.62, .56, .8, { p: [0, -.5, 0], c: '#203624', c2: NORI2, ax: 'y', mat: 'g' });
    for (const [x, y] of [[-.18, .5], [.12, .42], [.3, .2], [-.34, .18]]) b.sph(.03, { p: [x, y, .39], s: [1.6, .8, .5], r: [0, 0, x * 3], c: '#2a2018' });
    b.face(m, { y: .1, z: .39, s: .62 });
  } },
  { n: 'Maki', p: 'makis', f: false, act: 'jap_enrollar', build(b, m) {
    makiPiece(b);
    b.face(m, { y: -.3, z: .31, s: .55 });
  } },
  { n: 'Nigiri de salmón', p: 'nigiris de salmón', f: false, act: 'jap_cortar', build(b, m) {
    nigiriPiece(b);
    b.face(m, { y: -.38, z: .5, s: .6 });
  } },
  { n: 'Tempura de camarón', p: 'tempuras de camarón', f: true, act: 'jap_freir', build(b, m) {
    tempuraPiece(b, -.75, 14, true);
    b.face(m, { x: -.1, y: -.11, z: .41, sph: .42, cy: -.11, s: .6 });
  } },
  { n: 'Gyoza', p: 'gyozas', f: true, act: 'jap_vapor', build(b, m) {
    gyozaPiece(b);
    b.face(m, { y: -.2, z: .32, s: .72 });
  } },
  { n: 'Ramen', p: 'ramens', f: false, act: 'jap_caldo', build(b, m) {
    b.lathe([[.001, -.85], [.36, -.85], [.38, -.74], [.62, -.6], [.85, -.3], [.95, .04], [.98, .12], [.9, .12], [.8, -.18], [.001, -.18]], { p: [0, .02, 0], c: '#d8302a', c2: '#5a0a10', ax: 'y', k: 1.2, mat: 'g' });
    b.tor(.93, .022, TAU, { p: [0, -.02, 0], r: [PI / 2, 0, 0], c: '#fff4e8' });
    b.cyl(.89, .89, .03, { p: [0, .1, 0], c: '#f2b45a', c2: '#c8782a', ax: 'r', mat: 'g' });
    for (let i = 0; i < 5; i++) b.tor(.16, .035, PI * 1.2, { p: [-.32 + i * .17, .125, .3 - (i % 2) * .25], r: [PI / 2, 0, i * 1.3], c: '#fbe08a', c2: '#e8b84a', ax: 'r' });
    b.cyl(.26, .26, .07, { p: [-.08, .2, -.4], r: [.9, 0, .1], c: '#c47a44', c2: '#7a3a14', ax: 'r', mat: 'g' });
    b.sph(.22, { p: [-.5, .16, .12], s: [1.25, .6, 1], c: '#ffffff', c2: '#e6e0d0', ax: 'r' });
    b.sph(.12, { p: [-.5, .24, .16], s: [1, .45, 1], c: '#ffa41a', c2: '#e86a0a', ax: 'r', mat: 'g' });
    b.cyl(.17, .17, .06, { p: [.28, .16, .3], r: [.5, 0, 0], c: '#fffaf4', c2: '#f2e4dc', ax: 'r' });
    b.tor(.08, .022, TAU * .85, { p: [.28, .16 + .035 * Math.cos(.5), .3 + .035 * Math.sin(.5)], r: [.5 - PI / 2, 0, 0], c: '#f0609a', mat: 'g' });
    b.box(.42, .5, .02, { p: [.45, .36, -.38], r: [-.15, -.35, -.08], c: '#24402a', c2: NORI2, ax: 'y', mat: 'g' });
    for (const [x, z] of [[-.2, .1], [.05, .45], [.1, -.05], [-.3, .45], [.55, .05], [-.62, -.2], [.32, -.1]]) b.cyl(.045, .045, .03, { p: [x, .14, z], c: '#7ad040', c2: '#3a8a22', ax: 'r' });
    for (let k = 0; k < 2; k++) b.cyl(.022, .016, 1.55, { p: [.12, .3 + k * .06, -.05 + k * .04], r: [0, .35, PI / 2 - .2], c: '#c89a62', c2: '#8a5a2c', ax: 'y' });
    b.face(m, { y: -.42, z: .78, sph: .82, cy: -.42, s: .66, ink: CREAM });
  } },
  { n: 'Barco de sushi', p: 'barcos de sushi', f: false, act: 'jap_fiesta', build(b, m) {
    b.puff([[-.92, -.08], [-.85, -.4], [-.62, -.58], [.45, -.58], [.72, -.42], [.86, -.12], [.9, .25], [.8, .32], [.72, .02], [.6, -.08]], .62, .06, { c: '#dca462', c2: '#8a5a2a', ax: 'y', k: 1.3, n: .2 });
    b.box(1.55, .025, .02, { p: [-.02, -.13, .38], c: '#8a5a2a' }); b.box(1.25, .025, .02, { p: [-.06, -.52, .38], c: '#8a5a2a' });
    b.puff([[-.3, 0], [-.25, .2], [-.15, .12], [-.05, .32], [.05, .16], [.15, .36], [.25, .14], [.3, 0]], .02, .01, { p: [-.3, -.06, -.22], c: '#3ab04a', c2: '#1e7a2e', ax: 'y', mat: 'g' });
    nigiriPiece(at(b, -.56, .14, .1, .34));
    makiPiece(at(b, -.12, .12, -.05, .23)); makiPiece(at(b, .18, .1, .04, .21));
    tempuraPiece(at(b, .52, .2, -.12, .42), -.5, 6, false);
    for (let i = 0; i < 3; i++) b.sph(.07, { p: [.3 + i * .05, -.04 + i * .02, .26 - i * .03], s: [1.3, .5, 1], r: [0, 0, i], c: '#f8b0c0', c2: '#e87a96', ax: 'r', mat: 'g' });
    b.sph(.08, { p: [.06, -.03, .3], s: [1, .8, 1], c: '#8ac83a', c2: '#4e8a1e', ax: 'r' });
    b.cyl(.01, .01, .12, { p: [.86, .24, .1], c: '#2a1a10' });
    b.sph(.09, { p: [.86, .12, .1], s: [1, 1.25, 1], c: '#ff4a2a', c2: '#b8180e', ax: 'r', mat: 'g' });
    b.face(m, { y: -.32, z: .38, s: .74 });
  } },
];

// ---------- íconos de acción (radio ~22, t de 0 a 1) ----------
const ICONS = {
  jap_hervir(c, t) { // vainas de edamame en la olla que hierve
    c.fillStyle = '#5a5a66'; c.beginPath(); c.moveTo(-16, 0); c.lineTo(16, 0); c.lineTo(13, 16); c.lineTo(-13, 16); c.fill(); c.fillRect(-20, 1, 4, 3); c.fillRect(16, 1, 4, 3);
    c.fillStyle = '#8ad0ea'; c.beginPath(); c.ellipse(0, 0, 16, 4, 0, 0, TAU); c.fill();
    c.fillStyle = '#7cc84a'; for (let i = 0; i < 2; i++) { const y = -2 + Math.sin(t * 16 + i * 2) * 1.6; c.beginPath(); c.ellipse(-5 + i * 9, y, 6, 2.6, i ? -.3 : .3, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 3; i++) { const y = -4 - ((t * 24 + i * 5) % 15); c.beginPath(); c.arc(-8 + i * 8 + Math.sin(t * 9 + i) * 2, y, 2.4, 0, TAU); c.fill(); }
  },
  jap_tostar(c, t) { // hoja de nori que se tuesta sobre la llama
    const f = Math.sin(t * 22) * 1.5; c.fillStyle = '#ff8a1a'; c.beginPath(); c.moveTo(-7, 18); c.quadraticCurveTo(-8, 8, f, 2); c.quadraticCurveTo(8, 8, 7, 18); c.fill();
    c.fillStyle = '#ffd84a'; c.beginPath(); c.moveTo(-3, 18); c.quadraticCurveTo(-4, 12, f * .6, 8); c.quadraticCurveTo(4, 12, 3, 18); c.fill();
    c.save(); c.translate(Math.sin(t * 8) * 5, -8); c.rotate(Math.sin(t * 8) * .2); c.fillStyle = '#1c3022'; c.beginPath(); c.roundRect(-11, -9, 22, 16, 2); c.fill();
    c.strokeStyle = '#3a6640'; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(-9, -5 + i * 5); c.lineTo(9, -5 + i * 5); } c.stroke(); c.restore();
  },
  jap_moldear(c, t) { // dos manos que dan forma al onigiri
    const sq = Math.abs(Math.sin(t * 10)); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(0, -12 + sq); c.lineTo(-11 + sq * 1.5, 9); c.lineTo(11 - sq * 1.5, 9); c.closePath(); c.fill(); c.strokeStyle = '#b8ae98'; c.lineWidth = 1.2; c.stroke();
    c.fillStyle = '#1c3022'; c.fillRect(-5, 3, 10, 7);
    c.fillStyle = '#f2c8a0'; for (const d of [-1, 1]) { c.beginPath(); c.ellipse(d * (17 - sq * 4), 0, 6, 11, d * .35, 0, TAU); c.fill(); }
  },
  jap_enrollar(c, t) { // esterilla de bambú que enrolla el maki
    const u = Math.min(1, t * 1.4), x = -14 + u * 22, r = 5 + u * 4;
    c.fillStyle = '#c8b46a'; c.fillRect(x, 10 - 3, 18 - x, 6); c.strokeStyle = '#8a7a3a'; c.lineWidth = 1; c.beginPath(); for (let i = x + 3; i < 18; i += 3) { c.moveTo(i, 7); c.lineTo(i, 13); } c.stroke();
    c.fillStyle = '#1c3022'; c.beginPath(); c.arc(x, 10 - r, r, 0, TAU); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x, 10 - r, r * .7, 0, TAU); c.fill(); c.fillStyle = '#ff8a4a'; c.beginPath(); c.arc(x, 10 - r, r * .3, 0, TAU); c.fill();
    c.strokeStyle = '#8a7a3a'; c.lineWidth = 1.4; c.beginPath(); c.arc(x, 10 - r, r + 1, -PI * .9 + u * 6, PI * .3 + u * 6); c.stroke();
  },
  jap_cortar(c, t) { // cuchillo que corta el salmón en láminas
    c.fillStyle = '#ff8a4a'; c.beginPath(); c.roundRect(-16, 4, 24, 11, 3); c.fill(); c.strokeStyle = '#ffd8c0'; c.lineWidth = 1.4; c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(-13 + i * 6, 14); c.lineTo(-9 + i * 6, 5); } c.stroke();
    const l = (t * 2) % 1; c.fillStyle = '#ff9a5a'; c.beginPath(); c.ellipse(13 + l * 3, 10, 3.5, 5.5, .3, 0, TAU); c.fill();
    const y = -14 + Math.abs(Math.sin(t * PI * 2)) * 16; c.fillStyle = '#d8dce4'; c.beginPath(); c.moveTo(8, y + 3); c.lineTo(10, y - 18); c.lineTo(14, y - 18); c.lineTo(12, y + 3); c.closePath(); c.fill(); c.fillStyle = '#3a2416'; c.fillRect(9.5, y - 26, 5, 9);
  },
  jap_freir(c, t) { // camarón rebozado en el aceite que burbujea
    c.fillStyle = '#3a3a40'; c.beginPath(); c.ellipse(0, 9, 17, 7, 0, 0, TAU); c.fill(); c.fillStyle = '#f2b81a'; c.beginPath(); c.ellipse(0, 7, 14, 4.5, 0, 0, TAU); c.fill();
    const y = Math.sin(t * 10) * 2; c.save(); c.translate(-2, y); c.rotate(-.5); c.fillStyle = '#f6b23a'; c.beginPath(); c.ellipse(0, 0, 11, 5, 0, 0, TAU); c.fill(); c.fillStyle = '#ff5a2e'; c.beginPath(); c.moveTo(10, 0); c.lineTo(17, -5); c.lineTo(17, 5); c.closePath(); c.fill(); c.restore();
    c.fillStyle = '#fff6c0'; for (let i = 0; i < 6; i++) { const yy = 6 - ((t * 26 + i * 3) % 7); c.beginPath(); c.arc(-12 + i * 5, yy, 1.5, 0, TAU); c.fill(); }
  },
  jap_vapor(c, t) { // vaporera de bambú con la tapa que salta
    const lid = Math.max(0, Math.sin(t * 12)) * 3;
    c.fillStyle = '#c89a5a'; c.fillRect(-15, 2, 30, 14); c.fillStyle = '#a87a3a'; c.fillRect(-15, 8, 30, 2);
    c.fillStyle = '#dcb070'; c.beginPath(); c.ellipse(0, -1 - lid, 16, 4, 0, 0, TAU); c.fill(); c.fillRect(-16, -1 - lid, 32, 4); c.fillStyle = '#8a5a2c'; c.fillRect(-2, -6 - lid, 4, 3);
    c.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 3; i++) { const yy = -6 - ((t * 22 + i * 5) % 14); c.beginPath(); c.arc(-9 + i * 9 + Math.sin(t * 9 + i) * 2, yy, 2.6, 0, TAU); c.fill(); }
  },
  jap_caldo(c, t) { // cucharón que sirve el caldo en el bol
    c.fillStyle = '#d8302a'; c.beginPath(); c.ellipse(0, 6, 16, 11, 0, 0, PI); c.fill(); c.fillStyle = '#f2b45a'; c.beginPath(); c.ellipse(0, 6, 16, 4, 0, 0, TAU); c.fill();
    c.fillStyle = '#fbe08a'; for (let i = 0; i < 3; i++) c.fillRect(-9 + i * 6, 4.5, 4, 1.4);
    const a = -.2 - Math.abs(Math.sin(t * 6)) * .5; c.save(); c.translate(6, -10); c.rotate(a); c.fillStyle = '#a8acb4'; c.beginPath(); c.arc(0, 0, 5, 0, PI); c.fill(); c.fillRect(4, -1, 14, 2); c.restore();
    c.fillStyle = '#f2b45a'; for (let i = 0; i < 3; i++) { const yy = -8 + ((t * 30 + i * 4) % 12); c.beginPath(); c.arc(2, yy, 1.4, 0, TAU); c.fill(); }
  },
  jap_fiesta(c, t) { // farolito de papel que se mece entre pétalos
    const a = Math.sin(t * 8) * .25; c.save(); c.translate(0, -20); c.rotate(a);
    const g = c.createRadialGradient(0, 18, 0, 0, 18, 20); g.addColorStop(0, 'rgba(255,190,90,.6)'); g.addColorStop(1, 'rgba(255,190,90,0)'); c.fillStyle = g; c.fillRect(-20, -2, 40, 40);
    c.strokeStyle = '#2a1a10'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 6); c.stroke();
    c.fillStyle = '#e8322a'; c.beginPath(); c.ellipse(0, 18, 10, 12, 0, 0, TAU); c.fill(); c.fillStyle = '#ff7a4a'; c.beginPath(); c.ellipse(-1, 17, 5, 8, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(80,0,0,.45)'; c.lineWidth = 1; c.beginPath(); for (const dy of [-6, 0, 6]) { const hw = 10 * Math.sqrt(1 - (dy / 12) ** 2); c.moveTo(-hw, 18 + dy); c.lineTo(hw, 18 + dy); } c.stroke();
    c.fillStyle = '#1a1410'; c.fillRect(-6, 5, 12, 3); c.fillRect(-6, 28, 12, 3); c.restore();
    c.fillStyle = '#ffc0d4'; for (let i = 0; i < 4; i++) { const b = t * 5 + i * PI / 2; c.beginPath(); c.ellipse(Math.cos(b) * 16, 6 + Math.sin(b) * 8, 2.6, 1.6, b, 0, TAU); c.fill(); }
  },
};

export const RECIPE = { id: 'japon', name: 'La casa japonesa', scene: 'japon', models: MODELS, icons: ICONS };
