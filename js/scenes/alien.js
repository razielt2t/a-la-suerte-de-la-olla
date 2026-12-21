// Escenario de la cantina galáctica: noche en otro planeta, cielo morado con un planeta anillado y dos lunas,
// una cantina con cúpula y letrero de neón con dibujos (sin letras), un platillo volador estacionado y plantas raras.
// Misma forma que js/scenes/japon.js: paintStatic(c, w, h, o) una vez (queda en caché), paintLive(c, w, h, t, o) cada cuadro.
// o = { dark, season, fx: {cueca, wind, quake} }. El centro lo tapa el juego: el interés va arriba, abajo y en los bordes.
const PI = Math.PI, TAU = PI * 2;
const seeded = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const vgrad = (c, y0, y1, a, b) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
const box = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const ell = (c, col, x, y, rx, ry, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };
const poly = (c, col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill(); };
const line = (c, col, lw, pts) => { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); };
const shadow = (c, x, y, rx) => ell(c, 'rgba(0,0,0,.28)', x, y, rx, rx * .2);
const halo = (c, x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
const memo = f => { let k, v; return (w, h) => { const q = w + 'x' + h; if (q !== k) { k = q; v = f(w, h); } return v; }; };
const base = (w, h) => ({ S: clamp(h / 800, .8, 1.3), gy: h * .85, mob: w / h < .8 });
function ridge(c, w, h, y, amp, step, col, seed) {
  const R = seeded(seed), p = []; for (let x = -step; x <= w + step * 2; x += step) p.push([x, y - R() * amp]);
  c.fillStyle = col; c.beginPath(); c.moveTo(-step, h); c.lineTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length; i++) c.quadraticCurveTo(p[i - 1][0], p[i - 1][1], (p[i - 1][0] + p[i][0]) / 2, (p[i - 1][1] + p[i][1]) / 2);
  c.lineTo(w + step * 2, h); c.closePath(); c.fill();
}
function stars(c, w, h, n, seed, col = '#fff') { const R = seeded(seed); c.fillStyle = col; c.beginPath(); for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, r = .6 + R() * 1.4; c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fill(); }
function dots(c, col, list) { c.fillStyle = col; c.beginPath(); for (const [x, y, r] of list) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fill(); }
const NEON = ['#ff5ad8', '#5af0ff', '#9aff5a', '#ffe84a'];

const alienGeo = memo((w, h) => {
  const g = base(w, h), { S, gy } = g, R = seeded(5151);
  g.wire = 16 * S; g.sag = 22 * S; g.span = w / (g.mob ? 2 : 3);
  g.bulbs = []; for (let x = 10 * S, i = 0; x < w; x += 30 * S, i++) g.bulbs.push({ x, y: g.wire + g.sag * Math.sin(PI * ((x % g.span) / g.span)), c: i % 4, p: R() * TAU });
  g.pl = { x: w * (g.mob ? .72 : .78), y: clamp(h * .19, 100 * S, 180 * S), r: clamp(Math.min(w, h) * .11, 40 * S, 100 * S) };
  g.moons = [{ x: w * (g.mob ? .18 : .12), y: clamp(h * .12, 70 * S, 110 * S), r: 20 * S }, { x: w * (g.mob ? .38 : .26), y: clamp(h * .07, 50 * S, 70 * S), r: 9 * S }];
  g.lw = clamp(w * .17, 74 * S, 220 * S); g.top = h * .46;
  g.sign = { x: g.lw * .5, y: g.top + 26 * S, w: clamp(g.lw * .56, 40 * S, 74 * S) }; g.sign.h = g.sign.w * 2.3;
  g.ufo = { x: w - clamp(w * .13, 56 * S, 170 * S), y: gy - 34 * S, r: clamp(w * .085, 38 * S, 88 * S) };
  g.fy = gy + (h - gy) * .55;
  g.tw = Array.from({ length: 24 }, () => ({ x: R() * w, y: R() * h * .42, r: (1 + R() * 1.6) * S, f: 1.5 + R() * 3, p: R() * TAU }));
  g.stalk = [.03, .1, .2, .33, .67, .8, .93, .985].map((u, i) => ({ x: u * w, y: h - (2 + R() * 10) * S, L: (34 + R() * 46) * S, c: i % 3, p: R() * TAU }));
  g.spore = Array.from({ length: 14 }, () => ({ x: R(), y: R(), v: (8 + R() * 10) * S, a: (6 + R() * 10) * S, f: .5 + R(), p: R() * TAU }));
  return g;
});

