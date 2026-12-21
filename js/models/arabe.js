// El mercado árabe en 3D: del garbanzo al cuscús real de la fiesta.
// Cada paso es lo que sale de cocinar dos del anterior; "act" es el globito de la acción.
// Cada modelo cabe en un círculo de radio 1 y mira a la cámara (+z). build(b, m): m = expresión.
const PI = Math.PI, TAU = PI * 2;
const CREAM = '#fff3df';
const stem = (b, pts, w = .04, c = '#6a4a22') => { for (let i = 0; i < pts.length - 1; i++) { const [x0, y0, z0 = 0] = pts[i], [x1, y1, z1 = 0] = pts[i + 1], L = Math.hypot(x1 - x0, y1 - y0); b.cyl(w, w, L + w, { p: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], r: [0, 0, Math.atan2(y1 - y0, x1 - x0) - PI / 2], c }); } };
const leaf = (b, x, y, z, s, rz, c = '#4aa83a', c2 = '#2a6a1e', vein = '#7acf5a') => { b.puff([[-.5, 0], [-.2, .2], [.25, .18], [.55, 0], [.25, -.18], [-.2, -.2]].map(([a, k]) => [a * s, k * s]), .02, .03, { p: [x, y, z], r: [-.4, 0, rz], c, c2, ax: 'x' }); b.box(.9 * s, .02, .02, { p: [x, y, z + .04], r: [0, 0, rz], c: vein }); };
const sprig = (b, x, y, z, s) => { for (let i = 0; i < 3; i++) b.sph(.05 * s, { p: [x + (i - 1) * .06 * s, y + (i % 2) * .03 * s, z + (i % 2) * .04 * s], s: [1, .45, 1], c: '#3f9a2f' }); };
// orienta una pieza (eje y) en la dirección (dx, dy, dz)
const aim = (dx, dy, dz) => [Math.atan2(dz, dy), 0, -Math.atan2(dx, Math.hypot(dy, dz))];
function chickpea(b, x, y, z, r) {
  b.sph(r, { p: [x, y, z], s: [1, .96, .92], c: '#f6d892', c2: '#c8924a', ax: 'r', k: 1.5, n: .08 });
  b.sph(r * .26, { p: [x + r * .48, y + r * .76, z + r * .12], s: [1, .75, .8], r: [0, 0, -.7], c: '#eac07a' });
}
// dátil: cápsula brillante con su tapita dorada
function date(b, x, y, z, r, len, rz, c = '#a8481e') {
  b.cap(r, len, { p: [x, y, z], r: [0, 0, rz], s: [1, 1, .85], c, c2: '#4a1408', ax: 'r', k: 1.1, mat: 'g' });
  const q = len / 2 + r * .92; b.sph(r * .2, { p: [x - Math.sin(rz) * q, y + Math.cos(rz) * q, z], s: [1, .6, 1], c: '#e8b04a' });
}
// kibbeh: croqueta en forma de torpedo (lathe acostado)
const kibbeh = (b, x, y, z, s, rz) => b.lathe([[.001, -.55], [.1, -.46], [.24, -.28], [.3, -.06], [.3, .06], [.24, .28], [.1, .46], [.001, .55]].map(([a, k]) => [a * s, k * s]), { p: [x, y, z], r: [0, 0, rz], c: '#a65a26', c2: '#4e2208', ax: 'r', k: 1.2, n: .35, mat: 'g' });
const lemon = (b, x, y, z, s, rx = PI / 2 - .4) => { b.cyl(.2 * s, .2 * s, .07 * s, { p: [x, y, z], r: [rx, 0, 0], c: '#f2d21e', c2: '#c8a010', ax: 'r' }); b.cyl(.16 * s, .16 * s, .075 * s, { p: [x, y, z + .005], r: [rx, 0, 0], c: '#fff6b0', c2: '#f6e070', ax: 'r', mat: 'g' }); };

