// Comidas de los tres menús. Mismo contrato que BASE en draw.js: d(c, r, m) dibuja centrado en (0,0) con radio r.
import { BASE, face, disc, dot, blob, seeded, bowl, plate } from './draw.js';

const P = Math.PI;
// Rectángulo redondeado centrado en (x,y).
function rr(c, x, y, w, h, k, col) { c.fillStyle = col; c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, k); c.fill(); }
// Reparte n detalles fijos (semilla s) en un anillo entre rIn y R; f(x, y, rnd).
function scat(c, s, n, R, f, rIn = 0) { const q = seeded(s); q(); q(); for (let i = 0; i < n; i++) { const a = q() * 6.283, d = rIn + Math.sqrt(q()) * (R - rIn); f(Math.cos(a) * d, Math.sin(a) * d, q); } }
// Cubito con canto oscuro.
function cube(c, x, y, s, a, col, col2) { c.save(); c.translate(x, y); c.rotate(a); rr(c, 0, 0, s, s, s * .2, col2); rr(c, -s * .07, -s * .07, s * .8, s * .8, s * .18, col); c.restore(); }
function arvejas(c, s, n, R, k, rIn) { scat(c, s, n, R, (x, y) => { dot(c, x, y, k, '#4f8f22'); dot(c, x - k * .3, y - k * .3, k * .5, '#8cc84e'); }, rIn); }
// Chorito abierto y almeja (paila marina y curanto), centrados en (0,0) con tamaño s.
function chorito(c, s) { blob(c, 0, 0, s, s * .58, 0, '#14121c'); blob(c, 0, 0, s * .82, s * .42, 0, '#3a3850'); blob(c, s * .05, 0, s * .64, s * .3, 0, '#f08236'); blob(c, s * .1, -s * .06, s * .34, s * .12, 0, '#ffb472'); }
function almeja(c, s) { c.fillStyle = '#dccaa6'; c.beginPath(); c.moveTo(0, s * .5); c.arc(0, 0, s * .72, P * .82, P * 2.18); c.closePath(); c.fill(); c.strokeStyle = '#a8906a'; c.lineWidth = s * .06; for (let k = 0; k < 5; k++) { const a = P * (1.05 + k * .225); c.beginPath(); c.moveTo(0, s * .4); c.lineTo(Math.cos(a) * s * .66, Math.sin(a) * s * .66); c.stroke(); } }
// Disco ovalado con el degradado de disc.
function oval(c, rx, ry, col, col2) { c.save(); c.scale(1, ry / rx); disc(c, rx, col, col2); c.restore(); }
function spiral(c, r0, k, t1, w, col) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); for (let t = 0; t <= t1; t += .12) { const q = r0 + t * k; c.lineTo(Math.cos(t) * q, Math.sin(t) * q); } c.stroke(); }

