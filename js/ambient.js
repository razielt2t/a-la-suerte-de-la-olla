// Capa de ambiente animada sobre cualquier escenario. Cambia con el nivel:
// nivel 1 de cada receta = de día (nubes y papel picado), nivel 2 = atardecer (faroles que suben),
// nivel 3 = de noche (luciérnagas y fuegos artificiales). Los focos del escenario barren siempre
// y se aceleran a medida que se acaba el tiempo; en fiebre se ponen de colores.
let parts = [], fw = [], fwT = 2, lastK = -1;
const rnd = (a, b) => a + Math.random() * (b - a);

export function paintAmbient(c, w, h, t, dt, lv) {
  if (!lv) { parts = []; fw = []; lastK = -1; return; }
  const { k, i, it = 0, fev = false } = lv, hue = (i * 41 + 20) % 360;
  if (k !== lastK) { parts = []; fw = []; lastK = k; }

  // 1. luz del momento del día
  if (k === 1) { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,120,40,.32)'); g.addColorStop(.6, 'rgba(255,170,80,.12)'); g.addColorStop(1, 'rgba(120,30,60,.18)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  if (k === 2) { c.fillStyle = 'rgba(10,15,60,.38)'; c.fillRect(0, 0, w, h); }

  // 2. focos que barren el escenario
  c.save(); c.globalCompositeOperation = 'lighter';
  const sp = .5 + it * 1.2 + (fev ? 1 : 0);
  for (let j = 0; j < 0; j++) {
    const a = Math.sin(t * sp * (.7 + j * .23) + j * 2) * .55 + Math.PI / 2, ox = w * (.15 + j * .35), len = h * 1.3;
    const col = fev ? `hsla(${(t * 200 + j * 120) % 360},90%,60%,` : `hsla(${(hue + j * 30) % 360},80%,${k === 2 ? 70 : 80}%,`;
    const g = c.createLinearGradient(ox, -10, ox + Math.cos(a) * len, Math.sin(a) * len); g.addColorStop(0, col + (k === 2 ? .3 : .18) + ')'); g.addColorStop(1, col + '0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(ox, -10);
    c.lineTo(ox + Math.cos(a - .12) * len, Math.sin(a - .12) * len); c.lineTo(ox + Math.cos(a + .12) * len, Math.sin(a + .12) * len); c.closePath(); c.fill();
  }
  c.restore();

  // 3. partículas propias de cada momento
  const want = Math.round((k === 0 ? 40 : k === 1 ? 18 : 45) * (1 + it * .6));
  while (parts.length < want) parts.push(spawn(k, w, h, hue, parts.length < want / 2));
  for (const p of parts) {
    p.x += p.vx * dt + Math.sin(t * p.f + p.ph) * p.sw * dt; p.y += p.vy * dt; p.r0 += p.vr * dt;
    if (p.y > h + 30 || p.y < -60 || p.x < -60 || p.x > w + 60) Object.assign(p, spawn(k, w, h, hue, false));
    c.save(); c.translate(p.x, p.y);
    if (k === 0) { // papel picado / confeti que cae girando
      c.rotate(p.r0); c.scale(1, Math.cos(t * 4 + p.ph)); c.fillStyle = p.c; c.fillRect(-p.s, -p.s * .6, p.s * 2, p.s * 1.2);
    } else if (k === 1) { // faroles que suben
      const fl = .8 + .2 * Math.sin(t * 9 + p.ph); c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(0, 0, 1, 0, 0, p.s * 3); g.addColorStop(0, `rgba(255,190,90,${.5 * fl})`); g.addColorStop(1, 'rgba(255,190,90,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, p.s * 3, 0, 7); c.fill();
      c.globalCompositeOperation = 'source-over'; c.fillStyle = p.c; c.beginPath(); c.ellipse(0, 0, p.s * .8, p.s, 0, 0, 7); c.fill(); c.fillStyle = `rgba(255,240,180,${fl})`; c.fillRect(-p.s * .3, p.s * .4, p.s * .6, p.s * .3);
    } else { // luciérnagas
      const bl = Math.max(0, Math.sin(t * p.f * 2 + p.ph)); c.globalCompositeOperation = 'lighter';
      const g = c.createRadialGradient(0, 0, 0, 0, 0, p.s * 4); g.addColorStop(0, `rgba(220,255,140,${.9 * bl})`); g.addColorStop(1, 'rgba(220,255,140,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, p.s * 4, 0, 7); c.fill();
    }
    c.restore();
  }

  // 4. de noche: fuegos artificiales (más seguidos con fiebre o al final)
  if (k === 2) {
    fwT -= dt; if (fwT <= 0) { fwT = rnd(1.2, 3) / (1 + it + (fev ? 2 : 0)); const x = rnd(w * .05, w * .95), y = rnd(h * .08, h * .35), hc = rnd(0, 360) | 0, n = 34; for (let q = 0; q < n; q++) { const a = q / n * 6.283, s = rnd(90, 170); fw.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1.3, c: hc }); } }
    c.save(); c.globalCompositeOperation = 'lighter';
    fw = fw.filter(p => (p.l -= dt) > 0);
    for (const p of fw) { p.vy += 60 * dt; p.vx *= .985; p.vy *= .985; p.x += p.vx * dt; p.y += p.vy * dt; c.fillStyle = `hsla(${p.c},95%,65%,${Math.min(1, p.l)})`; c.beginPath(); c.arc(p.x, p.y, 2.4, 0, 7); c.fill(); }
    c.restore();
  }
}

function spawn(k, w, h, hue, anywhere) {
  const C0 = ['#d52b1e', '#ffd35a', '#2f7dd8', '#ff4fd8', '#7dff7a', '#ffffff', `hsl(${hue},85%,60%)`];
  if (k === 0) return { x: rnd(0, w), y: anywhere ? rnd(-20, h) : rnd(-50, -10), vx: rnd(-15, 15), vy: rnd(30, 70), f: rnd(1, 2.5), ph: rnd(0, 7), sw: rnd(10, 40), s: rnd(3, 6), r0: rnd(0, 7), vr: rnd(-3, 3), c: C0[Math.random() * C0.length | 0] };
  if (k === 1) return { x: rnd(0, w), y: anywhere ? rnd(0, h) : h + rnd(10, 40), vx: rnd(-6, 6), vy: rnd(-35, -18), f: rnd(.5, 1.2), ph: rnd(0, 7), sw: rnd(8, 20), s: rnd(5, 9), r0: 0, vr: 0, c: ['#e0402a', '#f08a2a', '#d8b040'][Math.random() * 3 | 0] };
  return { x: rnd(0, w), y: anywhere ? rnd(h * .1, h) : rnd(h * .3, h), vx: rnd(-10, 10), vy: rnd(-8, 8), f: rnd(.8, 2), ph: rnd(0, 7), sw: rnd(15, 35), s: rnd(2, 3.5), r0: 0, vr: 0, c: '' };
}
