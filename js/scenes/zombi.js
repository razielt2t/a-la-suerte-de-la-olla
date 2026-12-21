// Escenario de fondo: un bodegón de carretera tapiado en un pueblo abandonado, de noche, con niebla verde.
// paintStatic(c, w, h, o): todo lo quieto, una vez (queda en caché). paintLive(c, w, h, t, o): solo lo que se mueve, barato.
// o = { dark, season, fx: {cueca, wind, quake} }. Luz de la luna arriba a la derecha.
// El centro lo tapa el juego: el interés va arriba (alero y letrero de neón), abajo (tumbas y manitos) y en los bordes (fachada tapiada, faroles, árbol seco).

const PI = Math.PI, TAU = PI * 2;
const seeded = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const vgrad = (c, y0, y1, a, b) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
const box = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const ell = (c, col, x, y, rx, ry, rot = 0) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };
const poly = (c, col, pts) => { c.fillStyle = col; c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill(); };
const line = (c, col, lw, pts) => { c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); };
const halo = (c, x, y, r, col) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
const memo = f => { let k, v; return (w, h) => { const q = w + 'x' + h; if (q !== k) { k = q; v = f(w, h); } return v; }; };
function stars(c, w, h, n, seed, col = '#fff') { const R = seeded(seed); c.fillStyle = col; c.beginPath(); for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, r = .5 + R() * 1.2; c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fill(); }

const zombiGeo = memo((w, h) => {
  const S = clamp(h / 800, .8, 1.3), gy = h * .85, mob = w / h < .8, R = seeded(613), g = { S, gy, mob };
  g.roof = 38 * S;
  g.sw = clamp(w * .36, 150 * S, 340 * S); g.sh = clamp(h * .08, 42 * S, 66 * S); g.sx = w / 2; g.sy = g.roof + 10 * S;
  g.wall = clamp(w * .14, 56 * S, 200 * S);
  g.moon = { x: g.mob ? w * .72 : w * .76, y: g.roof + clamp(h * .15, 80 * S, 140 * S), r: clamp(Math.min(w, h) * .1, 36 * S, 84 * S) };
  g.tree = w - clamp(w * .05, 22 * S, 70 * S);
  g.lamps = [{ x: g.wall + clamp(w * .05, 18 * S, 70 * S), lean: .06, f: false }, { x: w - clamp(w * .17, 64 * S, 230 * S), lean: -.09, f: true }];
  g.lamps.forEach(L => { L.top = h * .3; L.hx = L.x + Math.sin(L.lean) * (gy - L.top) + 26 * S * (L.lean > 0 ? 1 : -1); L.hy = L.top + 8 * S; });
  g.town = []; for (let x = -10 * S; x < w; ) { const bw = (34 + R() * 50) * S; g.town.push({ x, w: bw, h: (40 + R() * 90) * S, a: (R() - .5) * .08, win: R() }); x += bw + (2 + R() * 10) * S; }
  g.graves = []; for (const [fx, k] of [[.04, 1], [.16, .85], [.84, .9], [.95, 1.05]]) g.graves.push({ x: w * fx, y: gy + (h - gy) * (.35 + R() * .25), k: k * S, a: (R() - .5) * .3, t: Math.floor(R() * 3) });
  g.hands = [.1, .27, .5, .73, .9].map((fx, i) => ({ x: w * fx + (R() - .5) * 20 * S, y: h - (6 + R() * 10) * S, k: (i === 2 ? .8 : 1) * S, p: R() * TAU, f: .8 + R() * .7, d: i % 2 ? -1 : 1 }));
  g.fog = Array.from({ length: 7 }, (_, i) => ({ x: R(), y: gy - (20 - i * 14) * S, rx: (120 + R() * 140) * S, ry: (26 + R() * 20) * S, v: (6 + R() * 10) * S, p: R() * TAU }));
  g.bats = Array.from({ length: 3 }, (_, i) => ({ y: g.roof + (60 + i * 34) * S, v: (40 + i * 14) * S, p: R(), a: (8 + R() * 10) * S }));
  return g;
});

