// Un cuento por mapa, en 3 actos (uno por nivel), contado con siluetas de papel recortado.
// La misma escena se usa en tres lugares: la pared de la olla mientras juegas (muy suave), la tarjeta antes de
// cocinar y la pantalla del final. `p` va de 0 a 1: el cuento avanza a medida que ganas medallas.
//   CUENTOS[menu] = { t: título, c: [oscuro, medio, claro, acento], a: [[antes, durante, después] x3], s: (acto) => piezas }
//   escena(menu, acto, especie) -> { parts, c }     dibuja(ctx, escena, t, p, ancho)
// Cada pieza se dibuja UNA vez en su lienzo; después solo se mueve, gira o cambia de tamaño (barato en celular).
export const CW = 380, CH = 300;   // mundo de la escena; el suelo está en y = 270
const G = 270, SS = 2, TAU = Math.PI * 2;
const lim = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, p) => a + (b - a) * lim(p), sm = (p, a = 0, b = 1) => { const q = lim((p - a) / (b - a)); return q * q * (3 - 2 * q); };
const sen = (t, v, a, f = 0) => Math.sin(t * v + f) * a;

/* ---------- lápiz ---------- */
let C = null, X = null;   // C: colores del cuento en curso; X: lienzo en curso
/* silueta (pared de la olla): todo es una sombra de un tono; lo pintado con O(color) queda calado, como papel recortado */
let SIL = false; const O = c => SIL ? 'hueco' : c, pinta = (c, f) => { const h = c === 'hueco'; if (h) X.globalCompositeOperation = 'destination-out'; f(h ? '#000' : c); if (h) X.globalCompositeOperation = 'source-over'; };
const F = c => pinta(c, k => { X.fillStyle = k; X.fill(); });
const el = (x, y, a, b, c, r = 0) => { X.beginPath(); X.ellipse(x, y, a, b ?? a, r, 0, TAU); F(c); };
const po = (c, ...p) => { X.beginPath(); for (let i = 0; i < p.length; i += 2) X[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); X.closePath(); F(c); };
const re = (x, y, w, h, r, c) => { X.beginPath(); X.roundRect(x, y, w, h, r); F(c); };
const pa = (d, c) => pinta(c, k => { X.fillStyle = k; X.fill(new Path2D(d)); });
const li = (d, c, w = 3) => pinta(c, k => { X.strokeStyle = k; X.lineWidth = w; X.lineCap = X.lineJoin = 'round'; X.stroke(new Path2D(d)); });
/* pieza: caja w×h con el punto de giro en (ax, ay); f(t, p) dice dónde va: { x, y, r, s, sx, sy, a } */
const P = (w, h, ax, ay, draw, f) => ({ w, h, ax, ay, draw, f });
/* en las tarjetas actúan los títeres de verdad: `vivo` = chef o tu personaje, dibujados en 3D en cada cuadro; `fel` = personaje de
   fieltro retratado (js/fieltro.js); `sin` = pieza de papel que sobra cuando hay títeres. Sin 3D (o en la olla) queda el dibujo */
export const TIT = { chef: null, yo: null, fel: null, kc: null, ky: null }; let MENU = 'fonda', MANO = false;
const con = (d, x) => Object.assign(d, x), fel = (n, i, d) => con(d, { fel: [n, i] });
const fijo = (w, h, ax, ay, draw, x, y) => P(w, h, ax, ay, draw, () => ({ x, y }));
const ojos = (x, y, d = 9, s = 4, mira = 1) => { for (const k of [-1, 1]) { el(x + k * d, y, s * (SIL ? 1.15 : 1), s * 1.2, O(C[2])); el(x + k * d + mira * s * .35, y, s * .5, s * .55, C[0]); } };

/* ---------- personajes ---------- */
const gorro = (x, y, s = 1) => { X.save(); X.translate(x, y); X.scale(s, s); el(-13, -30, 13, 13, C[2]); el(13, -30, 13, 13, C[2]); el(0, -37, 15, 14, C[2]); re(-18, -28, 36, 26, 3, C[2]); re(-20, -8, 40, 10, 4, C[1]); X.restore(); };
/* chef: cuerpo con cabeza (el gorro y el brazo van aparte para poder moverlos). Pies en (0,0), mide unos 118 */
function chefC({ piel = C[1], ropa = C[0], bigote = 1, cara, extra, enojo = 1 } = {}) {
  pa('M-30 0 Q-42 -46 -22 -62 L22 -62 Q42 -46 30 0 Z', ropa); for (const y of [-46, -32, -18]) { el(-6, y, 2.6, 2.6, C[2]); el(8, y, 2.6, 2.6, C[2]); }
  po(C[3], -16, -64, 16, -64, 0, -50); el(0, -84, 25, 24, piel); if (cara) return cara(), extra?.(); ojos(0, -88, 9, 5, -1);
  if (enojo) { li('M-18 -99 L-5 -94 M18 -99 L5 -94', C[0], 4); } if (bigote) pa('M0 -78 Q-20 -86 -24 -70 Q-12 -66 0 -74 Q12 -66 24 -70 Q20 -86 0 -78 Z', O(C[0])); el(0, -80, 5, 4, C[3]); extra?.();
}
const chef = (f, o) => P(130, 150, 65, 145, () => chefC(o), f);
const gorroP = (f, s = 1) => fel('gorro', 0, con(P(70, 70, 35, 60, () => gorro(0, 0, s), f), { dy: -19 }));
/* brazo: gira en el hombro (0,0) y cuelga hacia abajo */
const brazo = (f, { l = 44, mano, c, w = 13 } = {}) => con(P(110, 130, 55, 30, () => { if (!MANO) { li(`M0 0 L0 ${l}`, c || C[0], w); el(0, l + 3, 8, 8, C[1]); } if (mano) { X.save(); X.translate(0, l + 4); mano(); X.restore(); } }, f), { brz: mano ? 1 : 2 });
const cuchara = () => { li('M0 0 L0 30', C[2], 4); el(0, 36, 8, 10, C[2]); };
const sarten = () => { li('M0 0 L16 10', C[2], 5); el(30, 14, 17, 6, C[2], .2); };
/* tú: el personaje que elegiste (pudú, mono, puma…), chiquito y con su gorro. Pies en (0,0), mide unos 74 */
let ESP = 'pudu';
function yo() {
  const c = C[1], d = C[0]; pa('M-15 0 Q-21 -26 -11 -34 L11 -34 Q21 -26 15 0 Z', d); re(-9, -28, 18, 26, 4, C[2]);
  const oreja = { mono: () => { el(-20, -48, 8, 8, c); el(20, -48, 8, 8, c); }, puma: () => { el(-14, -62, 7, 7, c); el(14, -62, 7, 7, c); }, pingu: () => { }, alpaca: () => { el(-11, -68, 4, 11, c, -.2); el(11, -68, 4, 11, c, .2); el(0, -62, 13, 9, C[2]); }, chancho: () => { po(c, -18, -54, -14, -70, -4, -62); po(c, 18, -54, 14, -70, 4, -62); }, quiltro: () => { el(-19, -46, 6, 13, d, .3); el(19, -46, 6, 13, d, -.3); } };
  (oreja[ESP] || (() => { el(-21, -57, 12, 6, c, .45); el(21, -57, 12, 6, c, -.45); }))(); el(0, -49, 18, 17, c); ojos(0, -52, 7, 4);
  if (ESP === 'pingu') po(C[3], -6, -46, 6, -46, 0, -39); else { el(0, -43, 9, 6, C[2]); el(0, -45, 4, 3, d); } gorro(0, -63, .55);
}
const tu = f => con(P(80, 110, 40, 105, yo, f), { vivo: (t, p) => ({ q: 'yo', mood: p > .72 ? 'cheer' : 'calm', habla: p < .72 && (t + 1.7) % 4.2 < .9, plato: 1 }) });
const yoEn = (x, s = 1, v = 5) => tu((t, p) => ({ x, y: G - Math.abs(sen(t, v / 2, 4)), s: typeof s === 'function' ? s(p) : s, r: sen(t, v / 2, .05) }));
const miBrazo = (x, f, mano = cuchara, s = .62) => con(brazo((t, p) => ({ x, y: G - 30 - Math.abs(sen(t, 2.5, 4)), s, r: f(t, p) }), { mano, l: 26, w: 12 }), { sin: 1 });

