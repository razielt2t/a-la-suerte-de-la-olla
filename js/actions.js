// Globitos de acción: al fusionar, un dibujo sin texto muestra qué paso de cocina se hizo
// (crecer, moler, amasar, uslerear, rellenar, hornear, juntar, servir, celebrar). t = tiempo de la animación (0..1).
const TAU = Math.PI * 2;
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }
export const ICON = {
  crecer(c, t) { // brote que sube con brillitos
    const h = 6 + t * 10; c.fillStyle = '#8a5a2c'; c.beginPath(); c.ellipse(0, 12, 14, 4, 0, 0, TAU); c.fill();
    c.strokeStyle = '#3f8f2f'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 11); c.lineTo(0, 11 - h); c.stroke();
    c.fillStyle = '#5cb83d'; for (const d of [-1, 1]) { c.beginPath(); c.ellipse(d * 6, 11 - h * .7, 6, 3, d * -.6, 0, TAU); c.fill(); }
    c.fillStyle = '#e9bb62'; c.beginPath(); c.ellipse(0, 9 - h, 3.2, 5, 0, 0, TAU); c.fill();
    c.fillStyle = '#ffd34d'; for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; c.beginPath(); c.arc(Math.cos(a) * 14, -6 + Math.sin(a) * 6, 1.8, 0, TAU); c.fill(); }
  },
  moler(c, t) { // molino de piedra: dos piedras, la de arriba gira, cae harina
    c.fillStyle = '#8d8d94'; c.beginPath(); c.ellipse(0, 6, 15, 5, 0, 0, TAU); c.fill(); c.fillRect(-15, 1, 30, 5);
    c.fillStyle = '#b0b0b8'; c.beginPath(); c.ellipse(0, 0, 15, 5, 0, 0, TAU); c.fill();
    c.strokeStyle = '#6b6b72'; c.lineWidth = 2; const a = t * 8; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 13, Math.sin(a) * 4 - 6); c.stroke();
    c.fillStyle = '#8a5a2c'; c.fillRect(Math.cos(a) * 13 - 2, Math.sin(a) * 4 - 14, 4, 9);
    c.fillStyle = '#ffffff'; for (let i = 0; i < 5; i++) { const y = 10 + ((t * 30 + i * 5) % 12); c.beginPath(); c.arc(-10 + i * 5, y, 1.8, 0, TAU); c.fill(); }
  },
  amasar(c, t) { // masa que se aplasta bajo un puño
    const sq = Math.abs(Math.sin(t * 10)); c.fillStyle = '#f4dcae'; c.beginPath(); c.ellipse(0, 9 - sq * 1.5, 13 + sq * 4, 7 - sq * 2, 0, 0, TAU); c.fill();
    c.fillStyle = '#f1b88a'; const y = -14 + sq * 9; rr(c, -8, y, 16, 11, 5); c.fill(); c.fillStyle = '#e09a6a'; for (let i = 0; i < 3; i++) c.fillRect(-5 + i * 4.5, y + 1, 1.5, 5);
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(-12, 2, 1.5, 0, TAU); c.arc(12, 4, 1.5, 0, TAU); c.fill();
  },
  uslero(c, t) { // uslero que rueda sobre la masa estirada
    c.fillStyle = '#f4dcae'; c.beginPath(); c.ellipse(0, 9, 17, 5, 0, 0, TAU); c.fill();
    const x = Math.sin(t * 9) * 6; c.fillStyle = '#c98f52'; rr(c, x - 12, -4, 24, 8, 4); c.fill(); c.fillStyle = '#a6743c'; rr(c, x - 18, -2, 7, 4, 2); c.fill(); rr(c, x + 11, -2, 7, 4, 2); c.fill();
  },
  rellenar(c, t) { // cuchara que deja pino en la masa
    c.fillStyle = '#f4dcae'; c.beginPath(); c.ellipse(0, 9, 16, 6, 0, 0, TAU); c.fill();
    c.fillStyle = '#7a3a1c'; c.beginPath(); c.ellipse(0, 7, 7, 3, 0, 0, TAU); c.fill(); c.fillStyle = '#3b1a2e'; c.beginPath(); c.arc(4, 6, 2, 0, TAU); c.fill();
    const y = -10 + Math.sin(t * 8) * 3; c.fillStyle = '#c0c4cc'; c.beginPath(); c.ellipse(-3, y, 6, 4, -.3, 0, TAU); c.fill(); c.strokeStyle = '#c0c4cc'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(2, y - 2); c.lineTo(14, y - 10); c.stroke();
    c.fillStyle = '#7a3a1c'; c.beginPath(); c.arc(-3, y - 1, 3, 0, TAU); c.fill();
  },
  hornear(c, t) { // horno de barro con fuego
    c.fillStyle = '#c27a4a'; c.beginPath(); c.arc(0, 8, 16, Math.PI, 0); c.lineTo(16, 12); c.lineTo(-16, 12); c.fill();
    c.fillStyle = '#3a1a0c'; c.beginPath(); c.arc(0, 10, 7, Math.PI, 0); c.fill();
    const f = Math.sin(t * 30) * 1.5; c.fillStyle = '#ff8a2a'; c.beginPath(); c.moveTo(-5, 11); c.quadraticCurveTo(-2, 1 + f, 0, 4); c.quadraticCurveTo(2, -1 - f, 5, 11); c.fill();
    c.fillStyle = '#ffd34d'; c.beginPath(); c.moveTo(-2, 11); c.quadraticCurveTo(0, 5 - f, 2, 11); c.fill();
    c.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 2; i++) { const y = -10 - ((t * 20 + i * 6) % 10); c.beginPath(); c.arc(9 + i * 3, y, 2.5, 0, TAU); c.fill(); }
  },
  juntar(c, t) { // lata a la que llegan empanadas
    c.fillStyle = '#9aa0a8'; rr(c, -17, 6, 34, 6, 2); c.fill();
    for (let i = 0; i < 3; i++) { const k = Math.min(1, Math.max(0, t * 3 - i * .7)); c.globalAlpha *= 1; const x = -10 + i * 10, y = 4 - (1 - k) * 14; c.fillStyle = '#e8a24a'; c.beginPath(); c.arc(x, y, 5, Math.PI, 0); c.fill(); }
  },
  servir(c, t) { // canasto con paño
    c.fillStyle = '#b07a3a'; c.beginPath(); c.moveTo(-15, 0); c.lineTo(15, 0); c.lineTo(11, 13); c.lineTo(-11, 13); c.fill();
    c.strokeStyle = '#7a4a1a'; c.lineWidth = 1.2; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-14 + i, 4 + i * 3); c.lineTo(14 - i, 4 + i * 3); c.stroke(); }
    c.strokeStyle = '#b07a3a'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 11, Math.PI, 0); c.stroke();
    for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#d0392b'; c.fillRect(-12 + i * 6, -3, 6, 4); }
    const b = Math.abs(Math.sin(t * 9)) * 3; c.fillStyle = '#e8a24a'; c.beginPath(); c.arc(-4, -4 - b, 5, Math.PI, 0); c.fill();
  },
  fiesta(c, t) { // bandera chilena flameando y pañuelo
    c.strokeStyle = '#6b4423'; c.lineWidth = 2; c.beginPath(); c.moveTo(-12, 14); c.lineTo(-12, -14); c.stroke();
    const w = k => Math.sin(t * 12 + k * .4) * 2;
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(-12, -14); for (let k = 0; k <= 6; k++) c.lineTo(-12 + k * 4, -14 + w(k)); for (let k = 6; k >= 0; k--) c.lineTo(-12 + k * 4, -6 + w(k)); c.fill();
    c.fillStyle = '#d52b1e'; c.beginPath(); c.moveTo(-12, -6); for (let k = 0; k <= 6; k++) c.lineTo(-12 + k * 4, -6 + w(k)); for (let k = 6; k >= 0; k--) c.lineTo(-12 + k * 4, 2 + w(k)); c.fill();
    c.fillStyle = '#0039a6'; c.fillRect(-12, -14 + w(0), 8, 8); c.fillStyle = '#fff'; c.beginPath(); c.arc(-8, -10 + w(0), 1.6, 0, TAU); c.fill();
    c.fillStyle = '#ffffff'; c.save(); c.translate(9, 4); c.rotate(Math.sin(t * 14) * .5); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(8, -6, 10, 4); c.quadraticCurveTo(4, 2, 0, 0); c.fill(); c.restore();
  },
};
// a = {x, y, k, l (vida, 1 → 0)} ya en coordenadas del lienzo
export const EXTRA = {}; // íconos que agregan las recetas (RECIPE.icons)
export function drawAct(c, a) {
  const f = ICON[a.k] || EXTRA[a.k]; if (!f) return;
  const age = 1 - a.l, pop = age < .15 ? age / .15 : 1, out = a.l < .15 ? a.l / .15 : 1, s = (.6 + .4 * pop) * (pop < 1 ? 1 + Math.sin(pop * Math.PI) * .15 : 1);
  c.save(); c.translate(a.x, a.y - age * 10); c.scale(s, s); c.globalAlpha = out;
  c.fillStyle = 'rgba(60,20,5,.25)'; c.beginPath(); c.arc(1.5, 2.5, 25, 0, TAU); c.fill();
  c.fillStyle = '#fff8ea'; c.beginPath(); c.arc(0, 0, 25, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-6, 22); c.lineTo(0, 32); c.lineTo(6, 22); c.fill();
  c.strokeStyle = '#e2c79a'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 25, 0, TAU); c.stroke();
  try { f(c, age); } catch (e) { }
  c.restore();
}
