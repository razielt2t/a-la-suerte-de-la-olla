// Dibujo base de las comidas. Cada función dibuja centrada en (0,0) con radio r.
// La luz viene de arriba a la izquierda. El motor agrega aparte el volumen (luz, sombra, brillo),
// así que aquí va solo el "plano" de la comida con su detalle y un sombreado suave.
// m = expresión de la cara: 0 normal, 1 parpadeo, 2 susto.

export function face(c, r, dark, m) {
  const e = Math.max(1.6, r * .09), ink = dark ? '#fff' : '#2b1408';
  c.fillStyle = ink; c.strokeStyle = ink; c.lineCap = 'round'; c.lineWidth = Math.max(1.2, r * .06);
  if (m === 1) {
    c.beginPath(); c.moveTo(-r * .27 - e, -r * .02); c.lineTo(-r * .27 + e, -r * .02); c.moveTo(r * .27 - e, -r * .02); c.lineTo(r * .27 + e, -r * .02); c.stroke();
  } else {
    const k = m === 2 ? 1.35 : 1;
    c.beginPath(); c.arc(-r * .27, -r * .02, e * k, 0, 7); c.arc(r * .27, -r * .02, e * k, 0, 7); c.fill();
    c.fillStyle = dark ? '#2b1408' : '#fff';
    c.beginPath(); c.arc(-r * .27 + e * .35, -r * .02 - e * .35, e * .38 * k, 0, 7); c.arc(r * .27 + e * .35, -r * .02 - e * .35, e * .38 * k, 0, 7); c.fill();
  }
  c.fillStyle = ink;
  if (m === 2) {
    c.beginPath(); c.ellipse(0, r * .22, r * .09, r * .12, 0, 0, 7); c.fill();
    c.beginPath(); c.moveTo(-r * .4, -r * .2); c.lineTo(-r * .16, -r * .26); c.moveTo(r * .4, -r * .2); c.lineTo(r * .16, -r * .26); c.stroke();
  } else { c.beginPath(); c.arc(0, r * .1, r * .16, .25, Math.PI - .25); c.stroke(); }
  c.fillStyle = 'rgba(255,90,90,.35)'; c.beginPath(); c.arc(-r * .46, r * .16, r * .11, 0, 7); c.arc(r * .46, r * .16, r * .11, 0, 7); c.fill();
}

// Disco con degradado radial (luz arriba a la izquierda).
export function disc(c, r, col, col2) {
  const g = c.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r);
  g.addColorStop(0, col2); g.addColorStop(1, col); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
}
export function dot(c, x, y, rr, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill(); }
export function blob(c, x, y, rx, ry, rot, col) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fill(); }
// Semilla fija para que el detalle "aleatorio" salga igual siempre.
export function seeded(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

// Pocillo / plato de greda visto desde arriba: devuelve el radio interior para dibujar el contenido.
export function bowl(c, r, inner) {
  disc(c, r, '#8e3a1e', '#c8653b');
  c.strokeStyle = 'rgba(255,220,180,.35)'; c.lineWidth = r * .04; c.beginPath(); c.arc(0, 0, r * .93, Math.PI * 1.05, Math.PI * 1.6); c.stroke();
  c.fillStyle = '#5e2412'; c.beginPath(); c.arc(0, 0, r * .8, 0, 7); c.fill();
  disc(c, r * .76, inner[0], inner[1]);
  return r * .76;
}
// Plato blanco con borde azul.
export function plate(c, r) {
  disc(c, r, '#e3dccb', '#ffffff');
  c.strokeStyle = '#3d6fb5'; c.lineWidth = r * .05; c.beginPath(); c.arc(0, 0, r * .9, 0, 7); c.stroke();
}

export function star(c, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .45 : r; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fill(); }

// Gorro de pascua (temporada navideña).
export function hat(c, r) {
  c.save(); c.translate(-r * .2, -r * .8); c.rotate(-.35); const h = r * .78;
  c.fillStyle = '#c4122f'; c.beginPath(); c.moveTo(-h * .55, h * .2); c.quadraticCurveTo(-h * .05, -h * .95, h * .75, -h * .5); c.quadraticCurveTo(h * .25, -h * .3, h * .5, h * .2); c.closePath(); c.fill();
  c.fillStyle = 'rgba(0,0,0,.15)'; c.beginPath(); c.moveTo(h * .1, h * .2); c.quadraticCurveTo(h * .25, -h * .3, h * .75, -h * .5); c.quadraticCurveTo(h * .3, -h * .15, h * .5, h * .2); c.fill();
  c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, h * .22, h * .66, h * .17, 0, 0, 7); c.fill(); c.beginPath(); c.arc(h * .75, -h * .5, h * .16, 0, 7); c.fill();
  c.restore();
}