/* ---------- utilería ---------- */
const suelo = c => con(fijo(CW, 40, 0, 8, () => { X.beginPath(); X.moveTo(0, 6); X.quadraticCurveTo(CW / 2, -10, CW, 6); X.lineTo(CW, 32); X.lineTo(0, 32); F(c || C[0]); }, 0, G + 2), { frente: 1 });
const disco = (x, y, r, c, f) => P(r * 2 + 4, r * 2 + 4, r + 2, r + 2, () => { X.globalAlpha = SIL ? .3 : 1; el(0, 0, r, r, c || C[3]); }, f || (() => ({ x, y })));
const corazon = (c, s = 1) => pa(`M0 ${8 * s} C${-22 * s} ${-6 * s} ${-10 * s} ${-20 * s} 0 ${-9 * s} C${10 * s} ${-20 * s} ${22 * s} ${-6 * s} 0 ${8 * s} Z`, c);
const flota = (n, x, y, dib, { an = 60, al = 90, v = .35, d = 0, cuando = () => 1, k = 1 } = {}) => Array.from({ length: n }, (_, i) => P(44, 44, 22, 22, dib, (t, p) => { const u = (t * v + i / n) % 1; return { x: x + Math.sin(i * 2.4) * an + sen(t, 2, 5, i), y: y - u * al, s: k * (.6 + .4 * Math.sin(i * 3)), r: sen(t, 1.5, .3, i), a: Math.sin(u * Math.PI) * cuando(p) }; }));
const nota = c => () => { li('M4 10 L4 -12 L14 -8', c, 3); el(-1, 10, 6, 5, c); };
const llama = (x, y, s, i = 0, k = () => 1) => P(60, 100, 30, 92, () => { pa('M0 0 C-34 -4 -26 -42 -10 -54 C-10 -40 -2 -40 0 -80 C22 -56 34 -4 0 0 Z', C[3]); pa('M0 -2 C-16 -4 -14 -26 -2 -40 C8 -28 18 -6 0 -2 Z', C[2]); }, (t, p) => ({ x, y, sx: s * (1 + sen(t, 7, .08, i)), sy: s * k(p) * (1 + sen(t, 9, .16, i * 2)) }));
const olaP = (y, c, d, v) => P(CW + 80, 60, 40, 14, () => { let q = 'M-40 8'; for (let x = -40; x < CW + 40; x += 40) q += ` q10 -14 20 0 t20 0`; pa(q + ` L${CW + 40} 46 L-40 46 Z`, c); }, t => ({ x: sen(t, v, 16, d), y: y + sen(t, v * 1.4, 3, d) }));
const guirnalda = (y, n = 11) => P(CW, 60, 0, 10, () => { li(`M0 0 Q${CW / 2} 44 ${CW} 0`, C[0], 2.5); for (let i = 0; i < n; i++) { const u = (i + .5) / n, x = u * CW, yy = 88 * u * (1 - u); po([C[3], C[2], C[1]][i % 3], x - 11, yy, x + 11, yy, x, yy + 20); } }, t => ({ x: 0, y, sy: 1 + sen(t, 1.6, .06) }));
const publico = (x, i, f) => fel('vecino', i, P(50, 80, 25, 70, () => { pa('M-20 6 Q-20 -30 0 -32 Q20 -30 20 6 Z', i % 2 ? C[0] : C[1]); el(0, -44, 14, 14, i % 2 ? C[1] : C[0]); ojos(0, -46, 5, 3, 0); if (i % 3 === 0) { el(0, -55, 20, 4, C[2]); re(-9, -66, 18, 12, 4, C[2]); } else if (i % 3 === 1) el(0, -59, 7, 6, C[2]); }, (t, p) => { const q = f(p); return { x, y: G + 105 - 107 * q - Math.abs(sen(t, 3.4, 4, i)) * q, r: sen(t, 3, .06, i) }; }));
const luna = (x, y, r = 30) => disco(x, y, r, C[2]);
const estrella = c => () => { X.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? 4.5 : 11; X[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } X.closePath(); F(c); };

/* el chef armado: cuerpo + brazo que apunta + gorro; k(p) da { x, y, s, r, sin (gorro propio) } */
function chefDe(k, { brazoR = (t, p) => 1.9 + sen(t, 5, .16), mano, gorro: g = 1, animo, ...o } = {}) {
  const b = (t, p) => { const q = k(p, t), s = q.s ?? 1; return { ...q, s, y: (q.y ?? G) - Math.abs(sen(t, 2.2, 2)) * s }; }, en = (t, p, x, y) => { const q = b(t, p), r = q.r || 0, s = q.s; return [q.x + (x * Math.cos(r) - y * Math.sin(r)) * s, q.y + (x * Math.sin(r) + y * Math.cos(r)) * s, q]; };
  const vivo = (t, p) => { const r = brazoR(t, p); return { q: 'chef', id: o.vida ? 'fonda' : MENU, mood: animo ? animo(t, p) : o.enojo === 0 ? (p > .6 ? 'happy' : 'idle') : p < .8 && (t + .6) % 3.6 < 2 ? 'angry' : 'idle', habla: (t + .6) % 3.6 < 2, gorro: o.sinGorro ? false : undefined, brazo: [-.5 - Math.sin(r) * .9, .66 - Math.cos(r) * .9, .4] }; };
  const L = [con(chef(b, o), { vivo }), brazo((t, p) => { const [x, y, q] = en(t, p, -24, -56); return { x, y, s: q.s, r: brazoR(t, p) + (q.r || 0), a: q.a }; }, { mano, c: o.ropa })];
  if (g) L.push(con(gorroP((t, p) => { const [x, y, q] = en(t, p, 0, -101); return { x, y, s: q.s, r: q.r || 0, a: q.a }; }), { sin: 1 })); return L;
}