// planta rara: tallo gordo con brazos redondos y lunares que brillan
function cactus(c, x, y, s, col, spot) {
  line(c, col, 16 * s, [[x, y], [x, y - 52 * s]]); line(c, col, 11 * s, [[x, y - 22 * s], [x - 16 * s, y - 30 * s], [x - 16 * s, y - 44 * s]]); line(c, col, 11 * s, [[x, y - 30 * s], [x + 15 * s, y - 36 * s], [x + 15 * s, y - 50 * s]]);
  dots(c, spot, [[x - 3 * s, y - 14 * s, 2.4 * s], [x + 3 * s, y - 34 * s, 2 * s], [x - 16 * s, y - 42 * s, 2 * s], [x + 15 * s, y - 48 * s, 2 * s], [x + 2 * s, y - 50 * s, 2.6 * s]]);
}
// dibujos del letrero en tubos de neón (copa, planeta, estrella); a = brillo
function neonSign(c, X, Y, W, a, S) {
  const u = W / 2, sets = [
    (col, lw) => line(c, col, lw, [[X - u * .55, Y + u * .3], [X + u * .55, Y + u * .3], [X, Y + u * .95], [X - u * .55, Y + u * .3]]),
    (col, lw) => line(c, col, lw, [[X, Y + u * .95], [X, Y + u * 1.45], [X - u * .35, Y + u * 1.5], [X + u * .35, Y + u * 1.5]]),
    (col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.arc(X, Y + u * 2.55, u * .38, 0, TAU); c.stroke(); c.beginPath(); c.ellipse(X, Y + u * 2.55, u * .78, u * .2, -.3, 0, TAU); c.stroke(); },
    (col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (let i = 0; i <= 10; i++) { const q = i % 2 ? u * .22 : u * .5, b = -PI / 2 + i * PI / 5; c.lineTo(X + Math.cos(b) * q, Y + u * 3.75 + Math.sin(b) * q); } c.stroke(); },
  ];
  const cols = [NEON[0], NEON[0], NEON[1], NEON[3]];
  sets.forEach((f, i) => { const k = a[i] ?? 1; c.globalAlpha = .28 * k; f(cols[i], 7 * S); c.globalAlpha = k; f(cols[i], 2.4 * S); f('rgba(255,255,255,.7)', .9 * S); });
  c.globalAlpha = 1;
}