// Pañuelo de cueca (portada).
export function panuelo(c, x, y, t, ph, dir) {
  c.save(); c.translate(x, y); c.rotate(dir * (-.5 + Math.sin(t * 7 + ph) * .55)); c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 0);
  c.quadraticCurveTo(dir * 14, -10 + Math.sin(t * 9 + ph) * 5, dir * 30, -4); c.quadraticCurveTo(dir * 34 + Math.sin(t * 8) * 4, 8, dir * 28, 18); c.quadraticCurveTo(dir * 14, 12 + Math.sin(t * 9 + ph) * 4, dir * 2, 20); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = '#5a3a20'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(-dir * 10, 16); c.stroke(); c.restore();
}

// ---- Comidas ya existentes ----
export const BASE = {
  aceituna: (c, r, m) => { disc(c, r, '#3d4a1e', '#7a8a3c'); blob(c, -r * .35, -r * .45, r * .25, r * .13, -.6, 'rgba(255,255,255,.35)'); face(c, r, 1, m); },
  huevo: (c, r, m) => {
    const egg = (k) => { c.beginPath(); c.moveTo(0, -r * .97 * k); c.bezierCurveTo(r * .48 * k, -r * .97 * k, r * .82 * k, -r * .36 * k, r * .8 * k, r * .2 * k); c.bezierCurveTo(r * .78 * k, r * .7 * k, r * .44 * k, r * .97 * k, 0, r * .97 * k); c.bezierCurveTo(-r * .44 * k, r * .97 * k, -r * .78 * k, r * .7 * k, -r * .8 * k, r * .2 * k); c.bezierCurveTo(-r * .82 * k, -r * .36 * k, -r * .48 * k, -r * .97 * k, 0, -r * .97 * k); c.closePath(); };
    const g = c.createRadialGradient(-r * .25, -r * .4, r * .1, 0, 0, r); g.addColorStop(0, '#ffffff'); g.addColorStop(.7, '#f6f2ea'); g.addColorStop(1, '#ddd3c0'); egg(1); c.fillStyle = g; c.fill();
    dot(c, 0, r * .22, r * .5, '#f8e7a8'); const y = c.createRadialGradient(-r * .12, r * .08, r * .05, 0, r * .22, r * .46); y.addColorStop(0, '#ffd84a'); y.addColorStop(1, '#efa818'); c.fillStyle = y; c.beginPath(); c.arc(0, r * .22, r * .46, 0, 7); c.fill();
    c.translate(0, r * .2); face(c, r * .6, 0, m);
  },
  tomate: (c, r, m) => { disc(c, r, '#c8261b', '#ff6a4d'); c.fillStyle = '#2f7d32'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .15 : r * .42; c.lineTo(Math.cos(a) * q, -r * .62 + Math.sin(a) * q * .6); } c.fill(); c.translate(0, r * .12); face(c, r * .9, 1, m); },
  palta: (c, r, m) => { disc(c, r, '#2f4a1a', '#4d6b26'); dot(c, 0, 0, r * .82, '#cfe27a'); dot(c, 0, 0, r * .68, '#eef5a8'); dot(c, 0, r * .2, r * .36, '#8a4a22'); dot(c, -r * .1, r * .1, r * .15, '#b26a3a'); c.translate(0, -r * .3); face(c, r * .7, 0, m); },
  sopaipilla: (c, r, m) => { disc(c, r, '#d9741c', '#ffb347'); c.strokeStyle = '#b0570f'; c.lineWidth = r * .06; c.beginPath(); c.arc(0, 0, r * .85, 0, 7); c.stroke(); [[-.5, .5], [.5, .5], [0, .65], [-.55, -.5], [.55, -.5]].forEach(([x, y]) => dot(c, x * r, y * r, r * .06, '#a54d0c')); face(c, r, 0, m); },
  empanada: (c, r, m) => {
    plate(c, r);
    c.save(); c.translate(0, r * .1); const g = c.createLinearGradient(0, -r * .6, 0, r * .3); g.addColorStop(0, '#f3b552'); g.addColorStop(1, '#c97a22'); c.fillStyle = g; c.beginPath(); c.moveTo(-r * .78, r * .22); c.quadraticCurveTo(-r * .72, -r * .72, 0, -r * .68); c.quadraticCurveTo(r * .72, -r * .72, r * .78, r * .22); c.closePath(); c.fill();
    for (let i = 0; i < 9; i++) { const x = -r * .72 + i * r * .18; blob(c, x, r * .24, r * .1, r * .07, .6, '#b8661a'); blob(c, x - r * .02, r * .21, r * .05, r * .03, .6, '#e9a347'); }
    c.restore(); c.translate(0, -r * .12); face(c, r * .8, 0, m);
  },
  marraqueta: (c, r, m) => { disc(c, r, '#c98a3e', '#f2c77a'); c.strokeStyle = '#8c5418'; c.lineWidth = r * .09; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -r * .85); c.lineTo(0, r * .85); c.moveTo(-r * .85, 0); c.lineTo(r * .85, 0); c.stroke(); dot(c, -r * .4, -r * .4, r * .18, 'rgba(255,255,255,.3)'); face(c, r * .85, 0, m); },
  alfajor: (c, r, m) => { dot(c, 0, 0, r, '#e2a764'); disc(c, r * .9, '#4a2512', '#7a4325'); c.strokeStyle = '#f5e6c8'; c.lineWidth = r * .06; c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(-r * .6 + i * r * .15, (i % 2 ? -1 : 1) * r * .12 - r * .45); c.stroke(); c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(-r * .6 + i * r * .15, (i % 2 ? -1 : 1) * r * .12 + r * .5); c.stroke(); face(c, r * .85, 1, m); },
  pastelChoclo: (c, r, m) => { const ri = bowl(c, r, ['#e0a63a', '#ffd26a']); [[-.4, -.3, .12], [.35, -.4, .1], [.45, .3, .14], [-.3, .45, .11], [0, -.05, .08]].forEach(([x, y, s]) => dot(c, x * ri, y * ri, s * ri, '#9c5a1c')); face(c, r * .7, 0, m); },
  tortaMilHojas: (c, r, m) => {
    dot(c, 0, 0, r, '#d9b07a'); c.strokeStyle = '#a87436'; c.lineWidth = r * .025; for (let k = 1; k < 5; k++) { c.beginPath(); c.arc(0, 0, r * (1 - k * .035), 0, 7); c.stroke(); }
    disc(c, r * .84, '#f3e6cf', '#fffaf0'); c.strokeStyle = '#c07a2c'; c.lineWidth = r * .07; c.beginPath(); c.arc(0, 0, r * .62, 0, 7); c.stroke();
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; blob(c, Math.cos(a) * r * .74, Math.sin(a) * r * .74, r * .07, r * .045, a, '#7a4a22'); }
    face(c, r * .7, 0, m);
  },
};
