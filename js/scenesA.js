// Escenarios de fondo animados (grupo A): fonda, sanguchería, dulces y Pascua, más dos ladrones.
// paintStatic(c, w, h, o): todo lo quieto, una vez (queda en caché). paintLive(c, w, h, t, o): solo lo que se mueve, barato.
// o = { dark, season: {id, pen, hats, flags}, fx: {cueca, wind, quake} }. Luz desde arriba a la izquierda.
// El centro lo tapa el juego: el interés va arriba, abajo y en los bordes.
import { seeded } from './draw.js';

const PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const vgrad = (c, y0, y1, a, b) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
const box = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const ell = (c, col, x, y, rx, ry, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };
const rbox = (c, col, x, y, w, h, k) => { c.fillStyle = col; c.beginPath(); c.roundRect(x, y, w, h, k); c.fill(); };
const poly = (c, col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill(); };
const line = (c, col, lw, pts) => { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); };
const shadow = (c, x, y, rx) => ell(c, 'rgba(0,0,0,.2)', x, y, rx, rx * .2);
const halo = (c, x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
// Geometría por tamaño, recalculada solo si cambia w×h.
const memo = f => { let k, v; return (w, h) => { const q = w + 'x' + h; if (q !== k) { k = q; v = f(w, h); } return v; }; };
const base = (w, h) => ({ S: clamp(h / 800, .8, 1.3), gy: h * .85, mob: w / h < .8 });
const sag = (x, w, y0, s) => { const u = clamp(x / w, 0, 1); return y0 + s * 4 * u * (1 - u); };
// Cerros suaves: banda que va de y hacia abajo.
function ridge(c, w, h, y, amp, step, col, seed) {
  const R = seeded(seed), p = []; for (let x = -step; x <= w + step * 2; x += step) p.push([x, y - R() * amp]);
  c.fillStyle = col; c.beginPath(); c.moveTo(-step, h); c.lineTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length; i++) c.quadraticCurveTo(p[i - 1][0], p[i - 1][1], (p[i - 1][0] + p[i][0]) / 2, (p[i - 1][1] + p[i][1]) / 2);
  c.lineTo(w + step * 2, h); c.closePath(); c.fill();
}
// Cordillera con nieve y plano de sombra a la derecha.
function cordillera(c, w, h, by, hg, col, shade, snow, seed) {
  const R = seeded(seed), n = Math.ceil(w / 120) + 2;
  const P = []; for (let i = 0; i < n; i++) P.push([-50 + i * 120 + R() * 50, hg * (.55 + R() * .45)]); P.sort((a, b) => b[1] - a[1]);
  for (const [x, ph] of P) {
    const bw = ph * 1.4;
    poly(c, col, [[x - bw, by], [x, by - ph], [x + bw, by]]);
    poly(c, shade, [[x, by - ph], [x + bw, by], [x + bw * .1, by]]);
    const s = .28; poly(c, snow, [[x, by - ph], [x - bw * s, by - ph * (1 - s)], [x - bw * s * .45, by - ph * (1 - s * .75)], [x - bw * s * .1, by - ph * (1 - s * 1.05)], [x + bw * s * .35, by - ph * (1 - s * .8)], [x + bw * s * .7, by - ph * (1 - s * 1.0)]]);
    poly(c, 'rgba(120,140,180,.25)', [[x, by - ph], [x + bw * s * .7, by - ph * (1 - s)], [x + bw * s * .35, by - ph * (1 - s * .8)], [x + bw * .05, by - ph * (1 - s * 1.05)]]);
  }
  box(c, col, 0, by - 1, w, h - by + 1);
}
function stars(c, w, h, n, seed, col = '#fff') { const R = seeded(seed); c.fillStyle = col; c.beginPath(); for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, r = .6 + R() * 1.4; c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fill(); }
function clouds(c, w, y, S, seed, col) { const R = seeded(seed); for (let i = 0; i < 4; i++) { const x = R() * w, s = (24 + R() * 20) * S; ell(c, col, x, y + R() * 40 * S, s * 1.6, s * .5); ell(c, col, x - s * .5, y + R() * 40 * S - s * .3, s * .7, s * .45); } }
// Estrella de 5 puntas en el path actual (sin fill).
function starPath(c, x, y, r) { for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, q = i % 2 ? r * .45 : r; i ? c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) : c.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); }
// Bocanadas de humo o vapor (un solo fill).
function puffs(c, x, y, S, t, wind, col, n = 6, rise = 130, spd = .45) {
  c.fillStyle = col; c.beginPath();
  for (let i = 0; i < n; i++) { const l = (t * spd + i / n) % 1, px = x + wind * l * 90 * S + Math.sin(t * 1.3 + i * 2) * 5 * S * l, py = y - l * rise * S, r = (5 + l * 15) * S; c.moveTo(px + r, py); c.arc(px, py, r, 0, TAU); }
  c.fill();
}

