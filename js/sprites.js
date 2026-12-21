// Convierte los dibujos en imágenes listas para el juego y prepara el volumen 2.5D:
// la luz y la sombra se dibujan aparte y no giran con la pieza, así la luz siempre viene del mismo lado.
import { R } from './config.js';
import { hat } from './draw.js';

const SS = 3; // resolución interna
export function buildSprites(items, season) {
  const pad = season.hats ? 1.5 : 1.12;
  const SPR = [0, 1, 2].map(m => items.map((it, i) => {
    const r = R[i], s = Math.ceil(r * 2 * SS * pad + 6), o = document.createElement('canvas'); o.width = o.height = s;
    const c = o.getContext('2d'); c.translate(s / 2, s / 2); c.scale(SS, SS);
    c.save(); try { it.d(c, r, m); } catch (e) { c.fillStyle = '#ccc'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); } c.restore();
    if (season.hats) hat(c, r);
    return o;
  }));
  return { SPR, URLS: SPR[0].map(s => s.toDataURL()) };
}

// Luz, brillo y grosor por tamaño (no gira).
export const LIGHT = R.map(r => {
  const s = Math.ceil(r * 2 * SS * 1.12 + 6), o = document.createElement('canvas'); o.width = o.height = s;
  const c = o.getContext('2d'); c.translate(s / 2, s / 2); c.scale(SS, SS);
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip();
  let g = c.createRadialGradient(-r * .38, -r * .45, r * .08, 0, 0, r * 1.02);
  g.addColorStop(0, 'rgba(255,255,255,.30)'); g.addColorStop(.42, 'rgba(255,255,255,0)'); g.addColorStop(.72, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(30,10,0,.42)');
  c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2);
  c.strokeStyle = 'rgba(30,10,0,.25)'; c.lineWidth = r * .14; c.beginPath(); c.arc(0, -r * .05, r * 1.0, .12 * Math.PI, .88 * Math.PI); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = r * .05; c.beginPath(); c.arc(0, 0, r * .92, 1.08 * Math.PI, 1.55 * Math.PI); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-r * .4, -r * .5, r * .17, r * .08, -.65, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(-r * .2, -r * .62, r * .04, 0, 7); c.fill();
  return o;
});
// Sombra suave proyectada sobre la pared de la paila.
export const SHADOW = R.map(r => {
  const s = Math.ceil(r * 2.8 * SS), o = document.createElement('canvas'); o.width = o.height = s;
  const c = o.getContext('2d'); c.translate(s / 2, s / 2); c.scale(SS, SS * .8);
  const g = c.createRadialGradient(0, 0, r * .5, 0, 0, r * 1.3); g.addColorStop(0, 'rgba(60,20,5,.32)'); g.addColorStop(1, 'rgba(60,20,5,0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 1.3, 0, 7); c.fill();
  return o;
});

// Dibuja una pieza con volumen. sq = aplastamiento, m = expresión.
export function drawPiece(ctx, SPR, t, x, y, a, s, sq, m) {
  const im = SPR[m || 0][t], w = im.width / SS * s, L = LIGHT[t], lw = L.width / SS * s;
  ctx.save(); ctx.translate(x, y); if (sq) ctx.scale(1 + sq, 1 - sq);
  ctx.save(); ctx.rotate(a); ctx.drawImage(im, -w / 2, -w / 2, w, w); ctx.restore();
  if (!im.is3d) ctx.drawImage(L, -lw / 2, -lw / 2, lw, lw);
  ctx.restore();
}
export function drawShadow(ctx, t, x, y, s) {
  const im = SHADOW[t], w = im.width / SS * s; ctx.drawImage(im, x - w / 2 + R[t] * .22 * s, y - w / 2 + R[t] * .3 * s, w, w);
}
