// La cocina del infierno en 3D: de la brasa chiquita al caldero que hierve.
// Cada paso es lo que sale de cocinar dos del anterior; "act" es el globito de la acción.
// Cada modelo cabe en un círculo de radio 1 y mira a la cámara (+z). build(b, m): m = expresión.
const PI = Math.PI, TAU = PI * 2;
const CREAM = '#fff3df';
const RED = '#e8201a', RED2 = '#7a0a0a', GLOW = '#ffd23a';
// sub-constructor desplazado y escalado (para poner piezas chicas dentro de otra)
function at(b, x, y, z, k) {
  const T = (o = {}) => ({ ...o, p: [(o.p ? o.p[0] : 0) * k + x, (o.p ? o.p[1] : 0) * k + y, (o.p ? o.p[2] : 0) * k + z] }), P = pts => pts.map(([a, c]) => [a * k, c * k]);
  return {
    sph: (r, o) => b.sph(r * k, T(o)), cyl: (rt, rb, h, o) => b.cyl(rt * k, rb * k, h * k, T(o)), cap: (r, l, o) => b.cap(r * k, l * k, T(o)),
    tor: (R0, r, a, o) => b.tor(R0 * k, r * k, a, T(o)), box: (w, h, d, o) => b.box(w * k, h * k, d * k, T(o)),
    lathe: (pts, o) => b.lathe(P(pts), T(o)), puff: (pts, d, bv, o) => b.puff(P(pts), d * k, bv * k, T(o)),
  };
}
// polígono convexo (antihorario) con esquinas redondeadas de radio r
function roundPoly(V, r, n = 6) {
  const out = [], N = V.length;
  for (let i = 0; i < N; i++) {
    const [px, py] = V[(i - 1 + N) % N], [x, y] = V[i], [nx, ny] = V[(i + 1) % N];
    const a0 = Math.atan2(-(x - px), y - py); let a1 = Math.atan2(-(nx - x), ny - y); while (a1 < a0) a1 += TAU;
    for (let j = 0; j <= n; j++) { const a = a0 + (a1 - a0) * j / n; out.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); }
  }
  return out;
}
// radio de un perfil de torno a la altura y; z sobre un elipsoide
const radAt = (P, y) => { for (let i = 1; i < P.length; i++) { const [r0, y0] = P[i - 1], [r1, y1] = P[i]; if ((y - y0) * (y - y1) <= 0 && y0 !== y1) return r0 + (r1 - r0) * (y - y0) / (y1 - y0); } return 0; };
const ellZ = (x, y, cx, cy, rx, ry, rz) => rz * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2));
// palito entre dos puntos (grietas de lava, tenedor)
const seg = (b, x0, y0, x1, y1, z, w, c, mat = 'g') => b.cyl(w, w, Math.hypot(x1 - x0, y1 - y0) + w, { p: [(x0 + x1) / 2, (y0 + y1) / 2, z], r: [0, 0, Math.atan2(y1 - y0, x1 - x0) - PI / 2], c, mat });
// llamita de fieltro: base en (x, y), alto 1.3 * s, punta arriba
const FL = [[0, 1.3], [.2, .95], [.4, .64], [.46, .36], [.34, .1], [0, 0], [-.34, .1], [-.46, .36], [-.4, .64], [-.12, .82], [-.08, 1.02]];
function flame(b, x, y, z, s, rz = 0) {
  b.puff(FL.map(([a, c]) => [a * s, c * s]), .08 * s, .06 * s, { p: [x, y, z], r: [0, 0, rz], c: '#ff3a0a', c2: '#ffa01a', ax: 'y', k: .8, mat: 'g' });
  b.puff(FL.map(([a, c]) => [a * s * .55, c * s * .6]), .06 * s, .05 * s, { p: [x, y + .02 * s, z + .1 * s], r: [0, 0, rz], c: '#ffd23a', c2: '#fff6c0', ax: 'y', mat: 'g' });
}
// ají con cuernitos (sin cara)
const CHILI = [[.001, -.8], [.1, -.66], [.22, -.4], [.33, -.08], [.4, .22], [.4, .42], [.3, .56], [.001, .6]];
function chiliPiece(b) {
  b.lathe(CHILI, { c: '#ff2a1a', c2: '#8a0a0a', ax: 'r', k: 1.3, mat: 'g' });
  b.cap(.07, .16, { p: [.07, -.8, 0], r: [0, 0, .8], c: '#b8100a', mat: 'g' });
  for (const sd of [-1, 1]) b.cyl(0, .075, .26, { p: [sd * .25, .66, .06], r: [0, 0, -sd * .5], c: '#2a0a0a', c2: '#6a1414', ax: 'y', mat: 'g' });
  b.sph(.3, { p: [0, .58, 0], s: [1.1, .35, 1.1], c: '#5ab83a', c2: '#245a1a', ax: 'y' });
  b.cyl(.05, .06, .28, { p: [.04, .78, 0], r: [0, 0, -.3], c: '#3a7a2a' });
  b.sph(.07, { p: [-.2, .25, .34], s: [.7, 1.8, .4], c: '#ffb0a0', mat: 'g' });
}
// huevo de dragón con escamas y grieta brillante (sin cara)
const EGG = [[.001, -.85], [.4, -.78], [.62, -.52], [.68, -.12], [.6, .3], [.4, .64], [.001, .84]];
function eggPiece(b) {
  b.lathe(EGG, { c: '#d42a3a', c2: '#4a0818', ax: 'y', k: 1.2, n: .08, mat: 'g' });
  for (const y of [-.62, -.5, .12, .3, .48]) for (let i = 0; i < 7; i++) { const a = -1.2 + i * .4 + (y > 0 ? .2 : 0), r = radAt(EGG, y); if (Math.abs(a) < .65 && y < .2 && y > -.55) continue; b.sph(.09, { p: [Math.sin(a) * r, y, Math.cos(a) * r], r: [0, a, 0], s: [1.2, .8, .45], c: '#ff7a3a', c2: '#a81a1a', ax: 'y' }); }
  const K = [[-.34, .4], [-.18, .54], [-.04, .38], [.1, .56], [.26, .42]];
  for (let i = 0; i < K.length - 1; i++) { const [x0, y0] = K[i], [x1, y1] = K[i + 1], z = Math.sqrt(Math.max(0, radAt(EGG, (y0 + y1) / 2) ** 2 - ((x0 + x1) / 2) ** 2)); seg(b, x0, y0, x1, y1, z + .01, .03, GLOW); }
}
// calaverita de azúcar con cuernitos (sin cara)
const skZ = (x, y) => ellZ(x, y, 0, .12, .7, .665, .574);
function skullPiece(b) {
  b.sph(.7, { p: [0, .12, 0], s: [1, .95, .82], c: '#fffaf0', c2: '#e8d8c8', ax: 'r', k: 2 });
  b.sph(.42, { p: [0, -.36, -.02], s: [1.05, .7, .75], c: '#fffaf0', c2: '#e0d0c0', ax: 'r' });
  for (const x of [-.13, -.045, .045, .13]) b.box(.02, .12, .03, { p: [x, -.46, .28 - x * x], c: '#8a5a7a' });
  for (const sd of [-1, 1]) {
    b.cyl(0, .08, .24, { p: [sd * .38, .74, -.05], r: [0, 0, -sd * .5], c: RED, c2: RED2, ax: 'y', mat: 'g' });
    const ex = sd * .2, ey = .2; b.tor(.12, .028, TAU, { p: [ex, ey, skZ(ex, ey) - .03], c: sd < 0 ? '#ff5aa0' : '#3ac8e8', mat: 'g' });
    for (let i = 0; i < 3; i++) { const x = sd * (.5 + i * .04), y = -.05 + i * .13; b.sph(.035, { p: [x, y, skZ(x, y)], c: ['#ffd23a', '#7ad040', '#ff7a1a'][i], mat: 'g' }); }
  }
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6; b.sph(.065, { p: [Math.cos(a) * .09, .55 + Math.sin(a) * .09, skZ(0, .55)], s: [1, 1, .5], c: '#ff7a1a', mat: 'g' }); }
  b.sph(.05, { p: [0, .55, skZ(0, .55) + .02], c: GLOW, mat: 'g' });
}

