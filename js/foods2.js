// Cuatro menús más: la costa, la sanguchería, los dulces y la Pascua.
// Mismo contrato que draw.js: d(c, r, m) dibuja centrado en (0,0) con radio r; m = 0 normal, 1 parpadeo, 2 susto.
// Solo el "plano" de la comida con sombreado suave: el motor agrega luz, sombra y brillo.
import { face, disc, dot, blob, seeded, bowl, plate } from './draw.js';

const PI = Math.PI;
const lg = (c, x0, y0, x1, y1, ...cs) => { const g = c.createLinearGradient(x0, y0, x1, y1); cs.forEach((k, i) => g.addColorStop(i / (cs.length - 1), k)); return g; };
const poly = (c, col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill(); };
const ln = (c, col, w, pts) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); };
const rr = (c, x, y, w, h, k, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, k); c.fill(); };
// Banda horizontal (capa de sándwich) de ancho 2w, de y-h a y, con borde de abajo ondulado (wav = largo de la gota).
const band = (c, y, h, w, col, wav = 0, ph = 0) => { c.fillStyle = col; c.beginPath(); c.moveTo(-w, y - h); c.lineTo(w, y - h); for (let i = 0; i <= 16; i++) c.lineTo(w - 2 * w * i / 16, y + wav * (.5 + .5 * Math.sin(i * 1.9 + ph))); c.closePath(); c.fill(); };
// Pan en domo (tapa de arriba).
const dome = (c, y, w, h, c1, c2) => { c.fillStyle = lg(c, 0, y - h, 0, y, c2, c1); c.beginPath(); c.ellipse(0, y, w, h, 0, PI, 0); c.closePath(); c.fill(); };
// Gajo de limón (o lima) visto desde arriba.
const lemon = (c, x, y, s, rot, rind = '#e9c21e', pulp = '#fbef9a') => {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = rind; c.beginPath(); c.arc(0, 0, s, 0, PI); c.fill(); c.fillStyle = pulp; c.beginPath(); c.arc(0, s * .02, s * .8, 0, PI); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = s * .08; c.beginPath(); for (let i = 1; i < 4; i++) { c.moveTo(0, s * .05); c.lineTo(Math.cos(i * PI / 4) * s * .75, Math.sin(i * PI / 4) * s * .75); } c.stroke(); c.restore();
};
// Huevo frito suelto (clara irregular + yema).
const egg = (c, x, y, s, seed) => {
  const R = seeded(seed); c.fillStyle = '#fbf9f1'; c.beginPath();
  for (let i = 0; i <= 12; i++) { const a = i * PI / 6, q = s * (.82 + R() * .2); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill();
  c.strokeStyle = 'rgba(200,140,60,.55)'; c.lineWidth = s * .07; c.stroke();
  c.save(); c.translate(x - s * .05, y - s * .05); disc(c, s * .42, '#ef9410', '#ffd84e'); c.restore();
};
// Paila / pocillo blanco de loza: devuelve el radio interior.
const cup = (c, r, inner) => { disc(c, r, '#cfd6de', '#ffffff'); c.strokeStyle = '#86a9cf'; c.lineWidth = r * .04; c.beginPath(); c.arc(0, 0, r * .88, 0, 7); c.stroke(); disc(c, r * .8, inner[0], inner[1]); return r * .8; };
// Copa / ponchera de vidrio vista desde arriba.
const glass = (c, r, inner) => { disc(c, r, '#b9d3dc', '#f4fbfd'); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = r * .05; c.beginPath(); c.arc(0, 0, r * .9, PI * 1.05, PI * 1.6); c.stroke(); disc(c, r * .8, inner[0], inner[1]); return r * .8; };
// Pinza de jaiba.
const claw = (c, x, y, s, rot) => {
  c.save(); c.translate(x, y); c.rotate(rot);
  blob(c, -s * .95, s * .12, s * .5, s * .34, .2, '#b8361a');
  c.fillStyle = '#d8461c'; c.beginPath(); c.moveTo(s * .55, -s * .5); c.quadraticCurveTo(s * 1.6, -s * .75, s * 1.95, -s * .05); c.quadraticCurveTo(s * 1.3, -s * .3, s * .8, -s * .02); c.fill();
  c.beginPath(); c.moveTo(s * .55, s * .45); c.quadraticCurveTo(s * 1.5, s * .6, s * 1.8, s * .14); c.quadraticCurveTo(s * 1.2, s * .25, s * .8, s * .12); c.fill();
  blob(c, 0, 0, s, s * .62, 0, '#d8461c'); blob(c, -s * .2, -s * .22, s * .55, s * .2, -.1, '#f2874a');
  dot(c, s * 1.9, -s * .07, s * .13, '#3a1408'); dot(c, s * 1.75, s * .14, s * .12, '#3a1408'); c.restore();
};

// ---------- LA COSTA ----------
const costa = [
  ['Macha', 'machas', (c, r, m) => {
    c.save(); c.rotate(-.28);
    blob(c, 0, r * .16, r * .94, r * .5, 0, '#b98a7c');
    blob(c, r * .12, r * .34, r * .62, r * .2, .04, '#d4352a'); blob(c, r * .05, r * .3, r * .4, r * .08, .04, '#ef6a52');
    c.fillStyle = lg(c, 0, -r * .5, 0, r * .35, '#fcefe4', '#eabcad', '#c88f80'); c.beginPath(); c.ellipse(-r * .03, -r * .05, r * .9, r * .45, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(150,90,80,.3)'; c.lineWidth = r * .03; for (let k = 1; k < 4; k++) { c.beginPath(); c.ellipse(-r * .03, r * .02, r * .9 * k / 4, r * .45 * k / 4, 0, 0, PI); c.stroke(); }
    c.restore(); c.translate(-r * .04, -r * .12); face(c, r * .75, 0, m);
  }],
  ['Erizo', 'erizos', (c, r, m) => {
    const R = seeded(7); c.strokeStyle = '#2a0f2e'; c.lineCap = 'round'; c.lineWidth = Math.max(1, r * .04);
    for (let i = 0; i < 46; i++) { const a = i * PI * 2 / 46 + R() * .1, q = r * (.86 + R() * .14); c.beginPath(); c.moveTo(Math.cos(a) * r * .6, Math.sin(a) * r * .6); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); c.stroke(); }
    disc(c, r * .8, '#2e1033', '#6e3271');
    for (let i = 0; i < 26; i++) { const a = R() * 7, q = r * (.3 + R() * .45); dot(c, Math.cos(a) * q, Math.sin(a) * q, r * .035, '#9a5a9c'); }
    dot(c, 0, r * .3, r * .42, '#3a160e');
    for (let i = 0; i < 5; i++) { const a = i * PI * 2 / 5 - PI / 2; blob(c, Math.cos(a) * r * .21, r * .3 + Math.sin(a) * r * .21, r * .17, r * .1, a, '#ee7d12'); blob(c, Math.cos(a) * r * .2 - r * .03, r * .28 + Math.sin(a) * r * .2, r * .08, r * .045, a, '#ffb54a'); }
    c.translate(0, -r * .32); face(c, r * .55, 1, m);
  }],
  ['Ostión', 'ostiones', (c, r, m) => {
    poly(c, '#c98f68', [[-r * .38, r * .62], [r * .38, r * .62], [r * .3, r * .9], [-r * .3, r * .9]]);
    c.fillStyle = '#d9a37a'; c.beginPath(); for (let i = 0; i <= 36; i++) { const a = i * PI * 2 / 36, q = r * (i % 2 ? .84 : .9); c.lineTo(Math.cos(a) * q, -r * .05 + Math.sin(a) * q); } c.fill();
    c.save(); c.translate(0, -r * .05); disc(c, r * .76, '#e9c7a8', '#fbeee0'); c.restore();
    c.strokeStyle = 'rgba(170,110,70,.3)'; c.lineWidth = r * .03; for (let i = 0; i < 9; i++) { const a = PI * (1.1 + i * .1); c.beginPath(); c.moveTo(0, r * .62); c.lineTo(Math.cos(a) * r * .76, -r * .05 + Math.sin(a) * r * .76); c.stroke(); }
    blob(c, -r * .18, r * .2, r * .44, r * .2, -.5, '#f07a22'); blob(c, -r * .25, r * .14, r * .26, r * .08, -.5, '#ffad5e');
    c.save(); c.translate(r * .08, -r * .12); disc(c, r * .38, '#efe6d6', '#ffffff'); c.restore();
    c.translate(r * .06, -r * .13); face(c, r * .55, 0, m);
  }],
  ['Loco', 'locos', (c, r, m) => {
    blob(c, -r * .55, r * .5, r * .3, r * .17, -.5, '#7cb342'); blob(c, r * .6, r * .5, r * .28, r * .15, .5, '#8bc34a');
    const R = seeded(11); c.fillStyle = '#6e5a42'; c.beginPath(); for (let i = 0; i <= 24; i++) { const a = i * PI / 12, q = 1 + (R() - .5) * .08; c.lineTo(Math.cos(a) * r * .95 * q, Math.sin(a) * r * .8 * q); } c.fill();
    blob(c, 0, 0, r * .84, r * .7, 0, '#cbb59a');
    c.fillStyle = lg(c, 0, -r * .6, 0, r * .6, '#f6e2bc', '#d4ab78'); c.beginPath(); c.ellipse(0, r * .02, r * .72, r * .58, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(140,95,50,.35)'; c.lineWidth = r * .035; c.beginPath(); c.ellipse(0, r * .02, r * .62, r * .48, 0, 0, 7); c.stroke();
    [[0, -.32, .3], [-.2, -.24, .18], [.22, -.26, .2], [.05, -.48, .14]].forEach(([x, y, s]) => dot(c, x * r, y * r, s * r, '#fffbea'));
    dot(c, -r * .02, -r * .44, r * .06, 'rgba(255,255,255,.9)');
    c.translate(0, r * .14); face(c, r * .6, 0, m);
  }],
  ['Ceviche', 'ceviches', (c, r, m) => {
    const ri = glass(c, r, ['#b9cf6a', '#dcebaa']), R = seeded(21);
    for (let i = 0; i < 11; i++) { const a = i * PI * 2 / 11 + R() * .25, q = ri * (.52 + R() * .26), s = ri * .21; c.save(); c.translate(Math.cos(a) * q, Math.sin(a) * q); c.rotate(R()); rr(c, -s / 2, -s / 2, s, s, s * .22, '#ffffff'); c.strokeStyle = 'rgba(110,120,110,.55)'; c.lineWidth = s * .1; c.stroke(); c.restore(); }
    c.strokeStyle = '#8c2a78'; c.lineWidth = ri * .055; for (let i = 0; i < 6; i++) { const a = R() * 7, q = ri * (.45 + R() * .35); c.beginPath(); c.arc(Math.cos(a) * q, Math.sin(a) * q, ri * .14, a, a + 1.8); c.stroke(); }
    for (let i = 0; i < 10; i++) { const a = R() * 7, q = ri * (.4 + R() * .45); blob(c, Math.cos(a) * q, Math.sin(a) * q, ri * .06, ri * .035, a, '#2f8a22'); }
    lemon(c, ri * .55, ri * .55, ri * .36, -PI * .25, '#4a9a22', '#d9ef8c');
    face(c, r * .62, 0, m);
  }],
  ['Empanada de mariscos', 'empanadas de mariscos', (c, r, m) => {
    plate(c, r); lemon(c, r * .52, r * .5, r * .22, -.6);
    c.save(); c.translate(0, r * .1); c.fillStyle = lg(c, 0, -r * .65, 0, r * .3, '#f5b04a', '#d9822a', '#b8621a'); c.beginPath(); c.moveTo(-r * .78, r * .22); c.quadraticCurveTo(-r * .72, -r * .72, 0, -r * .68); c.quadraticCurveTo(r * .72, -r * .72, r * .78, r * .22); c.closePath(); c.fill();
    const R = seeded(31); for (let i = 0; i < 26; i++) { const x = (R() - .5) * r * 1.3, y = -r * .55 + R() * r * .7; if (Math.abs(x) < r * (.75 - Math.max(0, -y - r * .35) * 1.4)) { dot(c, x, y, r * (.025 + R() * .03), '#ffd88a'); dot(c, x + r * .01, y + r * .01, r * .015, '#b86018'); } }
    for (let i = 0; i < 9; i++) { const x = -r * .72 + i * r * .18; blob(c, x, r * .24, r * .1, r * .07, .6, '#a8541a'); blob(c, x - r * .02, r * .21, r * .05, r * .03, .6, '#f0a84a'); }
    c.restore(); c.translate(0, -r * .14); face(c, r * .78, 0, m);
  }],
  ['Merluza frita', 'merluzas fritas', (c, r, m) => {
    plate(c, r); c.save(); c.rotate(-.2);
    c.fillStyle = lg(c, 0, -r * .45, 0, r * .45, '#f3b852', '#d48a2c', '#b4661c');
    c.beginPath(); c.moveTo(-r * .72, 0); c.bezierCurveTo(-r * .7, -r * .48, r * .3, -r * .5, r * .55, -r * .2); c.quadraticCurveTo(r * .74, -r * .05, r * .72, r * .1); c.bezierCurveTo(r * .4, r * .45, -r * .6, r * .5, -r * .72, 0); c.fill();
    const R = seeded(41); for (let i = 0; i < 40; i++) { const x = (R() - .5) * r * 1.2, y = (R() - .5) * r * .55; dot(c, x, y, r * .025, R() > .5 ? '#f8d07a' : '#a85a16'); }
    c.restore(); lemon(c, r * .3, r * .5, r * .24, -.2);
    blob(c, -r * .45, r * .48, r * .1, r * .06, .4, '#4a9a32'); blob(c, -r * .32, r * .52, r * .08, r * .05, -.3, '#5aaa3a');
    c.translate(-r * .05, -r * .08); face(c, r * .7, 0, m);
  }],
  ['Pastel de jaiba', 'pasteles de jaiba', (c, r, m) => {
    [-1, 1].forEach(s => { for (let k = 0; k < 3; k++) ln(c, '#c23c18', r * .07, [[s * r * .7, r * (.05 + k * .16)], [s * r * .93, r * (.12 + k * .2)]]); });
    c.fillStyle = lg(c, 0, -r * .7, 0, r * .7, '#f2783a', '#d8461c', '#a82e12'); c.beginPath();
    for (let i = 0; i <= 48; i++) { const a = i * PI * 2 / 48, sp = Math.sin(a) < -.15 && i % 2 ? .9 : 1; c.lineTo(Math.cos(a) * r * .86 * sp, r * .08 + Math.sin(a) * r * .7 * sp); } c.closePath(); c.fill();
    c.fillStyle = lg(c, 0, -r * .45, 0, r * .6, '#fbd878', '#e9a83a'); c.beginPath(); c.ellipse(0, r * .12, r * .66, r * .52, 0, 0, 7); c.fill();
    const R = seeded(51); for (let i = 0; i < 16; i++) { const a = R() * 7, q = Math.sqrt(R()) * .85; blob(c, Math.cos(a) * q * r * .6, r * .12 + Math.sin(a) * q * r * .46, r * (.04 + R() * .06), r * (.03 + R() * .04), a, 'rgba(165,85,20,.6)'); }
    claw(c, -r * .02, -r * .5, r * .27, -.25);
    c.translate(0, r * .2); face(c, r * .6, 0, m);
  }],
  ['Chupe de locos', 'chupes de locos', (c, r, m) => {
    const ri = bowl(c, r, ['#c98030', '#efbc5c']), R = seeded(61);
    for (let i = 0; i < 90; i++) { const a = R() * 7, q = ri * Math.sqrt(R()) * .95; dot(c, Math.cos(a) * q, Math.sin(a) * q, ri * (.02 + R() * .025), ['#8a4a16', '#b8701e', '#f2d080', '#6e3410'][i % 4]); }
    c.save(); c.translate(ri * .42, -ri * .42); c.rotate(.5);
    c.fillStyle = '#6e5a42'; c.beginPath(); for (let i = 0; i <= 20; i++) { const a = i * PI / 10, q = 1 + (R() - .5) * .12; c.lineTo(Math.cos(a) * ri * .38 * q, Math.sin(a) * ri * .28 * q); } c.fill();
    c.fillStyle = lg(c, -ri * .3, -ri * .2, ri * .3, ri * .2, '#d6e6dc', '#e9cfe0', '#c7d6ea'); c.beginPath(); c.ellipse(ri * .02, 0, ri * .3, ri * .2, 0, 0, 7); c.fill();
    for (let i = 0; i < 4; i++) dot(c, -ri * .26 + i * ri * .1, -ri * .2, ri * .03, '#3e2e20');
    c.restore();
    c.translate(-r * .06, r * .1); face(c, r * .62, 0, m);
  }],
  ['Caldillo de congrio', 'caldillos de congrio', (c, r, m) => {
    plate(c, r); disc(c, r * .78, '#cfc6b2', '#f2ede2'); disc(c, r * .7, '#d4581e', '#f6a050');
    const R = seeded(71);
    for (let i = 0; i < 14; i++) { const a = R() * 7, q = r * (.2 + R() * .45); c.strokeStyle = 'rgba(255,220,140,.6)'; c.lineWidth = r * .015; c.beginPath(); c.arc(Math.cos(a) * q, Math.sin(a) * q, r * (.02 + R() * .03), 0, 7); c.stroke(); }
    [[-.48, -.3, .17], [.45, -.38, .15], [.5, .3, .16], [-.38, .42, .15]].forEach(([x, y, s], i) => { blob(c, x * r, y * r, s * r, s * r * .82, i, '#e0b856'); blob(c, x * r - s * r * .2, y * r - s * r * .2, s * r * .55, s * r * .4, i, '#f8e29a'); });
    [[.1, -.55], [-.6, .05], [.2, .55]].forEach(([x, y]) => { dot(c, x * r, y * r, r * .09, '#ec7418'); dot(c, x * r, y * r, r * .05, '#f9a24a'); });
    c.save(); c.rotate(-.15); rr(c, -r * .4, -r * .26, r * .8, r * .5, r * .16, '#8a6a74'); c.fillStyle = lg(c, 0, -r * .26, 0, r * .2, '#fff6f0', '#f2c9ba'); c.beginPath(); c.roundRect(-r * .4, -r * .2, r * .8, r * .44, r * .15); c.fill();
    c.strokeStyle = 'rgba(210,150,130,.6)'; c.lineWidth = r * .02; for (let k = -2; k <= 2; k++) { c.beginPath(); c.arc(k * r * .14, r * .02, r * .14, PI * .6, PI * 1.4); c.stroke(); } c.restore();
    for (let i = 0; i < 12; i++) { const a = R() * 7, q = r * (.3 + R() * .35); blob(c, Math.cos(a) * q, Math.sin(a) * q, r * .05, r * .03, a, '#2f8a2a'); }
    c.translate(0, r * .02); face(c, r * .55, 0, m);
  }],
];

// ---------- LA SANGUCHERÍA ----------
const sangucheria = [
  ['Papas fritas', 'papas fritas', (c, r, m) => {
    const R = seeded(81);
    for (let i = 0; i < 10; i++) { const x = -r * .42 + i * r * .093, a = (R() - .5) * .5, l = r * (.55 + R() * .3); c.save(); c.translate(x, -r * .1); c.rotate(a); rr(c, -r * .065, -l, r * .13, l, r * .03, i % 2 ? '#f6cb42' : '#ffdc62'); rr(c, -r * .065, -l, r * .04, l, r * .02, '#e8a72a'); c.restore(); }
    c.fillStyle = lg(c, -r * .5, 0, r * .5, 0, '#ff5a4a', '#d42a22', '#a81a14'); c.beginPath(); c.moveTo(-r * .6, -r * .22); c.lineTo(r * .6, -r * .22); c.lineTo(0, r * .95); c.closePath(); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-r * .6, -r * .22); c.lineTo(r * .6, -r * .22); c.lineTo(r * .54, -r * .1); c.lineTo(-r * .54, -r * .1); c.closePath(); c.fill();
    c.translate(0, r * .16); face(c, r * .55, 1, m);
  }],
  ['Huevo frito', 'huevos fritos', (c, r, m) => {
    const R = seeded(91); c.fillStyle = '#fbf9f2'; c.beginPath(); const pts = []; for (let i = 0; i < 11; i++) { const a = i * PI * 2 / 11, q = r * (.8 + R() * .2); pts.push([Math.cos(a) * q, Math.sin(a) * q]); }
    pts.forEach((p, i) => { const n = pts[(i + 1) % pts.length]; const mx = (p[0] + n[0]) / 2, my = (p[1] + n[1]) / 2; if (!i) { const l = pts[pts.length - 1]; c.moveTo((l[0] + p[0]) / 2, (l[1] + p[1]) / 2); } c.quadraticCurveTo(p[0], p[1], mx, my); }); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(205,140,60,.7)'; c.lineWidth = r * .07; c.stroke();
    c.save(); c.translate(r * .04, r * .05); disc(c, r * .5, '#ef9410', '#ffd84e'); c.restore();
    face(c, r * .85, 0, m);
  }],
  ['Vienesa', 'vienesas', (c, r, m) => {
    const p = () => { c.beginPath(); c.moveTo(-r * .72, r * .22); c.quadraticCurveTo(0, -r * .58, r * .72, r * .22); };
    c.lineCap = 'round'; c.strokeStyle = '#b8503e'; c.lineWidth = r * .52; p(); c.stroke(); c.strokeStyle = '#e57f6a'; c.lineWidth = r * .44; p(); c.stroke();
    c.save(); c.translate(0, -r * .1); c.strokeStyle = '#f7aa94'; c.lineWidth = r * .12; p(); c.stroke(); c.restore();
    c.translate(0, -r * .15); face(c, r * .5, 0, m);
  }],
  ['As', 'ases', (c, r, m) => {
    c.save(); c.rotate(-.55);
    rr(c, -r * .92, -r * .36, r * 1.84, r * .72, r * .34, '#c9802e'); rr(c, -r * .88, -r * .32, r * 1.76, r * .64, r * .3, '#eeb466');
    rr(c, -r * .74, -r * .18, r * 1.48, r * .36, r * .16, '#6a3416');
    const R = seeded(105); for (let i = 0; i < 7; i++) { const x = -r * .46 + i * r * .155; blob(c, x, (R() - .5) * r * .1, r * .17, r * .15, R() * 3, i % 2 ? '#86bf38' : '#9fd04a'); dot(c, x - r * .04, -r * .05, r * .05, '#c3e472'); }
    c.restore(); face(c, r * .55, 0, m);
  }],
  ['Italiano', 'italianos', (c, r, m) => {
    c.save(); c.rotate(-.18);
    rr(c, -r * .97, -r * .12, r * 1.94, r * .26, r * .13, '#c25c44');
    rr(c, -r * .84, -r * .38, r * 1.68, r * .76, r * .36, '#c98a3e'); rr(c, -r * .8, -r * .34, r * 1.6, r * .64, r * .32, '#f0b866');
    blob(c, -r * .45, 0, r * .3, r * .25, 0, '#7fb53a'); blob(c, -r * .48, -r * .05, r * .16, r * .1, 0, '#a5d25a');
    blob(c, 0, 0, r * .24, r * .26, 0, '#fffdf2');
    blob(c, r * .45, 0, r * .28, r * .24, 0, '#c8201a'); const R = seeded(101); for (let i = 0; i < 6; i++) rr(c, r * (.26 + R() * .3), r * (-.2 + R() * .26), r * .13, r * .13, r * .03, i % 2 ? '#d3261c' : '#ef4a3a');
    c.restore(); face(c, r * .46, 0, m);
  }],
  ['Barros jarpa', 'barros jarpa', (c, r, m) => {
    rr(c, -r * .82, r * .36, r * 1.64, r * .24, r * .1, '#e9c98a');
    band(c, r * .4, r * .26, r * .84, '#f08a9c', r * .1, 1); band(c, r * .22, r * .08, r * .84, '#f7b2bf', r * .05, 4);
    band(c, r * .16, r * .12, r * .86, '#f9c62a', r * .28, 2);
    [-1, 1].forEach(s => { c.fillStyle = lg(c, 0, -r * .75, 0, r * .05, '#fbe6b4', '#e2b46a'); c.beginPath(); c.ellipse(s * r * .4, r * .02, r * .44, r * .66, 0, PI, 0); c.closePath(); c.fill(); ln(c, '#b8843e', r * .05, [[s * r * .4, -r * .5], [s * r * .4, -r * .08]]); ln(c, '#b8843e', r * .05, [[s * r * .2, -r * .3], [s * r * .6, -r * .3]]); });
    c.translate(0, -r * .26); face(c, r * .6, 0, m);
  }],
  ['Barros luco', 'barros luco', (c, r, m) => {
    rr(c, -r * .76, r * .38, r * 1.52, r * .22, r * .1, '#b8661e');
    band(c, r * .42, r * .14, r * .78, '#4e220c', r * .04, 1);
    band(c, r * .3, r * .1, r * .82, '#f9c62a', r * .3, 2);
    dome(c, r * .2, r * .8, r * .82, '#9a4e14', '#e8a04a'); dot(c, -r * .36, -r * .38, r * .13, 'rgba(255,255,255,.28)');
    c.translate(0, -r * .26); face(c, r * .62, 1, m);
  }],
  ['Chacarero', 'chacareros', (c, r, m) => {
    rr(c, -r * .74, r * .4, r * 1.48, r * .22, r * .1, '#d9a050');
    band(c, r * .42, r * .08, r * .76, '#6a3416', r * .04, 1);
    band(c, r * .34, r * .12, r * .8, '#d8261c', r * .06, 3); for (let i = 0; i < 5; i++) dot(c, -r * .56 + i * r * .28, r * .29, r * .045, '#ff9a80');
    const R = seeded(111); for (let i = 0; i < 8; i++) { const y = r * (.06 + (i % 4) * .05), a = (i % 2 ? .18 : -.18) + (R() - .5) * .2, x = (i < 4 ? -1 : 1) * r * .32; c.save(); c.translate(x, y); c.rotate(a); rr(c, -r * .5, -r * .04, r * 1, r * .08, r * .04, i % 3 ? '#3f9a22' : '#5ab030'); c.restore(); }
    [[-.4, .04], [.15, .0], [.5, .06]].forEach(([x, y]) => { dot(c, x * r, y * r, r * .07, '#9ad23a'); dot(c, x * r, y * r, r * .03, '#e8f5b0'); });
    dome(c, r * .02, r * .76, r * .74, '#d08a38', '#f6d08a');
    c.translate(0, -r * .32); face(c, r * .6, 0, m);
  }],
  ['Lomito', 'lomitos', (c, r, m) => {
    rr(c, -r * .6, r * .56, r * 1.2, r * .26, r * .12, '#d9a050');
    for (let i = 0; i < 4; i++) band(c, r * (.6 - i * .07), r * .08, r * .64, i % 2 ? '#e2b48e' : '#f0ccaa', r * .05, i);
    const R = seeded(121); c.lineWidth = r * .03; c.strokeStyle = '#efe08a'; for (let i = 0; i < 14; i++) { const x = (R() - .5) * r * 1.1, y = r * (.26 + R() * .08); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + r * .07, y - r * .08, x + r * .15, y); c.stroke(); }
    band(c, r * .24, r * .1, r * .66, '#86bf38', r * .06, 2);
    band(c, r * .16, r * .1, r * .68, '#ffffff', r * .2, 5);
    dome(c, r * .08, r * .64, r * .92, '#c8802e', '#f4cc84'); dot(c, -r * .28, -r * .5, r * .1, 'rgba(255,255,255,.3)');
    c.translate(0, -r * .34); face(c, r * .55, 0, m);
  }],
  ['Chorrillana', 'chorrillanas', (c, r, m) => {
    plate(c, r); const R = seeded(131);
    for (let i = 0; i < 46; i++) { const a = R() * 7, q = r * Math.sqrt(R()) * .66; c.save(); c.translate(Math.cos(a) * q, Math.sin(a) * q); c.rotate(R() * 7); rr(c, -r * .15, -r * .045, r * .3, r * .09, r * .02, ['#f6cb42', '#ffdc62', '#e8b234'][i % 3]); c.restore(); }
    for (let i = 0; i < 14; i++) { const a = R() * 7, q = r * Math.sqrt(R()) * .6; c.save(); c.translate(Math.cos(a) * q, Math.sin(a) * q); c.rotate(R() * 7); rr(c, -r * .12, -r * .04, r * .24, r * .08, r * .03, '#6a3214'); c.restore(); }
    c.strokeStyle = '#b8742c'; c.lineWidth = r * .035; for (let i = 0; i < 12; i++) { const a = R() * 7, q = r * Math.sqrt(R()) * .62; c.beginPath(); c.arc(Math.cos(a) * q, Math.sin(a) * q, r * .08, a, a + 2); c.stroke(); }
    egg(c, r * .42, r * .4, r * .25, 5); egg(c, -r * .46, r * .34, r * .22, 9); egg(c, 0, -r * .1, r * .42, 3);
    c.translate(0, -r * .1); face(c, r * .62, 0, m);
  }],
];

