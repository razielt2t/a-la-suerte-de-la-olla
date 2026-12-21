// Escenarios de fondo (grupo B): once, almuerzo, campo (Chiloé) y costa (caleta), más dos ladrones.
// paintStatic dibuja una vez lo quieto (va a caché); paintLive dibuja cada cuadro solo lo que se mueve.
// Todo en píxeles CSS. Luz desde arriba a la izquierda: plano de sombra a la derecha, borde con luz a la izquierda.
import { panuelo } from './draw.js';

const P = Math.PI, TAU = P * 2;
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const vg = (c, y0, y1, a, b) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
const rect = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const rr = (c, x, y, w, h, k, col) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, k); c.fill(); };
const circ = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const ell = (c, x, y, rx, ry, col, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };
const poly = (c, pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
// Mezcla dos colores hex: k=0 → a, k=1 → b. Sirve para alejar capas hacia el color del cielo.
function mix(a, b, k) { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); }
// Cordillera suave con senos.
function ridge(c, x0, w, base, amp, seed, col, bottom) {
  const q = rnd(seed), p1 = q() * 6, p2 = q() * 6, f1 = (2 + q() * 2) * P / w, f2 = (6 + q() * 4) * P / w;
  c.fillStyle = col; c.beginPath(); c.moveTo(x0, bottom);
  for (let x = 0; x <= w + 6; x += 6) c.lineTo(x0 + x, base - amp * (.55 + .3 * Math.sin(x * f1 + p1) + .15 * Math.sin(x * f2 + p2)));
  c.lineTo(x0 + w, bottom); c.closePath(); c.fill();
}
const flatShadow = (c, x, y, rx, ry) => ell(c, x, y, rx, ry, 'rgba(0,0,0,.18)');
function stars(c, w, h, n, seed) { const q = rnd(seed); c.fillStyle = 'rgba(255,255,240,.85)'; c.beginPath(); for (let i = 0; i < n; i++) { const x = q() * w, y = q() * h, r = .6 + q() * 1.1; c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fill(); }
function moon(c, x, y, r, back) { circ(c, x, y, r * 2.2, 'rgba(255,250,220,.08)'); circ(c, x, y, r, '#f6f0d6'); circ(c, x + r * .35, y - r * .15, r * .85, back); }
// Casita con plano de sombra, borde con luz, techo a dos aguas y ventanas (encendidas de noche).
function house(c, x, y, w, h, col, roof, dark, q) {
  rect(c, x, y - h, w, h, col); rect(c, x + w * .7, y - h, w * .3, h, 'rgba(0,0,0,.2)'); rect(c, x, y - h, Math.max(1, w * .08), h, 'rgba(255,255,255,.22)');
  poly(c, [[x - w * .1, y - h], [x + w / 2, y - h - w * .36], [x + w * 1.1, y - h]], roof); poly(c, [[x + w / 2, y - h - w * .36], [x + w * 1.1, y - h], [x + w / 2, y - h]], 'rgba(0,0,0,.18)');
  const wc = () => dark ? (q() < .7 ? '#ffd36a' : '#2a3048') : '#cfe4ee';
  rect(c, x + w * .18, y - h * .72, w * .24, h * .3, wc()); rect(c, x + w * .56, y - h * .72, w * .24, h * .3, wc());
}

// ---- Animación compartida ----
function smoke(c, x, y, t, wind, n, size, col, speed = 1) {
  c.fillStyle = col; c.beginPath();
  for (let i = 0; i < n; i++) { const p = (t * .3 * speed + i / n) % 1, yy = y - p * size * 7, xx = x + wind * p * p * size * 7 + Math.sin(t * 2 + i * 1.7) * size * .5 * p, r = size * (.35 + p * 1.1); c.moveTo(xx + r, yy); c.arc(xx, yy, r, 0, TAU); }
  c.fill();
}
function rain(c, x0, y0, w, h, t, wind, n, col, seed, len = 14) {
  const q = rnd(seed), dx = wind * len * .9 + len * .12; c.strokeStyle = col; c.lineWidth = 1.2; c.beginPath();
  for (let i = 0; i < n; i++) { const sx = q() * w, sp = .7 + q() * .6, p = (t * sp * 1.3 + q()) % 1, yy = y0 + p * h, xx = x0 + (((sx + wind * p * h * .4) % w) + w) % w; c.moveTo(xx, yy); c.lineTo(xx - dx, yy + len); }
  c.stroke();
}
function birds(c, w, y, t, n, col, size, seed, spread = 50) {
  const q = rnd(seed); c.strokeStyle = col; c.lineWidth = Math.max(1.2, size * .2); c.lineCap = 'round'; c.beginPath();
  for (let i = 0; i < n; i++) { const sp = 12 + q() * 22, x = ((q() * w + t * sp) % (w + 80)) - 40, yy = y + q() * spread + Math.sin(t * .8 + i) * 5, f = Math.sin(t * 6 + i * 2) * size * .4; c.moveTo(x - size, yy - f); c.quadraticCurveTo(x - size * .45, yy - size * .45, x, yy); c.quadraticCurveTo(x + size * .45, yy - size * .45, x + size, yy - f); }
  c.stroke();
}
// Banderines de celebración: aparecen y se agitan con fx.cueca.
function bunting(c, w, y, t, k, pen, wind) {
  if (k <= 0) return; const n = Math.max(6, Math.round(w / 46)), sag = 16 + 10 * k; c.globalAlpha = Math.min(1, k * 2);
  c.strokeStyle = 'rgba(60,40,30,.7)'; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i <= n; i++) { const x = w * i / n, yy = y + Math.sin(i / n * P) * sag; i ? c.lineTo(x, yy) : c.moveTo(x, yy); } c.stroke();
  for (let j = 0; j < 3; j++) { c.fillStyle = pen[j]; c.beginPath(); for (let i = j; i < n; i += 3) { const x = w * (i + .5) / n, yy = y + Math.sin((i + .5) / n * P) * sag, a = Math.sin(t * 7 + i) * .35 * k + wind * .5; c.moveTo(x - 10, yy); c.lineTo(x + 10, yy); c.lineTo(x + Math.sin(a) * 20, yy + Math.cos(a) * 20); c.closePath(); } c.fill(); }
  c.globalAlpha = 1;
}
// Bailarín de cueca (huaso o china) con pañuelo; s = alto en px, dir = hacia dónde mira.
function dancer(c, x, y, s, t, k, huaso, dir, hats) {
  if (k <= 0) return; const ph = t * 7 + (huaso ? 0 : 1.5), hop = Math.abs(Math.sin(ph)) * s * .05 * k, sx = Math.sin(t * 2.2 + (huaso ? 0 : P)) * s * .25 * k;
  c.globalAlpha = Math.min(1, k * 2); flatShadow(c, x + sx, y, s * .22, s * .05); c.save(); c.translate(x + sx, y - hop);
  c.fillStyle = '#2a1a12'; c.fillRect(-s * .09, -s * .36 + Math.sin(ph) * s * .03, s * .07, s * .36); c.fillRect(s * .02, -s * .36 - Math.sin(ph) * s * .03, s * .07, s * .36);
  if (huaso) {
    rr(c, -s * .15, -s * .76, s * .3, s * .42, s * .05, '#2b2b3a');
    poly(c, [[-s * .2, -s * .74], [s * .2, -s * .74], [s * .1, -s * .46], [-s * .1, -s * .46]], '#c4122f'); poly(c, [[-s * .2, -s * .74], [0, -s * .74], [-s * .02, -s * .5]], 'rgba(255,255,255,.25)');
    circ(c, 0, -s * .84, s * .1, '#d9a070');
    if (hats) { poly(c, [[-s * .12, -s * .9], [s * .12, -s * .9], [s * .2 * dir, -s * 1.15]], '#c4122f'); circ(c, s * .2 * dir, -s * 1.15, s * .04, '#fff'); }
    else { ell(c, 0, -s * .91, s * .22, s * .04, '#1e1a18'); rr(c, -s * .1, -s * 1.02, s * .2, s * .1, s * .02, '#2a2420'); }
  } else {
    const sw = Math.sin(ph * .5) * s * .08 * k;
    poly(c, [[-s * .07, -s * .64], [s * .07, -s * .64], [s * .3 + sw, -s * .2], [-s * .3 + sw, -s * .2]], '#d84a6a'); poly(c, [[s * .02, -s * .64], [s * .07, -s * .64], [s * .3 + sw, -s * .2], [s * .1 + sw, -s * .2]], 'rgba(0,0,0,.15)');
    rr(c, -s * .08, -s * .76, s * .16, s * .16, s * .04, '#f4ecdc'); circ(c, 0, -s * .84, s * .1, '#d9a070'); ell(c, -s * .03, -s * .9, s * .11, s * .06, '#2a1a12');
    if (hats) { poly(c, [[-s * .11, -s * .9], [s * .11, -s * .9], [s * .18 * dir, -s * 1.12]], '#c4122f'); circ(c, s * .18 * dir, -s * 1.12, s * .035, '#fff'); }
  }
  panuelo(c, s * .14 * dir, -s * .66, t, huaso ? 0 : 1.3, dir); c.restore(); c.globalAlpha = 1;
}
function celebrate(c, w, h, t, o, yTop, yFloor, s, xs) {
  const k = o.fx?.cueca || 0; if (k <= 0) return;
  bunting(c, w, yTop, t, k, o.season?.pen || ['#d52b1e', '#ffffff', '#0039a6'], o.fx?.wind || 0);
  const hats = !!o.season?.hats, [x0, x1] = xs || [cl(w * .08, 30, 110), w - cl(w * .08, 30, 110)]; dancer(c, x0, yFloor, s, t, k, 1, 1, hats); dancer(c, x1, yFloor, s, t, k, 0, -1, hats);
}
const U = (w, h) => Math.min(w, h) / 400;

