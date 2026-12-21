// Escenario de fondo: noche en una pequeña izakaya con jardín.
// paintStatic(c, w, h, o): todo lo quieto, una vez (queda en caché). paintLive(c, w, h, t, o): solo lo que se mueve, barato.
// o = { dark, season, fx: {cueca, wind, quake} }. Luz desde arriba a la izquierda.
// El centro lo tapa el juego: el interés va arriba (alero, noren y faroles), abajo (jardín) y en los bordes (celosía y cerezo).

const PI = Math.PI, TAU = PI * 2;
const seeded = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const vgrad = (c, y0, y1, a, b) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
const box = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const ell = (c, col, x, y, rx, ry, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };
const poly = (c, col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill(); };
const line = (c, col, lw, pts) => { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); };
const shadow = (c, x, y, rx) => ell(c, 'rgba(0,0,0,.25)', x, y, rx, rx * .2);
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
// muchas bolitas de un color en un solo fill
function dots(c, col, list) { c.fillStyle = col; c.beginPath(); for (const [x, y, r] of list) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fill(); }

const japonGeo = memo((w, h) => {
  const g = base(w, h), { S, gy } = g, R = seeded(907);
  g.beam = 40 * S;
  g.nw = clamp(w * .34, 140 * S, 360 * S); g.nx = w / 2; g.nh = clamp(h * .1, 56 * S, 84 * S); g.np = g.mob ? 3 : 4;
  g.lan = []; const step = (g.mob ? 50 : 64) * S;
  for (let x = 26 * S, i = 0; x < w - 14 * S; x += step, i++) { if (Math.abs(x - g.nx) < g.nw / 2 + 20 * S) continue; g.lan.push({ x, L: (i % 2 ? 24 : 10) * S + R() * 6 * S, red: i % 3 !== 1, p: R() * 6, k: i % 2 ? .88 : 1 }); }
  g.lat = clamp(w * .13, 52 * S, 190 * S);
  g.moon = { x: g.mob ? w * .7 : w * .74, y: g.beam + clamp(h * .17, 90 * S, 150 * S), r: clamp(Math.min(w, h) * .11, 40 * S, 92 * S) };
  g.tree = { x: w - clamp(w * .06, 24 * S, 90 * S) };
  g.canopy = { x: g.tree.x - clamp(w * .06, 20 * S, 80 * S), y: h * .36, r: clamp(w * .13, 52 * S, 170 * S) };
  g.fence = gy - 48 * S;
  g.fy = gy + (h - gy) * .55;
  g.aka = { x: g.lat * .5, y: g.fence - 40 * S };
  g.toro = { x: w - clamp(w * .12, 46 * S, 150 * S), y: g.fy + 6 * S };
  g.blos = []; for (let i = 0; i < 70; i++) { const a = R() * TAU, q = Math.sqrt(R()); g.blos.push([g.canopy.x + Math.cos(a) * q * g.canopy.r * 1.3, g.canopy.y + Math.sin(a) * q * g.canopy.r * .8, (8 + R() * 14) * S, i % 3]); }
  g.pet = Array.from({ length: 42 }, (_, i) => ({ x: R(), y: R(), v: (14 + R() * 16) * S, a: (6 + R() * 14) * S, f: .6 + R() * .9, p: R() * TAU, r: (3 + R() * 2.5) * S, c: i % 3 === 0 }));
  return g;
});

// farolito de papel (chochin) colgado de (x, y) con cordel L, girado a radianes
function chochin(c, x, y, L, rw, rh, a, red, S, glow) {
  c.save(); c.translate(x, y); c.rotate(a);
  const cy = L + rh;
  halo(c, 0, cy, rw * glow, red ? 'rgba(255,150,70,.5)' : 'rgba(255,220,150,.5)');
  line(c, '#1a1410', 1.4 * S, [[0, 0], [0, L]]);
  ell(c, red ? '#e8322a' : '#fff0d0', 0, cy, rw, rh);
  ell(c, red ? '#ff7a44' : '#fffcf2', -rw * .12, cy - rh * .05, rw * .55, rh * .7);
  if (!red) box(c, '#d8322a', -rw, cy - rh * .14, rw * 2, rh * .28);
  c.strokeStyle = red ? 'rgba(90,0,0,.45)' : 'rgba(120,70,30,.35)'; c.lineWidth = 1.2 * S; c.beginPath();
  for (const u of [-.66, -.33, 0, .33, .66]) { const hw = rw * Math.sqrt(1 - u * u); c.moveTo(-hw, cy + u * rh); c.quadraticCurveTo(0, cy + u * rh + rh * .08, hw, cy + u * rh); } c.stroke();
  box(c, '#1a1410', -rw * .55, cy - rh - 3 * S, rw * 1.1, 5 * S); box(c, '#1a1410', -rw * .55, cy + rh - 2 * S, rw * 1.1, 5 * S);
  line(c, red ? '#c41a1a' : '#e8b53a', 2 * S, [[0, cy + rh + 3 * S], [0, cy + rh + 10 * S]]);
  c.restore();
}

