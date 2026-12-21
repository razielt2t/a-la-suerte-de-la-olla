// La fonda en 3D: la receta de la empanada, del grano de trigo a la mesa dieciochera.
// Cada nivel es el anterior cocinado un paso más; "act" es la acción que muestra el globito al fusionar.
// Cada modelo cabe en un círculo de radio 1 (el de la física) y mira a la cámara (+z).
// build(b, m): b = constructor de three3d.js, m = expresión (0 normal, 1 parpadeo, 2 susto).
const PI = Math.PI;
const CREAM = '#fff3df';
const DOUGH = '#f4dcae', DOUGH2 = '#d9b47a';
const arcPts = (r, cy, a0, a1, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [Math.cos(a) * r, cy + Math.sin(a) * r]; });
// empanada: media luna con repulgue; baked = dorada y brillante
function empanada(b, o) {
  const { x = 0, y = 0, z = 0, s = 1, rz = 0, baked = true } = o;
  const pts = [...arcPts(.9 * s, -.3 * s, PI, 0), [.78 * s, -.44 * s], [0, -.48 * s], [-.78 * s, -.44 * s]].map(([px, py]) => [px * Math.cos(rz) - py * Math.sin(rz) + x, px * Math.sin(rz) + py * Math.cos(rz) + y]);
  b.puff(pts, .12 * s, .17 * s, { p: [0, 0, z], c: baked ? '#f0952e' : '#f7e3bc', c2: baked ? '#a3461a' : '#cfa268', ax: 'r', k: 1.8, n: .1, mat: baked ? 'g' : 'm' });
  for (let i = 0; i <= 11; i++) {
    const a = PI * .96 - i / 11 * PI * .92, px = Math.cos(a) * .97 * s, py = -.32 * s + Math.sin(a) * .97 * s;
    b.sph(.12 * s, { p: [px * Math.cos(rz) - py * Math.sin(rz) + x, px * Math.sin(rz) + py * Math.cos(rz) + y, z], r: [0, 0, a + PI / 2 + rz], s: [1.45, .85, .95], c: baked ? '#d9702a' : '#f0d6a4', c2: baked ? '#8e3a14' : '#b88a4e', ax: 'y', mat: baked ? 'g' : 'm' });
  }
}
// grano de trigo
const grain = (b, x, y, z, s, r = 0, c = '#b9d24c', c2 = '#6c8c22') => b.sph(s, { p: [x, y, z], r: [0, 0, r], s: [.62, 1, .6], c, c2, ax: 'x', mat: 'g' });

