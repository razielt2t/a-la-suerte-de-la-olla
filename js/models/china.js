// El barrio chino en 3D: del grano de arroz al pato laqueado.
// Cada paso es lo que sale de cocinar dos del anterior; "act" es el globito de la acción.
// Cada modelo cabe en un círculo de radio 1 y mira a la cámara (+z). build(b, m): m = expresión.
const PI = Math.PI, TAU = PI * 2;
const CREAM = '#fff3df';
const arcPts = (r, cy, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [Math.cos(a) * r, cy + Math.sin(a) * r]; });
// palito entre dos puntos del plano (z fijo); r0 = radio en el punto final, r1 = en el inicial
const seg = (b, x0, y0, x1, y1, z, r0, r1, o) => b.cyl(r0, r1, Math.hypot(x1 - x0, y1 - y0), { ...o, p: [(x0 + x1) / 2, (y0 + y1) / 2, z], r: [0, 0, Math.atan2(y1 - y0, x1 - x0) - PI / 2] });
// grano de arroz: elipsoide alargado, blanco perla
const grain = (b, x, y, z, s, rz) => b.sph(.62 * s, { p: [x, y, z], r: [0, 0, rz], s: [1, 1.5, .9], c: '#fffdf6', c2: '#e2d4b4', ax: 'r', k: 1.6, mat: 'g' });
// perfil (lathe) del tazón: la sopa wantán y los tallarines lo usan con distinto color
const BOWL = [[.001, -.86], [.32, -.86], [.34, -.76], [.6, -.62], [.82, -.32], [.92, -.04], [.93, .03], [.86, .03], [.76, -.24], [.001, -.28]];
const onion = (b, x, y, z) => b.tor(.045, .018, TAU, { p: [x, y, z], r: [PI / 2, 0, 0], c: '#5ac03a' });