export const japon = {
  name: 'Noche en la izakaya',
  paintStatic(c, w, h, o) {
    const g = japonGeo(w, h), { S, gy } = g, d = o.dark, R = seeded(913);
    // cielo, estrellas y luna grande
    box(c, vgrad(c, 0, gy, d ? '#080c28' : '#272c6a', d ? '#36203e' : '#e08a78'), 0, 0, w, h);
    stars(c, w, h * .45, d ? 110 : 50, 17, 'rgba(255,255,255,.8)');
    const M = g.moon; halo(c, M.x, M.y, M.r * 2.6, d ? 'rgba(255,236,190,.28)' : 'rgba(255,240,210,.35)');
    ell(c, '#fff2cc', M.x, M.y, M.r, M.r); ell(c, 'rgba(220,196,140,.35)', M.x - M.r * .3, M.y - M.r * .2, M.r * .22, M.r * .18); ell(c, 'rgba(220,196,140,.3)', M.x + M.r * .25, M.y + M.r * .3, M.r * .3, M.r * .2); ell(c, 'rgba(220,196,140,.28)', M.x + M.r * .35, M.y - M.r * .35, M.r * .12, M.r * .1);
    // monte nevado lejano y cerros
    const fx = w * (g.mob ? .3 : .34), fb = h * .66, fh = clamp(h * .2, 110 * S, 200 * S), fw = fh * 2.2;
    poly(c, d ? '#262c58' : '#55588e', [[fx - fw, fb], [fx - fh * .18, fb - fh], [fx + fh * .18, fb - fh], [fx + fw, fb]]);
    poly(c, d ? '#a8b0d4' : '#eef0fa', [[fx - fh * .18, fb - fh], [fx + fh * .18, fb - fh], [fx + fh * .5, fb - fh * .7], [fx + fh * .3, fb - fh * .74], [fx + fh * .12, fb - fh * .66], [fx - fh * .08, fb - fh * .76], [fx - fh * .3, fb - fh * .68], [fx - fh * .5, fb - fh * .7]]);
    ridge(c, w, h, h * .66, h * .05, 80 * S, d ? '#1c2244' : '#3c4078', 41);
    ridge(c, w, h, h * .73, h * .06, 46 * S, d ? '#121830' : '#262a54', 42);
    // cerca de bambú al fondo del jardín
    const fy0 = g.fence; c.fillStyle = d ? '#4e5a2e' : '#7e9040'; c.beginPath(); for (let x = 0; x < w; x += 10 * S) c.rect(x, fy0 + (x / S % 30 < 10 ? 0 : 4 * S), 8 * S, gy - fy0 + 4 * S); c.fill();
    c.fillStyle = d ? '#3a4422' : '#5e6c2c'; c.beginPath(); for (let x = 0; x < w; x += 10 * S) { c.rect(x, fy0 + 18 * S, 8 * S, 2 * S); c.rect(x + 6 * S, fy0, 2 * S, gy - fy0); } c.fill();
    box(c, '#3a2414', 0, fy0 + 12 * S, w, 4 * S); box(c, '#3a2414', 0, fy0 + 32 * S, w, 4 * S);
    // jardín de grava rastrillada, piedras y musgo
    box(c, vgrad(c, gy, h, d ? '#4a4850' : '#9a9286', d ? '#2a2a30' : '#6e685e'), 0, gy, w, h - gy);
    c.strokeStyle = d ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.18)'; c.lineWidth = 2 * S; c.beginPath(); for (let y = gy + 8 * S; y < h; y += 9 * S) { c.moveTo(0, y); for (let x = 0; x <= w; x += 30 * S) c.quadraticCurveTo(x + 7.5 * S, y - 2 * S, x + 15 * S, y), c.quadraticCurveTo(x + 22.5 * S, y + 2 * S, x + 30 * S, y); } c.stroke();
    const st = []; for (let i = 0; i < 6; i++) st.push([w * (.18 + i * .13) + (R() - .5) * 20 * S, g.fy + (i % 2 ? 8 : -4) * S, (20 + R() * 8) * S]);
    st.forEach(([x, y, r]) => { shadow(c, x + 3 * S, y + 4 * S, r); ell(c, d ? '#5a5a64' : '#8a8a94', x, y, r, r * .38); ell(c, d ? '#6e6e7a' : '#a8a8b2', x - r * .2, y - r * .1, r * .6, r * .18); });
    ell(c, d ? '#24402a' : '#3e6a3a', w * .08, h - 8 * S, 46 * S, 14 * S); ell(c, d ? '#2c4a30' : '#4e7e44', w * .5, h - 2 * S, 60 * S, 10 * S);
    // cerezo a la derecha
    const T = g.tree, C = g.canopy, tb = gy + 6 * S;
    shadow(c, T.x, tb, 40 * S);
    poly(c, d ? '#2a1a18' : '#4a2a22', [[T.x - 12 * S, tb], [T.x + 12 * S, tb], [T.x + 4 * S, C.y + C.r * .3], [C.x, C.y], [T.x - 8 * S, C.y + C.r * .5]]);
    line(c, d ? '#2a1a18' : '#4a2a22', 7 * S, [[T.x - 2 * S, C.y + C.r * .4], [C.x - C.r * .7, C.y - C.r * .1], [C.x - C.r * 1.1, C.y - C.r * .3]]);
    line(c, d ? '#2a1a18' : '#4a2a22', 5 * S, [[C.x, C.y], [C.x + C.r * .2, C.y - C.r * .6]]);
    const BC = d ? ['#b86a8a', '#d888a8', '#f0b0c8'] : ['#e890b0', '#f8b4cc', '#ffd6e4'];
    for (let k = 0; k < 3; k++) dots(c, BC[k], g.blos.filter(b => b[3] === k).map(([x, y, r]) => [x, y - k * 3 * S, r * (1 - k * .15)]));
    dots(c, BC[1], Array.from({ length: 30 }, () => [T.x - 80 * S + R() * 140 * S, gy + 4 * S + R() * (h - gy) * .9, (1.5 + R()) * S]));
    // farol de piedra (toro), abajo a la derecha
    const tx = g.toro.x, ty = g.toro.y, sc = d ? ['#5a5a62', '#44444c'] : ['#8e8e96', '#6a6a72'];
    shadow(c, tx + 4 * S, ty, 30 * S);
    box(c, sc[1], tx - 22 * S, ty - 10 * S, 44 * S, 10 * S); box(c, sc[0], tx - 7 * S, ty - 50 * S, 14 * S, 40 * S);
    box(c, sc[0], tx - 18 * S, ty - 58 * S, 36 * S, 8 * S); box(c, sc[1], tx - 15 * S, ty - 86 * S, 30 * S, 28 * S);
    box(c, '#2a1a10', tx - 8 * S, ty - 80 * S, 16 * S, 16 * S);
    poly(c, sc[0], [[tx - 32 * S, ty - 84 * S], [tx + 32 * S, ty - 84 * S], [tx + 14 * S, ty - 102 * S], [tx - 14 * S, ty - 102 * S]]); poly(c, sc[1], [[tx, ty - 102 * S], [tx + 14 * S, ty - 102 * S], [tx + 32 * S, ty - 84 * S], [tx + 10 * S, ty - 84 * S]]);
    ell(c, sc[0], tx, ty - 106 * S, 6 * S, 6 * S);
    // fachada de la izakaya a la izquierda: celosía de madera con papel encendido detrás
    const lw = g.lat;
    box(c, d ? '#2a1a10' : '#3a2416', 0, g.beam, lw, gy - g.beam + 6 * S);
    box(c, vgrad(c, g.beam, gy, '#ffd27a', '#f09a3a'), 6 * S, g.beam + 10 * S, lw - 20 * S, gy - g.beam - 30 * S);
    c.fillStyle = d ? '#2a1a10' : '#3a2416'; c.beginPath(); for (let x = 6 * S + 7 * S; x < lw - 14 * S; x += 9 * S) c.rect(x, g.beam + 10 * S, 3 * S, gy - g.beam - 30 * S); for (let y = g.beam + 10 * S + 26 * S; y < gy - 20 * S; y += 34 * S) c.rect(6 * S, y, lw - 20 * S, 3 * S); c.fill();
    box(c, d ? '#3e2818' : '#5a3a22', lw - 14 * S, g.beam, 14 * S, gy - g.beam + 6 * S); box(c, d ? '#4e3420' : '#7a5230', lw - 14 * S, g.beam, 4 * S, gy - g.beam + 6 * S);
    box(c, d ? '#4a4a52' : '#7a7a82', 0, gy - 20 * S, lw, 26 * S); box(c, 'rgba(255,255,255,.12)', 0, gy - 20 * S, lw, 3 * S);
    // alero de tejas arriba y viga
    box(c, d ? '#1c1c26' : '#2a2a36', 0, 0, w, g.beam - 10 * S);
    c.fillStyle = d ? '#262634' : '#3a3a4a'; c.beginPath(); for (let x = 0; x < w; x += 12 * S) c.rect(x, 0, 6 * S, g.beam - 16 * S); c.fill();
    dots(c, d ? '#30303e' : '#4a4a5c', Array.from({ length: Math.ceil(w / (16 * S)) + 1 }, (_, i) => [i * 16 * S, g.beam - 14 * S, 6 * S]));
    box(c, d ? '#4a2c18' : '#6a4024', 0, g.beam - 10 * S, w, 10 * S); box(c, d ? '#5e3a20' : '#8a5a30', 0, g.beam - 10 * S, w, 2.5 * S);
    // barra del noren y clavos de los faroles
    box(c, '#8a6a3a', g.nx - g.nw / 2 - 6 * S, g.beam + 1 * S, g.nw + 12 * S, 4 * S);
    dots(c, '#1a1410', g.lan.map(L => [L.x, g.beam + 1 * S, 2 * S]));
    line(c, '#1a1410', 2 * S, [[g.aka.x, g.beam], [g.aka.x, g.aka.y - 10 * S]]);
  },
  paintLive(c, w, h, t, o) {
    const g = japonGeo(w, h), { S } = g, fx = o.fx || {}, k = fx.cueca || 0, wind = fx.wind || 0, d = o.dark;
    // noren: paños índigo que se mecen
    const pw = g.nw / g.np, top = g.beam + 4 * S, bot = top + g.nh;
    for (let i = 0; i < g.np; i++) {
      const x0 = g.nx - g.nw / 2 + i * pw + 1.5 * S, x1 = x0 + pw - 3 * S, dx = Math.sin(t * 1.4 + i * .8) * 2.5 * S + wind * 12 * S;
      poly(c, d ? '#1a2c60' : '#22397a', [[x0, top], [x1, top], [x1 + dx, bot], [x0 + dx, bot]]);
      poly(c, 'rgba(0,0,20,.25)', [[x1 - pw * .3, top], [x1, top], [x1 + dx, bot], [x1 - pw * .3 + dx, bot]]);
      const ex = (x0 + x1) / 2 + dx * .5, ey = top + g.nh * .48, er = Math.min(pw * .22, g.nh * .2);
      c.strokeStyle = '#f4efe2'; c.lineWidth = 2.5 * S; c.beginPath(); c.arc(ex, ey, er, 0, TAU); c.stroke(); ell(c, '#f4efe2', ex, ey, er * .35, er * .35);
      box(c, '#f4efe2', x0 + dx, bot - 5 * S, x1 - x0, 2 * S);
    }
    // faroles colgando del alero
    for (const L of g.lan) chochin(c, L.x, g.beam + 1 * S, L.L, 13 * S * L.k, 18 * S * L.k, Math.sin(t * (1.1 + k * 1.5) + L.p) * (.08 + k * .08) + wind * .35, L.red, S, 3.2);
    // akachochin grande en la entrada
    chochin(c, g.aka.x, g.aka.y - 10 * S, 4 * S, clamp(g.lat * .34, 18 * S, 28 * S), clamp(g.lat * .46, 24 * S, 38 * S), Math.sin(t * .9 + 1) * .05 + wind * .2, true, S, 3.6);
    // luz del farol de piedra
    const fl = .8 + .2 * Math.sin(t * 9) * Math.sin(t * 5.3), tx = g.toro.x, ty = g.toro.y - 72 * S;
    halo(c, tx, ty, 46 * S, `rgba(255,190,90,${.45 * fl})`); box(c, '#ffc860', tx - 7 * S, ty - 7 * S, 14 * S, 14 * S); ell(c, '#fff0b0', tx, ty + 2 * S, 3 * S * fl, 5 * S * fl);
    // pétalos de cerezo que caen despacio
    const n = Math.min(g.pet.length, 26 + Math.round(k * 16)), W2 = w + 40, H2 = h + 40, dr = (10 + wind * 60) * S;
    for (const cc of [false, true]) {
      c.fillStyle = cc ? '#ffe4ee' : '#ffb8d0'; c.beginPath();
      for (let i = 0; i < n; i++) { const p = g.pet[i]; if (p.c !== cc) continue;
        const y = (p.y * H2 + t * p.v) % H2 - 20, x = ((p.x * W2 + t * dr + Math.sin(t * p.f + p.p) * p.a) % W2 + W2) % W2 - 20, rot = t * p.f * 1.5 + p.p;
        c.moveTo(x + Math.cos(rot) * p.r, y + Math.sin(rot) * p.r); c.ellipse(x, y, p.r, p.r * .55, rot, 0, TAU); }
      c.fill();
    }
  },
};