const MODELS = [
  { n: 'Garbanzo', p: 'garbanzos', f: false, act: null, build(b, m) {
    b.sph(.86, { p: [0, -.04, 0], s: [1, .97, .92], c: '#f6d892', c2: '#c8924a', ax: 'r', k: 1.5, n: .1 });
    b.sph(.2, { p: [.4, .66, .1], s: [1, .75, .8], r: [0, 0, -.7], c: '#eac07a', c2: '#c8924a', ax: 'r' }); // piquito del garbanzo
    b.tor(.855, .025, PI * .8, { p: [0, -.04, 0], r: [0, -(PI / 2 - .35), PI * .5], c: '#c8924a' });
    b.face(m, { x: -.05, y: -.14, z: .79, sph: .84, cy: -.04, s: .86 });
  } },
  { n: 'Aceituna', p: 'aceitunas', f: true, act: 'ara_cosechar', build(b, m) {
    stem(b, [[0, .86], [.02, .62], [.12, .5]], .035, '#7a5a32');
    leaf(b, -.25, .66, -.35, .5, -.35, '#8aa86a', '#4a6a3a', '#b8cc9a'); leaf(b, .28, .7, -.35, .5, .3, '#8aa86a', '#4a6a3a', '#b8cc9a');
    b.sph(.44, { p: [-.48, .18, -.28], s: [.9, 1.18, .9], r: [0, 0, .35], c: '#7a3a72', c2: '#2a0e2a', ax: 'r', k: 1.2, mat: 'g' }); // aceituna morada atrás
    b.sph(.62, { p: [.12, -.22, .08], s: [.96, 1.16, .92], c: '#9ac43e', c2: '#4e7a18', ax: 'r', k: 1.3, mat: 'g' });
    b.cyl(.15, .15, .08, { p: [.12, .48, .1], r: [.35, 0, 0], c: '#e8302a', c2: '#a8140e', ax: 'r', mat: 'g' }); // relleno de pimentón
    b.face(m, { x: .12, y: -.3, z: .65, sph: .6, cy: -.22, s: .72 });
  } },
  { n: 'Dátil', p: 'dátiles', f: false, act: 'ara_secar', build(b, m) {
    stem(b, [[0, .94], [-.7, .34]], .03, '#e8a838'); stem(b, [[0, .94], [.72, .36]], .03, '#e8a838'); stem(b, [[0, .94], [-.08, .5]], .035, '#e8a838');
    date(b, -.5, -.06, -.22, .26, .42, .5); date(b, .52, -.04, -.22, .26, .42, -.5, '#8e3a16');
    date(b, 0, -.16, .08, .38, .6, .12, '#b8521e');
    b.tor(.2, .022, PI * .7, { p: [.16, .12, .38], r: [0, 0, -.2], c: '#6a2008' });
    b.sph(.07, { p: [-.16, .2, .4], s: [1, 1.6, .5], c: '#ffd0a0', mat: 'g' }); // brillo de miel
    b.face(m, { x: -.02, y: -.26, z: .4, sph: .4, cy: -.2, s: .6, ink: CREAM });
  } },
  { n: 'Falafel', p: 'falafels', f: false, act: 'ara_freir', build(b, m) {
    b.sph(.66, { p: [-.18, .14, 0], c: '#c8742a', c2: '#6a2e0c', ax: 'r', k: 1.2, n: .5, mat: 'g' });
    for (let i = 0; i < 16; i++) { const u = (i + .5) / 16, th = Math.acos(1 - 2 * u), ph = i * 2.4, dx = Math.sin(th) * Math.cos(ph), dy = Math.cos(th), dz = Math.sin(th) * Math.sin(ph); if (dz < -.2 || (Math.abs(dx) < .55 && Math.abs(dy) < .55 && dz > .5)) continue;
      b.sph(.1, { p: [-.18 + dx * .64, .14 + dy * .64, dz * .64], c: '#b8641e', c2: '#7a3410', ax: 'r', n: .4 }); }
    for (const [x, y] of [[-.4, .7], [-.12, .76], [.12, .66], [-.55, .55]]) b.sph(.04, { p: [x, y, .3], s: [1.6, .8, .6], r: [0, 0, x], c: '#fff0c8' }); // sésamo
    b.sph(.34, { p: [.46, -.44, .28], s: [1, 1, .55], c: '#c8742a', c2: '#6a2e0c', ax: 'r', n: .4 }); // mitad abierta: verde por dentro
    b.cyl(.29, .29, .04, { p: [.46, -.44, .46], r: [PI / 2 - .15, 0, 0], c: '#86c44a', c2: '#3e7a1e', ax: 'r', n: .6 });
    b.face(m, { x: -.18, y: .08, z: .66, sph: .66, cy: .14, s: .74 });
  } },
  { n: 'Hummus', p: 'hummus', f: false, act: 'ara_moler', build(b, m) {
    b.lathe([[.001, -.5], [.42, -.5], [.46, -.42], [.78, -.16], [.9, .06], [.92, .12], [.85, .12], [.001, .04]], { p: [0, -.24, 0], c: '#2a8ac0', c2: '#123e6e', ax: 'y', mat: 'g' }); // pocillo de cerámica azul
    b.tor(.895, .03, TAU, { p: [0, -.2, 0], r: [PI / 2, 0, 0], c: '#f6f0dc' });
    b.tor(.57, .028, TAU, { p: [0, -.58, 0], r: [PI / 2, 0, 0], c: '#f2c040' });
    b.sph(.84, { p: [0, -.14, 0], s: [1, .34, 1], c: '#f8e2b0', c2: '#d8ae6a', ax: 'y', n: .08 });
    b.tor(.48, .05, TAU, { p: [0, .08, 0], r: [PI / 2, 0, 0], c: '#dcb06c' }); // remolino
    b.cyl(.3, .32, .03, { p: [0, .135, 0], c: '#f2c81e', c2: '#c89410', ax: 'r', mat: 'g' }); // aceite de oliva
    for (let i = 0; i < 6; i++) { const a = i * 2.4, q = .14 + (i % 3) * .1; b.sph(.035, { p: [Math.cos(a) * q, .16, Math.sin(a) * q], s: [1, .5, 1], c: '#d8381e' }); }
    chickpea(b, -.06, .2, .05, .08); chickpea(b, .1, .2, -.06, .08); chickpea(b, .04, .2, .14, .08);
    sprig(b, -.4, .14, .3, 1); sprig(b, .42, .14, .2, 1);
    b.face(m, { y: -.36, z: .8, sph: .84, cy: -.36, s: .68, ink: CREAM });
  } },
  { n: 'Pan pita', p: 'panes pita', f: false, act: 'ara_hornear', build(b, m) {
    b.sph(.86, { p: [.1, .08, -.22], s: [1, 1, .22], c: '#e2b46a', c2: '#a8682a', ax: 'r', k: 1.6 }); // otro pan detrás
    b.sph(.9, { p: [-.04, -.04, 0], s: [1, 1, .3], c: '#fae4ac', c2: '#d89a4a', ax: 'r', k: 2.2, n: .08 });
    for (let i = 0; i < 16; i++) { const a = i * 2.4, q = .18 + (i % 5) * .13, px = -.04 + Math.cos(a) * q, py = -.04 + Math.sin(a) * q * .95; if (Math.abs(px + .04) < .46 && py > -.38 && py < .22) continue;
      b.sph(.05 + (i % 3) * .015, { p: [px, py, .27 * Math.sqrt(Math.max(0, 1 - (q / .9) ** 2))], s: [1.3, 1, .3], r: [0, 0, a], c: '#e0b070', c2: '#c08a48', ax: 'r' }); }
    b.face(m, { x: -.04, y: -.1, z: .28, s: .82 });
  } },
  { n: 'Shawarma', p: 'shawarmas', f: false, act: 'ara_asar', build(b, m) {
    b.cyl(.5, .24, 1.5, { p: [0, -.12, 0], c: '#f2cc80', c2: '#c88a3a', ax: 'r', n: .1 }); // pan enrollado
    b.cyl(.52, .26, .86, { p: [0, -.46, 0], c: '#fbf6ea', c2: '#d8d0c0', ax: 'x' }); // papel
    b.cyl(.525, .495, .1, { p: [0, -.12, 0], c: '#d8302a' });
    for (let i = 0; i < 6; i++) b.cap(.07, .28, { p: [-.3 + i * .12, .66 + (i % 3) * .04, -.08 + (i % 2) * .14], r: [0, 0, (2.5 - i) * .14], c: '#a8521e', c2: '#5a2208', ax: 'y', n: .3, mat: 'g' });
    for (const [x, y, z] of [[-.36, .66, .14], [.36, .68, .1], [.04, .66, .3]]) b.sph(.14, { p: [x, y, z], s: [1.3, .6, .9], c: '#6ac83a', c2: '#3a8a1e', ax: 'r' }); // lechuga
    b.sph(.09, { p: [-.18, .7, .32], s: [1, .7, 1], c: '#e8302a', mat: 'g' }); b.sph(.09, { p: [.24, .7, .28], s: [1, .7, 1], c: '#e8302a', mat: 'g' });
    b.box(.05, .26, .05, { p: [.3, .8, -.02], r: [0, 0, -.3], c: '#e85a9a' }); // nabo encurtido
    b.sph(.12, { p: [0, .72, .36], s: [1.6, .5, .8], c: '#ffffff', c2: '#ece6d8', mat: 'g' }); // salsa de ajo
    b.face(m, { y: .26, z: .44, sph: .46, cy: .26, s: .62 });
  } },
  { n: 'Kibbeh', p: 'kibbehs', f: false, act: 'ara_formar', build(b, m) {
    b.cyl(.75, .62, .08, { p: [0, -.6, 0], c: '#fbf8f0', c2: '#d8d2c4', ax: 'r' }); // plato
    b.tor(.69, .022, TAU, { p: [0, -.555, 0], r: [PI / 2, 0, 0], c: '#2a6ab8' });
    kibbeh(b, -.34, .36, -.2, 1.15, PI / 2 + .35); kibbeh(b, .36, .38, -.24, 1.15, PI / 2 - .35);
    kibbeh(b, 0, -.12, .3, 1.6, PI / 2);
    for (const [x, y, z] of [[-.6, -.5, .42], [.62, -.5, .38], [-.46, -.53, .55], [.5, -.53, .5]]) b.cap(.035, .06, { p: [x, y, z], r: [0, 0, PI / 2 + x], c: '#f2e2b4' }); // piñones
    leaf(b, .66, -.42, .3, .38, .5, '#3aa84a', '#1e6a2a', '#6ad07a');
    lemon(b, -.66, -.44, .3, .9);
    b.face(m, { x: 0, y: -.16, z: .78, sph: .5, cy: -.12, s: .72, ink: CREAM });
  } },
  { n: 'Tajine', p: 'tajines', f: false, act: 'ara_guisar', build(b, m) {
    b.lathe([[.001, -.74], [.56, -.74], [.74, -.62], [.82, -.48], [.76, -.46], [.001, -.5]], { c: '#b8542e', c2: '#6a2410', ax: 'y', n: .1 }); // plato de greda
    b.tor(.775, .025, TAU, { p: [0, -.56, 0], r: [PI / 2, 0, 0], c: '#2a7ab8' });
    b.sph(.76, { p: [0, -.48, 0], s: [1, .16, 1], c: '#e8862a', c2: '#b8521a', ax: 'r', mat: 'g' }); // guiso que se asoma
    for (const [x, z] of [[-.58, .42], [.52, .5], [-.3, .66]]) b.sph(.07, { p: [x, -.44, z], s: [1, .8, 1], c: '#8ab83a', mat: 'g' });
    lemon(b, .22, -.42, .7, .55, PI / 2 - .6);
    b.lathe([[.001, -.46], [.7, -.46], [.68, -.38], [.52, -.16], [.36, .1], [.22, .36], [.14, .56], [.17, .62], [.2, .7], [.13, .8], [.001, .84]], { c: '#e07a40', c2: '#8a3418', ax: 'x', k: .8, n: .08 }); // tapa cónica
    b.tor(.67, .025, TAU, { p: [0, -.36, 0], r: [PI / 2, 0, 0], c: '#f2c040' });
    b.tor(.415, .03, TAU, { p: [0, .02, 0], r: [PI / 2, 0, 0], c: '#2a7ab8' });
    for (let i = 0; i < 5; i++) { const a = -.8 + i * .4; b.sph(.035, { p: [Math.sin(a) * .29, .22, Math.cos(a) * .29], c: '#fff6e0' }); }
    b.sph(.07, { p: [.32, .7, -.1], c: '#ffffff' }); b.sph(.09, { p: [.44, .82, -.1], c: '#ffffff' }); // vapor
    b.face(m, { y: -.2, z: .56, sph: .56, cy: -.2, s: .66 });
  } },
  { n: 'Cuscús real', p: 'cuscuses reales', f: false, act: 'ara_fiesta', build(b, m) {
    b.cyl(.76, .62, .08, { p: [0, -.66, 0], c: '#2a62b0', c2: '#173a70', ax: 'r' }); // fuente azul
    b.tor(.72, .022, TAU, { p: [0, -.615, 0], r: [PI / 2, 0, 0], c: '#f2c040' });
    b.lathe([[.001, .96], [.22, .92], [.46, .72], [.62, .44], [.7, .2], [.72, .04], [.68, 0], [.001, 0]], { p: [0, -.62, 0], c: '#f8d858', c2: '#d89a28', ax: 'y', k: .9, n: .3 }); // cerro de cuscús
    for (const [ph, carrot] of [[-1.3, 1], [-.75, 1], [.75, 1], [1.3, 1], [-1.02, 0], [1.04, 0]]) {
      const sx = Math.sin(ph), cz = Math.cos(ph), o = { p: [sx * .62, -.14, cz * .62], r: aim(sx * .24, -.52, cz * .24) };
      if (carrot) b.cap(.06, .46, { ...o, c: '#f2822a', c2: '#c8561a', ax: 'y', mat: 'g' });
      else { b.cyl(.08, .08, .42, { ...o, c: '#3a8a2a', c2: '#1e5a14', ax: 'r' }); }
    }
    b.sph(.22, { p: [0, .38, .02], s: [1.2, .8, 1], c: '#a8582a', c2: '#5a2410', ax: 'r', n: .2, mat: 'g' }); // cordero
    b.sph(.15, { p: [-.28, .2, .2], s: [1.2, .8, 1], c: '#a8582a', c2: '#5a2410', ax: 'r', n: .2, mat: 'g' }); b.sph(.15, { p: [.3, .22, .18], s: [1.2, .8, 1], c: '#a8582a', c2: '#5a2410', ax: 'r', n: .2, mat: 'g' });
    for (const ph of [-.6, -.2, .25, .62]) chickpea(b, Math.sin(ph) * .72, -.56, Math.cos(ph) * .72, .065);
    for (const [x, y, z] of [[-.12, .28, .3], [.14, .3, .28], [.02, .44, .18]]) b.sph(.035, { p: [x, y, z], s: [1, .8, .8], c: '#3a1a2a' }); // pasas
    sprig(b, 0, .58, .02, 1.2);
    b.face(m, { y: -.22, z: .62, sph: .66, cy: -.22, s: .7 });
  } },
];

