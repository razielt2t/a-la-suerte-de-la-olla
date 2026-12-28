// Audio: la cueca original de la primera versión (guitarra, arpa, bombo, pandero y palmas, 6/8 alternado con 3/4)
// y sus efectos de sonido, tal como estaban en la versión de una sola página (_archivo/v3-una-pagina.html).

const A = { c: null, m: null, s: null, noise: null, on: { mus: true, sfx: true } };
let KEY = 0;   // tono de la música: cambia cada tantas partes (los efectos siempre en 0)
const midi = n => 440 * 2 ** ((n + KEY - 69) / 12);

export function aInit() {
  try {
    if (!A.c) {
      const C = window.AudioContext || window.webkitAudioContext; A.c = new C(); const comp = A.c.createDynamicsCompressor(); comp.connect(A.c.destination);
      A.m = A.c.createGain(); A.m.connect(comp); A.s = A.c.createGain(); A.s.connect(comp);
      const b = A.c.createBuffer(1, A.c.sampleRate * .5, A.c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; A.noise = b;
      vols(); setTimeout(bakeSfx, 2500);
    }
    A.c.resume();
  } catch (e) { }
}
export function setOn(k, v) { A.on[k] = v; vols(); }
function vols() { if (A.c) { A.m.gain.value = A.on.mus ? .3 : 0; A.s.gain.value = A.on.sfx ? .7 : 0; } }
export function suspend() { A.c?.suspend(); }

function pluck(n, t, dur, vol, type, cut, dest) { const c = A.c, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = type; o.frequency.value = midi(n); f.type = 'lowpass'; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(cut * .2, t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .005); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(f).connect(g).connect(dest); o.start(t); o.stop(t + dur + .05); }
function sweep(f1, f2, t, dur, vol, type, dest) { const c = A.c, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g).connect(dest); o.start(t); o.stop(t + dur + .02); }
function hiss(t, vol, freq, dur, dest, type) { const c = A.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = A.noise; f.type = type || 'highpass'; f.frequency.value = freq; if (type === 'bandpass') f.Q.value = 1.2; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f).connect(g).connect(dest); s.start(t, Math.random() * .3); s.stop(t + dur + .02); }
export function clap(t, v, d) { d = d || A.s; hiss(t, v, 1400, .07, d, 'bandpass'); hiss(t + .012, v * .8, 1100, .09, d, 'bandpass'); }
const ok = () => A.c && A.on.sfx && (A.c.state === 'running' || A.off);
// voz sostenida (lead / bajo largo): ataque corto, mantiene y cae al final
function tone(n, t, dur, vol, type, cut, dest) { const c = A.c, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = type; o.frequency.value = midi(n); f.type = 'lowpass'; f.frequency.value = cut; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.setValueAtTime(vol, t + dur * .7); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(f).connect(g).connect(dest); o.start(t); o.stop(t + dur + .03); }
let tk = 0;

