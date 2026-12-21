// La cantina galáctica en 3D: de la gota de baba a la galaxia en bandeja.
// Cada paso es lo que sale de cocinar dos del anterior; "act" es el globito de la acción.
// Cada modelo cabe en un círculo de radio 1 y mira a la cámara (+z). build(b, m): m = expresión.
const PI = Math.PI, TAU = PI * 2;
const CREAM = '#fff3df';
const SLIME = '#8aff5a', SLIME2 = '#2aa838', VIO = '#b070ff', VIO2 = '#5a1eb0', CY = '#6af2ff', CY2 = '#1a8ac0', PINK = '#ff6ad0', PINK2 = '#b0207a', GOLD = '#ffc45a', GOLD2 = '#c8641a';
const POP = [PINK, CY, '#ffe84a', SLIME, VIO];
// radio de un perfil de torno (lathe) a la altura y
const profR = (P, y) => { for (let i = 1; i < P.length; i++) { const [r0, y0] = P[i - 1], [r1, y1] = P[i]; if (y1 !== y0 && (y - y0) * (y - y1) <= 0) return r0 + (r1 - r0) * (y - y0) / (y1 - y0); } return 0; };
// bolita pegada a la cara delantera de un sólido de torno (P desplazado en cy)
const onLathe = (b, P, cy, x, y, r, o) => { const R0 = profR(P, y - cy); if (R0 <= Math.abs(x)) return; b.sph(r, { s: [1, 1, .5], ...o, p: [x, y, Math.sqrt(R0 * R0 - x * x)] }); };
const starPts = (R0, r0, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = PI / 2 + i * PI / n, q = i % 2 ? r0 : R0; return [Math.cos(a) * q, Math.sin(a) * q]; });
const stick = (b, x, y0, y1, z, c = '#c8ccd8') => b.cyl(.018, .018, y1 - y0, { p: [x, (y0 + y1) / 2, z], c, mat: 'x' });

const DROP = [[.001, -.82], [.42, -.76], [.64, -.52], [.7, -.2], [.58, .14], [.36, .48], [.12, .8], [.001, .92]];
const EGG = [[.001, -.9], [.42, -.84], [.64, -.6], [.72, -.2], [.66, .2], [.48, .58], [.22, .84], [.001, .9]];
const CAP = [[.001, -.02], [.82, -.02], [.96, .08], [.9, .3], [.7, .52], [.4, .68], [.001, .74]];
const GAL = [[.001, -.62], [.66, -.62], [.69, -.48], [.68, -.2], [.56, .08], [.33, .28], [.001, .34]];
const TP = [[-.36, -.44, .42], [-.3, -.14, .38], [-.16, .12, .33], [.05, .32, .28], [.3, .44, .23], [.52, .38, .19], [.64, .18, .16], [.58, -.02, .13], [.42, -.08, .1], [.3, .02, .08], [.32, .14, .06]];