// manito zombi que sale de la tierra: (x, y) es la muñeca en el suelo; a = giro, up = cuánto asoma
function zhand(c, x, y, k, a, up, wave, d) {
  c.save(); c.translate(x, y); c.rotate(a);
  const lift = up * 34 * k;
  poly(c, d ? '#4a2a6a' : '#6a3a8a', [[-11 * k, 4 * k], [-10 * k, -lift + 14 * k], [-6 * k, -lift + 10 * k], [-2 * k, -lift + 15 * k], [3 * k, -lift + 10 * k], [7 * k, -lift + 15 * k], [11 * k, -lift + 11 * k], [11 * k, 4 * k]]);
  const skin = d ? '#6ea84a' : '#8ac65a', dk = d ? '#3e6a2a' : '#5a8a3a';
  c.save(); c.translate(0, -lift + 8 * k);
  ell(c, skin, 0, -8 * k, 11 * k, 10 * k);
  for (let i = 0; i < 4; i++) { const fx = (-7.5 + i * 5) * k, L = (13 + (i === 1 || i === 2 ? 3 : 0)) * k, b = Math.sin(wave + i * .6) * .25;
    line(c, skin, 5 * k, [[fx, -12 * k], [fx + Math.sin(b) * L, -12 * k - Math.cos(b) * L]]);
    ell(c, '#a86ad8', fx + Math.sin(b) * L, -12 * k - Math.cos(b) * L, 2 * k, 2.2 * k); }
  line(c, skin, 5 * k, [[-9 * k, -6 * k], [-17 * k, -14 * k]]);
  line(c, dk, 1.4 * k, [[-4 * k, -4 * k], [2 * k, -6 * k]]);
  c.restore(); c.restore();
}
function bat(c, x, y, s, f) { c.beginPath(); c.moveTo(x - 12 * s, y - f * s); c.quadraticCurveTo(x - 6 * s, y - 2 * s, x - 4 * s, y + 2 * s); c.lineTo(x, y - 2 * s); c.lineTo(x + 4 * s, y + 2 * s); c.quadraticCurveTo(x + 6 * s, y - 2 * s, x + 12 * s, y - f * s); c.quadraticCurveTo(x, y + 1 * s, x - 12 * s, y - f * s); c.fill(); }