let MAPG = null;
/* voz de cada personaje: b tono, r rapidez, v vocales, f subidas y bajadas, s cómo se desliza cada sílaba, q qué tan de golpe, rr ronquido, n ruido [fuerza, tono, largo] */
const VOX = {
  puma: { b: .52, r: .5, v: [3, 0, 3], f: [1, 1.25, .85], s: [1.3, .7, .75], rr: 27, n: [.05, 900, .09] },
  pingu: { b: .92, r: .85, v: [5, 5, 4], f: [1, 1.3, .9, 1.2], s: [1.18, .78], rr: 44, n: [.03, 2600, .03] },
  alpaca: { b: .88, r: .42, v: [4, 4, 1], f: [1, 1.18, .9], s: [1.3, .8, 1.15] },
  chancho: { b: .4, r: 1, v: [3, 3, 3, 2], f: [1, .9, 1.1, 2.7], s: [.8, .85, .75, 1.5], rr: 36, n: [.13, 620, .07] },
  quiltro: { b: .95, r: .58, v: [3, 0], f: [1.1, 1.3], s: [.42, .36], q: .45, n: [.09, 1300, .04] },
};
export const SFX = {
  drop() { if (!ok()) return; const t = A.c.currentTime; sweep(320, 120, t, .12, .35, 'sine', A.s); hiss(t, .08, 2500, .05, A.s); },
  thud(v) { if (!ok()) return; sweep(160, 70, A.c.currentTime, .08, Math.min(.25, v), 'sine', A.s); },
  merge(k) { if (!ok()) return; const t = A.c.currentTime, n = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93][k] || 93; sweep(1100, 260, t, .07, .25, 'sine', A.s); pluck(n, t + .02, .45, .22, 'triangle', 5000, A.s); pluck(n - 4, t + .07, .4, .12, 'triangle', 5000, A.s); if (k >= 5) { pluck(n - 12, t, .7, .2, 'sawtooth', 1500, A.s); sweep(140, 45, t, .25, .5, 'sine', A.s); } },
  combo(n) { if (!ok()) return; const t = A.c.currentTime + .1; for (let i = 0; i < Math.min(n, 5); i++) clap(t + i * .09, .4, A.s); },
  click() { if (!ok()) return; sweep(1400, 900, A.c.currentTime, .04, .12, 'square', A.s); },
  warn() { if (!ok()) return; pluck(81, A.c.currentTime, .12, .1, 'square', 2500, A.s); },
  spoon() { if (!ok()) return; const t = A.c.currentTime; sweep(500, 1300, t, .14, .15, 'triangle', A.s); pluck(86, t + .1, .3, .12, 'triangle', 5000, A.s); },
  over(rec) { if (!ok()) return; const t = A.c.currentTime; (rec ? [67, 71, 74, 79, 83] : [74, 70, 67, 62, 55]).forEach((n, i) => pluck(n, t + i * .14, .6, .2, 'triangle', 3000, A.s)); if (!rec) sweep(200, 50, t + .7, .5, .4, 'sine', A.s); },
  huifa() { if (!ok()) return; const t = A.c.currentTime; [67, 71, 74, 79, 83, 86, 91].forEach((n, i) => pluck(n, t + i * .06, .7, .15, 'triangle', 5000, A.s)); for (let i = 0; i < 6; i++) clap(t + i * .11, .45, A.s); sweep(500, 1400, t + .45, .25, .12, 'triangle', A.s); },
  // moneda de tragamonedas: n monedas (1..8) en cascada
  coin(n) { if (!ok()) return; n = Math.max(1, Math.min(8, n | 0 || 1)); const t = A.c.currentTime; for (let i = 0; i < n; i++) { const u = t + i * .075 + Math.random() * .015, p = 86 + (i % 3) * 2; pluck(p, u, .05, .09, 'square', 6000, A.s); pluck(p + 5, u + .045, .22 + (i === n - 1 ? .2 : 0), .09, 'square', 7000, A.s); hiss(u, .05, 8000, .04, A.s); } },
  // premio mayor: arpegio que sube, tres golpes y acorde final con lluvia de monedas (~1.5 s)
  // ta-tán grande (fin de turno / premio mayor), ~0.6 s
  jackpot0() { if (!ok()) return; const t = A.c.currentTime; accord([67, 71, 74], t, .1, .08, A.s); tone(55, t, .1, .06, 'sawtooth', 1500, A.s); accord([72, 76, 79, 84], t + .13, .45, .1, A.s); tone(48, t + .13, .45, .08, 'sawtooth', 1500, A.s); pluck(88, t + .13, .5, .07, 'triangle', 9000, A.s); clap(t, .3, A.s); clap(t + .13, .4, A.s); sweep(150, 45, t + .13, .2, .35, 'sine', A.s); },
  // variantes cortas de premio (~0.6 s) para no repetir siempre el mismo
  // "¡voilà!": dos golpes de acorde de acordeón
  jackpot1() { if (!ok()) return; const t = A.c.currentTime, u = (Math.random() * 3 | 0) * 2; accord([67, 71, 74].map(n => n + u), t, .12, .07, A.s); accord([72, 76, 79].map(n => n + u), t + .16, .45, .08, A.s); pluck(84 + u, t + .16, .5, .06, 'triangle', 8000, A.s); clap(t + .16, .25, A.s); },
  // campanitas que bajan y suben
  jackpot2() { if (!ok()) return; const t = A.c.currentTime, u = [0, 2, 5][Math.random() * 3 | 0]; [91, 88, 84, 86, 91].forEach((n, i) => pluck(n + u, t + i * .07, .35, .11, 'triangle', 9000, A.s)); pluck(79 + u, t + .3, .4, .05, 'square', 4000, A.s); },
  // fanfarria de tres notas
  jackpot3() { if (!ok()) return; const t = A.c.currentTime, u = [0, 3, -2][Math.random() * 3 | 0]; [[67, .09], [72, .09], [76, .4]].forEach(([n, d], i) => { tone(n + u, t + i * .1, d, .07, 'square', 4200, A.s); tone(n + u - 12, t + i * .1, d, .04, 'sawtooth', 2000, A.s); }); for (let i = 0; i < 4; i++) pluck(91 + (Math.random() * 5 | 0), t + .25 + i * .06, .1, .035, 'square', 7000, A.s); },
  jackpot(big) { if (!ok()) return; if (big) return SFX.jackpot0(); let k; do k = 1 + (Math.random() * 3 | 0); while (k === jkLast); jkLast = k; SFX['jackpot' + k](); },
  // pedido listo: caja registradora ("ka-ching") + dos campanitas que suben (~0.8 s). Solo suena al completar un pedido.
  served() { if (!ok()) return; const t = A.c.currentTime; hiss(t, .35, 1800, .06, A.s, 'bandpass'); sweep(180, 90, t, .07, .25, 'sine', A.s); [96, 100, 103].forEach((n, i) => pluck(n, t + .07 + i * .025, 1.1, .1, 'triangle', 9000, A.s)); pluck(84, t + .32, .5, .12, 'triangle', 6000, A.s); pluck(91, t + .44, .7, .13, 'triangle', 7000, A.s); tone(72, t + .44, .4, .05, 'square', 3000, A.s); },
  // pedido nuevo: timbre de mesón de cocina ("¡din!"), una sola campanada metálica (~0.7 s)
  neworder() { if (!ok()) return; const t = A.c.currentTime; pluck(93, t, 1.2, .14, 'sine', 9000, A.s); pluck(100.3, t, .9, .06, 'sine', 9000, A.s); pluck(105, t, .5, .03, 'triangle', 9000, A.s); hiss(t, .06, 5000, .02, A.s); },
  // humor negro (sorpresas raras): ¡SPLAT! de kétchup y disparo
  splat() { if (!ok()) return; const t = A.c.currentTime; hiss(t, .5, 500, .18, A.s, 'lowpass'); sweep(220, 50, t, .16, .35, 'sine', A.s); sweep(900, 300, t + .05, .12, .08, 'triangle', A.s); hiss(t + .12, .15, 1200, .25, A.s, 'bandpass'); },
  // eventos random: crujido de la olla que se ladea, estornudo del chef, ladrido y mordisco del perrito
  creak() { if (!ok()) return; const t = A.c.currentTime; for (let i = 0; i < 5; i++) { sweep(180 + i * 25, 120 + i * 20, t + i * .07, .08, .07, 'sawtooth', A.s); } hiss(t, .06, 600, .4, A.s, 'bandpass'); },
  sneeze0() { if (!ok()) return; const t = A.c.currentTime; sweep(300, 420, t, .3, .06, 'triangle', A.s); sweep(320, 480, t + .5, .35, .07, 'triangle', A.s); },
  sneeze() { if (!ok()) return; const t = A.c.currentTime; hiss(t, .5, 2400, .3, A.s); sweep(600, 200, t, .25, .12, 'triangle', A.s); },
  meow() { if (!ok()) return; const t = A.c.currentTime; sweep(520, 880, t, .18, .12, 'triangle', A.s); sweep(880, 430, t + .18, .32, .12, 'triangle', A.s); sweep(1040, 1760, t, .18, .03, 'sawtooth', A.s); },
  squeak() { if (!ok()) return; const t = A.c.currentTime; sweep(1800, 2600, t, .08, .07, 'sine', A.s); sweep(2600, 2000, t + .08, .08, .05, 'sine', A.s); hiss(t, .08, 5000, .12, A.s); },
  bark() { if (!ok()) return; const t = A.c.currentTime; for (const u of [0, .22]) { sweep(520, 260, t + u, .1, .16, 'sawtooth', A.s); hiss(t + u, .1, 900, .06, A.s, 'bandpass'); } },
  burp() { if (!ok()) return; const t = A.c.currentTime; sweep(110, 70, t, .45, .22, 'sawtooth', A.s); sweep(140, 80, t + .05, .4, .12, 'square', A.s); },
  thud() { if (!ok()) return; const t = A.c.currentTime; for (const u of [0, .14, .28]) { sweep(140, 50, t + u, .08, .2, 'sine', A.s); hiss(t + u, .05, 300, .05, A.s, 'lowpass'); } },
  crash() { if (!ok()) return; const t = A.c.currentTime; for (let i = 0; i < 6; i++) { hiss(t + i * .06, .2, 3000 + i * 400, .09, A.s, 'highpass'); sweep(1800 - i * 120, 900, t + i * .06, .12, .05, 'triangle', A.s); } },
  plate() { if (!ok()) return; const t = A.c.currentTime; sweep(1400, 1200, t, .12, .07, 'triangle', A.s); sweep(2100, 1900, t, .1, .04, 'sine', A.s); },
  chomp() { if (!ok()) return; const t = A.c.currentTime; for (const u of [0, .12]) { hiss(t + u, .25, 500, .05, A.s, 'lowpass'); sweep(200, 90, t + u, .06, .15, 'square', A.s); } },
  boo() { if (!ok()) return; const t = A.c.currentTime; for (const [f, d] of [[110, 0], [138, .05], [92, .1], [165, .08]]) { sweep(f * 1.1, f * .8, t + d, 1.1, .05, 'sawtooth', A.s); } hiss(t, .05, 700, 1, A.s, 'bandpass'); },
  stab() { if (!ok()) return; const t = A.c.currentTime; hiss(t, .4, 700, .06, A.s, 'lowpass'); sweep(260, 90, t, .09, .3, 'square', A.s); pluck(57, t + .02, .25, .08, 'triangle', 2000, A.s); },
  shot() { if (!ok()) return; const t = A.c.currentTime; hiss(t, .35, 900, .05, A.s); hiss(t, .3, 300, .25, A.s, 'lowpass'); sweep(140, 35, t, .3, .3, 'sine', A.s); hiss(t + .25, .08, 2500, .4, A.s); },
  // tic de reloj (alterna tic/tac)
  /* mapa de avance */
  // modo mascota
  bell() { if (!ok()) return; const t = A.c.currentTime; for (let i = 0; i < 3; i++) [1240, 1870, 2790].forEach((f, k) => sweep(f, f * .995, t + i * .17, .5, .13 / (k + 1), 'sine', A.s)); },
  punch(k = 1) { if (!ok()) return; const t = A.c.currentTime; sweep(190, 55, t, .13, .5 * k, 'triangle', A.s); hiss(t, .32 * k, 1100, .06, A.s, 'bandpass'); hiss(t, .14 * k, 3500, .03, A.s); },
  block() { if (!ok()) return; const t = A.c.currentTime; sweep(330, 180, t, .06, .22, 'triangle', A.s); hiss(t, .14, 600, .05, A.s, 'bandpass'); },
  purr() { if (!ok()) return; const t = A.c.currentTime; for (let i = 0; i < 9; i++) sweep(62, 48, t + i * .045, .04, .16, 'triangle', A.s); },
  snore(k) { if (!ok()) return; const t = A.c.currentTime; if (k) sweep(520, 300, t, .7, .035, 'sine', A.s); else { sweep(70, 120, t, .8, .09, 'sawtooth', A.s); hiss(t, .05, 500, .8, A.s, 'bandpass'); } },
  pop() { if (!ok()) return; const t = A.c.currentTime; sweep(300, 1300, t, .06, .2, 'sine', A.s); },
  splash() { if (!ok()) return; const t = A.c.currentTime; hiss(t, .3, 900, .3, A.s, 'lowpass'); hiss(t + .05, .16, 2600, .25, A.s, 'bandpass'); sweep(500, 160, t, .12, .1, 'sine', A.s); },
  drip() { if (!ok()) return; const t = A.c.currentTime; hiss(t, .07, 3200, .12, A.s); sweep(900 + Math.random() * 500, 1700, t, .04, .035, 'sine', A.s); },
  scrub() { if (!ok()) return; const t = A.c.currentTime; hiss(t, .1, 2200, .08, A.s, 'bandpass'); sweep(1300, 1900, t, .06, .03, 'sine', A.s); },
  boing() { if (!ok()) return; const t = A.c.currentTime; sweep(140, 420, t, .09, .25, 'triangle', A.s); sweep(420, 180, t + .09, .16, .16, 'triangle', A.s); },
  fling() { if (!ok()) return; const t = A.c.currentTime; sweep(420, 1900, t, .5, .16, 'triangle', A.s); sweep(1900, 700, t + .5, 1, .1, 'sine', A.s); },
  fall() { if (!ok()) return; const t = A.c.currentTime; sweep(1700, 260, t, .9, .12, 'sine', A.s); },
  twinkle() { if (!ok()) return; const t = A.c.currentTime; [96, 100, 103, 108].forEach((n, i) => pluck(n, t + i * .05, .5, .09, 'sine', 9000, A.s)); },
  gulp() { if (!ok()) return; const t = A.c.currentTime; sweep(260, 110, t, .1, .25, 'sine', A.s); sweep(160, 330, t + .11, .08, .16, 'sine', A.s); },
  dig() { if (!ok()) return; const t = A.c.currentTime; hiss(t, .22, 700, .08, A.s, 'bandpass'); },
  toot() { if (!ok()) return; const t = A.c.currentTime; for (let i = 0; i < 7; i++) sweep(105 + Math.random() * 30, 80, t + i * .05, .05, .16, 'sawtooth', A.s); },
  lala(i) { if (!ok()) return; const n = [72, 76, 79, 76, 77, 74, 71, 72][(i | 0) % 8]; tone(n, A.c.currentTime, .26, .1, 'triangle', 2200, A.s); tone(n + 12, A.c.currentTime, .26, .03, 'square', 2400, A.s); },
  grow() { if (!ok()) return; const t = A.c.currentTime; [67, 72, 76, 79, 84, 88].forEach((n, i) => pluck(n, t + i * .08, .6, .13, 'triangle', 6000, A.s)); sweep(200, 900, t, .5, .1, 'triangle', A.s); },
  ufo() { if (!ok()) return; const t = A.c.currentTime; for (let i = 0; i < 8; i++) { sweep(500, 900, t + i * .24, .12, .05, 'sine', A.s); sweep(900, 500, t + i * .24 + .12, .12, .05, 'sine', A.s); } },
  mapHop() { if (!ok()) return; const t = A.c.currentTime; sweep(260, 620, t, .16, .13, 'triangle', A.s); sweep(620, 760, t + .14, .1, .05, 'sine', A.s); },
  mapLand() { if (!ok()) return; const t = A.c.currentTime; sweep(190, 80, t, .1, .2, 'sine', A.s); hiss(t, .1, 900, .04, A.s, 'lowpass'); },
  mapPin() { if (!ok()) return; const t = A.c.currentTime; sweep(900, 1500, t, .07, .08, 'triangle', A.s); pluck(88, t + .06, .35, .1, 'sine', 8000, A.s); pluck(95, t + .14, .5, .08, 'sine', 8000, A.s); },
  mapStep(i) { if (!ok()) return; const t = A.c.currentTime; pluck(76 + (i % 8) * 2, t, .12, .05, 'sine', 7000, A.s); },
  mapReady() { if (!ok()) return; const t = A.c.currentTime; sweep(200, 520, t, .35, .07, 'triangle', A.s); },
  mapArrive() { if (!ok()) return; const t = A.c.currentTime; [79, 83, 86, 91].forEach((n, i) => pluck(n, t + i * .07, .6, .1, 'triangle', 6000, A.s)); },
  /* musiquita de viaje: alegre y saltarina, dura lo que dura el mapa */
  mapMusic(dur = 6) { if (!ok()) return; SFX.mapMusicStop(); const c = A.c, g = c.createGain(), t0 = c.currentTime + .05, b = 60 / 150; g.gain.value = 1; g.connect(A.s); MAPG = g;
    const mel = [72, 76, 79, 76, 81, 79, 76, 74, 72, 76, 79, 84, 83, 79, 81, 83, 84, 0, 79, 76, 77, 81, 79, 77, 76, 79, 84, 79, 76, 74, 72, 0];
    const bas = [48, 55, 53, 55, 48, 55, 50, 55];
    const n = Math.floor(dur / (b / 2));
    const o = Math.random() < .5 ? 16 : 0;   /* parte por una mitad o por la otra */
    for (let i = 0; i < n; i++) { const t = t0 + i * b / 2, m = mel[(i + o) % mel.length]; if (m) pluck(m, t, .22, .05, 'triangle', 5200, g);
      if (i % 2 === 0) { pluck(bas[(i / 2 | 0) % bas.length], t, .3, .07, 'sine', 900, g); }
      if (i % 4 === 2) hiss(t, .03, 6000, .03, g); if (i % 8 === 4) clap(t, .08, g); }
    g.gain.setValueAtTime(1, t0 + dur - .5); g.gain.linearRampToValueAtTime(0, t0 + dur); },
  mapMusicStop() { if (!MAPG) return; const g = MAPG, t = A.c.currentTime; MAPG = null; try { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + .25); setTimeout(() => g.disconnect(), 400); } catch (e) { } },
  tick() { if (!ok()) return; const t = A.c.currentTime, h = tk++ % 2; hiss(t, .25, h ? 2600 : 3400, .025, A.s, 'bandpass'); sweep(h ? 1500 : 1900, h ? 1200 : 1500, t, .03, .12, 'sine', A.s); },
  // silbido de lanzamiento
  whoosh() { if (!ok()) return; const c = A.c, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = A.noise; f.type = 'bandpass'; f.Q.value = 2.5; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(2600, t + .14); f.frequency.exponentialRampToValueAtTime(900, t + .3); g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(.5, t + .1); g.gain.exponentialRampToValueAtTime(.0008, t + .3); s.connect(f).connect(g).connect(A.s); s.start(t, Math.random() * .15); s.stop(t + .32); },
  // balbuceo de títere: k 0 normal, 1 feliz, 2 enojado (~0.6 s)
  blah(k) { if (!ok()) return; k = k | 0; const c = A.c, t0 = c.currentTime, V = [[800, 1200], [400, 2000], [300, 2300], [500, 900], [350, 700]], base = [190, 280, 130][k] || 190, nb = 4 + (Math.random() * 3 | 0), dt = .6 / nb; for (let i = 0; i < nb; i++) { const t = t0 + i * dt + Math.random() * .02, d = dt * (.6 + Math.random() * .3), o = c.createOscillator(), g = c.createGain(), v = V[Math.random() * 5 | 0], f0 = base * (1 + (Math.random() - .5) * .3) * (k === 1 ? 1 + i * .06 : 1); o.type = k === 2 ? 'square' : 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * (k === 1 ? 1.25 : k === 2 ? .8 : Math.random() < .5 ? 1.15 : .88), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k === 2 ? .6 : .5, t + .01); g.gain.exponentialRampToValueAtTime(.0008, t + d); v.forEach((fq, j) => { const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fq; f.Q.value = 5 + j * 3; o.connect(f).connect(g); }); g.connect(A.s); o.start(t); o.stop(t + d + .02); } },
  // voces de títere: murmullo falso con vocales (formantes) y consonantes de ruido.
  // who: 'chef' (hombre grave; enojado = más fuerte, áspero y con quiebres) o 'pudu' (agudo y rápido).
  // mood: 'idle' | 'happy' | 'angry' | 'hype' para el chef; 'calm' | 'nervous' | 'desperate' | 'cry' | 'laugh' | 'cheer' para el pudú.
  voice(who, mood, dur) {
    if (!ok()) return; const c = A.c, t0 = c.currentTime + .01, chef = who === 'chef', mono = who === 'mono', X = VOX[who];
    dur = Math.max(.25, Math.min(2.2, dur || .8));
    const angry = mood === 'angry', laugh = mood === 'laugh' || mood === 'cheer' || mood === 'happy' || mood === 'hype', cry = mood === 'cry', fast = mood === 'desperate' || mood === 'nervous';
    const VOW = [[730, 1090], [530, 1840], [270, 2290], [570, 840], [300, 870], [660, 1700]];
    const base = chef ? (angry ? 122 : 104) : (cry ? 300 : fast ? 400 : 350) * (mono ? .84 : X ? X.b : 1), rate = chef ? (angry ? 6.4 : 5.2) : (laugh ? 7 : fast ? 10 : 8.5) * (mono ? .82 : X ? X.r : 1);
    const out = c.createGain(); out.gain.value = chef ? (angry ? .2 : .16) : .16; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = chef ? 1500 : 2600; lp.Q.value = .5; out.connect(lp).connect(A.s);
    let shp = null; if (chef && angry) { shp = c.createWaveShaper(); const cv = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; cv[i] = Math.tanh(x * 1.4); } shp.curve = cv; shp.connect(out); }
    let t = t0, n = 0; const end = t0 + dur;
    while (t < end - .05) {
      const d = (1 / rate) * (.7 + Math.random() * .6), sd = Math.min(d * .92, end - t), v = X ? VOW[X.v[n % X.v.length]] : mono ? (n % 4 < 2 && !cry ? VOW[4] : VOW[0]) /* u, u, a, a */ : laugh && !chef ? VOW[0] : VOW[Math.random() * VOW.length | 0];
      let f0 = base * (1 + (Math.random() - .5) * (chef ? .25 : .35));
      if (mono && !cry) f0 = base * (n % 4 < 2 ? .8 : 1.5) * (1 + (Math.random() - .5) * .14);
      if (X) f0 = base * X.f[n % X.f.length] * (1 + (Math.random() - .5) * .12);
      if (angry && n % 3 === 0) f0 *= 1.35;                       // acentos de reto
      const o = c.createOscillator(), g = c.createGain(); o.type = chef ? 'triangle' : 'square';
      o.frequency.setValueAtTime(f0, t);
      if (cry) { o.frequency.linearRampToValueAtTime(f0 * 1.12, t + sd * .3); o.frequency.exponentialRampToValueAtTime(f0 * .72, t + sd); }   // sollozo que cae
      else if (X) o.frequency.exponentialRampToValueAtTime(f0 * X.s[n % X.s.length] * (laugh ? 1.12 : 1), t + sd * (X.q || 1));
      else if (laugh) o.frequency.exponentialRampToValueAtTime(f0 * (chef ? 1.1 : 1.3), t + sd);                                               // "ja" que sube
      else o.frequency.exponentialRampToValueAtTime(f0 * (Math.random() < .5 ? 1.12 : .86), t + sd);
      if (X?.rr && !cry) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = X.rr; lg.gain.value = f0 * .3; l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + sd + .02); }   /* ronquido */
      if (cry || fast) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = cry ? 7 : 11; lg.gain.value = f0 * (cry ? .06 : .03); l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + sd + .02); }
      const pk = laugh ? .9 : 1; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pk, t + (chef ? .035 : .015)); g.gain.setValueAtTime(pk * .8, t + sd * .6); g.gain.exponentialRampToValueAtTime(.0008, t + sd);
      v.forEach((fq, j) => { const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fq * (chef ? .85 : 1.25); f.Q.value = (chef ? 2.5 : 6) + j * 2; o.connect(f).connect(g); }); if (chef) { const body = c.createGain(); body.gain.value = .35; o.connect(body).connect(g); }
      g.connect(shp || out); o.start(t); o.stop(t + sd + .03);
      if (X?.n) hiss(t, X.n[0], X.n[1], X.n[2], out, 'bandpass');
      if (!laugh && !mono && !X && Math.random() < (chef ? .25 : .45)) hiss(t, chef ? .035 : .05, chef ? 1800 : 4200, .02, out, 'bandpass');   // consonante
      if (laugh && !chef) hiss(t, .08, 3000, .04, out, 'bandpass');                                              // aire de la risa
      t += d; n++;
      if (!laugh && n % (3 + (Math.random() * 3 | 0)) === 0) t += .06 + Math.random() * .08;                     // pausa entre "palabras"
    }
  },
  // medalla: 1 bronce, 2 plata, 3 oro
  medal(k) { if (!ok()) return; k = Math.max(1, Math.min(3, k | 0 || 1)); const t = A.c.currentTime, u = [0, 2, 5][k - 1]; accord([67 + u, 71 + u], t, .09, .06, A.s); accord([72 + u, 76 + u, 79 + u], t + .11, .3 + k * .05, .08, A.s); pluck(84 + u, t + .11, .4, .06, 'triangle', 8000, A.s); if (k === 3) clap(t + .11, .3, A.s); },
};

