// Escenario del barrio chino de noche: puerta paifang con techo curvo, faroles rojos que se mecen,
// puesto de comida con vapor y un letrero vertical de neón con dibujos (sin letras).
// Misma forma que los de js/scenesA.js: paintStatic(c, w, h, o) una vez (queda en caché), paintLive(c, w, h, t, o) cada cuadro.
// o = { dark, season, fx: {cueca, wind, quake} }. El centro lo tapa el juego: el interés va arriba, abajo y en los bordes.
const PI = Math.PI, TAU = PI * 2;
const seeded = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const vgrad = (c, y0, y1, a, b) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
const box = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const ell = (c, col, x, y, rx, ry, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };
const rbox = (c, col, x, y, w, h, k) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, k); c.fill(); };
const line = (c, col, lw, pts) => { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); };
const shadow = (c, x, y, rx) => ell(c, 'rgba(0,0,0,.25)', x, y, rx, rx * .2);
const halo = (c, x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
const memo = f => { let k, v; return (w, h) => { const q = w + 'x' + h; if (q !== k) { k = q; v = f(w, h); } return v; }; };
const base = (w, h) => ({ S: clamp(h / 800, .8, 1.3), gy: h * .85, mob: w / h < .8 });
function stars(c, w, h, n, seed, col = '#fff') { const R = seeded(seed); c.fillStyle = col; c.beginPath(); for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, r = .6 + R() * 1.2; c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fill(); }
// Bocanadas de vapor (un solo fill).
function puffs(c, x, y, S, t, wind, col, n = 6, rise = 130, spd = .45) {
  c.fillStyle = col; c.beginPath();
  for (let i = 0; i < n; i++) { const l = (t * spd + i / n) % 1, px = x + wind * l * 90 * S + Math.sin(t * 1.3 + i * 2) * 5 * S * l, py = y - l * rise * S, r = (5 + l * 15) * S; c.moveTo(px + r, py); c.arc(px, py, r, 0, TAU); }
  c.fill();
}
// Techo chino: alero curvo con las puntas levantadas, tejas, cumbrera y canto dorado. y = línea del alero, th = grosor.
function roof(c, x0, x1, y, th, col, ridge, trim) {
  const L = x1 - x0, ov = th * 1.1, top = y - th * 1.5;
  const eave = () => { c.moveTo(x0 - ov, y - th * .8); c.quadraticCurveTo(x0 + L * .06, y + th * .2, x0 + L * .18, y); c.lineTo(x1 - L * .18, y); c.quadraticCurveTo(x1 - L * .06, y + th * .2, x1 + ov, y - th * .8); };
  c.fillStyle = col; c.beginPath(); eave(); c.lineTo(x1 - L * .06, top); c.lineTo(x0 + L * .06, top); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = Math.max(1, th * .14); c.beginPath(); for (let x = x0 + L * .1; x < x1 - L * .1; x += th * .9) { c.moveTo(x, top + 2); c.lineTo(x, y - 1); } c.stroke();
  box(c, ridge, x0 + L * .04, top - th * .3, L * .92, th * .4); ell(c, ridge, x0 + L * .04, top - th * .32, th * .3, th * .5, -.4); ell(c, ridge, x1 - L * .04, top - th * .32, th * .3, th * .5, .4);
  c.strokeStyle = trim; c.lineWidth = Math.max(1.5, th * .18); c.lineCap = 'round'; c.beginPath(); eave(); c.stroke();
}

// ================= BARRIO CHINO: noche de faroles =================
const chinaGeo = memo((w, h) => {
  const g = base(w, h), { S, gy } = g;
  g.gw = Math.min(w - 12 * S, 820 * S); g.gx0 = (w - g.gw) / 2; g.gx1 = g.gx0 + g.gw;
  g.pw = 24 * S; g.px = [g.gx0 + g.pw / 2 + 4 * S, g.gx1 - g.pw / 2 - 4 * S];
  g.ry = 84 * S;
  g.fy = gy + (h - gy) * .62;
  const xa = g.px[0], xb = g.px[1], R = seeded(97);
  g.cords = [[g.ry + 40 * S, 24 * S], [g.ry + 100 * S, 38 * S]];
  g.cy = (x, k) => { const u = clamp((x - xa) / (xb - xa), 0, 1), [y0, s] = g.cords[k]; return y0 + s * 4 * u * (1 - u); };
  g.lan = []; g.cords.forEach((_, k) => { const step = (g.mob ? 60 : 84) * S; for (let x = xa + step * (k ? .55 : .9); x < xb - step * .4; x += step) g.lan.push({ x, y: g.cy(x, k), r: (k ? 14 : 17) * S, sl: (k ? 8 : 12) * S, p: R() * 6 }); });
  g.stall = { x: g.mob ? g.px[0] + g.pw / 2 + 64 * S : clamp(w * .1, 80 * S, Math.max(80 * S, g.px[0] - 76 * S)), y: g.fy, w: (g.mob ? 116 : 128) * S };
  const sw = 34 * S; g.sign = { w: sw, x: g.px[1] - g.pw / 2 - 8 * S - sw / 2, y0: h * .36, h: clamp(h * .28, 140 * S, 240 * S) };
  g.pag = { x: g.mob ? w * .78 : w - clamp(w * .12, 90 * S, 200 * S), y: gy - h * .1 };
  return g;
});
// faroles (en vivo): posición de cada uno según el vaivén
function lanterns(c, g, t, k, wind) {
  const S = g.S, L = g.lan.map(l => { const a = Math.sin(t * (1.4 + k * 2) + l.p) * (.08 + k * .12) + wind * .4, ux = Math.sin(a), uy = Math.cos(a), d = l.sl + l.r * .8; return { ...l, a, ux, uy, cx: l.x + ux * d, cy: l.y + uy * d }; });
  const glow = .2 + Math.sin(t * 2.3) * .04;
  c.globalAlpha = glow; c.fillStyle = '#ff6a2a'; c.beginPath(); L.forEach(l => { c.moveTo(l.cx + l.r * 2.6, l.cy); c.arc(l.cx, l.cy, l.r * 2.6, 0, TAU); }); c.fill();
  c.globalAlpha = glow * 1.4; c.fillStyle = '#ffa050'; c.beginPath(); L.forEach(l => { c.moveTo(l.cx + l.r * 1.5, l.cy); c.arc(l.cx, l.cy, l.r * 1.5, 0, TAU); }); c.fill(); c.globalAlpha = 1;
  c.strokeStyle = '#1a0a0a'; c.lineWidth = 1.5 * S; c.beginPath(); L.forEach(l => { c.moveTo(l.x, l.y); c.lineTo(l.cx - l.ux * l.r * .8, l.cy - l.uy * l.r * .8); }); c.stroke();
  c.fillStyle = '#e0262a'; c.beginPath(); L.forEach(l => { c.moveTo(l.cx + l.r, l.cy); c.ellipse(l.cx, l.cy, l.r, l.r * .82, -l.a, 0, TAU); }); c.fill();
  c.globalAlpha = .75; c.fillStyle = '#ff9a4a'; c.beginPath(); L.forEach(l => { c.moveTo(l.cx + l.r * .5, l.cy); c.ellipse(l.cx, l.cy, l.r * .5, l.r * .7, -l.a, 0, TAU); }); c.fill(); c.globalAlpha = 1;
  c.strokeStyle = 'rgba(110,8,10,.7)'; c.lineWidth = 1.4 * S; c.beginPath(); L.forEach(l => { c.moveTo(l.cx + l.r * .55, l.cy); c.ellipse(l.cx, l.cy, l.r * .55, l.r * .82, -l.a, 0, TAU); }); c.stroke();
  c.fillStyle = '#f2b81a'; c.beginPath(); L.forEach(l => { for (const sd of [-1, 1]) { const x = l.cx + sd * l.ux * l.r * .8, y = l.cy + sd * l.uy * l.r * .8; c.moveTo(x + l.r * .45, y); c.ellipse(x, y, l.r * .45, l.r * .16, -l.a, 0, TAU); } }); c.fill();
  c.strokeStyle = '#f2b81a'; c.lineWidth = 2.2 * S; c.lineCap = 'round'; c.beginPath(); L.forEach(l => { const x = l.cx + l.ux * l.r * .9, y = l.cy + l.uy * l.r * .9; c.moveTo(x, y); c.lineTo(x + l.ux * l.r * .9 - wind * 3 * S, y + l.uy * l.r * .9); }); c.stroke();
}
// letrero vertical de neón: tazón con palitos, dumpling y tetera
function neon(c, g, t, on) {
  const S = g.S, { x, y0, h, w } = g.sign, ys = [y0 + h * .2, y0 + h * .5, y0 + h * .8], u = w * .3;
  const draw = (col, lw, a) => {
    c.globalAlpha = a; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = lw;
    c.strokeStyle = '#ff3a5a'; c.beginPath(); c.roundRect(x - w / 2 + 3 * S, y0 + 3 * S, w - 6 * S, h - 6 * S, 5 * S); c.stroke();
    c.strokeStyle = col[0]; c.beginPath(); c.arc(x, ys[0], u, 0, PI); c.closePath(); c.moveTo(x - u * .2, ys[0] - u * .1); c.lineTo(x + u * .5, ys[0] - u * 1.3); c.moveTo(x + u * .1, ys[0] - u * .1); c.lineTo(x + u * .9, ys[0] - u * 1.1); c.stroke();
    c.strokeStyle = col[1]; c.beginPath(); c.arc(x, ys[1] + u * .4, u * 1.05, PI, TAU); c.closePath(); for (let i = -1; i <= 1; i++) { c.moveTo(x + i * u * .45, ys[1] - u * .55); c.lineTo(x + i * u * .35, ys[1] - u * .15); } c.stroke();
    c.strokeStyle = col[2]; c.beginPath(); c.arc(x, ys[2], u * .8, 0, TAU); c.moveTo(x + u * .8, ys[2]); c.lineTo(x + u * 1.3, ys[2] - u * .6); c.moveTo(x - u * .78, ys[2] - u * .3); c.arc(x - u * .9, ys[2], u * .35, -PI / 2, PI / 2, true); c.moveTo(x - u * .3, ys[2] - u * .95); c.lineTo(x + u * .3, ys[2] - u * .95); c.stroke();
  };
  const cols = on ? ['#5af0ff', '#ff6ad8', '#ffe45a'] : ['#2a6a7a', '#7a3a6a', '#7a6a2a'];
  if (on) draw(cols, 7 * S, .25);
  draw(cols, 2.4 * S, on ? 1 : .6); c.globalAlpha = 1;
}
export const china = {
  name: 'El barrio chino de noche',
  paintStatic(c, w, h, o) {
    const g = chinaGeo(w, h), { S, gy, ry } = g, d = o.dark, R = seeded(83);
    // cielo, estrellas y luna
    box(c, vgrad(c, 0, gy, d ? '#06071c' : '#121842', d ? '#3a1430' : '#6a2446'), 0, 0, w, h);
    stars(c, w, h * .4, 60, 13, 'rgba(255,255,255,.8)');
    const mx = g.mob ? w * .22 : w * .78, my = ry + 150 * S; halo(c, mx, my, 80 * S, 'rgba(255,220,170,.28)'); ell(c, '#fff0d0', mx, my, 26 * S, 26 * S); ell(c, 'rgba(230,200,160,.5)', mx - 8 * S, my + 5 * S, 6 * S, 5 * S);
    // pagoda al fondo
    const P = g.pag, pc = d ? '#160c22' : '#24163a'; box(c, pc, P.x - 2 * S, P.y - h * .34 - 30 * S, 4 * S, 30 * S);
    for (let i = 0; i < 4; i++) { const bw = (70 - i * 13) * S, yb = P.y - i * h * .08; box(c, pc, P.x - bw / 2, yb - h * .08, bw, h * .08 + 2); c.fillStyle = 'rgba(255,190,100,.7)'; c.fillRect(P.x - 4 * S, yb - h * .05, 8 * S, 10 * S); roof(c, P.x - bw / 2 - 6 * S, P.x + bw / 2 + 6 * S, yb - h * .08 + 4 * S, 9 * S, pc, pc, d ? '#4a2a3a' : '#6a3a4a'); }
    // edificios del barrio con ventanas encendidas
    const bc = [d ? '#1c1028' : '#2c1a3c', d ? '#221430' : '#341f46'];
    for (let x = -10 * S, i = 0; x < w; i++) { const bw = (46 + R() * 60) * S, bh = h * (.14 + R() * .2), top = gy - bh;
      box(c, bc[i % 2], x, top, bw, bh + 2); box(c, 'rgba(0,0,0,.25)', x + bw * .78, top, bw * .22, bh + 2);
      if (R() < .4) roof(c, x + 6 * S, x + bw - 6 * S, top + 2 * S, 8 * S, d ? '#123a32' : '#1a5248', d ? '#0e2a26' : '#123e36', '#c8902a');
      else box(c, d ? '#2a1a36' : '#3e284e', x - 2 * S, top - 4 * S, bw + 4 * S, 5 * S);
      c.fillStyle = R() < .5 ? 'rgba(255,196,110,.8)' : 'rgba(255,120,90,.7)'; c.beginPath();
      for (let yy = top + 12 * S; yy < gy - 18 * S; yy += 20 * S) for (let xx = x + 7 * S; xx < x + bw - 12 * S; xx += 15 * S) if (R() < .32) c.rect(xx, yy, 8 * S, 10 * S);
      c.fill(); x += bw + R() * 6 * S; }
    // calle mojada con reflejos de los faroles
    box(c, vgrad(c, gy, h, d ? '#1e1420' : '#2a1c2c', d ? '#0a070c' : '#140c16'), 0, gy, w, h - gy); box(c, d ? '#3a2a36' : '#4a3444', 0, gy, w, 6 * S);
    c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1.5 * S; c.beginPath(); for (let x = 0; x < w; x += 40 * S) { c.moveTo(x, gy + 6 * S); c.lineTo(x - 30 * S, h); } c.stroke();
    c.fillStyle = 'rgba(255,70,50,.12)'; c.beginPath(); g.lan.forEach(l => { const yy = gy + (h - gy) * .45; c.moveTo(l.x + 7 * S, yy); c.ellipse(l.x, yy, 7 * S, (h - gy) * .32, 0, 0, TAU); }); c.fill();
    // puerta paifang: pilares, viga, letrero sin letras y techos
    g.px.forEach(x => { const pw = g.pw; shadow(c, x + 6 * S, gy + 4 * S, pw * 1.2);
      box(c, '#b81c26', x - pw / 2, ry, pw, gy - ry); box(c, '#e8463a', x - pw / 2, ry, pw * .28, gy - ry); box(c, 'rgba(0,0,0,.3)', x + pw * .2, ry, pw * .3, gy - ry);
      box(c, '#f2b81a', x - pw / 2 - 2 * S, ry + 22 * S, pw + 4 * S, 4 * S); box(c, '#f2b81a', x - pw / 2 - 2 * S, gy - 50 * S, pw + 4 * S, 4 * S);
      rbox(c, d ? '#4a4652' : '#6a6672', x - pw * .9, gy - 30 * S, pw * 1.8, 34 * S, 3 * S); box(c, 'rgba(255,255,255,.15)', x - pw * .9, gy - 30 * S, pw * 1.8, 4 * S); });
    const bx0 = g.gx0 - 4 * S, bx1 = g.gx1 + 4 * S;
    box(c, '#a8141e', bx0, ry, bx1 - bx0, 22 * S); box(c, '#d8303a', bx0, ry, bx1 - bx0, 5 * S); box(c, '#f2b81a', bx0, ry + 17 * S, bx1 - bx0, 3 * S);
    c.fillStyle = '#f2b81a'; c.beginPath(); for (let x = bx0 + 20 * S; x < bx1 - 10 * S; x += 40 * S) { c.moveTo(x + 4 * S, ry + 11 * S); c.arc(x, ry + 11 * S, 4 * S, 0, TAU); } c.fill();
    const cx = w / 2, plw = clamp(g.gw * .22, 80 * S, 130 * S);
    rbox(c, '#f2b81a', cx - plw / 2 - 4 * S, ry - 56 * S, plw + 8 * S, 40 * S, 4 * S); rbox(c, '#b81c26', cx - plw / 2, ry - 52 * S, plw, 32 * S, 3 * S);
    c.strokeStyle = '#f2b81a'; c.lineWidth = 2 * S; c.beginPath(); c.arc(cx, ry - 36 * S, 9 * S, 0, TAU); c.moveTo(cx - plw / 2 + 10 * S, ry - 36 * S); c.lineTo(cx - 16 * S, ry - 36 * S); c.moveTo(cx + 16 * S, ry - 36 * S); c.lineTo(cx + plw / 2 - 10 * S, ry - 36 * S); c.stroke();
    const tile = d ? '#14463c' : '#1c6454', rid = d ? '#0e3028' : '#124438';
    roof(c, g.gx0 - 6 * S, g.gx1 + 6 * S, ry, 18 * S, tile, rid, '#f2b81a');
    roof(c, cx - plw / 2 - 26 * S, cx + plw / 2 + 26 * S, ry - 56 * S, 12 * S, tile, rid, '#f2b81a');
    // cordeles de los faroles
    c.strokeStyle = '#1a0a0a'; c.lineWidth = 2 * S; c.beginPath(); g.cords.forEach((_, k) => { c.moveTo(g.px[0], g.cy(g.px[0], k)); for (let x = g.px[0]; x < g.px[1]; x += 16 * S) c.lineTo(x, g.cy(x, k)); c.lineTo(g.px[1], g.cy(g.px[1], k)); }); c.stroke();
    // puesto de comida: mesón, toldo, canastos de vapor, wok y patos colgados
    const { x: sx, y: sy, w: sw } = g.stall; shadow(c, sx + 8 * S, sy + 3 * S, sw * .6);
    box(c, '#3a1a12', sx - sw / 2 + 4 * S, sy - 134 * S, 5 * S, 86 * S); box(c, '#3a1a12', sx + sw / 2 - 9 * S, sy - 134 * S, 5 * S, 86 * S);
    const ax0 = sx - sw / 2 - 8 * S, aw = sw + 16 * S, ay = sy - 142 * S;
    box(c, '#d42a2a', ax0, ay, aw, 20 * S); c.fillStyle = '#f2c21a'; c.beginPath(); for (let x = ax0; x < ax0 + aw - 1; x += 16 * S) c.rect(x, ay, 8 * S, 20 * S); c.fill();
    c.fillStyle = '#d42a2a'; c.beginPath(); for (let x = ax0 + 8 * S; x < ax0 + aw; x += 16 * S) { c.moveTo(x + 8 * S, ay + 20 * S); c.arc(x, ay + 20 * S, 8 * S, 0, PI); } c.fill();
    line(c, '#2a1a12', 2 * S, [[sx + 6 * S, ay + 22 * S], [sx + 50 * S, ay + 22 * S]]);
    [sx + 16 * S, sx + 38 * S].forEach(x => { line(c, '#2a1a12', 1.5 * S, [[x, ay + 22 * S], [x, ay + 32 * S]]); ell(c, '#b8501e', x, ay + 46 * S, 8 * S, 15 * S); ell(c, '#8a3410', x + 3 * S, ay + 50 * S, 4 * S, 9 * S); ell(c, 'rgba(255,200,140,.45)', x - 3 * S, ay + 40 * S, 2.5 * S, 6 * S); });
    rbox(c, '#7a2418', sx - sw / 2, sy - 50 * S, sw, 50 * S, 4 * S); box(c, '#5a160e', sx - sw / 2, sy - 30 * S, sw, 30 * S); box(c, '#f2b81a', sx - sw / 2, sy - 52 * S, sw, 4 * S);
    c.strokeStyle = '#f2b81a'; c.lineWidth = 2 * S; c.beginPath(); c.arc(sx, sy - 18 * S, 8 * S, 0, TAU); c.stroke();
    const stx = sx - sw * .24; for (let i = 0; i < 3; i++) { rbox(c, '#d8b070', stx - 22 * S, sy - 64 * S - i * 12 * S, 44 * S, 12 * S, 3 * S); box(c, '#a8783a', stx - 22 * S, sy - 54 * S - i * 12 * S, 44 * S, 2 * S); }
    c.fillStyle = '#c8a060'; c.beginPath(); c.ellipse(stx, sy - 88 * S, 23 * S, 9 * S, 0, PI, TAU); c.fill(); box(c, '#a8783a', stx - 3 * S, sy - 100 * S, 6 * S, 4 * S);
    const wx = sx + sw * .24; c.fillStyle = '#26262c'; c.beginPath(); c.ellipse(wx, sy - 58 * S, 22 * S, 12 * S, 0, 0, PI); c.fill(); line(c, '#6a4a2a', 4 * S, [[wx + 20 * S, sy - 60 * S], [wx + 34 * S, sy - 68 * S]]);
    ell(c, '#f6d886', wx, sy - 58 * S, 18 * S, 4 * S);
    // letrero de neón (tablero; los tubos se prenden en vivo)
    const { x: nx, y0, h: nh, w: nw } = g.sign;
    line(c, '#2a2a30', 3 * S, [[nx, y0 - 2 * S], [g.px[1], y0 - 18 * S]]); line(c, '#2a2a30', 3 * S, [[nx, y0 + nh + 2 * S], [g.px[1], y0 + nh - 18 * S]]);
    rbox(c, '#150a16', nx - nw / 2, y0, nw, nh, 6 * S); box(c, 'rgba(255,255,255,.06)', nx - nw / 2, y0, nw * .25, nh);
  },
  paintLive(c, w, h, t, o) {
    const g = chinaGeo(w, h), { S } = g, fx = o.fx || {}, k = fx.cueca || 0, wind = fx.wind || 0;
    lanterns(c, g, t, k, wind);
    // vapor del canasto y fuego del wok
    const { x: sx, y: sy, w: sw } = g.stall, stx = sx - sw * .24, wx = sx + sw * .24;
    puffs(c, stx, sy - 98 * S, S, t, wind, 'rgba(255,255,255,.32)', 7, 120, .4);
    c.globalAlpha = .35 + Math.sin(t * 13) * .1; ell(c, '#ff8a2a', wx, sy - 56 * S, 30 * S, 14 * S); c.globalAlpha = 1;
    c.fillStyle = (Math.sin(t * 9) + Math.sin(t * 23)) > 0 ? '#ffb020' : '#ff6a10'; c.beginPath(); for (let i = 0; i < 4; i++) { const x = wx - 15 * S + i * 10 * S, f = (3 + Math.abs(Math.sin(t * 17 + i * 1.7)) * 7) * S; c.moveTo(x - 4 * S, sy - 50 * S); c.lineTo(x, sy - 50 * S - f); c.lineTo(x + 4 * S, sy - 50 * S); } c.fill();
    c.fillStyle = '#ffe08a'; c.beginPath(); for (let i = 0; i < 4; i++) { const l = (t * .9 + i / 4) % 1, x = wx + Math.sin(t * 3 + i * 2) * 10 * S, y = sy - 62 * S - l * 40 * S; c.moveTo(x + 1.5 * S, y); c.arc(x, y, 1.5 * S * (1 - l), 0, TAU); } c.fill();
    // neón que a ratos parpadea
    neon(c, g, t, !(Math.sin(t * 13) > .9 && Math.sin(t * 2.7) > .4));
  },
};