const MODELS = [
  { n: 'Grano de arroz', p: 'granos de arroz', f: false, act: null, build(b, m) {
    grain(b, 0, -.02, 0, 1, -.35);
    grain(b, -.6, .42, -.35, .3, .5); grain(b, .56, -.46, -.3, .28, -.9);
    b.sph(.09, { p: [-.28, -.78, .1], s: [1, .8, .6], c: '#f0dca0' });
    b.face(m, { y: -.06, z: .56, sph: .56, cy: -.02, s: .7 });
  } },
  { n: 'Vaina de soya', p: 'vainas de soya', f: true, act: 'chi_brotar', build(b, m) {
    b.cap(.3, 1.15, { p: [0, -.05, -.04], r: [0, 0, PI / 2], s: [1, 1, .8], c: '#7cc248', c2: '#3a7a1e', ax: 'r', k: 1.3, n: .12 });
    for (const [x, y] of [[-.55, .06], [0, -.06], [.55, .06]]) b.sph(.36, { p: [x, y, 0], s: [1, .92, .82], c: '#9ad85e', c2: '#3f7f22', ax: 'r', k: 1.5, n: .1, mat: 'g' });
    seg(b, -.8, .04, -.93, .22, 0, .035, .05, { c: '#5a7a2a' });
    b.face(m, { y: -.1, z: .3, sph: .36, cy: -.06, s: .6 });
  } },
  { n: 'Bok choy', p: 'bok choys', f: false, act: 'chi_brotar', build(b, m) {
    for (const [a, z] of [[-.62, -.16], [.62, -.16], [-.3, -.06], [.3, -.06], [0, -.12]]) {
      const cx = -Math.sin(a) * .4, cy = .12 + Math.cos(a) * .4;
      b.sph(.28, { p: [cx, cy, z], r: [0, 0, a], s: [.95, 1.4, .4], c: '#3a9a44', c2: '#1a5a24', ax: 'r', k: 1.2, mat: 'g' });
      b.box(.035, .6, .03, { p: [cx, cy - .04, z + .11], r: [0, 0, a], c: '#d6ecb0' });
    }
    b.lathe([[.001, -.9], [.26, -.88], [.4, -.7], [.42, -.45], [.34, -.1], [.26, .14], [.001, .14]], { s: [1, 1, .8], c: '#cfe8a4', c2: '#fbfdf2', ax: 'y', k: .8, mat: 'g' });
    b.face(m, { y: -.5, z: .34, sph: .45, cy: -.5, s: .62 });
  } },
  { n: 'Jiaozi', p: 'jiaozis', f: false, act: 'chi_plegar', build(b, m) {
    b.puff([...arcPts(.76, -.34, PI, 0), [.68, -.46], [0, -.52], [-.68, -.46]], .3, .2, { c: '#fffaf0', c2: '#e39a3a', ax: 'y', k: 3.2, mat: 'g' });
    for (let i = 0; i < 7; i++) { const a = PI * .83 - i / 6 * PI * .66; b.sph(.13, { p: [Math.cos(a) * .86, -.36 + Math.sin(a) * .86, 0], r: [0, 0, a - PI / 2 + .5], s: [.75, 1.25, 1.4], c: '#fff6e6', c2: '#e8d8b8', ax: 'y', mat: 'g' }); }
    b.face(m, { y: -.18, z: .36, s: .78 });
  } },
  { n: 'Sopa wantán', p: 'sopas wantán', f: true, act: 'chi_hervir', build(b, m) {
    b.lathe(BOWL, { c: '#ffffff', c2: '#c4d2ea', ax: 'y', mat: 'g' });
    b.tor(.9, .035, TAU, { p: [0, -.12, 0], r: [PI / 2, 0, 0], c: '#2a5cc0', mat: 'g' });
    b.tor(.6, .025, TAU, { p: [0, -.62, 0], r: [PI / 2, 0, 0], c: '#2a5cc0', mat: 'g' });
    b.cyl(.85, .85, .03, { p: [0, -.02, 0], c: '#f2c662', c2: '#c88a2a', ax: 'r', mat: 'g' });
    for (const [x, z] of [[-.38, .12], [.28, .24], [-.04, -.36]]) {
      b.sph(.17, { p: [x + .1, .02, z - .12], r: [0, .6, 0], s: [1.5, .22, .9], c: '#fbf0dc', c2: '#eadcc0', ax: 'r' });
      b.sph(.2, { p: [x, .07, z], s: [1.1, .75, 1], c: '#fffaf0', c2: '#eedfc2', ax: 'r', mat: 'g' });
    }
    b.sph(.16, { p: [.4, .02, -.25], r: [0, -.5, 0], s: [1.6, .2, .9], c: '#3aa044', c2: '#1e6a26', ax: 'x' });
    for (const [x, z] of [[-.15, .3], [.1, .05], [-.5, -.2], [.5, .05], [.2, -.5]]) onion(b, x, .02, z);
    b.sph(.15, { p: [.5, .08, -.12], s: [.9, .35, 1.3], c: '#ffffff', c2: '#d6e2f2', ax: 'r', mat: 'g' });
    b.cap(.05, .36, { p: [.66, .3, -.18], r: [.3, 0, -.75], c: '#ffffff', c2: '#d6e2f2', mat: 'g' });
    b.face(m, { y: -.44, z: .74, sph: .76, cy: -.44, s: .72 });
  } },
  { n: 'Arrollado primavera', p: 'arrollados primavera', f: false, act: 'chi_enrollar', build(b, m) {
    const a = .42, dx = Math.cos(a), dy = Math.sin(a);
    for (const [x, y, z] of [[.12, .2, -.18], [-.06, -.2, .16]]) {
      b.cap(.27, .92, { p: [x, y, z], r: [0, 0, a - PI / 2], c: '#f4b85a', c2: '#b8661c', ax: 'r', k: 1.3, n: .35, mat: 'g' });
      for (const u of [-.32, .32]) b.cyl(.282, .282, .05, { p: [x + dx * u, y + dy * u, z], r: [0, 0, a - PI / 2], c: '#d68a34' });
    }
    b.cyl(.25, .2, .1, { p: [.56, -.56, .26], c: '#ffffff', c2: '#d6e2f2', ax: 'y', mat: 'g' });
    b.cyl(.2, .2, .02, { p: [.56, -.5, .26], c: '#f0402a', c2: '#b81e12', ax: 'r', mat: 'g' });
    b.face(m, { x: -.06, y: -.24, z: .43, s: .52 });
  } },
  { n: 'Bao al vapor', p: 'baos al vapor', f: false, act: 'chi_vapor', build(b, m) {
    b.cyl(.55, .55, .1, { p: [.08, .36, -.56], r: [PI / 2 - .25, 0, 0], c: '#dcb474', c2: '#a8783a', ax: 'r' });
    for (const r of [.48, .28]) b.tor(r, .028, TAU, { p: [.08, .37, -.5], r: [-.25, 0, 0], c: '#b0803e' });
    b.cyl(.72, .72, .4, { p: [0, -.52, 0], c: '#e2bc7a', c2: '#a8783a', ax: 'y', n: .15 });
    for (const y of [-.34, -.7]) b.tor(.73, .035, TAU, { p: [0, y, 0], r: [PI / 2, 0, 0], c: '#b0803e' });
    for (const x of [-.48, -.24, 0, .24, .48]) b.box(.03, .3, .02, { p: [x, -.52, Math.sqrt(.72 * .72 - x * x) + .005], r: [0, Math.atan2(x, Math.sqrt(.72 * .72 - x * x)), 0], c: '#c49450' });
    for (const sd of [-1, 1]) { b.sph(.32, { p: [sd * .42, -.16, -.18], s: [1, .8, 1], c: '#fffdf8', c2: '#e8dfd0', ax: 'r' }); b.sph(.06, { p: [sd * .42, .1, -.18], s: [1, .6, 1], c: '#f2ead8' }); }
    b.sph(.4, { p: [0, -.2, .22], s: [1.05, .85, .95], c: '#fffdf8', c2: '#e8dfd0', ax: 'r' });
    b.sph(.05, { p: [0, .13, .26], s: [1, .5, 1], c: '#e8282a' });
    b.face(m, { y: -.24, z: .6, sph: .42, cy: -.2, s: .62 });
  } },
  { n: 'Arroz chaufa', p: 'arroces chaufa', f: false, act: 'chi_wok', build(b, m) {
    for (const x of [-.3, 0, .3]) b.cyl(0, .1, .22, { p: [x, -.86, .1], c: '#ffd84a', c2: '#ff5a1a', ax: 'y', mat: 'g' });
    b.lathe([[.001, -.78], [.34, -.76], [.58, -.62], [.74, -.42], [.82, -.2], [.84, -.16], [.78, -.16], [.7, -.36], [.001, -.5]], { c: '#4a4a54', c2: '#16161a', ax: 'y', mat: 'x' });
    seg(b, .78, -.2, .97, -.08, 0, .07, .05, { c: '#8a5a2c' });
    b.tor(.09, .025, PI, { p: [-.84, -.18, 0], r: [0, 0, PI / 2], c: '#2a2a30', mat: 'x' });
    b.sph(.74, { p: [0, -.24, 0], s: [1, .55, 1], c: '#f6d886', c2: '#d8a446', ax: 'r', k: 1.4, n: .35 });
    const COL = ['#4ab83a', '#ff8a2a', '#ffe04a', '#f08a9a'];
    for (let i = 0; i < 22; i++) { const a = i * 2.4, q = .12 + (i % 5) * .11, x = Math.cos(a) * q, z = Math.sin(a) * q, y = -.24 + .407 * Math.sqrt(Math.max(0, 1 - (q / .74) ** 2)), k = i % 4;
      if (k === 0) b.sph(.055, { p: [x, y, z], c: COL[0], mat: 'g' }); else if (k === 2) b.sph(.07, { p: [x, y, z], s: [1.3, .5, 1], c: COL[2] }); else b.box(.08, .08, .08, { p: [x, y, z], r: [i, i * .7, 0], c: COL[k] }); }
    b.face(m, { y: -.5, z: .68, sph: .72, cy: -.5, s: .64, ink: CREAM });
  } },
  { n: 'Tallarín salteado', p: 'tallarines salteados', f: false, act: 'chi_palillos', build(b, m) {
    b.lathe(BOWL, { c: '#d8302a', c2: '#7a0e10', ax: 'y', mat: 'g' });
    b.tor(.88, .03, TAU, { p: [0, -.12, 0], r: [PI / 2, 0, 0], c: '#f2c040', mat: 'g' });
    b.sph(.8, { p: [0, -.06, 0], s: [1, .36, 1], c: '#f4c45a', c2: '#c88a2a', ax: 'r', n: .2 });
    for (let i = 0; i < 9; i++) { const a = i * 2.4, q = .15 + (i % 3) * .2, x = Math.cos(a) * q, z = Math.sin(a) * q; b.tor(.15, .035, PI * 1.2, { p: [x, -.06 + .29 * Math.sqrt(Math.max(0, 1 - (q / .8) ** 2)), z], r: [PI / 2 - .3, 0, i * 1.3], c: '#f8d070', mat: 'g' }); }
    for (const [x, z, r] of [[-.45, .2, .4], [.4, -.3, -.6], [-.2, -.45, 1.2]]) b.sph(.13, { p: [x, .12, z], r: [0, r, 0], s: [1.5, .3, 1], c: '#3aa044', c2: '#1e6a26', ax: 'x' });
    for (const [x, z, r] of [[-.5, -.1, .3], [.42, .2, 2]]) b.tor(.1, .05, PI * 1.3, { p: [x, .14, z], r: [PI / 2 - .4, 0, r], c: '#ff7a4a', c2: '#ffd0b0', ax: 'r', mat: 'g' });
    for (const [x0, y0, x1, y1, z] of [[.16, .26, .66, .7, .12], [.08, .3, .5, .82, .26]]) seg(b, x0, y0, x1, y1, z, .035, .022, { c: '#3a1a12' });
    for (const d of [-.05, 0, .05]) seg(b, .12 + d, .3, .06 + d * 1.6, .02, .2, .028, .028, { c: '#f8d070', mat: 'g' });
    b.face(m, { y: -.46, z: .7, sph: .74, cy: -.46, s: .7, ink: CREAM });
  } },
  { n: 'Pato laqueado', p: 'patos laqueados', f: false, act: 'chi_fiesta', build(b, m) {
    b.cyl(.86, .76, .08, { p: [0, -.6, 0], c: '#ffffff', c2: '#d6e0ee', ax: 'r', mat: 'g' });
    b.tor(.8, .03, TAU, { p: [0, -.555, 0], r: [PI / 2, 0, 0], c: '#2a5cc0', mat: 'g' });
    b.sph(.18, { p: [-.74, -.02, -.05], r: [0, 0, -.6], s: [1.4, .6, .8], c: '#b84a1c', c2: '#5a1606', ax: 'r', mat: 'g' });
    b.cap(.13, .32, { p: [.47, .2, -.02], r: [0, 0, -.35], c: '#c8582a', c2: '#7a2410', ax: 'y', mat: 'g' });
    b.sph(.2, { p: [.55, .5, 0], s: [1.05, .95, .95], c: '#c8582a', c2: '#6a1a08', ax: 'r', mat: 'g' });
    b.sph(.09, { p: [.71, .48, .04], s: [1.6, .7, .9], c: '#7a2a0e', mat: 'g' });
    b.sph(.58, { p: [-.08, -.18, 0], s: [1.32, .82, .95], c: '#d8622a', c2: '#6a1a08', ax: 'r', k: 1.2, n: .08, mat: 'g' });
    b.sph(.12, { p: [-.38, .1, .36], s: [1.8, .5, .4], r: [0, 0, .25], c: '#ffb070', mat: 'g' });
    seg(b, -.72, -.5, -.3, -.56, .52, .035, .035, { c: '#5ac03a' }); b.sph(.045, { p: [-.28, -.56, .52], c: '#f4fbe8' });
    b.box(.32, .06, .06, { p: [.42, -.53, .55], r: [0, .3, 0], c: '#7ac04a' }); b.box(.32, .06, .06, { p: [.46, -.48, .5], r: [0, .2, 0], c: '#8ad05a' });
    for (const y of [-.55, -.5]) b.sph(.22, { p: [.55, y, .12], s: [1, .2, .8], c: '#fbf0d8', c2: '#e8d4ae', ax: 'r' });
    b.cyl(.15, .12, .06, { p: [-.6, -.54, .2], c: '#ffffff', c2: '#d6e0ee', ax: 'r', mat: 'g' }); b.cyl(.12, .12, .02, { p: [-.6, -.51, .2], c: '#4a1a0c', mat: 'g' });
    b.face(m, { x: -.12, y: -.2, z: .55, sph: .58, cy: -.18, s: .74, ink: CREAM });
  } },
];