/* ---------- los 16 cuentos ---------- */
export const CUENTOS = {
  fonda: { t: 'El inútil', c: ['#4a1c1a', '#b8603a', '#ffe9c4', '#d8362a'],
    a: [['«¿Tú, cocinar? ¡No sirves ni para picar cebolla!»', '¡Pura suerte!', 'El chef probó un bocado… y se quedó callado.'], ['«Fue suerte. Ahora viene todo el pueblo.»', '¿Y esa fila?', 'El pueblo aplaudió de pie. El chef, no tanto.'], ['«Si lo logras… te pido perdón.»', 'No puede ser…', '«Perdón. El inútil era yo.» Y te dio su gorro.']],
    s: a => [guirnalda(18), fijo(CW, 190, 0, 180, () => { re(18, -170, 9, 172, 3, C[0]); re(353, -170, 9, 172, 3, C[0]); }, 0, G), suelo(),
      ...chefDe(p => ({ x: 268, s: [mix(1.6, 1.35, p), mix(1.3, 1.05, p), mix(1, .85, p)][a], r: a === 2 ? -.5 * sm(p, .35, .7) : -.06 }), { gorro: a < 2, sinGorro: a === 2, animo: (t, p) => a === 2 ? 'idle' : p > .75 ? 'idle' : (t + .6) % 3.6 < 2 ? 'angry' : 'idle', enojo: a < 2, brazoR: (t, p) => a === 2 ? mix(1.6, .2, p) : 1.9 + sen(t, 6, .2) * (1 - p) }),
      yoEn(92, p => [mix(.8, 1, p), mix(1, 1.15, p), mix(1.15, 1.35, p)][a]), miBrazo(110, t => -2.3 + sen(t, 5, .25)),
      ...(a === 2 ? [gorroP((t, p) => { const q = sm(p, .55, .95); return { x: mix(268, 92, q), y: mix(G - 101, G - 92, q) - Math.sin(q * Math.PI) * 90, r: q * TAU, s: mix(1, .95, q) }; })] : []),
      ...(a ? [30, 150, 190, 345, 60].map((x, i) => publico(x, i, p => a === 1 ? sm(p, i * .15, i * .15 + .3) : 1)) : [])] },

  once: { t: 'La mesa vacía', c: ['#46285a', '#a878b8', '#fff0e6', '#e0708a'],
    a: [['Todos los días pone la mesa. Nunca viene nadie.', '¿Golpearon la puerta?', 'Un vecino sintió el olor… y tocó la puerta.'], ['«¡Vino alguien! ¿Y si vienen más?»', '¡Pasen, pasen!', 'Corrió la voz. Ya faltan sillas.'], ['«Hoy quiero la mesa llena.»', '¡Otra tacita!', 'Lloró de alegría. Nunca más tomó once sola.']],
    s: a => { const xs = [70, 320, 30, 358, 110], n0 = [0, 1, 3][a], n1 = [1, 3, 5][a];
      return [fijo(120, 120, 60, 60, () => { re(-46, -50, 92, 96, 8, C[0]); re(-38, -42, 76, 80, 4, O(C[3])); if (!SIL) el(14, -14, 14, 14, C[2]); re(-3, -42, 6, 80, 0, C[0]); re(-38, -5, 76, 6, 0, C[0]); }, 190, 78), suelo(),
        ...xs.map((x, i) => publico(x, i + 1, p => i < n0 ? 1 : i < n1 ? sm(p, (i - n0) * .3 + .2, (i - n0) * .3 + .5) : 0)),
        ...chefDe(p => ({ x: 215, y: G - 22, s: .95, r: a === 2 ? 0 : mix([.16, .08][a], 0, p) }), { bigote: 0, enojo: 0, gorro: 0, ropa: C[3], extra: () => { el(0, -110, 13, 11, C[2]); el(0, -100, 24, 9, C[2]); for (const k of [-1, 1]) { X.strokeStyle = C[0]; X.lineWidth = 2.5; X.globalCompositeOperation = SIL ? 'destination-out' : 'source-over'; X.beginPath(); X.arc(k * 9, -88, 8, 0, TAU); X.stroke(); } X.globalCompositeOperation = 'source-over'; }, brazoR: t => 1 + sen(t, 2, .12) }), yoEn(158, 1),
        fijo(260, 70, 130, 40, () => { pa('M-118 0 L118 0 L108 30 Q96 20 84 30 Q72 20 60 30 Q48 20 36 30 Q24 20 12 30 Q0 20 -12 30 Q-24 20 -36 30 Q-48 20 -60 30 Q-72 20 -84 30 Q-96 20 -108 30 Z', C[2]); re(-120, -5, 240, 8, 4, C[1]); for (const x of [-84, -40, 50, 92]) { pa(`M${x - 11} -18 h22 q0 13 -11 13 q-11 0 -11 -13`, C[3]); } }, 190, G - 34),
        fijo(80, 60, 40, 48, () => { el(0, -18, 20, 17, C[0]); li('M19 -22 Q30 -24 33 -36', C[0], 7); li('M-18 -28 Q-34 -22 -18 -8', C[0], 5); el(0, -37, 5, 4, C[3]); }, 190, G - 38),
        ...flota(3, 224, G - 78, () => el(0, 0, 9, 9, C[2]), { an: 8, al: 60 }), ...(a === 2 ? flota(5, 190, 170, () => corazon(C[3], .9), { an: 110, al: 110, cuando: p => sm(p, .5, .9) }) : [])]; } },

  parrilla: { t: 'El más grande', c: ['#2a1210', '#a8482a', '#ffd9a0', '#ff6a1e'],
    a: [['«Soy el rey del fuego. Y tú, el carbón.»', '¡Más leña a mi ego!', 'Cada vez que ganas, él se infla de rabia.'], ['«¡Nadie asa mejor que YO!»', '¡Estoy… que… reviento!', 'Ya casi no cabe detrás de la parrilla.'], ['«¡YO! ¡YO! ¡YOOO!»', '¡No me cabe más!', '¡PUM! Reventó. Quedaron puros chorizos.']],
    s: a => { const s0 = [1.35, 1.5, 1.7][a], s1 = [1.5, 1.7, 2.3][a], pum = p => a === 2 ? sm(p, .8, .84) : 0;
      return [suelo(), ...chefDe((p, t) => ({ x: 262 + (a ? sen(t, 40, a * p) : 0), s: mix(s0, s1, p), a: 1 - pum(p) }), { brazoR: (t, p) => 2.5 + sen(t, 7, .25), mano: () => { li('M0 0 L0 40 M-7 40 L-7 52 M0 40 L0 54 M7 40 L7 52 M-7 40 L7 40', C[2], 4); }, piel: '#e8a070' }),
        ...(a === 2 ? Array.from({ length: 12 }, (_, i) => fel('chorizo', 0, P(70, 40, 35, 20, () => { li('M-20 4 Q0 -10 20 4', C[3], 15); li('M-12 -2 L-8 4 M0 -6 L3 1 M11 -2 L14 4', C[0], 3); el(-26, 6, 3, 3, C[0]); el(26, 6, 3, 3, C[0]); }, (t, p) => { const q = lim((p - .8) / .2), an = i / 12 * TAU; return { x: 262 + Math.cos(an) * q * 150, y: mix(170, 170 + Math.sin(an) * 120 + q * 40, q), r: an + q * 5, a: pum(p) }; }))) : []),
        ...(a === 2 ? [P(260, 260, 130, 130, () => { X.beginPath(); for (let i = 0; i < 24; i++) { const g = i / 24 * TAU, r = i % 2 ? 74 : 122; X.lineTo(Math.cos(g) * r, Math.sin(g) * r); } X.closePath(); F(C[2]); }, (t, p) => { const q = lim((p - .8) / .14); return { x: 262, y: 170, s: .3 + q, a: q > 0 ? 1 - q : 0 }; })] : []),
        llama(216, G - 46, .5, 1), llama(262, G - 46, .42, 2), llama(308, G - 46, .5, 3), fijo(180, 70, 90, 60, () => { re(-76, -48, 152, 9, 4, C[0]); pa('M-70 -40 L70 -40 Q60 -14 0 -14 Q-60 -14 -70 -40', C[1]); li('M-44 -16 L-54 6 M44 -16 L54 6', C[0], 6); }, 262, G),
        yoEn(84, 1.1), miBrazo(104, t => -1.9 + sen(t, 6, .3), sarten)]; } },

  campo: { t: 'El zorro del maizal', c: ['#3a3a16', '#c07a2a', '#fff2c0', '#e8a22a'],
    a: [['Alguien se roba la comida del campo…', '¿Qué fue ese ruido?', 'Entre el maíz brillan dos ojos con hambre.'], ['¡El zorro! Pero está flaco como un palo.', 'Pobre… dale un poco.', 'No robaba por malo. Robaba por hambre.'], ['Hoy le guardaste un plato a él también.', '¿Está ayudando?', 'Ahora cuida el campo. Y lava los platos.']],
    s: a => { const zx = p => [mix(330, 300, sm(p)), mix(300, 190, sm(p)), 190][a], zy = p => a === 0 ? mix(G + 34, G - 6, sm(p)) : G;
      const maiz = (x, h, i) => P(60, 170, 30, 160, () => { li(`M0 0 L0 ${-h}`, C[0], 6); for (const k of [.3, .5, .7]) { pa(`M0 ${-h * k} Q24 ${-h * k - 26} 26 ${-h * k + 4} Q14 ${-h * k - 8} 0 ${-h * k}`, C[0]); pa(`M0 ${-h * k - 8} Q-24 ${-h * k - 34} -26 ${-h * k - 4} Q-14 ${-h * k - 16} 0 ${-h * k - 8}`, C[0]); } el(5, -h * .62, 7, 15, C[3], .2); }, t => ({ x, y: G + 4, r: sen(t, 1.2, .04, i) }));
      return [luna(74, 66, 26), suelo(), ...[214, 250, 284, 318, 352].map((x, i) => maiz(x, 118 + (i * 37 % 34), i)),
        fel('zorro', a, P(150, 130, 75, 115, () => { pa('M20 -10 Q66 -10 62 -58 Q84 -14 40 4 Z', C[1]); el(60, -56, 8, 11, C[2], .3); pa(`M-22 0 Q-30 -46 0 -52 Q30 -46 24 0 Z`, C[1]); el(0, -20, 10, 18, C[2]); po(C[1], -26, -62, -24, -100, -4, -80); po(C[1], 26, -62, 24, -100, 4, -80); pa('M-30 -72 Q0 -96 30 -72 Q20 -50 0 -42 Q-20 -50 -30 -72', C[1]); pa('M-24 -66 Q-10 -62 0 -42 Q10 -62 24 -66 Q12 -48 0 -42 Q-12 -48 -24 -66', C[2]); ojos(0, -70, 11, 5, -1); el(0, -44, 5, 4, C[0]); if (a === 2) gorro(0, -86, .7); }, (t, p) => ({ x: zx(p), y: zy(p), sx: [.8, mix(.72, .95, p), 1.05][a], sy: 1.05, r: a === 2 ? sen(t, 5, .07) : 0 }))),
        ...(a === 0 ? [maiz(300, 96, 6), maiz(336, 88, 7)] : []), yoEn(88, 1.1), miBrazo(108, t => -1.7 + sen(t, 4, .2), sarten), ...(a === 2 ? flota(4, 145, 170, () => corazon(C[3], .9), { an: 60, cuando: p => sm(p, .4, .8) }) : [])]; } },

  almuerzo: { t: 'El gigante Hambre', c: ['#22365e', '#6f8fc8', '#fff1d0', '#f0a030'],
    a: [['Cada mediodía, el gigante baja al pueblo.', '¡TENGO HAMBREEE!', 'Se comió diez almuerzos. Y pidió postre.'], ['«Si no me llenas, me como las casas.»', '¡MÁS! ¡MÁS!', 'Las casas se salvaron. Por hoy.'], ['Último intento: la olla entera para él.', 'Creo… que… uf…', 'Se durmió con la guata llena. Al fin, siesta.']],
    s: a => [suelo(C[1]), fel('gigante', a === 2 ? 1 : 0, P(300, 300, 150, 290, () => { el(-0, -84, 104, 96, C[0]); el(0, -52, 62, 48, C[1]); el(0, -190, 62, 56, C[0]); for (const k of [-1, 1]) { if (a === 2) { li(`M${k * 26 - 11} -204 q11 10 22 0`, O(C[2]), 5); } else { el(k * 26, -204, 14, 15, O(C[2])); el(k * 26 - 3, -201, 6, 7, C[0]); } li(`M${k * 98} -120 Q${k * 142} -80 ${k * 118} -30`, C[0], 30); } if (a === 2) { li('M-18 -166 q18 12 36 0', O(C[2]), 5); } else { el(0, -166, 32, 18, O(C[3])); po(C[2], -24, -179, -12, -181, -18, -168); po(C[2], 24, -179, 12, -181, 18, -168); } for (const k of [-24, 0, 22]) li(`M${k} -244 l${k / 3} -14`, C[0], 6); }, (t, p) => { const d = a === 2 ? sm(p, .4, .9) : 0; return { x: 250 + d * 26, y: G + 26 + (a < 2 ? 0 : d * 20), s: .86, sx: .86 * (1 + p * [.05, .1, .16][a]), sy: .86 * (1 + sen(t, a === 2 ? 1.5 : 4, .02)), r: d * .3 }; })),
      ...[20, 128, 176].map((x, i) => fijo(70, 80, 35, 72, () => { re(-22, -38, 44, 40, 2, C[1]); po(C[3], -30, -36, 30, -36, 0, -62); re(-6, -18, 12, 20, 2, O(C[0])); re(8, -30, 9, 9, 1, O(C[2])); }, x, G + 4)), yoEn(78, 1.05), miBrazo(98, t => -2.2 + sen(t, 6, .3)),
      ...Array.from({ length: 3 }, (_, i) => P(40, 40, 20, 20, () => { re(-12, -3, 24, 12, 6, C[3]); el(0, -4, 11, 8, C[2]); }, (t, p) => { const u = (t * .5 + i / 3) % 1; return { x: mix(100, 246, u), y: mix(G - 60, 126, u) - Math.sin(u * Math.PI) * 60, r: u * 5, s: 1 - u * .3, a: a === 2 && p > .7 ? 0 : Math.min(1, u * 6, (1 - u) * 6) }; })),
      ...(a === 2 ? flota(3, 312, 90, () => li('M-8 -9 L8 -9 L-8 9 L8 9', C[2], 4), { an: 14, al: 70, cuando: p => sm(p, .7, .95) }) : [])] },

  sangucheria: { t: 'La torre', c: ['#33302e', '#c08a3a', '#fff0cc', '#d8402e'],
    a: [['«Haré el sándwich más alto del mundo. Solo.»', '¡Más pan!', 'Ya le llega al techo. Y se mueve un poco…'], ['«¡Más alto! ¡Quiero verlo desde la luna!»', '¿Se está inclinando?', 'Tú dijiste: «cuidado». Él dijo: «¡más queso!»'], ['«Una rebanada más y soy leyenda.»', 'Ay… ay… ¡AY!', '¡PLAF! Ahora el relleno es él.']],
    s: a => { const n0 = [2, 6, 10][a], n1 = [6, 10, 13][a], cae = p => a === 2 ? sm(p, .7, .95) : 0, col = i => [C[1], C[3], C[2], '#6a9a3a'][i % 4];
      return [suelo(), ...Array.from({ length: 13 }, (_, i) => P(130, 30, 65, 16, () => { if (i % 4 === 0) re(-48, -8, 96, 15, 7, C[1]); else if (i % 4 === 3) { let q = 'M-54 0'; for (let x = -54; x < 54; x += 18) q += ' q9 12 18 0'; pa(q + ' L54 -5 L-54 -5 Z', col(3)); } else re(-50, -5, 100, 10, 4, col(i)); }, (t, p) => { const n = mix(n0, n1, p / .7), v = lim(n - i), q = cae(p), w = sen(t, 1.7, .012 * i * (1 + a)); return { x: 196 + w * i * 3 + q * (62 + (i % 5 - 2) * 12), y: mix(G - 6 - i * 14.5 - (1 - v) * 80, G - 8 - (i % 5) * 13 - (i > 8 ? 26 : 0), q), r: w + q * ((i * 37 % 11) - 5) * .12, a: v }; })),
        ...chefDe(p => ({ x: 292, s: 1.1, sy: 1.1 * mix(1, .28, cae(p)), sx: 1.1 * mix(1, 1.5, cae(p)), y: G }), { brazoR: (t, p) => 2.4 + sen(t, 5, .2) - cae(p) * 1.4, gorro: a < 2, sinGorro: a === 2 }),
        ...(a === 2 ? [gorroP((t, p) => { const q = cae(p); return { x: 292 + q * 48, y: mix(G - 111, G - 14, q) - Math.sin(q * Math.PI) * 70, r: q * 6.9, s: 1.1 }; })] : []), yoEn(80, 1.1), miBrazo(100, (t, p) => -2.4 + sen(t, 6, .2))]; } },

  costa: { t: 'El pulpo y el chef', c: ['#0e3048', '#2f86a8', '#e8fbff', '#f0785a'],
    a: [['Salió a pescar. Algo grande lo pescó a él.', '¡Suéltame, bicho!', 'El pulpo lo agarró de una pata.'], ['«Un plato rico por cada tentáculo.»', '¡Me aprieta menos!', 'Ya soltó siete. Falta el último.'], ['«Me caes bien. Dame tu mejor plato.»', '¡Apúrate, me mareo!', 'Lo soltó de un eructo. Llegó volando a la orilla.']],
    s: a => { const q = p => a === 2 ? sm(p, .6, .95) : 0, cx = (t, p) => mix(262 + sen(t, 1.4, 10), 96, q(p)), cy = (t, p) => (a === 0 ? mix(G - 20, 118, sm(p, .2, .8)) : mix(118, G - 26, q(p))) + sen(t, 2, 6) - Math.sin(q(p) * Math.PI) * 70;
      const tent = (x, h, r, i) => fel('tentaculo', 0, P(90, 190, 40, 180, () => { X.strokeStyle = C[3]; X.lineCap = 'round'; for (let k = 0; k < 16; k++) { const u = k / 16, y = -h * u, xx = Math.sin(u * 4) * 16; X.lineWidth = 24 * (1 - u * .72); X.beginPath(); X.moveTo(xx, y); X.lineTo(Math.sin((u + 1 / 16) * 4) * 16, -h * (u + 1 / 16)); X.stroke(); } for (let k = 1; k < 7; k++) { const u = k / 8; el(Math.sin(u * 4) * 16 - 5, -h * u, 4 * (1 - u * .5), 4 * (1 - u * .5), O(C[2])); } }, (t, p) => ({ x, y: G + 22, r: r + sen(t, 1.5, .12, i), sy: a === 0 ? sm(p, i * .1, i * .1 + .5) * .95 + .05 : a === 1 && i > 0 ? mix(1, .45, p) : 1 })));
      return [olaP(G - 34, C[1], 0, .8), tent(212, 130, -.35, 1), tent(330, 140, .3, 2), tent(306, 160, -.22, 0), fel('pulpo', a, con(P(150, 150, 75, 130, () => { el(0, -62, 50, 54, C[3]); el(-18, -58, 13, 15, O(C[2])); el(18, -58, 13, 15, O(C[2])); el(-20, -56, 6, 7, C[0]); el(16, -56, 6, 7, C[0]); if (a === 2) li('M-12 -32 q12 10 24 0', O(C[0]), 4); else el(0, -32, 7, 6, O(C[0])); }, (t, p) => ({ x: 272, y: (a === 0 ? mix(G + 110, G + 24, sm(p, .3, 1)) : G + 20) + sen(t, 1.3, 4), s: 1.05, sx: 1.05 * (1 + (a === 2 ? Math.sin(lim((p - .5) / .15) * Math.PI) * .2 : 0)) })), { dy: -62 })),
        con(chef((t, p) => ({ x: cx(t, p), y: cy(t, p) + 40, s: .72, r: q(p) * TAU + (1 - q(p)) * sen(t, 3, .3) }), { extra: () => gorro(0, -101) }), { vivo: (t, p) => ({ q: 'chef', id: MENU, mood: a && p > .5 ? 'happy' : 'hype', habla: t % 2.6 < 1.6 }) }), olaP(G - 8, C[0], 2, 1.1),
        fijo(170, 60, 0, 30, () => { pa('M0 -6 Q90 -14 150 30 L0 30 Z', C[2]); }, 0, G), yoEn(52, 1.05), miBrazo(72, t => -2.1 + sen(t, 5, .3), sarten), ...(a === 2 ? flota(3, 272, 150, () => corazon(C[2], .9), { an: 40, cuando: p => sm(p, .3, .6) }) : [])]; } },

  dulces: { t: 'La chef amarga', c: ['#5a2244', '#c8688c', '#fff0f2', '#f2a83a'],
    a: [['Hace pasteles preciosos. Pero jamás sonríe.', '«Puaj, qué dulce.»', 'Probó tu postre. Se le movió un bigote de crema.'], ['Su nube negra la sigue a todas partes.', '¿Dejó de llover?', 'La nube se achicó. Casi, casi sonríe.'], ['«Hoy… haz tu favorito. Para mí.»', '¡Me río! ¡Socorro!', 'Se rio tanto que salió el arcoíris.']],
    s: a => { const k = p => [mix(1.15, .9, p), mix(.9, .5, p), mix(.5, 0, sm(p, 0, .6))][a];
      return [...(a === 2 ? [P(320, 170, 160, 160, () => { [C[3], C[1], C[2], C[3]].forEach((c, i) => { X.strokeStyle = c; X.lineWidth = 12; X.beginPath(); X.arc(0, 0, 146 - i * 13, Math.PI, 0); X.stroke(); }); }, (t, p) => ({ x: 190, y: G - 30, s: .6 + .5 * sm(p, .4, .9), a: sm(p, .4, .8) }))] : []), suelo(),
        fijo(130, 170, 65, 160, () => { re(-50, -40, 100, 44, 6, C[2]); re(-38, -78, 76, 40, 6, C[1]); re(-24, -112, 48, 36, 6, C[2]); for (const [y, w] of [[-40, 50], [-78, 38], [-112, 24]]) { let q = `M${-w} ${y}`; for (let x = -w; x < w - 1; x += w / 3) q += ` q${w / 6} 16 ${w / 3} 0`; pa(q + ` L${w} ${y - 4} L${-w} ${y - 4} Z`, C[3]); } el(0, -124, 9, 9, C[3]); li('M0 -132 q4 -12 12 -12', C[0], 3); }, 186, G),
        ...chefDe((p, t) => ({ x: 290, s: 1.05, r: a === 2 && p > .6 ? sen(t, 12, .08) : 0 }), { bigote: 0, enojo: a < 2, ropa: C[1], piel: a < 2 ? '#b89a8a' : C[2], brazoR: (t, p) => a === 2 ? mix(.6, 2.6, p) + sen(t, 6, .2 * p) : .5, extra: () => { if (a < 2) li(a ? 'M-7 -70 L7 -70' : 'M-8 -67 q8 -7 16 0', O(C[0]), 4); else { pa('M-12 -74 Q0 -78 12 -74 Q10 -60 0 -60 Q-10 -60 -12 -74', O(C[0])); el(0, -64, 6, 3, C[3]); } } }),
        P(140, 90, 70, 45, () => { el(-30, 4, 26, 20, C[0]); el(4, -10, 32, 26, C[0]); el(34, 6, 24, 18, C[0]); re(-50, 4, 102, 20, 10, C[0]); }, (t, p) => ({ x: 290 + sen(t, 1, 6), y: 76, s: k(p), a: k(p) > .05 ? 1 : 0 })),
        ...Array.from({ length: 7 }, (_, i) => P(10, 26, 5, 5, () => li('M0 0 L-2 13', C[2], 3), (t, p) => { const u = (t * 1.4 + i * .37) % 1; return { x: 290 + (i - 3) * 14 * k(p), y: 98 + u * 60, a: k(p) > .3 ? (1 - u) * .9 : 0 }; })),
        yoEn(84, 1.1), miBrazo(104, t => -2 + sen(t, 5, .25)), ...(a === 2 ? flota(5, 190, 160, () => corazon(C[3], .8), { an: 120, al: 120, cuando: p => sm(p, .5, .9) }) : [])]; } },

  sur: { t: 'El barco fantasma', c: ['#14282e', '#4a7a78', '#e2fff2', '#f2b84a'],
    a: [['En la niebla suena una campana… y un «tengo hambre».', '¿Eso es… un barco?', 'No asustaban por gusto. No comían hace 100 años.'], ['La tripulación baja con platos vacíos.', '¡Repite el capitán!', 'Con cada plato, los fantasmas brillan más.'], ['«Un curanto más y se rompe la maldición.»', '¡El barco se mueve!', 'El barco voló hacia el sol. Te dejaron la campana.']],
    s: a => { const v = p => a === 2 ? sm(p, .55, 1) : 0, bx = (t, p) => [mix(330, 262, p), 252, mix(252, 300, v(p))][a], by = (t, p) => G - 22 + sen(t, 1, 5) - v(p) * 130;
      const fan = i => fel('fantasma', i, P(44, 70, 22, 60, () => { pa('M-16 0 L-16 -26 Q-16 -46 0 -46 Q16 -46 16 -26 L16 0 L8 -7 L0 0 L-8 -7 Z', C[2]); el(-6, -28, 3, 5, O(C[0])); el(6, -28, 3, 5, O(C[0])); el(0, -17, 3, 4, O(C[0])); if (i === 0) { el(0, -46, 15, 4, C[0]); re(-9, -56, 18, 11, 3, C[0]); } }, (t, p) => { const q = a === 1 ? sm(p, i * .2, i * .2 + .35) : 0; return { x: mix(bx(t, p) - 40 + i * 30, 128 + i * 34, q), y: mix(by(t, p) - 24, G - 4, q) + sen(t, 2.4, 5, i * 2), s: .9 * (1 - v(p) * .4), a: a === 0 ? .15 + .7 * p : .9, r: sen(t, 2, .1, i) }; }));
      return [disco(0, 0, 40, C[3], (t, p) => ({ x: 306, y: a === 2 ? mix(G, 66, v(p)) : 60, s: a === 2 ? 1.2 : .6, a: a === 2 ? 1 : .35 })), olaP(G - 30, C[1], 0, .6),
        P(230, 210, 115, 190, () => { pa('M-86 -34 L90 -34 Q78 6 40 8 L-46 8 Q-76 4 -86 -34 Z', C[0]); li('M-34 -34 L-34 -150 M34 -34 L34 -172', C[0], 6); pa('M-30 -146 Q12 -120 -30 -62 Z', C[1]); pa('M38 -168 Q88 -128 38 -60 Z', C[1]); pa('M30 -160 Q-2 -120 30 -66 Z', C[1]); for (const x of [-50, -18, 14, 46]) el(x, -16, 7, 7, O(C[3])); po(C[3], 34, -172, 60, -178, 34, -184); }, (t, p) => ({ x: bx(t, p), y: by(t, p), r: sen(t, .9, .04) - v(p) * .18, s: .95 * (1 - v(p) * .45), a: a === 0 ? .25 + .75 * p : 1 })),
        ...[0, 1, 2].map(fan), olaP(G - 6, C[0], 2, .9), fijo(170, 60, 0, 30, () => { pa('M0 -8 Q100 -12 160 30 L0 30 Z', C[1]); }, 0, G), yoEn(58, 1.1), miBrazo(78, t => -2.2 + sen(t, 5, .25), sarten)]; } },

  arabe: { t: 'Tres deseos', c: ['#3a1a4a', '#a8609a', '#ffeccc', '#f0b030'],
    a: [['Frotó una lámpara: «¡Quiero oír los aplausos!»', '¿Me creció algo?', 'Le salieron orejas de burro. Oye clarito.'], ['«¡Deseo que mi rival se vea enorme… NO, al revés!»', '¿Por qué tan alto todo?', 'Se achicó él. El genio llora de risa.'], ['«¡Último! ¡Quiero vivir rodeado de oro!»', '¡No, espera!', 'La lámpara es de oro. Ahí vive ahora.']],
    s: a => { const chup = p => a === 2 ? sm(p, .6, .92) : 0, s = p => [1, mix(1, .4, sm(p, .4, .7)), mix(.62, .05, chup(p))][a];
      return [...[[40, 60], [350, 50], [150, 36], [250, 84]].map(([x, y], i) => P(30, 30, 15, 15, estrella(C[2]), t => ({ x, y, s: .6 + sen(t, 2, .15, i) }))), fijo(CW, 120, 0, 110, () => { for (const [x, w, h] of [[40, 50, 60], [110, 34, 44], [330, 56, 66]]) { re(x - w / 2, -h, w, h + 4, 2, C[1]); pa(`M${x - w / 2} ${-h} Q${x - w / 2 - 4} ${-h - w * .7} ${x} ${-h - w} Q${x + w / 2 + 4} ${-h - w * .7} ${x + w / 2} ${-h} Z`, C[1]); } }, 0, G), suelo(),
        fel('genio', 0, con(P(170, 200, 85, 190, () => { pa('M0 0 Q-10 -30 14 -50 Q-40 -60 -36 -100 L36 -100 Q44 -60 26 -46 Q8 -24 0 0', C[3]); el(0, -126, 26, 26, C[3]); ojos(0, -130, 10, 5, 1); li('M-10 -114 q10 9 20 0', O(C[0]), 4); pa('M-26 -134 Q0 -166 26 -134 Q0 -144 -26 -134', C[2]); el(0, -152, 6, 7, C[1]); li('M-34 -94 Q-58 -74 -30 -70 M34 -94 Q58 -74 30 -70', C[3], 13); pa('M-5 -103 L5 -103 L0 -90 Z', C[0]); }, (t, p) => ({ x: 192, y: G - 28, s: .95, sx: .95 * (1 + sen(t, 2, .03)), r: sen(t, 1.3, .06) })), { dy: -58 })),
        fijo(110, 60, 55, 50, () => { pa('M-32 -14 Q-30 0 0 0 Q30 0 34 -16 Q50 -22 52 -30 Q36 -30 26 -24 Q0 -34 -24 -22 Z', C[3]); li('M-28 -18 Q-46 -24 -38 -8 Q-34 -4 -26 -8', C[3], 5); re(-14, -2, 28, 6, 2, C[1]); }, 190, G + 2),
        ...chefDe(p => ({ x: mix(296, 196, chup(p)), y: mix(G, G - 26, chup(p)), s: s(p), r: chup(p) * 9, a: chup(p) > .97 ? 0 : 1 }), { gorro: 0, brazoR: t => 2 + sen(t, 5, .2), extra: () => { if (!a) return; for (const k of [-1, 1]) { el(k * 15, -122, 8, 22, C[1], k * .25); el(k * 15, -120, 4, 14, C[2], k * .25); } } }),
        ...(a ? [-1, 1].map(k => con(P(40, 70, 20, 60, () => { el(0, -20, 8, 22, C[1]); el(0, -18, 4, 14, C[2]); }, (t, p) => { const q = s(p), g = chup(p) * 9 + k * .3; return { x: mix(296, 196, chup(p)) + k * 15 * q, y: mix(G, G - 26, chup(p)) - 118 * q, s: q, r: g + sen(t, 5, .06, k), a: chup(p) > .1 ? 0 : 1 }; }), { solo3d: 1 })) : []),
        ...(a === 0 ? [-1, 1].map(k => P(40, 70, 20, 60, () => { el(0, -20, 8, 22, C[1]); el(0, -18, 4, 14, C[2]); }, (t, p) => ({ x: 296 + k * 15, y: G - (TIT.chef ? 118 : 100), r: k * .28 + sen(t, 5, .06, k), s: sm(p, .5, .8) }))) : []), yoEn(82, 1.1), miBrazo(102, t => -2 + sen(t, 5, .2)), ...flota(4, 192, G - 60, estrella(C[2]), { an: 50, al: 130, k: .7 })]; } },

  china: { t: 'El dragón hambriento', c: ['#3e0c12', '#b83226', '#ffe6a8', '#f0b32a'],
    a: [['Despertó después de mil años. Con hambre.', '¡Huele a quemado!', 'Quemó media cocina. Pero olió tu comida…'], ['«Más picante», dijo el dragón.', '¡Le gustó!', 'Ya no echa fuego. Echa humito.'], ['«Un último plato y te llevo a volar.»', '¡Súbete!', 'Volaron sobre las nubes. El chef saluda desde abajo.']],
    s: a => { const v = p => a === 2 ? sm(p, .5, .95) : 0, dx = p => a === 2 ? mix(262, 226, v(p)) : 262, dy = p => [mix(150, 136, p), 140, mix(150, 128, v(p))][a], n = 13;
      const pt = (t, p, i) => [dx(p) + i * 13 - 30, dy(p) + 40 + Math.sin(i * .62 + t * 2) * (20 + i * 1.6) - v(p) * 24];
      return [disco(300, 74, 38, C[3]), fijo(CW, 90, 0, 80, () => { for (const [x, w] of [[330, 80], [60, 60]]) { re(x - w * .36, -34, w * .72, 38, 0, C[1]); pa(`M${x - w * .6} -30 Q${x - w * .3} -38 ${x} -62 Q${x + w * .3} -38 ${x + w * .6} -30 Q${x + w * .3} -30 ${x} -34 Q${x - w * .3} -30 ${x - w * .6} -30`, C[0]); } }, 0, G), suelo(),
        ...Array.from({ length: n }, (_, k) => { const i = n - 1 - k; return fel('cola', i, P(70, 70, 35, 35, () => { const r = 22 - i * 1.25; po(C[3], -7, -r + 3, 7, -r + 3, 0, -r - 11); el(0, 0, r, r, C[1]); el(0, r * .35, r * .6, r * .5, SIL ? C[1] : C[2]); }, (t, p) => { const [x, y] = pt(t, p, i); return { x, y, r: Math.cos(i * .62 + t * 2) * .5 }; })); }),
        fel('dragon', 0, P(150, 130, 90, 70, () => { li('M10 -26 Q24 -52 42 -50 M-4 -28 Q4 -56 18 -60', C[3], 6); el(6, 0, 34, 28, C[1]); pa('M-4 -14 Q-60 -18 -62 4 Q-58 18 0 20 Z', C[1]); pa('M-58 8 Q-30 14 0 12 L0 24 Q-40 26 -54 16 Z', O(C[0])); for (const x of [-48, -36, -24]) po(C[2], x, 8, x + 8, 9, x + 4, 17); el(-52, -6, 4, 3, C[0]); el(6, -12, 9, 9, O(C[2])); el(3, -11, 4, 5, C[0]); li('M-50 0 Q-76 0 -72 24', C[3], 3); for (const y of [-14, 4, 20]) pa(`M34 ${y} q24 -4 28 8 q-16 0 -28 4`, C[3]); }, (t, p) => { const [x, y] = pt(t, p, 0); return { x: x - 20, y: y - 12, r: sen(t, 2, .1) }; })),
        ...(a < 2 ? Array.from({ length: 5 }, (_, i) => P(50, 50, 25, 25, () => { el(0, 0, 16, 16, a ? C[2] : C[3]); if (!a) el(0, 0, 8, 8, C[2]); }, (t, p) => { const u = (t * (a ? .5 : 1.1) + i / 5) % 1, [x, y] = pt(t, p, 0); return { x: x - 86 - u * 60, y: y + (a ? -u * 40 : u * 46), s: .4 + u, a: (1 - u) * (a ? .6 : 1 - p * .6) }; })) : []),
        ...(a === 2 ? [tu((t, p) => { const [x, y] = pt(t, p, 4), q = sm(p, .3, .55); return { x: mix(70, x, q), y: mix(G, y - 10, q) - Math.sin(q * Math.PI) * 60, s: 1 }; }), ...chefDe(p => ({ x: 70, s: .8 * sm(p, .5, .8) }), { enojo: 0, brazoR: t => 2.7 + sen(t, 8, .35) })] : [yoEn(58, 1.1), miBrazo(78, t => -2.2 + sen(t, 5, .25), sarten)])]; } },

  japon: { t: 'El duelo', c: ['#1a1c38', '#5a5f94', '#fff2ea', '#e0382e'],
    a: [['Corta una mosca en el aire. Y ni la mira.', '…', 'Tu plato le cortó… la respiración.'], ['«Mi espada nunca ha perdido un duelo.»', '¿Y mi moño?', 'Tu cuchara fue más rápida. Adiós, moño.'], ['Amanecer. Un plato. Un solo golpe.', '…¿eso fue todo?', 'Tan bueno estaba que lo partió en dos.']],
    s: a => { const z = p => a === 2 ? sm(p, .74, .98) : 0, dash = p => a === 2 ? sm(p, .5, .56) : 0, sam = lado => () => { X.save(); X.beginPath(); lado < 0 ? X.rect(-80, -160, 80, 170) : X.rect(0, -160, 80, 170); if (lado) { X.beginPath(); lado < 0 ? (X.moveTo(-80, -160), X.lineTo(26, -160), X.lineTo(-26, 10), X.lineTo(-80, 10)) : (X.moveTo(26, -160), X.lineTo(80, -160), X.lineTo(80, 10), X.lineTo(-26, 10)); X.closePath(); X.clip(); }
        pa('M-36 0 Q-30 -40 -22 -62 L22 -62 Q30 -40 36 0 Z', C[0]); po(C[2], -12, -63, 12, -63, 0, -38); re(-26, -30, 52, 8, 2, O(C[3])); el(0, -84, 25, 24, C[2]); li('M-16 -90 L-5 -87 M16 -90 L5 -87', O(C[0]), 4); li('M-7 -71 L7 -71', O(C[0]), 3); pa('M-26 -90 Q-22 -114 0 -112 Q22 -114 26 -90 Q0 -104 -26 -90', C[0]); if (a < 1) el(0, -118, 8, 9, C[0]); re(-26, -101, 52, 7, 2, C[3]); X.restore(); };
      const caja = f => l => con(P(160, 170, 80, 160, sam(l), f(l)), { vivo: (t, p) => ({ q: 'chef', id: MENU, mood: 'idle', habla: false, brazo: [-.95, .95 - z(p) * .6, .5] }), corte: l });
      return [disco(190, 120, 84, C[3]), fijo(CW, 60, 0, 50, () => { for (const [x, h] of [[18, 40], [32, 46], [350, 44], [364, 36]]) li(`M${x} 4 L${x + 3} ${-h}`, C[1], 6); }, 0, G), suelo(),
        ...(a < 2 ? [caja(() => (t, p) => ({ x: 286, y: G, s: 1.15, r: sen(t, 1.4, .02) }))(0)] : [-1, 1].map(caja(l => (t, p) => ({ x: 276 + l * z(p) * 24, y: G + (l > 0 ? z(p) * 16 : 0), s: 1.15, r: l * z(p) * .4 })))),
        P(50, 130, 25, 120, () => { li('M0 0 L0 -22', C[0], 7); re(-9, -28, 18, 5, 2, C[3]); pa('M-4 -28 L-4 -96 Q-2 -108 5 -112 L4 -28 Z', C[2]); }, (t, p) => ({ x: 246, y: G - 50, r: -.35 + sen(t, 1.5, .05) - z(p) * 1.5, s: 1.1 })),
        ...(a === 0 ? [con(fel('mono', 0, P(40, 40, 20, 20, () => { }, t => ({ x: 286, y: G - 146, s: 1.15, r: sen(t, 1.4, .02) }))), { solo3d: 1 })] : []), ...(a === 1 ? [fel('mono', 0, P(40, 40, 20, 20, () => { el(0, 0, 9, 10, C[0]); re(-7, 6, 14, 4, 1, C[3]); }, (t, p) => { const q = lim((p - .5) / .4); return { x: 286 - q * 80, y: mix(G - 138, G - 6, q) - Math.sin(q * Math.PI) * 60, r: q * 9, s: 1.15 }; }))] : []),
        ...(a ? [P(300, 60, 150, 30, () => pa('M-140 6 Q0 -18 140 -4 Q0 -4 -140 6', C[2]), (t, p) => { const q = lim((p - .46) / .1); return { x: 210, y: G - 92, r: -.35, sx: q, a: q > 0 && q < 1 ? 1 : 0 }; })] : []),
        tu((t, p) => ({ x: a === 2 ? mix(86, 124, dash(p)) : 86, y: G - Math.abs(sen(t, 1.6, 2)), s: 1.1 })), con(brazo((t, p) => ({ x: (a === 2 ? mix(86, 124, dash(p)) : 86) + 18, y: G - 34, s: .66, r: mix(-1.9, -2.7, dash(p)) + sen(t, 1.6, .06) }), { mano: cuchara, l: 26, w: 12 }), { sin: 1 }),
        ...Array.from({ length: 5 }, (_, i) => P(20, 20, 10, 10, () => el(0, 0, 6, 3.5, C[2], .5), t => { const u = (t * .13 + i * .21) % 1; return { x: (i * 90 + u * 120) % CW, y: 20 + u * 240, r: t + i, a: .8 }; }))]; } },

  alien: { t: 'La última cena', c: ['#141638', '#5a58b0', '#d8ffe0', '#6af06a'],
    a: [['«Terrícola: cocina bien o borramos tu planeta.»', 'Análisis: … rico.', 'Pospusieron la invasión. Pidieron repetición.'], ['«Tu sabor no existe en 40 galaxias.»', 'Cerebro… creciendo…', 'Al jefe se le está hinchando la cabeza.'], ['«Dame TODO el sabor. Puedo soportarlo.»', 'ERROR. ERROR.', '¡POP! No pudo. La Tierra está a salvo.']],
    s: a => { const h = p => [mix(1, 1.12, p), mix(1.12, 1.6, p), mix(1.5, 2.3, sm(p, 0, .8))][a], pop = p => a === 2 ? (p > .82 ? 1 : 0) : 0;
      return [...[[30, 40], [90, 24], [150, 60], [350, 30], [330, 110], [60, 110]].map(([x, y], i) => P(30, 30, 15, 15, estrella(C[2]), t => ({ x, y, s: .45 + sen(t, 2.2, .15, i) }))), suelo(C[1]),
        P(200, 230, 100, 20, () => { const g = X.createLinearGradient(0, 0, 0, 200); g.addColorStop(0, C[3]); g.addColorStop(1, 'rgba(106,240,106,.1)'); X.globalAlpha = .5; po(g, -26, 0, 26, 0, 84, 200, -84, 200); X.globalAlpha = 1; }, t => ({ x: 262, y: 66, sx: 1 + sen(t, 3, .05) })),
        P(200, 90, 100, 60, () => { pa('M-40 -8 Q-38 -46 0 -46 Q38 -46 40 -8 Z', C[2]); el(0, 0, 84, 19, C[1]); el(0, -4, 60, 9, C[0]); for (const x of [-60, -30, 0, 30, 60]) el(x, 6, 5, 5, C[3]); }, t => ({ x: 262 + sen(t, 1.1, 8), y: 56 + sen(t, 1.7, 4), r: sen(t, 1.1, .05) })),
        fel('marciano', 0, P(100, 90, 50, 82, () => { pa('M-22 0 Q-28 -40 -10 -56 L10 -56 Q28 -40 22 0 Z', C[0]); po(C[3], -12, -56, 12, -56, 0, -42); li('M-16 -44 L-34 -20 M16 -44 L34 -20', C[0], 9); }, t => ({ x: 268, y: G, s: 1.05 }))),
        fel('marciano', 1, P(180, 190, 90, 172, () => { pa('M0 0 Q-20 -6 -34 -40 Q-46 -88 0 -92 Q46 -88 34 -40 Q20 -6 0 0 Z', C[3]); el(-15, -44, 11, 16, O(C[0]), -.35); el(15, -44, 11, 16, O(C[0]), .35); el(-12, -50, 3, 4, C[2]); el(18, -50, 3, 4, C[2]); li('M-6 -14 L6 -14', O(C[0]), 3); li('M-14 -88 L-24 -112 M14 -88 L24 -112', C[3], 4); el(-24, -114, 5, 5, C[2]); el(24, -114, 5, 5, C[2]); }, (t, p) => ({ x: 268 + sen(t, a === 2 ? 38 : 2, a === 2 ? 2.5 * p : 1), y: G - 54, s: 1, sx: h(p) * (1 + sen(t, 6, .03)), sy: (h(p) + 1) / 2 * (1 - sen(t, 6, .03)), a: 1 - pop(p) }))),
        ...(a === 2 ? Array.from({ length: 14 }, (_, i) => P(40, 40, 20, 20, i % 2 ? estrella(C[2]) : () => el(0, 0, 9, 9, C[3]), (t, p) => { const q = lim((p - .82) / .18), g = i / 14 * TAU; return { x: 268 + Math.cos(g) * q * 170, y: 160 + Math.sin(g) * q * 130, r: q * 6, a: pop(p) }; })) : []), yoEn(82, 1.1), miBrazo(102, t => -2.1 + sen(t, 5, .25))]; } },

  infierno: { t: 'La apuesta', c: ['#24060a', '#8a1c1c', '#ffe2b0', '#ff7a1e'],
    a: [['«Si pierdes, lavas mis ollas 300 años.»', '¿Hace menos calor?', 'El diablo sopló su té. Primera vez que se enfría.'], ['«Nadie me gana en mi cocina.»', '¡Mis fuegos!', 'Las llamas se apagan una por una.'], ['«Doble o nada.»', 'B-b-brrr…', 'Perdió. Y el infierno se congeló entero.']],
    s: a => { const k = p => [mix(1.3, .95, p), mix(.95, .45, p), mix(.45, 0, sm(p, 0, .6))][a], hielo = p => a === 2 ? sm(p, .55, .85) : 0;
      return [...[150, 208, 262, 318, 362].map((x, i) => llama(x, G + 6, 1.25 + (i % 2) * .3, i, p => Math.max(.001, k(p)))), suelo(),
        ...chefDe(p => ({ x: 280, s: 1.25 }), { gorro: 0, piel: C[3], ropa: C[1], brazoR: (t, p) => 2.4 + sen(t, 5, .2) * (1 - hielo(p)), mano: () => li('M0 0 L0 -40 M0 0 L0 34 M-9 34 L-9 48 M0 34 L0 52 M9 34 L9 48 M-9 34 L9 34', C[2], 4), extra: () => { pa('M-20 -100 Q-32 -118 -20 -132 Q-18 -114 -6 -106 Z', C[2]); pa('M20 -100 Q32 -118 20 -132 Q18 -114 6 -106 Z', C[2]); li('M28 -12 Q56 -12 50 -40', C[1], 6); po(C[1], 42, -38, 58, -40, 49, -54); } }),
        ...(a === 2 ? [P(170, 210, 85, 200, () => { X.globalAlpha = .62; re(-68, -186, 136, 190, 12, '#a8e4ff'); X.globalAlpha = .9; li('M-48 -166 L-20 -178 M-52 -150 L-30 -160 M34 -30 L52 -42', '#ffffff', 6); X.globalAlpha = 1; }, (t, p) => ({ x: 280, y: G + 2, sy: hielo(p), a: hielo(p) > .02 ? 1 : 0 })), ...Array.from({ length: 9 }, (_, i) => P(16, 16, 8, 8, () => el(0, 0, 4, 4, '#ffffff'), (t, p) => { const u = (t * .16 + i * .137) % 1; return { x: (i * 47 + sen(t, 1, 14, i) + 380) % CW, y: u * G, a: hielo(p) }; }))] : []),
        yoEn(80, 1.1), miBrazo(100, t => -2.1 + sen(t, 5, .25))]; } },

  zombi: { t: 'Cerebros no', c: ['#1c2a26', '#5a8a68', '#e6ffd8', '#c04a7a'],
    a: [['«Cereeebros…» —No, hoy hay guiso.', '¿Guiiiso?', 'Probó con desconfianza. Se le cayó un ojo de gusto.'], ['Ahora vienen todos. Lento, pero vienen.', '¡Haaambre!', 'Nadie pidió cerebros. Solo más pan.'], ['«Quiero… recordar… el sabor…»', '¿Me late el corazón?', 'Volvió a la vida. Lo primero que dijo: «¿Queda?»']],
    s: a => { const viva = p => a === 2 ? sm(p, .55, .85) : 0, zf = (x, i, f) => fel('zombi', i, P(120, 130, 60, 122, () => { pa('M-22 0 Q-26 -40 -16 -52 L16 -52 Q26 -40 22 0 L12 -7 L4 0 L-6 -7 Z', '#35524a'); li('M-12 -44 L-44 -46', C[1], 10); li('M-10 -36 L-40 -34', C[1], 10); el(0, -70, 20, 20, C[1]); el(-7, -73, 6, 6, O(C[2])); el(8, -72, 4, 4, O(C[2])); el(-8, -73, 2, 2, C[0]); el(8, -72, 1.6, 1.6, C[0]); li('M-8 -59 L-3 -56 L2 -60 L8 -57', C[0], 3); li('M6 -88 L10 -80 M13 -86 L4 -82', C[0], 2.5); }, (t, p) => { const q = f(p); return { x: x + (1 - q) * 70, y: G + (1 - q) * 20, s: .86, r: sen(t, 2, .1, i), a: q }; }));
      return [luna(306, 60, 32), fijo(CW, 110, 0, 100, () => { for (const [x, h] of [[30, 40], [150, 34], [352, 44]]) { re(x - 15, -h, 30, h + 4, 14, C[1]); li(`M${x} ${-h + 10} L${x} ${-h + 26} M${x - 6} ${-h + 16} L${x + 6} ${-h + 16}`, O(C[0]), 3); } li('M196 0 L196 -70 M196 -44 L170 -76 M196 -56 L220 -88 M170 -76 L160 -74 M220 -88 L222 -100', C[0], 7); }, 0, G), suelo(),
        ...(a ? [[352, 0], [208, 1], [150, 2]].map(([x, i]) => zf(x, i, p => a === 1 ? sm(p, i * .25, i * .25 + .35) : 1 - viva(p) * .8)) : []),
        ...[0, 1].flatMap(v => a < 2 && v ? [] : chefDe((p, t) => ({ x: 268, s: 1.1, r: v ? 0 : sen(t, 1.8, .07), a: v ? viva(p) : 1 - viva(p) }), v ? { piel: C[2], enojo: 0, vida: 1, ropa: C[3], brazoR: t => 2.6 + sen(t, 6, .3) } : { enojo: 0, brazoR: t => 1.5 + sen(t, 1.8, .1), cara: () => { el(-10, -88, 9, 9, O(C[2])); el(10, -86, 5, 5, O(C[2])); el(-12, -87, 3, 3, C[0]); el(9, -86, 2, 2, C[0]); li('M-10 -70 L-4 -66 L2 -71 L10 -67', O(C[0]), 3.5); li('M10 -104 L16 -96 M18 -102 L9 -98', C[0], 2.5); } })),
        ...(a === 2 ? flota(4, 268, 150, () => corazon(C[3], .9), { an: 40, cuando: viva }) : []), yoEn(58, 1.1), miBrazo(78, t => -2 + sen(t, 5, .25), sarten)]; } },

  pascua: { t: 'El trineo pesado', c: ['#123a34', '#c03a34', '#fff6e4', '#f0b83a'],
    a: [['Está tan flaco que se le cae el pantalón.', '¿Hay galletas?', 'Tres galletas después, ya dijo «jo».'], ['«¿Jo… jo…?» Le falta el último.', '¡Jo, jo…!', 'El cinturón ya aprieta. ¡Buena señal!'], ['Es de noche y el trineo no despega.', '¡JO, JO, JO!', '¡Voló! Pasó rozando la luna y te saludó.']],
    s: a => { const v = p => a === 2 ? sm(p, .5, 1) : 0, g = p => [mix(.55, .75, p), mix(.75, 1.05, p), 1.1][a], tx = p => mix(258, 214, v(p)), ty = p => G - v(p) * 168, rr = p => -v(p) * .22;
      const en = (p, x, y, s = 1) => { const k = 1 - v(p) * .42, r = rr(p); return { x: tx(p) + (x * Math.cos(r) - y * Math.sin(r)) * k, y: ty(p) + (x * Math.sin(r) + y * Math.cos(r)) * k, r, s: k * s }; };
      return [luna(286, 70, 44), ...Array.from({ length: 10 }, (_, i) => P(14, 14, 7, 7, () => el(0, 0, 3.6, 3.6, C[2]), t => { const u = (t * .1 + i * .13) % 1; return { x: (i * 43 + sen(t, 1, 10, i) + 380) % CW, y: u * G, a: .9 }; })), fijo(CW, 130, 0, 120, () => { for (const [x, h] of [[24, 90], [136, 70], [356, 96]]) for (const k of [0, 1, 2]) po(C[1] === '#c03a34' ? '#2f7a5e' : C[1], x - (30 - k * 7), -h * k * .28, x + (30 - k * 7), -h * k * .28, x, -h * (k * .28 + .5)); }, 0, G + 4), suelo(C[2]),
        fel('reno', 0, P(120, 130, 60, 118, () => { li('M-8 0 L-10 -26 M14 0 L14 -26', C[0], 6); el(4, -36, 24, 15, '#8a5a34'); el(-22, -62, 13, 12, '#8a5a34', -.3); li('M-12 -48 L-18 -56', '#8a5a34', 13); li('M-18 -74 Q-22 -96 -36 -98 M-22 -86 L-12 -98 M-12 -72 Q-4 -92 8 -92', C[0], 4); el(-35, -59, 5, 5, C[1]); el(-24, -66, 3, 3, C[2]); }, (t, p) => { const q = en(p, -92, -2, .95); return { ...q, y: q.y - Math.abs(sen(t, 5, 4)) * (a === 2 ? 1 : .3) }; })),
        fel('noel', 0, P(150, 150, 75, 132, () => { pa('M-32 0 Q-46 -52 -18 -62 L18 -62 Q46 -52 32 0 Z', C[1]); re(-38, -26, 76, 9, 2, O(C[0])); re(-8, -28, 16, 13, 2, C[3]); }, (t, p) => { const q = en(p, 20, -22); return { ...q, sx: q.s * g(p) * (1 + sen(t, 5, .02)), sy: q.s * .85 }; })),
        fel('noel', 1, con(P(110, 120, 55, 100, () => { el(0, -20, 21, 21, '#f0c0a0'); pa('M-24 -20 Q-22 14 0 18 Q22 14 24 -20 Q12 -8 0 -10 Q-12 -8 -24 -20', C[2]); ojos(0, -26, 8, 4, -1); el(0, -17, 5, 4, C[1]); pa('M-23 -32 Q-14 -66 30 -58 Q10 -50 23 -32 Z', C[1]); re(-26, -38, 52, 10, 5, C[2]); el(31, -57, 7, 7, C[2]); }, (t, p) => { const q = en(p, 20, -76); return { ...q, r: q.r + sen(t, 3, .06) }; }), { dy: -16 })),
        P(150, 60, 75, 50, () => { pa('M-52 -34 Q-60 -8 -34 -8 L46 -8 Q62 -14 58 -44 L40 -30 L-40 -26 Z', C[1]); li('M-58 2 L50 2 Q66 0 66 -12 M-34 -8 L-34 2 M36 -8 L36 2', C[3], 5); }, (t, p) => en(p, 14, 0)),
        yoEn(64, 1.05), miBrazo(84, (t, p) => -2.4 + sen(t, 6, .3)), ...(a === 2 ? flota(6, 290, 190, estrella(C[3]), { an: 70, al: 80, k: .7, cuando: v }) : [])]; } },
};