const MODELS = [
  { n: 'Gota de baba', p: 'gotas de baba', f: true, act: null, build(b, m) {
    b.lathe(DROP, { s: [1, 1, .85], c: SLIME, c2: SLIME2, ax: 'r', k: 1.4, mat: 'g' });
    b.sph(.12, { p: [-.28, .25, .42], s: [.7, 1.3, .4], r: [0, 0, -.4], c: '#eaffd8', mat: 'g' });
    b.sph(.05, { p: [.3, .05, .48], c: '#d8ffc0', mat: 'g' }); b.sph(.035, { p: [.38, -.12, .5], c: '#d8ffc0', mat: 'g' });
    b.sph(.12, { p: [.44, -.72, .12], s: [1, 1.2, 1], c: SLIME, c2: SLIME2, ax: 'r', mat: 'g' }); b.sph(.07, { p: [-.5, -.74, .16], c: SLIME, c2: SLIME2, ax: 'r', mat: 'g' });
    b.face(m, { y: -.28, z: .58, sph: .6, cy: -.25, s: .72 });
  } },
  { n: 'Ojo saltarín', p: 'ojos saltarines', f: false, act: 'ali_saltar', build(b, m) {
    for (let i = 0; i < 4; i++) b.tor(.2, .04, TAU, { p: [0, -.6 - i * .08, 0], r: [PI / 2 + (i % 2 ? .18 : -.18), 0, 0], c: '#d8e0f0', mat: 'x' });
    b.cyl(.26, .3, .07, { p: [0, -.9, 0], c: VIO, c2: VIO2, ax: 'y' });
    b.sph(.68, { p: [0, .1, 0], c: '#fffaf2', c2: '#ffbcd8', ax: 'r', k: 2.6, mat: 'g' });
    const r = [PI / 2 - .42, 0, 0];
    b.cyl(.27, .27, .06, { p: [0, .38, .6], r, c: CY, c2: CY2, ax: 'r', mat: 'g' });
    b.cyl(.13, .13, .07, { p: [0, .385, .625], r, c: '#1a1030', mat: 'g' });
    b.sph(.05, { p: [-.08, .47, .66], c: '#ffffff', mat: 'g' });
    for (const [x, y, a] of [[-.58, .2, .4], [.58, .2, -.4], [-.52, -.12, -.3]]) b.box(.2, .018, .02, { p: [x, y, Math.sqrt(Math.max(0, .46 - x * x - (y - .1) ** 2)) + .02], r: [0, 0, a], c: '#ff5a7a' });
    b.face(m, { y: -.22, z: .68, sph: .68, cy: .1, s: .58 });
  } },
  { n: 'Tentáculo', p: 'tentáculos', f: false, act: 'ali_menear', build(b, m) {
    for (let i = 0; i < TP.length - 1; i++) for (let k = 0; k < 3; k++) {
      const u = k / 3, [x0, y0, r0] = TP[i], [x1, y1, r1] = TP[i + 1];
      b.sph(r0 + (r1 - r0) * u, { p: [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, 0], s: [1, 1, .85], c: VIO, c2: VIO2, ax: 'r', k: 1.3 });
    }
    b.sph(.07, { p: [.32, .14, 0], c: VIO, c2: VIO2, ax: 'r' });
    for (let i = 2; i < 9; i++) { const [x, y, r] = TP[i], dx = .42 - x, dy = .14 - y, L = Math.hypot(dx, dy) || 1; b.tor(r * .28, r * .09, TAU, { p: [x + dx / L * r * .45, y + dy / L * r * .45, r * .85 * .82], c: '#ffb8ee', mat: 'g' }); }
    for (const [x, y] of [[-.5, -.2], [-.12, .3], [.2, .5]]) b.sph(.05, { p: [x, y, .2], s: [1, 1, .5], c: '#d8a8ff' });
    b.face(m, { x: -.36, y: -.48, z: .36, sph: .4, cy: -.44, s: .55, ink: CREAM });
  } },
  { n: 'Huevo alien', p: 'huevos alien', f: false, act: 'ali_empollar', build(b, m) {
    b.lathe(EGG, { c: '#9af6ff', c2: '#8a4ae0', ax: 'y', k: 1.1, mat: 'g' });
    for (const [x, y, r] of [[-.4, .35, .1], [.3, .55, .08], [.46, .08, .12], [-.56, -.2, .09], [.16, -.64, .1], [-.26, -.66, .08], [.05, .74, .06], [.56, -.38, .07], [-.18, .58, .07]]) onLathe(b, EGG, 0, x, y, r, { c: PINK, c2: PINK2, ax: 'r', mat: 'g' });
    b.sph(.1, { p: [-.3, .42, .56], s: [.7, 1.3, .4], r: [0, 0, -.5], c: '#ffffff', mat: 'g' });
    for (const [x, y, r] of [[-.38, -.8, .13], [.42, -.78, .11], [0, -.88, .09]]) b.sph(r, { p: [x, y, .3], s: [1.25, .7, 1], c: '#a89ac8', c2: '#5a4a7a', ax: 'r' });
    b.face(m, { y: -.14, z: .72, sph: .72, cy: -.16, s: .78 });
  } },
  { n: 'Hongo lunar', p: 'hongos lunares', f: false, act: 'ali_brotar', build(b, m) {
    b.lathe([[.001, -.88], [.42, -.88], [.46, -.8], [.38, -.5], [.34, -.2], [.36, .08], [.001, .08]], { c: '#fff4e6', c2: '#d8c0f4', ax: 'r', k: 1.5 });
    b.cyl(.8, .8, .04, { p: [0, .07, 0], c: '#f0dcff', c2: '#a87ad8', ax: 'r' });
    b.lathe(CAP, { p: [0, .1, 0], c: '#d88aff', c2: VIO2, ax: 'y', k: 1.3 });
    for (const [x, y, r] of [[-.52, .4, .13], [.08, .66, .11], [.56, .38, .12], [-.14, .44, .09], [.3, .58, .08], [-.76, .22, .07], [.8, .2, .07]]) onLathe(b, CAP, .1, x, y, r, { c: '#e8ffff', c2: CY, ax: 'r', mat: 'g' });
    b.lathe([[.001, -.78], [.1, -.78], [.08, -.58], [.001, -.58]], { p: [.5, 0, .2], c: '#fff4e6', c2: '#d8c0f4', ax: 'r' });
    b.sph(.2, { p: [.5, -.56, .2], s: [1, .62, 1], c: '#9af0ff', c2: CY2, ax: 'y' });
    for (const [i, x] of [-.45, -.32, .3].entries()) { b.box(.03, .14 + (i % 2) * .06, .03, { p: [x, -.76, .3], r: [0, 0, (i % 2 ? .3 : -.3)], c: SLIME, c2: SLIME2, ax: 'y' }); }
    b.face(m, { y: -.42, z: .38, sph: .38, cy: -.42, s: .56 });
  } },
  { n: 'Estrella frita', p: 'estrellas fritas', f: true, act: 'ali_freir', build(b, m) {
    b.puff(starPts(.84, .42), .28, .14, { c: '#ffd86a', c2: '#d8741a', ax: 'r', k: 1.3, n: .3, mat: 'g' });
    b.puff(starPts(.64, .36), .04, .06, { p: [0, 0, .25], c: '#b8ff7a', c2: '#3ac83a', ax: 'r', mat: 'g' });
    for (let i = 0; i < 5; i++) { const a = PI / 2 + i * TAU / 5; b.box(.12, .035, .03, { p: [Math.cos(a) * .46, Math.sin(a) * .46, .36], r: [0, 0, a * 2.3], c: POP[i], mat: 'g' }); b.box(.1, .035, .03, { p: [Math.cos(a + .35) * .34, Math.sin(a + .35) * .34 + .04, .36], r: [0, 0, a * 1.7], c: POP[(i + 2) % 5], mat: 'g' }); }
    for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + .3; b.sph(.05, { p: [Math.cos(a) * .58, Math.sin(a) * .58, .26], c: '#ffe8a0', c2: '#e8a030', ax: 'r' }); }
    b.face(m, { y: -.08, z: .36, s: .66 });
  } },
  { n: 'Planeta relleno', p: 'planetas rellenos', f: false, act: 'ali_rellenar', build(b, m) {
    b.sph(.7, { p: [0, .08, 0], c: '#ffbe6a', c2: '#c8601e', ax: 'r', k: 1.6, n: .12 });
    b.lathe(Array.from({ length: 10 }, (_, i) => { const a = .38 + i / 9 * (PI / 2 - .38); return [Math.max(.001, Math.cos(a) * .72), Math.sin(a) * .72]; }), { p: [0, .08, 0], c: '#d090ff', c2: VIO2, ax: 'y', k: .8, mat: 'g' });
    for (const th of [-1.15, -.75, -.38, .38, .75, 1.15]) { const L = .08 + Math.abs(Math.sin(th * 7)) * .1; b.cap(.055, L, { p: [Math.sin(th) * .68, .33 - L / 2, Math.cos(th) * .68], c: '#c47aff', mat: 'g' }); }
    for (let i = 0; i < 8; i++) { const th = -1 + i * .28, ph = .55 + (i % 3) * .12; b.box(.07, .025, .025, { p: [Math.sin(th) * Math.cos(ph) * .74, .08 + Math.sin(ph) * .74, Math.cos(th) * Math.cos(ph) * .74], r: [0, 0, i * 1.1], c: POP[i % 5], mat: 'g' }); }
    b.sph(.14, { p: [-.58, -.12, .3], s: [.6, 1, 1], c: PINK, c2: PINK2, ax: 'r', mat: 'g' });
    b.tor(.9, .068, TAU, { p: [0, .02, 0], r: [PI / 2 + .45, 0, .2], c: CY, c2: CY2, ax: 'y', mat: 'g' });
    b.sph(.11, { p: [.66, .56, -.1], c: '#fff4b0', c2: '#d8b84a', ax: 'r' }); b.sph(.03, { p: [.63, .58, .0], c: '#c8a83a' });
    b.face(m, { y: .0, z: .7, sph: .7, cy: .08, s: .64 });
  } },
  { n: 'Platillo volador', p: 'platillos voladores', f: false, act: 'ali_abducir', build(b, m) {
    b.lathe([[.001, -.62], [.5, -.62], [.76, -.55], [.88, -.43], [.9, -.32], [.001, -.32]], { c: GOLD, c2: GOLD2, ax: 'y', mat: 'g' });
    b.cyl(.94, .94, .14, { p: [0, -.25, 0], c: '#8a4422', c2: '#4a1e0a', ax: 'r', n: .25 });
    for (let i = 0; i < 9; i++) { const th = -1.3 + i * 2.6 / 8; b.sph(.06, { p: [Math.sin(th) * .92, -.25, Math.cos(th) * .92], c: POP[i % 5], mat: 'g' }); }
    b.box(1.3, .04, 1.3, { p: [0, -.16, 0], r: [0, PI / 4, 0], c: '#ffd23a', c2: '#f0a01a', ax: 'r' });
    for (let i = 0; i < 18; i++) { const a = i * TAU / 18; b.sph(.13, { p: [Math.cos(a) * .82, -.12 + (i % 2) * .03, Math.sin(a) * .82], s: [1, .42, 1], r: [0, -a, 0], c: '#a8ff6a', c2: '#3ab03a', ax: 'r' }); }
    b.sph(.72, { p: [0, -.12, 0], s: [1.15, .8, 1.05], c: '#ffd07a', c2: GOLD2, ax: 'r', k: 1.5, mat: 'g' });
    for (const [x, y] of [[-.4, .32], [-.12, .4], [.2, .38], [.45, .28], [-.64, .12], [.66, .1]]) { const q = 1 - (x / .83) ** 2 - ((y + .12) / .576) ** 2; b.sph(.05, { p: [x, y, Math.sqrt(Math.max(0, q)) * .756], s: [1.5, .8, .6], r: [0, 0, x * 2], c: CREAM }); }
    b.sph(.26, { p: [0, .48, -.06], c: '#d8fdff', c2: '#3ab8e0', ax: 'r', mat: 'g' }); b.sph(.06, { p: [-.08, .58, .14], c: '#ffffff', mat: 'g' });
    stick(b, 0, .72, .9, -.06); b.sph(.06, { p: [0, .93, -.06], c: PINK, mat: 'g' });
    b.face(m, { y: .06, z: .71, sph: .72, cy: -.05, s: .62 });
  } },
  { n: 'Cometa flambeado', p: 'cometas flambeados', f: false, act: 'ali_flamear', build(b, m) {
    const H = [.28, -.28];
    for (let j = 0; j < 5; j++) {
      const ang = PI / 4 + (j - 2) * .22, L = [.9, 1.1, 1.25, 1.1, .9][j], dx = -Math.sin(ang), dy = Math.cos(ang), d = .42 + .32 * L;
      b.sph(.3, { p: [H[0] + dx * d, H[1] + dy * d, -.15 - Math.abs(j - 2) * .05], s: [.55, 1.25 * L, .5], r: [0, 0, ang], c: '#8a4aff', c2: '#7af4ff', ax: 'y', mat: 'g' });
      if (j % 2) b.sph(.2, { p: [H[0] + dx * (d - .12), H[1] + dy * (d - .12), 0], s: [.5, 1.2, .5], r: [0, 0, ang], c: '#6af2ff', c2: '#f0ffff', ax: 'y', mat: 'g' });
    }
    for (const [x, y, s] of [[-.7, .32, 1], [-.22, .78, .8], [-.5, .62, .7], [.1, .55, .6], [-.62, -.05, .6]]) { b.box(.09 * s, .09 * s, .03, { p: [x, y, .1], r: [0, 0, PI / 4], c: '#fff6a0', mat: 'g' }); b.box(.04 * s, .16 * s, .03, { p: [x, y, .1], c: '#fff6a0', mat: 'g' }); }
    b.sph(.52, { p: [H[0], H[1], 0], c: '#ff8ac0', c2: PINK2, ax: 'r', k: 1.4, mat: 'g' });
    for (const hh of [.2, .34]) b.tor(Math.sqrt(.27 - hh * hh), .024, TAU, { p: [H[0], H[1] + hh, 0], r: [PI / 2 - .15, 0, .2], c: '#5a1e2a', mat: 'g' });
    b.sph(.16, { p: [.5, .12, .2], s: [1, .8, 1], c: '#fff8f0', c2: '#e8dcd0', ax: 'r' }); b.sph(.08, { p: [.52, .26, .24], c: '#ff2a4a', mat: 'g' });
    b.face(m, { x: .28, y: -.38, z: .52, sph: .52, cy: -.28, s: .66 });
  } },
  { n: 'Galaxia en bandeja', p: 'galaxias en bandeja', f: true, act: 'ali_fiesta', build(b, m) {
    b.cyl(.74, .68, .08, { p: [0, -.68, 0], c: '#e8ecf6', c2: '#8a90a8', ax: 'r', mat: 'x' });
    b.tor(.74, .035, TAU, { p: [0, -.64, 0], r: [PI / 2, 0, 0], c: '#f4f6fc', mat: 'x' });
    b.lathe(GAL, { c: '#7a4af0', c2: '#1a0a4a', ax: 'r', k: 1.1, mat: 'g' });
    for (let arm = 0; arm < 2; arm++) for (let j = 0; j < 14; j++) {
      const a = arm * PI + j * .42, rad = .32 + j * .025, x = Math.cos(a) * rad, y = -.24 + Math.sin(a) * rad * .8;
      if (y > -.6) onLathe(b, GAL, 0, x, y, .075 - j * .003, { c: j < 4 ? '#fff0ff' : j < 9 ? PINK : CY, mat: 'g' });
    }
    for (const [x, y] of [[-.55, .0], [.5, -.02], [-.2, .2], [.25, .18], [-.62, -.45], [.64, -.48], [0, .3]]) onLathe(b, GAL, 0, x, y, .025, { c: '#ffffff', mat: 'g' });
    for (const th of [-1.1, -.6, .6, 1.1]) b.sph(.07, { p: [Math.sin(th) * .71, -.58, Math.cos(th) * .71], c: POP[Math.round(th * 3 + 5) % 5], mat: 'g' });
    stick(b, -.36, .2, .42, 0); b.sph(.14, { p: [-.36, .48, 0], c: '#ffb04a', c2: '#d8501a', ax: 'r', mat: 'g' }); b.tor(.23, .025, TAU, { p: [-.36, .48, 0], r: [PI / 2 + .4, 0, .3], c: CY, mat: 'g' });
    stick(b, .4, .16, .5, 0); b.puff(starPts(.16, .07), .04, .03, { p: [.4, .58, 0], c: '#ffe84a', c2: '#f0a01a', ax: 'r', mat: 'g' });
    stick(b, 0, .3, .66, -.1); b.tor(.11, .045, PI * 1.25, { p: [0, .74, -.1], r: [0, 0, PI * .35], c: '#fff4b0', mat: 'g' });
    b.face(m, { y: -.26, z: .68, sph: .68, cy: -.26, s: .6, ink: CREAM });
  } },
];