// =================== La once: el comedor de la abuela ===================
function layOnce(w, h) {
  const u = U(w, h), ww = cl(w * .1, 88, 132), cw = cl(w * .07, 54, 90);
  return { u, fl: h * .86, T: h * .885, wx: 12 + w * .01, wy: h * .11, ww, wh: ww * 1.5, cw, cx: w - cw - 14, cy: h * .1, ch: cw * 3.4, tx: cl(w * .08, 48, 96) };
}
const once = {
  name: 'El comedor de la abuela',
  paintStatic(c, w, h, o) {
    const d = o.dark, L = layOnce(w, h), u = L.u, q = rnd(11);
    rect(c, 0, 0, w, L.fl, d ? '#4a3a36' : '#ead8b4');
    for (let x = 0; x < w; x += 30 * u) rect(c, x, 0, 11 * u, L.fl, d ? 'rgba(255,230,200,.05)' : 'rgba(255,255,255,.18)');
    const pet = d ? '#8a5a58' : '#d07a74', lf = d ? '#4e5a3e' : '#8aa064', ctr = d ? '#a08a48' : '#f0c84a';
    for (let y = 26 * u, r = 0; y < L.fl - 70 * u; y += 46 * u, r++) for (let x = (r % 2) * 30 * u + 15 * u; x < w; x += 60 * u) {
      ell(c, x - 6 * u, y + 5 * u, 5 * u, 2.4 * u, lf, .6); ell(c, x + 6 * u, y + 5 * u, 5 * u, 2.4 * u, lf, -.6);
      c.fillStyle = pet; c.beginPath(); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 - P / 2; c.moveTo(x + Math.cos(a) * 4 * u + 3.4 * u, y + Math.sin(a) * 4 * u); c.arc(x + Math.cos(a) * 4 * u, y + Math.sin(a) * 4 * u, 3.4 * u, 0, TAU); } c.fill(); circ(c, x, y, 2.2 * u, ctr);
    }
    rect(c, 0, 0, w, 12 * u, d ? '#5e4a40' : '#d4b88e'); rect(c, 0, 12 * u, w, 3 * u, d ? '#3a2c26' : '#a88a62');
    rect(c, 0, L.fl - 72 * u, w, 72 * u, d ? '#3e2416' : '#7a4a2a'); rect(c, 0, L.fl - 76 * u, w, 7 * u, d ? '#5a3a24' : '#a06a3e'); rect(c, 0, L.fl - 76 * u, w, 2 * u, 'rgba(255,255,255,.2)');
    for (let x = 20 * u; x < w; x += 70 * u) { rect(c, x, L.fl - 62 * u, 50 * u, 52 * u, 'rgba(0,0,0,.12)'); rect(c, x, L.fl - 62 * u, 50 * u, 2 * u, 'rgba(255,255,255,.12)'); }
    c.fillStyle = vg(c, L.fl, h, d ? '#3a2214' : '#7a4a28', d ? '#22140c' : '#5a341c'); c.fillRect(0, L.fl, w, h - L.fl);
    // Ventana con paisaje del sur.
    const { wx, wy, ww, wh } = L; rr(c, wx - 8 * u, wy - 8 * u, ww + 16 * u, wh + 16 * u, 4 * u, d ? '#b8b0a2' : '#f6f1e6'); rect(c, wx + ww + 2 * u, wy - 8 * u, 6 * u, wh + 16 * u, 'rgba(0,0,0,.12)');
    c.fillStyle = vg(c, wy, wy + wh, d ? '#0d1626' : '#7f95a6', d ? '#243450' : '#cbd6de'); c.fillRect(wx, wy, ww, wh);
    c.save(); c.beginPath(); c.rect(wx, wy, ww, wh); c.clip();
    if (d) moon(c, wx + ww * .7, wy + wh * .2, 8 * u, '#16213a');
    ridge(c, wx, ww, wy + wh * .62, wh * .14, 5, d ? '#1e2a40' : mix('#5f7a6a', '#cbd6de', .5), wy + wh); ridge(c, wx, ww, wy + wh * .8, wh * .12, 9, d ? '#141e30' : '#5a7a4e', wy + wh);
    c.restore();
    rect(c, wx + ww / 2 - 2.5 * u, wy, 5 * u, wh, d ? '#b8b0a2' : '#f6f1e6'); rect(c, wx, wy + wh * .45, ww, 5 * u, d ? '#b8b0a2' : '#f6f1e6');
    rr(c, wx - 14 * u, wy + wh + 6 * u, ww + 28 * u, 7 * u, 2 * u, d ? '#8a6a4e' : '#c49a6a');
    for (const s of [-1, 1]) { const x0 = s < 0 ? wx - 12 * u : wx + ww + 12 * u; c.fillStyle = d ? 'rgba(220,215,200,.75)' : 'rgba(255,255,255,.88)'; c.beginPath(); c.moveTo(x0, wy - 10 * u); c.lineTo(x0 + s * -ww * .32, wy - 10 * u); c.quadraticCurveTo(x0 + s * -ww * .08, wy + wh * .5, x0 + s * -ww * .12, wy + wh + 4 * u); c.lineTo(x0, wy + wh + 4 * u); c.closePath(); c.fill();
      c.fillStyle = 'rgba(160,150,130,.35)'; c.beginPath(); for (let i = 0; i < 9; i++) { const yy = wy + i * wh / 9, xx = x0 - s * 6 * u; c.moveTo(xx + 2 * u, yy); c.arc(xx, yy, 2 * u, 0, TAU); } c.fill(); }
    rect(c, wx - 22 * u, wy - 14 * u, ww + 44 * u, 4 * u, '#6a4a2a');
    // Reloj de péndulo.
    const { cx, cy, cw, ch } = L; flatShadow(c, cx + cw * .55, cy + ch, cw * .6, 5 * u);
    rr(c, cx, cy, cw, ch, 6 * u, d ? '#3e200e' : '#6e3a1a'); rect(c, cx + cw * .72, cy, cw * .28, ch, 'rgba(0,0,0,.22)'); rect(c, cx, cy, 3 * u, ch, 'rgba(255,220,180,.25)');
    c.fillStyle = d ? '#3e200e' : '#6e3a1a'; c.beginPath(); c.arc(cx + cw / 2, cy + 4 * u, cw * .5, P, TAU); c.fill(); circ(c, cx + cw / 2, cy - cw * .45, 4 * u, '#c9a040');
    const fx = cx + cw / 2, fy = cy + cw * .55, fr = cw * .36; circ(c, fx, fy, fr + 3 * u, '#c9a040'); circ(c, fx, fy, fr, d ? '#d8cfb8' : '#f6eedc');
    c.fillStyle = '#3a2a1a'; c.beginPath(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; c.moveTo(fx + Math.cos(a) * fr * .82 + 1.3 * u, fy + Math.sin(a) * fr * .82); c.arc(fx + Math.cos(a) * fr * .82, fy + Math.sin(a) * fr * .82, 1.3 * u, 0, TAU); } c.fill();
    c.strokeStyle = '#2a1a0e'; c.lineCap = 'round'; c.lineWidth = 2 * u; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx - fr * .5, fy - fr * .3); c.moveTo(fx, fy); c.lineTo(fx + fr * .3, fy - fr * .62); c.stroke();
    c.fillStyle = vg(c, fy + fr + 8 * u, cy + ch - 14 * u, d ? '#1a0e06' : '#3a1e0c', d ? '#2a160a' : '#5a3016'); c.fillRect(cx + cw * .18, fy + fr + 8 * u, cw * .64, cy + ch - fy - fr - 22 * u);
    rect(c, cx + cw * .2, fy + fr + 10 * u, cw * .08, cy + ch - fy - fr - 28 * u, 'rgba(255,255,255,.12)');
    // Lámpara colgante (encendida de noche).
    const lx = w / 2, ly = cl(h * .045, 26, 52);
    if (d) { const g = c.createRadialGradient(lx, ly, 4, lx, ly, 260 * u); g.addColorStop(0, 'rgba(255,205,120,.5)'); g.addColorStop(1, 'rgba(255,205,120,0)'); c.fillStyle = g; c.fillRect(lx - 260 * u, 0, 520 * u, ly + 260 * u); }
    rect(c, lx - 1, 0, 2, ly - 10 * u, '#3a2a1a'); poly(c, [[lx - 14 * u, ly - 12 * u], [lx + 14 * u, ly - 12 * u], [lx + 28 * u, ly + 8 * u], [lx - 28 * u, ly + 8 * u]], d ? '#ffd88a' : '#e2c07a');
    poly(c, [[lx + 4 * u, ly - 12 * u], [lx + 14 * u, ly - 12 * u], [lx + 28 * u, ly + 8 * u], [lx + 12 * u, ly + 8 * u]], 'rgba(0,0,0,.12)');
    c.fillStyle = d ? '#e8b860' : '#c9a060'; c.beginPath(); for (let i = 0; i < 11; i++) { const x = lx - 26 * u + i * 5.2 * u; c.moveTo(x + 2 * u, ly + 9 * u); c.arc(x, ly + 9 * u, 2 * u, 0, P); } c.fill();
    if (d) ell(c, lx, ly + 9 * u, 12 * u, 4 * u, '#fff4c8');
    // Mesa con mantel de crochet.
    const T = L.T; rect(c, 0, T, w, h - T, d ? '#cfc8b8' : '#f7f2e6'); rect(c, 0, T, w, 6 * u, d ? '#bdb5a2' : '#e8e0cc');
    c.strokeStyle = d ? 'rgba(120,110,90,.45)' : 'rgba(170,155,125,.55)'; c.lineWidth = 1.3 * u; c.beginPath();
    for (let y = T + 16 * u, r = 0; y < h + 10; y += 15 * u, r++) for (let x = (r % 2) * 8 * u; x < w + 10; x += 16 * u) { c.moveTo(x + 5 * u, y); c.arc(x, y, 5 * u, 0, TAU); }
    c.stroke();
    c.fillStyle = d ? '#cfc8b8' : '#f7f2e6'; c.beginPath(); for (let x = 0; x < w + 12 * u; x += 12 * u) { c.moveTo(x + 6 * u, T); c.arc(x, T, 6 * u, P, TAU); } c.fill();
    // Tetera esmaltada y tazas.
    const tx = L.tx, ty = T + 4 * u; flatShadow(c, tx + 4 * u, ty, 30 * u, 5 * u);
    c.strokeStyle = d ? '#7a2018' : '#a8281e'; c.lineWidth = 4 * u; c.beginPath(); c.arc(tx - 24 * u, ty - 22 * u, 9 * u, P * .5, P * 1.5); c.stroke();
    poly(c, [[tx + 18 * u, ty - 16 * u], [tx + 38 * u, ty - 36 * u], [tx + 41 * u, ty - 34 * u], [tx + 24 * u, ty - 8 * u]], d ? '#8a2a1c' : '#c43a2a');
    ell(c, tx, ty - 20 * u, 26 * u, 20 * u, d ? '#8a2a1c' : '#c43a2a'); ell(c, tx + 8 * u, ty - 17 * u, 18 * u, 16 * u, 'rgba(0,0,0,.15)'); ell(c, tx - 10 * u, ty - 30 * u, 8 * u, 4 * u, 'rgba(255,255,255,.4)', -.4);
    ell(c, tx, ty - 38 * u, 13 * u, 4 * u, d ? '#6a1e14' : '#9a2a1e'); circ(c, tx, ty - 43 * u, 3.5 * u, '#1e1a18');
    for (const [x, s] of [[w - L.tx - 10 * u, 1], [w - L.tx + 28 * u, .85]]) { ell(c, x, T + 2 * u, 18 * u * s, 4 * u * s, d ? '#b8b0a0' : '#ffffff'); rr(c, x - 11 * u * s, T - 16 * u * s, 22 * u * s, 17 * u * s, 5 * u * s, d ? '#b8b0a0' : '#fbfaf6'); rect(c, x + 3 * u * s, T - 16 * u * s, 8 * u * s, 17 * u * s, 'rgba(0,0,0,.08)'); rect(c, x - 11 * u * s, T - 12 * u * s, 22 * u * s, 3 * u * s, '#3d6fb5'); c.strokeStyle = d ? '#b8b0a0' : '#f4f0e8'; c.lineWidth = 2.5 * u * s; c.beginPath(); c.arc(x + 13 * u * s, T - 8 * u * s, 5 * u * s, -1.3, 1.3); c.stroke(); }
  },
  paintLive(c, w, h, t, o) {
    const L = layOnce(w, h), u = L.u, wind = o.fx?.wind || 0, k = o.fx?.cueca || 0;
    c.save(); c.beginPath(); c.rect(L.wx, L.wy, L.ww, L.wh); c.clip(); rain(c, L.wx, L.wy, L.ww, L.wh, t, wind, 26, o.dark ? 'rgba(170,190,220,.55)' : 'rgba(255,255,255,.6)', 31, 10 * u); c.restore();
    smoke(c, L.tx + 40 * u, L.T - 40 * u, t, wind, 6, 4 * u, o.dark ? 'rgba(230,225,215,.28)' : 'rgba(255,255,255,.55)');
    const px = L.cx + L.cw / 2, py = L.cy + L.cw * .55 + L.cw * .36 + 10 * u, len = L.ch - L.cw * .95 - 40 * u, a = Math.sin(t * P * (1 + k)) * .22;
    c.strokeStyle = '#c9a040'; c.lineWidth = 2 * u; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.sin(a) * len, py + Math.cos(a) * len); c.stroke(); circ(c, px + Math.sin(a) * len, py + Math.cos(a) * len, 7 * u, '#d9b050');
    celebrate(c, w, h, t, o, 16 * u, h - 4, 64 * u);
  },
};