// freno anti-spam: cada sonido tiene una pausa mínima; si llega antes, se salta (o el premio cae a una moneda)
let jkLast = 0; const GAP_S = { burp: 1, thud: .8, crash: 1, plate: .1, boo: 2, creak: .5, sneeze0: .5, sneeze: .5, bark: .3, chomp: .2, stab: .3, splat: .5, shot: .15, served: .8, neworder: .8, jackpot: 1.4, jackpot0: 2.5, medal: .7, huifa: 2.5, coin: .12, combo: .25, warn: .5, whoosh: .18, spoon: .2, merge: .06, purr: .36, snore: .7, drip: .06, scrub: .09, dig: .1, boing: .1, pop: .05, drop: .08, tick: .15 }, lastS = {};
/* sonidos de las mezclas, grabados una vez al partir: una sola moneda armaba hasta 40 piezas de audio en el mismo cuadro de la
   mezcla. Son las mismas funciones de siempre, tocadas de antemano; ahora sonar es tocar una grabación */
const RAW = {}, BK = new Map(); let bkOn = false;
const bkArg = (k, a) => k === 'coin' ? Math.max(1, Math.min(8, a[0] | 0 || 1)) : k === 'merge' ? (Number.isInteger(a[0]) && a[0] >= 0 ? Math.min(9, a[0]) : -1) : k === 'combo' ? Math.max(0, Math.min(5, a[0] | 0)) : k === 'medal' ? Math.max(1, Math.min(3, a[0] | 0 || 1)) : 0;
const BKL = [['merge', 9, 1.1], ['coin', 8, 1.4], ['combo', 5, 1], ['drop', 0, .4], ['served', 0, 1.8], ['plate', 0, .3], ['whoosh', 0, .8], ['click', 0, .2],
  ['jackpot1', 0, 1.1, 4], ['jackpot2', 0, 1.2, 4], ['jackpot3', 0, 1.2, 4], ['jackpot0', 0, 1.2], ['neworder', 0, 1.4], ['thud', 0, .6], ['huifa', 0, 1.6], ['medal', 3, 1.4], ['crash', 0, 1], ['splat', 0, .7]];
function playBk(k, a) { const v = BK.get(k + bkArg(k, a)); if (!v || !ok()) return false; const s = A.c.createBufferSource(); s.buffer = v[Math.random() * v.length | 0]; s.connect(A.s); s.start(); return true; }
async function bakeSfx() {
  if (bkOn || !A.c || !window.OfflineAudioContext) return; bkOn = true; const wait = ms => new Promise(r => setTimeout(r, ms));
  for (const [k, top, sec, nv] of BKL) for (let a = k === 'coin' || k === 'combo' || k === 'medal' ? 1 : 0; a <= top; a++) for (let q = 0; q < (nv || (k === 'coin' ? 2 : 1)); q++) {
    await wait(120); if (!RAW[k] || A.off) continue;
    try { const oc = new OfflineAudioContext(1, Math.ceil(A.c.sampleRate * sec), A.c.sampleRate), c = A.c, m = A.s, on = A.on.sfx;
      try { A.off = true; A.on.sfx = true; A.c = oc; A.s = oc.destination; RAW[k](a); } finally { A.c = c; A.s = m; A.on.sfx = on; A.off = false; }
      const b = await oc.startRendering(), key = k + a; if (!BK.has(key)) BK.set(key, []); BK.get(key).push(b); } catch (e) { }
  }
}
if (location.hostname === 'localhost') window.__bk = BK;
for (const k of Object.keys(SFX)) { const f = SFX[k]; SFX[k] = (...a) => { if (A.off) return f(...a); const now = performance.now() / 1000, g = GAP_S[k] || 0; if (g && now - (lastS[k] ?? -9) < g) { if (k === 'jackpot') SFX_coin(3); return; } lastS[k] = now; if (playBk(k, a)) return; return f(...a); }; RAW[k] = f; }
function SFX_coin(n) { try { SFX.coin(n); } catch (e) { } }
/* para que no canse: cada pista tiene varias partes; al terminar una se elige otra que no sea de las últimas, con otro arreglo y a veces otro tono.
   v: 0 melodía sola · 1 a dos voces · 2 una octava arriba, con otro instrumento · 3 medio pasaje solo de base y después entra la melodía */
const PT = { m: '', sec: '', v: 0, k: 0, n: 0, old: [], fix: null };
const otra = (l, no) => { const q = l.filter(x => !no.includes(x)); return q[Math.random() * q.length | 0]; };
function parte(m, s, len, secs) {
  KEY = PT.k; if (s % len && PT.m === m) return PT; if (PT.m !== m) { PT.m = m; PT.old = PT.sec ? [PT.sec] : []; }
  PT.sec = PT.fix || otra(secs, PT.old); PT.old = [...PT.old, PT.sec].slice(-Math.min(2, secs.length - 1)); PT.v = PT.fix ? 1 : s < len ? 0 : otra([0, 1, 2, 3], [PT.v]); if (PT.n++ % 2 === 0 && !PT.fix) PT.k = otra([0, 2, -2, 3, -3], [PT.k]); KEY = PT.k; return PT;
}
const calla = (b, n) => PT.v === 3 && b < n / 2;   // en el arreglo 3 la primera mitad va sin melodía
// acordeón (musette): tres osciladores apenas desafinados con trémolo
function accord(ns, t, dur, v, d) { const c = A.c; ns.forEach(n => [1, 1.0045, .9962].forEach((det, j) => { const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = j ? 'sawtooth' : 'square'; o.frequency.value = midi(n) * det; f.type = 'lowpass'; f.frequency.value = 2300; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v / 3, t + .025); g.gain.setValueAtTime(v / 3 * .85, t + Math.max(.03, dur - .05)); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(f).connect(g).connect(d); o.start(t); o.stop(t + dur + .02); })); }