// ================= FONDA: la ramada dieciochera =================
const fondaGeo = memo((w, h) => {
  const g = base(w, h), { S } = g;
  g.cords = [[52 * S, 20 * S], [100 * S, 46 * S]];
  g.pens = []; g.cords.forEach(([y0, s], k) => { let n = 0; for (let x = 22 * S + k * 17 * S; x < w - 12 * S; x += 34 * S, n++) g.pens.push({ x, y: sag(x, w, y0, s), n, k }); });
  g.slots = g.mob ? [w * .5, w * .8, w * .3, w * .66] : [w * .2, w * .8, w * .36, w * .64];
  g.grill = { x: clamp(w * .05, 44 * S, 80 * S), y: g.gy + (h - g.gy) * .62 };
  return g;
});
function pennants(c, g, t, o, cols) {
  const S = g.S, wind = o.fx ? o.fx.wind : 0, half = 12 * S, L = 28 * S, k = o.fx ? o.fx.cueca : 0;
  const ang = p => Math.sin(t * (2 + k * 2) + p.n * .7 + p.k * 1.3) * (.1 + k * .1) + wind * .5;
  const special = p => p.n % 5 === 2;
  for (let ci = 0; ci < 3; ci++) { c.fillStyle = cols[ci]; c.beginPath(); for (const p of g.pens) { if (special(p) || p.n % 3 !== ci) continue; const b = ang(p); c.moveTo(p.x - half, p.y); c.lineTo(p.x + half, p.y); c.lineTo(p.x + Math.sin(b) * L, p.y + Math.cos(b) * L); c.closePath(); } c.fill(); }
  c.fillStyle = 'rgba(0,0,0,.15)'; c.beginPath(); for (const p of g.pens) { if (special(p)) continue; const b = ang(p); c.moveTo(p.x, p.y); c.lineTo(p.x + half, p.y); c.lineTo(p.x + Math.sin(b) * L, p.y + Math.cos(b) * L); c.closePath(); } c.fill();
  const sp = g.pens.filter(special);
  if (o.season && o.season.flags) {
    const q = (p, u0, u1, v0, v1) => { const b = ang(p), sx = Math.sin(b) * 22 * S, cy = Math.cos(b) * 22 * S, P = (u, v) => [p.x - 15 * S + u * 30 * S + sx * v, p.y + cy * v]; [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].forEach(([u, v], i) => { const [x, y] = P(u, v); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); };
    [['#ffffff', 0, 1, 0, .5], ['#0039a6', 0, .34, 0, .5], ['#d52b1e', 0, 1, .5, 1]].forEach(([col, ...a]) => { c.fillStyle = col; c.beginPath(); sp.forEach(p => q(p, ...a)); c.fill(); });
    c.fillStyle = '#fff'; c.beginPath(); sp.forEach(p => { const b = ang(p); starPath(c, p.x - 10 * S + Math.sin(b) * 5.5 * S, p.y + Math.cos(b) * 5.5 * S, 3.2 * S); }); c.fill();
  } else {
    c.fillStyle = '#e8b53a'; c.strokeStyle = '#9c7714'; c.lineWidth = 1.2 * S; c.beginPath(); sp.forEach(p => { const b = ang(p); starPath(c, p.x + Math.sin(b) * 14 * S, p.y + Math.cos(b) * 14 * S, 11 * S); }); c.fill(); c.stroke();
  }
}
// Bailarín de cueca. role 0 huaso, 1 china. dir = hacia dónde mira (pañuelo).
function dancer(c, x, y, S, t, role, ph, k, dir, hat) {
  const sp = 5 + k * 5, b = Math.abs(Math.sin(t * sp + ph)) * 3 * S * (1 + k), yy = y - b, st = Math.sin(t * sp + ph) * 5 * S;
  line(c, role ? '#3a2416' : '#1e1a22', 3 * S, [[x - 3 * S, yy - 16 * S], [x - 4 * S + st, y]]); line(c, role ? '#3a2416' : '#1e1a22', 3 * S, [[x + 3 * S, yy - 16 * S], [x + 4 * S - st, y]]);
  if (role) { const sw = Math.sin(t * sp * .5 + ph) * 4 * S; poly(c, ['#e2557e', '#3a78c8', '#f0a030'][(ph * 3 | 0) % 3], [[x - 5 * S, yy - 32 * S], [x + 5 * S, yy - 32 * S], [x + 15 * S + sw, yy - 9 * S], [x - 15 * S + sw, yy - 9 * S]]); box(c, 'rgba(255,255,255,.35)', x - 15 * S + sw * .9, yy - 13 * S, 30 * S, 2 * S); ell(c, '#2a1a12', x - dir * 3 * S, yy - 45 * S, 7 * S, 7 * S); }
  else { rbox(c, '#2a2a3a', x - 7 * S, yy - 38 * S, 14 * S, 24 * S, 3 * S); poly(c, '#b8322a', [[x - 10 * S, yy - 37 * S], [x + 10 * S, yy - 37 * S], [x + 3 * S, yy - 18 * S], [x - 3 * S, yy - 18 * S]]); }
  ell(c, '#e2b48a', x, yy - 45 * S, 6 * S, 6 * S);
  if (hat) poly(c, '#c4122f', [[x - 7 * S, yy - 49 * S], [x + 7 * S, yy - 49 * S], [x + dir * 10 * S, yy - 62 * S]]);
  else if (!role) { ell(c, '#1a1410', x, yy - 50 * S, 12 * S, 2.6 * S); box(c, '#1a1410', x - 6 * S, yy - 57 * S, 12 * S, 7 * S); }
  const hx = x + dir * 11 * S, hy = yy - 52 * S + Math.sin(t * sp * 2 + ph) * 3 * S; line(c, role ? '#e2b48a' : '#2a2a3a', 2.6 * S, [[x + dir * 4 * S, yy - 34 * S], [hx, hy]]);
  const f = Math.sin(t * sp * 2.2 + ph) * 5 * S; poly(c, '#ffffff', [[hx, hy], [hx + dir * 9 * S, hy - 4 * S + f], [hx + dir * 7 * S, hy + 6 * S + f * .6]]);
}
const fonda = {
  name: 'La ramada dieciochera',
  paintStatic(c, w, h, o) {
    const g = fondaGeo(w, h), { S, gy } = g, d = o.dark, R = seeded(5);
    box(c, vgrad(c, 0, gy, d ? '#0d1838' : '#7fc6ec', d ? '#3a2d5a' : '#fde6bf'), 0, 0, w, h);
    if (d) stars(c, w, h * .5, 90, 3); else clouds(c, w, h * .14, S, 9, 'rgba(255,255,255,.7)');
    cordillera(c, w, h, h * .42, h * .32, d ? '#2e3a62' : '#94aacb', d ? '#242e52' : '#7d93b8', d ? '#b8c2e0' : '#f6f9fc', 7);
    ridge(c, w, h, h * .6, h * .06, 90 * S, d ? '#24382e' : '#a3c675', 11);
    ridge(c, w, h, h * .74, h * .05, 70 * S, d ? '#1c2e24' : '#7fae52', 12);
    [w * .1, w * .9, w * .03, w * .97].forEach((x, i) => { const th = (90 + i * 14) * S, yb = h * .74 + 6 * S; box(c, d ? '#3a2a1a' : '#6a4a2a', x - 2 * S, yb - th * .2, 4 * S, th * .2); ell(c, d ? '#1e3424' : '#4e8a3a', x, yb - th * .6, th * .16, th * .45); ell(c, d ? '#2a4430' : '#6eaa4e', x - th * .05, yb - th * .66, th * .09, th * .34); });
    box(c, vgrad(c, gy, h, d ? '#5a4a3a' : '#d8b478', d ? '#3a2e22' : '#b48a50'), 0, gy, w, h - gy); box(c, d ? '#6a5a48' : '#e8c890', 0, gy, w, 3 * S);
    c.fillStyle = d ? '#7a6a50' : '#e8cf8a'; c.beginPath(); for (let i = 0; i < 60; i++) { const x = R() * w, y = gy + 6 * S + R() * (h - gy - 8 * S); c.moveTo(x, y); c.lineTo(x + 7 * S, y - 1.5 * S); c.lineTo(x + 7 * S, y); } c.fill();
    // postes y techo de ramas
    [14 * S, w - 14 * S].forEach(x => { box(c, d ? '#4a321e' : '#7a5230', x - 7 * S, 0, 14 * S, gy + 4 * S); box(c, d ? '#5e4228' : '#a87a4a', x - 7 * S, 0, 4 * S, gy + 4 * S); shadow(c, x + 4 * S, gy + 4 * S, 14 * S); });
    box(c, d ? '#4a321e' : '#7a5230', 0, 30 * S, w, 9 * S); box(c, d ? '#5e4228' : '#a87a4a', 0, 30 * S, w, 2.5 * S);
    const L1 = d ? '#1e3a1e' : '#4f7a2a', L2 = d ? '#28482a' : '#6e9a3a', L3 = d ? '#34563a' : '#8fbf52';
    [[L1, 24, 22, 0], [L2, 30, 18, -4], [L3, 36, 10, -10]].forEach(([col, st, r0, y0]) => { c.fillStyle = col; c.beginPath(); for (let x = -10; x < w + 30; x += st * S) { const r = (r0 + R() * 10) * S, y = (y0 + 8 + R() * 12) * S; c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fill(); });
    // cordeles y ampolletas
    g.cords.forEach(([y0, s]) => { c.strokeStyle = '#3a2616'; c.lineWidth = 2 * S; c.beginPath(); for (let x = 0; x <= w; x += 20) c.lineTo(x, sag(x, w, y0, s)); c.stroke(); });
    g.pens.forEach(p => { const x = p.x + 17 * S, y = sag(x, w, g.cords[p.k][0], g.cords[p.k][1]) + 5 * S; if (d) halo(c, x, y, 16 * S, 'rgba(255,210,120,.55)'); ell(c, d ? '#ffe7a0' : '#fff3cf', x, y, 4.5 * S, 5 * S); });
    // copihues en los postes
    [[30 * S, 1], [w - 30 * S, -1]].forEach(([x0, dir]) => {
      line(c, d ? '#2a3a1a' : '#3f5a1c', 3 * S, [[x0 - dir * 10 * S, 40 * S], [x0 + dir * 14 * S, h * .2], [x0 - dir * 4 * S, h * .38], [x0 + dir * 10 * S, h * .55]]);
      [.08, .16, .25, .33, .45].forEach((u, i) => { const y = h * u + 20 * S, x = x0 + dir * ((i % 2 ? 8 : -2) * S); ell(c, '#4f6b2a', x - dir * 9 * S, y - 5 * S, 8 * S, 3.5 * S, .4 * dir);
        poly(c, '#c4122f', [[x, y], [x - 8 * S, y + 8 * S], [x - 11 * S, y + 28 * S], [x + 11 * S, y + 28 * S], [x + 8 * S, y + 8 * S]]); poly(c, 'rgba(0,0,0,.18)', [[x + 2 * S, y + 2 * S], [x + 8 * S, y + 9 * S], [x + 11 * S, y + 28 * S], [x + 3 * S, y + 28 * S]]); line(c, '#ff6b7d', 2 * S, [[x - 2 * S, y + 5 * S], [x - 5 * S, y + 25 * S]]); });
    });
    // parrilla (izquierda) y barril de chicha (derecha)
    const { x: px, y: py } = g.grill;
    shadow(c, px + 6 * S, py + 2 * S, 34 * S); line(c, '#222', 3 * S, [[px - 22 * S, py], [px - 16 * S, py - 30 * S]]); line(c, '#222', 3 * S, [[px + 22 * S, py], [px + 16 * S, py - 30 * S]]);
    c.fillStyle = '#2a2a2e'; c.beginPath(); c.ellipse(px, py - 32 * S, 30 * S, 16 * S, 0, 0, PI); c.fill(); box(c, '#45454c', px - 30 * S, py - 34 * S, 60 * S, 4 * S);
    box(c, '#c83a1a', px - 26 * S, py - 37 * S, 52 * S, 3 * S); [-16, -4, 8].forEach(dx => rbox(c, '#8a3a1a', px + dx * S - 5 * S, py - 43 * S, 14 * S, 5 * S, 2.5 * S));
    const bx = w - clamp(w * .05, 40 * S, 80 * S), by = g.grill.y; shadow(c, bx + 4 * S, by, 26 * S);
    rbox(c, d ? '#5a3a20' : '#8a5a30', bx - 20 * S, by - 46 * S, 40 * S, 46 * S, 10 * S); box(c, d ? '#6e4a2a' : '#a8743e', bx - 20 * S, by - 44 * S, 8 * S, 42 * S);
    [-34, -12].forEach(dy => box(c, '#3a3a3a', bx - 20 * S, by + dy * S, 40 * S, 3.5 * S));
  },
  paintLive(c, w, h, t, o) {
    const g = fondaGeo(w, h), { S, gy } = g, fx = o.fx || {}, k = fx.cueca || 0, wind = fx.wind || 0, d = o.dark, hat = o.season && o.season.hats;
    pennants(c, g, t, o, (o.season && o.season.pen) || ['#d52b1e', '#ffffff', '#0039a6']);
    const { x: px, y: py } = g.grill;
    c.fillStyle = (Math.sin(t * 9) + Math.sin(t * 23)) > 0 ? '#ffb020' : '#ff7a10'; c.beginPath(); for (let i = 0; i < 5; i++) { const x = px - 20 * S + i * 10 * S; c.moveTo(x + 3 * S, py - 34 * S); c.arc(x, py - 34 * S, 3 * S, 0, TAU); } c.fill();
    puffs(c, px, py - 46 * S, S, t, wind, d ? 'rgba(180,180,200,.3)' : 'rgba(240,240,240,.45)');
    const n = 2 + Math.round(k * 2), fy = gy + (h - gy) * .7;
    c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); for (let i = 0; i < n; i++) { const x = g.slots[i]; c.moveTo(x + 34 * S, fy); c.ellipse(x, fy, 34 * S, 5 * S, 0, 0, TAU); } c.fill();
    for (let i = 0; i < n; i++) { const cx = g.slots[i], a = t * (.7 + k * 1.3) + i * 1.9, ox = Math.cos(a) * 22 * S, oy = Math.sin(a) * 4 * S;
      const P = [[cx - ox, fy - oy, 0, 1], [cx + ox, fy + oy, 1, -1]].sort((p, q) => p[1] - q[1]);
      P.forEach(([x, y, role]) => dancer(c, x, y, S * 1.25, t, role, i * 1.3 + role, k, x < cx ? 1 : -1, hat)); }
  },
};

// ================= SANGUCHERÍA: la fuente de soda =================
const sangGeo = memo((w, h) => {
  const g = base(w, h), { S, gy } = g;
  g.bw = clamp(w * .16, 80 * S, 210 * S); g.side = (h - gy) * .32; g.road = gy + g.side + 4 * S;
  g.neon = { x: 8 * S, y: 4 * S, w: 136 * S, h: 60 * S };
  g.light = { x: w - 76 * S, y: 22 * S };
  g.vent = { x: g.bw * .7, y: 36 * S };
  const R = seeded(77); g.people = []; [[0, g.bw], [w - g.bw, w]].forEach(([a, b]) => { for (let x = a + 16 * S; x < b - 12 * S; x += 26 * S) g.people.push({ x, y: gy - 30 * S, p: R() * 6 }); });
  return g;
});
const sangucheria = {
  name: 'La fuente de soda',
  paintStatic(c, w, h, o) {
    const g = sangGeo(w, h), { S, gy, bw } = g, d = o.dark, R = seeded(31);
    box(c, vgrad(c, 0, gy, d ? '#070b22' : '#3d3574', d ? '#2c2450' : '#f6a05a'), 0, 0, w, h);
    stars(c, w, h * .3, d ? 70 : 20, 4, d ? '#fff' : 'rgba(255,255,255,.6)');
    // ciudad lejana
    for (let x = -10; x < w; x += (30 + R() * 40) * S) { const bh = (60 + R() * 170) * S, ww = (26 + R() * 30) * S; box(c, d ? '#1c1c3c' : '#8a6a9a', x, h * .55 - bh, ww, bh + h * .3); c.fillStyle = d ? 'rgba(255,220,130,.55)' : 'rgba(255,230,180,.35)'; c.beginPath(); for (let i = 0; i < 6; i++) c.rect(x + R() * (ww - 5 * S), h * .55 - bh + R() * bh, 3 * S, 4 * S); c.fill(); }
    // fachada central (fuente de soda)
    box(c, d ? '#5a3a34' : '#c88a6a', 0, h * .48, w, gy - h * .48); box(c, 'rgba(255,255,255,.15)', 0, h * .48, w, 4 * S);
    c.fillStyle = d ? '#e8b860' : '#ffdb8a'; c.beginPath(); for (let x = 20 * S; x < w - 60 * S; x += 150 * S) c.rect(x, h * .6, 120 * S, gy - h * .6 - 16 * S); c.fill();
    c.strokeStyle = d ? '#3a2018' : '#6a3a28'; c.lineWidth = 4 * S; c.beginPath(); for (let x = 20 * S; x < w - 60 * S; x += 150 * S) { c.rect(x, h * .6, 120 * S, gy - h * .6 - 16 * S); c.moveTo(x + 60 * S, h * .6); c.lineTo(x + 60 * S, gy - 16 * S); } c.stroke();
    c.fillStyle = '#e8414a'; c.beginPath(); for (let x = 0; x < w; x += 24 * S) c.rect(x, h * .55, 12 * S, 22 * S); c.fill(); box(c, 'rgba(0,0,0,.18)', 0, h * .55 + 20 * S, w, 3 * S);
    // edificios laterales
    [[0, 36 * S, d ? '#5a2a20' : '#a5523e', d ? '#4a2018' : '#8a4030'], [w - bw, 60 * S, d ? '#28384a' : '#4f6a7a', d ? '#1e2c3a' : '#3e5664']].forEach(([x, top, col, sh], j) => {
      box(c, col, x, top, bw, gy - top); box(c, sh, x + bw * .82, top, bw * .18, gy - top); box(c, 'rgba(255,255,255,.18)', x, top, bw, 4 * S);
      for (let y = top + 18 * S; y < gy - 150 * S; y += 46 * S) for (let xx = x + 12 * S; xx < x + bw - 26 * S; xx += 34 * S) { const lit = R() < (d ? .6 : .3); rbox(c, lit ? '#ffd27a' : (d ? '#1a2030' : '#2e3a4c'), xx, y, 20 * S, 28 * S, 2 * S); box(c, 'rgba(0,0,0,.25)', xx, y + 26 * S, 20 * S, 3 * S); }
      // ventanal con gente (planta baja)
      const wy = gy - 110 * S; box(c, j ? '#2a3440' : '#3a1e16', x, wy - 16 * S, bw, 16 * S);
      c.fillStyle = j ? '#e8414a' : '#2a8a4a'; c.beginPath(); for (let xx = x; xx < x + bw; xx += 20 * S) c.rect(xx, wy - 14 * S, 10 * S, 14 * S); c.fill();
      rbox(c, d ? '#ffcf6a' : '#ffe2a0', x + 8 * S, wy + 6 * S, bw - 16 * S, 92 * S, 3 * S); box(c, d ? '#8a4a2a' : '#a8603a', x + 8 * S, gy - 34 * S, bw - 16 * S, 22 * S);
      line(c, 'rgba(255,255,255,.4)', 3 * S, [[x + 16 * S, wy + 14 * S], [x + 30 * S, wy + 40 * S]]);
    });
    // letrero (tablero del neón)
    const n = g.neon; line(c, '#222', 3 * S, [[n.x + 20 * S, 0], [n.x + 20 * S, n.y]]); line(c, '#222', 3 * S, [[n.x + n.w - 20 * S, 0], [n.x + n.w - 20 * S, n.y]]);
    rbox(c, '#1a1420', n.x, n.y, n.w, n.h, 8 * S); rbox(c, '#2a2232', n.x + 3 * S, n.y + 3 * S, n.w - 6 * S, n.h - 6 * S, 6 * S);
    // chimenea de la cocina
    const v = g.vent; box(c, '#555a62', v.x - 7 * S, v.y - 30 * S, 14 * S, 30 * S); box(c, '#6e747c', v.x - 10 * S, v.y - 34 * S, 20 * S, 6 * S);
    // cable y semáforo colgante
    const L = g.light; c.strokeStyle = '#1a1a1a'; c.lineWidth = 1.5 * S; c.beginPath(); c.moveTo(w * .55, 0); c.quadraticCurveTo(L.x, L.y, w, 8 * S); c.stroke();
    rbox(c, '#1e2a1e', L.x - 4 * S, L.y - 2 * S, 64 * S, 24 * S, 5 * S); [0, 1, 2].forEach(i => ell(c, ['#3a1010', '#3a3010', '#103a18'][i], L.x + (8 + i * 20) * S, L.y + 10 * S, 7 * S, 7 * S));
    // vereda, solera y calle
    box(c, d ? '#6a6460' : '#b8aa98', 0, gy, w, g.side); c.strokeStyle = 'rgba(0,0,0,.15)'; c.lineWidth = 1; c.beginPath(); for (let x = 0; x < w; x += 30 * S) { c.moveTo(x, gy); c.lineTo(x - 8 * S, gy + g.side); } c.stroke();
    box(c, d ? '#8a8480' : '#d8ccbc', 0, gy + g.side, w, 4 * S); box(c, d ? '#1e1e26' : '#3a3a46', 0, g.road, w, h - g.road);
    c.fillStyle = '#e8d070'; c.beginPath(); const my = (g.road + h) / 2; for (let x = 10; x < w; x += 70 * S) c.rect(x, my - 2 * S, 36 * S, 4 * S); c.fill();
    // poste de luz y perros durmiendo
    const lx = clamp(w * .22, 60 * S, 260 * S); box(c, '#2a2a30', lx - 3 * S, gy - 190 * S, 6 * S, 190 * S + g.side * .5); line(c, '#2a2a30', 4 * S, [[lx, gy - 190 * S], [lx + 24 * S, gy - 196 * S]]); if (d) halo(c, lx + 26 * S, gy - 186 * S, 60 * S, 'rgba(255,220,140,.5)'); ell(c, '#ffe9a8', lx + 26 * S, gy - 190 * S, 8 * S, 5 * S);
    [[w * .38, 1], [w * .8, -1]].forEach(([x, dir]) => { const y = gy + g.side * .7; c.save(); c.translate(x, y); c.scale(1.5, 1.5); c.translate(-x, -y); shadow(c, x, y + 4 * S, 24 * S); ell(c, d ? '#6a4a2a' : '#b07a42', x, y - 4 * S, 22 * S, 10 * S); ell(c, d ? '#4e341c' : '#8a5a2e', x + 6 * S, y - 8 * S, 9 * S, 5 * S); ell(c, d ? '#6a4a2a' : '#b07a42', x + dir * 18 * S, y - 3 * S, 8 * S, 7 * S); ell(c, d ? '#3a2614' : '#5a3a1a', x + dir * 15 * S, y - 7 * S, 3 * S, 6 * S, .5 * dir); line(c, '#2a1a0a', 1.2 * S, [[x + dir * 20 * S, y - 4 * S], [x + dir * 23 * S, y - 4 * S]]); c.restore(); });
  },
  paintLive(c, w, h, t, o) {
    const g = sangGeo(w, h), { S, gy } = g, fx = o.fx || {}, k = fx.cueca || 0, wind = fx.wind || 0;
    // neón: silueta de completo que parpadea
    const n = g.neon, on = (Math.sin(t * 7.3) + Math.sin(t * 17.1 + 1)) < 1.65 - k * .4, cx = n.x + n.w / 2, cy = n.y + n.h / 2;
    const z = 1.2 * S, tubes = [['#ff9a3a', p => { p.beginPath(); p.roundRect(cx - 40 * z, cy - 9 * z, 80 * z, 22 * z, 11 * z); }], ['#ff3a6a', p => { p.beginPath(); p.moveTo(cx - 46 * z, cy - 2 * z); p.quadraticCurveTo(cx, cy - 10 * z, cx + 46 * z, cy - 2 * z); }], ['#ffe03a', p => { p.beginPath(); for (let i = 0; i <= 8; i++) p.lineTo(cx - 30 * z + i * 7.5 * z, cy - 7 * z + (i % 2 ? -4 : 2) * z); }]];
    c.lineCap = 'round'; c.lineJoin = 'round';
    tubes.forEach(([col, f], i) => { const lit = on || i === 1; f(c); c.strokeStyle = lit ? col : '#4a3a44'; if (lit) { c.globalAlpha = .3; c.lineWidth = 9 * S; c.stroke(); c.globalAlpha = 1; } c.lineWidth = 3 * S; c.stroke(); });
    // semáforo: 6 s verde, 1.5 s amarillo, 5 s rojo
    const L = g.light, ph = t % 12.5, li = ph < 6 ? 2 : ph < 7.5 ? 1 : 0, lx = L.x + (8 + li * 20) * S;
    c.globalAlpha = .35; ell(c, ['#ff4030', '#ffc020', '#40ff70'][li], lx, L.y + 10 * S, 13 * S, 13 * S); c.globalAlpha = 1; ell(c, ['#ff5a40', '#ffd040', '#60ff8a'][li], lx, L.y + 10 * S, 7 * S, 7 * S);
    // vapor de la plancha
    puffs(c, g.vent.x, g.vent.y - 36 * S, S, t, wind, 'rgba(255,255,255,.35)', 6, 110, .5);
    // gente en el ventanal (se mueve más con cueca)
    c.fillStyle = 'rgba(60,30,20,.75)'; c.beginPath(); g.people.forEach(p => { const b = Math.sin(t * (1.5 + k * 6) + p.p) * (1 + k * 4) * S, x = p.x, y = p.y + b; c.moveTo(x + 7 * S, y - 14 * S); c.arc(x, y - 14 * S, 7 * S, 0, TAU); c.moveTo(x - 11 * S, y + 4 * S); c.roundRect(x - 11 * S, y - 6 * S, 22 * S, 14 * S, 6 * S); if (k > .5) { c.rect(x - 13 * S, y - 26 * S - b, 3 * S, 18 * S); c.rect(x + 10 * S, y - 26 * S + b, 3 * S, 18 * S); } }); c.fill();
    // micro amarilla: pasa cada 16 s (más seguido con cueca)
    const per = 16 - k * 8, mt = t % per, dur = 7;
    if (mt < dur) {
      const L2 = 210 * S, H2 = 64 * S, x = -L2 - 20 * S + (mt / dur) * (w + L2 + 40 * S), y = (g.road + h) / 2 + 6 * S - H2;
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x + 8 * S, y + H2 - 2 * S, L2, 6 * S);
      rbox(c, '#f2c21a', x, y, L2, H2, 12 * S); box(c, '#d49a10', x, y + H2 * .7, L2, H2 * .3 - 4 * S); box(c, '#fff0a0', x + 10 * S, y + 3 * S, L2 - 20 * S, 3 * S);
      c.fillStyle = o.dark ? '#ffe7a0' : '#2a3a4a'; c.beginPath(); for (let i = 0; i < 6; i++) c.rect(x + 14 * S + i * 30 * S, y + 12 * S, 24 * S, 20 * S); c.rect(x + L2 - 22 * S, y + 10 * S, 16 * S, 28 * S); c.fill();
      ell(c, '#fff6c0', x + L2 - 4 * S, y + H2 * .62, 4 * S, 5 * S);
      c.fillStyle = '#111'; c.beginPath(); [x + 40 * S, x + L2 - 44 * S].forEach(wx => { c.moveTo(wx + 13 * S, y + H2); c.arc(wx, y + H2, 13 * S, 0, TAU); }); c.fill();
      c.fillStyle = '#9a9aa2'; c.beginPath(); [x + 40 * S, x + L2 - 44 * S].forEach(wx => { c.moveTo(wx + 5 * S, y + H2); c.arc(wx, y + H2, 5 * S, 0, TAU); }); c.fill();
    }
  },
};