// =================== El almuerzo: la cocina de campo ===================
function layAlm(w, h) {
  const u = U(w, h), sw = cl(w * .26, 150, 280);
  return { u, fl: h * .86, bm: 16 * u, wx: 12 + w * .01, wy: h * .12, ww: cl(w * .11, 90, 140), sw, sh: sw * .46, sx: w - sw - 12, sb: h * .935, rx: cl(w * .03, 12, 40), rb: h * .955 };
}
function gallina(c, x, y, s, t, dir, col) {
  const st = Math.sin(t * 10), peck = Math.max(0, Math.sin(t * 1.7)) ** 6; c.save(); c.translate(x, y); c.scale(dir, 1);
  flatShadow(c, 0, 0, s * .4, s * .07);
  c.strokeStyle = '#d89a2a'; c.lineWidth = s * .05; c.beginPath(); c.moveTo(-s * .05, -s * .3); c.lineTo(-s * .05 + st * s * .1, 0); c.moveTo(s * .08, -s * .3); c.lineTo(s * .08 - st * s * .1, 0); c.stroke();
  poly(c, [[-s * .28, -s * .5], [-s * .52, -s * .82], [-s * .4, -s * .42]], '#5a2a10');
  ell(c, 0, -s * .46, s * .36, s * .24, col); ell(c, s * .06, -s * .4, s * .24, s * .14, 'rgba(0,0,0,.15)'); ell(c, -s * .08, -s * .52, s * .2, s * .1, 'rgba(255,255,255,.18)');
  c.save(); c.translate(s * .28, -s * .62); c.rotate(peck * 1.1); circ(c, 0, -s * .06, s * .13, col); poly(c, [[-s * .04, -s * .2], [s * .02, -s * .28], [s * .08, -s * .17]], '#d82a1a'); poly(c, [[s * .1, -s * .08], [s * .22, -s * .04], [s * .1, 0]], '#f2b81e'); circ(c, s * .05, -s * .08, s * .025, '#1a1a1a'); c.restore();
  c.restore();
}
const almuerzo = {
  name: 'La cocina de campo',
  paintStatic(c, w, h, o) {
    const d = o.dark, L = layAlm(w, h), u = L.u, q = rnd(21);
    c.fillStyle = vg(c, 0, L.fl, d ? '#4a3e36' : '#f2e8d2', d ? '#3a3028' : '#e2d2b2'); c.fillRect(0, 0, w, L.fl);
    for (let i = 0; i < 26; i++) ell(c, q() * w, q() * L.fl, (8 + q() * 22) * u, (4 + q() * 8) * u, 'rgba(150,120,80,.06)');
    rect(c, 0, L.fl - 40 * u, w, 40 * u, d ? '#3a2c24' : '#c9b08a');
    // Piso de ladrillo.
    rect(c, 0, L.fl, w, h - L.fl, d ? '#5a2e1e' : '#b0583a'); c.strokeStyle = d ? 'rgba(0,0,0,.3)' : 'rgba(90,40,20,.35)'; c.lineWidth = 1.5 * u; c.beginPath();
    for (let y = L.fl, r = 0; y < h; y += 16 * u, r++) { c.moveTo(0, y); c.lineTo(w, y); for (let x = (r % 2) * 20 * u; x < w; x += 40 * u) { c.moveTo(x, y); c.lineTo(x, y + 16 * u); } } c.stroke();
    // Vigas.
    rect(c, 0, 0, w, L.bm, d ? '#2e1c10' : '#5a3a22'); rect(c, 0, L.bm - 4 * u, w, 4 * u, 'rgba(0,0,0,.3)'); rect(c, 0, 0, w, 2 * u, 'rgba(255,220,180,.2)');
    for (let x = w * .18; x < w; x += w * .32) { rect(c, x, 0, 14 * u, L.fl - 40 * u, d ? 'rgba(46,28,16,.6)' : 'rgba(90,58,34,.35)'); }
    // Ventana con sol del campo.
    const { wx, wy, ww } = L, wh = ww * 1.2; rr(c, wx - 7 * u, wy - 7 * u, ww + 14 * u, wh + 14 * u, 3 * u, d ? '#4a3020' : '#8a5a32');
    c.fillStyle = vg(c, wy, wy + wh, d ? '#0b1430' : '#6fbbe8', d ? '#22305a' : '#f4ecc8'); c.fillRect(wx, wy, ww, wh);
    c.save(); c.beginPath(); c.rect(wx, wy, ww, wh); c.clip();
    if (d) { c.save(); c.translate(wx, wy); stars(c, ww, wh * .5, 10, 4); c.restore(); moon(c, wx + ww * .7, wy + wh * .22, 7 * u, '#13204a'); } else { circ(c, wx + ww * .72, wy + wh * .24, 16 * u, 'rgba(255,240,170,.5)'); circ(c, wx + ww * .72, wy + wh * .24, 10 * u, '#fff2a8'); }
    ridge(c, wx, ww, wy + wh * .66, wh * .16, 7, d ? '#1c2844' : mix('#6a9a5a', '#f4ecc8', .45), wy + wh); ridge(c, wx, ww, wy + wh * .82, wh * .1, 8, d ? '#142034' : '#6a9a3e', wy + wh);
    for (let i = 0; i < 4; i++) { const x = wx + ww * (.12 + i * .1); ell(c, x, wy + wh * .68, 4 * u, 16 * u, d ? '#0e1a24' : '#3f6a2a'); ell(c, x - 1.5 * u, wy + wh * .66, 1.5 * u, 12 * u, 'rgba(255,255,255,.12)'); }
    c.restore(); rect(c, wx + ww / 2 - 2 * u, wy, 4 * u, wh, d ? '#4a3020' : '#8a5a32'); rr(c, wx - 12 * u, wy + wh + 5 * u, ww + 24 * u, 6 * u, 2 * u, d ? '#4a3020' : '#8a5a32');
    // Ristras de ajo y ají colgando de la viga.
    const ristra = (x, len, ajo) => {
      c.strokeStyle = '#c9a86a'; c.lineWidth = 2 * u; c.beginPath(); c.moveTo(x, L.bm); c.lineTo(x, L.bm + len); c.stroke();
      for (let y = L.bm + 8 * u, i = 0; y < L.bm + len; y += (ajo ? 9 : 7) * u, i++) { const s = i % 2 ? 1 : -1;
        if (ajo) { circ(c, x + s * 5 * u, y, 6 * u, d ? '#bdb4a4' : '#f4ecdc'); circ(c, x + s * 5 * u + 2 * u, y + 1 * u, 3.5 * u, 'rgba(120,90,60,.15)'); rect(c, x + s * 5 * u - .5 * u, y - 8 * u, 1 * u, 3 * u, '#a88a5a'); }
        else { ell(c, x + s * 4 * u, y + 3 * u, 3 * u, 8 * u, d ? '#7a1810' : '#c4201a', s * .35); ell(c, x + s * 4 * u - 1 * u, y + 1 * u, 1 * u, 5 * u, 'rgba(255,255,255,.3)', s * .35); } }
    };
    [[.26, 70, 1], [.36, 54, 0], [.64, 62, 0], [.74, 74, 1]].forEach(([f, l, a]) => ristra(w * f, l * u, a));
    // Leña.
    const lx = L.sx - 30 * u; for (let i = 0; i < 6; i++) { const x = lx + (i % 3) * 13 * u - (i > 2 ? 6 * u : 0), y = L.sb - 7 * u - (i > 2 ? 12 * u : 0); circ(c, x, y, 7 * u, '#7a4a24'); circ(c, x - 1 * u, y - 1 * u, 4.5 * u, '#d8a868'); }
    // Cocina a leña.
    const { sx, sw, sh, sb } = L, sy = sb - sh; flatShadow(c, sx + sw / 2 + 6 * u, sb + 2 * u, sw * .55, 7 * u);
    rect(c, sx + sw * .78, 0, 14 * u, sy, d ? '#1a1a1c' : '#2e2e32'); rect(c, sx + sw * .78, 0, 4 * u, sy, 'rgba(255,255,255,.15)'); rect(c, sx + sw * .78 - 2 * u, L.bm + 30 * u, 18 * u, 5 * u, '#444');
    rect(c, sx + 10 * u, sb - 8 * u, 8 * u, 8 * u, '#1a1a1a'); rect(c, sx + sw - 18 * u, sb - 8 * u, 8 * u, 8 * u, '#1a1a1a');
    rr(c, sx, sy, sw, sh - 8 * u, 5 * u, d ? '#141416' : '#26262a'); rect(c, sx + sw * .75, sy, sw * .25, sh - 8 * u, 'rgba(0,0,0,.25)'); rect(c, sx, sy, sw, 4 * u, '#55555c'); rect(c, sx, sy, 3 * u, sh - 8 * u, 'rgba(255,255,255,.12)');
    rect(c, sx + sw * .08, sy + sh * .25, sw * .9, 3 * u, '#b8b8c0');
    rr(c, sx + sw * .12, sy + sh * .38, sw * .3, sh * .38, 3 * u, '#3a3a40'); rr(c, sx + sw * .16, sy + sh * .46, sw * .22, sh * .2, 2 * u, d ? '#8a3a10' : '#6a2a0a');
    rr(c, sx + sw * .52, sy + sh * .38, sw * .34, sh * .38, 3 * u, '#3a3a40'); circ(c, sx + sw * .82, sy + sh * .57, 3 * u, '#c9a040');
    // Ollas.
    const pot = (x, r, col, col2, lid) => { ell(c, x, sy, r * 1.1, r * .2, 'rgba(0,0,0,.3)'); rr(c, x - r, sy - r * 1.1, r * 2, r * 1.1, r * .2, col); rect(c, x + r * .4, sy - r * 1.1, r * .6, r * 1.1, 'rgba(0,0,0,.18)'); rect(c, x - r, sy - r * 1.1, r * .15, r * 1.1, 'rgba(255,255,255,.25)'); ell(c, x, sy - r * 1.1, r, r * .22, col2); if (lid) circ(c, x, sy - r * 1.32, r * .12, '#222'); rect(c, x - r * 1.25, sy - r * .9, r * .25, r * .12, col); rect(c, x + r, sy - r * .9, r * .25, r * .12, col); };
    pot(sx + sw * .24, 22 * u, d ? '#7a8288' : '#b8c0c6', d ? '#9aa2a8' : '#dfe5e8', 1); pot(sx + sw * .58, 17 * u, d ? '#5a2412' : '#9a4422', d ? '#7a3a1e' : '#c26a3e', 0);
    // Radio sobre un piso.
    const rx = L.rx, rb = L.rb, rw = 58 * u, rh = 38 * u; flatShadow(c, rx + rw / 2 + 4 * u, rb, rw * .6, 5 * u);
    rect(c, rx + 8 * u, rb - 30 * u, 4 * u, 30 * u, '#5a3a22'); rect(c, rx + rw - 12 * u, rb - 30 * u, 4 * u, 30 * u, '#5a3a22'); rr(c, rx, rb - 36 * u, rw, 7 * u, 2 * u, '#7a4e2c');
    const ry = rb - 36 * u - rh; rr(c, rx, ry, rw, rh, 8 * u, d ? '#5a3418' : '#8a5428'); rect(c, rx + rw * .74, ry + 4 * u, rw * .22, rh - 8 * u, 'rgba(0,0,0,.18)');
    rr(c, rx + 6 * u, ry + 7 * u, rw * .5, rh - 14 * u, 4 * u, d ? '#c8b088' : '#e8d4a8'); c.strokeStyle = 'rgba(90,60,30,.5)'; c.lineWidth = 1.2 * u; c.beginPath(); for (let i = 1; i < 5; i++) { const y = ry + 7 * u + i * (rh - 14 * u) / 5; c.moveTo(rx + 8 * u, y); c.lineTo(rx + 4 * u + rw * .5, y); } c.stroke();
    circ(c, rx + rw * .74, ry + rh * .35, 5 * u, '#d8c090'); circ(c, rx + rw * .74, ry + rh * .72, 4 * u, '#d8c090'); rect(c, rx + rw * .4, ry - 10 * u, 1.5 * u, 10 * u, '#888');
  },
  paintLive(c, w, h, t, o) {
    const L = layAlm(w, h), u = L.u, wind = o.fx?.wind || 0, k = o.fx?.cueca || 0, sy = L.sb - L.sh;
    rect(c, L.sx + L.sw * .16, sy + L.sh * .46, L.sw * .22, L.sh * .2, `rgba(255,${140 + Math.round(Math.sin(t * 13) * 30)},40,${.35 + Math.sin(t * 9) * .12 + Math.sin(t * 23) * .08})`);
    const st = o.dark ? 'rgba(225,220,210,.3)' : 'rgba(255,255,255,.55)';
    smoke(c, L.sx + L.sw * .24, sy - 30 * u, t, wind, 7, 6 * u, st); smoke(c, L.sx + L.sw * .58, sy - 22 * u, t + .5, wind, 6, 5 * u, st, 1.2);
    const span = w + 120 * u; gallina(c, ((t * 34 * u) % span) - 60 * u, h * .985, 34 * u, t, 1, o.dark ? '#7a4020' : '#b0602a'); gallina(c, w - ((t * 26 * u + span * .45) % span) + 60 * u, h * .965, 30 * u, t + 1.3, -1, o.dark ? '#a8a090' : '#f0e8d8');
    const ry = L.rb - 36 * u - 38 * u, nx = L.rx + 58 * u * .35; c.fillStyle = o.dark ? 'rgba(255,230,160,.8)' : 'rgba(70,40,20,.7)'; c.beginPath();
    for (let i = 0; i < 2 + Math.round(k * 3); i++) { const p = (t * (.4 + k * .4) + i / (2 + k * 3)) % 1, x = nx + Math.sin(t * 3 + i) * 8 * u + wind * p * 30 * u, y = ry - p * 60 * u; c.moveTo(x + 3 * u, y); c.arc(x, y, 3 * u, 0, TAU); c.moveTo(x + 2.5 * u, y); c.lineTo(x + 2.5 * u, y - 10 * u); }
    c.fill(); c.strokeStyle = c.fillStyle; c.lineWidth = 1.2 * u; c.stroke();
    celebrate(c, w, h, t, o, L.bm + 4 * u, h - 6, 64 * u);
  },
};