// ───────── tercera pista: "bistró" (vals musette de chef) ─────────
// Original: Re menor / Fa mayor, 3/4 en corcheas (6 pasos por compás). Bajo "um", acorde "pa-pa" de acordeón, melodía de acordeón.
const BCH = { Dm: [38, [62, 65, 69]], A7: [45, [61, 64, 67]], Gm: [43, [62, 67, 70]], E7: [40, [62, 64, 68]], F: [41, [60, 65, 69]], C7: [36, [60, 64, 70]], Bb: [46, [62, 65, 70]], D7: [38, [60, 66, 69]], D: [38, [62, 66, 69]], G: [43, [62, 67, 71]], Em: [40, [64, 67, 71]] };
const BSEC = {
  A: { ch: ['Dm', 'Dm', 'A7', 'A7', 'A7', 'A7', 'Dm', 'Dm', 'Gm', 'Gm', 'Dm', 'Dm', 'E7', 'A7', 'Dm', 'Dm'],
    m: [[62, 65, 69, -1, 74, -1], [73, 74, 73, 74, 77, -1], [76, -1, 73, -1, 69, -1], [67, -1, -1, 0, 64, 65], [67, 69, 70, -1, 73, -1], [76, -1, 79, -1, 76, 73], [74, -1, -1, 69, -1, 65], [62, -1, -1, 0, 0, 0],
      [67, 70, 74, -1, 79, -1], [78, 79, 78, 79, 82, -1], [81, -1, 77, -1, 74, -1], [69, -1, -1, 0, 74, 72], [71, -1, 68, -1, 74, -1], [73, -1, 76, -1, 79, -1], [77, -1, 76, 74, 73, 74], [74, -1, -1, 0, 0, 0]] },
  B: { ch: ['F', 'F', 'C7', 'C7', 'C7', 'C7', 'F', 'F', 'Bb', 'F', 'D7', 'Gm', 'Gm', 'A7', 'Dm', 'A7'],
    m: [[72, -1, 69, -1, 65, -1], [67, 69, 70, 72, 74, -1], [72, -1, 70, -1, 67, -1], [64, -1, -1, 0, 67, 70], [76, -1, 74, -1, 72, -1], [70, -1, 67, -1, 64, -1], [65, 67, 69, 70, 72, -1], [77, -1, -1, 0, 0, 0],
      [74, -1, 77, -1, 74, -1], [72, -1, 69, -1, 65, -1], [66, 69, 72, -1, 74, -1], [70, -1, -1, 0, 67, 70], [74, -1, 72, 70, 69, 67], [69, -1, 73, -1, 76, -1], [74, -1, -1, 69, -1, -1], [61, -1, 64, 67, 69, 70]] },
  C: { ch: ['D', 'D', 'A7', 'A7', 'A7', 'A7', 'D', 'D', 'G', 'G', 'D', 'D', 'Em', 'A7', 'D', 'A7'],   // mayor y cantado
    m: [[78, -1, -1, -1, 76, -1], [74, -1, -1, -1, 69, -1], [73, -1, -1, -1, 74, -1], [76, -1, -1, -1, 0, 0], [79, -1, -1, -1, 78, -1], [76, -1, -1, -1, 73, -1], [74, -1, -1, -1, 78, -1], [81, -1, -1, -1, 0, 0],
      [83, -1, 81, -1, 79, -1], [74, -1, 79, -1, 83, -1], [81, -1, 78, -1, 74, -1], [69, -1, -1, -1, 0, 0], [71, -1, 76, -1, 79, -1], [76, -1, 73, -1, 69, -1], [74, -1, -1, -1, -1, -1], [0, 0, 64, 67, 69, 73]] },
  D: { ch: ['Gm', 'Gm', 'Dm', 'Dm', 'A7', 'A7', 'Dm', 'D7', 'Gm', 'Gm', 'Dm', 'Dm', 'E7', 'A7', 'Dm', 'Dm'],   // corrida
    m: [[67, 70, 74, 70, 74, 79], [82, -1, 79, -1, 74, -1], [65, 69, 74, 69, 74, 77], [81, -1, 77, -1, 74, -1], [64, 67, 73, 67, 73, 76], [79, -1, 76, -1, 73, -1], [74, 73, 74, 77, 74, 69], [66, -1, 69, -1, 72, -1],
      [70, 74, 79, 74, 79, 82], [86, -1, 82, -1, 79, -1], [81, 77, 74, 77, 74, 69], [65, -1, 69, -1, 74, -1], [76, -1, 74, -1, 71, -1], [73, -1, 69, -1, 67, -1], [65, 64, 65, 69, 74, -1], [62, -1, -1, 0, 0, 0]] },
};
const BI = () => .175 * (1 - .14 * ix);
function bisStep(s, t) {
  const m = A.m, bar = Math.floor(s / 6), e = s % 6, P = parte('bistro', s, 96, ['A', 'B', 'C', 'D']), sec = BSEC[P.sec], b = bar % 16, [root, ch] = BCH[sec.ch[b]], d = BI();
  // um-pa-pa
  if (e === 0) { const bn = b % 2 ? (root + 7 > 52 ? root - 5 : root + 7) : root; pluck(bn, t, .38, .45, 'triangle', 800, m); sweep(110, 45, t, .1, .35, 'sine', m); }
  if (e === 2 || e === 4) { accord(ch, t, d * 1.1, .08, m); hiss(t, .05, 6000, .04, m); }
  if (ix > .5 && (e === 3 || e === 5)) hiss(t, .03 * ix, 9000, .03, m);     // pandero cuando se pone bueno
  // melodía de acordeón
  const n = calla(b, 16) ? 0 : sec.m[b][e]; if (n > 0) { let k = 1; while (e + k < 6 && sec.m[b][e + k] === -1) k++; const dur = k * d * .95;
    if (P.v === 2) { pluck(n + 12, t, Math.max(.4, dur), .15, 'triangle', 6500, m); pluck(n, t + .01, .3, .07, 'triangle', 3500, m); }   /* caja de música */
    else { accord([n], t, dur, .12, m); if (P.v === 1 && e % 2 === 0) { const q = [...ch].reverse().find(x => x < n - 2) || n - 12; accord([q], t, dur, .06, m); } }
    if (ix > .4) pluck(n + 12, t, .25, .03 * ix, 'triangle', 7000, m); }
  // floreo al final de cada frase
  if (b % 8 === 7 && e >= 3) pluck(ch[e - 3] + 12, t, .3, .04, 'triangle', 6000, m);
}
// música: cueca original en Sol mayor, 6/8 alternado con 3/4
const PROG = [[43, [55, 59, 62, 67]], [50, [54, 57, 60, 62]], [43, [55, 59, 62, 67]], [48, [55, 60, 64, 67]], [43, [55, 59, 62, 67]], [50, [54, 57, 60, 62]], [50, [54, 57, 60, 66]], [43, [55, 59, 62, 67]]];
const MELO = [[71, 0, 74, 71, 69, 67], [66, 0, 69, 72, 71, 69], [67, 71, 74, 79, 0, 78], [76, 0, 72, 76, 74, 72], [71, 0, 67, 71, 74, 71], [69, 72, 0, 69, 66, 62], [66, 69, 72, 69, 66, 64], [67, 0, 0, 74, 71, 67]];
const CG = PROG[0], CD = PROG[1], CC = PROG[3], CE = [40, [55, 59, 64, 67]], CA = [45, [57, 60, 64, 69]];
const CSEC = { A: [PROG, MELO],
  B: [[CC, CC, CG, CG, CD, CD, CG, CG], [[76, 0, 79, 76, 74, 72], [72, 76, 79, 84, 0, 79], [74, 0, 79, 74, 71, 67], [71, 74, 79, 83, 0, 79], [78, 0, 81, 78, 74, 72], [69, 72, 74, 78, 0, 74], [79, 78, 76, 74, 71, 69], [67, 0, 0, 0, 0, 0]]],
  C: [[CE, CE, CA, CA, CD, CD, CG, CD], [[79, 0, 76, 71, 0, 76], [79, 83, 79, 76, 0, 0], [81, 0, 76, 72, 0, 76], [81, 84, 81, 76, 0, 0], [78, 0, 74, 69, 0, 74], [78, 81, 78, 74, 72, 69], [71, 0, 74, 79, 0, 83], [81, 78, 74, 72, 69, 66]]],
  D: [[CG, CC, CD, CG, CE, CA, CD, CG], [[67, 71, 74, 71, 74, 79], [76, 0, 0, 79, 76, 72], [74, 78, 81, 78, 74, 69], [71, 0, 0, 74, 71, 67], [76, 79, 83, 79, 76, 71], [72, 0, 76, 81, 0, 79], [78, 76, 74, 72, 69, 66], [67, 0, 71, 67, 0, 0]]] };
const SCALE = []; for (let n = 40; n < 100; n++) if ([7, 9, 11, 0, 2, 4, 6].includes(n % 12)) SCALE.push(n);
const third = n => { const i = SCALE.indexOf(n); return i > 1 ? SCALE[i - 2] : n - 4; };
const EI = .165; let mStep = 0, mT = 0, musOn = false;
export function musStart() { if (!A.c || musOn) return; musOn = true; mT = A.c.currentTime + .08; mStep = 0; }
export function musStop() { musOn = false; }
function playStep(s, t) {
  const loop = Math.floor(s / 48), bar = Math.floor(s / 6) % 8, e = s % 6, P = parte('cueca', s, 48, ['A', 'B', 'C', 'D']), [prog, melo] = CSEC[P.sec], [root, ch] = prog[bar], m = A.m, hem = bar % 2 === 1;
  const bass = hem ? [0, 2, 4] : [0, 3];
  if (bass.includes(e)) { pluck(e === 0 ? root : root + 7, t, .4, .32, 'triangle', 900, m); if (e === 0 || !hem) sweep(120, 42, t, .16, .5, 'sine', m); }
  if (e === 0 || e === 3 || (hem && e === 4)) ch.forEach((n, i) => pluck(n, t + i * .012, .28, .055, 'sawtooth', 2200, m));
  else if (e === 2 || e === 5) { hiss(t, .12, 2000, .05, m, 'bandpass'); ch.forEach((n, i) => pluck(n, t + (3 - i) * .008, .08, .03, 'sawtooth', 1200, m)); }
  else ch.forEach((n, i) => pluck(n, t + (3 - i) * .01, .18, .03, 'sawtooth', 1800, m));
  hiss(t, e % 3 === 0 ? .06 : .025, 7000, .05, m); if (e === 1 || e === 4) hiss(t + EI / 2, .02, 7000, .04, m);
  if (loop > 0 && (hem ? e % 2 === 0 : e % 3 === 0)) clap(t, .16, m);
  if (loop > 0 && !calla(bar, 8)) { const n = melo[bar][e]; if (n) { const v = .1; if (P.v === 2) accord([n], t, EI * 1.6, .11, m); else pluck(n, t, .32, v, 'triangle', 3800, m); if (P.v === 1) pluck(third(n), t, .3, v * .6, 'triangle', 3000, m); if (P.v === 3) pluck(n + 12, t + .01, .3, v * .6, 'triangle', 6000, m); } }
  else if (e % 2 === 0) { const n = ch[(e / 2 + bar) % ch.length] + 12; pluck(n, t, .4, .05, 'triangle', 5000, m); }
  if (bar === 7 && e >= 3 && loop % 2 === 1) [0, 1, 2].forEach(i => pluck(ch[i] + 24, t + i * EI / 3, .4, .04, 'triangle', 6000, m));
}