export const FOODS = {
  // ---- La fonda ----
  anticucho: (c, r, m) => {
    plate(c, r); c.save(); c.rotate(-.65);
    c.strokeStyle = '#b98a52'; c.lineWidth = r * .07; c.lineCap = 'round'; c.beginPath(); c.moveTo(-r * .95, 0); c.lineTo(r * .95, 0); c.stroke();
    const meat = (x, s) => { rr(c, x, 0, s, s * 1.1, s * .25, '#5e2a12'); rr(c, x - s * .07, -s * .07, s * .78, s * .85, s * .2, '#8e4824'); dot(c, x + s * .15, s * .2, s * .07, '#3a1808'); };
    const veg = (x, col, col2) => { rr(c, x, 0, r * .13, r * .44, r * .05, col); rr(c, x - r * .02, -r * .03, r * .06, r * .32, r * .03, col2); };
    meat(-r * .6, r * .3); veg(-r * .38, '#e9dcc0', '#fffaf0'); meat(0, r * .48); veg(r * .33, '#c92a1f', '#ff6a4d'); meat(r * .58, r * .3);
    c.restore(); face(c, r * .5, 1, m);
  },
  choripan: (c, r, m) => {
    plate(c, r); c.save(); c.rotate(-.5);
    blob(c, 0, 0, r * .8, r * .46, 0, '#c9853a'); blob(c, -r * .05, -r * .06, r * .72, r * .37, 0, '#ecb465'); blob(c, 0, r * .01, r * .66, r * .22, 0, '#f6e2b4');
    rr(c, 0, r * .02, r * 1.72, r * .28, r * .14, '#7a2614'); rr(c, -r * .04, -r * .02, r * 1.6, r * .13, r * .065, '#ab452a');
    const q = seeded(4242); q(); for (let i = 0; i < 18; i++) { const sx = i % 2 ? 1 : -1, x = sx * (.32 + q() * .42) * r, y = (q() - .5) * .26 * r; rr(c, x, y, r * .07, r * .06, r * .015, ['#e3301c', '#3f8f2a', '#f6f2e2'][i % 3]); }
    c.restore(); face(c, r * .5, 1, m);
  },
  prieta: (c, r, m) => {
    plate(c, r); spiral(c, r * .1, r * .058, 10.5, r * .3, '#2a0a10'); spiral(c, r * .08, r * .058, 10.5, r * .12, '#5a1a26');
    c.strokeStyle = '#efe3c2'; c.lineWidth = r * .035; [.5, 2.1, 3.64, 5.24].forEach(a => { c.beginPath(); c.moveTo(Math.cos(a) * r * .36, Math.sin(a) * r * .36); c.lineTo(Math.cos(a) * r * .82, Math.sin(a) * r * .82); c.stroke(); });
    dot(c, Math.cos(.5) * r * .78, Math.sin(.5) * r * .78, r * .05, '#efe3c2'); face(c, r * .5, 1, m);
  },
  completo: (c, r, m) => {
    plate(c, r); c.save(); c.rotate(-.55);
    rr(c, 0, 0, r * 1.62, r * .68, r * .32, '#c47f30'); rr(c, -r * .02, -r * .04, r * 1.52, r * .56, r * .27, '#ecb262');
    rr(c, 0, 0, r * 1.82, r * .24, r * .12, '#b0442a'); rr(c, -r * .82, -r * .03, r * .12, r * .08, r * .04, '#d8664a'); rr(c, r * .82, -r * .03, r * .12, r * .08, r * .04, '#d8664a');
    rr(c, 0, 0, r * 1.36, r * .38, r * .17, '#8cbc3c'); rr(c, -r * .02, -r * .03, r * 1.28, r * .27, r * .12, '#b6d85c');
    const q = seeded(777); q(); for (let i = 0; i < 14; i++) { const sx = i % 2 ? 1 : -1, x = sx * (.27 + q() * .36) * r, y = (q() - .5) * .26 * r; rr(c, x, y, r * .09, r * .08, r * .02, '#d9271a'); rr(c, x - r * .015, y - r * .015, r * .04, r * .03, r * .01, '#ff6a4d'); }
    c.strokeStyle = '#fffdf2'; c.lineWidth = r * .045; c.lineJoin = 'round'; [-1, 1].forEach(s => { c.beginPath(); for (let i = 0; i <= 6; i++) c.lineTo(s * (.26 + i * .065) * r, (i % 2 ? -1 : 1) * r * .1); c.stroke(); });
    c.restore(); face(c, r * .48, 0, m);
  },
  chela: (c, r, m) => {
    c.lineCap = 'round'; c.strokeStyle = '#c98a1c'; c.lineWidth = r * .14; c.beginPath(); c.moveTo(r * .38, -r * .3); c.bezierCurveTo(r * .95, -r * .35, r * .95, r * .55, r * .38, r * .5); c.stroke();
    c.strokeStyle = 'rgba(255,235,180,.6)'; c.lineWidth = r * .045; c.stroke();
    const g = c.createLinearGradient(-r * .52, 0, r * .42, 0); g.addColorStop(0, '#ffc93f'); g.addColorStop(.55, '#ee9a1a'); g.addColorStop(1, '#b8620a');
    c.fillStyle = g; c.beginPath(); c.roundRect(-r * .52, -r * .55, r * .94, r * 1.35, r * .1); c.fill();
    rr(c, -r * .05, r * .74, r * .94, r * .12, r * .05, '#dca24a'); rr(c, -r * .41, r * .12, r * .07, r * .95, r * .035, 'rgba(255,255,255,.35)');
    scat(c, 91, 22, r * .4, (x, y, q) => dot(c, x * 1.05 - r * .05, y * 1.4 + r * .15, r * (.015 + q() * .025), 'rgba(255,244,210,.75)'), r * .2);
    [[-.4, -.58, .19], [.3, -.58, .2], [-.18, -.7, .23], [.1, -.72, .22], [-.05, -.55, .22]].forEach(([x, y, s]) => dot(c, x * r, y * r, s * r, '#efe2c2'));
    [[-.42, -.62, .16], [.28, -.62, .17], [-.19, -.74, .2], [.08, -.76, .19]].forEach(([x, y, s]) => dot(c, x * r, y * r, s * r, '#fffbef'));
    blob(c, r * .3, -r * .38, r * .07, r * .12, 0, '#fffbef');
    c.translate(-r * .05, r * .14); face(c, r * .62, 0, m);
  },
  vino: (c, r, m) => {
    c.save(); c.translate(-r * .12, 0);
    const cup = () => { c.beginPath(); c.moveTo(-r * .5, -r * .88); c.bezierCurveTo(-r * .56, -r * .1, -r * .3, r * .2, 0, r * .2); c.bezierCurveTo(r * .3, r * .2, r * .56, -r * .1, r * .5, -r * .88); c.closePath(); };
    rr(c, 0, r * .48, r * .08, r * .62, r * .03, '#b9c8d0'); blob(c, 0, r * .8, r * .36, r * .09, 0, '#b9c8d0'); blob(c, 0, r * .78, r * .3, r * .06, 0, '#e6eef2');
    cup(); c.fillStyle = 'rgba(214,228,236,.85)'; c.fill();
    c.save(); cup(); c.clip(); const g = c.createLinearGradient(-r * .5, 0, r * .5, 0); g.addColorStop(0, '#b02a48'); g.addColorStop(1, '#5e0a1e'); c.fillStyle = g; c.fillRect(-r, -r * .42, r * 2, r); blob(c, 0, -r * .42, r * .53, r * .08, 0, '#c43a5a'); c.restore();
    cup(); c.strokeStyle = '#8fa4b0'; c.lineWidth = r * .025; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = r * .045; c.lineCap = 'round'; c.beginPath(); c.moveTo(-r * .4, -r * .75); c.quadraticCurveTo(-r * .44, -r * .2, -r * .26, r * .02); c.stroke();
    c.restore();
    c.save(); c.translate(r * .42, r * .3); blob(c, r * .2, -r * .06, r * .14, r * .07, -.5, '#4f8a2a'); c.strokeStyle = '#6a4a22'; c.lineWidth = r * .025; c.beginPath(); c.moveTo(r * .12, -r * .02); c.lineTo(r * .14, -r * .12); c.stroke();
    [[0, 0], [.13, 0], [.26, 0], [.065, .11], [.195, .11], [.13, .22]].forEach(([x, y]) => { dot(c, x * r, y * r, r * .072, '#3e1450'); dot(c, x * r - r * .02, y * r - r * .02, r * .025, '#8a4a9c'); });
    c.restore(); c.translate(-r * .12, -r * .15); face(c, r * .5, 1, m);
  },
  asado: (c, r, m) => {
    disc(c, r, '#1e120c', '#3a2418');
    const q = seeded(7711); q(); for (let i = 0; i < 46; i++) { const a = q() * 6.283, d = r * (.86 + q() * .11); dot(c, Math.cos(a) * d, Math.sin(a) * d, r * (.02 + q() * .03), q() < .5 ? '#ff7a12' : '#ffc040'); }
    disc(c, r * .84, '#121212', '#2e2e2e');
    c.save(); c.beginPath(); c.arc(0, 0, r * .8, 0, 7); c.clip(); c.strokeStyle = '#6e6e6e'; c.lineWidth = r * .03; for (let x = -.8; x <= .81; x += .16) { c.beginPath(); c.moveTo(x * r, -r); c.lineTo(x * r, r); c.stroke(); } c.restore();
    c.strokeStyle = '#5a5a5a'; c.lineWidth = r * .04; c.beginPath(); c.arc(0, 0, r * .82, 0, 7); c.stroke();
    c.save(); c.translate(-r * .12, -r * .12); c.rotate(-.3);
    blob(c, 0, 0, r * .54, r * .4, 0, '#ecd2a6'); blob(c, -r * .03, r * .03, r * .48, r * .33, 0, '#7e3018'); blob(c, -r * .1, -r * .04, r * .33, r * .2, 0, '#a2462a');
    c.save(); c.beginPath(); c.ellipse(-r * .03, r * .03, r * .48, r * .33, 0, 0, 7); c.clip(); c.strokeStyle = '#2e1208'; c.lineWidth = r * .045; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(k * r * .18 - r * .12, -r * .4); c.lineTo(k * r * .18 + r * .12, r * .4); c.stroke(); } c.restore();
    c.restore();
    [[.3, .52, -.45], [.6, .14, -1.25], [-.27, .56, .15]].forEach(([x, y, a]) => { c.save(); c.translate(x * r, y * r); c.rotate(a); rr(c, 0, 0, r * .48, r * .15, r * .075, '#6e2212'); rr(c, -r * .02, -r * .025, r * .4, r * .06, r * .03, '#b04a2c'); c.strokeStyle = '#2e1208'; c.lineWidth = r * .025; [-.1, 0, .1].forEach(k => { c.beginPath(); c.moveTo(k * r, -r * .06); c.lineTo(k * r + r * .03, r * .06); c.stroke(); }); c.restore(); });
    c.translate(-r * .14, -r * .1); face(c, r * .5, 1, m);
  },

  // ---- La once ----
  leche: (c, r, m) => {
    const top = -r * .55, bot = r * .7, w = r * .56;
    const met = (y, ry) => { const g = c.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, '#f2f4f6'); g.addColorStop(.5, '#b8c0c8'); g.addColorStop(1, '#7e868e'); c.fillStyle = g; c.beginPath(); c.ellipse(0, y, w, ry, 0, 0, 7); c.fill(); };
    met(bot, r * .14); const g = c.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, '#3f7ad0'); g.addColorStop(1, '#173e86'); c.fillStyle = g; c.fillRect(-w, top, w * 2, bot - top);
    rr(c, 0, r * .1, w * 2, r * .42, 0, '#f6f8fc'); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(w * .55, r * -.11, w * .45, r * .42);
    rr(c, 0, bot - r * .04, w * 2, r * .08, 0, '#9aa2ab'); rr(c, 0, top + r * .04, w * 2, r * .08, 0, '#9aa2ab');
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-r * .3, -r * .44); c.quadraticCurveTo(-r * .16, -r * .26, -r * .3, -r * .2); c.quadraticCurveTo(-r * .44, -r * .26, -r * .3, -r * .44); c.fill();
    met(top, r * .14); blob(c, 0, top, w * .82, r * .1, 0, '#fbf4e2'); blob(c, -w * .2, top - r * .02, w * .35, r * .04, 0, '#ffffff');
    c.save(); c.translate(w * .55, top - r * .1); c.rotate(-.9); c.fillStyle = '#c9d0d6'; c.beginPath(); c.ellipse(0, -r * .2, r * .14, r * .3, 0, 0, 7); c.fill(); c.strokeStyle = '#7e868e'; c.lineWidth = r * .03; c.stroke(); c.restore();
    c.fillStyle = '#fbf4e2'; c.beginPath(); c.moveTo(-w * .7, top); c.quadraticCurveTo(-w * .72, top + r * .2, -w * .62, top + r * .3); c.quadraticCurveTo(-w * .5, top + r * .2, -w * .45, top + r * .05); c.fill();
    c.translate(0, r * .1); face(c, r * .5, 0, m);
  },
  berlin: (c, r, m) => {
    disc(c, r, '#b8621a', '#f2b45a'); blob(c, r * .62, r * .2, r * .3, r * .22, -.3, '#e0a420'); blob(c, r * .6, r * .16, r * .21, r * .13, -.3, '#ffdc5c');
    scat(c, 31, 55, r * .9, (x, y, q) => dot(c, x, y, Math.max(.6, r * (.022 + q() * .03)), 'rgba(255,255,255,.9)'));
    c.translate(-r * .12, 0); face(c, r * .8, 0, m);
  },
  kuchen: (c, r, m) => {
    disc(c, r, '#b0702c', '#efbc6e'); for (let i = 0; i < 20; i++) { const a = i * P / 10; blob(c, Math.cos(a) * r * .89, Math.sin(a) * r * .89, r * .1, r * .07, a + P / 2, '#e2a858'); }
    disc(c, r * .78, '#6e0e2a', '#c23452');
    scat(c, 41, 15, r * .66, (x, y) => { dot(c, x, y, r * .1, '#9c1636'); dot(c, x - r * .03, y - r * .03, r * .045, '#e65a84'); }, r * .1);
    scat(c, 43, 18, r * .72, (x, y, q) => blob(c, x, y, r * .055, r * .04, q() * 3, '#f2d396'), r * .35);
    face(c, r * .6, 1, m);
  },
  brazo: (c, r, m) => {
    disc(c, r, '#9c5a22', '#d89a52'); disc(c, r * .92, '#efd096', '#fff3d2');
    spiral(c, r * .3, r * .037, 13.2, r * .1, '#8a4616'); spiral(c, r * .29, r * .037, 13.2, r * .035, '#b86a2a');
    scat(c, 51, 45, r * .99, (x, y, q) => dot(c, x, y, r * (.015 + q() * .02), 'rgba(255,255,255,.95)'), r * .88);
    face(c, r * .48, 0, m);
  },
  arroz: (c, r, m) => {
    const ri = bowl(c, r, ['#e6d4aa', '#fffaec']);
    scat(c, 61, 70, ri * .93, (x, y, q) => blob(c, x, y, ri * .065, ri * .028, q() * 3, q() < .55 ? '#fffef8' : '#dcc89e'));
    scat(c, 63, 90, ri * .9, (x, y, q) => dot(c, x, y, ri * (.01 + q() * .015), 'rgba(140,72,26,.75)'), ri * .3);
    c.save(); c.translate(ri * .5, -ri * .42); c.rotate(-.78); rr(c, 0, 0, ri * .78, ri * .17, ri * .07, '#6e3412'); rr(c, 0, -ri * .03, ri * .74, ri * .07, ri * .03, '#a8622e'); blob(c, ri * .38, 0, ri * .04, ri * .085, 0, '#4a220a'); c.restore();
    face(c, r * .6, 0, m);
  },
  mote: (c, r, m) => {
    const T = -r * .9, B = r * .9, wt = r * .56, wb = r * .42;
    const glass = () => { c.beginPath(); c.moveTo(-wt, T); c.lineTo(wt, T); c.lineTo(wb, B); c.quadraticCurveTo(0, B + r * .06, -wb, B); c.closePath(); };
    glass(); c.fillStyle = 'rgba(214,230,238,.9)'; c.fill();
    c.save(); glass(); c.clip(); const g = c.createLinearGradient(-wt, 0, wt, 0); g.addColorStop(0, '#f0aa50'); g.addColorStop(1, '#b0601a'); c.fillStyle = g; c.fillRect(-r, -r * .62, r * 2, r * 2);
    blob(c, 0, -r * .62, wt, r * .07, 0, '#f6c070');
    scat(c, 71, 90, r * .5, (x, y, q) => blob(c, x * 1.1, r * .72 + y * .4, r * .05, r * .038, q() * 3, q() < .6 ? '#f6e6bc' : '#d8bf82'));
    const hue = (x, y, s, a) => { c.save(); c.translate(x, y); c.rotate(a); blob(c, 0, 0, s, s * .78, 0, '#9a4a14'); blob(c, -s * .08, -s * .08, s * .86, s * .64, 0, '#d48434'); c.strokeStyle = '#7e3a10'; c.lineWidth = s * .09; c.lineCap = 'round'; [[-.25, -.1, .45, 3.3, 4.6], [.2, .1, .4, 4.2, 5.8], [-.1, .25, .38, .3, 1.9], [.35, -.2, .3, 1.6, 3.0]].forEach(([u, v, k, a0, a1]) => { c.beginPath(); c.arc(u * s, v * s, k * s, a0, a1); c.stroke(); }); dot(c, -s * .4, -s * .3, s * .12, 'rgba(255,220,160,.6)'); c.restore(); };
    hue(-r * .14, r * .3, r * .22, .3); hue(r * .16, r * .08, r * .2, -.5); c.restore();
    glass(); c.strokeStyle = '#9fb4c0'; c.lineWidth = r * .03; c.stroke(); blob(c, 0, T, wt, r * .06, 0, 'rgba(240,248,252,.9)');
    rr(c, -wt * .72, 0, r * .06, r * 1.3, r * .03, 'rgba(255,255,255,.45)');
    c.translate(0, -r * .32); face(c, r * .5, 0, m);
  },

  // ---- El almuerzo ----
  pebre: (c, r, m) => {
    c.save(); c.scale(.86, .86); const ri = bowl(c, r, ['#a8281a', '#d8452e']);
    scat(c, 81, 34, ri * .9, (x, y, q) => { const k = q(); rr(c, x, y, ri * .13, ri * .11, ri * .025, k < .45 ? '#ee3a22' : k < .75 ? '#3f8f2a' : '#f6f2e2'); }); c.restore();
    c.save(); c.translate(r * .32, -r * .2); c.rotate(-.75); rr(c, r * .46, 0, r * .62, r * .11, r * .055, '#b07a3e'); rr(c, r * .46, -r * .02, r * .56, r * .04, r * .02, '#d8a868'); blob(c, 0, 0, r * .2, r * .14, 0, '#9a6630'); blob(c, -r * .02, -r * .02, r * .15, r * .1, 0, '#c38a4c'); c.restore();
    c.translate(-r * .1, r * .08); face(c, r * .55, 1, m);
  },
  porotos: (c, r, m) => {
    disc(c, r, '#d6cebc', '#ffffff'); c.strokeStyle = 'rgba(150,135,110,.35)'; c.lineWidth = r * .05; c.beginPath(); c.arc(0, 0, r * .76, 0, 7); c.stroke();
    const ri = r * .72; disc(c, ri, '#d8a854', '#f3d690');
    scat(c, 93, 24, ri * .92, (x, y, q) => { const a = q() * 3; blob(c, x, y, ri * .11, ri * .075, a, '#c2a26c'); blob(c, x - ri * .015, y - ri * .015, ri * .09, ri * .055, a, '#f6ebcf'); });
    scat(c, 95, 12, ri * .88, (x, y) => dot(c, x, y, ri * .05, '#f7cf2e'));
    scat(c, 91, 5, ri * .82, (x, y, q) => cube(c, x, y, ri * .3, q(), '#ff8a14', '#c4560a'), ri * .45);
    [[-.55, -.5, -.6], [.6, -.35, .5], [.05, .72, 0]].forEach(([x, y, a]) => { c.save(); c.translate(x * ri, y * ri); c.rotate(a); blob(c, -ri * .12, 0, ri * .2, ri * .1, .3, '#2a7a22'); blob(c, ri * .12, 0, ri * .2, ri * .1, -.3, '#3a9a2e'); c.strokeStyle = '#8cd06a'; c.lineWidth = ri * .02; c.beginPath(); c.moveTo(-ri * .28, ri * .05); c.lineTo(ri * .28, ri * .05); c.stroke(); c.restore(); });
    face(c, r * .55, 0, m);
  },
  charquican: (c, r, m) => {
    const ri = bowl(c, r, ['#cc6216', '#f5a446']);
    scat(c, 101, 10, ri * .85, (x, y) => blob(c, x, y, ri * .2, ri * .11, .5, 'rgba(255,205,130,.35)'));
    scat(c, 103, 7, ri * .9, (x, y, q) => cube(c, x, y, ri * .1, q(), '#7a3a1a', '#4e2008'), ri * .6);
    arvejas(c, 105, 14, ri * .92, ri * .065, ri * .55); scat(c, 107, 12, ri * .92, (x, y) => dot(c, x, y, ri * .05, '#ffd93a'), ri * .55);
    c.fillStyle = '#f0e6d0'; c.beginPath(); for (let i = 0; i < 14; i++) { const a = i * P / 7, q = ri * .6 * (1 + .1 * Math.sin(i * 2.7)); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill();
    c.fillStyle = '#fffdf6'; c.beginPath(); for (let i = 0; i < 14; i++) { const a = i * P / 7, q = ri * .55 * (1 + .1 * Math.sin(i * 2.7)); c.lineTo(Math.cos(a) * q - ri * .02, Math.sin(a) * q - ri * .02); } c.closePath(); c.fill();
    dot(c, ri * .1, -ri * .3, ri * .18, '#f0a010'); dot(c, ri * .06, -ri * .34, ri * .08, '#ffcf4a');
    c.translate(0, ri * .12); face(c, r * .48, 0, m);
  },
  guatita: (c, r, m) => {
    disc(c, r, '#8e3a1e', '#cf7448'); c.strokeStyle = 'rgba(255,220,180,.35)'; c.lineWidth = r * .03; c.beginPath(); c.arc(0, 0, r * .95, P * 1.05, P * 1.6); c.stroke();
    c.strokeStyle = '#6e2a12'; c.lineWidth = r * .03; c.beginPath(); c.arc(0, 0, r * .89, 0, 7); c.stroke();
    const ri = r * .87; disc(c, ri, '#d0601c', '#f59a44');
    const q = seeded(111); q(); for (let i = 0; i < 11; i++) {
      const a = q() * 6.283, d = ri * (.3 + Math.sqrt(q()) * .45), l = ri * (.2 + q() * .08), w = q() < .5 ? 1 : -1; c.save(); c.translate(Math.cos(a) * d, Math.sin(a) * d); c.rotate(q() * 3);
      c.lineCap = 'round'; c.strokeStyle = '#d2b88e'; c.lineWidth = ri * .14; c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(0, w * ri * .12, l, 0); c.stroke();
      c.strokeStyle = '#f7ead0'; c.lineWidth = ri * .08; c.stroke(); c.restore();
    }
    arvejas(c, 113, 9, ri * .92, ri * .055, ri * .4); scat(c, 115, 7, ri * .9, (x, y, q) => cube(c, x, y, ri * .09, q(), '#ffb030', '#d06a0c'), ri * .4);
    face(c, r * .55, 0, m);
  },
  carbonada: (c, r, m) => {
    disc(c, r, '#18468e', '#4a82d0'); c.strokeStyle = '#0c2048'; c.lineWidth = r * .04; c.beginPath(); c.arc(0, 0, r * .98, 0, 7); c.stroke();
    scat(c, 125, 26, r * .95, (x, y, q) => dot(c, x, y, r * (.015 + q() * .02), 'rgba(255,255,255,.85)'), r * .8);
    c.fillStyle = '#123a78'; c.beginPath(); c.arc(0, 0, r * .79, 0, 7); c.fill();
    const ri = r * .75; disc(c, ri, '#8e4618', '#cc8444');
    const cols = [['#f3e0a6', '#c9aa6a'], ['#f27a1c', '#b8500a'], ['#6a2e14', '#3e1808']];
    scat(c, 121, 15, ri * .92, (x, y, q) => { const k = cols[Math.floor(q() * 3)]; cube(c, x, y, ri * .18, q(), k[0], k[1]); }, ri * .45);
    scat(c, 123, 22, ri * .9, (x, y, q) => blob(c, x, y, ri * .035, ri * .022, q() * 3, '#3c8f2c'));
    face(c, r * .5, 1, m);
  },
  cazuela: (c, r, m) => {
    plate(c, r); dot(c, 0, 0, r * .8, 'rgba(110,90,60,.2)'); disc(c, r * .76, '#cc8618', '#f6c75a');
    scat(c, 131, 16, r * .7, (x, y, q) => dot(c, x, y, r * (.015 + q() * .025), 'rgba(255,240,170,.6)'), r * .32);
    c.save(); c.translate(-r * .34, -r * .32); c.rotate(-.5); blob(c, 0, 0, r * .25, r * .17, 0, '#8e4e1e'); blob(c, -r * .03, -r * .03, r * .2, r * .12, 0, '#cc8a48'); c.restore();
    dot(c, r * .36, -r * .3, r * .22, '#e0aa1e'); for (let i = 0; i < 12; i++) { const a = i * P / 6; dot(c, r * .36 + Math.cos(a) * r * .15, -r * .3 + Math.sin(a) * r * .15, r * .05, '#ffe066'); } dot(c, r * .36, -r * .3, r * .08, '#efdcae');
    blob(c, -r * .36, r * .33, r * .18, r * .14, .4, '#d4b06a'); blob(c, -r * .38, r * .31, r * .14, r * .1, .4, '#f3e2b0');
    c.save(); c.translate(r * .36, r * .34); c.rotate(-.6); rr(c, 0, 0, r * .34, r * .2, r * .05, '#5e6e1e'); rr(c, 0, -r * .02, r * .32, r * .16, r * .05, '#f07d18'); c.restore();
    scat(c, 133, 8, r * .7, (x, y, q) => blob(c, x, y, r * .05, r * .03, q() * 3, '#2f8a2a'), r * .3);
    face(c, r * .5, 0, m);
  },
  paila: (c, r, m) => {
    [-1, 1].forEach(s => { blob(c, s * r * .86, 0, r * .16, r * .24, 0, '#8e3a1e'); blob(c, s * r * .95, 0, r * .045, r * .12, 0, '#4a1a0a'); });
    const ri = bowl(c, r * .86, ['#b0301a', '#ee6a30']);
    scat(c, 141, 14, ri * .9, (x, y, q) => dot(c, x, y, ri * (.02 + q() * .03), 'rgba(255,180,90,.45)'));
    const cam = s => { c.lineCap = 'round'; c.strokeStyle = '#ec7860'; c.lineWidth = s * .42; c.beginPath(); c.arc(0, 0, s * .55, -P * .15, P * 1.05); c.stroke(); c.strokeStyle = '#ffb4a0'; c.lineWidth = s * .14; c.beginPath(); c.arc(0, 0, s * .62, P * .05, P * .9); c.stroke(); c.strokeStyle = '#c85a44'; c.lineWidth = s * .05; for (let k = 0; k < 4; k++) { const a = P * (.1 + k * .22); c.beginPath(); c.moveTo(Math.cos(a) * s * .38, Math.sin(a) * s * .38); c.lineTo(Math.cos(a) * s * .74, Math.sin(a) * s * .74); c.stroke(); } blob(c, s * .56, -s * .32, s * .2, s * .1, -.9, '#e0604a'); };
    const lim = s => { c.fillStyle = '#c9cc22'; c.beginPath(); c.arc(0, 0, s * .72, P, P * 2); c.closePath(); c.fill(); c.fillStyle = '#f8f090'; c.beginPath(); c.arc(0, -s * .02, s * .6, P, P * 2); c.closePath(); c.fill(); c.strokeStyle = '#fffbd8'; c.lineWidth = s * .05; for (let k = 1; k < 4; k++) { const a = P * (1 + k * .25); c.beginPath(); c.moveTo(0, -s * .02); c.lineTo(Math.cos(a) * s * .55, Math.sin(a) * s * .55); c.stroke(); } };
    const chor = s => chorito(c, s), alm = s => almeja(c, s);
    [lim, chor, cam, alm, chor, cam, alm, chor].forEach((f, k) => { const a = -P / 2 + k * P / 4; c.save(); c.translate(Math.cos(a) * ri * .64, Math.sin(a) * ri * .64); c.rotate(a + P / 2); f(ri * .3); c.restore(); });
    scat(c, 143, 12, ri * .9, (x, y, q) => blob(c, x, y, ri * .045, ri * .028, q() * 3, '#3a9a2e'), ri * .4);
    face(c, r * .4, 1, m);
  },
  // Huevo duro corregido en draw.js (BASE.huevo).

  // ---- El campo y el sur ----
  choclo: (c, r, m) => {
    c.save(); c.rotate(-.7);
    blob(c, -r * .5, r * .16, r * .48, r * .17, .35, '#4f8a26'); blob(c, -r * .5, -r * .16, r * .48, r * .17, -.35, '#7ab840');
    c.save(); c.translate(r * .1, 0); c.scale(1, .44); disc(c, r * .82, '#d89a12', '#ffd84a'); c.restore();
    for (let i = -5; i <= 5; i++) for (let j = -2; j <= 2; j++) { const x = i * .13, y = j * .12 + (i % 2 ? .06 : 0); if ((x / .74) ** 2 + (y / .3) ** 2 < 1) dot(c, r * (x + .1), r * y, r * .05, '#ffe27a'); }
    c.restore(); c.translate(r * .08, -r * .04); face(c, r * .55, 0, m);
  },
  humita: (c, r, m) => {
    c.save(); c.rotate(-.2); rr(c, 0, 0, r * 1.62, r * 1.18, r * .32, '#7ea652'); rr(c, -r * .03, -r * .04, r * 1.48, r * 1.02, r * .28, '#b6d488');
    c.strokeStyle = 'rgba(110,150,70,.55)'; c.lineWidth = r * .03; [-.3, -.1, .1, .3].forEach(y => { c.beginPath(); c.moveTo(-r * .66, y * r); c.lineTo(r * .66, y * r); c.stroke(); });
    [-.48, .48].forEach(x => { rr(c, x * r, 0, r * .12, r * 1.2, r * .05, '#e4e6b0'); rr(c, x * r - r * .02, 0, r * .05, r * 1.1, r * .02, '#fbfbd8'); });
    c.restore(); face(c, r * .6, 0, m);
  },
  calzones: (c, r, m) => {
    c.save(); c.rotate(-.5);
    const strip = (k, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(-r * .98 * k, r * .3 * k); c.lineTo(-r * .62 * k, -r * .3 * k); c.lineTo(r * .98 * k, -r * .3 * k); c.lineTo(r * .62 * k, r * .3 * k); c.closePath(); c.fill(); };
    c.lineJoin = 'round'; c.strokeStyle = '#9a5010'; c.lineWidth = r * .12; strip(.94, '#9a5010'); c.stroke(); strip(.86, '#eab052');
    blob(c, 0, 0, r * .3, r * .07, 0, '#6e340a');
    c.lineCap = 'round'; c.strokeStyle = '#9a5010'; c.lineWidth = r * .3; c.beginPath(); c.moveTo(-r * .12, 0); c.bezierCurveTo(-r * .3, -r * .75, r * .45, -r * .85, r * .22, -r * .05); c.stroke();
    c.strokeStyle = '#f4c064'; c.lineWidth = r * .2; c.stroke(); c.strokeStyle = 'rgba(255,240,200,.6)'; c.lineWidth = r * .05; c.beginPath(); c.moveTo(-r * .16, -r * .3); c.quadraticCurveTo(-r * .05, -r * .6, r * .15, -r * .55); c.stroke();
    blob(c, r * .05, r * .02, r * .2, r * .05, 0, '#6e340a');
    c.restore(); scat(c, 151, 40, r * .8, (x, y, q) => dot(c, x, y * .8, Math.max(.6, r * (.02 + q() * .025)), 'rgba(255,255,255,.92)'));
    c.translate(-r * .1, r * .3); face(c, r * .48, 0, m);
  },
  milcao: (c, r, m) => {
    disc(c, r, '#9a7a4c', '#c8ae80'); disc(c, r * .9, '#a49e8a', '#e6e0cc');
    scat(c, 161, 40, r * .86, (x, y, q) => { const a = q() * 3, l = r * .07; c.strokeStyle = 'rgba(110,100,80,.45)'; c.lineWidth = r * .025; c.beginPath(); c.moveTo(x - Math.cos(a) * l, y - Math.sin(a) * l); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); });
    scat(c, 163, 9, r * .8, (x, y, q) => { const a = q() * 3; blob(c, x, y, r * .11, r * .075, a, '#6e3a14'); blob(c, x - r * .02, y - r * .02, r * .07, r * .04, a, '#b8763a'); }, r * .45);
    face(c, r * .66, 0, m);
  },
  chapalele: (c, r, m) => {
    const cy = r * .36, R = r * .94;
    c.fillStyle = '#d8ceb0'; c.beginPath(); c.arc(0, cy, R, P, P * 2); c.closePath(); c.fill();
    const g = c.createRadialGradient(-r * .3, -r * .2, r * .1, 0, cy, R); g.addColorStop(0, '#fffdf6'); g.addColorStop(1, '#ece4cc'); c.fillStyle = g; c.beginPath(); c.arc(0, cy, R * .93, P, P * 2); c.lineTo(R * .93, cy - r * .04); c.lineTo(-R * .93, cy - r * .04); c.closePath(); c.fill();
    c.strokeStyle = '#c0b088'; c.lineWidth = r * .025; c.lineCap = 'round'; for (let a = P * 1.04; a < P * 1.97; a += .13) for (let k = -1; k <= 1; k++) { const b = a + k * .025; c.beginPath(); c.moveTo(Math.cos(b) * R * .78, cy + Math.sin(b) * R * .78); c.lineTo(Math.cos(b) * R * .92, cy + Math.sin(b) * R * .92); c.stroke(); }
    c.translate(0, -r * .06); face(c, r * .6, 0, m);
  },
  rescoldo: (c, r, m) => {
    disc(c, r, '#8a4e1c', '#dca058');
    scat(c, 181, 9, r * .86, (x, y, q) => blob(c, x, y, r * (.12 + q() * .1), r * (.07 + q() * .06), q() * 3, 'rgba(150,145,140,.6)'), r * .35);
    scat(c, 183, 30, r * .9, (x, y, q) => dot(c, x, y, r * (.01 + q() * .02), 'rgba(60,40,30,.6)'), r * .3);
    c.strokeStyle = '#6e3a12'; c.lineWidth = r * .05; c.lineCap = 'round'; [-1, 1].forEach(s => { c.beginPath(); c.moveTo(s * r * .48, -r * .62); c.lineTo(s * r * .48, r * .62); c.moveTo(-r * .62, s * r * .48); c.lineTo(r * .62, s * r * .48); c.stroke(); });
    face(c, r * .6, 0, m);
  },
  lecheAsada: (c, r, m) => {
    const ri = bowl(c, r, ['#e0aa52', '#f8dc96']);
    c.strokeStyle = 'rgba(110,50,10,.55)'; c.lineWidth = ri * .07; c.beginPath(); c.arc(0, 0, ri * .95, 0, 7); c.stroke();
    scat(c, 191, 12, ri * .88, (x, y, q) => { const a = q() * 3, s = ri * (.12 + q() * .1); blob(c, x, y, s, s * .7, a, '#b8722a'); blob(c, x - s * .1, y - s * .1, s * .6, s * .4, a, '#8a4612'); }, ri * .5);
    c.strokeStyle = 'rgba(255,235,190,.7)'; c.lineWidth = ri * .03; c.beginPath(); c.arc(0, 0, ri * .82, P * 1.1, P * 1.5); c.stroke();
    face(c, r * .55, 0, m);
  },
  pollo: (c, r, m) => {
    oval(c, r * .98, r * .8, '#7e8890', '#eef2f4'); c.strokeStyle = '#9aa4ac'; c.lineWidth = r * .035; c.beginPath(); c.ellipse(0, 0, r * .84, r * .66, 0, 0, 7); c.stroke();
    blob(c, 0, 0, r * .8, r * .62, 0, 'rgba(200,120,40,.18)');
    [[-.7, .2], [.72, .1], [-.6, -.3], [.62, -.36]].forEach(([x, y], i) => { blob(c, x * r, y * r, r * .1, r * .08, i, '#b07a30'); blob(c, x * r - r * .02, y * r - r * .02, r * .06, r * .045, i, '#ecc070'); });
    [[-.72, -.02, .3], [.74, -.14, -.4]].forEach(([x, y, a]) => { c.save(); c.translate(x * r, y * r); c.rotate(a); c.strokeStyle = '#2f6a22'; c.lineWidth = r * .015; c.beginPath(); c.moveTo(0, -r * .14); c.lineTo(0, r * .14); c.stroke(); for (let k = -3; k <= 3; k++) blob(c, (k % 2 ? 1 : -1) * r * .03, k * r * .04, r * .035, r * .01, (k % 2 ? .6 : -.6), '#3a8a2a'); c.restore(); });
    [-1, 1].forEach(s => { blob(c, s * r * .4, -r * .05, r * .12, r * .26, -s * .2, '#7a3a10'); blob(c, s * r * .38, -r * .08, r * .08, r * .2, -s * .2, '#c4782a'); });
    c.save(); c.translate(0, -r * .1); const g = c.createRadialGradient(-r * .15, -r * .2, r * .05, 0, 0, r * .5); g.addColorStop(0, '#f6c068'); g.addColorStop(.6, '#d0802c'); g.addColorStop(1, '#8a4212'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, r * .4, r * .46, 0, 0, 7); c.fill();
    scat(c, 251, 22, r * .38, (x, y) => dot(c, x, y, r * .012, 'rgba(120,50,10,.35)'));
    c.strokeStyle = 'rgba(255,240,200,.75)'; c.lineWidth = r * .035; c.lineCap = 'round'; c.beginPath(); c.arc(0, r * .02, r * .32, P * 1.15, P * 1.45); c.stroke(); dot(c, r * .16, -r * .24, r * .04, 'rgba(255,245,215,.8)');
    c.strokeStyle = 'rgba(110,45,10,.5)'; c.lineWidth = r * .025; c.beginPath(); c.moveTo(0, -r * .44); c.lineTo(0, -r * .2); c.stroke(); c.restore();
    [-1, 1].forEach(s => { c.save(); c.translate(s * r * .17, r * .4); c.rotate(-s * .45); const h = c.createRadialGradient(-r * .05, -r * .05, r * .02, 0, 0, r * .22); h.addColorStop(0, '#f0b058'); h.addColorStop(1, '#8a4212'); c.fillStyle = h; c.beginPath(); c.ellipse(0, 0, r * .15, r * .22, 0, 0, 7); c.fill(); rr(c, 0, r * .26, r * .06, r * .12, r * .03, '#f2e6cc'); dot(c, -r * .015, r * .33, r * .045, '#fff8ea'); dot(c, r * .02, r * .33, r * .045, '#fff8ea'); c.restore(); });
    c.strokeStyle = '#efe0c0'; c.lineWidth = r * .02; c.beginPath(); c.moveTo(-r * .12, r * .55); c.lineTo(r * .12, r * .55); c.stroke();
    c.translate(0, -r * .14); face(c, r * .5, 0, m);
  },
  cordero: (c, r, m) => {
    disc(c, r, '#22140c', '#4a2c18');
    scat(c, 201, 40, r * .97, (x, y, q) => { if (y > -r * .1) dot(c, x, y, r * (.02 + q() * .03), q() < .5 ? '#ff7a12' : '#ffc040'); }, r * .78);
    rr(c, 0, 0, r * .1, r * 1.9, r * .04, '#5a3a1e'); rr(c, -r * .02, 0, r * .04, r * 1.86, r * .02, '#7e5630'); rr(c, 0, -r * .52, r * 1.6, r * .08, r * .03, '#4a4a4e');
    c.save(); c.scale(1, 1.12); disc(c, r * .56, '#8e4414', '#dc9446'); c.restore();
    c.strokeStyle = '#7a3410'; c.lineWidth = r * .05; c.lineCap = 'round'; [-.4, -.2, 0, .2, .4].forEach(y => [-1, 1].forEach(s => { c.beginPath(); c.moveTo(s * r * .26, y * r); c.quadraticCurveTo(s * r * .4, y * r - r * .04, s * r * .52, y * r); c.stroke(); }));
    [-.4, -.2, 0, .2, .4].forEach(y => dot(c, -r * .56, y * r, r * .035, '#f2e6cc'));
    c.strokeStyle = '#6a6a6e'; c.lineWidth = r * .025; [-.5, .5].forEach(y => { c.beginPath(); c.moveTo(-r * .4, y * r); c.lineTo(r * .4, y * r); c.stroke(); });
    face(c, r * .5, 0, m);
  },
  curanto: (c, r, m) => {
    disc(c, r, '#2e2016', '#5a4430');
    const q = seeded(2111); q(); for (let i = 0; i < 22; i++) { const a = i * P / 11 + q() * .2, d = r * (.86 + q() * .06), s = r * (.08 + q() * .04); blob(c, Math.cos(a) * d, Math.sin(a) * d, s, s * .8, a, '#5e5e62'); blob(c, Math.cos(a) * d - s * .2, Math.sin(a) * d - s * .2, s * .6, s * .45, a, '#9a9aa0'); }
    [0, 1.6, 3.2, 4.7].forEach(a => { c.save(); c.rotate(a); blob(c, r * .4, 0, r * .45, r * .32, 0, '#24561a'); blob(c, r * .38, -r * .03, r * .38, r * .25, 0, '#3a7a2a'); c.strokeStyle = '#86c05a'; c.lineWidth = r * .015; c.beginPath(); c.moveTo(r * .02, 0); c.lineTo(r * .8, 0); [.25, .45, .6].forEach(x => { c.moveTo(x * r, 0); c.lineTo(x * r + r * .12, -r * .16); c.moveTo(x * r, 0); c.lineTo(x * r + r * .12, r * .16); }); c.stroke(); c.restore(); });
    const s = r * .22;
    const items = [
      () => chorito(c, s), () => { rr(c, 0, 0, s * 1.8, s * .6, s * .3, '#7a2014'); rr(c, -s * .05, -s * .1, s * 1.6, s * .22, s * .11, '#b84a32'); },
      () => { blob(c, 0, 0, s * .8, s * .65, 0, '#a8823e'); blob(c, -s * .1, -s * .1, s * .6, s * .45, 0, '#e8cc88'); }, () => almeja(c, s * 1.1),
      () => { c.save(); c.scale(1, .75); disc(c, s * .95, '#bfb08a', '#f6efda'); c.restore(); }, () => chorito(c, s),
      () => { disc(c, s * .85, '#8e7656', '#d8cfb4'); dot(c, s * .3, s * .2, s * .15, 'rgba(160,100,40,.6)'); }, () => almeja(c, s * 1.1),
      () => { rr(c, 0, 0, s * 1.8, s * .6, s * .3, '#7a2014'); rr(c, -s * .05, -s * .1, s * 1.6, s * .22, s * .11, '#b84a32'); }, () => { blob(c, 0, 0, s * .8, s * .65, 0, '#a8823e'); blob(c, -s * .1, -s * .1, s * .6, s * .45, 0, '#e8cc88'); },
    ];
    items.forEach((f, k) => { const a = -P / 2 + k * P / 5; c.save(); c.translate(Math.cos(a) * r * .58, Math.sin(a) * r * .58); c.rotate(a + P / 2); f(); c.restore(); });
    face(c, r * .38, 1, m);
  },
};