/* cartón pintado: luz desde arriba, grano de papel y canto oscuro (las piezas de utilería junto a los títeres) */
let GRANO = null; function carton(o) {
  const c = o.getContext('2d'); if (!GRANO) { GRANO = document.createElement('canvas'); GRANO.width = GRANO.height = 96; const g = GRANO.getContext('2d'), d = g.createImageData(96, 96); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() < .5 ? 0 : 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = Math.random() * 22; } g.putImageData(d, 0, 0); }
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(0, 0, 0, o.height); g.addColorStop(0, 'rgba(255,240,210,.2)'); g.addColorStop(.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,5,0,.3)'); c.fillStyle = g; c.fillRect(0, 0, o.width, o.height); c.fillStyle = c.createPattern(GRANO, 'repeat'); c.fillRect(0, 0, o.width, o.height);
}
export function escena(menu, acto, esp, sil = false) {   // sil: silueta para la pared de la olla
  const q = CUENTOS[menu] || CUENTOS.fonda; C = q.c; SIL = sil; MENU = menu; ESP = esp || 'pudu'; let parts = q.s(acto);
  const hoja = (d, m) => { const o = document.createElement('canvas'); o.width = Math.ceil(d.w * SS); o.height = Math.ceil(d.h * SS); X = o.getContext('2d'); X.scale(SS, SS); X.translate(d.ax, d.ay); MANO = m; d.draw(); MANO = false; if (!sil) carton(o); return o; };
  for (const d of parts) { if (d.fel && !sil && TIT.fel) { const r = TIT.fel(...d.fel); if (r) d.spr = r; } if (!d.spr) d.cv = hoja(d); if (d.brz === 1 && !sil) d.cvM = hoja(d, true); d.draw = null; }
  if (sil || !TIT.fel) parts = parts.filter(d => !d.solo3d);
  X = null; SIL = false; return { menu, acto, parts, c: q.c, lt: 0 };
}
const V = { x: 0, y: 0, r: 0, sx: 1, sy: 1, a: 1 };
/* dónde va cada pieza en este instante (se reusa el mismo objeto: no deja basura) */
export function pone(d, t, p) { const q = d.f(t, p), s = q.s ?? 1; V.x = q.x; V.y = q.y; V.r = q.r || 0; V.sx = q.sx ?? s; V.sy = q.sy ?? s; V.a = q.a ?? 1; return V; }
export function dibuja(c, e, t, p, w) {   // en una tarjeta: papel de color iluminado por detrás
  const k = w / CW; c.setTransform(k, 0, 0, k, 0, 0); const g = c.createRadialGradient(CW / 2, CH * .5, 20, CW / 2, CH * .55, CW * .62); g.addColorStop(0, fondo(e, .5)); g.addColorStop(1, fondo(e, -.22)); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, 0, CW, CH);
  const viv = !!(TIT.chef && TIT.yo); let dt = Math.max(0, Math.min(.1, t - e.lt)), dy = dt; e.lt = t;
  for (let ord = 0; ord < (viv ? 2 : 1); ord++) for (const d of e.parts) {
    if (viv && (ord ? !d.frente : d.frente || d.sin || d.brz === 2)) continue; const v = pone(d, t, p); if (v.a < .01) continue; const cs = Math.cos(v.r), sn = Math.sin(v.r), a = Math.min(1, v.a), o = viv && d.vivo ? d.vivo(t, p) : null; let im = d.cv, x = -d.ax, y = -d.ay, w1 = d.w, h1 = d.h;
    if (o) { const ch = o.q === 'chef', u = ch ? TIT.kc : TIT.ky; im = ch ? TIT.chef(t, dt, o) : TIT.yo(t, dy, o); if (ch) dt = 0; else dy = 0; if (!im) continue; w1 = h1 = (u.y1 - u.y0) * u.k; x = -w1 / 2; y = -u.y1 * u.k; }
    else if (d.spr) { im = d.spr.cv; x = d.spr.x; y = d.spr.y + (d.dy || 0); w1 = d.spr.w; h1 = d.spr.h; } else if (viv && d.cvM) { im = d.cvM; y += 20; }
    c.globalAlpha = a; c.setTransform(k * cs * v.sx, k * sn * v.sx, -k * sn * v.sy, k * cs * v.sy, k * v.x, k * v.y);
    if (o && d.corte) { c.save(); c.beginPath(); const s = d.corte * 200; c.moveTo(s, -220); c.lineTo(24, -220); c.lineTo(-24, 30); c.lineTo(s, 30); c.closePath(); c.clip(); c.drawImage(im, x, y, w1, h1); c.restore(); } else c.drawImage(im, x, y, w1, h1); }
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
}
function fondo(e, q) { const n = i => parseInt(e.c[1].slice(1 + i * 2, 3 + i * 2), 16), m = i => parseInt(e.c[q > 0 ? 2 : 0].slice(1 + i * 2, 3 + i * 2), 16), k = Math.abs(q); return `rgb(${[0, 1, 2].map(i => Math.round((n(i) * (1 - k) + m(i) * k) * (q > 0 ? .92 : 1))).join()})`; }
