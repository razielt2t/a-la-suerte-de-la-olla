// Física de círculos: gravedad, choques entre piezas, paredes y fusión de iguales.
import { W, H, R, G } from './config.js';

export const rad = o => R[o.t] * (.75 + .25 * o.g);

// Avanza la simulación dt segundos. onMerge(a, b) se llama cuando dos iguales se tocan.
// Devuelve la fuerza del golpe más fuerte (para el sonido).
export function step(S, dt, onMerge) {
  let thud = 0; const b = S.b;
  for (const o of b) {
    if (o.fly > 0) {   /* lanzada: va derecho, sin gravedad, hasta gastar su fuerza; ahí recién cae */
      const v = Math.max(260, o.fv * (.35 + .65 * o.fly / o.f0)); o.vx = o.fx * v; o.vy = o.fy * v - G * dt; o.fly -= v * dt; if (o.fly <= 0) { o.vx *= .06; o.vy = Math.max(-G * dt, o.vy * .3); o.fsk = null; }
    }
    o.vy += G * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.age += dt; if (o.g < 1) o.g = Math.min(1, o.g + dt * 7);
    o.sv += (-o.sq * 420 - o.sv * 15) * dt; o.sq = Math.max(-.18, Math.min(.24, o.sq + o.sv * dt));   // resorte de aplastamiento
  }
  for (let it = 0; it < 3; it++) for (let i = 0; i < b.length; i++) {
    const A = b[i]; if (A.dead) continue;
    for (let j = i + 1; j < b.length; j++) {
      const B = b[j]; if (B.dead) continue;
      const ra = rad(A), rb = rad(B), dx = B.x - A.x, dy = B.y - A.y, d2 = dx * dx + dy * dy, s = ra + rb;
      if (d2 >= s * s) continue;
      if ((A.t === B.t || A.wild || B.wild) && !A.burnt && !B.burnt) { onMerge(A, B); break; }
      const F = A.fly > 0 ? A : B.fly > 0 ? B : null;
      if (F) { const Q = F === A ? B : A, e = Math.sqrt(d2) || .01, k = (F === A ? 1 : -1) / e;
        if (!choca(F, Q, dx * k, dy * k)) { Q.x += dx * k * (s - e) * .4; Q.y += dy * k * (s - e) * .4; continue; }   /* las que roza se corren: no la desvían */
        F.fly = 0; F.fsk = null; F.vx *= .4; F.vy *= .4; F.sv += .8; thud = Math.max(thud, .3); }
      const d = Math.sqrt(d2) || .01, nx = dx / d, ny = dy / d, ov = s - d, ma = ra * ra, mb = rb * rb, ia = mb / (ma + mb), ib = ma / (ma + mb);
      A.x -= nx * ov * ia; A.y -= ny * ov * ia; B.x += nx * ov * ib; B.y += ny * ov * ib;
      const vn = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny;
      if (vn < 0) {
        const j2 = -(it ? 1 : 1.22) * vn; A.vx -= nx * j2 * ia; A.vy -= ny * j2 * ia; B.vx += nx * j2 * ib; B.vy += ny * j2 * ib;
        if (!it && vn < -220) { A.sv += -vn / 1100 * ia; B.sv += -vn / 1100 * ib; thud = Math.max(thud, -vn / 2500); }
        const tx = -ny, ty = nx, vt = (B.vx - A.vx) * tx + (B.vy - A.vy) * ty, f = vt * .08;
        A.vx += tx * f * ia; A.vy += ty * f * ia; B.vx -= tx * f * ib; B.vy -= ty * f * ib;
      }
    }
  }
  if (b.some(o => o.dead)) S.b = b.filter(o => !o.dead);   /* solo arma un arreglo nuevo si algo se mezcló */
  for (const o of S.b) {
    const r = rad(o);
    if (o.fly > 0) { if (rebota(o, r, H - (S.lvl || 0))) { o.sv += .9; thud = Math.max(thud, .25); } o.a = gira(o.a || 0, o.fx, o.fy, o.fb, dt); continue; }
    if (o.x < r) { o.x = r; if (o.vx < 0) o.vx *= -.35; }
    if (o.x > W - r) { o.x = W - r; if (o.vx > 0) o.vx *= -.35; }
    const fl = H - (S.lvl || 0);
    if (o.y > fl - r) { o.y = fl - r; if (o.vy > 0) { if (o.vy > 220) { o.sv += o.vy / 1800; thud = Math.max(thud, o.vy / 3000); } o.vy *= -.28; } o.vx *= .975; }
    o.vx *= .999; o.a += o.vx * dt / r;
  }
  return thud;
}

/* ---------- lanzar derecho: mismas reglas para el vuelo real y para los puntitos que lo muestran ---------- */
// ¿la lanzada (F) choca de frente con Q? Las que ya tocaba al salir y las que solo roza no cuentan.
const choca = (F, Q, nx, ny) => !F.fsk?.has(Q) && nx * F.fx + ny * F.fy > .35;
// rebote parejo en paredes, borde de arriba y fondo: entra y sale con el mismo ángulo
function rebota(o, r, fl) {
  let n = 0; if (o.x < r && o.fx < 0) { o.x = 2 * r - o.x; o.fx = -o.fx; n = 1; } else if (o.x > W - r && o.fx > 0) { o.x = 2 * (W - r) - o.x; o.fx = -o.fx; n = 1; }
  if (o.y < r && o.fy < 0) { o.y = Math.min(r, 2 * r - o.y); o.fy = -o.fy; n = 1; } else if (o.y > fl - r && o.fy > 0) { o.y = 2 * (fl - r) - o.y; o.fy = -o.fy; n = 1; }
  return n;
}
export const tocadas = (S, o) => new Set(S.b.filter(q => q !== o && !q.dead && Math.hypot(q.x - o.x, q.y - o.y) < rad(o) + rad(q) + 3));
// la comida se inclina hacia donde va: la cabeza adelante, o la base (b) si viene de arriba, para no quedar de guata al revés
export function gira(a, ux, uy, b, dt) { const t = b ? Math.atan2(-ux, uy) : Math.atan2(ux, -uy), d = Math.atan2(Math.sin(t - a), Math.cos(t - a)); return a + d * Math.min(1, dt * 16); }
export function lanza(o, ux, uy, dist, v, fsk, b) { o.fb = b; o.fx = ux; o.fy = uy; o.fly = o.f0 = dist; o.fv = v; o.fsk = fsk; }
// camino que va a hacer: puntos donde dobla y con qué choca. extra = la comida que espera arriba, si le sirve
export function camino(S, o, { x, y, r, t, wild }, ux, uy, dist, extra) {
  const F = { x, y, fx: ux, fy: uy, fsk: o ? tocadas(S, o) : null }, P = [[x, y]], fl = H - (S.lvl || 0), st = 2; let hit = null, L = 0;
  for (; L < dist; L += st) {
    F.x += F.fx * st; F.y += F.fy * st;
    if (extra && Math.hypot(F.x - extra.x, F.y - extra.y) < r + extra.r * .9) { hit = { o: null, ok: true }; break; }
    for (const q of S.b) { if (q === o || q.dead) continue; const dx = q.x - F.x, dy = q.y - F.y, d = Math.hypot(dx, dy) || .01; if (d >= r + rad(q)) continue; const ok = !q.burnt && !o?.burnt && (q.t === t || q.wild || wild); if (ok || choca(F, q, dx / d, dy / d)) { hit = { o: q, ok }; break; } }
    if (hit) break; if (rebota(F, r, fl)) P.push([F.x, F.y]);
  }
  P.push([F.x, F.y]); return { P, hit, L };
}