export const MENUS = [
  { id: 'fonda', name: 'La fonda', items: [
    { n: 'Aceituna', p: 'aceitunas', d: BASE.aceituna }, { n: 'Sopaipilla', p: 'sopaipillas', d: BASE.sopaipilla }, { n: 'Anticucho', p: 'anticuchos', d: FOODS.anticucho },
    { n: 'Choripán', p: 'choripanes', d: FOODS.choripan }, { n: 'Prieta', p: 'prietas', d: FOODS.prieta }, { n: 'Empanada', p: 'empanadas', d: BASE.empanada },
    { n: 'Completo', p: 'completos', d: FOODS.completo }, { n: 'Chela', p: 'chelas', d: FOODS.chela }, { n: 'Vino', p: 'vinos', d: FOODS.vino }, { n: 'Asado', p: 'asados', d: FOODS.asado },
  ] },
  { id: 'once', name: 'La once', items: [
    { n: 'Palta', p: 'paltas', d: BASE.palta }, { n: 'Leche condensada', p: 'leches condensadas', d: FOODS.leche }, { n: 'Berlín', p: 'berlines', d: FOODS.berlin },
    { n: 'Marraqueta', p: 'marraquetas', d: BASE.marraqueta }, { n: 'Alfajor', p: 'alfajores', d: BASE.alfajor }, { n: 'Kuchen', p: 'kuchenes', d: FOODS.kuchen },
    { n: 'Brazo de reina', p: 'brazos de reina', d: FOODS.brazo }, { n: 'Arroz con leche', p: 'arroces con leche', d: FOODS.arroz }, { n: 'Mote con huesillo', p: 'motes con huesillo', d: FOODS.mote },
    { n: 'Torta mil hojas', p: 'tortas mil hojas', d: BASE.tortaMilHojas },
  ] },
  { id: 'almuerzo', name: 'El almuerzo', items: [
    { n: 'Tomate', p: 'tomates', d: BASE.tomate }, { n: 'Huevo duro', p: 'huevos duros', d: BASE.huevo }, { n: 'Pebre', p: 'pebres', d: FOODS.pebre },
    { n: 'Porotos granados', p: 'porotos granados', d: FOODS.porotos }, { n: 'Charquicán', p: 'charquicanes', d: FOODS.charquican }, { n: 'Guatita', p: 'guatitas', d: FOODS.guatita },
    { n: 'Carbonada', p: 'carbonadas', d: FOODS.carbonada }, { n: 'Cazuela', p: 'cazuelas', d: FOODS.cazuela }, { n: 'Pastel de choclo', p: 'pasteles de choclo', d: BASE.pastelChoclo },
    { n: 'Paila marina', p: 'pailas marinas', d: FOODS.paila },
  ] },
  { id: 'campo', name: 'El campo y el sur', items: [
    { n: 'Choclo', p: 'choclos', d: FOODS.choclo }, { n: 'Humita', p: 'humitas', d: FOODS.humita }, { n: 'Calzones rotos', p: 'calzones rotos', d: FOODS.calzones },
    { n: 'Milcao', p: 'milcaos', d: FOODS.milcao }, { n: 'Chapalele', p: 'chapaleles', d: FOODS.chapalele }, { n: 'Tortilla de rescoldo', p: 'tortillas de rescoldo', d: FOODS.rescoldo },
    { n: 'Leche asada', p: 'leches asadas', d: FOODS.lecheAsada }, { n: 'Pollo asado', p: 'pollos asados', d: FOODS.pollo }, { n: 'Cordero al palo', p: 'corderos al palo', d: FOODS.cordero },
    { n: 'Curanto', p: 'curantos', d: FOODS.curanto },
  ] },
];
