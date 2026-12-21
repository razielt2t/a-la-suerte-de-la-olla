// Compartir: imagen del resultado, enlace para retar y texto.
import { ARTIFACT_URL } from './config.js';
import { fmtKey } from './rng.js';

// Dirección del juego: la propia página si está en un dominio propio; si no, el artifact.
export function baseUrl() {
  const h = location.hostname;
  if (/^https?:$/.test(location.protocol) && h && !/claude|localhost|127\.0\.0\.1/.test(h)) return location.href.split('#')[0];
  return ARTIFACT_URL;
}
export const retoHash = S => `#reto-${S.menu}-${S.seed}-${S.score}`;
export function parseReto(h) {
  const m = /^#reto-([a-z]+)-(\d+)-(\d+)$/.exec(h || ''); return m ? { menu: m[1], seed: +m[2], target: +m[3] } : null;
}
export const linkFor = S => baseUrl() + retoHash(S);
export function shareText(S, items) {
  const where = S.mode === 'daily' ? `en el desafío del ${fmtKey(S.seed)}` : 'en ¡A la suerte de la olla!';
  return `Llegué a ${items[S.top].n.toLowerCase()} con ${S.score} puntos ${where}. ¿Me ganai?`;
}

// Imagen 1080×1350 para historias y WhatsApp.
export function buildImage({ S, items, menuName, sprites, drawBoard, label, skin }) {
  const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1350; const c = cv.getContext('2d');
  let g = c.createLinearGradient(0, 0, 0, 1350); g.addColorStop(0, '#ffd56b'); g.addColorStop(1, '#f6a93b'); c.fillStyle = g; c.fillRect(0, 0, 1080, 1350);
  const pen = ['#d52b1e', '#ffffff', '#0039a6'];
  c.strokeStyle = '#3a2616'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 40); c.quadraticCurveTo(540, 130, 1080, 40); c.stroke();
  for (let i = 0; i < 24; i++) { const u = (i + .5) / 24, x = u * 1080, y = 40 + 90 * u * (1 - u) * 2; c.fillStyle = pen[i % 3]; c.beginPath(); c.moveTo(x - 18, y); c.lineTo(x + 18, y); c.lineTo(x, y + 44); c.fill(); }
  c.textAlign = 'center'; c.fillStyle = '#a8462a'; c.font = "74px 'Lilita One', system-ui, sans-serif"; c.fillText('¡A la suerte de la olla!', 540, 236);
  c.fillStyle = '#2b1408'; c.fillText('¡A la suerte de la olla!', 540, 228);
  c.font = "800 40px Nunito, system-ui, sans-serif"; c.fillText(`${label} · ${menuName}`, 540, 292);
  // paila
  const bx = 70, by = 340, bw = 500, bh = bw * 560 / 380;
  c.fillStyle = skin.b; rr(c, bx - 22, by - 24, bw + 44, bh + 46, 40); c.fill();
  c.fillStyle = skin.a; rr(c, bx - 16, by - 30, bw + 32, 34, 16); c.fill();
  c.save(); rr(c, bx, by, bw, bh, 30); c.clip(); drawBoard(c, bx, by, bw / 380); c.restore();
  // datos
  const cx = 820; c.fillStyle = '#2b1408';
  c.font = "800 38px Nunito, system-ui, sans-serif"; c.fillText('Puntaje', cx, 420);
  c.font = "150px 'Lilita One', system-ui, sans-serif"; c.fillText(String(S.score), cx, 560);
  c.font = "800 38px Nunito, system-ui, sans-serif"; c.fillText('Llegué a', cx, 660);
  const im = sprites[S.top], w = 230; c.drawImage(im, cx - w / 2, 680, w, w);
  c.font = "56px 'Lilita One', system-ui, sans-serif"; wrap(c, items[S.top].n, cx, 970, 400, 60);
  c.font = "800 38px Nunito, system-ui, sans-serif"; c.fillText(`${S.done} encargos`, cx, 1100);
  c.fillStyle = '#1d3f8f'; rr(c, 70, 1190, 940, 110, 55); c.fill();
  c.fillStyle = '#fff'; c.font = "52px 'Lilita One', system-ui, sans-serif"; c.fillText('¿Me ganai? Juega la misma paila', 540, 1262);
  return cv;
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); }
function wrap(c, t, x, y, maxW, lh) { const ws = t.split(' '); let line = '', yy = y; for (const w of ws) { const tst = line ? line + ' ' + w : w; if (c.measureText(tst).width > maxW && line) { c.fillText(line, x, yy); line = w; yy += lh; } else line = tst; } c.fillText(line, x, yy); }

// Intenta compartir el archivo; si no se puede, copiarlo; si tampoco, devuelve 'show' para mostrarlo.
export async function shareImage(cv, text, url) {
  const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
  const file = new File([blob], 'a-la-olla.png', { type: 'image/png' });
  if (window.OllaApp) { const r = new FileReader(); const data = await new Promise(k => { r.onload = () => k(r.result); r.readAsDataURL(blob); }); window.OllaApp.share(`${text} ${url}`, data.split(',')[1]); return 'shared'; }   // app de Android
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: `${text} ${url}` }); return 'shared'; } }
  catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }
  try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); return 'copied'; } catch (e) { }
  return 'show';
}