const MODELS = [
  { n: 'Brasa', p: 'brasas', f: true, act: null, build(b, m) {
    b.sph(.78, { p: [0, -.05, 0], s: [1.12, .92, .8], c: '#ff8a2a', c2: '#6a0e06', ax: 'r', k: 1.2, n: .35, mat: 'g' });
    const Z = (x, y) => ellZ(x, y, 0, -.05, .874, .718, .624);
    for (const L of [[[-.74, -.02], [-.52, .12], [-.58, .32]], [[.52, -.32], [.68, -.12], [.6, .12]], [[-.22, .5], [0, .42], [.16, .54]], [[-.36, -.54], [-.12, -.62]]])
      for (let i = 0; i < L.length - 1; i++) { const [x0, y0] = L[i], [x1, y1] = L[i + 1]; seg(b, x0, y0, x1, y1, Math.max(Z(x0, y0), Z(x1, y1)) - .01, .035, GLOW); }
    for (const [x, y] of [[.42, -.5], [.58, -.38], [-.6, -.36]]) b.sph(.07, { p: [x, y, Z(x, y)], s: [1, 1, .5], c: '#5a4a4a', c2: '#2a2020', ax: 'r' });
    flame(b, .05, .52, -.1, .32);
    b.face(m, { y: -.14, z: .62, sph: .7, cy: -.05, s: .7, ink: '#3a0806' });
  } },
  { n: 'Ají diablo', p: 'ajíes diablo', f: false, act: 'inf_avivar', build(b, m) {
    chiliPiece(b);
    b.face(m, { y: -.02, z: .39, sph: .4, cy: -.02, s: .5, ink: '#2a0404', cheek: '#ffb0a0' });
  } },
  { n: 'Chicharrón de lava', p: 'chicharrones de lava', f: false, act: 'inf_freir', build(b, m) {
    const V = [[-.75, -.35], [-.2, -.55], [.5, -.45], [.78, -.05], [.55, .4], [-.05, .5], [-.6, .3]].map(([x, y]) => [x * .86, y * .86 + .02]);
    b.puff(roundPoly(V, .18), .38, .14, { c: '#f2b45a', c2: '#9a4a14', ax: 'r', k: 1.4, n: .3, mat: 'g' });
    for (const [x, y, r] of [[-.5, -.18, .07], [.45, -.28, .06], [.55, .1, .05], [-.38, .16, .05], [.2, .3, .06], [-.1, -.4, .05]]) b.sph(r, { p: [x, y, .32], s: [1.2, 1, .5], c: '#ffe0a0', mat: 'g' });
    for (const [x0, y0, x1, y1] of [[-.62, -.05, -.42, -.32], [.38, .2, .6, -.02], [-.3, .4, -.05, .3]]) seg(b, x0, y0, x1, y1, .335, .028, '#ff6a0a');
    b.sph(.16, { p: [-.2, .42, .2], s: [1.5, .6, .7], c: '#ffb020', c2: '#ff4a0a', ax: 'y', mat: 'g' });
    for (const [x, l] of [[-.36, .14], [-.12, .2], [.36, .12]]) b.cap(.05, l, { p: [x, .3 - l / 2 + (x > 0 ? .02 : 0), .3], c: '#ff8a1a', c2: '#ff3a0a', ax: 'y', mat: 'g' });
    b.face(m, { y: -.08, z: .33, s: .68, ink: '#3a1404' });
  } },
  { n: 'Huevo de dragón', p: 'huevos de dragón', f: false, act: 'inf_incubar', build(b, m) {
    for (const [x, y, r] of [[-.52, -.7, .16], [.52, -.7, .16], [-.26, -.82, .14], [.26, -.82, .14]]) { b.sph(r, { p: [x, y, .1], s: [1.2, .8, 1], c: '#ff6a1a', c2: '#3a0a06', ax: 'r', k: .7, n: .3 }); }
    eggPiece(at(b, 0, .06, 0, .98));
    b.face(m, { y: -.18, z: .66, sph: .67, cy: -.12, s: .7, ink: '#2a0408', cheek: '#ff9a8a' });
  } },
  { n: 'Choripán tridente', p: 'choripanes tridente', f: false, act: 'inf_asar', build(b, m) {
    const IR = '#4a4a56', IR2 = '#1a1a22';
    b.cyl(.045, .045, 1.24, { p: [0, -.34, -.14], c: '#c8281a', c2: '#5a0a06', ax: 'y', mat: 'g' });
    b.tor(.32, .04, PI, { p: [0, .36, -.14], r: [0, 0, PI], c: IR, c2: IR2, ax: 'y', mat: 'x' });
    for (const x of [-.32, 0, .32]) { const y0 = x ? .36 : .04; b.cyl(.04, .04, .78 - y0, { p: [x, (y0 + .78) / 2, -.14], c: IR, mat: 'x' }); b.cyl(0, .09, .18, { p: [x, .86, -.14], c: '#6a6a78', c2: IR2, ax: 'y', mat: 'x' }); }
    b.cap(.32, .84, { p: [0, -.2, 0], r: [0, 0, PI / 2], c: '#f2b45a', c2: '#a8621e', ax: 'y', k: 1.3, n: .1 });
    b.cap(.17, 1.0, { p: [0, .06, .02], r: [0, 0, PI / 2], c: '#d23a1a', c2: '#5a0e06', ax: 'y', mat: 'g' });
    for (let i = 0; i < 4; i++) b.box(.03, .2, .02, { p: [-.42 + i * .28, .08, .19], r: [0, 0, .6], c: '#4a0a04' });
    for (const [x, y] of [[-.5, .2], [-.25, .22], [.05, .21], [.3, .22], [.52, .19], [-.12, .18], [.42, .17]]) b.sph(.032, { p: [x, y, .12], c: '#4ab83a', mat: 'g' });
    b.face(m, { y: -.27, z: .305, s: .56, ink: '#3a1404' });
  } },
  { n: 'Calaverita de azúcar', p: 'calaveritas de azúcar', f: true, act: 'inf_decorar', build(b, m) {
    skullPiece(b);
    b.face(m, { y: .14, z: .574, sph: .6, cy: .12, s: .78, ink: '#3a1030', cheek: '#ffa0c8' });
  } },
  { n: 'Volcán de puré', p: 'volcanes de puré', f: false, act: 'inf_erupcion', build(b, m) {
    const VOL = [[.001, -.64], [.66, -.64], [.7, -.58], [.64, -.48], [.55, -.28], [.46, -.05], [.38, .2], [.31, .42], [.27, .5], [.21, .5], [.15, .42], [.001, .4]];
    b.cyl(.66, .6, .06, { p: [0, -.68, 0], c: '#3a3440', c2: '#14101a', ax: 'r' });
    b.lathe(VOL, { c: '#fff0c8', c2: '#d8b880', ax: 'y', k: .7, n: .22 });
    for (const y of [-.42, -.12, .18]) b.tor(radAt(VOL, y) - .01, .025, TAU, { p: [0, y, 0], r: [PI / 2, 0, 0], c: '#fff8e0', c2: '#d8c08a', ax: 'z' });
    b.cyl(.24, .18, .06, { p: [0, .47, 0], c: '#ff9a1a', c2: '#c8360a', ax: 'r', mat: 'g' });
    for (const [a, y, l] of [[-.95, .26, .5], [-.35, .3, .34], [.45, .28, .44], [1.05, .3, .3]]) { const r = radAt(VOL, y); b.sph(.075, { p: [Math.sin(a) * (r + .01), y, Math.cos(a) * (r + .01)], s: [1.2, l / .15, .7], c: '#ffa01a', c2: '#b8300a', ax: 'y', mat: 'g' }); }
    for (const [x, y, r] of [[0, .62, .11], [-.13, .76, .08], [.12, .8, .07], [-.02, .9, .05]]) b.sph(r, { p: [x, y, 0], c: GLOW, c2: '#ff5a0a', ax: 'r', mat: 'g' });
    b.box(.18, .07, .1, { p: [.36, -.02, .38], r: [0, -.5, .1], c: '#ffe24a', c2: '#e8b81a', ax: 'y', mat: 'g' });
    b.face(m, { y: -.3, z: .56, sph: .56, cy: -.3, s: .62, ink: '#3a1a08' });
  } },
  { n: 'Pizza infernal', p: 'pizzas infernales', f: true, act: 'inf_horno', build(b, m) {
    const py = -.1;
    flame(b, -.44, .42, -.15, .3, .3); flame(b, .44, .42, -.15, .3, -.3); flame(b, 0, .5, -.18, .36);
    b.cyl(.78, .78, .1, { p: [0, py, 0], r: [PI / 2, 0, 0], c: '#f2b45a', c2: '#b0661e', ax: 'r', k: 2 });
    b.tor(.78, .09, TAU, { p: [0, py, .02], c: '#e8a048', c2: '#9a5a1a', ax: 'r', n: .15 });
    b.cyl(.7, .7, .04, { p: [0, py, .06], r: [PI / 2, 0, 0], c: '#e8401a', c2: '#a8200a', ax: 'r', mat: 'g' });
    b.cyl(.64, .64, .04, { p: [0, py, .09], r: [PI / 2, 0, 0], c: '#ffe07a', c2: '#f2a830', ax: 'r', k: 1.5, n: .12, mat: 'g' });
    for (let i = 0; i < 7; i++) { const a = PI / 2 + i * TAU / 7, x = Math.cos(a) * .48, y = py + Math.sin(a) * .48; b.cyl(.13, .13, .04, { p: [x, y, .12], r: [PI / 2, 0, 0], c: '#d8281a', c2: '#7a0a0a', ax: 'r', mat: 'g' }); b.sph(.025, { p: [x + .04, y + .03, .145], c: '#5a0606' }); }
    for (const [x, y] of [[-.3, py + .05], [.3, py + .08], [.02, py + .32]]) b.tor(.055, .022, TAU, { p: [x, y, .13], c: '#5ab83a', mat: 'g' });
    b.cap(.05, .12, { p: [.2, py - .76, .08], c: '#ffd85a', c2: '#f2a830', ax: 'y', mat: 'g' });
    b.face(m, { y: py - .04, z: .13, s: .62, ink: '#3a0a04' });
  } },
  { n: 'Torta del diablo', p: 'tortas del diablo', f: true, act: 'inf_velas', build(b, m) {
    b.cyl(.74, .7, .06, { p: [0, -.66, 0], c: '#3a3440', c2: '#14101a', ax: 'r' });
    b.cyl(.64, .66, .84, { p: [0, -.2, 0], c: '#5a2a1a', c2: '#2a0e08', ax: 'y', k: .8, n: .1 });
    for (const y of [-.42, -.1]) b.tor(.655, .035, TAU, { p: [0, y, 0], r: [PI / 2, 0, 0], c: '#ff3a3a', c2: '#b81020', ax: 'y', mat: 'g' });
    b.cyl(.67, .67, .08, { p: [0, .24, 0], c: '#3a140a', c2: '#1e0804', ax: 'r', mat: 'g' });
    for (const [x, l] of [[-.52, .1], [-.3, .18], [.0, .08], [.28, .16], [.5, .1]]) b.cap(.055, l, { p: [x, .18 - l / 2, Math.sqrt(.67 ** 2 - x * x) - .02], c: '#3a140a', mat: 'g' });
    for (const sd of [-1, 1]) b.cyl(0, .11, .36, { p: [sd * .36, .45, 0], r: [0, 0, -sd * .45], c: RED, c2: RED2, ax: 'y', mat: 'g' });
    b.cyl(.05, .05, .26, { p: [0, .41, 0], c: '#ffe0e8', c2: '#ff8aa8', ax: 'y' }); flame(b, 0, .55, 0, .22);
    for (const [x, z] of [[-.2, .4], [.22, .42], [.42, .12], [-.44, .1]]) b.sph(.05, { p: [x, .3, z], c: ['#ff3a3a', GLOW][(x > 0) | 0], mat: 'g' });
    b.tor(.16, .035, PI * 1.3, { p: [.76, -.18, .05], r: [0, 0, 3.49], c: RED, mat: 'g' });
    b.puff([[0, .16], [.1, 0], [0, .04], [-.1, 0]], .04, .03, { p: [.76, -.01, .05], r: [0, 0, 1.29], c: RED, c2: RED2, ax: 'y', mat: 'g' });
    b.face(m, { y: -.24, z: .65, sph: .65, cy: -.24, s: .66, ink: CREAM });
  } },
  { n: 'Caldero hirviendo', p: 'calderos hirviendo', f: false, act: 'inf_fiesta', build(b, m) {
    for (const x of [-.28, 0, .28]) flame(b, x, -.9, .1, .2);
    const POT = [[.001, -.66], [.32, -.68], [.6, -.56], [.76, -.32], [.8, -.02], [.74, .22], [.66, .32], [.74, .36], [.74, .44], [.62, .44], [.6, .3], [.001, .3]];
    b.lathe(POT, { c: '#4a4452', c2: '#15121a', ax: 'r', k: 1.2, mat: 'g' });
    for (const [x, z] of [[-.42, .2], [.42, .2], [0, -.3]]) b.sph(.1, { p: [x, -.68, z], s: [1, 1.2, 1], c: '#2a262e' });
    for (const sd of [-1, 1]) b.tor(.1, .03, TAU, { p: [sd * .82, .22, 0], c: '#5a5462', c2: '#2a262e', ax: 'y', mat: 'x' });
    b.cyl(.6, .6, .05, { p: [0, .38, 0], c: '#ff8a1a', c2: '#c8360a', ax: 'r', mat: 'g' });
    seg(b, -.45, .4, -.58, .7, -.1, .03, '#8a5a2c'); b.sph(.05, { p: [-.59, .72, -.1], c: '#6a3a18' });
    skullPiece(at(b, -.3, .54, .12, .24)); eggPiece(at(b, .06, .6, -.1, .24)); chiliPiece(at(b, .42, .57, .08, .24));
    for (const [x, z, r] of [[-.08, .35, .06], [.2, .3, .05], [-.5, .1, .045], [.5, -.1, .05], [.12, .1, .04]]) b.sph(r, { p: [x, .42, z], c: '#ffc060', c2: '#ff7a1a', ax: 'y', mat: 'g' });
    b.face(m, { y: -.2, z: .8, sph: .8, cy: -.05, s: .8, ink: CREAM });
  } },
];