// ---------- LOS DULCES ----------
const dulces = [
  ['Cuchuflí', 'cuchuflíes', (c, r, m) => {
    c.save(); c.rotate(-.3);
    c.fillStyle = lg(c, 0, -r * .32, 0, r * .32, '#fadc9a', '#e0a24a', '#b8772a'); c.beginPath(); c.roundRect(-r * .82, -r * .32, r * 1.64, r * .64, r * .3); c.fill();
    c.strokeStyle = 'rgba(160,100,30,.6)'; c.lineWidth = r * .035; for (let i = 0; i < 7; i++) { const x = -r * .62 + i * r * .2; c.beginPath(); c.moveTo(x - r * .1, r * .3); c.lineTo(x + r * .1, -r * .3); c.stroke(); }
    [-1, 1].forEach(s => { blob(c, s * r * .8, 0, r * .13, r * .3, 0, '#6e3412'); blob(c, s * r * .8, 0, r * .07, r * .2, 0, '#a5602a'); });
    c.restore(); face(c, r * .55, 0, m);
  }],
  ['Chumbeque', 'chumbeques', (c, r, m) => {
    c.save(); c.beginPath(); c.roundRect(-r * .7, -r * .7, r * 1.4, r * 1.4, r * .1); c.clip();
    const cols = ['#f1d29a', '#e5731f', '#f1d29a', '#6e3414', '#f1d29a', '#e5731f', '#f1d29a', '#6e3414', '#f1d29a'];
    cols.forEach((k, i) => { c.fillStyle = k; c.fillRect(-r * .7, -r * .7 + i * r * 1.4 / 9, r * 1.4, r * 1.4 / 9 + 1); });
    c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(-r * .7, -r * .7, r * 1.4, r * .06); c.restore();
    rr(c, -r * .5, -r * .26, r * 1.0, r * .5, r * .06, '#fffaf0'); c.strokeStyle = '#c8202a'; c.lineWidth = r * .035; c.beginPath(); c.roundRect(-r * .45, -r * .21, r * .9, r * .4, r * .04); c.stroke();
    face(c, r * .6, 0, m);
  }],
  ['Chilenito', 'chilenitos', (c, r, m) => {
    rr(c, -r * .8, r * .44, r * 1.6, r * .18, r * .09, '#e2b778');
    rr(c, -r * .76, r * .32, r * 1.52, r * .14, r * .07, '#7a3c14');
    rr(c, -r * .8, r * .16, r * 1.6, r * .18, r * .09, '#ecc68a');
    c.fillStyle = lg(c, 0, -r * .9, 0, r * .2, '#ffffff', '#ece6dc'); c.beginPath(); c.ellipse(0, r * .2, r * .78, r * 1.05, 0, PI, 0); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(200,190,175,.6)'; c.lineWidth = r * .03; c.beginPath(); c.ellipse(0, r * .2, r * .5, r * .7, 0, PI * 1.15, PI * 1.85); c.stroke();
    c.translate(0, -r * .3); face(c, r * .62, 0, m);
  }],
  ['Empolvado', 'empolvados', (c, r, m) => {
    c.save(); c.beginPath(); c.ellipse(0, 0, r * .92, r * .8, 0, 0, 7); c.clip();
    c.fillStyle = lg(c, 0, -r * .8, 0, r * .8, '#ffffff', '#f2ece4', '#ddd3c8'); c.fillRect(-r, -r, r * 2, r * 2);
    c.fillStyle = '#d8456a'; c.fillRect(-r, -r * .02, r * 2, r * .14); c.fillStyle = '#fff6e8'; c.fillRect(-r, -r * .08, r * 2, r * .07);
    const R = seeded(141); for (let i = 0; i < 40; i++) dot(c, (R() - .5) * r * 1.7, (R() - .5) * r * 1.5, r * .02, R() > .5 ? '#ffffff' : '#e4dcd2');
    c.restore(); c.translate(0, -r * .38); face(c, r * .55, 0, m);
  }],
  ['Picarón', 'picarones', (c, r, m) => {
    c.fillStyle = lg(c, -r, -r, r, r, '#d2843a', '#a0521c', '#7a3810'); c.beginPath(); c.ellipse(0, 0, r * .95, r * .88, 0, 0, 7); c.moveTo(r * .2, r * .1); c.ellipse(0, r * .1, r * .2, r * .18, 0, 0, 7, true); c.fill('evenodd');
    c.save(); c.beginPath(); c.ellipse(0, 0, r * .95, r * .88, 0, 0, 7); c.moveTo(r * .2, r * .1); c.ellipse(0, r * .1, r * .2, r * .18, 0, 0, 7, true); c.clip('evenodd');
    c.fillStyle = 'rgba(80,25,5,.75)'; c.beginPath(); c.moveTo(-r, -r); c.lineTo(r, -r); for (let i = 0; i <= 10; i++) c.lineTo(r - i * r * .2, -r * .05 + (i % 2 ? r * .25 : 0)); c.closePath(); c.fill();
    c.restore();
    c.strokeStyle = 'rgba(255,210,150,.55)'; c.lineWidth = r * .05; c.beginPath(); c.arc(0, 0, r * .72, PI * 1.1, PI * 1.45); c.stroke();
    c.translate(0, -r * .48); face(c, r * .52, 1, m);
  }],
  ['Sopaipilla pasada', 'sopaipillas pasadas', (c, r, m) => {
    disc(c, r, '#5a1c06', '#9c4416'); c.strokeStyle = '#3e1204'; c.lineWidth = r * .06; c.beginPath(); c.arc(0, 0, r * .85, 0, 7); c.stroke();
    c.strokeStyle = 'rgba(255,190,120,.45)'; c.lineWidth = r * .05; c.beginPath(); c.arc(0, 0, r * .62, PI * 1.1, PI * 1.5); c.stroke(); c.beginPath(); c.arc(0, 0, r * .4, PI * 1.15, PI * 1.4); c.stroke();
    c.save(); c.translate(r * .35, r * .55); c.rotate(-.4); rr(c, -r * .35, -r * .06, r * .7, r * .12, r * .05, '#7a3e1c'); c.restore();
    ln(c, '#f08a1e', r * .08, [[-r * .6, r * .4], [-r * .45, r * .55], [-r * .25, r * .6]]);
    face(c, r, 1, m);
  }],
  ['Pie de limón', 'pies de limón', (c, r, m) => {
    disc(c, r, '#b8742e', '#e8b068'); for (let i = 0; i < 22; i++) { const a = i * PI * 2 / 22; dot(c, Math.cos(a) * r * .9, Math.sin(a) * r * .9, r * .1, i % 2 ? '#d29650' : '#e2aa62'); }
    dot(c, 0, 0, r * .8, '#f4cf2a');
    c.save(); c.translate(-r * .02, -r * .02); disc(c, r * .74, '#efe6d6', '#ffffff'); c.restore();
    const R = seeded(151); [[.58, 10, .2], [.32, 6, .6]].forEach(([q, n, o]) => { for (let i = 0; i < n; i++) { const a = i * PI * 2 / n + o, x = Math.cos(a) * r * q, y = Math.sin(a) * r * q; dot(c, x + r * .02, y + r * .02, r * .1, '#e2d6c2'); dot(c, x, y, r * .09, '#ffffff'); dot(c, x + r * .015, y + r * .015, r * .04, '#c98a3e'); } });
    [[-.42, -.42], [.5, -.25], [-.1, .55]].forEach(([x, y]) => { c.save(); c.translate(x * r, y * r); dot(c, 0, 0, r * .17, '#e0b010'); dot(c, 0, 0, r * .13, '#f8de3a'); c.strokeStyle = '#fffbe0'; c.lineWidth = r * .02; c.beginPath(); for (let k = 0; k < 4; k++) { c.moveTo(Math.cos(k * PI / 4) * r * .12, Math.sin(k * PI / 4) * r * .12); c.lineTo(-Math.cos(k * PI / 4) * r * .12, -Math.sin(k * PI / 4) * r * .12); } c.stroke(); c.restore(); });
    face(c, r * .55, 0, m);
  }],
  ['Leche nevada', 'leches nevadas', (c, r, m) => {
    const ri = cup(c, r, ['#eebf3a', '#ffe88a']), R = seeded(161);
    [[-.5, -.4], [.45, -.45], [.55, .35], [-.45, .45]].forEach(([x, y]) => { for (let k = 0; k < 3; k++) { const ox = (R() - .5) * ri * .25, oy = (R() - .5) * ri * .2; dot(c, x * ri + ox + ri * .02, y * ri + oy + ri * .03, ri * .17, '#e6dfd2'); dot(c, x * ri + ox, y * ri + oy, ri * .16, '#ffffff'); } });
    for (let i = 0; i < 26; i++) { const a = R() * 7, q = ri * Math.sqrt(R()) * .9; dot(c, Math.cos(a) * q, Math.sin(a) * q, ri * .022, '#9a5a28'); }
    face(c, r * .62, 0, m);
  }],
  ['Torta tres leches', 'tortas tres leches', (c, r, m) => {
    c.fillStyle = lg(c, 0, -r * .35, 0, r * .66, '#fbe7b0', '#f0cf80', '#dcae5a'); c.beginPath(); c.roundRect(-r * .7, -r * .35, r * 1.4, r * 1.0, r * .08); c.fill();
    rr(c, -r * .7, r * .38, r * 1.4, r * .07, 0, '#fffaf0');
    rr(c, -r * .72, -r * .52, r * 1.44, r * .24, r * .08, '#fffdf7');
    for (let i = 0; i < 5; i++) { dot(c, -r * .56 + i * r * .28, -r * .52, r * .13, '#f3eee6'); dot(c, -r * .58 + i * r * .28, -r * .55, r * .1, '#ffffff'); }
    ln(c, '#5a7a2a', r * .04, [[0, -r * .72], [r * .1, -r * .92]]); dot(c, 0, -r * .66, r * .14, '#c8102e'); dot(c, -r * .04, -r * .7, r * .045, '#ff7a8a');
    c.translate(0, r * .12); face(c, r * .62, 0, m);
  }],
  ['Torta de panqueque', 'tortas de panqueque', (c, r, m) => {
    const w = r * .86, ty = -r * .3, by = r * .44, ry = r * .32;
    c.save(); c.beginPath(); c.moveTo(-w, ty); c.lineTo(-w, by); c.ellipse(0, by, w, ry, 0, PI, 0, true); c.lineTo(w, ty); c.closePath(); c.clip();
    const cols = ['#f3d394', '#7a3c14', '#f3d394', '#f08a24', '#f3d394', '#7a3c14', '#f3d394', '#f08a24', '#f3d394', '#7a3c14', '#f3d394'];
    const h = (by + ry - ty) / cols.length; cols.forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.ellipse(0, ty + i * h + h, w, ry, 0, 0, PI); c.lineTo(-w, ty + i * h); c.lineTo(w, ty + i * h); c.closePath(); c.fill(); });
    c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(w * .55, ty, w, r * 2); c.restore();
    c.fillStyle = lg(c, 0, ty - ry, 0, ty + ry, '#ffffff', '#f4ebdc'); c.beginPath(); c.ellipse(0, ty, w, ry, 0, 0, 7); c.fill();
    for (let i = 0; i < 9; i++) { const a = i * PI * 2 / 9; const x = Math.cos(a) * w * .84, y = ty + Math.sin(a) * ry * .78; dot(c, x, y, r * .08, '#8a4818'); dot(c, x - r * .02, y - r * .02, r * .035, '#c27a3a'); }
    [[-.35, -.08], [.35, -.1]].forEach(([x, k]) => { c.save(); c.translate(x * r, ty - r * .02); c.rotate(k); c.fillStyle = '#f08a1e'; c.beginPath(); c.arc(0, 0, r * .16, PI, 0); c.fill(); c.fillStyle = '#ffc25a'; c.beginPath(); c.arc(0, 0, r * .12, PI, 0); c.fill(); c.restore(); });
    dot(c, 0, ty - ry * .85, r * .1, '#c8102e');
    c.translate(0, ty + r * .1); face(c, r * .5, 0, m);
  }],
];