// ───────── segunda pista: "arcade" para la partida ─────────
// Original: La menor armónica, 156 BPM, 4/4 en semicorcheas. Bombo a negras, bajo a contratiempo, órgano/clave,
// lead cuadrado, arpegios, y un "charango" (cuerdas dobles en octava) con hemiolas de cueca en los rellenos.
// Partes de 8 compases (A, B, C, D y K = pausa) que se van eligiendo sin repetir.
const SX = 60 / 156 / 4;
const CHD = { Am: [45, [57, 60, 64]], F: [41, [57, 60, 65]], G: [43, [55, 59, 62]], E: [40, [56, 59, 64]], Dm: [38, [57, 62, 65]], Bb: [46, [58, 62, 65]], C: [36, [55, 60, 64]] };
const SECS = { C: ['F', 'G', 'Am', 'Am', 'F', 'G', 'C', 'E'], D: ['Am', 'Dm', 'G', 'C', 'F', 'Dm', 'E', 'Am'], A: ['Am', 'F', 'G', 'E', 'Am', 'F', 'Dm', 'E'], B: ['Dm', 'Am', 'Bb', 'E', 'Dm', 'Am', 'F', 'E'], K: ['Am', 'Am', 'F', 'F', 'Dm', 'Dm', 'E', 'E'] };
const FILL = { A: 'hem', B: 'roll', C: 'roll', D: 'hem', K: 'build' };
// lead en corcheas: 0 silencio, -1 liga
const LEAD = {
  C: [[81, 0, 84, 81, 77, 0, 81, 0], [83, 0, 86, 83, 79, 0, 83, 0], [84, -1, -1, 83, 81, -1, 76, 0], [72, 76, 81, 84, 81, 76, 72, 0], [77, 81, 84, 0, 89, -1, 84, 0], [79, 83, 86, 0, 86, -1, 83, 0], [88, -1, 84, -1, 79, -1, 76, 0], [80, 76, 80, 83, 88, -1, 0, 0]],
  D: [[76, 81, 0, 76, 81, 0, 83, 84], [86, 0, 84, 81, 77, 0, 0, 0], [74, 79, 0, 74, 79, 0, 81, 83], [84, 0, 83, 79, 76, 0, 0, 0], [72, 77, 0, 72, 77, 0, 79, 81], [81, -1, 77, -1, 74, -1, 77, 0], [76, 80, 83, 80, 86, -1, 83, 80], [81, -1, -1, -1, 0, 0, 0, 0]],
  A: [[76, 0, 72, 76, 81, 0, 79, 76], [77, 0, 76, 72, 69, 0, 72, 77], [79, 0, 74, 79, 83, 0, 81, 79], [80, 0, 76, 80, 83, 81, 80, 76],
  [81, 0, 0, 84, 83, 81, 79, 76], [77, 0, 0, 81, 79, 77, 76, 72], [74, 77, 81, 77, 74, 72, 71, 69], [68, 71, 76, 80, 83, 0, 80, 0]],
  B: [[81, -1, -1, 77, 74, -1, 77, 81], [84, -1, -1, 81, 76, -1, 81, 84], [82, -1, -1, 77, 74, -1, 77, 82], [83, -1, 80, -1, 76, -1, 74, -1],
  [86, -1, 84, -1, 81, -1, 77, -1], [84, -1, 83, -1, 81, -1, 76, -1], [77, 81, 84, 89, 88, 84, 81, 77], [80, -1, 83, -1, 88, -1, -1, -1]],
};
const HM = []; for (let n = 40; n < 100; n++) if ([9, 11, 0, 2, 4, 5, 8].includes(n % 12)) HM.push(n);
const third3 = n => { const i = HM.indexOf(Math.round(n)); return i > 1 ? HM[i - 2] : n - 3; };
let mode = 'cueca', pend = null, ix = 0, ixT = 0, fLast = 0, nCount = 0;
const lay = th => Math.max(0, Math.min(1, (ix - th) / .15));
const cutOf = x => x < .8 ? 2400 + x * 6000 : 7200 + (x - .8) * 5 * 11000;
function arBus() { if (!A.ar) { A.arF = A.c.createBiquadFilter(); A.arF.type = 'lowpass'; A.arF.frequency.value = fLast = cutOf(ix); A.ar = A.c.createGain(); A.ar.gain.value = .8; A.ar.connect(A.arF).connect(A.m); } return A.ar; }
function kick(t, v, d) { sweep(150, 42, t, .2, v, 'sine', d); hiss(t, v * .12, 3000, .015, d); }
function snare(t, v, d) { hiss(t, v, 1500, .12, d); sweep(240, 150, t, .07, v * .5, 'triangle', d); }
function charango(n, t, v, d) { pluck(n, t, .22, v, 'triangle', 7000, d); pluck(n + 12.08, t + .004, .16, v * .5, 'sawtooth', 4500, d); }
function strum(ch, t, v, d) { ch.forEach((n, i) => charango(n + 12, t + i * .012, v, d)); }
function organ(ch, t, dur, v, d) { ch.forEach(n => { pluck(n, t, dur, v, 'square', 2400, d); pluck(n + 12.06, t, dur, v * .45, 'square', 3200, d); }); }
function pad(ch, t, dur, v, d) { const c = A.c; ch.forEach(n => { const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = midi(n); o.detune.value = (Math.random() - .5) * 14; f.type = 'lowpass'; f.frequency.value = 1300; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .35); g.gain.setValueAtTime(v, t + dur * .75); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(f).connect(g).connect(d); o.start(t); o.stop(t + dur + .02); }); }
function riser(t, dur, v, d) { const c = A.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = A.noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 4; f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(7000, t + dur); g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(v, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + .04); s.connect(f).connect(g).connect(d); s.start(t); s.stop(t + dur + .05); }
function arcStep(s, t) {
  const d = arBus(), p = s % 16, b = Math.floor(s / 16) & 7, P = parte('arcade', s, 128, s < 256 ? ['A', 'B', 'C', 'D'] : ['A', 'B', 'C', 'D', 'K']), sec = P.sec, [root, ch] = CHD[SECS[sec][b]], K = sec === 'K', last = b === 7, fill = last ? FILL[sec] : '';
  const lh = lay(.15), ll = lay(.3), la = lay(.45), l6 = lay(.6);
  nCount++;
  if (b === 0 && p === 0) hiss(t, .1, 5000, 1.1, d);
  // percusión
  if (!K) {
    if (p % 4 === 0) kick(t, .6, d);
    if (p === 4 || p === 12) { snare(t, .3, d); if (l6) clap(t, .1 * l6, d); }
    if (fill === 'roll' && p >= 8) snare(t, .08 + .25 * (p - 8) / 8, d);
    if (fill === 'hem' && p % 3 === 0 && p < 15) { clap(t, .2, d); strum(ch, t, .05, d); }
    if (p % 4 === 2) hiss(t, .09 * (.35 + .65 * lh), 8000, .03, d);
    if (l6 && p % 2 === 1) hiss(t, .035 * l6, 9000, .02, d);
    if (l6 && p === 14) hiss(t, .06 * l6, 7000, .16, d);
  } else {
    if (b < 6 ? p === 0 : b === 6 ? p % 4 === 0 : p % 2 === 0) kick(t, .55, d);
    if (b >= 2 && b < 6 && (p === 4 || p === 12)) clap(t, .12, d);
    if (b === 6 && p % 2 === 0) snare(t, .05 + .12 * p / 16, d);
    if (b === 7) { snare(t, .12 + .2 * p / 16, d); if (p >= 12) snare(t + SX / 2, .14 + .2 * p / 16, d); }
    if (b === 6 && p === 0) riser(t, SX * 32, .14, d);
    if (b >= 4 && p % 4 === 2) hiss(t, .06 * lh, 8000, .03, d);
  }
  if (ix > .8 && !K && b % 4 === 2 && p === 0) riser(t, SX * 32, .1 * (ix - .8) * 5, d);
  // bajo
  if (!K) { if (p % 4 === 2) pluck(root + 12, t, .16, .3, 'sawtooth', 900, d); else if (p % 4 === 0) pluck(root, t, .12, .16, 'triangle', 600, d); }
  else if (p === 0) tone(root, t, SX * 15, .18, 'triangle', 500, d);
  // armonía: órgano en A, clave corrida en B, pad + charango en el breakdown
  if ((sec === 'A' || sec === 'D') && [0, 3, 6, 10].includes(p)) organ(ch, t, p === 0 ? .3 : .16, .04, d);
  if (sec === 'B' || sec === 'C') { if (p === 0 || p === 6) organ(ch, t, .22, .035, d); if (p % 2 === 0) { const n = [...ch, ch[0] + 12][(p / 2) % 4] + 12; pluck(n, t, .3, .06, 'sawtooth', 5000, d); pluck(n + 12.05, t, .2, .025, 'square', 6000, d); } }
  if (K) { if (p === 0 && b % 2 === 0) pad(ch, t, SX * 32, .022, d); const n = ch[s % 3] + 12; charango(n, t, s % 3 === 0 ? .09 : .05, d); }
  else if (l6 && b % 4 === 3 && !last && p % 3 === 0 && p < 15) strum(ch, t, .045 * l6, d);
  // lead
  const L = LEAD[sec];
  if (L && ll && !calla(b, 8) && p % 2 === 0) { const e = p / 2, n = L[b][e]; if (n > 0) { let k = 1; while (e + k < 8 && L[b][e + k] === -1) k++; const dur = k * 2 * SX * .95, up = P.v === 2 && n < 80 ? 12 : 0;
    if (P.v === 2) { charango(n + up, t, .13 * ll, d); pluck(n, t, Math.max(.2, dur), .06 * ll, 'square', 3000, d); }
    else { tone(n, t, dur, .085 * ll, 'square', 3200 + ix * 3000, d); tone(n + .1, t, dur, .035 * ll, 'sawtooth', 4000, d); if (P.v === 1) tone(third3(n), t, dur, .035 * ll, 'square', 2800, d); } } }
  // arpegio
  if (!K && la) { const n = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24][[0, 1, 2, 3, 2, 1, 0, 1][p % 8]]; pluck(n, t, .09, .04 * la, 'square', 5000, d); }
}
// ───────── música del mundo: piezas originales por cocina (raï/chaabi, pentatónica china, escala in japonesa) ─────────
// Cada estilo: tempo, escala (grados 1..n), bajo por compás, ritmo de percusión en 16 semicorcheas (D grave, T agudo, k suave)
// y una melodía original de 8 compases en corcheas (0 silencio, -1 liga).
const WS = {
  arabe: { bpm: 132, sc: [62, 63, 66, 67, 69, 70, 72, 74, 75, 78, 79, 81], bass: [38, 38, 36, 38, 43, 38, 36, 38], dr: 'D.Tk..TkD.k.T.kk', clap: true, grace: true,
    mel: [[5, -1, 4, 3, 2, 3, 4, 0], [3, 2, 1, 2, 3, -1, 0, 0], [5, 6, 7, 6, 5, 4, 5, 0], [4, 3, 2, 1, 2, -1, -1, 0], [8, -1, 7, 6, 7, 6, 5, 4], [5, -1, 4, 3, 4, -1, 0, 0], [3, 4, 5, 6, 5, 4, 3, 2], [1, -1, -1, 0, 2, 3, 4, 5]] },
  china: { bpm: 112, sc: [67, 69, 71, 74, 76, 79, 81, 83, 86], bass: [43, 43, 40, 43, 48, 45, 43, 43], dr: 'D...k...D.k.k...', block: true, gong: true,
    mel: [[5, -1, 4, 5, 6, -1, 5, 0], [4, 3, 2, 3, 4, -1, 0, 0], [3, 4, 5, 4, 3, 2, 1, 0], [2, -1, 3, -1, 1, -1, 0, 0], [6, -1, 7, 6, 5, -1, 4, 5], [6, 5, 4, -1, 3, -1, 0, 0], [3, 2, 3, 4, 5, 4, 3, 2], [1, -1, -1, -1, 0, 0, 0, 0]] },
  japon: { bpm: 100, sc: [64, 65, 69, 71, 72, 76, 77, 81, 83, 84], bass: [40, 40, 45, 40, 41, 40, 45, 40], dr: 'D.....D.D...k.k.', koto: true,
    mel: [[4, -1, 5, -1, 6, 5, 4, 0], [3, -1, 2, -1, 1, -1, 0, 0], [4, 5, 6, 7, 6, -1, 5, 0], [4, 3, 4, -1, -1, 0, 0, 0], [8, -1, 7, 6, 5, -1, 6, 0], [5, 4, 3, -1, 4, -1, 0, 0], [3, 2, 1, 2, 3, 4, 5, 4], [3, -1, -1, -1, 0, 0, 0, 0]] },
  // menús de fantasía (piezas originales): marciano en tonos enteros, infierno frigio y pesado, zombi en swing menor tétrico
  alien: { bpm: 118, sc: [60, 62, 64, 66, 68, 70, 72, 74, 76, 78, 80], bass: [36, 36, 38, 36, 40, 38, 34, 36], dr: 'D..kT.k.D.kkT..k', space: true,
    mel: [[5, -1, -1, 7, 6, -1, 0, 0], [8, -1, 7, 5, -1, -1, 0, 0], [3, 4, 5, -1, 6, 5, 4, 0], [2, -1, -1, -1, 0, 0, 0, 0], [9, -1, 8, 7, -1, 6, 5, 0], [6, -1, 7, -1, 8, -1, 0, 0], [5, 4, 3, 2, 3, 4, 5, 6], [1, -1, -1, -1, 0, 0, 0, 0]] },
  infierno: { bpm: 126, sc: [52, 53, 56, 57, 59, 60, 62, 64, 65, 68, 69], bass: [28, 28, 29, 28, 28, 34, 29, 28], dr: 'D.D.T..kD.DkT.k.', hell: true,
    mel: [[1, 2, 1, -1, 0, 1, 2, 3], [4, -1, 3, 2, 1, -1, 0, 0], [5, 6, 5, -1, 4, 3, 2, 0], [1, -1, 2, -1, 1, -1, 0, 0], [8, -1, 9, 8, 7, -1, 6, 0], [5, 6, 5, 4, 3, -1, 0, 0], [1, 2, 3, 4, 5, 6, 7, 6], [8, -1, -1, -1, 0, 0, 0, 0]] },
  zombi: { bpm: 108, sc: [57, 59, 60, 62, 64, 65, 68, 69, 71, 72, 74], bass: [33, 33, 38, 33, 40, 38, 40, 33], dr: 'D..kT..kD.k.T.kk', spook: true,
    mel: [[5, -1, 3, 0, 5, -1, 3, 0], [6, 5, 4, 3, 2, -1, 0, 0], [5, -1, 3, 0, 5, -1, 8, 0], [7, -1, -1, 6, 5, -1, 0, 0], [8, -1, 7, 6, 7, -1, 5, 0], [4, 5, 6, 5, 4, -1, 0, 0], [3, 2, 1, 2, 3, 4, 7, -1], [8, -1, -1, -1, 0, 0, 0, 0]] },
};
// otras dos partes por cocina: [bajo por compás, melodía]
const WM = {
  arabe: { B: [[43, 43, 38, 38, 36, 36, 38, 38], [[8, -1, 7, 6, 7, -1, 8, 0], [6, 7, 8, -1, 6, 5, 4, 0], [5, -1, 6, 5, 3, -1, 5, 0], [3, 2, 3, 5, 3, -1, 0, 0], [7, -1, 9, 8, 7, 6, 5, 0], [7, 6, 5, 4, 2, -1, 0, 0], [3, 0, 5, 0, 8, -1, 6, 5], [3, 2, 1, -1, 0, 0, 0, 0]]],
    C: [[38, 38, 43, 43, 36, 36, 38, 38], [[10, -1, -1, 9, 8, -1, 0, 0], [0, 0, 0, 0, 5, 6, 8, 0], [11, -1, -1, 10, 9, 8, 0, 0], [0, 0, 0, 0, 8, 7, 6, 0], [9, -1, 8, 7, 9, -1, 8, 7], [6, -1, 5, 4, 6, -1, 5, 4], [3, 5, 8, 10, 9, 8, 6, 5], [8, -1, -1, -1, 0, 0, 0, 0]]] },
  china: { B: [[40, 40, 45, 43, 40, 48, 38, 43], [[8, -1, -1, 7, 6, -1, 5, 0], [5, 6, 8, -1, 7, 6, 0, 0], [7, -1, 5, 7, 6, 5, 4, 0], [4, -1, 6, -1, 4, 3, 0, 0], [5, -1, 8, -1, 7, 6, 5, 0], [6, 5, 6, 7, 5, -1, 0, 0], [4, 5, 4, 2, 1, 2, 4, 0], [6, -1, -1, -1, 0, 0, 0, 0]]],
    C: [[43, 38, 40, 45, 48, 43, 38, 43], [[1, 3, 4, 0, 1, 3, 4, 0], [2, 4, 7, 0, 2, 4, 7, 0], [3, 5, 6, 0, 3, 5, 6, 0], [5, -1, 7, -1, 8, -1, 0, 0], [9, -1, 8, 7, 6, -1, 7, 0], [8, -1, 6, 4, 3, -1, 0, 0], [4, 5, 7, 5, 4, 2, 4, 2], [1, -1, -1, -1, 0, 0, 0, 0]]] },
  japon: { B: [[45, 45, 41, 40, 45, 41, 40, 45], [[8, -1, -1, -1, 9, 10, 9, 0], [8, -1, 6, -1, 0, 0, 0, 0], [7, -1, 8, 7, 6, -1, 5, 0], [4, -1, -1, -1, 0, 0, 4, 5], [6, -1, 8, -1, 10, -1, 9, 8], [7, -1, 6, 5, 3, -1, 0, 0], [4, 5, 6, -1, 7, 6, 5, 4], [3, -1, -1, -1, 0, 0, 0, 0]]],
    C: [[40, 40, 41, 41, 45, 45, 40, 40], [[1, 0, 4, 0, 6, -1, 0, 0], [0, 0, 7, 6, 4, -1, 0, 0], [2, 0, 3, 0, 7, -1, 0, 0], [0, 0, 8, 7, 5, -1, 0, 0], [3, 5, 6, 8, -1, 0, 6, 5], [8, -1, -1, 6, 5, 3, 0, 0], [4, -1, 2, -1, 1, -1, 2, 0], [1, -1, -1, -1, 0, 0, 0, 0]]] },
  alien: { B: [[34, 34, 36, 36, 38, 38, 40, 36], [[1, 3, 5, 7, 0, 0, 0, 0], [2, 4, 6, 8, 0, 0, 0, 0], [9, -1, -1, -1, 7, -1, -1, -1], [8, -1, 6, -1, 0, 0, 0, 0], [3, 5, 7, 9, 0, 0, 0, 0], [4, 6, 8, 10, 0, 0, 0, 0], [11, -1, 10, 9, 8, 7, 6, 5], [7, -1, -1, -1, 0, 0, 0, 0]]],
    C: [[36, 40, 38, 34, 36, 40, 32, 36], [[5, 5, 0, 5, 8, 0, 5, 0], [7, 7, 0, 7, 10, 0, 7, 0], [6, 6, 0, 6, 9, 0, 6, 0], [4, 5, 6, 7, 8, -1, 0, 0], [5, 0, 8, 0, 10, -1, 8, 0], [7, 0, 5, 0, 3, -1, 0, 0], [1, 0, 2, 0, 3, 0, 5, 0], [7, -1, -1, -1, 0, 0, 0, 0]]] },
  infierno: { B: [[33, 33, 28, 28, 29, 29, 28, 28], [[4, -1, 6, -1, 8, -1, 6, 0], [4, 5, 6, 4, 0, 0, 0, 0], [3, -1, 5, -1, 8, -1, 5, 0], [3, 2, 1, -1, 0, 0, 0, 0], [6, -1, 9, -1, 8, 6, 0, 0], [6, -1, 4, -1, 2, -1, 0, 0], [1, 3, 5, 8, 10, 8, 5, 3], [1, -1, -1, -1, 0, 0, 0, 0]]],
    C: [[28, 29, 28, 29, 33, 29, 28, 28], [[8, 0, 8, 0, 9, 8, 0, 0], [9, 0, 9, 0, 11, 9, 0, 0], [10, 0, 10, 0, 11, 10, 8, 0], [9, -1, 8, -1, 6, -1, 0, 0], [4, 6, 8, 11, -1, 0, 8, 6], [9, 8, 6, 4, 2, -1, 0, 0], [3, 5, 7, 5, 3, 2, 1, 2], [1, -1, -1, -1, 0, 0, 0, 0]]] },
  zombi: { B: [[38, 38, 33, 33, 40, 40, 33, 33], [[11, -1, 10, 8, 6, -1, 4, 0], [6, 8, 11, -1, 0, 0, 0, 0], [10, -1, 9, 8, 5, -1, 3, 0], [5, -1, 8, -1, 0, 0, 0, 0], [9, -1, 7, 5, 9, -1, 7, 5], [6, -1, 5, 4, 2, -1, 0, 0], [3, 0, 5, 0, 8, 0, 10, 0], [8, -1, -1, -1, 0, 0, 0, 0]]],
    C: [[33, 41, 38, 40, 33, 41, 40, 33], [[1, 3, 5, 3, 1, 3, 5, 0], [1, 3, 6, 3, 1, 3, 6, 0], [1, 4, 6, 4, 1, 4, 6, 0], [2, 5, 7, 5, 2, 5, 7, 0], [8, -1, -1, 5, 3, -1, 0, 0], [10, -1, -1, 8, 6, -1, 0, 0], [9, 8, 7, 5, 4, 3, 2, -1], [1, -1, -1, -1, 0, 0, 0, 0]]] }
};
for (const k in WM) WM[k].A = [WS[k].bass, WS[k].mel];
let wsty = 'arabe';
const WX = () => 60 / WS[wsty].bpm / 4;
function wStep(s, t) {
  const st = WS[wsty], d = arBus(), p = s % 16, b = Math.floor(s / 16) % 8, lap = Math.floor(s / 128), P = parte('mundo:' + wsty, s, 128, ['A', 'B', 'C']), [bass, mel] = WM[wsty][P.sec], root = bass[b], may = root % 12 === 4 || root % 12 === 5 ? 4 : 3, ll = Math.max(.45, lay(.2));
  const h = st.dr[p];
  if (h === 'D') { sweep(st.koto ? 95 : st.hell ? 110 : 130, st.hell ? 38 : 48, t, st.koto ? .35 : st.hell ? .3 : .18, st.koto ? .7 : st.hell ? .5 : .55, 'sine', d); hiss(t, .06, 1200, .03, d, 'bandpass'); }
  else if (h === 'T') { hiss(t, .16, 3800, .05, d, 'bandpass'); tone(81, t, .03, .03, 'triangle', 5000, d); }
  else if (h === 'k') hiss(t, .07, 5200, .03, d, 'bandpass');
  if (st.clap && lap > 0 && (p === 4 || p === 12)) clap(t, .12, d);
  if (st.block && p % 4 === 2) tone(91, t, .04, .05, 'sine', 8000, d);
  if (st.gong && p === 0 && b % 4 === 0) { sweep(196, 188, t, 2.2, .12, 'sine', d); sweep(392, 380, t, 1.6, .04, 'triangle', d); }
  // fantasía: burbujas electrónicas (alien), toms y órgano (infierno), órgano tétrico y xilófono de huesos (zombi)
  if (st.space) { if (p % 4 === 3) sweep(1400 + (p * 137 + b * 311) % 900, 300, t, .09, .03, 'sine', d); if (p === 0 && b % 2 === 0) sweep(220, 880, t, .6, .03, 'triangle', d); }
  if (st.hell) { if (p === 14 && b % 2) { sweep(160, 70, t, .18, .3, 'sine', d); sweep(120, 55, t + .08, .2, .3, 'sine', d); } if (p === 0) [0, 7, 12].forEach(k => tone(root + 24 + k, t, 16 * WX() * .9, .022 * ll, 'sawtooth', 1400, d)); }
  if (st.spook) { if (p === 0 || p === 8) [0, may, 7].forEach(k => tone(root + 24 + k, t, 7 * WX(), .018 * ll, 'square', 1200, d)); if (p % 4 === 2) tone(st.sc[(p + b) % 7] + 12, t, .06, .04, 'triangle', 9000, d); }
  // bajo: ostinato a contratiempo (raï) o notas largas (china, japón)
  if (st.space) { if (p % 2 === 0) pluck(root + (p % 8 === 4 ? 12 : 0), t, .12, .2, 'square', 500 + ix * 600, d); }
  else if (st.hell) { if (p % 2 === 0) pluck(root, t, .14, .15, 'sawtooth', 380, d); }
  else if (st.spook) { if (p % 4 === 0) pluck(root + [0, may, 7, 10][p / 4], t, .28, .26, 'triangle', 700, d); }
  else if (st.clap) { if (p % 4 === 0) pluck(root, t, .14, .26, 'triangle', 700, d); if (p % 4 === 3) pluck(root + 12, t, .1, .14, 'sawtooth', 900, d); }
  else if (p === 0 || p === 8) pluck(root, t, .6, .24, 'triangle', 600, d);
  // acompañamiento: rasgueo de laúd (árabe), arpegio de guzheng (china), koto (japón)
  if (st.clap && (p === 2 || p === 6 || p === 10 || p === 14)) [0, 7, 12].forEach((k, i) => pluck(root + 24 + k, t + i * .01, .12, .035, 'sawtooth', 2600, d));
  if (st.block && p % 2 === 0) { const n = st.sc[(p / 2 + b) % 5] - 12; pluck(n, t, .35, .045, 'triangle', 6000, d); }
  if (st.koto && p % 4 === 0) { const n = st.sc[(p / 4 + b * 2) % 5]; pluck(n - 12, t, .7, .06, 'triangle', 4200, d); pluck(n, t + .015, .4, .025, 'sawtooth', 3000, d); }
  // melodía original
  if (p % 2 === 0 && !calla(b, 8)) { const e = p / 2, g = mel[b][e]; if (g > 0) { let k = 1; while (e + k < 8 && mel[b][e + k] === -1) k++; const n = st.sc[g - 1], dur = k * 2 * WX() * .95;
    if (P.v === 1 && g > 2) pluck(st.sc[g - 3], t + .008, Math.max(.25, dur), .05 * ll, 'triangle', 4500, d);   /* segunda voz */
    if (P.v === 2) { pluck(n + 12, t, Math.max(.3, dur), .11 * ll, 'triangle', 7500, d); pluck(n, t + .006, .3, .06 * ll, 'sawtooth', 2600, d); return; }
    if (st.grace) { tone(n + 1, t, .045, .05 * ll, 'sawtooth', 3000, d); tone(n, t + .045, dur - .045, .085 * ll, 'sawtooth', 2800 + ix * 2500, d); tone(n + .12, t + .045, dur - .045, .03 * ll, 'square', 3500, d); }
    else if (st.space) { sweep(midi(n - 2), midi(n), t, Math.max(.3, dur), .07 * ll, 'sine', d); tone(n + .15, t + .05, Math.max(.3, dur) - .05, .03 * ll, 'sine', 4000, d); }
    else if (st.hell) { tone(n, t, dur, .07 * ll, 'sawtooth', 1800 + ix * 1500, d); tone(n - 12, t, dur, .04 * ll, 'square', 1200, d); }
    else if (st.spook) { pluck(n, t, Math.max(.3, dur), .1 * ll, 'triangle', 7000, d); tone(n + .2, t, dur, .025 * ll, 'sine', 3000, d); }
    else if (st.koto) { pluck(n, t, Math.max(.5, dur), .12 * ll, 'triangle', 5000, d); pluck(n + 12, t + .01, .3, .03 * ll, 'sawtooth', 3000, d); }
    else { pluck(n, t, Math.max(.35, dur), .11 * ll, 'triangle', 6500, d); pluck(n + 12, t, .2, .035 * ll, 'square', 5000, d); } } }
}
// ───────── escena inicial: partitura dramática original, plano a plano (comicamente seria) ─────────
let SB = null;
function sBus() { if (!SB) { const g = A.c.createGain(), f = A.c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 5200; g.gain.value = 1; g.connect(f).connect(A.m); SB = { g, osc: [] }; } return SB.g; }
function sPad(ns, t, dur, v, cut = 900, type = 'sawtooth') { const d = sBus(); ns.forEach(n => { tone(n, t, dur, v, type, cut, d); tone(n + .1, t + .01, dur, v * .6, type, cut, d); }); }
function sTimp(t, n = 38, v = .45) { const d = sBus(), f = midi(n); sweep(f * 1.6, f, t, .9, v, 'sine', d); sweep(f, f * .97, t, 1.3, v * .5, 'triangle', d); hiss(t, v * .25, 400, .12, d, 'lowpass'); }
function sStab(ns, t, v = .07, dur = .35) { const d = sBus(); ns.forEach(n => { tone(n, t, dur, v, 'sawtooth', 2600, d); tone(n - 12, t, dur + .05, v * .8, 'square', 1200, d); }); }
function sDrone(on) {
  if (!SB && !on) return; const c = A.c, t = c.currentTime, d = sBus();
  if (on && !SB.osc.length) { const g = c.createGain(), f = c.createBiquadFilter(), l = c.createOscillator(), lg = c.createGain(); f.type = 'lowpass'; f.frequency.value = 320; l.frequency.value = .18; lg.gain.value = 140; l.connect(lg).connect(f.frequency); l.start(t);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.1, t + 1.4); g.connect(d); f.connect(g);
    for (const n of [38, 45, 38.07]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = midi(n); o.connect(f); o.start(t); SB.osc.push(o); }
    SB.osc.push(l); SB.dg = g; }
  else if (!on && SB.osc.length) { SB.dg.gain.cancelScheduledValues(t); SB.dg.gain.setValueAtTime(SB.dg.gain.value, t); SB.dg.gain.linearRampToValueAtTime(0, t + .06); SB.osc.forEach(o => { try { o.stop(t + .1); } catch (e) { } }); SB.osc = []; }
}
export function storyCue(i) {
  if (!A.c || (A.c.state !== 'running' && !A.off)) return; const t = A.c.currentTime + .02, d = sBus();
  switch (i) {
    case 0: sDrone(true); sTimp(t + .7, 38, .5); break;                                                   // oscuridad: zumbido y se prende el foco
    case 1: sPad([50, 53, 57], t, 1.7, .025); sTimp(t, 38, .3); break;                                    // "Pudú."
    case 2: pluck(38, t, .5, .3, 'triangle', 600, d); pluck(50, t + .01, .3, .08, 'sawtooth', 900, d); break;   // reacción
    case 3: sPad([50, 53, 57, 62], t, 2.1, .025, 1100); sTimp(t, 38, .25); sTimp(t + 1, 38, .2); break;    // "¿Quieres cocinar?"
    case 4: pluck(74, t, .6, .08, 'triangle', 5000, d); break;                                            // "Sí."
    case 5: sPad([46, 50, 53, 58], t, 2.3, .03, 1300); sTimp(t, 34, .35); break;                          // "¿Quieres sudar en la cocina?"
    case 6: sStab([62, 65, 69], t, .06); sTimp(t, 38, .35); break;                                       // "Sí, chef."
    case 7: { sPad([43, 50, 55, 58, 62], t, 2.8, .03, 700); /* */             // plano rojo: crece con redoble y coro
      for (let k = 0; k < 22; k++) sTimp(t + .6 + k * .09, 38, .08 + k * .012);
      sPad([67, 70, 74], t + .4, 2.4, .02, 2400, 'triangle'); sweep(220, 660, t + .3, 2.4, .03, 'sawtooth', d); break; }
    case 8: tone(86, t, .6, .05, 'sawtooth', 6000, d); tone(86.3, t, .6, .04, 'square', 5000, d); break;   // ojos: chirrido de violín
    case 9: sStab([62, 65, 69, 74], t, .09, .5); sTimp(t, 38, .6); break;                                // "¡SÍ, CHEF!"
    case 10: sTimp(t + .2, 33, .3); break;                                                               // "No te escucho." (solo el pulso)
    case 11: sDrone(false); sweep(180, 1400, t, .3, .05, 'sawtooth', d); break;                          // silencio total y subida
    case 12: sTimp(t, 33, .9); sTimp(t + .02, 45, .5); sStab([62, 66, 69, 74, 78], t, .09, 1.5);           // ¡¡SIIII CHEEEF!!: golpe gigante en mayor
      sPad([50, 57, 62, 66, 69, 74], t, 1.9, .03, 3200); hiss(t, .25, 5000, 1.6, d); break;
    case 13: [62, 66, 69, 74].forEach((n, k) => sStab([n, n + 4], t + k * .13, .06, .22));               // fanfarria final
      sStab([74, 78, 81, 86], t + .6, .07, 1.4); sTimp(t + .6, 38, .5); [0, .28, .52].forEach(k => clap(t + .6 + k, .25, d)); break;
  }
}
export function _storyRender(i, sec = 3) { SB = null; return offline(sec, () => storyCue(i)).finally(() => { SB = null; }); }   /* prueba: mide un plano */
export function storyStop() { if (!SB) return; sDrone(false); const b = SB, t = A.c.currentTime; SB = null; b.g.gain.setValueAtTime(b.g.gain.value, t); b.g.gain.linearRampToValueAtTime(0, t + .5); setTimeout(() => { try { b.g.disconnect(); } catch (e) { } }, 900); }
// ───────── «Tu pudú»: música original del modo mascota ─────────
// Fa mayor, 4/4 con swing: ukelele, bajo redondo, silbido, marimba y cajita musical. Con intensidad baja (duerme) queda en canción de cuna.
const PCH = { F: [41, [60, 65, 69, 72]], Dm: [38, [62, 65, 69, 74]], Bb: [46, [62, 65, 70, 74]], C: [36, [60, 64, 67, 72]], Am: [45, [60, 64, 69, 72]], Gm: [43, [62, 67, 70, 74]], C7: [36, [58, 64, 67, 72]] };
const PSEC = {
  A: { ch: ['F', 'Dm', 'Bb', 'C', 'F', 'Dm', 'Gm', 'F'], m: [[72, 0, 69, 72, 77, -1, 0, 76], [74, 0, 72, 69, 74, -1, -1, 0], [70, 0, 74, 77, 79, 0, 77, 74], [76, -1, 72, 0, 67, -1, 0, 0], [72, 0, 69, 72, 77, -1, 0, 79], [81, 0, 79, 77, 74, -1, 0, 72], [70, 72, 74, 0, 76, 0, 74, 72], [77, -1, -1, 0, 0, 0, 0, 0]] },
  B: { ch: ['Bb', 'C', 'Am', 'Dm', 'Gm', 'C', 'F', 'C7'], m: [[74, -1, -1, 77, -1, -1, 74, 0], [76, -1, -1, 79, -1, -1, 76, 0], [72, 76, 81, -1, 79, 76, 72, 0], [77, -1, 74, -1, 69, -1, 0, 0], [70, 74, 79, 0, 77, 74, 70, 0], [72, 76, 79, 0, 82, 79, 76, 0], [81, -1, 77, -1, 72, -1, 69, 0], [67, 70, 72, 76, 79, 0, 0, 0]] },
  C: { ch: ['Dm', 'Am', 'Bb', 'F', 'Gm', 'Dm', 'C', 'C7'], m: [[74, 0, 77, 0, 81, -1, 77, 0], [76, 0, 72, 0, 69, -1, 0, 0], [70, 0, 74, 0, 77, -1, 74, 0], [72, 0, 69, 0, 65, -1, 0, 0], [70, 74, 79, -1, 77, 74, 70, 0], [69, 74, 77, -1, 74, 69, 0, 0], [67, 72, 76, 0, 79, 0, 76, 0], [82, -1, 79, -1, 76, 0, 0, 0]] },
};
const PI8 = () => ix < .2 ? .36 : .272;
function whistle(n, t, dur, v, d) { const c = A.c, o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(), f = midi(n); o.type = 'sine'; o.frequency.setValueAtTime(f * .94, t); o.frequency.exponentialRampToValueAtTime(f, t + .05); l.frequency.value = 5.6; lg.gain.value = f * .009; l.connect(lg).connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .035); g.gain.setValueAtTime(v, t + dur * .7); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(g).connect(d); o.start(t); l.start(t); o.stop(t + dur + .02); l.stop(t + dur + .02); hiss(t, v * .1, f * 2, Math.min(.12, dur), d, 'bandpass'); }
function petStep(s, t0) {
  const m = A.m, e = s % 8, bar = Math.floor(s / 8), P = parte('mascota', s, 64, ['A', 'B', 'C']), sec = PSEC[P.sec], b = bar % 8, d = PI8(), cuna = ix < .2, t = t0 + (e % 2 ? d * .28 : 0), [root, ch] = PCH[b === 6 && e >= 4 && P.sec === 'A' ? 'C' : sec.ch[b]];
  const n = sec.m[b][e]; let k = 1; if (n > 0) while (e + k < 8 && sec.m[b][e + k] === -1) k++;
  if (cuna) {   // canción de cuna: solo cajita musical y bajo suave
    if (e === 0) pluck(root + 12, t, 1.4, .2, 'sine', 900, m); if (e % 2 === 0) pluck(ch[(e / 2 + b) % 4] + 12, t, .9, .045, 'sine', 4000, m); if (n > 0 && e % 2 === 0) { pluck(n + 12, t, 1.3, .1, 'sine', 7000, m); pluck(n + 24, t, .7, .025, 'sine', 9000, m); } return;
  }
  if (e === 0 || e === 4) { const q = e ? (root + 7 > 48 ? root - 5 : root + 7) : root; pluck(q, t, .45, .42, 'triangle', 700, m); sweep(95, 45, t, .11, .32, 'sine', m); } if (e === 7 && b % 2) pluck(root + 2 > 47 ? root - 2 : root + 2, t, .2, .22, 'triangle', 700, m);
  if (e === 2 || e === 6) { ch.forEach((x, i) => pluck(x, t + i * .011, .2, .075, 'triangle', 5200, m)); hiss(t, .1, 2300, .05, m, 'bandpass'); } if (e === 3 || e === 7) ch.slice(1).reverse().forEach((x, i) => pluck(x, t + i * .009, .13, .045, 'triangle', 4600, m));
  hiss(t, e % 2 ? .028 : .014, 8500, .035, m);
  if (n > 0) { if (P.v === 1 || P.v === 3) { pluck(n, t, .4, .19, 'triangle', 3600, m); pluck(n + 12, t, .16, .06, 'sine', 7000, m); if (e % 2 === 0) pluck([...ch].reverse().find(x => x < n - 2) || n - 12, t + .01, .3, .05, 'triangle', 3000, m); } else whistle(n + (P.v === 2 && n < 78 ? 12 : 0), t, k * d * .92, P.v === 2 ? .08 : .12, m); }
  if (b % 4 === 3 && e >= 5) pluck(ch[e - 5] + 24, t, .5, .035, 'sine', 9000, m);
}
// Pelea: Mi menor a 150, bombo con palmas, acordeón mandón y charango
const RCH = { Em: [40, [59, 64, 67]], C: [36, [60, 64, 67]], D: [38, [57, 62, 66]], B: [35, [59, 63, 66]], Am: [45, [60, 64, 69]], G: [43, [59, 62, 67]] };
const RSEC = [
  { ch: ['Em', 'Em', 'C', 'D', 'Em', 'Em', 'C', 'B'], m: [[76, 76, 0, 79, 78, 0, 76, 0], [71, 0, 74, 0, 76, -1, 0, 0], [72, 72, 0, 76, 74, 0, 72, 0], [74, 0, 78, 0, 81, -1, 0, 0], [83, 83, 0, 81, 79, 0, 78, 0], [76, 0, 79, 0, 83, -1, 0, 0], [84, 0, 83, 0, 79, 0, 76, 0], [75, 0, 78, 0, 81, 78, 75, 71]] },
  { ch: ['Am', 'D', 'G', 'C', 'Am', 'B', 'Em', 'B'], m: [[81, -1, 0, 81, 84, 0, 81, 0], [78, -1, 0, 78, 81, 0, 78, 0], [79, -1, 0, 79, 83, 0, 79, 0], [76, 79, 84, 0, 83, 79, 76, 0], [81, 0, 84, 0, 88, -1, 86, 84], [83, 0, 81, 0, 78, 0, 75, 0], [76, 78, 79, 81, 83, -1, -1, 0], [87, 0, 83, 0, 81, 78, 75, 0]] },
  { ch: ['Em', 'D', 'C', 'B', 'Em', 'G', 'Am', 'B'], m: [[88, 0, 83, 0, 79, 0, 76, 0], [86, 0, 81, 0, 78, 0, 74, 0], [84, 0, 79, 0, 76, 0, 72, 0], [83, 81, 78, 75, 71, -1, 0, 0], [76, 79, 83, 0, 76, 79, 83, 0], [79, 83, 86, 0, 83, 79, 74, 0], [81, 84, 88, -1, 84, 81, 0, 0], [83, 0, 87, 0, 90, -1, 87, 83]] }];
