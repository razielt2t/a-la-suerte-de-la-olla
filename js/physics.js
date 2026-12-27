// Física de círculos: gravedad, choques entre piezas, paredes y fusión de iguales.
import { W, H, R, G } from './config.js';

export const rad = o => R[o.t] * (.75 + .25 * o.g);

// Avanza la simulación dt segundos. onMerge(a, b) se llama cuando dos iguales se tocan.
// Devuelve la fuerza del golpe más fuerte (para el sonido).
export function step(S, dt, onMerge) {
  let thud = 0; const b = S.b;
  for (const o of b) {
    if (o.fly > 0) { o.vx = o.fx * o.fv; o.vy = o.fy * o.fv - G * dt; o.fly -= o.fv * dt; }   /* lanzada: derecho y sin frenar hasta que choca con algo; ahí sigue con la física de siempre */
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
        if (!choca(F, dx * k, dy * k)) { Q.x += dx * k * (s - e) * .4; Q.y += dy * k * (s - e) * .4; continue; }   /* las que roza se corren: no la desvían */
        F.fly = 0; }
      const d = Math.sqrt(d2) || .01, nx = dx / d, ny = dy / d, ov = s - d, ma = ra * ra, mb = rb * rb, ia = mb / (ma + mb), ib = ma / (ma + mb);
      A.x -= nx * ov * ia; A.y -= ny * ov * ia; B.x += nx * ov * ib; B.y += ny * ov * ib;
      const vn = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny;
      if (vn < 0) { const salta = !it && vn < -160 && (A.rb > 0) !== (B.rb > 0);   /* recién soltada o lanzada: el montón la devuelve, no se come el golpe */
        const pa = salta ? (A.rb > 0 ? .85 : .15) : ia, pb = 1 - pa; if (salta) (A.rb > 0 ? A : B).rb--;
        const j2 = -(it ? 1 : salta ? 1.65 : 1.22) * vn; A.vx -= nx * j2 * pa; A.vy -= ny * j2 * pa; B.vx += nx * j2 * pb; B.vy += ny * j2 * pb;
        if (!it && vn < -220) { A.sv += -vn / 1100 * ia; B.sv += -vn / 1100 * ib; thud = Math.max(thud, -vn / 2500); }
        const tx = -ny, ty = nx, vt = (B.vx - A.vx) * tx + (B.vy - A.vy) * ty, f = vt * .08;
        A.vx += tx * f * ia; A.vy += ty * f * ia; B.vx -= tx * f * ib; B.vy -= ty * f * ib;
      }
    }
  }
  if (b.some(o => o.dead)) S.b = b.filter(o => !o.dead);   /* solo arma un arreglo nuevo si algo se mezcló */
  for (const o of S.b) {
    const r = rad(o);
    if (o.fly > 0) { if (pared(o, r)) { o.sv += .9; thud = Math.max(thud, .25); } if (o.y <= H - (S.lvl || 0) - r) { o.a = gira(o.a || 0, o.fx, o.fy, dt); continue; } o.fly = 0; }   /* tocó el fondo: rebota con toda la velocidad que traía */
    if (o.x < r) { o.x = r; if (o.vx < 0) o.vx *= o.rb > 0 ? -.7 : -.35; }
    if (o.x > W - r) { o.x = W - r; if (o.vx > 0) o.vx *= o.rb > 0 ? -.7 : -.35; }
    const fl = H - (S.lvl || 0);
    if (o.y > fl - r) { o.y = fl - r; if (o.vy > 0) { if (o.vy > 220) { o.sv += o.vy / 1800; thud = Math.max(thud, o.vy / 3000); } if (o.rb > 0 && o.vy > 160) { o.vy *= -.55; o.rb--; } else o.vy *= -.28; } o.vx *= .975; }
    o.vx *= .999; o.a += o.vx * dt / r;
  }
  return thud;
}

/* ---------- lanzar derecho: mismas reglas para el vuelo real y para los puntitos que lo muestran ---------- */
// ¿la lanzada (F) choca de frente? Las que solo roza no cuentan.
const choca = (F, nx, ny) => nx * F.fx + ny * F.fy > .35;
// rebote parejo en las paredes: entra y sale con el mismo ángulo
function pared(o, r) { if (o.x < r && o.fx < 0) { o.x = 2 * r - o.x; o.fx = -o.fx; return 1; } if (o.x > W - r && o.fx > 0) { o.x = 2 * (W - r) - o.x; o.fx = -o.fx; return 1; } return 0; }
// la comida se inclina hacia donde va, con la base adelante (viene de arriba)
export function gira(a, ux, uy, dt) { const d = Math.atan2(-ux, uy) - a; return a + Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 16); }
export function lanza(o, ux, uy, v) { o.fx = ux; o.fy = uy; o.fv = v; o.fly = 1600; o.rb = 3; }
// camino que va a hacer hasta el primer choque: puntos donde dobla en la pared
export function camino(S, { x, y, r, t, wild }, ux, uy) {
  const F = { x, y, fx: ux, fy: uy }, P = [[x, y]], fl = H - (S.lvl || 0), st = 2; let hit = null, L = 0;
  for (; L < 1600 && F.y < fl - r; L += st) {
    F.x += F.fx * st; F.y += F.fy * st;
    for (const q of S.b) { if (q.dead) continue; const dx = q.x - F.x, dy = q.y - F.y, d = Math.hypot(dx, dy) || .01; if (d < r + rad(q) && ((!q.burnt && (q.t === t || q.wild || wild)) || choca(F, dx / d, dy / d))) { hit = q; break; } }
    if (hit) break; if (pared(F, r)) P.push([F.x, F.y]);
  }
  P.push([F.x, F.y]); return { P, hit, L };
}