// =================== El campo: Chiloé ===================
function layCampo(w, h) {
  const u = U(w, h), pt = h > w;
  return { u, pt, H: h * (pt ? .8 : .7), hb: h * (pt ? .875 : .8), sh: h * (pt ? .94 : .9), cwid: cl(w * .1, 64, 130) };
}
const PAL = ['#d84a3a', '#f2c23a', '#4a8ac4', '#6ab04c', '#e07a2a', '#9a5ac0', '#f4efe2', '#2fa8a0'];
function boat(c, x, y, s, t, ph, col, band) {
  const a = Math.sin(t * 1.6 + ph) * .1, b = Math.sin(t * 1.3 + ph) * s * .05; c.save(); c.translate(x, y + b); c.rotate(a);
  ell(c, 0, s * .1, s * .55, s * .06, 'rgba(0,0,0,.18)');
  poly(c, [[-s * .5, -s * .14], [s * .5, -s * .2], [s * .38, s * .08], [-s * .4, s * .08]], col); poly(c, [[-s * .48, -s * .1], [s * .48, -s * .16], [s * .46, -s * .08], [-s * .46, -s * .03]], band);
  poly(c, [[s * .1, -s * .17], [s * .5, -s * .2], [s * .38, s * .08], [s * .15, s * .08]], 'rgba(0,0,0,.15)'); c.restore();
}
const campo = {
  name: 'Chiloé',
  paintStatic(c, w, h, o) {
    const d = o.dark, L = layCampo(w, h), u = L.u, q = rnd(31), sky1 = d ? '#0b1222' : '#93a6b4', sky2 = d ? '#22304a' : '#dde4e6';
    c.fillStyle = vg(c, 0, L.H, sky1, sky2); c.fillRect(0, 0, w, L.H);
    if (d) { moon(c, w * .82, h * .07, 12 * u, mix(sky1, sky2, .15)); }
    for (let i = 0; i < 9; i++) { const x = q() * w, y = q() * h * .18; ell(c, x, y, (50 + q() * 80) * u, (14 + q() * 12) * u, d ? 'rgba(60,70,90,.4)' : 'rgba(245,248,250,.55)'); ell(c, x + 10 * u, y + 6 * u, (40 + q() * 50) * u, 8 * u, d ? 'rgba(10,14,24,.3)' : 'rgba(150,165,178,.3)'); }
    ridge(c, 0, w, L.H - 30 * u, 50 * u, 3, mix(d ? '#1a2a30' : '#5e7a72', sky2, .55), L.H + 2); ridge(c, 0, w, L.H - 4 * u, 34 * u, 4, mix(d ? '#142420' : '#4e7a4a', sky2, .25), L.H + 2);
    // Iglesia de tejuelas sobre la loma (derecha).
    const cw = L.cwid, cx = w - cw - 10 * u, cb = L.H - 6 * u, ch = cw * .75, wall = d ? '#c9b48a' : '#f2d46a', roof = d ? '#3a3440' : '#6a5a66';
    poly(c, [[cx - 6 * u, cb - ch], [cx + cw / 2, cb - ch - cw * .4], [cx + cw + 6 * u, cb - ch]], roof);
    rect(c, cx, cb - ch, cw, ch, wall); rect(c, cx + cw * .7, cb - ch, cw * .3, ch, 'rgba(0,0,0,.18)'); rect(c, cx, cb - ch, 3 * u, ch, 'rgba(255,255,255,.25)');
    c.strokeStyle = 'rgba(120,90,40,.3)'; c.lineWidth = 1 * u; c.beginPath(); for (let y = cb - ch + 6 * u; y < cb; y += 6 * u) for (let x = cx + 3 * u; x < cx + cw; x += 6 * u) { c.moveTo(x + 3 * u, y); c.arc(x, y, 3 * u, 0, P); } c.stroke();
    const tw = cw * .36, tx = cx + cw / 2 - tw / 2; rect(c, tx, cb - ch - cw * .7, tw, cw * .7, wall); rect(c, tx + tw * .65, cb - ch - cw * .7, tw * .35, cw * .7, 'rgba(0,0,0,.18)');
    rect(c, tx + tw * .12, cb - ch - cw * 1.1, tw * .76, cw * .42, wall); rect(c, tx + tw * .58, cb - ch - cw * 1.1, tw * .3, cw * .42, 'rgba(0,0,0,.18)'); rr(c, tx + tw * .3, cb - ch - cw * 1.02, tw * .4, cw * .2, [tw * .2, tw * .2, 0, 0], d ? '#ffd36a' : '#3a4660');
    poly(c, [[tx + tw * .06, cb - ch - cw * 1.1], [tx + tw / 2, cb - ch - cw * 1.62], [tx + tw * .94, cb - ch - cw * 1.1]], roof); poly(c, [[tx + tw / 2, cb - ch - cw * 1.62], [tx + tw * .94, cb - ch - cw * 1.1], [tx + tw / 2, cb - ch - cw * 1.1]], 'rgba(0,0,0,.2)');
    rect(c, tx + tw / 2 - 1 * u, cb - ch - cw * 1.78, 2 * u, cw * .18, '#ddd'); rect(c, tx + tw / 2 - 5 * u, cb - ch - cw * 1.73, 10 * u, 2 * u, '#ddd');
    poly(c, [[cx - 8 * u, cb - ch * .6], [cx + cw / 2, cb - ch * .95], [cx + cw + 8 * u, cb - ch * .6]], roof);
    for (let i = 0; i < 3; i++) { const ax = cx + cw * (.18 + i * .25); rr(c, ax, cb - ch * .5, cw * .14, ch * .5, [cw * .07, cw * .07, 0, 0], d ? '#3a2a1a' : '#8a5a32'); }
    // Agua.
    c.fillStyle = vg(c, L.H, h, d ? '#0e1a28' : '#6c8a92', d ? '#04101a' : '#2c4a56'); c.fillRect(0, L.H, w, h - L.H);
    // Palafitos a los dos lados.
    const lit = [];
    const row = (x0, x1, seed) => { const r = rnd(seed); for (let x = x0; x < x1;) { const hw = (34 + r() * 18) * u, hh = (40 + r() * 22) * u, col = PAL[Math.floor(r() * PAL.length)];
      c.strokeStyle = d ? '#1a140e' : '#4a3a2a'; c.lineWidth = 3 * u; c.beginPath(); for (let k = 0; k < 4; k++) { const sx = x + 3 * u + k * (hw - 6 * u) / 3; c.moveTo(sx, L.hb); c.lineTo(sx, L.hb + 22 * u); } c.stroke();
      rect(c, x - 2 * u, L.hb - 2 * u, hw + 4 * u, 4 * u, d ? '#2a2018' : '#6a5038');
      const qq = rnd(seed * 7 + x | 0); house(c, x, L.hb - 2 * u, hw, hh, d ? mix(col, '#101828', .55) : col, d ? '#2a2630' : '#5a4a50', d, qq);
      c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 1 * u; c.beginPath(); for (let y = L.hb - hh + 5 * u; y < L.hb - 2 * u; y += 5 * u) { c.moveTo(x, y); c.lineTo(x + hw, y); } c.stroke();
      lit.push([x + hw * .3, hw, col]); x += hw + (4 + r() * 8) * u; } };
    row(-10 * u, w * .34, 41); row(w * .64, w - 4 * u, 43);
    // Reflejos en el agua.
    for (const [x, hw, col] of lit) { if (d) { rect(c, x - hw * .12, L.hb + 22 * u, hw * .24, 30 * u, 'rgba(255,211,106,.28)'); rect(c, x + hw * .26, L.hb + 22 * u, hw * .24, 22 * u, 'rgba(255,211,106,.2)'); } else rect(c, x - hw * .3, L.hb + 22 * u, hw * .9, 16 * u, mix(col, '#2c4a56', .6) + '66'); }
    // Orilla con piedras y curanto.
    c.fillStyle = d ? '#1e2418' : '#5a6a3a'; c.beginPath(); c.moveTo(0, L.sh - 10 * u); c.quadraticCurveTo(w * .25, L.sh - 18 * u, w * .44, h); c.lineTo(0, h); c.closePath(); c.fill();
    c.fillStyle = d ? '#2a3020' : '#7a8a4a'; c.beginPath(); c.moveTo(0, L.sh - 10 * u); c.quadraticCurveTo(w * .25, L.sh - 18 * u, w * .44, h); c.lineTo(w * .4, h); c.quadraticCurveTo(w * .22, L.sh - 10 * u, 0, L.sh - 4 * u); c.closePath(); c.fill();
    for (let i = 0; i < 10; i++) { const x = q() * w * .36, y = L.sh + q() * (h - L.sh) * .9, r = (4 + q() * 6) * u; ell(c, x, y, r, r * .7, d ? '#3a3a3e' : '#8a8a8e'); ell(c, x - r * .2, y - r * .2, r * .55, r * .35, d ? '#4e4e54' : '#b4b4b8'); }
    const kx = cl(w * .14, 52, 160), ky = L.sh + 10 * u; flatShadow(c, kx + 6 * u, ky + 8 * u, 46 * u, 8 * u);
    for (let i = 0; i < 9; i++) { const a = P + i * P / 8, x = kx + Math.cos(a) * 40 * u, y = ky + 6 * u + Math.sin(a) * 8 * u; ell(c, x, y, 7 * u, 5 * u, '#6a6a70'); }
    for (const [dx, dy, r, a] of [[-18, -6, 22, -.4], [16, -8, 24, .4], [0, -16, 22, 0]]) { ell(c, kx + dx * u, ky + dy * u, r * u, r * .55 * u, d ? '#1e4a18' : '#3a7a2a', a); ell(c, kx + dx * u - 3 * u, ky + dy * u - 3 * u, r * .7 * u, r * .3 * u, d ? '#2a5e22' : '#5a9e3e', a); c.strokeStyle = d ? '#3a6a2e' : '#8ac066'; c.lineWidth = 1.2 * u; c.beginPath(); c.moveTo(kx + dx * u - Math.cos(a) * r * .8 * u, ky + dy * u - Math.sin(a) * r * .8 * u); c.lineTo(kx + dx * u + Math.cos(a) * r * .8 * u, ky + dy * u + Math.sin(a) * r * .8 * u); c.stroke(); }
  },
  paintLive(c, w, h, t, o) {
    const L = layCampo(w, h), u = L.u, wind = o.fx?.wind || 0, k = o.fx?.cueca || 0, d = o.dark;
    c.strokeStyle = d ? 'rgba(150,180,210,.25)' : 'rgba(255,255,255,.35)'; c.lineWidth = 1.2 * u; c.beginPath();
    for (let i = 0; i < 7; i++) { const y = L.hb + 30 * u + i * (h - L.hb) / 7, x = ((i * 137 + t * 14) % (w + 80)) - 40; c.moveTo(x, y); c.lineTo(x + 30 * u, y); c.moveTo((x + w * .5) % w, y + 4 * u); c.lineTo((x + w * .5) % w + 18 * u, y + 4 * u); }
    c.stroke();
    boat(c, w * .62, L.hb + 40 * u, 64 * u, t, 0, d ? '#5a2a20' : '#c43a2a', '#f4efe2'); boat(c, w * .48, L.hb + 58 * u, 70 * u, t, 1.7, d ? '#1e3050' : '#2a6ab0', '#f2c23a'); boat(c, w - cl(w * .1, 40, 150), L.hb + 46 * u, 60 * u, t, 3.1, d ? '#2a4024' : '#4a8a3a', '#f4efe2');
    smoke(c, cl(w * .14, 52, 160), L.sh - 8 * u, t, wind, 7, 7 * u, d ? 'rgba(200,200,210,.22)' : 'rgba(240,240,240,.55)', .8);
    birds(c, w, h * .03, t, 5, d ? 'rgba(220,225,235,.6)' : 'rgba(70,80,90,.65)', 7 * u, 51, 40 * u);
    rain(c, 0, 0, w, h, t, wind, 70, d ? 'rgba(160,180,210,.35)' : 'rgba(255,255,255,.45)', 61, 16 * u);
    { const x0 = cl(w * .04, 22, 50); celebrate(c, w, h, t, o, 6 * u, h - 6, 60 * u, [x0, x0 + 40 * u]); }
  },
};