export const zombi = {
  name: 'El bodegón abandonado',
  paintStatic(c, w, h, o) {
    const g = zombiGeo(w, h), { S, gy } = g, d = o.dark, R = seeded(619);
    // cielo nocturno verde-morado, estrellas y luna llena
    box(c, vgrad(c, 0, gy, d ? '#0a0618' : '#1e1238', d ? '#1a2a22' : '#3e6a4a'), 0, 0, w, h);
    stars(c, w, h * .45, d ? 90 : 45, 29, 'rgba(230,255,230,.75)');
    const M = g.moon; halo(c, M.x, M.y, M.r * 2.8, d ? 'rgba(200,255,190,.22)' : 'rgba(220,255,200,.3)');
    ell(c, '#f4f6d0', M.x, M.y, M.r, M.r);
    for (const [dx, dy, r] of [[-.3, -.2, .22], [.28, .3, .28], [.35, -.35, .12], [-.1, .4, .1]]) ell(c, 'rgba(170,190,140,.35)', M.x + dx * M.r, M.y + dy * M.r, r * M.r, r * M.r * .85);
    // pueblo abandonado: casas chuecas con alguna ventana encendida
    const by = h * .7;
    for (const b of g.town) {
      c.save(); c.translate(b.x + b.w / 2, by); c.rotate(b.a);
      box(c, d ? '#120c1c' : '#22183a', -b.w / 2, -b.h, b.w, b.h + gy - by + 4 * S);
      poly(c, d ? '#120c1c' : '#22183a', [[-b.w / 2 - 4 * S, -b.h], [0, -b.h - b.w * .4], [b.w / 2 + 4 * S, -b.h]]);
      if (b.win > .55) box(c, d ? '#8ab84a' : '#c8e86a', -6 * S, -b.h * .7, 9 * S, 11 * S); else box(c, d ? '#1a1428' : '#2e2446', -6 * S, -b.h * .7, 9 * S, 11 * S);
      c.restore();
    }
    // carretera de asfalto agrietado y tierra en los bordes
    box(c, vgrad(c, gy - 30 * S, h, d ? '#1e1c26' : '#34323e', d ? '#121016' : '#222028'), 0, gy - 30 * S, w, h - gy + 30 * S);
    c.fillStyle = d ? '#8a8a4a' : '#c8c06a'; c.beginPath(); for (let x = 10 * S; x < w; x += 70 * S) c.rect(x, gy - 6 * S, 34 * S, 5 * S); c.fill();
    line(c, d ? '#0a080e' : '#16141c', 1.5 * S, [[w * .3, gy + 10 * S], [w * .34, gy + 24 * S], [w * .31, gy + 40 * S]]);
    line(c, d ? '#0a080e' : '#16141c', 1.5 * S, [[w * .62, gy - 2 * S], [w * .66, gy + 18 * S], [w * .7, gy + 22 * S]]);
    for (const sd of [0, 1]) { const x0 = sd ? w * .78 : 0, x1 = sd ? w : w * .22; poly(c, d ? '#2a1a14' : '#3e2a1e', [[x0, h], [x0, gy + 8 * S], [(x0 + x1) / 2, gy + (sd ? 2 : 14) * S], [x1, gy + 20 * S], [x1, h]]); }
    // tumbas en las esquinas de abajo
    for (const T of g.graves) {
      c.save(); c.translate(T.x, T.y); c.rotate(T.a); const k = T.k, st = d ? ['#5a5868', '#3e3c4a'] : ['#8e8aa2', '#6a6680'];
      ell(c, 'rgba(0,0,0,.3)', 4 * k, 2 * k, 22 * k, 5 * k);
      if (T.t === 0) { c.fillStyle = st[0]; c.beginPath(); c.moveTo(-16 * k, 0); c.lineTo(-16 * k, -26 * k); c.arc(0, -26 * k, 16 * k, PI, 0); c.lineTo(16 * k, 0); c.fill(); }
      else if (T.t === 1) { box(c, st[0], -14 * k, -40 * k, 28 * k, 40 * k); box(c, st[1], 8 * k, -40 * k, 6 * k, 40 * k); }
      else { box(c, st[0], -4 * k, -44 * k, 8 * k, 44 * k); box(c, st[0], -14 * k, -34 * k, 28 * k, 8 * k); }
      c.fillStyle = st[1]; c.font = `bold ${10 * k}px sans-serif`; c.textAlign = 'center'; if (T.t < 2) c.fillText('RIP', 0, -22 * k);
      line(c, '#4a7a3a', 2 * S, [[-12 * k, 0], [-10 * k, -6 * k]]); line(c, '#4a7a3a', 2 * S, [[10 * k, 0], [13 * k, -7 * k]]);
      c.restore();
    }
    // árbol seco a la derecha
    const tx = g.tree, tc = d ? '#120a10' : '#24161e';
    poly(c, tc, [[tx - 14 * S, gy + 10 * S], [tx + 14 * S, gy + 10 * S], [tx + 6 * S, h * .45], [tx - 4 * S, h * .45]]);
    line(c, tc, 7 * S, [[tx, h * .5], [tx - 50 * S, h * .38], [tx - 70 * S, h * .4]]); line(c, tc, 5 * S, [[tx - 50 * S, h * .38], [tx - 62 * S, h * .3]]);
    line(c, tc, 6 * S, [[tx + 2 * S, h * .46], [tx + 24 * S, h * .34], [tx + 18 * S, h * .26]]); line(c, tc, 4 * S, [[tx, h * .45], [tx - 8 * S, h * .32], [tx - 26 * S, h * .26]]);
    // faroles chuecos (la luz se pinta en vivo)
    for (const L of g.lamps) { const lc = d ? '#1a1a22' : '#2e2e3a';
      line(c, lc, 6 * S, [[L.x, gy + 4 * S], [L.x + Math.sin(L.lean) * (gy - L.top), L.top], [L.hx, L.hy]]);
      poly(c, lc, [[L.hx - 12 * S, L.hy], [L.hx + 12 * S, L.hy], [L.hx + 7 * S, L.hy + 8 * S], [L.hx - 7 * S, L.hy + 8 * S]]); box(c, lc, L.x - 7 * S, gy - 4 * S, 14 * S, 10 * S); }
    // fachada del bodegón a la izquierda: tablas, ventanas tapiadas y puerta
    const ww = g.wall, wc = d ? ['#3a2a22', '#2a1e18'] : ['#5a4030', '#44302a'];
    box(c, wc[0], 0, g.roof, ww, gy - g.roof + 6 * S);
    c.fillStyle = wc[1]; c.beginPath(); for (let y = g.roof + 14 * S; y < gy; y += 16 * S) c.rect(0, y, ww, 2 * S); c.fill();
    const wy0 = g.roof + clamp(h * .12, 50 * S, 110 * S), wh = clamp(h * .2, 90 * S, 170 * S), wx = 10 * S, wwid = ww - 26 * S;
    box(c, '#16140e', wx - 4 * S, wy0 - 4 * S, wwid + 8 * S, wh + 8 * S); box(c, vgrad(c, wy0, wy0 + wh, d ? '#1e3a22' : '#2e5a32', d ? '#0a1a0e' : '#163a1c'), wx, wy0, wwid, wh);
    const plank = (x0, y0, x1, y1) => { line(c, d ? '#6a4a2a' : '#9a6e3e', 11 * S, [[x0, y0], [x1, y1]]); line(c, d ? '#7a5a3a' : '#b88a52', 3 * S, [[x0, y0 - 3 * S], [x1, y1 - 3 * S]]); c.fillStyle = '#c8c8d0'; c.beginPath(); c.arc(x0 + (x1 - x0) * .08, y0 + (y1 - y0) * .08, 1.8 * S, 0, TAU); c.arc(x1 - (x1 - x0) * .08, y1 - (y1 - y0) * .08, 1.8 * S, 0, TAU); c.fill(); };
    plank(wx - 6 * S, wy0 + 10 * S, wx + wwid + 6 * S, wy0 + wh - 14 * S); plank(wx - 6 * S, wy0 + wh - 10 * S, wx + wwid + 6 * S, wy0 + 16 * S); plank(wx - 6 * S, wy0 + wh * .5, wx + wwid + 6 * S, wy0 + wh * .46);
    const dy0 = wy0 + wh + 30 * S; if (dy0 < gy - 60 * S) { box(c, d ? '#1e140e' : '#2e1e14', wx, dy0, wwid * .8, gy - dy0); plank(wx - 4 * S, dy0 + 20 * S, wx + wwid * .8 + 4 * S, dy0 + 26 * S); plank(wx - 4 * S, gy - 30 * S, wx + wwid * .8 + 4 * S, gy - 40 * S); }
    box(c, d ? '#4a3a30' : '#6a5444', ww - 8 * S, g.roof, 8 * S, gy - g.roof + 6 * S);
    // alero con tejas de lata caídas y tubo del letrero
    box(c, d ? '#1c1822' : '#2c2634', 0, 0, w, g.roof);
    c.fillStyle = d ? '#26222e' : '#3e3848'; c.beginPath(); for (let x = 0; x < w; x += 14 * S) c.rect(x, 0, 8 * S, g.roof - 8 * S + (R() < .15 ? 8 * S : 0)); c.fill();
    box(c, d ? '#5a2a1e' : '#8a4428', 0, g.roof - 6 * S, w, 6 * S); poly(c, d ? '#5a2a1e' : '#8a4428', [[w * .2, g.roof], [w * .26, g.roof], [w * .25, g.roof + 22 * S]]);
    // letrero apagado (los tubos de neón se encienden en vivo)
    const sx = g.sx - g.sw / 2, sy = g.sy;
    line(c, '#1a1410', 2 * S, [[sx + 14 * S, g.roof], [sx + 14 * S, sy]]); line(c, '#1a1410', 2 * S, [[sx + g.sw - 14 * S, g.roof], [sx + g.sw - 10 * S, sy + 4 * S]]);
    c.save(); c.translate(g.sx, sy + g.sh / 2); c.rotate(.025); box(c, d ? '#100c14' : '#1c1622', -g.sw / 2, -g.sh / 2, g.sw, g.sh);
    c.strokeStyle = d ? '#3a2e44' : '#4e4058'; c.lineWidth = 3 * S; c.strokeRect(-g.sw / 2 + 3 * S, -g.sh / 2 + 3 * S, g.sw - 6 * S, g.sh - 6 * S); c.restore();
  },
  paintLive(c, w, h, t, o) {
    const g = zombiGeo(w, h), { S, gy } = g, fx = o.fx || {}, k = fx.cueca || 0, wind = fx.wind || 0, qk = fx.quake || 0, d = o.dark;
    const jx = qk ? Math.sin(t * 60) * 3 * S * qk : 0, jy = qk ? Math.cos(t * 47) * 2 * S * qk : 0;
    // murciélagos cruzando arriba
    c.fillStyle = d ? '#06040a' : '#120a1a';
    for (const B of g.bats) { const W2 = w + 80 * S, x = ((B.p * W2 + t * B.v * (1 + wind)) % W2) - 40 * S, y = B.y + Math.sin(t * 2 + B.p * 9) * B.a; bat(c, x, y, S, 4 + Math.sin(t * 18 + B.p * 7) * 5); }
    // letrero de neón: BODEGÓN, con una letra que falla
    const word = 'BODEGÓN', fs = g.sh * .62, cw = (g.sw - 24 * S) / word.length, beat = .75 + .25 * Math.sin(t * (4 + k * 10));
    c.save(); c.translate(g.sx + jx, g.sy + g.sh / 2 + jy); c.rotate(.025 + Math.sin(t * 1.3) * qk * .05);
    c.font = `bold ${fs}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (let i = 0; i < word.length; i++) {
      const bad = i === 3 ? (Math.sin(t * 13) * Math.sin(t * 7.1) > .15 ? 1 : .12) : 1, x = -g.sw / 2 + 12 * S + cw * (i + .5), on = beat * bad, col = i % 2 ? '120,255,120' : '255,120,220';
      c.strokeStyle = `rgba(${col},${.22 * on})`; c.lineWidth = 8 * S; c.strokeText(word[i], x, 2 * S);
      c.strokeStyle = `rgba(${col},${.9 * on})`; c.lineWidth = 2.2 * S; c.strokeText(word[i], x, 2 * S);
    }
    c.restore();
    // flecha de neón rota apuntando al bodegón, en el borde izquierdo
    const ax = g.wall * .5, ay = g.roof + 26 * S, ao = Math.sin(t * 5) > -.6 ? 1 : .2;
    line(c, `rgba(255,170,60,${.25 * ao})`, 7 * S, [[ax + 20 * S, ay], [ax - 14 * S, ay], [ax - 6 * S, ay - 8 * S]]);
    line(c, `rgba(255,190,90,${.95 * ao})`, 2.2 * S, [[ax + 20 * S, ay], [ax - 14 * S, ay], [ax - 6 * S, ay - 8 * S]]);
    // faroles: uno firme, el otro parpadea
    for (const L of g.lamps) {
      const fl = L.f ? (Math.sin(t * 17) * Math.sin(t * 5.3) * Math.sin(t * 2.1) > .08 ? .08 : .9 + .1 * Math.sin(t * 30)) : .95;
      const cone = c.createLinearGradient(0, L.hy, 0, gy); cone.addColorStop(0, `rgba(220,255,170,${.32 * fl})`); cone.addColorStop(1, 'rgba(220,255,170,0)');
      c.fillStyle = cone; c.beginPath(); c.moveTo(L.hx - 7 * S, L.hy + 8 * S); c.lineTo(L.hx + 7 * S, L.hy + 8 * S); c.lineTo(L.hx + 60 * S, gy); c.lineTo(L.hx - 60 * S, gy); c.closePath(); c.fill();
      halo(c, L.hx, L.hy + 8 * S, 30 * S, `rgba(220,255,170,${.55 * fl})`); ell(c, fl > .5 ? '#f4ffd0' : '#4a5040', L.hx, L.hy + 9 * S, 6 * S, 3 * S);
      ell(c, `rgba(200,255,150,${.14 * fl})`, L.hx, gy + 2 * S, 56 * S, 9 * S);
    }
    // niebla verde que se arrastra
    for (const F of g.fog) {
      const W2 = w + F.rx * 2, x = ((F.x * W2 + t * F.v * (1 + wind * 3)) % W2) - F.rx, y = F.y + Math.sin(t * .5 + F.p) * 6 * S;
      const gr = c.createRadialGradient(x, y, 0, x, y, F.rx); gr.addColorStop(0, d ? 'rgba(120,200,120,.2)' : 'rgba(150,230,140,.24)'); gr.addColorStop(1, 'rgba(150,230,140,0)');
      c.fillStyle = gr; c.beginPath(); c.ellipse(x, y, F.rx, F.ry, 0, 0, TAU); c.fill();
    }
    // manitos zombi que se asoman del suelo y saludan
    for (const Hd of g.hands) {
      const up = clamp(.6 + .4 * Math.sin(t * .7 * Hd.f + Hd.p) + qk * .5 + k * .3, 0, 1), a = Math.sin(t * Hd.f * (1.4 + k * 3) + Hd.p) * (.18 + k * .25) * Hd.d + wind * .3;
      zhand(c, Hd.x + jx, Hd.y + jy, Hd.k, a, up, t * (4 + k * 8) + Hd.p, d);
      ell(c, d ? '#24160e' : '#3a2418', Hd.x + jx, Hd.y + 6 * Hd.k + jy, 22 * Hd.k, 9 * Hd.k); dot3(c, d ? '#3a2418' : '#5a3a24', Hd.x + jx, Hd.y + jy, Hd.k);
    }
  },
};
function dot3(c, col, x, y, k) { c.fillStyle = col; c.beginPath(); for (const [dx, dy, r] of [[-14, 2, 3], [12, 3, 2.5], [-4, -1, 2]]) { c.moveTo(x + dx * k + r * k, y + dy * k); c.arc(x + dx * k, y + dy * k, r * k, 0, TAU); } c.fill(); }