export const FONDA3D = [
  { n: 'Grano de trigo', p: 'granos de trigo', f: false, act: null, build(b, m) {
    b.sph(1, { p: [0, -.08, 0], s: [.66, .92, .62], c: '#f4c654', c2: '#b8761c', ax: 'x', k: 1.3, mat: 'g' });
    b.cap(.045, 1.1, { p: [-.02, -.08, .58], s: [1, 1, .5], c: '#8a5418' });
    for (let i = 0; i < 5; i++) b.cyl(.018, .028, .32, { p: [-.12 + i * .06, .9, 0], r: [0, 0, (i - 2) * .22], c: '#e8b040', c2: '#fff0b0' });
    b.face(m, { y: -.1, z: .6, sph: .62, s: .78 });
  } },
  { n: 'Espiga', p: 'espigas', f: true, act: 'crecer', build(b, m) {
    b.cyl(.035, .045, 1.3, { p: [0, -.55, -.05], r: [0, 0, .08], c: '#d8b050', c2: '#a07a28' });
    for (let i = 0; i < 6; i++) for (const sd of [-1, 1]) {
      const y = -.18 + i * .17, x = sd * (.2 - i * .015);
      grain(b, x, y, .02 + (i % 2) * .03, .2 - i * .012, -sd * .45, '#f0c860', '#b88430');
      b.cyl(.008, .008, .55, { p: [x * 1.6, y + .32, -.02], r: [0, 0, -sd * .45], c: '#f4dc90' });
    }
    grain(b, 0, .85, .04, .17, 0, '#f0c860', '#b88430');
    b.sph(.36, { p: [0, .2, .12], s: [1, 1.15, .45], c: '#f4cc60', c2: '#c08a30', ax: 'r', mat: 'g' });
    b.face(m, { y: .2, z: .28, s: .6 });
  } },
  { n: 'Saco de harina', p: 'sacos de harina', f: false, act: 'moler', build(b, m) {
    const sack = [[-.62, -.86], [.62, -.86], [.74, -.6], [.72, .1], [.55, .5], [.28, .66], [-.28, .66], [-.55, .5], [-.72, .1], [-.74, -.6]];
    b.puff(sack, .5, .3, { p: [0, -.04, 0], c: '#fbf5e8', c2: '#cdb894', ax: 'y', k: 1.4, n: .22 });
    b.cyl(.012, .012, .62, { p: [.42, -.16, .58], c: '#c8902a' });
    for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) b.sph(.07, { p: [.42 + sd * .07, -.34 + i * .13, .6], r: [0, 0, -sd * .5], s: [.6, 1, .4], c: '#e8a830', c2: '#b07018', ax: 'y', mat: 'g' });
    b.sph(.5, { p: [-.42, -.84, .3], s: [1, .3, .7], c: '#ffffff', c2: '#ece6da', ax: 'y' });
    b.tor(.3, .06, PI * 2, { p: [0, .6, 0], r: [PI / 2, 0, 0], s: [1, .55, 1], c: '#9a6a32' });
    for (const [x, y, r] of [[0, .78, .3], [-.18, .74, .2], [.2, .73, .2], [0, .92, .16]]) b.sph(r, { p: [x, y, .02], s: [1, .7, 1], c: '#ffffff', c2: '#e9e3d8', ax: 'y' });
    b.box(1.1, .05, .02, { p: [0, -.6, .56], c: '#2a6ad0' }); b.box(1.1, .05, .02, { p: [0, -.7, .56], c: '#d0392b' });
    b.face(m, { x: -.12, y: -.08, z: .55, s: .9 });
  } },
  { n: 'Bola de masa', p: 'bolas de masa', f: true, act: 'amasar', build(b, m) {
    b.sph(.96, { p: [0, -.05, 0], s: [1, .82, .9], c: '#fbe8c4', c2: '#d8b47a', ax: 'r', k: 1.8, n: .06 });
    for (let i = 0; i < 16; i++) { const a = i * 2.4, rr = .2 + (i % 5) * .13; b.sph(.025 + (i % 3) * .01, { p: [Math.cos(a) * rr, .12 + Math.sin(a) * rr * .6, .78 - rr * .25], c: '#ffffff' }); }
    b.sph(.18, { p: [.55, -.62, .3], s: [1, .4, 1], c: '#ffffff' });
    b.face(m, { y: -.08, z: .86, sph: .88, s: 1 });
  } },
  { n: 'Masa uslereada', p: 'masas uslereadas', f: true, act: 'uslero', build(b, m) {
    b.puff(arcPts(.9, 0, 0, PI * 2, 40).slice(0, 40).map(([x, y], i) => [x * (1 + .05 * Math.sin(i * 1.7)), y * (1 + .05 * Math.sin(i * 2.3))]), .1, .08, { p: [0, -.1, 0], c: '#f8e4b8', c2: '#dcb478', ax: 'r', k: 2.2, n: .08 });   // masa estirada
    for (let i = 0; i < 18; i++) { const a = i * 2.4, rr = .15 + (i % 6) * .12; b.sph(.03 + (i % 3) * .012, { p: [Math.cos(a) * rr, -.1 + Math.sin(a) * rr, .2], s: [1, 1, .3], c: '#ffffff' }); }
    b.cyl(.2, .2, 1.4, { p: [0, .3, .34], r: [0, 0, PI / 2 - .3], c: '#e0b070', c2: '#a8743a', ax: 'y', mat: 'g' });   // uslero
    for (const sd of [-1, 1]) { const cx = Math.cos(-.3) * sd * .86, cy = .3 + Math.sin(-.3) * sd * .86; b.cyl(.06, .06, .3, { p: [cx, cy, .34], r: [0, 0, PI / 2 - .3], c: '#8a5424' }); b.sph(.1, { p: [cx + Math.cos(-.3) * sd * .17, cy + Math.sin(-.3) * sd * .17, .34], c: '#7a4418', mat: 'g' }); }
    b.face(m, { y: -.38, z: .22, s: .9 });
  } },
  { n: 'Empanada cruda', p: 'empanadas crudas', f: true, act: 'rellenar', build(b, m) {
    b.box(1.95, .16, 1.0, { p: [0, -.6, 0], r: [.35, 0, 0], c: '#a8642c', c2: '#5e3014', ax: 'z' });   // tabla de amasar
    for (let i = 0; i < 5; i++) b.sph(.05, { p: [-.8 + i * .4, -.5, .42], s: [1.6, .4, 1], c: '#fff6e6' });   // harina
    empanada(b, { baked: false, y: -.02 });
    b.sph(.13, { p: [.66, -.5, .22], s: [1, .8, .6], c: '#7a3a1c', n: .4 });
    b.sph(.07, { p: [.78, -.46, .24], c: '#3b1a2e', mat: 'g' });
    for (let i = 0; i < 10; i++) b.sph(.025, { p: [-.5 + (i % 5) * .22, .1 + Math.floor(i / 5) * .2, .37], c: '#ffffff' });
    b.face(m, { y: -.12, z: .36, s: .95 });
  } },
  { n: 'Empanada de horno', p: 'empanadas de horno', f: true, act: 'hornear', build(b, m) {
    empanada(b, { baked: true, y: -.06 });
    for (const x of [-.3, .05, .4]) for (let k = 0; k < 3; k++) b.sph(.06 - k * .012, { p: [x + Math.sin(k * 2 + x * 5) * .05, .72 + k * .12, .05], c: '#ffffff', c2: '#e8e0d4', mat: 'g' });
    b.sph(.2, { p: [-.35, .25, .37], s: [1.2, .6, .2], c: '#ffe2a6', mat: 'g' });
    b.face(m, { y: -.16, z: .36, s: .95 });
  } },
  { n: 'Lata de empanadas', p: 'latas de empanadas', f: true, act: 'juntar', build(b, m) {
    b.box(1.9, .12, 1.0, { p: [0, -.62, 0], r: [.35, 0, 0], c: '#2a9ea6', c2: '#15606a', ax: 'z', mat: 'g' });
    b.box(1.9, .14, .06, { p: [0, -.6, .5], r: [.35, 0, 0], c: '#40b8bf', mat: 'g' });
    empanada(b, { s: .5, x: -.5, y: -.2, z: -.12, rz: .15 });
    empanada(b, { s: .5, x: .48, y: -.22, z: -.12, rz: -.1 });
    empanada(b, { s: .62, x: 0, y: -.06, z: .2 });
    b.face(m, { y: -.1, z: .41, s: .62 });
  } },
  { n: 'Canasto de empanadas', p: 'canastos de empanadas', f: false, act: 'servir', build(b, m) {
    b.lathe([[.001, -.85], [.62, -.85], [.78, -.6], [.88, -.15], [.92, .02], [.86, .05], [.001, .05]], { c: '#cc4a32', c2: '#7a2216', ax: 'y', n: .45 });
    for (const h of [-.65, -.42, -.2]) b.tor(.75 + (h + .85) * .22, .035, PI * 2, { p: [0, h, 0], r: [PI / 2, 0, 0], c: '#6c1c10' });
    b.tor(.9, .07, PI * 2, { p: [0, .03, 0], r: [PI / 2, 0, 0], c: '#a8301c' });
    b.tor(.62, .06, PI, { p: [0, .05, 0], c: '#a8301c' });
    for (let i = 0; i < 6; i++) b.box(.26, .03, .26, { p: [-.66 + i * .26, .06, .45], r: [.6, .2, 0], c: i % 2 ? '#ffffff' : '#3f9a3a' });
    empanada(b, { s: .42, x: -.38, y: .2, z: -.15, rz: .4 });
    empanada(b, { s: .42, x: .36, y: .22, z: -.1, rz: -.35 });
    empanada(b, { s: .45, x: 0, y: .32, z: -.3 });
    b.face(m, { y: -.42, z: .82, sph: .84, cy: -.4, s: .82 });
  } },
  { n: 'Mesa dieciochera', p: 'mesas dieciocheras', f: true, act: 'fiesta', build(b, m) {
    b.box(1.85, .09, 1.0, { p: [0, -.06, 0], c: '#3466b4', c2: '#1f4386', ax: 'z' });
    b.box(1.85, .5, .04, { p: [0, -.33, .5], c: '#3466b4', c2: '#1d3f7c', ax: 'y' });
    b.box(1.85, .07, .05, { p: [0, -.55, .51], c: '#d0392b' });
    for (const x of [-.78, .78]) b.box(.1, .38, .1, { p: [x, -.78, .4], c: '#8a5a2c' });
    b.lathe([[.001, 0], [.3, 0], [.36, .16], [.36, .2], [.001, .2]], { p: [-.45, -.02, .05], c: '#c8924a', c2: '#7d5220', ax: 'y', n: .45 });
    empanada(b, { s: .26, x: -.5, y: .25, z: 0, rz: .3 }); empanada(b, { s: .26, x: -.38, y: .27, z: .1, rz: -.3 });
    b.lathe([[.001, 0], [.2, 0], [.24, .14], [.001, .14]], { p: [.15, -.02, .2], c: '#a8542e', c2: '#6e2e14', ax: 'y' });
    for (let i = 0; i < 6; i++) b.box(.05, .05, .05, { p: [.06 + (i % 3) * .08, .13, .14 + Math.floor(i / 3) * .1], r: [i, i, 0], c: i % 2 ? '#d63a22' : '#4c9a2a' });
    b.lathe([[.001, 0], [.16, 0], [.2, .2], [.12, .4], [.07, .62], [.08, .7], [.001, .7]], { p: [.62, -.02, -.1], c: '#2f7a3a', c2: '#164a20', ax: 'y', mat: 'g' });
    b.cyl(.012, .012, .55, { p: [.3, .48, -.2], c: '#8a5a2c' });
    b.box(.3, .1, .01, { p: [.46, .68, -.2], c: '#ffffff' }); b.box(.3, .1, .01, { p: [.46, .58, -.2], c: '#d52b1e' });
    b.box(.1, .1, .012, { p: [.36, .68, -.195], c: '#0039a6' });
    b.face(m, { y: -.32, z: .53, s: .82 });
  } },
];

export const RECIPE = { id: 'fonda', name: 'La fonda', scene: 'fonda', models: FONDA3D };