const RI = () => .2 - .022 * ix;
function ringStep(s, t) {
  const m = A.m, e = s % 8, bar = Math.floor(s / 8), P = parte('pelea', s, 64, ['0', '1', '2']), b = bar % 8, sec = RSEC[+P.sec], [root, ch] = RCH[sec.ch[b]], d = RI();
  if (e % 2 === 0) kick(t, e % 4 ? .32 : .55, m); if (e === 2 || e === 6) { clap(t, .2, m); snare(t, .13, m); } if (b === 7 && e > 3) snare(t, .1 + e * .02, m);
  pluck(e % 2 ? root + 12 : root, t, .17, .34, 'triangle', 900, m); pluck(e % 2 ? root + 12 : root, t, .12, .07, 'sawtooth', 700, m); hiss(t, e % 2 ? .06 : .025, 7500, .03, m);
  if (e === 0 || e === 3 || e === 6) strum(ch, t, .035, m); const n = sec.m[b][e]; if (n > 0) { let k = 1; while (e + k < 8 && sec.m[b][e + k] === -1) k++; accord([n], t, k * d * .9, .1, m); if (ix > .6) pluck(n + 12, t, .15, .05, 'square', 3000, m); }
}
// ───────── cumbia: pieza original en La menor, güiro, campana, bajo saltado y acordeón ─────────
const CUM = {
  A: { ch: ['Am', 'Am', 'G', 'G', 'F', 'F', 'E', 'Am'], m: [[76, 0, 76, 74, 72, 0, 69, 0], [72, 0, 74, 76, 0, 0, 0, 0], [74, 0, 74, 72, 71, 0, 67, 0], [71, 0, 72, 74, 0, 0, 0, 0], [72, 0, 72, 71, 69, 0, 65, 0], [69, 71, 72, 0, 77, -1, 76, 0], [71, 0, 74, 0, 80, -1, 76, 74], [72, 71, 69, -1, 0, 0, 0, 0]] },
  B: { ch: ['Dm', 'Dm', 'Am', 'Am', 'E', 'E', 'Am', 'Am'], m: [[77, -1, 0, 77, 76, 74, 0, 0], [74, 77, 81, -1, 0, 0, 0, 0], [76, -1, 0, 76, 74, 72, 0, 0], [72, 76, 81, -1, 0, 0, 0, 0], [80, -1, 0, 80, 77, 76, 0, 0], [74, 76, 80, -1, 83, -1, 0, 0], [81, 0, 79, 0, 76, 0, 72, 0], [69, -1, -1, 0, 0, 0, 0, 0]] },
  C: { ch: ['C', 'G', 'Am', 'E', 'F', 'C', 'Dm', 'E'], m: [[79, -1, 76, -1, 72, 0, 76, 0], [74, -1, 79, -1, 83, -1, 0, 0], [81, 0, 84, 0, 81, 76, 0, 0], [80, 83, 80, 76, 0, 0, 0, 0], [77, -1, 81, -1, 84, 0, 81, 0], [79, 76, 72, 0, 67, -1, 0, 0], [74, 77, 81, 77, 74, 0, 77, 0], [76, -1, 80, -1, 83, 0, 0, 0]] },
  D: { ch: ['Am', 'G', 'F', 'E', 'Am', 'G', 'F', 'E'], m: [[69, 72, 76, 0, 69, 72, 76, 0], [67, 71, 74, 0, 67, 71, 74, 0], [65, 69, 72, 0, 77, -1, 72, 0], [76, 74, 71, 68, 64, -1, 0, 0], [81, -1, 76, 0, 81, -1, 84, 0], [83, -1, 79, 0, 74, -1, 0, 0], [77, 76, 77, 81, 77, 72, 69, 0], [68, 71, 76, 0, 80, 0, 0, 0]] },
};
const CI = () => .152 - .018 * ix;
function cumStep(s, t) {
  const m = A.m, p = s % 16, b = Math.floor(s / 16) % 8, P = parte('cumbia', s, 128, ['A', 'B', 'C', 'D']), sec = CUM[P.sec], [root, ch] = CHD[sec.ch[b]], d = CI(), last = b === 7;
  if (p % 4 === 0) { kick(t, p % 8 ? .3 : .5, m); tone(p % 8 ? 86 : 83, t, .04, .035, 'square', 6000, m); hiss(t, .1, 5200, .13, m, 'bandpass'); } else if (p % 4 > 1) hiss(t, .06, 6200, .03, m, 'bandpass');   // bombo, campana y güiro
  if (p === 6 || p === 14) sweep(330, 210, t, .1, .13, 'sine', m); if (p === 15 || (last && p > 10)) sweep(430, 280, t, .08, .11, 'sine', m);   // tumbadora
  if (ix > .4 && (p === 4 || p === 12)) clap(t, .14 * ix, m);
  if (p === 0) pluck(root, t, .5, .4, 'triangle', 700, m); if (p === 4 || p === 12) pluck(root + 7, t, .28, .3, 'triangle', 700, m); if (p === 6 || p === 14) pluck(root + 12, t, .22, .26, 'triangle', 800, m); if (p === 8) pluck(root, t, .3, .34, 'triangle', 700, m);
  if (p % 4 === 2) accord(ch, t, d * .8, .075, m); if (P.v === 3 && p % 4 === 3) strum(ch, t, .022, m);
  if (p % 2 || calla(b, 8)) return; const e = p / 2, n = sec.m[b][e]; if (!(n > 0)) return; let k = 1; while (e + k < 8 && sec.m[b][e + k] === -1) k++; const dur = k * 2 * d * .9;
  if (P.v === 2) { charango(n, t, .12, m); if (n < 80) pluck(n + 12, t, .2, .05, 'triangle', 7000, m); }
  else { accord([n], t, dur, .12, m); if (P.v === 1) accord([[...ch, ...ch.map(x => x + 12)].filter(x => x < n - 2).pop() || n - 12], t, dur, .06, m); }
}
const XM = { cumbia: [cumStep, CI, 16, 4], mascota: [petStep, PI8, 8, 2], pelea: [ringStep, RI, 8, 2] };   // [paso, duración, pasos por compás, pasos por pulso]
// un paso de la pista m en el tiempo t; devuelve cuánto dura
function toca(m, s, t) {
  const f = XM[m] || { arcade: [arcStep, () => SX], mundo: [wStep, WX], bistro: [bisStep, BI] }[m] || [playStep, () => EI];
  try { f[0](s, t); } finally { KEY = 0; } return f[1]();
}
// API de modo e intensidad
let giro = ['arcade', 'cumbia', 'cueca'][Math.random() * 3 | 0];
export function musMode(m, sty) {   /* 'mundo' = una partida: las cocinas de otros mundos tienen su música; las demás van rotando, nunca la misma dos veces seguidas */
  if (m === 'mundo') { if (WS[sty]) { if (musOn && mode === 'mundo' && wsty !== sty) mStep = 0; wsty = sty; } else m = giro = otra(['arcade', 'cumbia', 'cueca'], [giro]); }
  m = m === 'arcade' || m === 'bistro' || m === 'mundo' || XM[m] ? m : 'cueca'; if (!musOn) { mode = m; pend = null; mStep = 0; } else pend = m === mode ? null : m;
}
export function musIntensity(x) { ixT = x > 1 ? 1 : x > 0 ? +x : 0; }
// fase del pulso que se está escuchando ahora (0 justo en el golpe → 1 antes del siguiente); null si no hay música
export function beatPhase() {
  if (!A.c || !musOn || !A.on?.mus) return null;
  const sd = XM[mode] ? XM[mode][1]() : mode === 'arcade' ? SX : mode === 'mundo' ? WX() : mode === 'bistro' ? BI() : EI, spb = XM[mode] ? XM[mode][3] : mode === 'arcade' || mode === 'mundo' ? 4 : mode === 'bistro' ? 2 : 3;
  const now = mStep - (mT - A.c.currentTime) / sd; if (now < 0) return null;
  return (now / spb) % 1;
}
export function musInfo() { return { parte: PT.sec, arreglo: PT.v, tono: PT.k, mode, pend, musOn, step: mStep, ix: +ix.toFixed(3), cutoff: Math.round(fLast), arcadeSteps: nCount }; }
setInterval(() => {
  ix += (ixT - ix) * .08; if (Math.abs(ix - ixT) < .001) ix = ixT;
  if (!A.c || A.off) return;
  if (A.arF) { const f = cutOf(ix); if (Math.abs(f - fLast) > fLast * .01) { A.arF.frequency.setTargetAtTime(f, A.c.currentTime, .05); A.arF.Q.value = .7 + Math.max(0, ix - .8) * 15; fLast = f; } }
  if (!musOn || A.c.state !== 'running') return; if (mT < A.c.currentTime) mT = A.c.currentTime + .05;
  while (mT < A.c.currentTime + .15) {
    if (pend && mStep % (XM[mode] ? XM[mode][2] : mode === 'arcade' || mode === 'mundo' ? 16 : 6) === 0) { mode = pend; pend = null; mStep = 0; }
    mT += toca(mode, mStep++, mT);
  }
}, 30);
// pruebas: render sin conexión (OfflineAudioContext) para medir nivel sin depender de oír
async function offline(sec, fn) {
  const S = { ...A }, sr = 44100, oc = new OfflineAudioContext(1, Math.ceil(sr * sec), sr);
  try {
    A.off = true; A.c = oc; A.m = oc.createGain(); A.m.gain.value = .3; A.m.connect(oc.destination); A.s = oc.createGain(); A.s.gain.value = .7; A.s.connect(oc.destination); A.ar = A.arF = null;
    const b = oc.createBuffer(1, sr * .5, sr), dd = b.getChannelData(0); for (let i = 0; i < dd.length; i++) dd[i] = Math.random() * 2 - 1; A.noise = b;
    fn(); const r = (await oc.startRendering()).getChannelData(0); let q = 0, pk = 0; for (let i = 0; i < r.length; i++) { q += r[i] * r[i]; pk = Math.max(pk, Math.abs(r[i])); }
    return { rms: +Math.sqrt(q / r.length).toFixed(4), peak: +pk.toFixed(3) };
  } finally { const f = fLast; Object.assign(A, S); A.off = false; fLast = f; }
}
export function _musRender(sec = 6, m = 'arcade', x = .5, fija = null) { const sx = ix, f = fLast, P0 = { ...PT }, w0 = wsty; ix = x; PT.fix = fija; PT.m = ''; PT.k = 0; if (WS[m]) { wsty = m; m = 'mundo'; }
  return offline(sec, () => { let t = .02, s = m === 'cueca' ? 48 : 0; while (t < sec) t += toca(m, s++, t); }).finally(() => { ix = sx; fLast = f; Object.assign(PT, P0); wsty = w0; }); }
export function _sfxRender(name, arg) { return offline(2, () => SFX[name](arg)); }
export function aState() { return A.c?.state || 'none'; }
// desbloqueo para navegadores de celular: tocar un sonido mudo dentro del toque
export function unlock() { try { if (!A.c) return; const b = A.c.createBuffer(1, 1, 22050), s = A.c.createBufferSource(); s.buffer = b; s.connect(A.c.destination); s.start(0); A.c.resume(); } catch (e) { } }