export const alien = {
  name: 'Noche en la cantina galáctica',
  paintStatic(c, w, h, o) {
    const g = alienGeo(w, h), { S, gy } = g, d = o.dark, R = seeded(5153);
    // cielo morado, nebulosas y estrellas
    box(c, vgrad(c, 0, gy, d ? '#07031c' : '#2a1468', d ? '#2e0e4a' : '#b04a9a'), 0, 0, w, h);
    halo(c, w * .3, h * .3, w * .35, d ? 'rgba(90,240,255,.1)' : 'rgba(90,240,255,.14)'); halo(c, w * .62, h * .12, w * .3, 'rgba(255,90,216,.12)');
    stars(c, w, h * .55, d ? 140 : 70, 23, 'rgba(255,255,255,.75)'); stars(c, w, h * .4, 18, 29, 'rgba(160,255,240,.8)');
    // dos lunas
    for (const [i, M] of g.moons.entries()) { halo(c, M.x, M.y, M.r * 2.6, i ? 'rgba(255,150,220,.25)' : 'rgba(200,255,170,.25)'); ell(c, i ? '#ffb0e0' : '#d8ffb8', M.x, M.y, M.r, M.r); if (!i) { ell(c, 'rgba(90,150,80,.35)', M.x - M.r * .3, M.y - M.r * .2, M.r * .25, M.r * .2); ell(c, 'rgba(90,150,80,.3)', M.x + M.r * .3, M.y + M.r * .3, M.r * .2, M.r * .15); } }
    // planeta grande con anillo (mitad de atrás, planeta, mitad de adelante)
    const P = g.pl, ring = (a0, a1) => { for (const [col, lw, k] of [['#5ad8e8', P.r * .2, 1.85], ['#c8fcff', P.r * .07, 1.72], ['#3a9ab8', P.r * .05, 2.02]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.ellipse(P.x, P.y, P.r * k, P.r * k * .24, -.28, a0, a1); c.stroke(); } };
    halo(c, P.x, P.y, P.r * 2.4, 'rgba(255,170,110,.22)'); ring(PI, TAU);
    c.save(); c.beginPath(); c.arc(P.x, P.y, P.r, 0, TAU); c.clip();
    box(c, '#ffa45a', P.x - P.r, P.y - P.r, P.r * 2, P.r * 2);
    for (const [dy, th, col] of [[-.55, .16, '#ffd08a'], [-.18, .2, '#e8603a'], [.2, .12, '#ffc070'], [.5, .22, '#c8402a']]) ell(c, col, P.x, P.y + dy * P.r, P.r * 1.3, th * P.r, -.28);
    const sh = c.createRadialGradient(P.x - P.r * .4, P.y - P.r * .4, P.r * .2, P.x, P.y, P.r * 1.1); sh.addColorStop(0, 'rgba(255,255,255,.18)'); sh.addColorStop(1, 'rgba(40,0,60,.55)'); c.fillStyle = sh; c.fillRect(P.x - P.r, P.y - P.r, P.r * 2, P.r * 2);
    c.restore(); ring(0, PI);
    // mesetas lejanas y suelo
    ridge(c, w, h, h * .7, h * .07, 70 * S, d ? '#2a1450' : '#5a2a7a', 61);
    ridge(c, w, h, h * .77, h * .05, 44 * S, d ? '#1a0e38' : '#3a1a5e', 62);
    box(c, vgrad(c, gy - 20 * S, h, d ? '#1e3a4a' : '#2e6a6a', d ? '#0e1424' : '#1a2a3a'), 0, gy - 20 * S, w, h - gy + 20 * S);
    for (let i = 0; i < 7; i++) { const x = w * (.08 + i * .14) + (R() - .5) * 30 * S, y = gy + (h - gy) * (.25 + R() * .5), r = (14 + R() * 16) * S; ell(c, 'rgba(0,0,0,.25)', x, y, r, r * .3); ell(c, 'rgba(120,255,230,.1)', x, y - r * .06, r * .8, r * .2); }
    dots(c, d ? '#7a5aa8' : '#9a7ac8', Array.from({ length: 16 }, () => [R() * w, gy + R() * (h - gy), (2 + R() * 5) * S]));
    // platillo: sombra en el suelo (el platillo se dibuja vivo)
    shadow(c, g.ufo.x, gy + 4 * S, g.ufo.r * 1.1);
    // cantina con cúpula a la izquierda
    const lw = g.lw, top = g.top;
    box(c, d ? '#2a1a4a' : '#43307a', 0, top, lw, gy - top + 4 * S);
    ell(c, d ? '#3a2466' : '#5a3a9a', lw * .42, top, lw * .66, lw * .42);
    ell(c, 'rgba(255,255,255,.1)', lw * .3, top - lw * .2, lw * .3, lw * .12, -.2);
    box(c, d ? '#1a0e30' : '#2a1a4e', 0, top - 4 * S, lw + 6 * S, 8 * S);
    line(c, '#c8d0e0', 3 * S, [[lw * .55, top - lw * .38], [lw * .7, top - lw * .62]]);
    box(c, d ? '#3a2466' : '#5a3a9a', lw - 10 * S, top, 10 * S, gy - top + 4 * S);
    const sg = g.sign; c.fillStyle = '#120820'; c.beginPath(); c.roundRect(sg.x - sg.w / 2, sg.y, sg.w, sg.h, 8 * S); c.fill();
    neonSign(c, sg.x, sg.y + sg.w * .2, sg.w * .8, [.25, .25, .25, .25], S);
    const wy = sg.y + sg.h + 26 * S, dh = Math.min(70 * S, gy - wy - 20 * S);
    if (dh > 30 * S) { const dw = lw * .4, dx = lw * .5 - dw / 2, dy = gy - dh; halo(c, dx + dw / 2, gy - dh / 2, dh, 'rgba(255,220,120,.25)'); c.fillStyle = '#ffd27a'; c.beginPath(); c.roundRect(dx, dy, dw, dh, [dw / 2, dw / 2, 0, 0]); c.fill(); c.strokeStyle = '#1a0e30'; c.lineWidth = 3 * S; c.stroke(); }
    box(c, d ? '#4a4a62' : '#6a6a8a', 0, gy - 2 * S, lw + 10 * S, 8 * S);
    // plantas raras quietas en los bordes de abajo
    cactus(c, lw + 22 * S, gy + 10 * S, S, d ? '#2a8a6a' : '#3ab88a', '#b8ffe8');
    cactus(c, w - 18 * S, h - 4 * S, S * 1.2, d ? '#7a2a8a' : '#a83ab8', '#ffb8f0');
    cactus(c, w * .44, h - 2 * S, S * .7, d ? '#2a6a8a' : '#3a8ab8', '#c8fcff');
    // cable de luces arriba
    c.strokeStyle = '#120820'; c.lineWidth = 1.6 * S; c.beginPath(); for (let x = 0; x <= w; x += 6 * S) c.lineTo(x, g.wire + g.sag * Math.sin(PI * ((x % g.span) / g.span))); c.stroke();
  },
  paintLive(c, w, h, t, o) {
    const g = alienGeo(w, h), { S, gy } = g, fx = o.fx || {}, k = fx.cueca || 0, wind = fx.wind || 0, q = fx.quake || 0, d = o.dark;
    const shk = q ? Math.sin(t * 47) * q * 3 * S : 0;
    // estrellas que titilan
    c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath();
    for (const s of g.tw) { const r = s.r * (.3 + .7 * Math.max(0, Math.sin(t * s.f + s.p))); c.moveTo(s.x + r, s.y); c.arc(s.x, s.y, r, 0, TAU); } c.fill();
    // ampolletas del cable: cambian de color en cadena (más rápido con la cueca)
    const step = Math.floor(t * (2 + k * 4));
    for (let ci = 0; ci < 4; ci++) {
      const L = g.bulbs.filter((b, i) => (b.c + step) % 4 === ci).map(b => [b.x + Math.sin(t * 2 + b.p) * wind * 6 * S + shk, b.y + 5 * S + Math.abs(shk) * .5]);
      c.globalAlpha = d ? .3 : .22; dots(c, NEON[ci], L.map(([x, y]) => [x, y, 9 * S])); c.globalAlpha = 1; dots(c, NEON[ci], L.map(([x, y]) => [x, y, 3.4 * S]));
    }
    // letrero de neón que parpadea a ratos
    const sg = g.sign, fl = i => (Math.sin(t * 13 + i * 2.1) > .93 ? .25 : .85 + .15 * Math.sin(t * 3 + i));
    neonSign(c, sg.x, sg.y + sg.w * .2, sg.w * .8, [fl(0), fl(0), fl(1), fl(2)], S);
    // luz de la antena de la cúpula
    const ax = g.lw * .7, ay = g.top - g.lw * .62, bl = Math.sin(t * 4) > 0 ? 1 : .25;
    halo(c, ax, ay, 14 * S * bl, 'rgba(255,90,216,.6)'); ell(c, '#ff8ae0', ax, ay, 4 * S, 4 * S);
    // platillo volador estacionado: flota apenas, rayo que pulsa y luces que corren
    const U = g.ufo, ux = U.x + shk, uy = U.y + Math.sin(t * 1.6) * 4 * S, r = U.r, pb = .5 + .5 * Math.sin(t * 5);
    const bg = c.createLinearGradient(0, uy, 0, gy + 6 * S); bg.addColorStop(0, `rgba(140,255,240,${.35 + pb * .2})`); bg.addColorStop(1, 'rgba(140,255,240,0)');
    poly(c, bg, [[ux - r * .3, uy + r * .1], [ux + r * .3, uy + r * .1], [ux + r * .75, gy + 6 * S], [ux - r * .75, gy + 6 * S]]);
    ell(c, d ? '#c8fcff' : '#e0feff', ux, uy - r * .18, r * .42, r * .38); ell(c, 'rgba(255,255,255,.6)', ux - r * .14, uy - r * .3, r * .1, r * .14, -.4);
    ell(c, '#8a92b8', ux, uy, r, r * .26); ell(c, '#b8c0de', ux, uy - r * .06, r * .92, r * .14); ell(c, '#5a6288', ux, uy + r * .12, r * .55, r * .1);
    const on = Math.floor(t * 8) % 7; for (let i = 0; i < 7; i++) { const lx = ux + (i - 3) * r * .26, ly = uy + r * .05 + (1 - Math.abs(i - 3) / 3) * r * .06; ell(c, i === on ? '#fffbe0' : NEON[i % 4], lx, ly, 3 * S, 3 * S); }
    // tallos raros que se mecen con globitos de luz en la punta
    const sw = 6 + k * 10;
    for (let ci = 0; ci < 3; ci++) {
      const col = ['#9aff5a', '#ff7ae0', '#6af2ff'][ci], L = g.stalk.filter(s => s.c === ci).map(s => { const dx = Math.sin(t * (1.2 + k * 2) + s.p) * sw * S + wind * 30 * S + shk; return [s.x, s.y, s.x + dx * .4, s.y - s.L * .55, s.x + dx, s.y - s.L, s.p]; });
      c.strokeStyle = ['#3a8a3a', '#8a3a8a', '#2a7a9a'][ci]; c.lineWidth = 4 * S; c.lineCap = 'round'; c.beginPath(); for (const [x0, y0, cx, cy, x1, y1] of L) { c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); } c.stroke();
      c.globalAlpha = .3; dots(c, col, L.map(a => [a[4], a[5], (11 + 3 * Math.sin(t * 3 + a[6])) * S])); c.globalAlpha = 1; dots(c, col, L.map(a => [a[4], a[5], 5 * S]));
    }
    // esporas brillantes que suben despacio
    const n = 8 + Math.round(k * 6), H2 = h * .5; c.fillStyle = 'rgba(200,255,220,.8)'; c.beginPath();
    for (let i = 0; i < n; i++) { const s = g.spore[i], y = h - (s.y * H2 + t * s.v) % H2, x = s.x * w + Math.sin(t * s.f + s.p) * s.a + wind * 20 * S, rr = 1.6 * S * (.6 + .4 * Math.sin(t * 4 + s.p)); c.moveTo(x + rr, y); c.arc(x, y, rr, 0, TAU); } c.fill();
  },
};
