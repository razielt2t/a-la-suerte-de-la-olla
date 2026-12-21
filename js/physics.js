// Física de círculos: gravedad, choques entre piezas, paredes y fusión de iguales.
import { W, H, R, G } from './config.js';

export const rad = o => R[o.t] * (.75 + .25 * o.g);

// Avanza la simulación dt segundos. onMerge(a, b) se llama cuando dos iguales se tocan.
// Devuelve la fuerza del golpe más fuerte (para el sonido).
export function step(S, dt, onMerge) {
  let thud = 0; const b = S.b;
  for (const o of b) {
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
    if (o.x < r) { o.x = r; if (o.vx < 0) o.vx *= -.35; }
    if (o.x > W - r) { o.x = W - r; if (o.vx > 0) o.vx *= -.35; }
    const fl = H - (S.lvl || 0);
    if (o.y > fl - r) { o.y = fl - r; if (o.vy > 0) { if (o.vy > 220) { o.sv += o.vy / 1800; thud = Math.max(thud, o.vy / 3000); } o.vy *= -.28; } o.vx *= .975; }
    o.vx *= .999; o.a += o.vx * dt / r;
  }
  return thud;
}