// ---------- íconos de acción (radio ~22, t de 0 a 1) ----------
const ICONS = {
  ali_saltar(c, t) { // ojo que rebota sobre su resorte
    const y = -Math.abs(Math.sin(t * PI * 4)) * 9; c.strokeStyle = '#c8d0e0'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 18);
    for (let i = 1; i <= 6; i++) c.lineTo(i % 2 ? -5 : 5, 18 - i * (10 + y) / 6); c.stroke(); c.fillStyle = '#b070ff'; c.fillRect(-7, 17, 14, 3);
    c.fillStyle = '#fffaf2'; c.beginPath(); c.arc(0, -1 + y, 10, 0, TAU); c.fill(); c.fillStyle = '#4ad8ff'; c.beginPath(); c.arc(0, -3 + y, 5, 0, TAU); c.fill(); c.fillStyle = '#1a1030'; c.beginPath(); c.arc(0, -3 + y, 2.4, 0, TAU); c.fill();
  },
  ali_menear(c, t) { // tentáculo que se menea
    for (let i = 0; i < 9; i++) { const u = i / 8, x = -10 + u * 14 + Math.sin(t * 12 - i * .7) * 6 * u, y = 16 - u * 30; c.fillStyle = i % 2 ? '#9a5aee' : '#b070ff'; c.beginPath(); c.arc(x, y, 7 - u * 5, 0, TAU); c.fill(); if (i > 1 && i < 7) { c.fillStyle = '#ffb8ee'; c.beginPath(); c.arc(x + 3 - u * 2, y, 1.6, 0, TAU); c.fill(); } }
  },
  ali_empollar(c, t) { // huevo que se mece y se raja
    const a = Math.sin(t * 16) * .22; c.save(); c.translate(0, 14); c.rotate(a); c.fillStyle = '#7ae8f8'; c.beginPath(); c.ellipse(0, -13, 11, 14, 0, 0, TAU); c.fill();
    c.fillStyle = '#ff6ad0'; for (const [x, y] of [[-5, -18], [4, -10], [-2, -4], [6, -20]]) { c.beginPath(); c.arc(x, y, 2.2, 0, TAU); c.fill(); }
    c.strokeStyle = '#2a1050'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-9, -16); for (let i = 1; i <= 6; i++) c.lineTo(-9 + i * 3, -16 + (i % 2 ? -3 : 1)); c.stroke(); c.restore();
    c.fillStyle = '#fff6a0'; for (let i = 0; i < 3; i++) { const k = (t * 3 + i / 3) % 1; c.globalAlpha = 1 - k; c.beginPath(); c.arc(-14 + i * 14, -12 - k * 8, 1.8, 0, TAU); c.fill(); } c.globalAlpha = 1;
  },
  ali_brotar(c, t) { // hongo que crece con luz de luna
    const s = .55 + .45 * Math.abs(Math.sin(t * PI * 2)); c.fillStyle = '#fff6c0'; c.beginPath(); c.arc(12, -14, 6, PI / 2, PI * 1.5); c.ellipse(12, -14, 3, 6, 0, -PI / 2, PI / 2, true); c.fill();
    c.fillStyle = '#5a3a8a'; c.fillRect(-18, 15, 36, 4); c.save(); c.translate(-2, 16); c.scale(s, s);
    c.fillStyle = '#fff4e6'; c.fillRect(-4, -16, 8, 16); c.fillStyle = '#c87aff'; c.beginPath(); c.ellipse(0, -16, 15, 11, 0, PI, 0); c.fill();
    c.fillStyle = '#9af6ff'; for (const [x, y] of [[-7, -20], [2, -24], [8, -19]]) { c.beginPath(); c.arc(x, y, 2.4, 0, TAU); c.fill(); } c.restore();
  },
  ali_freir(c, t) { // estrella que se fríe en la sartén
    c.fillStyle = '#3a3a48'; c.beginPath(); c.ellipse(0, 9, 17, 7, 0, 0, TAU); c.fill(); c.fillRect(15, 7, 9, 3); c.fillStyle = '#9aff6a'; c.beginPath(); c.ellipse(0, 7, 14, 4.5, 0, 0, TAU); c.fill();
    const y = Math.sin(t * 10) * 2 - 3; c.save(); c.translate(0, y); c.rotate(t * 1.5); c.fillStyle = '#ffc84a'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = i % 2 ? 4.5 : 10; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); c.restore();
    c.fillStyle = '#f0ffe0'; for (let i = 0; i < 6; i++) { const yy = 7 - ((t * 26 + i * 3) % 8); c.beginPath(); c.arc(-12 + i * 5, yy, 1.5, 0, TAU); c.fill(); }
  },
  ali_rellenar(c, t) { // manga que rellena el planeta con betún morado
    c.fillStyle = '#ffb860'; c.beginPath(); c.arc(-2, 8, 11, 0, TAU); c.fill(); c.strokeStyle = '#4ad8ff'; c.lineWidth = 2.4; c.beginPath(); c.ellipse(-2, 9, 17, 4.5, -.2, 0, TAU); c.stroke();
    const sq = Math.abs(Math.sin(t * 9)); c.save(); c.translate(10, -12); c.rotate(.6); c.fillStyle = '#f4f0ff'; c.beginPath(); c.moveTo(-7 + sq, -10); c.lineTo(7 - sq, -10); c.lineTo(1.5, 8); c.lineTo(-1.5, 8); c.closePath(); c.fill(); c.restore();
    c.fillStyle = '#c070ff'; for (let i = 0; i < 3; i++) { const k = (t * 4 + i / 3) % 1; c.beginPath(); c.arc(5 - k * 6, -3 + k * 6, 2.2, 0, TAU); c.fill(); }
  },
  ali_abducir(c, t) { // platillo que sube la hamburguesa con su rayo
    const p = .5 + .5 * Math.sin(t * 14); c.fillStyle = `rgba(140,255,240,${.25 + p * .25})`; c.beginPath(); c.moveTo(-5, -10); c.lineTo(5, -10); c.lineTo(14, 18); c.lineTo(-14, 18); c.fill();
    c.fillStyle = '#c8fdff'; c.beginPath(); c.ellipse(0, -16, 6, 5, 0, PI, 0); c.fill(); c.fillStyle = '#9aa2c0'; c.beginPath(); c.ellipse(0, -14, 16, 4.5, 0, 0, TAU); c.fill();
    c.fillStyle = ['#ff6ad0', '#ffe84a', '#8aff5a'][Math.floor(t * 12) % 3]; for (const x of [-10, 0, 10]) { c.beginPath(); c.arc(x, -13, 1.6, 0, TAU); c.fill(); }
    const y = 14 - ((t * 1.5) % 1) * 18; c.fillStyle = '#ffc45a'; c.beginPath(); c.ellipse(0, y - 2, 6, 3, 0, PI, 0); c.fill(); c.fillStyle = '#6a3018'; c.fillRect(-6, y - 2, 12, 2.5); c.fillStyle = '#ffc45a'; c.fillRect(-6, y + .5, 12, 2);
  },
  ali_flamear(c, t) { // bola de postre con llama azul de cometa
    for (let i = 0; i < 5; i++) { const f = Math.sin(t * 20 + i * 1.7) * 2.5, a = -2.35 + (i - 2) * .25, L = 16 + (i % 2) * 4 + f; c.fillStyle = i % 2 ? 'rgba(122,244,255,.9)' : 'rgba(138,74,255,.85)'; c.beginPath(); c.moveTo(4 + Math.cos(a + 1.3) * 6, 4 + Math.sin(a + 1.3) * 6); c.quadraticCurveTo(4 + Math.cos(a) * L * .7 + f, 4 + Math.sin(a) * L * .7, 4 + Math.cos(a) * L * 1.2, 4 + Math.sin(a) * L * 1.2); c.lineTo(4 + Math.cos(a - 1.3) * 6, 4 + Math.sin(a - 1.3) * 6); c.fill(); }
    c.fillStyle = '#ff8ac0'; c.beginPath(); c.arc(4, 4, 9, 0, TAU); c.fill(); c.fillStyle = '#fff8f0'; c.beginPath(); c.arc(8, -3, 3.5, 0, TAU); c.fill(); c.fillStyle = '#ff2a4a'; c.beginPath(); c.arc(8, -6.5, 1.8, 0, TAU); c.fill();
  },
  ali_fiesta(c, t) { // galaxia que gira entre estrellitas
    c.save(); c.rotate(t * 4); for (let arm = 0; arm < 2; arm++) for (let j = 0; j < 9; j++) { const a = arm * PI + j * .5, r = 3 + j * 1.7; c.fillStyle = j < 3 ? '#fff0ff' : j < 6 ? '#ff6ad0' : '#6af2ff'; c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r * .75, 2.6 - j * .18, 0, TAU); c.fill(); } c.restore();
    c.fillStyle = '#fff6a0'; for (let i = 0; i < 4; i++) { const k = Math.abs(Math.sin(t * 9 + i * 1.3)), a = i * PI / 2 + .6; c.save(); c.translate(Math.cos(a) * 18, Math.sin(a) * 16); c.rotate(PI / 4); c.fillRect(-1.5 * k - .5, -1.5 * k - .5, 3 * k + 1, 3 * k + 1); c.restore(); }
  },
};

export const RECIPE = { id: 'alien', name: 'La cantina galáctica', scene: 'alien', models: MODELS, icons: ICONS };