// ---------- íconos de acción (radio ~22, t de 0 a 1) ----------
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
const mix = (a, b, k) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };
const ICONS = {
  ara_cosechar(c, t) { // rama de olivo que se mece y suelta aceitunas al canasto
    c.fillStyle = '#a8742e'; c.beginPath(); c.moveTo(-13, 6); c.lineTo(13, 6); c.lineTo(10, 17); c.lineTo(-10, 17); c.closePath(); c.fill();
    c.strokeStyle = '#7a4e1a'; c.lineWidth = 1.2; c.beginPath(); for (const y of [9, 12, 15]) { c.moveTo(-12, y); c.lineTo(12, y); } c.stroke();
    c.fillStyle = '#7a3a72'; c.beginPath(); c.ellipse(-5, 5, 3.5, 2.8, 0, 0, TAU); c.fill(); c.fillStyle = '#8ab83a'; c.beginPath(); c.ellipse(3, 4.5, 3.5, 2.8, 0, 0, TAU); c.ellipse(8, 5.5, 3, 2.5, 0, 0, TAU); c.fill();
    c.save(); c.translate(-17, -17); c.rotate(Math.sin(t * 8) * .08);
    c.strokeStyle = '#6a4a22'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(32, 5); c.stroke();
    c.fillStyle = '#8aa86a'; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(6 + i * 7, 1 + i + (i % 2 ? 4 : -3), 4.5, 1.8, (i % 2 ? .5 : -.5), 0, TAU); c.fill(); }
    c.fillStyle = '#8ab83a'; c.beginPath(); c.ellipse(26, 9, 2.6, 3.2, 0, 0, TAU); c.fill(); c.restore();
    const k = (t * 1.5) % 1; c.fillStyle = '#8ab83a'; c.beginPath(); c.ellipse(9, -8 + k * 13, 2.6, 3.2, 0, 0, TAU); c.fill();
  },
  ara_secar(c, t) { // sol que gira sobre una bandeja de dátiles que se doran
    c.save(); c.translate(0, -9); c.rotate(t * 2); c.fillStyle = '#ffd34d'; for (let i = 0; i < 8; i++) { c.rotate(PI / 4); c.fillRect(-1.3, -14, 2.6, 5); } c.restore();
    c.fillStyle = '#ffb020'; c.beginPath(); c.arc(0, -9, 7, 0, TAU); c.fill();
    c.fillStyle = '#c8945a'; c.beginPath(); c.ellipse(0, 13, 17, 4.5, 0, 0, TAU); c.fill();
    c.fillStyle = mix('#e09040', '#7a2a10', Math.min(1, t * 1.4)); c.beginPath(); for (const [x, y] of [[-9, 10], [0, 9], [9, 10]]) { c.moveTo(x + 4.5, y); c.ellipse(x, y, 4.5, 2.6, 0, 0, TAU); } c.fill();
  },
  ara_freir(c, t) { // bolitas de falafel que pasan de verde a doradas en el aceite
    c.fillStyle = '#3a3a40'; c.beginPath(); c.ellipse(0, 8, 17, 7, 0, 0, TAU); c.fill(); c.fillRect(15, 5, 8, 3);
    c.fillStyle = '#f2b81a'; c.beginPath(); c.ellipse(0, 6, 14, 4.5, 0, 0, TAU); c.fill();
    c.fillStyle = mix('#8ab84a', '#b8641e', Math.min(1, t * 1.4)); c.beginPath(); for (let i = 0; i < 3; i++) { const x = -7 + i * 7, y = 3 + Math.sin(t * 10 + i * 2) * .8; c.moveTo(x + 4.5, y); c.arc(x, y, 4.5, 0, TAU); } c.fill();
    c.fillStyle = '#fff6c0'; for (let i = 0; i < 5; i++) { const y = 5 - ((t * 26 + i * 3) % 9); c.beginPath(); c.arc(-11 + i * 5.5, y, 1.4, 0, TAU); c.fill(); }
  },
  ara_moler(c, t) { // mortero que muele garbanzos hasta hacer hummus
    c.fillStyle = '#d8d0c0'; c.beginPath(); c.moveTo(-15, 2); c.lineTo(15, 2); c.quadraticCurveTo(14, 17, 0, 17); c.quadraticCurveTo(-14, 17, -15, 2); c.fill();
    c.fillStyle = '#f4dca8'; c.beginPath(); c.ellipse(0, 2, 14, 3.5, 0, 0, TAU); c.fill();
    c.fillStyle = '#f2d08a'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(-8 + i * 8, -2 - Math.abs(Math.sin(t * 12 + i * 2)) * 6, 2.4, 0, TAU); c.fill(); }
    c.save(); c.translate(0, 3); c.rotate(Math.sin(t * 12) * .4); c.fillStyle = '#8a5a2c'; c.beginPath(); c.roundRect(-3, -24, 6, 22, 3); c.fill(); c.restore();
  },
  ara_hornear(c, t) { // horno de barro con fuego y un pan pita que se infla
    c.fillStyle = '#b8642e'; c.beginPath(); c.arc(0, 17, 18, PI, 0); c.fill(); c.fillStyle = '#2a1008'; c.beginPath(); c.arc(0, 17, 9, PI, 0); c.fill();
    c.fillStyle = (Math.sin(t * 30) > 0) ? '#ffb020' : '#ff7a10'; c.beginPath(); c.moveTo(-6, 17); c.lineTo(-3, 9); c.lineTo(0, 13); c.lineTo(3, 8); c.lineTo(6, 17); c.fill();
    const p = 2 + Math.abs(Math.sin(t * 6)) * 4; c.fillStyle = '#f6dca0'; c.beginPath(); c.ellipse(0, -10, 13, p, 0, 0, TAU); c.fill();
    c.fillStyle = '#c07a30'; for (const [x, y] of [[-6, -10], [3, -11], [8, -9]]) { c.beginPath(); c.arc(x, y, 1.4, 0, TAU); c.fill(); }
  },
  ara_asar(c, t) { // trompo de carne que gira y un cuchillo que rebana
    c.fillStyle = '#8a8a94'; c.fillRect(-1, -20, 2, 36); c.beginPath(); c.ellipse(0, 16, 9, 2.5, 0, 0, TAU); c.fill();
    c.fillStyle = '#a8521e'; c.beginPath(); c.moveTo(-10, -14); c.lineTo(10, -14); c.lineTo(6, 12); c.lineTo(-6, 12); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,200,120,.45)'; const u = (t * 2) % 1; c.fillRect(-8 + u * 14, -13, 3, 24);
    c.fillStyle = '#6a2a0c'; for (const y of [-8, -1, 6]) c.fillRect(-8 + (y + 14) * .1, y, 16 - (y + 14) * .2, 1.5);
    c.save(); c.translate(14, -2 + Math.sin(t * 12) * 6); c.fillStyle = '#d8dce4'; c.beginPath(); c.moveTo(-4, 0); c.lineTo(4, -3); c.lineTo(4, 3); c.closePath(); c.fill(); c.fillStyle = '#2a1a10'; c.fillRect(4, -2, 6, 4); c.restore();
    c.fillStyle = '#a8521e'; for (let i = 0; i < 2; i++) { const y = ((t * 30 + i * 9) % 18) - 2; c.fillRect(9 + i * 2, y, 2.5, 1.5); }
  },
  ara_formar(c, t) { // dos manos que estiran la masa hasta dejarla en torpedo
    const k = .5 + .5 * Math.sin(t * 10), rx = 8 + k * 5, ry = 8 - k * 2.5;
    c.fillStyle = '#9a5222'; c.beginPath(); c.moveTo(-rx - 3, 2); c.quadraticCurveTo(0, 2 - ry * 1.6, rx + 3, 2); c.quadraticCurveTo(0, 2 + ry * 1.6, -rx - 3, 2); c.fill();
    c.fillStyle = 'rgba(255,220,170,.35)'; c.beginPath(); c.ellipse(-2, -1, rx * .5, 1.6, 0, 0, TAU); c.fill();
    c.fillStyle = '#e2b48a'; for (const d of [-1, 1]) { c.beginPath(); c.ellipse(d * (rx + 8), 2, 5, 8, d * .3, 0, TAU); c.fill(); }
    c.fillStyle = '#ffd34d'; for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; c.beginPath(); c.arc(Math.cos(a) * 12, -12 + Math.sin(a) * 3, 1.5, 0, TAU); c.fill(); }
  },
  ara_guisar(c, t) { // tajine que suelta vapor y levanta la tapa
    c.fillStyle = '#8a3418'; c.beginPath(); c.ellipse(0, 14, 18, 4.5, 0, 0, TAU); c.fill(); c.fillStyle = '#e8862a'; c.beginPath(); c.ellipse(0, 11, 14, 3, 0, 0, TAU); c.fill();
    const lift = Math.max(0, Math.sin(t * 10)) * 3.5; c.fillStyle = '#e07a40'; c.beginPath(); c.moveTo(-14, 11 - lift); c.lineTo(14, 11 - lift); c.lineTo(3, -11 - lift); c.lineTo(-3, -11 - lift); c.closePath(); c.fill();
    c.fillStyle = '#2a7ab8'; c.fillRect(-9, 1 - lift, 18, 2.5); c.fillStyle = '#c86030'; c.beginPath(); c.arc(0, -13 - lift, 3, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 3; i++) { const y = 6 - ((t * 22 + i * 5) % 16); c.beginPath(); c.arc((i % 2 ? 1 : -1) * (15 + Math.sin(t * 9 + i) * 2), y, 2.4, 0, TAU); c.fill(); }
  },
  ara_fiesta(c, t) { // farol que se mece bajo la luna, con chispas
    c.save(); c.beginPath(); c.arc(-11, -11, 7, 0, TAU); c.clip(); c.beginPath(); c.arc(-11, -11, 7, 0, TAU); c.moveTo(-8 + 6, -14); c.arc(-8, -14, 6, 0, TAU); c.fillStyle = '#ffe9a0'; c.fill('evenodd'); c.restore();
    c.save(); c.translate(8, -21); c.rotate(Math.sin(t * 6) * .25);
    c.strokeStyle = '#3a2a18'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 8); c.stroke();
    c.fillStyle = 'rgba(255,190,80,.35)'; c.beginPath(); c.arc(0, 20, 13, 0, TAU); c.fill();
    c.fillStyle = '#c8962e'; c.beginPath(); c.ellipse(0, 11, 6, 4, 0, PI, 0); c.fill();
    c.fillStyle = '#ffcf4a'; c.beginPath(); c.moveTo(-6, 11); c.lineTo(6, 11); c.lineTo(8, 19); c.lineTo(5, 27); c.lineTo(-5, 27); c.lineTo(-8, 19); c.closePath(); c.fill();
    c.strokeStyle = '#6a4a14'; c.beginPath(); c.moveTo(0, 11); c.lineTo(0, 27); c.moveTo(-8, 19); c.lineTo(8, 19); c.stroke();
    c.fillStyle = '#c8962e'; c.beginPath(); c.moveTo(-5, 27); c.lineTo(5, 27); c.lineTo(0, 33); c.fill(); c.restore();
    c.fillStyle = '#fff6c0'; for (let i = 0; i < 4; i++) { const a = t * 6 + i * PI / 2; c.beginPath(); c.arc(-6 + Math.cos(a) * 12, 8 + Math.sin(a) * 6, 1.4, 0, TAU); c.fill(); }
  },
};

export const RECIPE = { id: 'arabe', name: 'El mercado árabe', scene: 'arabe', models: MODELS, icons: ICONS };