// ================= DULCES: la feria de dulces =================
const AWN = [['#e8414a', '#fff6ee'], ['#2a8ad8', '#fff6ee'], ['#f2b81a', '#fff6ee'], ['#e85aa8', '#fff6ee']];
const PICADO = ['#e8414a', '#2ab0d8', '#f2b81a', '#8a4ad8', '#3ac06a'];
const dulcesGeo = memo((w, h) => {
  const g = base(w, h), { S, gy } = g;
  g.aw = 120 * S; g.ah = 36 * S; g.cord = [g.ah + 16 * S, 14 * S];
  g.sheets = []; for (let x = 16 * S, i = 0; x < w; x += 30 * S, i++) g.sheets.push({ x, y: sag(x, w, ...g.cord), i });
  g.fy = gy + (h - gy) * .72; g.cart = { x: clamp(w * .1, 58 * S, 120 * S) }; g.case = { x: w - clamp(w * .1, 70 * S, 130 * S) };
  g.kids = g.mob ? [w * .38, w * .55, w * .7] : [w * .3, w * .5, w * .7];
  g.ball = []; const R = seeded(19); for (let i = 0; i < 7; i++) g.ball.push({ x: i % 2 ? w - (14 + R() * 60) * S : (14 + R() * 60) * S, p: R(), col: PICADO[i % 5], sp: .05 + R() * .03 });
  return g;
});
const dulces = {
  name: 'La feria de dulces',
  paintStatic(c, w, h, o) {
    const g = dulcesGeo(w, h), { S, gy } = g, d = o.dark, R = seeded(41);
    box(c, vgrad(c, 0, gy, d ? '#141a44' : '#8fd6f4', d ? '#4a2c62' : '#ffecc8'), 0, 0, w, h);
    if (d) stars(c, w, h * .4, 70, 8); else clouds(c, w, h * .12, S, 4, 'rgba(255,255,255,.75)');
    // rueda de la fortuna lejana
    const fx = w * .82, fr = Math.min(w * .2, 150 * S), fyc = h * .5; c.strokeStyle = d ? '#4a4a7a' : '#c8d2e8'; c.lineWidth = 3 * S; c.beginPath(); c.arc(fx, fyc, fr, 0, TAU); for (let i = 0; i < 12; i++) { c.moveTo(fx, fyc); c.lineTo(fx + Math.cos(i * PI / 6) * fr, fyc + Math.sin(i * PI / 6) * fr); } c.moveTo(fx - fr * .5, h * .74); c.lineTo(fx, fyc); c.lineTo(fx + fr * .5, h * .74); c.stroke();
    ridge(c, w, h, h * .66, h * .05, 50 * S, d ? '#22304e' : '#bfe0c4', 21); ridge(c, w, h, h * .76, h * .04, 40 * S, d ? '#1c2a3e' : '#94c98a', 22);
    // puestos laterales
    [[0, 0], [w - 150 * S, 1]].forEach(([x, j]) => { const top = h * .5, ww = 150 * S; box(c, d ? '#4a3a2e' : '#8a6040', x + 8 * S, top, 6 * S, gy - top); box(c, d ? '#4a3a2e' : '#8a6040', x + ww - 14 * S, top, 6 * S, gy - top);
      const [a, b] = AWN[j + 2]; for (let i = 0; i < 6; i++) box(c, i % 2 ? b : a, x + i * ww / 6, top - 30 * S, ww / 6, 30 * S); box(c, 'rgba(0,0,0,.15)', x, top - 4 * S, ww, 4 * S);
      rbox(c, d ? '#7a5a8a' : '#f6d4e4', x + 4 * S, gy - 60 * S, ww - 8 * S, 60 * S, 4 * S); box(c, 'rgba(0,0,0,.12)', x + ww * .7, gy - 60 * S, ww * .3 - 4 * S, 60 * S);
      c.beginPath(); for (let i = 0; i < 14; i++) { const cx = x + 14 * S + R() * (ww - 28 * S), cy = gy - 66 * S - R() * 12 * S; c.moveTo(cx + 5 * S, cy); c.arc(cx, cy, 5 * S, 0, TAU); } c.fillStyle = PICADO[j * 2]; c.fill(); });
    // suelo de plaza
    box(c, vgrad(c, gy, h, d ? '#5a4a5a' : '#ecd2a8', d ? '#3a2e3e' : '#d4b088'), 0, gy, w, h - gy); c.strokeStyle = d ? 'rgba(0,0,0,.25)' : 'rgba(150,110,70,.3)'; c.lineWidth = 1.2; c.beginPath(); for (let y = gy + 14 * S; y < h; y += 18 * S) { c.moveTo(0, y); c.lineTo(w, y); } for (let x = 0; x < w; x += 40 * S) { c.moveTo(x, gy); c.lineTo(x + (x - w / 2) * .2, h); } c.stroke();
    // toldos de arriba (la tela; el fleco se mueve en vivo)
    for (let x = 0, i = 0; x < w; x += g.aw, i++) { const [a, b] = AWN[i % 4]; for (let k = 0; k < 6; k++) box(c, k % 2 ? b : a, x + k * g.aw / 6, 0, g.aw / 6 + .5, g.ah); box(c, 'rgba(0,0,0,.12)', x + g.aw - 8 * S, 0, 8 * S, g.ah); }
    box(c, 'rgba(255,255,255,.3)', 0, 0, w, 3 * S);
    c.strokeStyle = '#5a3a2a'; c.lineWidth = 1.5 * S; c.beginPath(); for (let x = 0; x <= w; x += 20) c.lineTo(x, sag(x, w, ...g.cord)); c.stroke();
    // carrito de algodón de azúcar
    const cx = g.cart.x, fy = g.fy; shadow(c, cx + 6 * S, fy, 46 * S);
    line(c, '#555', 3 * S, [[cx - 30 * S, fy - 40 * S], [cx - 50 * S, fy - 56 * S]]);
    rbox(c, '#f6f2ea', cx - 36 * S, fy - 56 * S, 72 * S, 40 * S, 6 * S); c.fillStyle = '#f07aa8'; c.beginPath(); for (let i = 0; i < 4; i++) c.rect(cx - 36 * S + i * 18 * S, fy - 56 * S, 9 * S, 40 * S); c.fill(); box(c, 'rgba(0,0,0,.12)', cx + 22 * S, fy - 56 * S, 14 * S, 40 * S);
    ell(c, '#2a2a2a', cx - 18 * S, fy - 10 * S, 10 * S, 10 * S); ell(c, '#2a2a2a', cx + 20 * S, fy - 10 * S, 10 * S, 10 * S); ell(c, '#aaa', cx - 18 * S, fy - 10 * S, 4 * S, 4 * S); ell(c, '#aaa', cx + 20 * S, fy - 10 * S, 4 * S, 4 * S);
    [[-22, '#ffb4d2'], [0, '#b8e0ff'], [22, '#ffb4d2']].forEach(([dx, col]) => { line(c, '#e8d8b0', 2 * S, [[cx + dx * S, fy - 56 * S], [cx + dx * S, fy - 76 * S]]); ell(c, col, cx + dx * S, fy - 86 * S, 12 * S, 13 * S); ell(c, 'rgba(255,255,255,.5)', cx + dx * S - 4 * S, fy - 90 * S, 5 * S, 5 * S); });
    // vitrina de pastelería
    const vx = g.case.x; shadow(c, vx + 6 * S, fy, 60 * S);
    rbox(c, '#8a5a3a', vx - 58 * S, fy - 30 * S, 116 * S, 30 * S, 4 * S); box(c, 'rgba(255,255,255,.15)', vx - 58 * S, fy - 30 * S, 116 * S, 3 * S);
    rbox(c, 'rgba(220,240,250,.55)', vx - 56 * S, fy - 82 * S, 112 * S, 52 * S, 6 * S); box(c, '#e8e0d0', vx - 54 * S, fy - 58 * S, 108 * S, 2 * S);
    [[-34, '#f4e0b0', '#c8102e'], [0, '#7a3c14', '#fff'], [34, '#ffd0e0', '#e85aa8']].forEach(([dx, a, b]) => { rbox(c, a, vx + dx * S - 13 * S, fy - 76 * S, 26 * S, 17 * S, 3 * S); ell(c, b, vx + dx * S, fy - 78 * S, 4 * S, 4 * S); });
    [-38, -14, 10, 34].forEach(dx => ell(c, ['#f2b81a', '#e8414a', '#8a4ad8', '#3ac06a'][(dx + 38) / 24 | 0], vx + dx * S, fy - 39 * S, 7 * S, 4 * S));
    line(c, 'rgba(255,255,255,.7)', 2.5 * S, [[vx - 46 * S, fy - 76 * S], [vx - 34 * S, fy - 40 * S]]);
  },
  paintLive(c, w, h, t, o) {
    const g = dulcesGeo(w, h), { S } = g, fx = o.fx || {}, k = fx.cueca || 0, wind = fx.wind || 0;
    // fleco de los toldos
    for (let ci = 0; ci < 4; ci++) { c.fillStyle = AWN[ci][0]; c.beginPath(); for (let x = ci * g.aw, i = 0; x < w; x += g.aw * 4) for (let j = 0; j < 6; j++) { const cx = x + (j + .5) * g.aw / 6 + wind * 3 * S, f = Math.sin(t * (3 + Math.abs(wind) * 6) + j + x * .01) * 2 * S * (1 + Math.abs(wind)); c.moveTo(cx + 10 * S, g.ah); c.ellipse(cx + wind * 2 * S, g.ah + f * .3, 10 * S, 7 * S + f, wind * .3, 0, PI); } c.fill(); }
    // papel picado
    const ang = s => Math.sin(t * (1.8 + k * 2) + s.i * .8) * (.12 + k * .1) + wind * .5;
    const sheet = (s, sh) => { const b = ang(s), sx = Math.sin(b), cy = Math.cos(b), W2 = 11 * S, H2 = 26 * S, P = (u, v) => [s.x + u * W2 + sx * v * H2, s.y + cy * v * H2 + sh]; [[-1, 0], [1, 0], [1, 1], [-1, 1]].forEach(([u, v], i) => { const [x, y] = P(u, v); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); };
    for (let ci = 0; ci < 5; ci++) { c.fillStyle = PICADO[ci]; c.beginPath(); g.sheets.forEach(s => { if (s.i % 5 === ci) sheet(s, 0); }); c.fill(); }
    c.fillStyle = o.dark ? 'rgba(20,20,60,.55)' : 'rgba(255,255,255,.6)'; c.beginPath(); g.sheets.forEach(s => { const b = ang(s); for (let v = .35; v < .9; v += .3) { const x = s.x + Math.sin(b) * v * 26 * S, y = s.y + Math.cos(b) * v * 26 * S; c.moveTo(x, y - 3 * S); c.lineTo(x + 3 * S, y); c.lineTo(x, y + 3 * S); c.lineTo(x - 3 * S, y); c.closePath(); } }); c.fill();
    // globos que suben
    c.strokeStyle = 'rgba(60,60,60,.6)'; c.lineWidth = 1; c.beginPath();
    const B = g.ball.map(b => { const l = (t * b.sp * (1 + k) + b.p) % 1, y = h + 40 * S - l * (h + 120 * S), x = b.x + Math.sin(t * 1.4 + b.p * 9) * 10 * S + wind * l * 50 * S; c.moveTo(x, y + 18 * S); c.quadraticCurveTo(x - 6 * S, y + 32 * S, x + Math.sin(t * 2 + b.p) * 4 * S, y + 46 * S); return [x, y, b.col]; }); c.stroke();
    B.forEach(([x, y, col]) => { ell(c, col, x, y, 14 * S, 17 * S); });
    c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); B.forEach(([x, y]) => { c.moveTo(x - 2 * S, y - 7 * S); c.ellipse(x - 5 * S, y - 7 * S, 3.5 * S, 5 * S, -.4, 0, TAU); }); c.fill();
    // niños
    const fy = g.fy; c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); g.kids.forEach(x => { c.moveTo(x + 14 * S, fy); c.ellipse(x, fy, 14 * S, 3 * S, 0, 0, TAU); }); c.fill();
    g.kids.forEach((x, i) => { const j = Math.max(0, Math.sin(t * (4 + k * 4) + i * 2)) * (2 + k * 12) * S, y = fy - j, st = Math.sin(t * 4 + i) * 3 * S;
      line(c, '#2a3a5a', 3.5 * S, [[x - 3 * S, y - 14 * S], [x - 4 * S + st, y]]); line(c, '#2a3a5a', 3.5 * S, [[x + 3 * S, y - 14 * S], [x + 4 * S - st, y]]);
      rbox(c, ['#e8414a', '#3ac06a', '#f2b81a'][i], x - 7 * S, y - 32 * S, 14 * S, 20 * S, 5 * S); ell(c, '#e9b48a', x, y - 39 * S, 7 * S, 7 * S); ell(c, ['#3a2416', '#f0c060', '#1a1410'][i], x - 1 * S, y - 43 * S, 7.5 * S, 4.5 * S);
      const up = k > .4 || i === 1; line(c, '#e9b48a', 2.5 * S, [[x + 6 * S, y - 28 * S], [x + 11 * S, y - (up ? 44 : 18) * S]]); });
    const kx = g.kids[1] + 11 * S, ky = g.fy - 44 * S; line(c, 'rgba(60,60,60,.7)', 1, [[kx, ky], [kx + 4 * S + wind * 8 * S, ky - 34 * S]]); ell(c, '#e85aa8', kx + 4 * S + wind * 8 * S, ky - 48 * S, 11 * S, 13 * S);
  },
};

