// Escenario de fondo: la cocina del infierno, una caverna roja de risa (nada de miedo).
// paintStatic(c, w, h, o): todo lo quieto, una vez (queda en caché). paintLive(c, w, h, t, o): solo lo que se mueve, barato.
// o = { dark, season, fx: {cueca, wind, quake} }. La luz sube desde la lava.
// El centro lo tapa el juego: el interés va arriba (estalactitas y letrero), abajo (río de lava y calderos) y en los bordes (cascadas de lava).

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
const base = (w, h) => ({ S: clamp(h / 800, .8, 1.3), gy: h * .85, mob: w / h < .8 });
function ridge(c, w, h, y, amp, step, col, seed) {
  const R = seeded(seed), p = []; for (let x = -step; x <= w + step * 2; x += step) p.push([x, y - R() * amp]);
  c.fillStyle = col; c.beginPath(); c.moveTo(-step, h); c.lineTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length; i++) c.quadraticCurveTo(p[i - 1][0], p[i - 1][1], (p[i - 1][0] + p[i][0]) / 2, (p[i - 1][1] + p[i][1]) / 2);
  c.lineTo(w + step * 2, h); c.closePath(); c.fill();
}
function dots(c, col, list) { c.fillStyle = col; c.beginPath(); for (const [x, y, r] of list) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fill(); }
// llamita de dibujo animado: base en (x, y), alto hh; f = parpadeo, lean = cuánto la empuja el viento
function flame(c, x, y, hh, f, lean) {
  const tip = x + lean * hh, wd = hh * .36;
  c.fillStyle = '#ff4a12'; c.beginPath(); c.moveTo(x - wd, y); c.quadraticCurveTo(x - wd * 1.2, y - hh * .55, tip + f * wd * .4, y - hh * (1 + f * .12)); c.quadraticCurveTo(x + wd * 1.2, y - hh * .5, x + wd, y); c.quadraticCurveTo(x, y + wd * .4, x - wd, y); c.fill();
  c.fillStyle = '#ffd23a'; c.beginPath(); c.moveTo(x - wd * .5, y); c.quadraticCurveTo(x - wd * .6, y - hh * .35, (x + tip) / 2 - f * wd * .2, y - hh * .62); c.quadraticCurveTo(x + wd * .6, y - hh * .3, x + wd * .5, y); c.closePath(); c.fill();
}

const infGeo = memo((w, h) => {
  const g = base(w, h), { S, gy } = g, R = seeded(666);
  g.top = clamp(h * .05, 26 * S, 50 * S);
  g.stal = []; for (let x = -10 * S; x < w + 20 * S;) { const sw = (22 + R() * 34) * S, L = (R() < .3 ? 70 + R() * 70 : 22 + R() * 36) * S; g.stal.push([x, sw, L]); x += sw * (.55 + R() * .4); }
  g.drips = g.stal.filter(s => s[2] > 70 * S).map(([x, sw, L], i) => ({ x: x + sw / 2, y: g.top + L, p: R() * 4, v: .25 + R() * .25 }));
  g.sign = { x: w / 2, y: g.top + clamp(h * .05, 30 * S, 52 * S), w: clamp(w * .3, 140 * S, 300 * S), h: clamp(h * .07, 44 * S, 64 * S) };
  g.wall = clamp(w * .09, 34 * S, 120 * S);
  g.falls = [{ x: g.wall * .55, y0: g.top + 40 * S, w: clamp(w * .025, 12 * S, 30 * S) }, { x: w - g.wall * .55, y0: g.top + 90 * S, w: clamp(w * .022, 11 * S, 26 * S) }];
  g.ry = gy + (h - gy) * .42;
  const pr = clamp(w * .05, 26 * S, 46 * S);
  g.pots = [{ x: g.wall + pr * 1.3, y: gy + (h - gy) * .2, r: pr }, { x: w - g.wall - pr * 1.1, y: gy + (h - gy) * .26, r: pr * .85 }];
  g.torch = []; for (const sd of [0, 1]) for (let i = 0; i < 3; i++) g.torch.push({ x: sd ? w - g.wall * (.7 + (i % 2) * .25) : g.wall * (.75 + (i % 2) * .25), y: h * (.32 + i * .16), s: (16 + R() * 8) * S, p: R() * 9 });
  g.emb = Array.from({ length: 40 }, () => ({ x: R(), y: R(), v: (18 + R() * 30) * S, a: (6 + R() * 16) * S, f: .6 + R() * 1.2, p: R() * TAU, r: (1.4 + R() * 2.2) * S }));
  g.crust = Array.from({ length: 14 }, () => [R() * w, g.ry + R() * (h - g.ry), (14 + R() * 30) * S, (3 + R() * 5) * S]);
  g.rocks = Array.from({ length: 24 }, () => [R() * w, gy - 4 * S + R() * (g.ry - gy), (6 + R() * 14) * S]);
  return g;
});

