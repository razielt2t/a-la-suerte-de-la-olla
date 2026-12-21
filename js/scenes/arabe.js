// Escenario de fondo: el mercado árabe de noche (zoco).
// Arcada con azulejos arriba, faroles (fanoos) que brillan y se mecen, luna creciente,
// ciudad de cúpulas al fondo, piso de azulejos y puestos de especias con montoncitos de colores.
// Misma forma que los escenarios de js/scenesA.js: paintStatic(c, w, h, o) una vez; paintLive(c, w, h, t, o) solo lo que se mueve.
// El centro lo tapa el juego: el interés va arriba, abajo y en los bordes. Se dibuja en baja resolución y oscurecido: formas grandes y luces cálidas.
const PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const seeded = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const vgrad = (c, y0, y1, a, b) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
const box = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const ell = (c, col, x, y, rx, ry, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };
const rbox = (c, col, x, y, w, h, k) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, k); c.fill(); };
const poly = (c, col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill(); };
const line = (c, col, lw, pts) => { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); };
const shadow = (c, x, y, rx) => ell(c, 'rgba(0,0,0,.25)', x, y, rx, rx * .2);
const halo = (c, x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
const memo = f => { let k, v; return (w, h) => { const q = w + 'x' + h; if (q !== k) { k = q; v = f(w, h); } return v; }; };
function stars(c, w, y0, y1, n, seed, col = '#fff') { const R = seeded(seed); c.fillStyle = col; c.beginPath(); for (let i = 0; i < n; i++) { const x = R() * w, y = y0 + R() * (y1 - y0), r = .6 + R() * 1.4; c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fill(); }
function puffs(c, x, y, S, t, wind, col, n = 5, rise = 70, spd = .4) {
  c.fillStyle = col; c.beginPath();
  for (let i = 0; i < n; i++) { const l = (t * spd + i / n) % 1, px = x + wind * l * 60 * S + Math.sin(t * 1.3 + i * 2) * 4 * S * l, py = y - l * rise * S, r = (3 + l * 9) * S; c.moveTo(px + r, py); c.arc(px, py, r, 0, TAU); }
  c.fill();
}
// luna creciente recortada (sin depender del color del cielo)
function crescent(c, x, y, r, col) {
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.moveTo(x + r * .42 + r * .86, y - r * .22); c.arc(x + r * .42, y - r * .22, r * .86, 0, TAU);
  c.fillStyle = col; c.fill('evenodd'); c.restore();
}
// borde inferior de la arcada: arcos apuntados entre cada punta (de derecha a izquierda)
function archEdge(c, g, w) {
  const { aw, yc, yp } = g, n = Math.round(w / aw);
  c.lineTo(w, yc);
  for (let i = n; i > 0; i--) { const x1 = i * aw, x0 = x1 - aw, mid = x0 + aw / 2, dh = yc - yp;
    c.bezierCurveTo(x1, yc - dh * .7, mid + aw * .22, yp + dh * .1, mid, yp); c.bezierCurveTo(mid - aw * .22, yp + dh * .1, x0, yc - dh * .7, x0, yc); }
}
// farol árabe (fanoos): cuelga de (x, y) con una cadena de largo L, girado a
function lantern(c, x, y, L, a, s, col, gl) {
  c.save(); c.translate(x, y); c.rotate(a);
  line(c, '#2a1e10', 1.8 * s, [[0, 0], [0, L]]);
  c.translate(0, L);
  c.globalAlpha = gl; ell(c, col, 0, 19 * s, 26 * s, 26 * s); c.globalAlpha = 1;
  c.fillStyle = '#c8962e'; c.beginPath(); c.ellipse(0, 6 * s, 10 * s, 7 * s, 0, PI, 0); c.fill(); ell(c, '#e8b84a', 0, -2 * s, 2.4 * s, 2.4 * s);
  const body = [[-9 * s, 6 * s], [9 * s, 6 * s], [12.5 * s, 18 * s], [8.5 * s, 30 * s], [-8.5 * s, 30 * s], [-12.5 * s, 18 * s]];
  poly(c, col, body);
  c.globalAlpha = .75; poly(c, '#fff6cf', [[-4 * s, 9 * s], [4 * s, 9 * s], [6 * s, 18 * s], [3.5 * s, 27 * s], [-3.5 * s, 27 * s], [-6 * s, 18 * s]]); c.globalAlpha = 1;
  c.strokeStyle = '#5a3e12'; c.lineWidth = 1.6 * s; c.lineJoin = 'round'; c.beginPath(); body.forEach(([px, py]) => c.lineTo(px, py)); c.closePath();
  c.moveTo(0, 6 * s); c.lineTo(0, 30 * s); c.moveTo(-12.5 * s, 18 * s); c.lineTo(12.5 * s, 18 * s); c.stroke();
  poly(c, '#c8962e', [[-8.5 * s, 30 * s], [8.5 * s, 30 * s], [0, 40 * s]]); ell(c, '#e8b84a', 0, 41 * s, 2 * s, 2 * s);
  c.restore();
}
const GLASS = ['#ffcf4a', '#ff8a3a', '#ff5a5a', '#5ad8a0', '#ffb84a', '#6ab8ff'];
const SPICE = [['#e8402a', '#f2b21a', '#7a9a2a'], ['#c8641e', '#a8203a', '#f2b21a']];

const geo = memo((w, h) => {
  const S = clamp(h / 800, .8, 1.3), gy = h * .85, mob = w / h < .8, g = { S, gy, mob };
  const n = Math.max(2, Math.round(w / (150 * S)));
  g.aw = w / n; g.yc = clamp(h * .14, 80 * S, 130 * S); g.yp = g.yc * .42; g.colW = clamp(w * .035, 14 * S, 30 * S);
  g.lamps = []; for (let i = 1; i < n; i++) g.lamps.push({ x: i * g.aw, y: g.yc + 4 * S, L: (22 + (i % 2) * 34) * S, s: S * 1.1, col: GLASS[i % GLASS.length], ph: i * 1.7 });
  g.moon = { x: w - g.aw * .5, y: g.yc + 42 * S, r: 22 * S };
  g.st = { w: clamp(w * .26, 96 * S, 240 * S), y: gy + (h - gy) * .3 };
  g.ya = g.st.y - 140 * S;
  for (const sd of [-1, 1]) { const u = g.st.w * .5; g.lamps.push({ x: sd < 0 ? u : w - u, y: g.ya + 18 * S, L: 12 * S, s: S * .85, col: GLASS[sd < 0 ? 0 : 4], ph: sd * 2.3 }); }
  g.pot = { x: w - g.st.w * .8, y: g.st.y }; g.spout = [g.pot.x - 28 * S * 1.1, g.pot.y - 44 * S * 1.1];
  const R = seeded(23); g.tw = []; for (let i = 0; i < 10; i++) g.tw.push({ x: R() * w, y: g.yc * .7 + R() * (h * .42 - g.yc * .7), p: R() * 6 });
  return g;
});
const X = (w, sd, u) => sd < 0 ? u : w - u;
// puesto de especias en un costado (sd = -1 izquierda, 1 derecha)
function stall(c, g, w, h, sd, d) {
  const { S } = g, sw = g.st.w, sy = g.st.y, ya = g.ya, R = seeded(sd < 0 ? 41 : 43);
  // toldo a rayas con borde festoneado
  const aw = sw + 16 * S, drop = 34 * S, nst = Math.max(4, Math.round(aw / (18 * S)));
  for (let i = 0; i < nst; i++) { const u0 = i * aw / nst, u1 = (i + 1) * aw / nst, y0 = ya + drop * u0 / aw, y1 = ya + drop * u1 / aw;
    poly(c, i % 2 ? (d ? '#d8c08a' : '#f2d8a0') : (d ? '#9a2222' : '#b82a2a'), [[X(w, sd, u0), y0 - 14 * S], [X(w, sd, u1), y1 - 14 * S], [X(w, sd, u1), y1 + 12 * S], [X(w, sd, u0), y0 + 12 * S]]); }
  c.fillStyle = d ? '#9a2222' : '#b82a2a'; c.beginPath(); for (let i = 0; i < nst; i++) { const u = (i + .5) * aw / nst, y = ya + drop * u / aw + 12 * S, r = aw / nst / 2; c.moveTo(X(w, sd, u) + r, y); c.arc(X(w, sd, u), y, r, 0, PI); } c.fill();
  box(c, 'rgba(0,0,0,.25)', sd < 0 ? 0 : w - aw, ya - 16 * S, aw, 4 * S);
  // poste
  const px = X(w, sd, sw - 4 * S); box(c, '#3a2412', px - 3 * S, ya + drop, 6 * S, sy - ya - drop);
  // costales de fondo
  for (let i = 0; i < 2; i++) { const u = sw * (.25 + i * .45), x = X(w, sd, u); rbox(c, d ? '#7a6248' : '#9a7a52', x - 20 * S, sy - 62 * S, 40 * S, 50 * S, 14 * S); ell(c, d ? '#c8a050' : '#e8c060', x, sy - 60 * S, 15 * S, 5 * S); }
  // mostrador
  rbox(c, d ? '#4a2a14' : '#6a3a1e', sd < 0 ? -10 * S : w - sw, sy, sw + 10 * S, h - sy + 10 * S, 6 * S);
  box(c, d ? '#6a4020' : '#8a5a2e', sd < 0 ? 0 : w - sw, sy, sw, 7 * S);
  c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); for (let y = sy + 20 * S; y < h; y += 18 * S) c.rect(sd < 0 ? 0 : w - sw, y, sw, 2 * S); c.fill();
  // azulejos en el frente del mostrador
  c.fillStyle = d ? '#1e5a6a' : '#2a8a9a'; c.beginPath(); for (let u = 12 * S; u < sw - 8 * S; u += 22 * S) { const x = X(w, sd, u), y = sy + 26 * S; c.moveTo(x, y - 7 * S); c.lineTo(x + 7 * S, y); c.lineTo(x, y + 7 * S); c.lineTo(x - 7 * S, y); c.closePath(); } c.fill();
  // canastos con cerros de especias
  const cols = SPICE[sd < 0 ? 0 : 1], nb = sd < 0 ? 3 : 2, mr = Math.min(sw * .14, 24 * S);
  for (let i = 0; i < nb; i++) {
    const x = X(w, sd, sw * (.2 + i * .3)), top = sy - mr * (2.1 + R() * .5);
    shadow(c, x + 4 * S, sy, mr * 1.3);
    rbox(c, '#8a5a2a', x - mr * 1.15, sy - mr * .55, mr * 2.3, mr * .6, 3 * S);
    c.fillStyle = cols[i]; c.beginPath(); c.moveTo(x - mr, sy - mr * .5); c.quadraticCurveTo(x - mr * .25, top - mr * .2, x, top); c.quadraticCurveTo(x + mr * .25, top - mr * .2, x + mr, sy - mr * .5); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.moveTo(x, top); c.quadraticCurveTo(x + mr * .25, top - mr * .2, x + mr, sy - mr * .5); c.lineTo(x + mr * .2, sy - mr * .5); c.closePath(); c.fill();
    ell(c, 'rgba(255,255,255,.35)', x - mr * .3, sy - mr * 1.2, mr * .14, mr * .3, .3);
    ell(c, '#c8945a', x, sy - mr * .55, mr * 1.15, mr * .25);
  }
  // tetera de bronce (dallah) en el puesto de la derecha
  if (sd > 0) {
    const { x, y } = g.pot, k = S * 1.1;
    shadow(c, x + 4 * k, y, 18 * k);
    poly(c, '#b8861e', [[x - 9 * k, y], [x + 9 * k, y], [x + 12 * k, y - 4 * k], [x - 12 * k, y - 4 * k]]);
    ell(c, '#d8a83a', x, y - 16 * k, 14 * k, 13 * k); ell(c, 'rgba(0,0,0,.2)', x + 6 * k, y - 14 * k, 7 * k, 11 * k); ell(c, 'rgba(255,240,180,.6)', x - 6 * k, y - 20 * k, 3 * k, 5 * k);
    poly(c, '#c8962e', [[x - 6 * k, y - 27 * k], [x + 6 * k, y - 27 * k], [x + 4 * k, y - 38 * k], [x - 4 * k, y - 38 * k]]);
    poly(c, '#e8b84a', [[x - 7 * k, y - 38 * k], [x + 7 * k, y - 38 * k], [x, y - 50 * k]]);
    line(c, '#b8861e', 4 * k, [[x - 12 * k, y - 18 * k], [x - 22 * k, y - 30 * k], [x - 28 * k, y - 42 * k]]);
    line(c, '#8a6420', 2.5 * k, [[x + 10 * k, y - 30 * k], [x + 20 * k, y - 26 * k], [x + 16 * k, y - 10 * k]]);
  }
}

export const arabe = {
  name: 'El mercado árabe',
  paintStatic(c, w, h, o) {
    const g = geo(w, h), { S, gy, yc, colW } = g, d = o.dark, R = seeded(17);
    // cielo nocturno
    box(c, vgrad(c, 0, gy, d ? '#060824' : '#0e1648', d ? '#2a1640' : '#5a2a5e'), 0, 0, w, h);
    stars(c, w, yc * .6, h * .45, 80, 9, 'rgba(255,255,240,.85)');
    const m = g.moon; halo(c, m.x, m.y, m.r * 3.4, 'rgba(255,236,180,.28)'); crescent(c, m.x, m.y, m.r, '#fff1c4');
    // ciudad de cúpulas y alminares al fondo
    const hb = h * .52, city = d ? '#120c2c' : '#1c143c';
    c.fillStyle = city; c.beginPath(); c.rect(0, hb, w, gy - hb);
    const win = [];
    for (let x = -10 * S; x < w + 20 * S;) { const bw = (34 + R() * 44) * S, bh = (16 + R() * 46) * S, top = hb - bh; c.rect(x, top, bw, bh + 1);
      if (R() < .5) { const r = bw * .36; c.moveTo(x + bw / 2 + r, top); c.ellipse(x + bw / 2, top, r, r * 1.05, 0, PI, 0); c.rect(x + bw / 2 - 1.5 * S, top - r * 1.05 - 8 * S, 3 * S, 9 * S); }
      if (R() < .22) { const mx = x + bw * .8, mh = (70 + R() * 40) * S; c.rect(mx - 5 * S, top - mh, 10 * S, mh); c.rect(mx - 8 * S, top - mh * .7, 16 * S, 4 * S); c.moveTo(mx + 6 * S, top - mh); c.ellipse(mx, top - mh, 6 * S, 8 * S, 0, PI, 0); }
      for (let j = 0; j < 3; j++) if (R() < .45) win.push([x + bw * (.2 + R() * .6), top + bh * (.25 + R() * .5)]);
      x += bw + R() * 8 * S; }
    c.fill();
    c.fillStyle = 'rgba(255,200,110,.75)'; c.beginPath(); win.forEach(([x, y]) => { c.moveTo(x - 2 * S, y - 3 * S); c.roundRect(x - 2 * S, y - 3 * S, 4 * S, 6 * S, 2 * S); }); c.fill();
    // calle del mercado lejana: toldos oscuros con luz cálida debajo
    const sy2 = h * .7; box(c, d ? '#1a1024' : '#24162e', 0, sy2, w, gy - sy2);
    for (let x = -20 * S, i = 0; x < w; x += 70 * S, i++) { halo(c, x + 30 * S, sy2 + 14 * S, 40 * S, 'rgba(255,170,70,.35)');
      poly(c, ['#5a1e22', '#1e4a50', '#5a4a1a'][i % 3], [[x, sy2 + 4 * S], [x + 60 * S, sy2 + 4 * S], [x + 54 * S, sy2 - 14 * S], [x + 6 * S, sy2 - 14 * S]]); }
    // piso de azulejos
    box(c, vgrad(c, gy, h, d ? '#3a2630' : '#4a3038', d ? '#1a1018' : '#24161e'), 0, gy, w, h - gy);
    const ts = 26 * S; for (let k = 0; k < 2; k++) { c.fillStyle = k ? (d ? 'rgba(200,160,80,.22)' : 'rgba(220,180,90,.3)') : (d ? 'rgba(40,120,140,.35)' : 'rgba(50,150,170,.45)'); c.beginPath();
      for (let r = 0, y = gy + ts * .5; y < h + ts; y += ts * .5, r++) for (let x = (r % 2) * ts * .5; x < w + ts; x += ts) { if (((x / ts | 0) + r) % 2 !== k) continue; c.moveTo(x, y - ts * .25); c.lineTo(x + ts * .5, y); c.lineTo(x, y + ts * .25); c.lineTo(x - ts * .5, y); c.closePath(); }
      c.fill(); }
    box(c, d ? '#b8862e' : '#d8a040', 0, gy, w, 3 * S);
    // columnas de los costados
    for (const sd of [-1, 1]) { const x0 = sd < 0 ? 0 : w - colW;
      box(c, d ? '#5a2e22' : '#7a3e2a', x0, yc - 4 * S, colW, gy - yc + 4 * S); box(c, 'rgba(255,220,170,.18)', x0 + (sd < 0 ? colW - 4 * S : 0), yc, 4 * S, gy - yc);
      box(c, '#c8962e', x0 - 3 * S, yc, colW + 6 * S, 7 * S);
      for (let y = gy - 70 * S, i = 0; y < gy; y += 10 * S, i++) for (let j = 0; j < 2; j++) box(c, (i + j) % 2 ? '#f2e2b0' : '#2a8a9a', x0 + j * colW / 2, y, colW / 2, 10 * S); }
    // arcada superior con arcos apuntados
    c.fillStyle = d ? '#5a2e22' : '#7a3e2a'; c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); archEdge(c, g, w); c.lineTo(0, 0); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(w, g.yc); archEdge(c, g, w); c.strokeStyle = d ? '#1e5a6a' : '#2a8a9a'; c.lineWidth = 9 * S; c.stroke(); c.strokeStyle = '#d8a040'; c.lineWidth = 3 * S; c.stroke();
    // friso de azulejos (zellige)
    const fy = 8 * S, fh = 26 * S; box(c, d ? '#164a58' : '#1e5a6a', 0, fy, w, fh); box(c, '#d8a040', 0, fy - 2 * S, w, 3 * S); box(c, '#d8a040', 0, fy + fh - 1 * S, w, 3 * S);
    c.fillStyle = '#f2e2b0'; c.beginPath(); for (let x = 0; x < w + 26 * S; x += 26 * S) { const cy = fy + fh / 2; c.moveTo(x, cy - 10 * S); c.lineTo(x + 10 * S, cy); c.lineTo(x, cy + 10 * S); c.lineTo(x - 10 * S, cy); c.closePath(); } c.fill();
    c.fillStyle = '#c83a2a'; c.beginPath(); for (let x = 0; x < w + 26 * S; x += 26 * S) { const cy = fy + fh / 2; c.moveTo(x + 4 * S, cy); c.arc(x, cy, 4 * S, 0, TAU); } c.fill();
    c.fillStyle = '#f2c040'; c.beginPath(); for (let x = 13 * S; x < w + 26 * S; x += 26 * S) { const cy = fy + fh / 2; c.moveTo(x + 3 * S, cy); c.arc(x, cy, 3 * S, 0, TAU); } c.fill();
    // remates colgantes en cada punta
    g.lamps.slice(0, Math.max(0, g.lamps.length - 2)).forEach(L => poly(c, '#d8a040', [[L.x - 6 * S, yc - 2 * S], [L.x + 6 * S, yc - 2 * S], [L.x, yc + 8 * S]]));
    // luz de los faroles sobre los muros
    g.lamps.forEach(L => halo(c, L.x, L.y + L.L + 20 * L.s, 90 * S, 'rgba(255,180,80,.26)'));
    // puestos de especias
    stall(c, g, w, h, -1, d); stall(c, g, w, h, 1, d);
  },
  paintLive(c, w, h, t, o) {
    const g = geo(w, h), { S } = g, fx = o.fx || {}, k = fx.cueca || 0, wind = fx.wind || 0;
    // estrellas que titilan
    c.fillStyle = '#fff8e0'; c.beginPath(); g.tw.forEach(s => { const r = (1 + Math.max(0, Math.sin(t * 2.2 + s.p)) * 1.6) * S; c.moveTo(s.x + r, s.y); c.arc(s.x, s.y, r, 0, TAU); }); c.fill();
    // vapor de la tetera
    puffs(c, g.spout[0], g.spout[1], S, t, wind, 'rgba(255,255,255,.3)');
    // faroles que se mecen y parpadean
    g.lamps.forEach(L => { const a = Math.sin(t * (1.1 + k * 2.5) + L.ph) * (.07 + k * .12) + wind * .4, gl = .22 + .06 * Math.sin(t * 7.3 + L.ph) + .04 * Math.sin(t * 13 + L.ph * 2);
      lantern(c, L.x, L.y, L.L, a, L.s, L.col, gl); });
  },
};