// ---------- LA PASCUA ----------
const pascua = [
  ['Cereza', 'cerezas', (c, r, m) => {
    ln(c, '#5a6a2a', r * .07, [[-r * .38, r * .05], [-r * .1, -r * .5], [r * .12, -r * .85]]); ln(c, '#5a6a2a', r * .07, [[r * .32, r * .02], [r * .2, -r * .45], [r * .12, -r * .85]]);
    blob(c, r * .38, -r * .82, r * .26, r * .11, -.3, '#3f8f2f');
    c.save(); c.translate(-r * .4, r * .4); disc(c, r * .45, '#9a0c1c', '#ff4a5a'); c.restore();
    c.save(); c.translate(r * .32, r * .38); disc(c, r * .5, '#9a0c1c', '#ff4a5a'); c.translate(0, r * .04); face(c, r * .52, 1, m); c.restore();
  }],
  ['Frutilla', 'frutillas', (c, r, m) => {
    c.fillStyle = lg(c, -r * .6, -r * .6, r * .5, r * .9, '#ff6a6a', '#d81e2e', '#a80f1e'); c.beginPath(); c.moveTo(0, r * .95); c.bezierCurveTo(-r * 1.05, r * .3, -r * .95, -r * .68, 0, -r * .58); c.bezierCurveTo(r * .95, -r * .68, r * 1.05, r * .3, 0, r * .95); c.fill();
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const x = (i - 2 + (j % 2) * .5) * r * .3, y = -r * .32 + j * r * .25; if (Math.abs(x) < r * (.8 - j * .14) && !(Math.abs(x) < r * .4 && Math.abs(y - r * .05) < r * .16)) blob(c, x, y, r * .035, r * .05, 0, '#ffe066'); }
    for (let i = 0; i < 5; i++) { const a = PI + i * PI / 4; blob(c, Math.cos(a) * r * .25, -r * .62 + Math.sin(a) * r * .08, r * .22, r * .08, a, '#3a8a2a'); }
    ln(c, '#3a7a2a', r * .07, [[0, -r * .62], [r * .05, -r * .9]]);
    c.translate(0, r * .05); face(c, r * .7, 1, m);
  }],
  ['Damasco', 'damascos', (c, r, m) => {
    disc(c, r * .8, '#e04e06', '#ff9a2a');
    c.strokeStyle = '#a83a06'; c.lineWidth = r * .08; c.beginPath(); c.moveTo(r * .05, -r * .78); c.quadraticCurveTo(r * .38, -r * .15, r * .18, r * .55); c.stroke();
    c.strokeStyle = 'rgba(255,190,120,.6)'; c.lineWidth = r * .03; c.beginPath(); c.moveTo(r * .13, -r * .74); c.quadraticCurveTo(r * .46, -r * .15, r * .26, r * .5); c.stroke();
    ln(c, '#6a4a22', r * .08, [[0, -r * .74], [r * .03, -r * .88]]);
    c.translate(-r * .16, r * .12); face(c, r * .62, 0, m);
  }],
  ['Durazno', 'duraznos', (c, r, m) => {
    disc(c, r * .95, '#efb030', '#ffe88a'); { const g = c.createRadialGradient(r * .38, r * .22, 0, r * .38, r * .22, r * .7); g.addColorStop(0, 'rgba(220,40,40,.7)'); g.addColorStop(1, 'rgba(220,40,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * .95, 0, 7); c.fill(); }
    const R = seeded(165); for (let i = 0; i < 70; i++) { const a = R() * 7, q = r * Math.sqrt(R()) * .9; dot(c, Math.cos(a) * q, Math.sin(a) * q, r * .012, 'rgba(255,255,255,.55)'); }
    c.strokeStyle = 'rgba(190,90,40,.5)'; c.lineWidth = r * .04; c.beginPath(); c.moveTo(-r * .05, -r * .9); c.quadraticCurveTo(-r * .4, -r * .2, -r * .22, r * .55); c.stroke();
    ln(c, '#6a4a22', r * .08, [[0, -r * .88], [r * .06, -r * 1.0]]);
    c.save(); c.translate(r * .42, -r * .84); c.rotate(-.3); c.fillStyle = '#3a8a2a'; c.beginPath(); c.moveTo(-r * .38, 0); c.quadraticCurveTo(0, -r * .26, r * .5, 0); c.quadraticCurveTo(0, r * .26, -r * .38, 0); c.fill(); ln(c, '#8fcf6a', r * .025, [[-r * .32, 0], [r * .44, 0]]); c.restore();
    c.translate(-r * .08, r * .1); face(c, r * .75, 0, m);
  }],
  ['Chirimoya alegre', 'chirimoyas alegres', (c, r, m) => {
    const ri = glass(c, r, ['#ee8a14', '#ffc24a']), R = seeded(171);
    [[-.6, .45], [.62, .4], [.1, .7]].forEach(([x, y]) => { c.save(); c.translate(x * ri, y * ri); c.rotate(x * 2); rr(c, -ri * .13, -ri * .1, ri * .26, ri * .2, ri * .07, '#fbf4e0'); blob(c, ri * .05, ri * .02, ri * .05, ri * .025, .4, '#1e1610'); c.restore(); });
    c.save(); c.translate(-ri * .05, -ri * .08); c.fillStyle = '#7da246'; c.beginPath(); c.ellipse(0, 0, ri * .7, ri * .66, 0, 0, 7); c.fill();
    c.save(); c.clip(); c.strokeStyle = '#4c6c26'; c.lineWidth = ri * .035; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const x = (i + (j % 2) * .5) * ri * .22, y = j * ri * .19; c.beginPath(); c.arc(x, y, ri * .11, .2, PI - .2); c.stroke(); } c.restore();
    c.fillStyle = lg(c, 0, -ri * .5, 0, ri * .5, '#fffdf2', '#efe4c6'); c.beginPath(); c.ellipse(ri * .06, ri * .05, ri * .54, ri * .5, 0, 0, 7); c.fill();
    for (let i = 0; i < 8; i++) { const a = i * PI * 2 / 8 + R() * .3; blob(c, ri * .06 + Math.cos(a) * ri * .38, ri * .05 + Math.sin(a) * ri * .35, ri * .06, ri * .035, a, '#1e1610'); }
    c.translate(ri * .06, ri * .02); face(c, r * .55, 0, m); c.restore();
  }],
  ['Pan de pascua', 'panes de pascua', (c, r, m) => {
    disc(c, r * .95, '#4a2410', '#8e4e24'); const R = seeded(181);
    for (let i = 0; i < 40; i++) { const a = R() * 7, q = r * Math.sqrt(R()) * .82, x = Math.cos(a) * q, y = Math.sin(a) * q, k = i % 5; if (Math.abs(x) < r * .45 && Math.abs(y) < r * .3) continue;
      if (k < 3) { const s = r * .09; c.save(); c.translate(x, y); c.rotate(R()); rr(c, -s / 2, -s / 2, s, s, s * .25, ['#d81e2e', '#3aa03a', '#f2c21a'][k]); c.restore(); }
      else if (k === 3) { blob(c, x, y, r * .1, r * .07, R() * 3, '#c89a5a'); ln(c, '#8a6030', r * .015, [[x - r * .06, y], [x + r * .06, y]]); }
      else dot(c, x, y, r * .045, '#22100a'); }
    face(c, r * .8, 1, m);
  }],
  ['Cola de mono', 'colas de mono', (c, r, m) => {
    c.save(); c.translate(r * .3, -r * .55); c.rotate(.35); rr(c, -r * .06, -r * .5, r * .12, r * .7, r * .04, '#7a3e1c'); c.restore();
    poly(c, 'rgba(225,240,248,.95)', [[-r * .56, -r * .76], [r * .56, -r * .76], [r * .44, r * .82], [-r * .44, r * .82]]);
    c.fillStyle = lg(c, 0, -r * .5, 0, r * .8, '#e2c096', '#b8844e'); c.beginPath(); c.moveTo(-r * .52, -r * .5); c.lineTo(r * .52, -r * .5); c.lineTo(r * .42, r * .76); c.lineTo(-r * .42, r * .76); c.closePath(); c.fill();
    blob(c, 0, -r * .5, r * .52, r * .07, 0, '#cfa476'); const R = seeded(191); for (let i = 0; i < 10; i++) dot(c, (R() - .5) * r * .85, -r * .5 + (R() - .5) * r * .08, r * .02, '#7a3e1c');
    [[-.28, -.56, .3], [.2, -.6, -.2]].forEach(([x, y, a]) => { c.save(); c.translate(x * r, y * r); c.rotate(a); rr(c, -r * .15, -r * .15, r * .3, r * .3, r * .06, 'rgba(255,255,255,.55)'); c.strokeStyle = 'rgba(180,215,230,.9)'; c.lineWidth = r * .02; c.stroke(); c.restore(); });
    ln(c, 'rgba(255,255,255,.7)', r * .05, [[-r * .48, -r * .7], [-r * .38, r * .74]]);
    c.translate(0, r * .18); face(c, r * .62, 0, m);
  }],
  ['Ponche', 'ponches', (c, r, m) => {
    ln(c, '#a8b4bc', r * .08, [[r * .25, -r * .05], [r * .98, -r * .7]]);
    const ri = glass(c, r, ['#b82a42', '#f0708a']), R = seeded(201);
    for (let i = 0; i < 7; i++) { const a = i * PI * 2 / 7 + R() * .3, q = ri * (.58 + R() * .2), x = Math.cos(a) * q, y = Math.sin(a) * q, k = i % 3;
      if (k === 0) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#ffb347'; c.beginPath(); c.arc(0, 0, ri * .2, 0, PI); c.fill(); c.fillStyle = '#ffd88a'; c.beginPath(); c.arc(0, 0, ri * .12, 0, PI); c.fill(); c.restore(); }
      else if (k === 1) { blob(c, x, y, ri * .13, ri * .16, a, '#e0182a'); dot(c, x, y - ri * .14, ri * .06, '#3a8a2a'); }
      else { const s = ri * .18; c.save(); c.translate(x, y); c.rotate(a); rr(c, -s / 2, -s / 2, s, s, s * .2, '#f6d44a'); c.restore(); } }
    ln(c, '#c8d2da', r * .08, [[r * .2, -r * .02], [r * .55, -r * .5]]);
    face(c, r * .62, 1, m);
  }],
  ['Pernil', 'perniles', (c, r, m) => {
    plate(c, r);
    [[-.5, .5], [.45, .42]].forEach(([x, y]) => blob(c, x * r, y * r, r * .16, r * .09, x, '#4a9a32'));
    ln(c, '#efe4cc', r * .13, [[r * .22, -r * .3], [r * .56, -r * .6]]); dot(c, r * .64, -r * .56, r * .1, '#f7f0e0'); dot(c, r * .52, -r * .68, r * .1, '#f7f0e0');
    const leg = () => { c.beginPath(); c.moveTo(r * .38, -r * .36); c.bezierCurveTo(r * .05, -r * .58, -r * .82, -r * .3, -r * .7, r * .22); c.bezierCurveTo(-r * .6, r * .7, r * .05, r * .62, r * .2, r * .2); c.bezierCurveTo(r * .3, -r * .05, r * .42, -r * .18, r * .38, -r * .36); c.closePath(); };
    c.save(); leg(); c.fillStyle = lg(c, -r * .5, -r * .5, r * .3, r * .5, '#e08a3a', '#b0501c', '#7a2a10'); c.fill(); c.clip();
    c.strokeStyle = 'rgba(255,205,140,.4)'; c.lineWidth = r * .025; for (let i = -5; i <= 5; i++) { c.beginPath(); c.moveTo(i * r * .17 - r * .6, -r * .7); c.lineTo(i * r * .17 + r * .6, r * .7); c.moveTo(i * r * .17 + r * .6, -r * .7); c.lineTo(i * r * .17 - r * .6, r * .7); c.stroke(); }
    c.restore(); blob(c, -r * .38, -r * .22, r * .2, r * .07, -.7, 'rgba(255,230,180,.45)');
    c.translate(-r * .22, r * .1); face(c, r * .58, 1, m);
  }],
  ['Pavo asado', 'pavos asados', (c, r, m) => {
    plate(c, r);
    for (let i = 0; i < 14; i++) { const a = i * PI * 2 / 14; blob(c, Math.cos(a) * r * .66, Math.sin(a) * r * .66, r * .17, r * .11, a + PI / 2, i % 2 ? '#5aaa3a' : '#7cc24a'); }
    [[.2, '#d81e2e'], [1.4, '#f08a1e'], [2.6, '#d81e2e'], [3.6, '#f08a1e'], [4.9, '#d81e2e']].forEach(([a, k]) => { const x = Math.cos(a) * r * .7, y = Math.sin(a) * r * .7; if (k === '#d81e2e') { dot(c, x, y, r * .09, k); dot(c, x - r * .02, y - r * .03, r * .03, '#ff8a8a'); } else { dot(c, x, y, r * .1, k); dot(c, x, y, r * .07, '#ffc25a'); } });
    c.fillStyle = lg(c, -r * .4, -r * .55, r * .4, r * .45, '#f2b45a', '#d47a26', '#a8521a'); c.beginPath(); c.ellipse(0, -r * .1, r * .54, r * .48, 0, 0, 7); c.fill();
    [-1, 1].forEach(s => blob(c, s * r * .46, -r * .12, r * .14, r * .3, s * .25, '#b8621e'));
    c.strokeStyle = 'rgba(150,70,20,.4)'; c.lineWidth = r * .03; c.beginPath(); c.moveTo(0, -r * .55); c.quadraticCurveTo(r * .04, -r * .2, 0, r * .1); c.stroke();
    blob(c, -r * .22, -r * .34, r * .2, r * .1, -.5, 'rgba(255,230,170,.45)');
    [-1, 1].forEach(s => { c.save(); c.translate(s * r * .26, r * .3); c.rotate(s * -.35); c.fillStyle = lg(c, -r * .2, -r * .2, r * .2, r * .2, '#e89a42', '#a8521a'); c.beginPath(); c.ellipse(0, 0, r * .2, r * .26, 0, 0, 7); c.fill();
      ln(c, '#f3ead6', r * .07, [[0, r * .22], [0, r * .38]]); c.fillStyle = '#fff'; c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(-r * .08 + i * r * .02, r * .44 + (i % 2 ? r * .06 : 0)); c.lineTo(r * .08, r * .36); c.lineTo(-r * .08, r * .36); c.fill(); c.restore(); });
    c.translate(0, -r * .18); face(c, r * .58, 0, m);
  }],
];

const mk = (id, name, list) => ({ id, name, items: list.map(([n, p, d]) => ({ n, p, d })) });
export const MENUS2 = [
  mk('costa', 'La costa', costa),
  mk('sangucheria', 'La sanguchería', sangucheria),
  mk('dulces', 'Los dulces', dulces),
  mk('pascua', 'La Pascua', pascua),
];