// ---------- íconos de acción (radio ~22, t de 0 a 1) ----------
const ICONS = {
  chi_brotar(c, t) { // brote de arroz que crece en el agua de la terraza
    c.fillStyle = '#3a7ac0'; c.beginPath(); c.ellipse(0, 12, 16, 5, 0, 0, TAU); c.fill();
    const r = ((t * 2) % 1) * 12; c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(0, 12, r, r * .3, 0, 0, TAU); c.stroke();
    const h = 6 + Math.min(1, t * 1.4) * 14; c.strokeStyle = '#4aa83a'; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 12); c.quadraticCurveTo(1, 12 - h * .6, 5, 12 - h); c.stroke();
    c.fillStyle = '#5cc040'; for (const d of [-1, 1]) { c.beginPath(); c.ellipse(d * 5, 12 - h * .45, 6, 2.4, d * -.6, 0, TAU); c.fill(); }
    c.fillStyle = '#f2e2a0'; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(5 + i * 2.5, 12 - h + 2 + i * 3, 1.8, 2.8, -.5, 0, TAU); c.fill(); }
  },
  chi_plegar(c, t) { // la masa se dobla sobre el relleno y queda con pliegues
    const f = Math.min(1, t * 1.6);
    c.fillStyle = '#f6ecd8'; c.beginPath(); c.arc(0, 4, 14, 0, PI); c.fill();
    c.fillStyle = '#8ab84a'; c.beginPath(); c.arc(-2, 2, 5, 0, TAU); c.fill(); c.fillStyle = '#e88a7a'; c.beginPath(); c.arc(3, 3, 3.5, 0, TAU); c.fill();
    c.save(); c.translate(0, 4); c.scale(1, Math.cos(f * PI)); c.fillStyle = f > .5 ? '#fffaf0' : '#efe2c8'; c.beginPath(); c.arc(0, 0, 14, PI, TAU); c.fill(); c.restore();
    if (f > .95) { c.strokeStyle = '#d8c4a0'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < 5; i++) { const a = PI * .2 + i * PI * .15; c.moveTo(Math.cos(a) * 14, 4 + Math.sin(a) * 14); c.lineTo(Math.cos(a) * 10, 4 + Math.sin(a) * 10); } c.stroke(); }
  },
  chi_hervir(c, t) { // tazón de loza con caldo, wantanes que flotan y vapor
    c.fillStyle = '#f4f8ff'; c.beginPath(); c.moveTo(-16, 0); c.lineTo(16, 0); c.quadraticCurveTo(14, 16, 0, 16); c.quadraticCurveTo(-14, 16, -16, 0); c.fill();
    c.fillStyle = '#2a5cc0'; c.fillRect(-15, 3, 30, 2);
    c.fillStyle = '#f0c060'; c.beginPath(); c.ellipse(0, 0, 16, 4, 0, 0, TAU); c.fill();
    c.fillStyle = '#fffaf0'; for (let i = 0; i < 2; i++) { c.beginPath(); c.arc(-5 + i * 9, -1 + Math.sin(t * 10 + i * 2) * 1.2, 3.6, 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 3; i++) { const y = -5 - ((t * 22 + i * 5) % 14); c.beginPath(); c.arc(-7 + i * 7 + Math.sin(t * 9 + i) * 2, y, 2.6, 0, TAU); c.fill(); }
  },
  chi_enrollar(c, t) { // la hoja de masa se enrolla sobre la tabla
    const k = Math.min(1, t * 1.4), x = -13 + k * 24, r = 3 + k * 3.5;
    c.fillStyle = '#c89a5a'; c.fillRect(-18, 8, 36, 6);
    c.fillStyle = '#fbf0d8'; c.fillRect(x, 5, 15 - x, 3); c.fillStyle = '#8ab84a'; if (x < 9) c.fillRect(x + 2, 4, Math.max(0, 8 - x), 1.5);
    c.fillStyle = k > .9 ? '#f2b450' : '#f6e2b8'; c.beginPath(); c.arc(x, 8 - r, r, 0, TAU); c.fill();
    c.strokeStyle = '#c8904a'; c.lineWidth = 1.2; c.beginPath(); c.arc(x, 8 - r, r * .55, t * 20, t * 20 + PI * 1.4); c.stroke();
  },
  chi_vapor(c, t) { // canasto de bambú: la tapa se levanta y sale el vapor
    c.fillStyle = '#d8b070'; c.beginPath(); c.roundRect(-15, 2, 30, 7, 2); c.roundRect(-15, 9, 30, 7, 2); c.fill();
    c.fillStyle = '#a8783a'; c.fillRect(-15, 8, 30, 1.5); c.fillRect(-15, 14.5, 30, 1.5);
    const lift = Math.abs(Math.sin(t * 6)) * 6;
    c.fillStyle = '#fffdf6'; c.beginPath(); c.arc(-6, 2, 4, PI, 0); c.arc(5, 2, 4, PI, 0); c.fill();
    c.fillStyle = '#c8a060'; c.beginPath(); c.ellipse(0, 1 - lift, 16, 5, 0, PI, TAU); c.fill(); c.fillRect(-2, -6 - lift, 4, 3);
    c.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 3; i++) { const y = -2 - lift - ((t * 24 + i * 5) % 14); c.beginPath(); c.arc(-9 + i * 9 + Math.sin(t * 9 + i) * 2, y, 2.4, 0, TAU); c.fill(); }
  },
  chi_wok(c, t) { // wok sobre la llama: el arroz salta
    c.fillStyle = Math.sin(t * 40) > 0 ? '#ffb020' : '#ff6a1a'; c.beginPath(); for (let i = 0; i < 3; i++) { const x = -8 + i * 8; c.moveTo(x - 4, 18); c.lineTo(x, 9 - Math.abs(Math.sin(t * 25 + i)) * 3); c.lineTo(x + 4, 18); } c.fill();
    c.save(); c.translate(0, 4); c.rotate(Math.sin(t * 10) * .22);
    c.fillStyle = '#2a2a30'; c.beginPath(); c.arc(0, 0, 14, 0, PI); c.fill(); c.strokeStyle = '#8a5a2c'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(14, 0); c.lineTo(21, -4); c.stroke();
    c.fillStyle = '#f6d886'; c.beginPath(); c.ellipse(0, 0, 12, 3, 0, 0, TAU); c.fill(); c.restore();
    for (let i = 0; i < 5; i++) { const p = (t * 3 + i * .2) % 1, x = -8 + i * 4 + p * 4, y = 2 - p * (1 - p) * 44; c.fillStyle = i % 2 ? '#4ab83a' : '#f6d886'; c.beginPath(); c.arc(x, y, 1.8, 0, TAU); c.fill(); }
  },
  chi_palillos(c, t) { // palitos que levantan los tallarines del tazón rojo
    const up = Math.abs(Math.sin(t * 6)) * 9;
    c.strokeStyle = '#f2c45a'; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < 3; i++) { const x = -1 + i * 2.5; c.moveTo(x, -4 - up); c.quadraticCurveTo(x + 3, 0 - up / 2, x - 1, 6); } c.stroke();
    c.fillStyle = '#d8302a'; c.beginPath(); c.moveTo(-16, 4); c.lineTo(16, 4); c.quadraticCurveTo(14, 18, 0, 18); c.quadraticCurveTo(-14, 18, -16, 4); c.fill();
    c.fillStyle = '#f2c040'; c.fillRect(-15, 7, 30, 1.5); c.fillStyle = '#f4c45a'; c.beginPath(); c.ellipse(0, 4, 15, 3.5, 0, 0, TAU); c.fill();
    c.strokeStyle = '#3a1a12'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-2, -5 - up); c.lineTo(12, -20 - up / 2); c.moveTo(3, -4 - up); c.lineTo(16, -17 - up / 2); c.stroke();
  },
  chi_fiesta(c, t) { // farol rojo que se mece con brillitos dorados
    c.save(); c.translate(0, -20); c.rotate(Math.sin(t * 8) * .25);
    c.strokeStyle = '#3a1a12'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 5); c.stroke();
    c.fillStyle = '#e0262a'; c.beginPath(); c.ellipse(0, 16, 13, 11, 0, 0, TAU); c.fill();
    c.fillStyle = '#ff9a4a'; c.globalAlpha = .6; c.beginPath(); c.ellipse(0, 16, 6, 9, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
    c.strokeStyle = '#8a0e12'; c.lineWidth = 1; c.beginPath(); c.ellipse(0, 16, 6.5, 11, 0, 0, TAU); c.stroke();
    c.fillStyle = '#f2b81a'; c.fillRect(-6, 4, 12, 3); c.fillRect(-6, 25, 12, 3);
    c.strokeStyle = '#f2b81a'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 28); c.lineTo(Math.sin(t * 12) * 1.5, 36); c.stroke(); c.restore();
    c.fillStyle = '#ffe08a'; for (let i = 0; i < 4; i++) { const a = t * 6 + i * PI / 2; c.beginPath(); c.arc(Math.cos(a) * 18, -2 + Math.sin(a) * 8, 1.5, 0, TAU); c.fill(); }
  },
};

export const RECIPE = { id: 'china', name: 'El barrio chino', scene: 'china', models: MODELS, icons: ICONS };