// ================= PASCUA: noche de verano =================
const pascuaGeo = memo((w, h) => {
  const g = base(w, h), { S, gy } = g;
  g.fy = gy + (h - gy) * .7;
  const th = g.mob ? (h - gy) + 60 * S : clamp(h * .5, 260 * S, 480 * S), tx = clamp(w * .07, th * .32, 140 * S);
  g.tree = { x: tx, y: g.fy, h: th };
  const R = seeded(61); g.tl = []; for (let i = 0; i < 30; i++) { const f = .12 + R() * .82; g.tl.push({ x: tx + (R() * 2 - 1) * th * .36 * f * .85, y: g.fy - th * .95 + f * th * .8, c: i % 3, p: R() * 6 }); }
  g.gar = [[20 * S, 16 * S], [58 * S, 34 * S]]; g.gb = []; g.gar.forEach(([y0, s], k) => { for (let x = 30 * S + k * 20 * S, i = 0; x < w; x += 40 * S, i++) g.gb.push({ x, y: sag(x, w, y0, s) + 4 * S, c: (i + k) % 3, p: R() * 6 }); });
  g.table = { x: w - clamp(w * .12, 70 * S, 150 * S) };
  return g;
});
const pascua = {
  name: 'Noche de Pascua en verano',
  paintStatic(c, w, h, o) {
    const g = pascuaGeo(w, h), { S, gy } = g, d = o.dark, R = seeded(71), pen = (o.season && o.season.pen) || ['#c4122f', '#1f7a3a', '#e8b53a'];
    box(c, vgrad(c, 0, gy, d ? '#070c28' : '#1b2d64', d ? '#2e1f44' : '#8a527a'), 0, 0, w, h);
    stars(c, w, h * .55, 110, 5);
    const mx = w - 60 * S, my = 110 * S; halo(c, mx, my, 70 * S, 'rgba(255,240,200,.25)'); ell(c, '#fff4d8', mx, my, 22 * S, 22 * S); ell(c, d ? '#070c28' : '#1e2e62', mx + 9 * S, my - 5 * S, 19 * S, 19 * S);
    // cerros con casas
    ridge(c, w, h, h * .56, h * .08, 80 * S, d ? '#1a1e44' : '#3a3a6e', 31);
    c.fillStyle = 'rgba(255,220,140,.7)'; c.beginPath(); for (let i = 0; i < 70; i++) { const x = R() * w, y = h * .56 + R() * h * .12; c.moveTo(x + 1.5, y); c.arc(x, y, 1.5, 0, TAU); } c.fill();
    ridge(c, w, h, h * .68, h * .07, 70 * S, d ? '#161a36' : '#2c2f58', 32);
    const HC = ['#e85a4a', '#f2c040', '#4aa0d8', '#8ac04a', '#e07ab0', '#f08a2a'];
    const HS = []; for (let x = -10 * S, i = 0; x < w; x += (26 + R() * 26) * S, i++) HS.push([x, h * .715 + R() * h * .075, i]); HS.sort((a, b) => a[1] - b[1]);
    HS.forEach(([x, y, i]) => { const hw = (28 + R() * 14) * S, hh = (20 + R() * 16) * S; box(c, HC[i % 6], x, y - hh, hw, hh + 40 * S); box(c, 'rgba(10,10,40,.45)', x + hw * .7, y - hh, hw * .3, hh + 40 * S); box(c, d ? 'rgba(10,10,40,.45)' : 'rgba(10,10,40,.25)', x, y - hh, hw, hh + 40 * S); poly(c, d ? '#3a1a22' : '#6a2a2a', [[x - 3 * S, y - hh], [x + hw / 2, y - hh - 10 * S], [x + hw + 3 * S, y - hh]]); if (R() < .75) box(c, '#ffd87a', x + hw * .25, y - hh * .65, 7 * S, 8 * S); });
    ridge(c, w, h, h * .8, h * .03, 60 * S, d ? '#121a1e' : '#1e2a2a', 33);
    // patio
    box(c, vgrad(c, gy, h, d ? '#2a3424' : '#3e5434', d ? '#1a2216' : '#2a3a22'), 0, gy, w, h - gy); box(c, d ? '#3a4a30' : '#5a7444', 0, gy, w, 3 * S);
    c.fillStyle = d ? 'rgba(120,90,70,.35)' : 'rgba(170,120,90,.45)'; c.beginPath(); for (let x = 0; x < w; x += 46 * S) c.rect(x + 3 * S, gy + (h - gy) * .45, 40 * S, (h - gy) * .5); c.fill();
    // guirnaldas (la base; las luces se mueven en vivo)
    g.gar.forEach(([y0, s], k) => { c.lineCap = 'round'; c.beginPath(); for (let x = 0; x <= w; x += 16) c.lineTo(x, sag(x, w, y0, s)); c.strokeStyle = pen[k % 3]; c.lineWidth = 8 * S; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2 * S; c.stroke(); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1.5 * S; c.beginPath(); for (let x = 0; x <= w; x += 9 * S) { const y = sag(x, w, y0, s); c.moveTo(x, y - 4 * S); c.lineTo(x + 4 * S, y + 4 * S); } c.stroke(); });
    // árbol de pascua
    const T = g.tree, th = T.h, tx = T.x, ty = T.y; shadow(c, tx + 10 * S, ty + 2 * S, th * .3);
    rbox(c, '#a8462a', tx - th * .08, ty - th * .1, th * .16, th * .1, 3 * S); box(c, '#5a3a1e', tx - th * .03, ty - th * .16, th * .06, th * .06);
    [[.0, .42], [.25, .34], [.48, .26], [.68, .18]].forEach(([v, half]) => { const yb = ty - th * .14 - th * v * .7, top = yb - th * .34; poly(c, d ? '#164a26' : '#1f6a34', [[tx - th * half, yb], [tx, top], [tx + th * half, yb]]); poly(c, d ? '#0e3a1c' : '#175428', [[tx, top], [tx + th * half, yb], [tx + th * half * .2, yb]]); poly(c, 'rgba(255,255,255,.12)', [[tx, top], [tx - th * half * .5, yb - th * .17], [tx - th * half * .3, yb - th * .17]]); });
    c.fillStyle = '#f2c21a'; c.beginPath(); starPath(c, tx, ty - th * .94, th * .07); c.fill();
    // mesa con pan de pascua
    const mx2 = g.table.x, fy = g.fy, tw = 130 * S; shadow(c, mx2 + 8 * S, fy + 2 * S, tw * .5);
    box(c, '#5a3a22', mx2 - tw * .4, fy - 50 * S, 6 * S, 50 * S); box(c, '#5a3a22', mx2 + tw * .4 - 6 * S, fy - 50 * S, 6 * S, 50 * S);
    rbox(c, '#c4122f', mx2 - tw / 2, fy - 62 * S, tw, 26 * S, 4 * S); box(c, '#9a0e24', mx2 + tw * .3, fy - 62 * S, tw * .2, 26 * S); c.fillStyle = '#fff'; c.beginPath(); for (let x = mx2 - tw / 2 + 5 * S; x < mx2 + tw / 2; x += 10 * S) { c.moveTo(x + 4 * S, fy - 36 * S); c.arc(x, fy - 36 * S, 4 * S, 0, PI); } c.fill();
    c.fillStyle = '#6a3414'; c.beginPath(); c.ellipse(mx2 - 18 * S, fy - 62 * S, 30 * S, 22 * S, 0, PI, 0); c.fill(); ell(c, 'rgba(255,220,170,.25)', mx2 - 28 * S, fy - 74 * S, 10 * S, 5 * S);
    c.beginPath(); for (let i = 0; i < 12; i++) { const a = PI + R() * PI, q = R() * .8; c.rect(mx2 - 18 * S + Math.cos(a) * 26 * S * q - 2 * S, fy - 62 * S + Math.sin(a) * 18 * S * q - 2 * S, 4 * S, 4 * S); } c.fillStyle = '#e8414a'; c.fill();
    c.beginPath(); for (let i = 0; i < 8; i++) { const a = PI + R() * PI, q = R() * .8; c.rect(mx2 - 18 * S + Math.cos(a) * 26 * S * q - 2 * S, fy - 62 * S + Math.sin(a) * 18 * S * q - 2 * S, 4 * S, 4 * S); } c.fillStyle = '#3ac06a'; c.fill();
    [22, 40].forEach(dx => { rbox(c, 'rgba(230,240,250,.8)', mx2 + dx * S - 7 * S, fy - 86 * S, 14 * S, 24 * S, 2 * S); box(c, '#c89a6a', mx2 + dx * S - 6 * S, fy - 78 * S, 12 * S, 15 * S); });
    box(c, '#f6efe0', mx2 + 54 * S, fy - 90 * S, 6 * S, 28 * S);
  },
  paintLive(c, w, h, t, o) {
    const g = pascuaGeo(w, h), { S } = g, fx = o.fx || {}, k = fx.cueca || 0, wind = fx.wind || 0, pen = (o.season && o.season.pen) || ['#c4122f', '#1f7a3a', '#e8b53a'];
    // fuegos artificiales
    const nb = 3 + Math.round(k * 3);
    for (let b = 0; b < nb; b++) { const per = 3.2 - k, tt = t + b * per / nb, cyc = Math.floor(tt / per), l = (tt % per) / per, R = seeded(cyc * 7 + b * 131 + 1); R();
      const x = w * (.08 + R() * .84), y = (30 + R() * 140) * S, col = ['#ffd84a', '#ff5a7a', '#6ad8ff', '#8aff7a', '#ffffff'][(cyc + b) % 5];
      if (l < .12) { line(c, 'rgba(255,230,180,.7)', 2 * S, [[x, y + (1 - l / .12) * 160 * S], [x, y + (1 - l / .12) * 160 * S + 14 * S]]); continue; }
      const e = (l - .12) / .88, rr = (20 + e * 60) * S, fall = e * e * 26 * S; c.globalAlpha = 1 - e; c.strokeStyle = col; c.lineWidth = 2.2 * S; c.lineCap = 'round'; c.beginPath();
      for (let i = 0; i < 14; i++) { const a = i * TAU / 14; c.moveTo(x + Math.cos(a) * rr * .7, y + Math.sin(a) * rr * .7 + fall); c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr + fall); } c.stroke(); c.globalAlpha = 1; }
    // luces del árbol
    const sp = 2.5 + k * 4, cols = ['#ff4a4a', '#ffd84a', '#4ad8ff'];
    for (let ci = 0; ci < 3; ci++) { c.fillStyle = cols[ci]; c.beginPath(); g.tl.forEach(L => { if (L.c === ci && Math.sin(t * sp + L.p) > -.3) { c.moveTo(L.x + 3.5 * S, L.y); c.arc(L.x, L.y, 3.5 * S, 0, TAU); } }); c.fill(); }
    c.globalAlpha = .25; c.fillStyle = '#fff0b0'; c.beginPath(); g.tl.forEach(L => { if (Math.sin(t * sp + L.p) > .5) { c.moveTo(L.x + 9 * S, L.y); c.arc(L.x, L.y, 9 * S, 0, TAU); } }); c.fill(); c.globalAlpha = 1;
    // ampolletas de las guirnaldas (se mecen con el viento)
    for (let ci = 0; ci < 3; ci++) { c.fillStyle = ci === 1 ? '#ffe08a' : pen[ci]; c.beginPath(); g.gb.forEach(b => { if (b.c !== ci) return; const on = Math.sin(t * (1.5 + k * 3) + b.p) > -.5, x = b.x + wind * 5 * S + Math.sin(t * 2 + b.p) * S, y = b.y + 5 * S; if (on) { c.moveTo(x + 4 * S, y); c.ellipse(x, y, 4 * S, 5.5 * S, wind * .4, 0, TAU); } }); c.fill(); }
    // vela de la mesa
    const vx = g.table.x + 57 * S, vy = g.fy - 92 * S, f = Math.sin(t * 11) * 1.2 * S + wind * 3 * S; c.globalAlpha = .3; ell(c, '#ffcf6a', vx, vy - 3 * S, 12 * S, 14 * S); c.globalAlpha = 1; poly(c, '#ffb020', [[vx - 3 * S, vy], [vx + f, vy - 12 * S], [vx + 3 * S, vy]]);
  },
};