// =================== La costa: la caleta ===================
function layCosta(w, h) {
  const u = U(w, h), S = h * (h > w ? .83 : .78);
  const yL = x => h * .26 + Math.pow(cl(x / (w * .4), 0, 1), 1.6) * (S - h * .26) + 2;
  const yR = x => h * .2 + Math.pow(cl((w - x) / (w * .42), 0, 1), 1.6) * (S - h * .2) + 2;
  return { u, S, yL, yR, ax0: w * .84, ay0: S - 4 * u, ax1: w * .955, ay1: yR(w * .955) + 10 * u };
}
function pelican(c, x, y, s, t) {
  const f = Math.sin(t * 3.5) * .5; c.save(); c.translate(x, y);
  poly(c, [[-s * .05, -s * .02], [-s * .4, -s * .1 - f * s * .4], [-s * .62, -s * .02 - f * s * .5], [-s * .1, s * .06]], '#8a7a6a');
  ell(c, 0, 0, s * .32, s * .1, '#b0a494'); ell(c, s * .04, s * .04, s * .24, s * .05, 'rgba(0,0,0,.15)'); circ(c, s * .3, -s * .06, s * .07, '#e8e0d0');
  poly(c, [[s * .34, -s * .08], [s * .72, -s * .02], [s * .36, s * .04]], '#d8a040'); poly(c, [[s * .36, -s * .02], [s * .66, 0], [s * .36, s * .06]], '#c08a30');
  poly(c, [[s * .02, -s * .04], [-s * .3, -s * .12 + f * s * .3], [-s * .54, -s * .06 + f * s * .42], [-s * .06, s * .04]], '#6e6254');
  c.restore();
}
const costa = {
  name: 'La caleta',
  paintStatic(c, w, h, o) {
    const d = o.dark, L = layCosta(w, h), u = L.u, q = rnd(71), sky1 = d ? '#081230' : '#6fbfe8', sky2 = d ? '#1d3364' : '#e2f4fb';
    c.fillStyle = vg(c, 0, L.S, sky1, sky2); c.fillRect(0, 0, w, L.S);
    if (d) { stars(c, w, h * .4, 60, 5); moon(c, w * .5, h * .06, 13 * u, mix(sky1, sky2, .1)); } else { circ(c, w * .5, h * .07, 30 * u, 'rgba(255,250,200,.35)'); circ(c, w * .5, h * .07, 18 * u, '#fff6c0'); }
    ridge(c, 0, w, L.S - h * .2, 60 * u, 12, mix(d ? '#2a3050' : '#8a9a8a', sky2, .6), L.S);
    const far = rnd(73); for (let i = 0; i < 60; i++) { const x = far() * w, y = L.S - h * .2 + far() * h * .2 - 10 * u; rect(c, x, y, 4 * u, 3 * u, d ? (far() < .6 ? 'rgba(255,211,106,.7)' : 'rgba(40,50,80,.5)') : mix(PAL[i % 8], sky2, .55)); }
    // Cerros con casitas.
    const hillCol = d ? '#1e2630' : '#9a9a62';
    for (const [fy, side] of [[L.yL, 0], [L.yR, 1]]) {
      c.fillStyle = hillCol; c.beginPath(); c.moveTo(side ? w : 0, L.S + 2); for (let x = side ? w : 0; side ? x > w * .5 : x < w * .5; x += side ? -6 : 6) c.lineTo(x, fy(x)); c.lineTo(w * .5, L.S + 2); c.closePath(); c.fill();
      const hs = rnd(81 + side); for (let y = L.S - 6 * u; y > h * .14; y -= 17 * u) for (let x = side ? w - 4 * u : 4 * u; side ? x > w * .52 : x < w * .48; x += side ? -21 * u : 21 * u) {
        const hw = (14 + hs() * 6) * u, hh = (11 + hs() * 6) * u, xx = x + (hs() - .5) * 8 * u - (side ? hw : 0); if (y - hh < fy(xx + hw / 2) + 4 * u || y - hh < fy(xx) || y - hh < fy(xx + hw)) continue;
        if (side) { const tt = (y - L.ay0) / (L.ay1 - L.ay0), tx = L.ax0 + (L.ax1 - L.ax0) * tt; if (tt > -.1 && tt < 1.1 && Math.abs(xx + hw / 2 - tx) < 18 * u) continue; }
        const col = PAL[Math.floor(hs() * PAL.length)]; house(c, xx, y, hw, hh, d ? mix(col, '#0e1428', .6) : col, d ? '#2a2430' : (hs() < .5 ? '#8a3a2a' : '#5a5a66'), d, hs);
      }
      c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 2 * u; c.beginPath(); for (let x = side ? w : 0; side ? x > w * .5 : x < w * .5; x += side ? -6 : 6) { const y = fy(x); x === (side ? w : 0) ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
    }
    // Ascensor: riel, estaciones.
    c.strokeStyle = d ? '#3a3a44' : '#5a5a62'; c.lineWidth = 3 * u; c.beginPath(); c.moveTo(L.ax0 - 5 * u, L.ay0); c.lineTo(L.ax1 - 5 * u, L.ay1); c.moveTo(L.ax0 + 5 * u, L.ay0); c.lineTo(L.ax1 + 5 * u, L.ay1); c.stroke();
    c.lineWidth = 1.5 * u; c.beginPath(); for (let i = 0; i <= 14; i++) { const p = i / 14, x = L.ax0 + (L.ax1 - L.ax0) * p, y = L.ay0 + (L.ay1 - L.ay0) * p; c.moveTo(x - 7 * u, y); c.lineTo(x + 7 * u, y); } c.stroke();
    house(c, L.ax1 - 16 * u, L.ay1 + 4 * u, 32 * u, 18 * u, d ? '#4a3a48' : '#e8e0d0', d ? '#2a2430' : '#8a3a2a', d, q); house(c, L.ax0 - 18 * u, L.S, 36 * u, 18 * u, d ? '#4a3a48' : '#e8e0d0', d ? '#2a2430' : '#8a3a2a', d, q);
    // Mar.
    c.fillStyle = vg(c, L.S, h, d ? '#0c1e3a' : '#3fa0d0', d ? '#050c1a' : '#155a8a'); c.fillRect(0, L.S, w, h - L.S);
    if (d) for (let i = 0; i < 40; i++) { const x = q() * w; rect(c, x, L.S + 4 * u + q() * 30 * u, (6 + q() * 14) * u, 1.5 * u, 'rgba(255,211,106,.35)'); }
    // Muelle de madera a la izquierda.
    const mx = 0, my = L.S + (h - L.S) * .45, mw = cl(w * .2, 80, 220);
    c.fillStyle = d ? '#2a1e14' : '#5a3a22'; for (let x = mx + 8 * u; x < mx + mw; x += 22 * u) c.fillRect(x, my, 5 * u, h - my);
    rect(c, mx, my - 6 * u, mw, 8 * u, d ? '#4a3420' : '#9a6a3e'); rect(c, mx, my - 6 * u, mw, 2 * u, 'rgba(255,255,255,.2)'); rect(c, mx, my + 2 * u, mw, 3 * u, 'rgba(0,0,0,.3)');
    for (const x of [mx + mw * .3, mx + mw - 6 * u]) { rect(c, x, my - 18 * u, 5 * u, 14 * u, d ? '#3a2a1a' : '#7a5232'); }
  },
  paintLive(c, w, h, t, o) {
    const L = layCosta(w, h), u = L.u, wind = o.fx?.wind || 0, k = o.fx?.cueca || 0, d = o.dark;
    const p = (Math.sin(t * .35) + 1) / 2, ax = L.ax0 + (L.ax1 - L.ax0) * p, ay = L.ay0 + (L.ay1 - L.ay0) * p, cw = 16 * u, ch = 14 * u;
    rr(c, ax - cw / 2, ay - ch - 2 * u, cw, ch, 2 * u, d ? '#8a3a2a' : '#c4322a'); rect(c, ax - cw / 2 + 3 * u, ay - ch + 2 * u, cw - 6 * u, 5 * u, d ? '#ffd36a' : '#cfe4ee'); rect(c, ax - cw / 2, ay - ch - 4 * u, cw, 3 * u, '#3a3a40');
    for (let i = 0; i < 4; i++) { const y0 = L.S + 8 * u + i * (h - L.S) / 4.2, amp = (2 + i) * u; c.strokeStyle = d ? `rgba(160,190,230,${.18 + i * .05})` : `rgba(255,255,255,${.35 + i * .1})`; c.lineWidth = (1.2 + i * .5) * u; c.beginPath();
      for (let x = 0; x <= w + 12; x += 12) { const y = y0 + Math.sin(x * .03 / u + t * (1.2 + i * .3) + i) * amp; x ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
    const by = L.S + (h - L.S) * .55; boat(c, cl(w * .3, 90, 300), by - 6 * u, 66 * u, t, .5, d ? '#5a2a20' : '#d83a2a', '#ffffff'); boat(c, w * .55, by + 18 * u, 72 * u, t, 2.2, d ? '#4a4020' : '#f2c23a', '#2a6ab0'); boat(c, w - cl(w * .12, 50, 160), by + 4 * u, 62 * u, t, 4, d ? '#1e3050' : '#2a8ad0', '#ffffff');
    const pw = w + 200 * u; pelican(c, ((t * 22 * u) % pw) - 100 * u, h * .09 + Math.sin(t * .7) * 6 * u, 54 * u, t); pelican(c, ((t * 22 * u + pw * .5) % pw) - 100 * u, h * .15 + Math.sin(t * .6 + 1) * 6 * u, 46 * u, t + .7);
    birds(c, w, h * .02, t, 6, d ? 'rgba(230,235,245,.7)' : 'rgba(250,252,255,.95)', 8 * u, 91, 50 * u);
    { const mw = cl(w * .2, 80, 220); celebrate(c, w, h, t, o, 6 * u, L.S + (h - L.S) * .45 - 6 * u, 56 * u, [mw * .25, mw * .7]); }
    if (wind) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5 * u; c.beginPath(); for (let i = 0; i < 6; i++) { const y = h * (.12 + i * .1), x = ((t * 220 * wind + i * 230) % (w + 120) + w + 120) % (w + 120) - 60; c.moveTo(x, y); c.quadraticCurveTo(x + 30 * u * wind, y - 6 * u, x + 60 * u * wind, y); } c.stroke(); }
  },
};

export const SCENES_B = { once, almuerzo, campo, costa };

// =================== Ladrones ===================
export const THIEVES_B = {
  // Gaviota blanca y gris, aleteando. Pico en (s*.45, -s*.05).
  gaviota: (c, s, t) => {
    const f = Math.sin(t * 12);
    c.strokeStyle = '#f2b81e'; c.lineWidth = Math.max(1.5, s * .035); c.lineCap = 'round'; c.beginPath(); c.moveTo(-s * .02, s * .1); c.lineTo(-s * .08, s * .22); c.moveTo(s * .06, s * .1); c.lineTo(s * .02, s * .22); c.stroke();
    const wing = (col, k) => { c.fillStyle = col; c.beginPath(); c.moveTo(s * .12, -s * .06); c.quadraticCurveTo(-s * .05, -s * .08 - f * s * .45 * k, -s * .44, -s * .04 - f * s * .38 * k); c.quadraticCurveTo(-s * .12, s * .03, s * .12, -s * .01); c.fill();
      c.fillStyle = '#1e1e22'; c.beginPath(); c.moveTo(-s * .3, -s * .04 - f * s * .27 * k); c.lineTo(-s * .44, -s * .04 - f * s * .38 * k); c.lineTo(-s * .32, -s * .0 - f * s * .26 * k); c.fill(); };
    wing('#7e8a94', .8);
    poly(c, [[-s * .22, -s * .02], [-s * .46, -s * .06], [-s * .44, s * .05], [-s * .22, s * .05]], '#e6eaee'); poly(c, [[-s * .4, -s * .055], [-s * .46, -s * .06], [-s * .44, s * .05], [-s * .4, s * .045]], '#2a2a2e');
    ell(c, 0, 0, s * .3, s * .12, '#f6f8fa'); ell(c, s * .02, s * .05, s * .24, s * .05, 'rgba(120,140,160,.25)'); ell(c, -s * .04, -s * .07, s * .18, s * .03, 'rgba(255,255,255,.9)');
    circ(c, s * .3, -s * .08, s * .1, '#fbfcfd'); circ(c, s * .33, -s * .1, Math.max(1, s * .018), '#1a1a1a');
    poly(c, [[s * .37, -s * .1], [s * .5, -s * .065], [s * .37, -s * .035]], '#f2b81e'); circ(c, s * .45, -s * .06, Math.max(.8, s * .012), '#d8301e');
    wing('#9aa6b0', 1);
  },
  // Zorro chilote: gris oscuro con patas rojizas, caminando. Hocico en (s*.45, -s*.05).
  zorro: (c, s, t) => {
    const ph = t * 9, a = Math.sin(ph) * .45, b = -a, bob = Math.abs(Math.sin(ph)) * s * .015;
    const leg = (x, ang, col) => { c.save(); c.translate(x, s * .05 - bob); c.rotate(ang); rr(c, -s * .03, 0, s * .06, s * .19, s * .03, col); ell(c, s * .015, s * .19, s * .04, s * .02, '#2a1a12'); c.restore(); };
    leg(-s * .2, b, '#7a3a1e'); leg(s * .13, a, '#7a3a1e');
    c.save(); c.translate(0, -bob);
    c.save(); c.translate(-s * .26, -s * .02); c.rotate(-.25 + Math.sin(ph * .5) * .12); ell(c, -s * .13, 0, s * .17, s * .07, '#3c3c44'); ell(c, -s * .26, 0, s * .06, s * .05, '#1e1e22'); c.restore();
    ell(c, 0, 0, s * .27, s * .11, '#4a4a54'); ell(c, s * .02, s * .05, s * .22, s * .05, 'rgba(0,0,0,.22)'); ell(c, -s * .04, -s * .07, s * .18, s * .03, 'rgba(255,255,255,.14)'); ell(c, s * .12, s * .04, s * .1, s * .05, '#8a5a3e');
    poly(c, [[s * .24, -s * .14], [s * .24, -s * .27], [s * .31, -s * .16]], '#3a3a42'); poly(c, [[s * .3, -s * .15], [s * .33, -s * .27], [s * .37, -s * .14]], '#3a3a42');
    ell(c, s * .3, -s * .08, s * .1, s * .08, '#55555f'); poly(c, [[s * .33, -s * .13], [s * .47, -s * .06], [s * .33, -s * .01]], '#55555f'); poly(c, [[s * .36, -s * .04], [s * .47, -s * .055], [s * .34, -s * .01]], '#9a6a4e');
    circ(c, s * .47, -s * .06, Math.max(1, s * .02), '#121212'); circ(c, s * .33, -s * .1, Math.max(1, s * .016), '#f2d060'); ell(c, s * .26, -s * .04, s * .04, s * .025, '#9a5a3a');
    c.restore();
    leg(-s * .16, a, '#a8552e'); leg(s * .18, b, '#a8552e');
  },
};