// ---------- íconos de acción (radio ~22, t de 0 a 1) ----------
const flameIcon = (c, x, y, s, t) => { const f = Math.sin(t * 22 + x) * 1.5 * s; c.fillStyle = '#ff6a1a'; c.beginPath(); c.moveTo(x - 6 * s, y); c.quadraticCurveTo(x - 7 * s, y - 9 * s, x + f, y - 15 * s); c.quadraticCurveTo(x + 7 * s, y - 9 * s, x + 6 * s, y); c.fill(); c.fillStyle = '#ffd84a'; c.beginPath(); c.moveTo(x - 3 * s, y); c.quadraticCurveTo(x - 3.5 * s, y - 5 * s, x + f * .6, y - 9 * s); c.quadraticCurveTo(x + 3.5 * s, y - 5 * s, x + 3 * s, y); c.fill(); };
const ICONS = {
  inf_avivar(c, t) { // fuelle que aviva la brasa y saltan chispas
    const sq = Math.abs(Math.sin(t * 9));
    c.fillStyle = '#5a1a0a'; c.beginPath(); c.ellipse(8, 11, 11, 7, 0, 0, TAU); c.fill(); c.fillStyle = sq > .5 ? '#ffb020' : '#ff6a1a'; c.beginPath(); c.ellipse(8, 10, 8, 4.5, 0, 0, TAU); c.fill();
    c.save(); c.translate(-10, -7); c.rotate(.75); c.fillStyle = '#8a5a2c'; c.beginPath(); c.moveTo(-10, -3 - 4 * (1 - sq)); c.lineTo(5, -1.5); c.lineTo(5, 1.5); c.lineTo(-10, 3 + 4 * (1 - sq)); c.closePath(); c.fill(); c.fillStyle = '#5a5a66'; c.fillRect(5, -1.5, 6, 3); c.restore();
    c.fillStyle = '#ffe066'; for (let i = 0; i < 4; i++) { const k = (t * 2 + i * .25) % 1; c.beginPath(); c.arc(8 + Math.sin(i * 2.3) * k * 12, 6 - k * 22, 1.8 * (1 - k) + .4, 0, TAU); c.fill(); }
  },
  inf_freir(c, t) { // sartén de lava donde salta el chicharrón
    c.fillStyle = '#2a2630'; c.beginPath(); c.ellipse(0, 9, 17, 7, 0, 0, TAU); c.fill(); c.fillRect(15, 7, 9, 3); c.fillStyle = '#ff7a1a'; c.beginPath(); c.ellipse(0, 7, 14, 4.5, 0, 0, TAU); c.fill();
    const y = -Math.abs(Math.sin(t * 8)) * 10; c.save(); c.translate(-1, y + 2); c.rotate(Math.sin(t * 8) * .4); c.fillStyle = '#e8a048'; c.beginPath(); c.roundRect(-8, -5, 16, 9, 4); c.fill(); c.fillStyle = '#ffe0a0'; c.fillRect(-4, -3, 3, 2); c.fillRect(2, -1, 3, 2); c.restore();
    c.fillStyle = '#ffd84a'; for (let i = 0; i < 5; i++) { const yy = 6 - ((t * 26 + i * 3) % 8); c.beginPath(); c.arc(-11 + i * 5.5, yy, 1.5, 0, TAU); c.fill(); }
  },
  inf_incubar(c, t) { // huevo que tiembla sobre las llamas
    flameIcon(c, -8, 18, .8, t); flameIcon(c, 8, 18, .8, t + .3);
    const a = Math.sin(t * 30) * .15 * (Math.sin(t * PI * 2) > 0 ? 1 : .2); c.save(); c.translate(0, 8); c.rotate(a);
    c.fillStyle = '#d42a3a'; c.beginPath(); c.ellipse(0, -12, 9, 12, 0, 0, TAU); c.fill(); c.fillStyle = '#ff7a3a'; for (const [x, y] of [[-4, -16], [3, -10], [-2, -5], [5, -18]]) { c.beginPath(); c.arc(x, y, 1.6, 0, TAU); c.fill(); }
    c.strokeStyle = '#ffd23a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-6, -17); c.lineTo(-2, -14); c.lineTo(1, -18); c.lineTo(5, -15); c.stroke(); c.restore();
  },
  inf_asar(c, t) { // choripán en el tridente, girando sobre el fuego
    flameIcon(c, 0, 20, 1, t);
    c.save(); c.translate(0, -2); c.rotate(-.4 + Math.sin(t * 6) * .15); c.strokeStyle = '#5a5a66'; c.lineWidth = 2; c.beginPath(); c.moveTo(-20, 0); c.lineTo(12, 0); c.moveTo(12, -5); c.lineTo(12, 5); c.moveTo(12, -5); c.lineTo(20, -5); c.moveTo(12, 0); c.lineTo(20, 0); c.moveTo(12, 5); c.lineTo(20, 5); c.stroke();
    c.fillStyle = '#c8381a'; c.beginPath(); c.roundRect(-8, -4, 16, 8, 4); c.fill(); c.strokeStyle = '#4a0a04'; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(-5 + i * 5, -3); c.lineTo(-3 + i * 5, 3); } c.stroke(); c.restore();
  },
  inf_decorar(c, t) { // manga de azúcar que pinta puntitos en la calaverita
    c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(0, 2, 13, 0, TAU); c.fill(); c.fillRect(-7, 10, 14, 7); c.fillStyle = '#3a1030'; c.beginPath(); c.arc(-5, 1, 3, 0, TAU); c.arc(5, 1, 3, 0, TAU); c.fill();
    const n = Math.floor(t * 5) % 6, D = [[-9, -6, '#ff5aa0'], [0, -8, '#ffd23a'], [9, -6, '#3ac8e8'], [-10, 6, '#7ad040'], [10, 6, '#ff7a1a']];
    for (let i = 0; i < n && i < 5; i++) { c.fillStyle = D[i][2]; c.beginPath(); c.arc(D[i][0], D[i][1], 2, 0, TAU); c.fill(); }
    const T = D[Math.min(n, 4)]; c.save(); c.translate(T[0] + 3, T[1] - 4); c.rotate(.6); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-5, -14); c.lineTo(5, -14); c.closePath(); c.fill(); c.strokeStyle = '#d8c8d8'; c.lineWidth = 1; c.stroke(); c.restore();
  },
  inf_erupcion(c, t) { // volcán de puré que escupe salsa de lava
    c.fillStyle = '#f6e2b0'; c.beginPath(); c.moveTo(-18, 18); c.lineTo(-5, -4); c.lineTo(5, -4); c.lineTo(18, 18); c.closePath(); c.fill(); c.fillStyle = '#ff8a1a'; c.beginPath(); c.moveTo(-5, -4); c.lineTo(5, -4); c.lineTo(3, 4); c.lineTo(-1, 2); c.lineTo(-3, 6); c.closePath(); c.fill();
    for (let i = 0; i < 4; i++) { const k = (t * 1.8 + i * .25) % 1, x = (i - 1.5) * 6 * k, y = -6 - Math.sin(k * PI) * 16; c.fillStyle = i % 2 ? '#ffd23a' : '#ff6a1a'; c.beginPath(); c.arc(x, y, 3 * (1 - k * .5), 0, TAU); c.fill(); }
  },
  inf_horno(c, t) { // horno de piedra con la pizza adentro y el fuego que baila
    c.fillStyle = '#5a2a22'; c.beginPath(); c.arc(0, 4, 18, PI, 0); c.lineTo(18, 16); c.lineTo(-18, 16); c.closePath(); c.fill();
    c.fillStyle = '#1a0a08'; c.beginPath(); c.arc(0, 10, 10, PI, 0); c.lineTo(10, 16); c.lineTo(-10, 16); c.closePath(); c.fill();
    flameIcon(c, -4, 16, .55, t); flameIcon(c, 5, 16, .5, t + .4);
    const x = Math.sin(t * PI * 2) * 3; c.fillStyle = '#f2b45a'; c.beginPath(); c.ellipse(x, 14, 9, 2.5, 0, 0, TAU); c.fill(); c.fillStyle = '#d8281a'; for (const dx of [-4, 1, 5]) { c.beginPath(); c.arc(x + dx, 13.5, 1.4, 0, TAU); c.fill(); }
  },
  inf_velas(c, t) { // torta de chocolate con cuernitos y su vela que titila
    c.fillStyle = '#5a2a1a'; c.fillRect(-14, 2, 28, 14); c.fillStyle = '#ff3a3a'; c.fillRect(-14, 8, 28, 2); c.fillStyle = '#3a140a'; c.beginPath(); c.ellipse(0, 2, 14, 3.5, 0, 0, TAU); c.fill();
    c.fillStyle = '#e8201a'; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(d * 6, 0); c.lineTo(d * 12, -9); c.lineTo(d * 11, 0); c.closePath(); c.fill(); }
    c.fillStyle = '#ffe0e8'; c.fillRect(-1.5, -8, 3, 9); flameIcon(c, 0, -8, .55 + Math.sin(t * 18) * .08, t);
  },
  inf_fiesta(c, t) { // tridente que baila entre burbujas de caldero
    c.fillStyle = '#2a262e'; c.beginPath(); c.arc(0, 6, 14, 0, PI); c.fill(); c.fillStyle = '#ff8a1a'; c.beginPath(); c.ellipse(0, 6, 14, 3.5, 0, 0, TAU); c.fill();
    c.fillStyle = '#ffc060'; for (let i = 0; i < 4; i++) { const k = (t * 2.5 + i * .25) % 1; c.beginPath(); c.arc(-9 + i * 6, 4 - k * 14, 1.2 + k * 2.4, 0, TAU); c.fill(); }
    c.save(); c.translate(12, -4); c.rotate(Math.sin(t * 10) * .35); c.strokeStyle = '#e8201a'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 14); c.lineTo(0, -10); c.moveTo(-5, -10); c.lineTo(5, -10); c.moveTo(-5, -10); c.lineTo(-5, -17); c.moveTo(5, -10); c.lineTo(5, -17); c.moveTo(0, -10); c.lineTo(0, -18); c.stroke(); c.restore();
  },
};

export const RECIPE = { id: 'infierno', name: 'La cocina del infierno', scene: 'infierno', models: MODELS, icons: ICONS };