export const SCENES_A = { fonda, sangucheria, dulces, pascua };

// ================= LADRONES =================
// Centrados en (0,0), de unos s px de largo, mirando a la derecha. La comida la pone el motor en (s*.45, -s*.05).
function legs(c, k, t, xs, col, len, lw) { c.strokeStyle = col; c.lineWidth = lw * k; c.lineCap = 'round'; c.beginPath(); xs.forEach(([x, ph]) => { const a = Math.sin(t * 9 + ph) * .5; c.moveTo(x * k, 2 * k); c.lineTo(x * k + Math.sin(a) * len * k, 2 * k + Math.cos(a) * len * k); }); c.stroke(); }
export const THIEVES_A = {
  quiltro: (c, s, t) => {
    const k = s / 100, bob = Math.abs(Math.cos(t * 9)) * 2 * k, wag = Math.sin(t * 14) * 6 * k;
    c.save(); c.translate(0, -bob);
    line(c, '#7a4a22', 6 * k, [[-38 * k, -14 * k], [-50 * k, -26 * k + wag * .3], [-46 * k + wag, -38 * k]]);
    legs(c, k, t, [[-28, PI], [24, 0]], '#6a4020', 20, 6);
    ell(c, '#9a6a3a', 0, -12 * k, 40 * k, 16 * k); ell(c, '#c89a62', 2 * k, -4 * k, 30 * k, 8 * k); ell(c, '#b07c48', -8 * k, -20 * k, 26 * k, 6 * k);
    ell(c, '#5a3a1e', -16 * k, -15 * k, 9 * k, 7 * k); ell(c, '#5a3a1e', 10 * k, -9 * k, 6 * k, 5 * k);
    legs(c, k, t, [[-22, 0], [30, PI]], '#8a5a2e', 20, 6);
    ell(c, '#9a6a3a', 34 * k, -20 * k, 13 * k, 12 * k); ell(c, '#c89a62', 46 * k, -13 * k, 10 * k, 6 * k); ell(c, '#1a1410', 55 * k, -15 * k, 3 * k, 2.5 * k);
    ell(c, '#5a3a1e', 28 * k, -24 * k, 5 * k, 10 * k, .5); ell(c, '#1a1410', 39 * k, -24 * k, 2 * k, 2 * k);
    poly(c, '#d42a22', [[22 * k, -28 * k], [30 * k, -12 * k], [24 * k, -2 * k], [17 * k, -14 * k]]); poly(c, '#a81a14', [[24 * k, -2 * k], [30 * k, -12 * k], [27 * k, -10 * k]]);
    c.restore();
  },
  gato: (c, s, t) => {
    const k = s / 100, bob = Math.abs(Math.cos(t * 9)) * 1.5 * k, sw = Math.sin(t * 3) * 5 * k;
    c.save(); c.translate(0, -bob);
    line(c, '#e8862a', 6 * k, [[-34 * k, -12 * k], [-48 * k, -24 * k], [-46 * k + sw, -44 * k], [-38 * k + sw, -50 * k]]);
    line(c, '#b85a14', 6.5 * k, [[-46 * k + sw * .9, -36 * k], [-46 * k + sw, -40 * k]]);
    legs(c, k, t, [[-24, PI], [22, 0]], '#c06a1e', 18, 5);
    ell(c, '#e8862a', 0, -12 * k, 36 * k, 13 * k); ell(c, '#fbe2c0', 4 * k, -5 * k, 26 * k, 6 * k);
    c.strokeStyle = '#b85a14'; c.lineWidth = 4 * k; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 4; i++) { const x = -22 * k + i * 12 * k; c.moveTo(x, -24 * k); c.lineTo(x + 3 * k, -14 * k); } c.stroke();
    legs(c, k, t, [[-18, 0], [28, PI]], '#e8862a', 18, 5);
    ell(c, '#e8862a', 36 * k, -18 * k, 12 * k, 11 * k);
    poly(c, '#e8862a', [[27 * k, -24 * k], [29 * k, -37 * k], [36 * k, -28 * k]]); poly(c, '#e8862a', [[38 * k, -28 * k], [44 * k, -38 * k], [46 * k, -24 * k]]); poly(c, '#f6a8a0', [[29 * k, -26 * k], [30 * k, -33 * k], [34 * k, -28 * k]]);
    line(c, '#b85a14', 2.5 * k, [[32 * k, -27 * k], [34 * k, -22 * k]]); line(c, '#b85a14', 2.5 * k, [[38 * k, -28 * k], [38 * k, -23 * k]]);
    ell(c, '#fbe2c0', 44 * k, -12 * k, 6 * k, 4.5 * k); ell(c, '#e85a6a', 48 * k, -14 * k, 1.8 * k, 1.4 * k); ell(c, '#3a8a2a', 42 * k, -20 * k, 2.2 * k, 2.6 * k); ell(c, '#111', 42.5 * k, -20 * k, .9 * k, 2.2 * k);
    line(c, 'rgba(255,255,255,.8)', .8 * k, [[46 * k, -12 * k], [56 * k, -14 * k]]); line(c, 'rgba(255,255,255,.8)', .8 * k, [[46 * k, -11 * k], [56 * k, -9 * k]]);
    c.restore();
  },
};