export const infierno = {
  name: 'La cocina del infierno',
  paintStatic(c, w, h, o) {
    const g = infGeo(w, h), { S, gy } = g, d = o.dark, R = seeded(667);
    // caverna: rojo oscuro arriba, naranja que sube desde la lava
    box(c, vgrad(c, 0, h, d ? '#12030a' : '#3a0a10', d ? '#4a1006' : '#a83214'), 0, 0, w, h);
    halo(c, w / 2, h, Math.max(w, h) * .7, d ? 'rgba(255,90,20,.25)' : 'rgba(255,140,40,.35)');
    // rocas lejanas y repisas
    ridge(c, w, h, h * .6, h * .07, 70 * S, d ? '#2a0810' : '#5a1416', 61);
    ridge(c, w, h, h * .72, h * .06, 44 * S, d ? '#20060a' : '#461012', 62);
    // paredes de roca en los bordes con sus cascadas de lava
    const wc = d ? '#1a0508' : '#33090c', wl = d ? '#3a1210' : '#6a2418';
    for (const sd of [0, 1]) {
      const pts = [[sd ? w : 0, 0]]; for (let y = 0; y <= gy + 10 * S; y += 30 * S) pts.push([sd ? w - g.wall * (.75 + R() * .35) : g.wall * (.75 + R() * .35), y]); pts.push([sd ? w : 0, gy + 10 * S]);
      poly(c, wc, pts); line(c, wl, 3 * S, pts.slice(1, -1));
    }
    for (const F of g.falls) {
      halo(c, F.x, (F.y0 + gy) / 2, F.w * 5, 'rgba(255,140,30,.3)');
      box(c, vgrad(c, F.y0, gy, '#ff5a0a', '#ffc030'), F.x - F.w / 2, F.y0, F.w, gy - F.y0);
      box(c, 'rgba(255,240,160,.6)', F.x - F.w * .15, F.y0, F.w * .2, gy - F.y0);
      ell(c, '#ff9a1a', F.x, F.y0, F.w * .8, F.w * .35); ell(c, '#ffd23a', F.x, gy, F.w * 1.6, F.w * .45);
    }
    // suelo de roca y río de lava
    box(c, vgrad(c, gy, g.ry, d ? '#2a0c0a' : '#4a1a14', d ? '#1a0606' : '#2e0c0a'), 0, gy, w, g.ry - gy);
    dots(c, d ? '#3a1210' : '#5e2418', g.rocks);
    box(c, vgrad(c, g.ry, h, '#ffb020', '#e83a0a'), 0, g.ry, w, h - g.ry);
    c.fillStyle = 'rgba(90,20,6,.55)'; c.beginPath(); for (const [x, y, rx, ry] of g.crust) { c.moveTo(x + rx, y); c.ellipse(x, y, rx, ry, 0, 0, TAU); } c.fill();
    line(c, '#ffe27a', 3 * S, [[0, g.ry], [w, g.ry]]);
    // calderos sobre leña, en las orillas de abajo
    for (const P of g.pots) {
      const { x, y, r } = P;
      line(c, '#5a3418', 6 * S, [[x - r, y + r * .5], [x + r, y + r * .2]]); line(c, '#6a3c1c', 6 * S, [[x - r, y + r * .2], [x + r, y + r * .5]]);
      for (const sd of [-1, 1]) line(c, '#1a161e', 4 * S, [[x + sd * r * .6, y - r * .3], [x + sd * r * .85, y + r * .35]]);
      c.fillStyle = d ? '#1c1a22' : '#2a2630'; c.beginPath(); c.ellipse(x, y - r * .7, r, r * .85, 0, 0, PI); c.fill();
      ell(c, 'rgba(255,255,255,.12)', x - r * .45, y - r * .45, r * .18, r * .28, -.4);
      ell(c, '#3a3440', x, y - r * .72, r * 1.06, r * .22); ell(c, '#ff8a1a', x, y - r * .72, r * .9, r * .15);
      for (const sd of [-1, 1]) { c.strokeStyle = '#3a3440'; c.lineWidth = 3 * S; c.beginPath(); c.arc(x + sd * r * 1.05, y - r * .5, r * .16, 0, TAU); c.stroke(); }
    }
    // techo con estalactitas (de abajo las alumbra la lava)
    box(c, d ? '#14040a' : '#2a080c', 0, 0, w, g.top);
    for (const [x, sw, L] of g.stal) {
      poly(c, d ? '#1e060c' : '#3a0c10', [[x, g.top - 2], [x + sw, g.top - 2], [x + sw * .56, g.top + L]]);
      poly(c, d ? '#3a1410' : '#6a2016', [[x + sw * .5, g.top - 2], [x + sw, g.top - 2], [x + sw * .56, g.top + L]]);
    }
    // letrero colgando: tabla con un tridente y un cucharón cruzados, y cuernitos
    const Sg = g.sign, sx = Sg.x - Sg.w / 2, sy = Sg.y;
    for (const dx of [-.35, .35]) line(c, '#2a2226', 2.5 * S, [[Sg.x + dx * Sg.w, 0], [Sg.x + dx * Sg.w, sy]]);
    for (const sd of [-1, 1]) poly(c, '#e8201a', [[Sg.x + sd * Sg.w * .38, sy + 2], [Sg.x + sd * Sg.w * .5, sy - Sg.h * .42], [Sg.x + sd * Sg.w * .26, sy + 2]]);
    c.fillStyle = '#2a0e0a'; c.beginPath(); c.roundRect(sx - 4 * S, sy - 4 * S, Sg.w + 8 * S, Sg.h + 8 * S, 10 * S); c.fill();
    c.fillStyle = vgrad(c, sy, sy + Sg.h, '#8a3a1a', '#5a2010'); c.beginPath(); c.roundRect(sx, sy, Sg.w, Sg.h, 8 * S); c.fill();
    c.strokeStyle = 'rgba(40,10,6,.45)'; c.lineWidth = 1.5 * S; c.beginPath(); for (let i = 1; i < 3; i++) { c.moveTo(sx + 6 * S, sy + Sg.h * i / 3); c.lineTo(sx + Sg.w - 6 * S, sy + Sg.h * i / 3); } c.stroke();
    const cx = Sg.x, cy = sy + Sg.h / 2, L = Sg.h * .42;
    c.save(); c.translate(cx, cy); c.rotate(-.6);
    line(c, '#ffd23a', 4 * S, [[0, L], [0, -L * .6]]); line(c, '#ffd23a', 4 * S, [[-L * .3, -L * .6], [L * .3, -L * .6]]);
    for (const dx of [-.3, 0, .3]) { line(c, '#ffd23a', 4 * S, [[dx * L, -L * .6], [dx * L, -L * .95]]); poly(c, '#ffd23a', [[dx * L - 4 * S, -L * .9], [dx * L, -L * 1.12], [dx * L + 4 * S, -L * .9]]); }
    c.rotate(1.2); line(c, '#f4e6d0', 4 * S, [[0, L], [0, -L * .5]]); ell(c, '#f4e6d0', 0, -L * .72, L * .26, L * .3);
    c.restore();
    for (const dx of [-.42, .42]) ell(c, '#ffb020', cx + dx * Sg.w, cy, 4 * S, 4 * S);
  },
  paintLive(c, w, h, t, o) {
    const g = infGeo(w, h), { S, gy } = g, fx = o.fx || {}, k = fx.cueca || 0, wind = fx.wind || 0, q = fx.quake || 0, d = o.dark;
    const pul = .75 + .25 * Math.sin(t * 2.2) * Math.sin(t * 1.3 + 1);
    // brillo de la lava que respira
    halo(c, w / 2, h + 20 * S, Math.max(w, h) * .45, `rgba(255,170,50,${(d ? .18 : .26) * pul})`);
    // corriente del río: manchas claras que se deslizan
    c.fillStyle = `rgba(255,240,150,${.55 * pul})`; c.beginPath();
    for (let i = 0; i < 9; i++) { const x = ((i * w / 9 + t * (24 + (i % 3) * 10) * S) % (w + 80 * S)) - 40 * S, y = g.ry + (h - g.ry) * (.25 + ((i * .37) % 1) * .6), rx = (18 + (i % 4) * 8) * S; c.moveTo(x + rx, y); c.ellipse(x, y, rx, 2.5 * S, 0, 0, TAU); } c.fill();
    // cascadas: rayas brillantes que bajan
    for (const F of g.falls) { const len = gy - F.y0; c.fillStyle = 'rgba(255,250,190,.7)'; c.beginPath(); for (let i = 0; i < 4; i++) { const y = F.y0 + ((t * 90 * S + i * len / 4) % len); c.rect(F.x - F.w * .35 + (i % 2) * F.w * .3, y, F.w * .25, Math.min(26 * S, gy - y)); } c.fill(); }
    // gotas de lava que caen de las estalactitas largas
    c.fillStyle = '#ffb020'; c.beginPath(); for (const D of g.drips) { const u = (t * D.v + D.p) % 1, y = D.y + u * u * (gy - D.y), r = 3 * S * (u < .1 ? u * 10 : 1); c.moveTo(D.x + r, y); c.ellipse(D.x, y, r, r * 1.4, 0, 0, TAU); } c.fill();
    // llamitas en las paredes y bajo los calderos
    const lean = wind * .6 + Math.sin(t * 1.7) * .08 * (1 + k);
    for (const T of g.torch) { halo(c, T.x, T.y - T.s * .5, T.s * 2.4, `rgba(255,150,40,${.3 * pul})`); line(c, '#2a1a14', 4 * S, [[T.x, T.y + T.s * .9], [T.x, T.y + 2 * S]]); flame(c, T.x, T.y + 2 * S, T.s * (1 + k * .3), Math.sin(t * 11 + T.p) * Math.sin(t * 7.3 + T.p), lean); }
    for (const P of g.pots) {
      for (let i = -1; i <= 1; i++) flame(c, P.x + i * P.r * .5, P.y + P.r * .55, P.r * (.5 - Math.abs(i) * .12) * (1 + k * .4), Math.sin(t * 13 + i * 2 + P.x), lean);
      c.fillStyle = '#ffd27a'; c.beginPath(); for (let i = 0; i < 4; i++) { const u = (t * (1.2 + k) + i * .25 + P.x * .01) % 1, bx = P.x + (i - 1.5) * P.r * .4, by = P.y - P.r * .72 - u * P.r * .45, br = P.r * (.05 + u * .1); if (u > .85) continue; c.moveTo(bx + br, by); c.arc(bx, by, br, 0, TAU); } c.fill();
    }
    // brasitas que suben flotando (más con la cueca, de lado con el viento)
    const n = Math.min(g.emb.length, 24 + Math.round(k * 16)), H2 = h + 40, W2 = w + 40, dr = wind * 80 * S;
    c.fillStyle = d ? '#ffb030' : '#ffd23a'; c.beginPath();
    for (let i = 0; i < n; i++) { const p = g.emb[i], y = H2 - ((p.y * H2 + t * p.v * (1 + k * .6)) % H2) - 20, x = ((p.x * W2 + t * dr + Math.sin(t * p.f + p.p) * p.a) % W2 + W2) % W2 - 20, r = p.r * (.6 + .4 * Math.sin(t * 6 + p.p)); c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); }
    c.fill();
    // temblor: caen piedritas del techo
    if (q > 0) { c.fillStyle = d ? '#3a1410' : '#6a2016'; c.beginPath(); for (let i = 0; i < 8; i++) { const s = g.stal[(i * 7) % g.stal.length], u = (t * 1.3 + i * .13) % 1, x = s[0] + s[1] / 2 + Math.sin(i * 3) * 6 * S, y = g.top + s[2] * .5 + u * u * (gy - g.top), r = (2 + (i % 3)) * S; c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fill(); }
  },
};
