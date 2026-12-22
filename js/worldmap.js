// Mapa del mundo (interludio entre niveles): mundo chibi continuo en vista 3/4 isométrica; el pudú salta por el
// camino desde el nivel recién ganado hasta el siguiente. Corto (~3–4 s), puramente visual, se salta con un toque.
// API:
//   playMap(host, opt) → Promise<void>
//     opt = { menus: [16 ids en el orden del jugador], names: {id: nombre}, from: 0..47, to: from+1 (≤47),
//             outfit?: string (tiñe el gorro), onSkip?: () => void, reducedMotion?: bool (fuerza el modo reducido) }
//   preloadMap({ menus }?) → Promise<void>   arma el mundo por adelantado (sin WebGL)
//   releaseMap()                              libera el mundo cacheado (geometrías, materiales, texturas)
// El mundo se arma una vez por orden de menús y se reutiliza; el renderer, el canvas y el DOM se crean y se
// liberan en cada llamada (forceContextLoss), para no dejar contextos WebGL vivos junto a los del juego.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

// ───────────────────────── utilidades ─────────────────────────
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const easeIO = t => .5 - .5 * Math.cos(Math.PI * clamp(t, 0, 1));
const easeOutBack = t => { const c = 2.2, u = clamp(t, 0, 1) - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
function rngOf(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

// ───────────────────────── constantes de mundo ─────────────────────────
const NREC = 16, NLV = 48;
const SPC = 2.7;          // separación entre los 3 nodos de una receta (a lo largo del camino)
const PAD = 8;            // camino antes del primer nodo y después del último
const XSTEP = 5;          // separación en x de los puntos de control del camino
const PLACE_D = 3.8;      // distancia del lugar al camino (detrás, -z)
const PSCALE = 1.3;       // escala de los lugares
const WATER_Y = -0.12;
const AZ = -0.35, EL = 0.64;   // cámara: azimut (rad, desde +z) y elevación (~37°)
const PUDU_S = 1.65;      // pudú ≈ 1.65 de alto (con gorro)
const CAM_DIR = new THREE.Vector3(Math.sin(AZ) * Math.cos(EL), Math.sin(EL), Math.cos(AZ) * Math.cos(EL));
const CAM_FACE = new THREE.Vector3(Math.sin(AZ), 0, Math.cos(AZ));   // dirección horizontal hacia la cámara

const DEF_NAMES = { fonda: 'La fonda', once: 'La once', parrilla: 'La parrilla', campo: 'El choclo', almuerzo: 'El almuerzo', sangucheria: 'La sanguchería', costa: 'La caleta', dulces: 'Los dulces', sur: 'El sur', pascua: 'La Pascua', arabe: 'El mercado árabe', china: 'El barrio chino', japon: 'La casa japonesa', alien: 'La cantina galáctica', infierno: 'La cocina del infierno', zombi: 'El bodegón zombi' };
const DEF_ORDER = Object.keys(DEF_NAMES);

// Biomas: suelo, camino, tipo de árbol, colores de copa, densidad, roca
const BI = {
  fonda: { g: '#93d36c', p: '#f4e2bb', k: 'round', tc: ['#5db94e', '#7ccb5a', '#4aa847'], d: .34 },
  once: { g: '#b2df8e', p: '#f6e4c6', k: 'round', tc: ['#f6a9c6', '#7cc96a', '#ffc4d8'], d: .3 },
  parrilla: { g: '#9fd062', p: '#ecd4a6', k: 'round', tc: ['#4fa64a', '#6dbb50'], d: .32 },
  campo: { g: '#c7dc6c', p: '#ead39b', k: 'round', tc: ['#5aa84a', '#8cc04f'], d: .22 },
  almuerzo: { g: '#98d67e', p: '#f2e3c2', k: 'round', tc: ['#58b35a', '#73c45e'], d: .3 },
  sangucheria: { g: '#acd970', p: '#f1ddb3', k: 'round', tc: ['#62b552', '#86c95a'], d: .28 },
  costa: { g: '#f1dca0', p: '#fff1d0', k: 'palm', tc: ['#4cb860', '#5cc46a'], d: .1, w: '#46bfe6' },
  dulces: { g: '#f8c6de', p: '#fff3f8', k: 'candy', tc: ['#ff8fc0', '#8fe3d0', '#fff07a', '#c9a0ff'], d: .26 },
  sur: { g: '#bfdcd6', p: '#e6ddcc', k: 'pine', tc: ['#2f7d5b', '#3d8f68'], d: .36, r: '#a9b4c0', w: '#5e9ec4' },
  pascua: { g: '#f2f6fb', p: '#dcd2c4', k: 'pine', tc: ['#2e8a5a', '#3c9b66', '#47a56f'], d: .3, r: '#a9b4c0' },
  arabe: { g: '#efc27e', p: '#fbe3b8', k: 'palm', tc: ['#58b04e', '#6cbf55'], d: .08, r: '#d99a5a' },
  china: { g: '#9fd48f', p: '#efdcc0', k: 'round', tc: ['#4fae6b', '#e8737a', '#5dbb73'], d: .3 },
  japon: { g: '#b8e49c', p: '#f3e5cf', k: 'round', tc: ['#ffb7d0', '#ffc9dc', '#6cc070'], d: .3, w: '#6fd0dc' },
  alien: { g: '#8d80d8', p: '#c4b6f0', k: 'crystal', tc: ['#7ff5e0', '#b08cff', '#8ff0a0'], d: .16, r: '#5a4a9a' },
  infierno: { g: '#8c4038', p: '#d9885a', k: 'rock', tc: ['#5a3030'], d: .16, r: '#5a3230' },
  zombi: { g: '#706a93', p: '#a8a0c4', k: 'dead', tc: ['#4b4466', '#5c5478'], d: .26, r: '#57526e' },
};
const bi = id => BI[id] || BI.fonda;
const HAT = { aprendiz: '#ffffff', huaso: '#e3c27a', pescador: '#ffd23f', bombero: '#ff6b5a', dino: '#8fd16a', minero: '#ffb347', pirata: '#4a4a58' };

// ───────────────────────── geometrías base (solo CPU: se usan para fusionar) ─────────────────────────
let G = null;
function protos() {
  if (G) return G;
  const pyr = new THREE.ConeGeometry(.5, 1, 4).rotateY(Math.PI / 4).scale(Math.SQRT2, 1, Math.SQRT2);
  const arch = new THREE.CylinderGeometry(.5, .5, 1, 12, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2);
  // tejado a dos aguas: cumbrera en x, base z∈[-.5,.5], y∈[0,1]
  const roof = new THREE.BufferGeometry();
  { const L = .5, v = [];
    const A = [-L, 0, -.5], B = [-L, 0, .5], C = [-L, 1, 0], D = [L, 0, -.5], E = [L, 0, .5], F = [L, 1, 0];
    const tri = (a, b, c) => v.push(...a, ...b, ...c);
    tri(A, B, C); tri(D, F, E);                      // frontones
    tri(B, E, F); tri(B, F, C);                      // faldón delantero
    tri(A, C, F); tri(A, F, D);                      // faldón trasero
    tri(A, D, E); tri(A, E, B);                      // base
    roof.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); roof.computeVertexNormals(); }
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .21 : .5; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const star = new THREE.ExtrudeGeometry(sh, { depth: .16, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 1 }).translate(0, 0, -.08);
  G = {
    box: new THREE.BoxGeometry(1, 1, 1),
    sph: new THREE.SphereGeometry(.5, 16, 12),
    ico: new THREE.IcosahedronGeometry(.5, 1),
    cyl: new THREE.CylinderGeometry(.5, .5, 1, 16),
    cyl8: new THREE.CylinderGeometry(.5, .5, 1, 8),
    cone: new THREE.ConeGeometry(.5, 1, 16),
    cone6: new THREE.ConeGeometry(.5, 1, 6),
    taper: new THREE.CylinderGeometry(.3, .5, 1, 10),
    hemi: new THREE.SphereGeometry(.5, 16, 8, 0, TAU, 0, Math.PI / 2),
    tor: new THREE.TorusGeometry(.5, .1, 8, 24),
    dodec: new THREE.DodecahedronGeometry(.5, 0),
    pyr, arch, roof, star,
  };
  return G;
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _nm = new THREE.Matrix3();
function mtx(p, r, s) {
  _e.set(r ? r[0] : 0, r ? r[1] : 0, r ? r[2] : 0); _q.setFromEuler(_e);
  if (s == null) _s.set(1, 1, 1); else if (typeof s === 'number') _s.set(s, s, s); else _s.set(s[0], s[1], s[2]);
  return new THREE.Matrix4().compose(_v.set(p ? p[0] : 0, p ? p[1] : 0, p ? p[2] : 0), _q, _s);
}
const NI = new WeakMap();
function nonIdx(g) { let n = NI.get(g); if (!n) { n = g.index ? g.toNonIndexed() : g; if (!n.attributes.normal) n.computeVertexNormals(); NI.set(g, n); } return n; }

let TRACK = null;   // geometrías/materiales/texturas del mundo en construcción (para liberarlos)
const track = o => (TRACK && TRACK.push(o), o);

// Fusionador: muchas piezas de colores → una geometría con colores de vértice (1 draw call)
class PB {
  constructor() { this.l = []; }
  add(g, col, p, r, s) { this.l.push({ g: nonIdx(g), c: new THREE.Color(col), m: mtx(p, r, s) }); return this; }
  get empty() { return !this.l.length; }
  geometry() {
    let n = 0; for (const it of this.l) n += it.g.attributes.position.count;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3);
    let o = 0; const v = new THREE.Vector3();
    for (const it of this.l) {
      const pa = it.g.attributes.position, na = it.g.attributes.normal, cnt = pa.count;
      _nm.getNormalMatrix(it.m); const flip = it.m.determinant() < 0;
      for (let i = 0; i < cnt; i++) {
        const j = flip ? i - (i % 3) + [0, 2, 1][i % 3] : i, k = (o + i) * 3;
        v.fromBufferAttribute(pa, j).applyMatrix4(it.m); P[k] = v.x; P[k + 1] = v.y; P[k + 2] = v.z;
        v.fromBufferAttribute(na, j).applyMatrix3(_nm).normalize(); N[k] = v.x; N[k + 1] = v.y; N[k + 2] = v.z;
        C[k] = it.c.r; C[k + 1] = it.c.g; C[k + 2] = it.c.b;
      }
      o += cnt;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.computeBoundingSphere();
    return track(g);
  }
  mesh(mat) { return new THREE.Mesh(this.geometry(), mat); }
}

// ───────────────────────── materiales ─────────────────────────
function makeMats() {
  const grad = track(new THREE.DataTexture(new Uint8Array([118, 118, 118, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1));
  grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
  const S = 64, d = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (x + .5) / S * 2 - 1, dy = (y + .5) / S * 2 - 1, r = Math.min(1, Math.hypot(dx, dy)), i = (y * S + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * Math.pow(1 - r, 1.6));
  }
  const blob = track(new THREE.DataTexture(d, S, S)); blob.magFilter = blob.minFilter = THREE.LinearFilter; blob.needsUpdate = true;
  const toon = o => track(new THREE.MeshToonMaterial(Object.assign({ gradientMap: grad }, o)));
  const M = {
    grad, blob, toon,
    vc: toon({ vertexColors: true }),
    vc2: toon({ vertexColors: true, side: THREE.DoubleSide }),
    glow: track(new THREE.MeshBasicMaterial({ vertexColors: true })),
    path: toon({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }),
    shadow: track(new THREE.MeshBasicMaterial({ map: blob, color: '#3b2a55', transparent: true, opacity: .3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })),
    white: toon({ color: '#ffffff' }),
    puff: toon({ color: '#ffffff' }),
    spark: track(new THREE.MeshBasicMaterial({ color: '#ffffff' })),
    bird: track(new THREE.MeshBasicMaterial({ color: '#4a4560', side: THREE.DoubleSide })),
  };
  return M;
}

// ───────────────────────── mundo ─────────────────────────
let WORLD = null;
function getWorld(menus) {
  const key = menus.join(',');
  if (WORLD && WORLD.key === key) return WORLD;
  if (WORLD) disposeWorld(WORLD);
  WORLD = buildWorld(menus); WORLD.key = key;
  return WORLD;
}
function disposeWorld(W) {
  for (const o of W.track) { try { o.dispose(); } catch (e) { } }
  W.track.length = 0; W.scene = null;
}

function buildWorld(menusIn) {
  const t0 = (typeof performance !== 'undefined' ? performance : Date).now();
  const menus = (menusIn && menusIn.length ? menusIn : DEF_ORDER).slice(0, NREC);
  while (menus.length < NREC) menus.push(DEF_ORDER[menus.length % DEF_ORDER.length]);
  TRACK = [];
  const W = { menus, track: TRACK, anims: [], emitters: [], sparkQ: [], places: [] };
  const rnd = rngOf(hashStr(menus.join('|')) || 1);
  const R = (a, b) => a + (b - a) * rnd();
  const pick = a => a[Math.floor(rnd() * a.length)];
  protos();
  const M = W.M = makeMats();
  const scene = W.scene = new THREE.Scene();
  scene.background = new THREE.Color('#a9dcf2');

  // luces: hemisférica cálida + direccional (sin mapas de sombra)
  scene.add(new THREE.HemisphereLight('#fff3df', '#c4b3e6', 1.55));
  const sun = new THREE.DirectionalLight('#fff6e8', 1.95); sun.position.set(-4, 9, 6); scene.add(sun);

  // ── camino ──
  const ph = [R(0, TAU), R(0, TAU), R(0, TAU), R(0, TAU), R(0, TAU), R(0, TAU), R(0, TAU), R(0, TAU)];
  const NCP = Math.ceil((NREC * 10 + 2 * PAD) / XSTEP) + 1;
  const cps = [];
  for (let i = 0; i <= NCP; i++) cps.push(new THREE.Vector3(i * XSTEP - 2, 0, 2.5 * Math.sin(i * .95 + ph[0]) + (rnd() - .5) * 1.6));
  cps[0].z *= .4; cps[NCP].z *= .4;
  const curve = new THREE.CatmullRomCurve3(cps, false, 'centripetal');
  curve.arcLengthDivisions = 2400;
  const L = curve.getLength();
  const NS = 1600, SP = curve.getSpacedPoints(NS);
  const spx = new Float32Array(NS + 1), spz = new Float32Array(NS + 1);
  for (let i = 0; i <= NS; i++) { spx[i] = SP[i].x; spz[i] = SP[i].z; }
  const pathZ = x => {   // z del camino en x (x monótona)
    if (x <= spx[0]) return spz[0]; if (x >= spx[NS]) return spz[NS];
    let lo = 0, hi = NS; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (spx[m] <= x) lo = m; else hi = m; }
    return lerp(spz[lo], spz[hi], (x - spx[lo]) / (spx[hi] - spx[lo] || 1));
  };
  const at = s => curve.getPointAt(clamp(s / L, 0, 1));
  const tanAt = s => { const t = curve.getTangentAt(clamp(s / L, 0, 1)); t.y = 0; return t.normalize(); };
  const Lr = (L - 2 * PAD) / NREC;
  const nodeS = [];
  for (let k = 0; k < NREC; k++) for (let j = 0; j < 3; j++) nodeS.push(PAD + (k + .5) * Lr + (j - 1) * SPC);
  Object.assign(W, { curve, L, Lr, nodeS, at, tanAt, pathZ });

  // ── lugares (posición) ──
  const placeInfo = [];
  for (let k = 0; k < NREC; k++) {
    // el lugar va siempre detrás del camino (-z = arriba en pantalla), lejos de cualquier tramo del camino
    const sc = PAD + (k + .5) * Lr, p = at(sc), t = tanAt(sc), n = new THREE.Vector3(0, 0, -1);
    const want = PLACE_D + (menus[k] === 'sur' ? .5 : 0);
    let d = want, c;
    for (let tries = 0; tries < 12; tries++) {
      c = p.clone().addScaledVector(n, d); c.x += .4;
      let md = 1e9; for (let i = 0; i <= NS; i += 2) { const dx = spx[i] - c.x; if (Math.abs(dx) > 9) continue; md = Math.min(md, Math.hypot(dx, spz[i] - c.z)); }
      if (md >= want - .2) break; d += .4;
    }
    placeInfo.push({ k, id: menus[k], c, t, n, sc });
  }
  // agua
  const waters = [];
  for (const P of placeInfo) {
    const B = bi(P.id);
    if (P.id === 'costa') waters.push({ c: P.c.clone().addScaledVector(P.n, 5.4).addScaledVector(P.t, .6), r: 4.0, col: B.w, deep: '#2f9fd0' });
    if (P.id === 'sur') waters.push({ c: P.c.clone().addScaledVector(P.n, .15), r: 2.1, col: B.w, deep: '#477fa6' });
    if (P.id === 'japon') waters.push({ c: P.c.clone().addScaledVector(P.t, -2.5).addScaledVector(P.n, .5), r: 1.0, col: B.w, deep: '#45aebf' });
  }
  W.waters = waters;

  // ── altura del terreno ──
  const baseH = (x, z) => .16 * Math.sin(x * .19 + ph[1]) + .1 * Math.sin(x * .41 + z * .33 + ph[2]) + .07 * Math.sin(z * .5 + ph[3]);
  const hfun = (x, z) => {
    const d = Math.abs(z - pathZ(x));
    let far = smooth(2.0, 6.5, d);
    for (const P of placeInfo) { const dd = Math.hypot(x - P.c.x, z - P.c.z); if (dd < 5.2) far = Math.min(far, smooth(3.2, 5.2, dd)); }
    const hill = Math.max(0, .55 + .75 * Math.sin(x * .23 + ph[4]) * Math.cos(z * .29 + ph[5]) + .45 * Math.sin(x * .09 - z * .17 + ph[6])) * 1.25;
    let h = baseH(x, z) + hill * far;
    for (const w of waters) { const dd = Math.hypot(x - w.c.x, z - w.c.z); if (dd < w.r * 1.35) h = lerp(h, -.7, 1 - smooth(w.r * .75, w.r * 1.3, dd)); }
    return h;
  };
  const placeX = placeInfo.map(P => P.c.x);
  const biomeAt = x => {   // {a, b, t}: mezcla entre los lugares vecinos según x
    if (x <= placeX[0]) return { a: 0, b: 0, t: 0 };
    if (x >= placeX[NREC - 1]) return { a: NREC - 1, b: NREC - 1, t: 0 };
    let k = 0; while (k < NREC - 2 && x >= placeX[k + 1]) k++;
    return { a: k, b: k + 1, t: smooth(.3, .7, (x - placeX[k]) / (placeX[k + 1] - placeX[k])) };
  };
  const colG = menus.map(id => new THREE.Color(bi(id).g)), colP = menus.map(id => new THREE.Color(bi(id).p));
  const blendCol = (arr, x, out) => { const b = biomeAt(x); return out.copy(arr[b.a]).lerp(arr[b.b], b.t); };

  // ── terreno (rejilla indexada, normales suaves) ──
  const CELL = 1.25, gx0 = -42, gx1 = spx[NS] + 42, gz0 = -24, gz1 = 17;
  const nx = Math.ceil((gx1 - gx0) / CELL), nz = Math.ceil((gz1 - gz0) / CELL);
  const gh = new Float32Array((nx + 1) * (nz + 1));
  const tp = new Float32Array((nx + 1) * (nz + 1) * 3), tc = new Float32Array((nx + 1) * (nz + 1) * 3);
  const sand = new THREE.Color('#f2e1a8'), tmp = new THREE.Color(), tmp2 = new THREE.Color();
  for (let iz = 0; iz <= nz; iz++) for (let ix = 0; ix <= nx; ix++) {
    const x = gx0 + ix * CELL, z = gz0 + iz * CELL, i = iz * (nx + 1) + ix, h = hfun(x, z);
    gh[i] = h; tp[i * 3] = x; tp[i * 3 + 1] = h; tp[i * 3 + 2] = z;
    blendCol(colG, x + 2.5 * Math.sin(z * .35 + ph[7]), tmp);
    tmp.multiplyScalar(.94 + .1 * rnd());
    if (h > .7) tmp.lerp(tmp2.setRGB(1, 1, 1), Math.min(.22, (h - .7) * .2));
    for (const w of waters) { const dd = Math.hypot(x - w.c.x, z - w.c.z); if (dd < w.r * 1.6) tmp.lerp(sand, (1 - smooth(w.r * 1.05, w.r * 1.6, dd)) * .85); }
    tc[i * 3] = tmp.r; tc[i * 3 + 1] = tmp.g; tc[i * 3 + 2] = tmp.b;
  }
  const idx = new Uint32Array(nx * nz * 6); let ii = 0;
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    const a = iz * (nx + 1) + ix, b = a + (nx + 1), c = b + 1, d = a + 1;
    idx[ii++] = a; idx[ii++] = b; idx[ii++] = d; idx[ii++] = b; idx[ii++] = c; idx[ii++] = d;
  }
  const tg = track(new THREE.BufferGeometry());
  tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('color', new THREE.BufferAttribute(tc, 3));
  tg.setIndex(new THREE.BufferAttribute(idx, 1)); tg.computeVertexNormals(); tg.computeBoundingSphere();
  scene.add(new THREE.Mesh(tg, M.vc));
  // altura exacta sobre la triangulación
  const groundY = (x, z) => {
    const fx = clamp((x - gx0) / CELL, 0, nx - 1e-4), fz = clamp((z - gz0) / CELL, 0, nz - 1e-4);
    const ix = Math.floor(fx), iz = Math.floor(fz), u = fx - ix, v = fz - iz;
    const a = gh[iz * (nx + 1) + ix], b = gh[(iz + 1) * (nx + 1) + ix], c = gh[(iz + 1) * (nx + 1) + ix + 1], d = gh[iz * (nx + 1) + ix + 1];
    return u + v <= 1 ? a + u * (d - a) + v * (b - a) : c + (1 - u) * (b - c) + (1 - v) * (d - c);
  };
  W.groundY = groundY;

  // ── agua ──
  for (const w of waters) {
    const g = track(new THREE.CircleGeometry(w.r * 1.34, 40, 0, TAU).rotateX(-Math.PI / 2));
    const pos = g.attributes.position, col = new Float32Array(pos.count * 3), c1 = new THREE.Color(w.deep), c2 = new THREE.Color(w.col).lerp(new THREE.Color('#ffffff'), .15);
    for (let i = 0; i < pos.count; i++) { const r = Math.hypot(pos.getX(i), pos.getZ(i)) / (w.r * 1.34); tmp.copy(c1).lerp(c2, smooth(.1, .85, r)); col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, M.vc); m.position.set(w.c.x, WATER_Y, w.c.z); scene.add(m);
    const base = Float32Array.from(pos.array);
    w.mesh = m;
    W.anims.push({ x: w.c.x, f: t => {
      for (let i = 0; i < pos.count; i++) { const x = base[i * 3], z = base[i * 3 + 2]; pos.array[i * 3 + 1] = .035 * Math.sin(x * 1.7 + t * 2.1) * Math.cos(z * 1.3 - t * 1.6); }
      pos.needsUpdate = true;
      if (rnd() < .06) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * w.r * .9; W.sparkQ.push({ kind: 'glint', p: new THREE.Vector3(w.c.x + Math.cos(a) * r, WATER_Y + .06, w.c.z + Math.sin(a) * r) }); }
    } });
  }

  // ── cinta del camino (bordes más oscuros) ──
  {
    const step = .3, rows = Math.ceil(L / step) + 1, P = new Float32Array(rows * 4 * 3), C = new Float32Array(rows * 4 * 3), I = [];
    const offs = [-.8, -.6, .6, .8], cP = new THREE.Color();
    for (let r = 0; r < rows; r++) {
      const s = Math.min(L, r * step), p = at(s), t = tanAt(s), taper = smooth(0, 1.2, s) * smooth(0, 1.2, L - s);
      blendCol(colP, p.x, cP);
      for (let k = 0; k < 4; k++) {
        const o = offs[k] * (.35 + .65 * taper), x = p.x + t.z * o, z = p.z - t.x * o, i = (r * 4 + k) * 3, edge = k === 0 || k === 3;
        P[i] = x; P[i + 1] = groundY(x, z) + (edge ? .03 : .05); P[i + 2] = z;
        tmp.copy(cP).multiplyScalar(edge ? .8 : 1); C[i] = tmp.r; C[i + 1] = tmp.g; C[i + 2] = tmp.b;
      }
      if (r) for (let k = 0; k < 3; k++) { const a = (r - 1) * 4 + k, b = r * 4 + k; I.push(a, a + 1, b, a + 1, b + 1, b); }
    }
    // perpendicular: (t.z, -t.x) apunta a -z (detrás); offs negativos quedan delante
    const g = track(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, M.path));
  }

  // ── nodos (discos) ──
  {
    const b = new PB();
    b.add(G.cyl, '#ffffff', [0, .1, 0], 0, [1.1, .14, 1.1]);
    b.add(G.cyl, '#c9bfae', [0, .04, 0], 0, [1.26, .08, 1.26]);
    b.add(G.cyl, '#f6efe2', [0, .175, 0], 0, [.7, .012, .7]);
    const im = new THREE.InstancedMesh(b.geometry(), M.vc, NLV);
    W.nodePos = nodeS.map(s => { const p = at(s); p.y = groundY(p.x, p.z); return p; });
    W.nodeIM = im; W.nodeTop = .17;
    for (let i = 0; i < NLV; i++) { im.setMatrixAt(i, _m.makeTranslation(W.nodePos[i])); im.setColorAt(i, tmp.set('#efe6d6')); }
    im.frustumCulled = false; scene.add(im);
    const ring = new THREE.Mesh(track(new THREE.TorusGeometry(.78, .07, 8, 32).rotateX(Math.PI / 2)), track(new THREE.MeshBasicMaterial({ color: '#fff7c2', transparent: true, opacity: .9, depthWrite: false })));
    W.ring = ring; scene.add(ring);
  }
  // ── puntitos del camino ──
  {
    const ds = []; for (let s = .9; s < L - .9; s += .62) { let near = false; for (const sn of nodeS) if (Math.abs(s - sn) < .9) { near = true; break; } if (!near) ds.push(s); }
    const b = new PB(); b.add(G.cyl8, '#ffffff', [0, .02, 0], 0, [.2, .04, .2]);
    const im = new THREE.InstancedMesh(b.geometry(), M.vc, ds.length);
    ds.forEach((s, i) => { const p = at(s); p.y = groundY(p.x, p.z) + .045; im.setMatrixAt(i, _m.makeTranslation(p)); im.setColorAt(i, tmp.set('#fffaf0')); });
    im.frustumCulled = false; scene.add(im); W.dotIM = im; W.dotS = ds;
  }

  // ── sombras suaves (instanciadas) ──
  const shadows = [];
  const addShadow = (x, z, sx, sz, op = 1) => shadows.push([x, z, sx, sz * op]);

  // ── lugares ──
  const ctxFor = (g) => ({ b: new PB(), gl: new PB(), g, A: [], E: [], W, M, R, rnd });
  const finishPlace = (c, pos, rotY, scale) => {
    if (!c.b.empty) c.g.add(c.b.mesh(M.vc));
    if (!c.gl.empty) c.g.add(c.gl.mesh(M.glow));
    c.g.position.copy(pos); c.g.rotation.y = rotY; c.g.scale.setScalar(scale);
    c.g.updateMatrixWorld(true);
    for (const e of c.E) { const wp = c.g.localToWorld(new THREE.Vector3(...e.p)); W.emitters.push(Object.assign({}, e, { wp })); }
    scene.add(c.g);
  };
  for (const P of placeInfo) {
    const g = new THREE.Group(), c = ctxFor(g);
    (PLACES[P.id] || PLACES.fonda)(c);
    const y = P.id === 'sur' ? Math.max(baseH(P.c.x, P.c.z), .05) : groundY(P.c.x, P.c.z);
    const pos = new THREE.Vector3(P.c.x, y, P.c.z);
    finishPlace(c, pos, -.3, PSCALE);
    P.g = g; P.A = c.A; P.pos = pos; P.y = y;
    if (P.id !== 'sur') addShadow(P.c.x, P.c.z, 4.8, 3.8);
    W.places.push(P);
  }
  // inicio y meta
  {
    const s0 = .6, p0 = at(s0), t0 = tanAt(s0), g = new THREE.Group(), c = ctxFor(g);
    PLACES._start(c);
    const pos = p0.clone().addScaledVector(new THREE.Vector3(t0.z, 0, -t0.x), 1.4); pos.y = groundY(pos.x, pos.z);
    finishPlace(c, pos, -.3, PSCALE); W.anims.push({ x: pos.x, f: t => c.A.forEach(f => f(t)) });
    const s1 = Math.min(L - .5, nodeS[NLV - 1] + 4.2), p1 = at(s1), g2 = new THREE.Group(), c2 = ctxFor(g2);
    PLACES._end(c2);
    const pos2 = p1.clone(); pos2.x += .9; pos2.y = groundY(pos2.x, pos2.z);
    finishPlace(c2, pos2, -.3, PSCALE); W.anims.push({ x: pos2.x, f: t => c2.A.forEach(f => f(t)) });
    addShadow(pos2.x, pos2.z, 2.2, 2.2);
    W.startPos = pos; W.endPos = pos2;
  }

  // ── decoración: árboles, arbustos, rocas ──
  const trunks = [], balls = [], cones = [], crystals = [], rocks = [];
  const nearPlace = (x, z) => { for (const P of placeInfo) if (Math.hypot(x - P.c.x, z - P.c.z) < 3.4) return true; return Math.hypot(x - W.startPos.x, z - W.startPos.z) < 1.6 || Math.hypot(x - W.endPos.x, z - W.endPos.z) < 2.2; };
  const inWater = (x, z, m = 1.3) => { for (const w of waters) if (Math.hypot(x - w.c.x, z - w.c.z) < w.r * m) return true; return false; };
  /* equipos modestos (celulares de gama baja): menos árboles, misma composición */
  const LOW = typeof navigator !== 'undefined' && ((navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3);
  const DC = LOW ? 1.8 : 1.45;
  for (let x = gx0 + 2; x < gx1 - 2; x += DC) for (let z = -17; z < 12; z += DC) {
    const px = x + R(-.6, .6), pz = z + R(-.6, .6), d = pz - pathZ(px), ad = Math.abs(d);
    if (ad < 1.55 || nearPlace(px, pz) || inWater(px, pz)) continue;
    const b = biomeAt(px), id = menus[rnd() < b.t ? b.b : b.a], B = bi(id);
    const front = d > 0, y = groundY(px, pz), roll = rnd();
    const dens = B.d * (front ? (ad > 5 ? .7 : 0) : (ad < 2.4 ? .3 : 1));
    if (roll < dens) {           // árbol
      const s = R(.8, 1.25), kind = B.k, cc = pick(B.tc), ph = R(0, TAU);
      if (kind === 'round' || kind === 'candy') {
        const th = (kind === 'candy' ? .7 : .55) * s;
        trunks.push({ x: px, y, z: pz, sx: .16 * s, sy: th, sz: .16 * s, c: kind === 'candy' ? '#fff6f0' : '#8a5a3a', oy: th / 2 });
        const r = R(.62, .8) * s;
        balls.push({ x: px, y: y + th + r * .7, z: pz, sx: r * 1.6, sy: r * 1.45, sz: r * 1.6, c: cc, ph, h: th + r });
        if (rnd() < .45 && kind === 'round') balls.push({ x: px + R(-.25, .25), y: y + th + r * 1.35, z: pz + R(-.25, .25), sx: r, sy: r * .9, sz: r, c: cc, ph, h: th + r * 1.6 });
        addShadow(px, pz, r * 2.4, r * 2);
      } else if (kind === 'pine') {
        trunks.push({ x: px, y, z: pz, sx: .17 * s, sy: .35 * s, sz: .17 * s, c: '#7a4b2a', oy: .175 * s });
        cones.push({ x: px, y: y + .35 * s + .8 * s, z: pz, sx: 1.25 * s, sy: 1.6 * s, sz: 1.25 * s, c: cc, ph, h: 1.9 * s });
        cones.push({ x: px, y: y + .35 * s + 1.45 * s, z: pz, sx: .9 * s, sy: 1.1 * s, sz: .9 * s, c: id === 'pascua' ? '#e9f4f0' : cc, ph, h: 2.3 * s });
        addShadow(px, pz, 1.8 * s, 1.5 * s);
      } else if (kind === 'palm') {
        const th = 1.15 * s, lean = R(-.25, .25);
        trunks.push({ x: px, y, z: pz, sx: .14 * s, sy: th, sz: .14 * s, c: '#b98a55', oy: th / 2, rz: lean });
        balls.push({ x: px - Math.sin(lean) * th, y: y + th * Math.cos(lean) + .1, z: pz, sx: 1.5 * s, sy: .38 * s, sz: 1.5 * s, c: cc, ph, h: th });
        addShadow(px, pz, 1.6 * s, 1.3 * s);
      } else if (kind === 'dead') {
        const th = .9 * s;
        trunks.push({ x: px, y, z: pz, sx: .13 * s, sy: th, sz: .13 * s, c: '#3f3550', oy: th / 2, rz: R(-.2, .2) });
        balls.push({ x: px, y: y + th + .15, z: pz, sx: .7 * s, sy: .55 * s, sz: .7 * s, c: cc, ph, h: th });
        addShadow(px, pz, 1.2 * s, 1);
      } else if (kind === 'crystal') {
        for (let q = 0; q < 3; q++) { const h = R(.5, 1.1) * s; crystals.push({ x: px + R(-.3, .3), y: y + h * .45, z: pz + R(-.3, .3), sx: .3 * s, sy: h, sz: .3 * s, c: pick(B.tc), rx: R(-.3, .3), rz: R(-.3, .3) }); }
        addShadow(px, pz, 1.2, 1);
      } else {   // rock
        const r = R(.5, 1.0) * s; rocks.push({ x: px, y: y + r * .25, z: pz, sx: r * 1.3, sy: r, sz: r * 1.1, c: B.r || '#b8b0a6', ry: R(0, TAU) });
        addShadow(px, pz, r * 1.6, r * 1.3);
      }
    } else if (roll < dens + .14) {   // arbusto
      const r = R(.35, .55);
      const cc = B.k === 'rock' ? '#5a2f2a' : B.k === 'crystal' ? '#6f62b8' : B.k === 'dead' ? '#4b4466' : pick(B.tc);
      balls.push({ x: px, y: y + r * .35, z: pz, sx: r * 1.5, sy: r * 1.1, sz: r * 1.5, c: cc, ph: R(0, TAU), h: r, bush: true });
    } else if (roll < dens + .2) {   // roca
      const r = R(.25, .5); rocks.push({ x: px, y: y + r * .2, z: pz, sx: r * 1.3, sy: r * .8, sz: r * 1.1, c: B.r || '#b8b0a6', ry: R(0, TAU) });
    }
  }
  /* en trozos a lo largo del camino: así la cámara solo dibuja los árboles que están en pantalla */
  const CH = 22;
  const mkIM = (geo, mat, arr, opt = {}) => {
    if (!arr.length) return null;
    arr.sort((a, b) => a.x - b.x); track(geo);
    const parts = []; let i0 = 0;
    while (i0 < arr.length) { if (opt.single) { parts.push([0, arr.length]); break; } const x0 = arr[i0].x; let i1 = i0; while (i1 < arr.length && arr[i1].x < x0 + CH) i1++; parts.push([i0, i1]); i0 = i1; }
    const ims = parts.map(([a, b]) => {
      const im = new THREE.InstancedMesh(geo, mat, b - a);
      for (let i = a; i < b; i++) { const o = arr[i];
        _e.set(o.rx || 0, o.ry || 0, o.rz || 0); _q.setFromEuler(_e);
        im.setMatrixAt(i - a, _m.compose(_v.set(o.x, o.y + (o.oy || 0), o.z), _q, _s.set(o.sx, o.sy, o.sz)));
        im.setColorAt(i - a, tmp.set(o.c)); }
      im.userData.i0 = a; im.computeBoundingSphere(); scene.add(im); return im;
    });
    return ims.length === 1 ? ims[0] : { chunks: ims };
  };
  const trunkGeo = new THREE.CylinderGeometry(.42, .5, 1, 7);
  mkIM(trunkGeo, track(M.toon({})), trunks);
  W.ballIM = mkIM(new THREE.IcosahedronGeometry(.5, 1), track(M.toon({})), balls); W.balls = balls;
  W.coneIM = mkIM(new THREE.ConeGeometry(.5, 1, 8), track(M.toon({})), cones); W.cones = cones;
  mkIM(new THREE.ConeGeometry(.5, 1, 5), track(new THREE.MeshBasicMaterial({ color: '#ffffff' })), crystals);
  mkIM(new THREE.DodecahedronGeometry(.5, 0), track(M.toon({})), rocks);
  W.counts = { trees: trunks.length, balls: balls.length, cones: cones.length, crystals: crystals.length, rocks: rocks.length };

  // nubes
  {
    const cl = [];
    for (let x = gx0 + 10; x < gx1 - 10; x += R(8, 13)) {
      const cz = R(-11, -5.5), cy = R(2.8, 3.8), n = 3 + Math.floor(rnd() * 2), ph = R(0, TAU);
      for (let i = 0; i < n; i++) { const r = R(.55, .9) * (i === 1 ? 1.3 : 1); cl.push({ x: x + (i - (n - 1) / 2) * .75, y: cy + (i === 1 ? .2 : 0), z: cz + R(-.2, .2), sx: r * 1.4, sy: r, sz: r, c: '#ffffff', ph }); }
    }
    W.clouds = cl; W.cloudIM = mkIM(new THREE.IcosahedronGeometry(.5, 1), track(M.toon({ emissive: '#ffffff', emissiveIntensity: .25 })), cl, { single: true });
    if (W.cloudIM) W.cloudIM.frustumCulled = false;
  }
  // sombras
  {
    const im = new THREE.InstancedMesh(track(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), M.shadow, shadows.length);
    shadows.forEach(([x, z, sx, sz], i) => { _q.identity(); im.setMatrixAt(i, _m.compose(_v.set(x, groundY(x, z) + .06, z), _q, _s.set(sx, 1, sz))); });
    im.frustumCulled = false; im.renderOrder = 1; scene.add(im);
  }
  // pájaros
  {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -.32, .1, -.1, -.1, 0, .08, 0, 0, 0, .1, 0, .08, .32, .1, -.1], 3));
    const im = new THREE.InstancedMesh(track(g), M.bird, 5); im.frustumCulled = false; scene.add(im);
    W.birdIM = im; W.birds = [0, 1, 2, 3, 4].map(i => ({ ph: R(0, TAU), r: R(1.2, 2.4), h: R(2.6, 3.6), sp: R(.35, .6) * (i % 2 ? 1 : -1), ox: R(-3, 3), oz: R(-5, -2) }));
  }
  // humo / polvo (pool) y chispas (pool)
  {
    const PN = 110, im = new THREE.InstancedMesh(track(new THREE.IcosahedronGeometry(.5, 0)), M.puff, PN);   /* polvo: 20 caras bastan */
    im.frustumCulled = false; for (let i = 0; i < PN; i++) { im.setMatrixAt(i, _m.makeScale(0, 0, 0)); im.setColorAt(i, tmp.set('#ffffff')); }
    scene.add(im); W.puffIM = im; W.puffN = PN;
    let slot = 0; for (const e of W.emitters) { e.slot = slot; slot += 6; } W.dustSlot0 = slot; W.dust = [];
    const SN = 90, sm = new THREE.InstancedMesh(track(new THREE.OctahedronGeometry(.5, 0)), M.spark, SN);
    sm.frustumCulled = false; for (let i = 0; i < SN; i++) { sm.setMatrixAt(i, _m.makeScale(0, 0, 0)); sm.setColorAt(i, tmp.set('#ffffff')); }
    scene.add(sm); W.sparkIM = sm; W.sparks = Array.from({ length: SN }, () => ({ on: false }));
  }

  // pudú
  W.pud = buildPudu(W);
  scene.add(W.pud.root, W.pud.shadow);

  W.buildMs = (typeof performance !== 'undefined' ? performance : Date).now() - t0;
  TRACK = null;
  return W;
}

// ───────────────────────── piezas animadas comunes ─────────────────────────
function flagMesh(c, rects, w = .75, h = .5) {
  // rects: [x0, y0, x1, y1, color] en coords 0..1 (y hacia abajo desde el asta)
  const v = [], col = [], cc = new THREE.Color(), COL = 8;
  for (const [x0, y0, x1, y1, color] of rects) {
    cc.set(color);
    const n = Math.max(1, Math.round((x1 - x0) * COL));
    for (let i = 0; i < n; i++) {
      const a = lerp(x0, x1, i / n) * w, b = lerp(x0, x1, (i + 1) / n) * w, ya = -y0 * h, yb = -y1 * h;
      v.push(a, ya, 0, a, yb, 0, b, ya, 0, a, yb, 0, b, yb, 0, b, ya, 0);
      for (let k = 0; k < 6; k++) col.push(cc.r, cc.g, cc.b);
    }
  }
  const g = track(new THREE.BufferGeometry());
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, c.M.vc2); m.userData.base = Float32Array.from(v); m.userData.w = w;
  return m;
}
function waveFlag(m, t, amp = .07) {
  const p = m.geometry.attributes.position, b = m.userData.base, w = m.userData.w;
  for (let i = 0; i < p.count; i++) { const x = b[i * 3]; p.array[i * 3 + 2] = Math.sin(x * 9 - t * 7) * amp * (x / w); p.array[i * 3 + 1] = b[i * 3 + 1] - Math.sin(x * 6 - t * 5) * .015 * (x / w); }
  p.needsUpdate = true;
}
function subMesh(c, fill, mat) { const b = new PB(); fill(b); return new THREE.Mesh(b.geometry(), mat || c.M.vc); }

// ───────────────────────── lugares ─────────────────────────
// Unidades locales (escala ×1.3 al colocarlos). Frente hacia +z, suelo en y=0, huella ~radio 1.4.
const PLACES = {
  fonda(c) {
    const B = (...a) => c.b.add(...a);
    B(G.box, '#c99a62', [0, .05, 0], 0, [2.3, .1, 1.7]);
    for (const [x, z] of [[-.95, -.65], [.95, -.65], [-.95, .65], [.95, .65]]) B(G.cyl8, '#8a5a34', [x, .8, z], 0, [.14, 1.5, .14]);
    B(G.pyr, '#93b84a', [0, 1.5, 0], 0, [2.6, .75, 2.0]);
    B(G.pyr, '#b3d35c', [0, 1.72, 0], 0, [1.9, .6, 1.45]);
    B(G.box, '#b07a45', [0, .38, .45], 0, [1.3, .56, .34]); B(G.box, '#e9c48e', [0, .69, .45], 0, [1.42, .07, .44]);
    B(G.sph, '#d9824a', [-.35, .84, .45], 0, [.2, .26, .2]); B(G.sph, '#ffffff', [.3, .8, .45], 0, .17);
    B(G.cyl8, '#eeeeee', [1.45, 1.15, .2], 0, [.07, 2.3, .07]); B(G.sph, '#ffd34a', [1.45, 2.33, .2], 0, .12);
    // guirnalda de banderines
    const v = [], col = [], cc = new THREE.Color(), CS = ['#e8423a', '#ffffff', '#2f5fd0'];
    for (let i = 0; i < 7; i++) {
      const xa = -.95 + i * 1.9 / 7 + .02, xb = xa + 1.9 / 7 - .04, sag = k => -.1 * Math.sin(Math.PI * clamp((k + .95) / 1.9, 0, 1));
      v.push(xa, sag(xa), 0, (xa + xb) / 2, sag((xa + xb) / 2) - .24, 0, xb, sag(xb), 0); cc.set(CS[i % 3]); for (let k = 0; k < 3; k++) col.push(cc.r, cc.g, cc.b);
    }
    const g = track(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const bunt = new THREE.Mesh(g, c.M.vc2); bunt.position.set(0, 1.45, .7); c.g.add(bunt);
    const f = flagMesh(c, [[0, 0, 1 / 3, .5, '#2f5fd0'], [1 / 3, 0, 1, .5, '#ffffff'], [0, .5, 1, 1, '#e8423a']]); f.position.set(1.49, 2.28, .2); c.g.add(f);
    const st = subMesh(c, b => b.add(G.star, '#ffffff', [.125, -.125, .012], 0, .14)); st.position.copy(f.position); c.g.add(st);
    c.A.push(t => { bunt.rotation.x = Math.sin(t * 2.6) * .16; waveFlag(f, t); st.position.z = f.position.z + Math.sin(.09 * 9 - t * 7) * .07 * (.09 / .75); });
  },
  once(c) {
    const B = (...a) => c.b.add(...a), L = (...a) => c.gl.add(...a);
    B(G.box, '#f7b9cc', [0, .55, 0], 0, [1.6, 1.1, 1.3]);
    B(G.pyr, '#e5739a', [0, 1.1, 0], 0, [2.0, .9, 1.7]);
    B(G.box, '#ffffff', [0, 1.06, 0], 0, [1.66, .08, 1.36]);
    B(G.box, '#b5707f', [0, .27, .66], 0, [.4, .54, .04]); B(G.arch, '#b5707f', [0, .54, .66], 0, [.4, .4, .04]);
    for (const x of [-.5, .5]) { L(G.cyl, '#fff2b0', [x, .68, .66], [Math.PI / 2, 0, 0], [.34, .03, .34]); B(G.tor, '#ffffff', [x, .68, .67], 0, [.36, .36, .3]); B(G.sph, '#ff8fb0', [x - .1, .4, .7], 0, .14); B(G.sph, '#ffd1e0', [x + .08, .41, .7], 0, .13); }
    B(G.cyl8, '#8a5a34', [1.15, .8, .6], 0, [.08, 1.6, .08]);
    const tp = new THREE.Group(); tp.position.set(1.15, 1.78, .6); c.g.add(tp);
    tp.add(subMesh(c, b => {
      b.add(G.sph, '#7fd6c2', [0, 0, 0], 0, [.52, .42, .52]); b.add(G.hemi, '#7fd6c2', [0, .16, 0], 0, [.3, .2, .3]); b.add(G.sph, '#ff8fb0', [0, .26, 0], 0, .1);
      b.add(G.cone, '#7fd6c2', [.3, .06, 0], [0, 0, -1.0], [.1, .3, .1]); b.add(G.tor, '#7fd6c2', [-.27, .02, 0], 0, [.3, .3, .5]);
      b.add(G.cyl, '#ffffff', [0, -.02, 0], 0, [.54, .06, .54]);
    }));
    c.E.push({ p: [1.15 + .42, 1.92, .6], col: '#ffffff', size: .22, rise: .9, rate: .9, drift: [.25, 0, 0] });
    c.A.push(t => { tp.rotation.z = Math.sin(t * 1.8) * .12; tp.position.y = 1.78 + Math.sin(t * 3.6) * .02; });
  },
  parrilla(c) {
    const B = (...a) => c.b.add(...a), L = (...a) => c.gl.add(...a);
    B(G.box, '#b3774a', [0, .55, -.5], 0, [1.8, 1.1, .22]);
    for (const x of [-.8, .8]) B(G.box, '#a66a40', [x, .55, -.05], 0, [.2, 1.1, 1.1]);
    B(G.box, '#d9b38a', [0, .03, -.05], 0, [1.8, .06, 1.1]);
    B(G.roof, '#d4573f', [0, 1.08, -.05], 0, [2.2, .7, 1.6]);
    B(G.box, '#9a9aa3', [.55, 1.45, -.4], 0, [.3, .8, .3]); B(G.box, '#6f6f78', [.55, 1.87, -.4], 0, [.36, .06, .36]);
    B(G.box, '#3b3b44', [0, .55, .7], 0, [1.0, .28, .5]);
    for (const [x, z] of [[-.4, .5], [.4, .5], [-.4, .9], [.4, .9]]) B(G.cyl8, '#3b3b44', [x, .2, z], 0, [.06, .4, .06]);
    L(G.box, '#ff8a3a', [0, .7, .7], 0, [.9, .03, .42]);
    for (const x of [-.25, 0, .25]) B(G.sph, '#c0583a', [x, .76, .7], [0, 0, Math.PI / 2], [.12, .32, .12]);
    B(G.box, '#e8c48e', [-.45, .45, -.2], 0, [.5, .9, .4]); B(G.sph, '#ffcf5a', [-.45, .97, -.2], 0, .18);
    c.E.push({ p: [.55, 1.95, -.4], col: '#d8d8dc', size: .3, rise: 1.4, rate: .7, drift: [.2, 0, -.1] });
    c.E.push({ p: [0, .8, .7], col: '#ffffff', size: .2, rise: .8, rate: 1.1, drift: [.1, 0, 0] });
  },
  campo(c) {
    const B = (...a) => c.b.add(...a), L = (...a) => c.gl.add(...a);
    B(G.box, '#fff4e0', [-.35, .45, -.1], 0, [1.3, .9, 1.0]);
    B(G.roof, '#d9534f', [-.35, .9, -.1], 0, [1.6, .65, 1.3]);
    B(G.box, '#9a6a3a', [-.35, .25, .41], 0, [.3, .5, .04]); L(G.box, '#fff0a0', [-.78, .55, .41], 0, [.22, .22, .03]); L(G.box, '#fff0a0', [.08, .55, .41], 0, [.22, .22, .03]);
    B(G.box, '#b5654a', [-.75, 1.3, -.25], 0, [.2, .45, .2]);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const x = .55 + i * .32, z = .25 + j * .32; B(G.cone, '#6dbb48', [x, .32, z], 0, [.16, .64, .16]); B(G.sph, '#ffd84a', [x + .06, .38, z + .06], [0, 0, -.3], [.09, .2, .09]); }
    for (let i = 0; i < 5; i++) B(G.box, '#e8d4b0', [.45 + i * .26, .16, 1.0], 0, [.05, .3, .05]); B(G.box, '#e8d4b0', [.97, .22, 1.0], 0, [1.1, .05, .04]);
    B(G.cyl, '#e9c46a', [-1.15, .22, .55], [Math.PI / 2, 0, 0], [.44, .5, .44]);
    B(G.taper, '#c9c9d2', [1.15, .9, -.55], 0, [.3, 1.8, .3]);
    const fan = new THREE.Group(); fan.position.set(1.15, 1.85, -.38); c.g.add(fan);
    fan.add(subMesh(c, b => {
      b.add(G.sph, '#e8524a', [0, 0, 0], 0, .16);
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8; b.add(G.box, i % 2 ? '#ffffff' : '#e8524a', [Math.sin(a) * .28, Math.cos(a) * .28, 0], [0, 0, -a], [.09, .4, .02]); }
    }));
    B(G.box, '#e8524a', [1.15, 1.85, -.8], 0, [.04, .22, .4]);
    c.E.push({ p: [-.75, 1.58, -.25], col: '#ffffff', size: .22, rise: 1.0, rate: .7, drift: [.15, 0, 0] });
    c.A.push(t => { fan.rotation.z = -t * 2.6; });
  },
  almuerzo(c) {
    const B = (...a) => c.b.add(...a), L = (...a) => c.gl.add(...a);
    B(G.box, '#7cc4ef', [0, .5, 0], 0, [1.9, .95, 1.1]);
    B(G.box, '#ffffff', [0, 1.02, 0], 0, [2.0, .12, 1.2]);
    B(G.box, '#ffffff', [0, .55, 0], 0, [1.92, .1, 1.12]);
    B(G.box, '#ef6f6c', [0, .08, 0], 0, [1.94, .12, 1.14]);
    for (const x of [-.6, -.1]) L(G.box, '#fff3b5', [x, .76, .56], 0, [.38, .26, .02]);
    B(G.box, '#4f86bf', [.55, .38, .56], 0, [.36, .62, .03]);
    for (let i = 0; i < 5; i++) B(G.box, i % 2 ? '#ffffff' : '#ef6f6c', [-.76 + i * .38, .94, .68], [.45, 0, 0], [.38, .05, .34]);
    B(G.cyl8, '#b0b8c4', [-.6, 1.2, -.2], 0, [.2, .3, .2]);
    B(G.cyl8, '#8a8a95', [.4, 1.35, -.2], 0, [.06, .5, .06]);
    const sg = new THREE.Group(); sg.position.set(.4, 1.85, -.2); c.g.add(sg);
    sg.add(subMesh(c, b => {
      b.add(G.cyl, '#ffd65a', [0, 0, 0], [Math.PI / 2, 0, 0], [.8, .06, .8]); b.add(G.cyl, '#ffffff', [0, 0, .04], [Math.PI / 2, 0, 0], [.56, .03, .56]);
      b.add(G.box, '#9aa3b0', [-.36, 0, .06], 0, [.05, .4, .02]); b.add(G.box, '#9aa3b0', [.36, 0, .06], 0, [.05, .4, .02]);
      b.add(G.sph, '#e8a040', [0, .02, .07], 0, [.22, .14, .06]);
    }));
    c.E.push({ p: [-.6, 1.4, -.2], col: '#ffffff', size: .22, rise: 1.0, rate: .9, drift: [.12, 0, 0] });
    c.A.push(t => { const k = Math.max(0, Math.sin(t * 2.2)); sg.scale.setScalar(1 + .06 * k * k); sg.rotation.z = Math.sin(t * 1.4) * .06; });
  },
  sangucheria(c) {
    const B = (...a) => c.b.add(...a), L = (...a) => c.gl.add(...a);
    B(G.box, '#ffd98a', [0, .5, 0], 0, [1.6, 1.0, 1.2]);
    B(G.box, '#c8743a', [0, 1.05, 0], 0, [1.7, .1, 1.3]);
    B(G.box, '#8a5a34', [-.4, .3, .61], 0, [.34, .6, .04]); L(G.box, '#fff3b5', [.35, .55, .61], 0, [.6, .34, .03]);
    for (let i = 0; i < 4; i++) B(G.box, i % 2 ? '#ffffff' : '#5cbf5a', [-.6 + i * .4, .92, .72], [.45, 0, 0], [.4, .05, .3]);
    const sw = new THREE.Group(); sw.position.set(0, 1.12, 0); c.g.add(sw);
    sw.add(subMesh(c, b => {
      b.add(G.cyl, '#e3a857', [0, .1, 0], 0, [1.4, .2, 1.4]);
      b.add(G.cyl, '#7cd35a', [0, .22, 0], 0, [1.56, .06, 1.56]);
      b.add(G.cyl, '#f05a4a', [0, .28, 0], 0, [1.26, .08, 1.26]);
      b.add(G.box, '#ffd23f', [0, .34, 0], [0, Math.PI / 4, 0], [1.0, .05, 1.0]);
      b.add(G.cyl, '#a6d65a', [0, .39, 0], 0, [1.3, .07, 1.3]);
      b.add(G.hemi, '#e8a85a', [0, .42, 0], 0, [1.46, .8, 1.46]);
      for (let i = 0; i < 7; i++) { const a = i * 2.4, r = .18 + (i % 3) * .14; b.add(G.sph, '#fff8e6', [Math.cos(a) * r, .42 + .4 * Math.sqrt(1 - (r / .73) ** 2) - .02, Math.sin(a) * r], 0, [.07, .04, .05]); }
    }));
    c.A.push(t => { sw.position.y = 1.12 + .06 + Math.sin(t * 2.4) * .06; sw.rotation.y = t * .5; });
  },
  costa(c) {
    const B = (...a) => c.b.add(...a), L = (...a) => c.gl.add(...a);
    const seg = [[.42, .38, '#ffffff'], [.38, .34, '#e8524a'], [.34, .30, '#ffffff'], [.30, .27, '#e8524a']];
    seg.forEach(([rb, rt, col], i) => B(new THREE.CylinderGeometry(rt, rb, .45, 14), col, [-.6, .225 + i * .45, -.3]));
    B(G.cyl, '#4a4a58', [-.6, 1.84, -.3], 0, [.8, .08, .8]);
    L(G.cyl, '#fff2a0', [-.6, 2.02, -.3], 0, [.42, .3, .42]);
    B(G.cone, '#e8524a', [-.6, 2.32, -.3], 0, [.6, .32, .6]); B(G.sph, '#ffd34a', [-.6, 2.52, -.3], 0, .1);
    B(G.box, '#b98a5a', [.65, .22, -1.4], 0, [.6, .08, 2.3]);
    for (const [x, z] of [[.4, -.6], [.9, -.6], [.4, -1.5], [.9, -1.5], [.4, -2.4], [.9, -2.4]]) B(G.cyl8, '#7a5a3a', [x, -.05, z], 0, [.09, .55, .09]);
    B(G.box, '#ffd35a', [.75, .3, .55], 0, [.7, .6, .55]); B(G.roof, '#3aa0d8', [.75, .6, .55], 0, [.85, .35, .7]); B(G.box, '#7a5a3a', [.75, .2, .83], 0, [.2, .4, .02]);
    B(G.sph, '#e8524a', [.35, .15, .9], 0, [.3, .2, .3]); B(G.tor, '#ffffff', [1.25, .3, .85], [0, -.4, 0], [.36, .36, .6]);
    const beam = new THREE.Mesh(track(new THREE.ConeGeometry(.35, 2.4, 12, 1, true).translate(0, -1.2, 0).rotateZ(Math.PI / 2)), track(new THREE.MeshBasicMaterial({ color: '#fff3a0', transparent: true, opacity: .28, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })));
    const bg = new THREE.Group(); bg.position.set(-.6, 2.02, -.3); bg.add(beam); c.g.add(bg);
    const boat = new THREE.Group(); boat.position.set(1.6, -.12, -2.7); c.g.add(boat);
    boat.add(subMesh(c, b => {
      b.add(G.hemi, '#ff7a5a', [0, .05, 0], [Math.PI, 0, 0], [1.0, .5, .5]); b.add(G.box, '#ffffff', [0, .06, 0], 0, [.95, .04, .46]);
      b.add(G.cyl8, '#8a5a34', [0, .45, 0], 0, [.04, .8, .04]); b.add(G.cone, '#ffffff', [.12, .5, 0], [0, 0, -.1], [.02, .65, .5]);
    }, c.M.vc2));
    c.A.push(t => { bg.rotation.y = t * 1.3; boat.position.y = -.12 + Math.sin(t * 2) * .04; boat.rotation.z = Math.sin(t * 1.6) * .08; boat.rotation.x = Math.sin(t * 1.3 + 1) * .05; });
  },
  dulces(c) {
    const B = (...a) => c.b.add(...a), L = (...a) => c.gl.add(...a);
    B(G.box, '#9be7d5', [0, .5, 0], 0, [1.5, 1.0, 1.1]);
    B(G.roof, '#ff8fb8', [0, 1.02, 0], 0, [1.7, .65, 1.3]);
    B(G.box, '#ffffff', [0, 1.0, 0], 0, [1.72, .08, 1.32]);
    for (let i = 0; i < 6; i++) B(G.sph, '#ffffff', [-.75 + i * .3, .94, .66], 0, [.14, .18, .1]);
    B(G.box, '#ff6f9f', [0, .3, .56], 0, [.34, .6, .03]); B(G.arch, '#ff6f9f', [0, .6, .56], 0, [.34, .34, .03]);
    for (const x of [-.48, .48]) L(G.box, '#fff6c0', [x, .55, .56], 0, [.3, .3, .03]);
    B(G.sph, '#ff5f9e', [0, 1.72, 0], 0, [.3, .3, .3]); B(G.box, '#ffffff', [0, 1.92, 0], 0, [.04, .14, .04]);
    const pops = [];
    for (const [x, z, cA, cB] of [[-1.1, .5, '#ff5f9e', '#ffffff'], [1.1, .4, '#5fd0b8', '#fff07a'], [.95, -.45, '#ffb340', '#c98cff']]) {
      B(G.cyl8, '#ffffff', [x, .7, z], 0, [.07, 1.4, .07]);
      const lp = new THREE.Group(); lp.position.set(x, 1.5, z); c.g.add(lp);
      lp.add(subMesh(c, b => { [[.8, cA], [.62, cB], [.44, cA], [.26, cB], [.1, cA]].forEach(([r, col], i) => b.add(G.cyl, col, [0, 0, .005 * i], [Math.PI / 2, 0, 0], [r, .12, r])); }));
      pops.push(lp);
    }
    c.A.push(t => pops.forEach((p, i) => { p.rotation.z = t * (i % 2 ? 1.2 : -1.2); p.position.y = 1.5 + Math.sin(t * 2 + i) * .03; }));
  },
  sur(c) {
    const B = (...a) => c.b.add(...a), L = (...a) => c.gl.add(...a);
    const H = [[-.8, -.15, '#f2c14e', '#5b4a6b'], [.55, -.55, '#e5584f', '#3d5a80'], [.25, .75, '#4fb3bf', '#7a4a3a']];
    for (const [x, z, cb, cr] of H) {
      for (const [dx, dz] of [[-.3, -.24], [.3, -.24], [-.3, .24], [.3, .24]]) B(G.cyl8, '#6b4a32', [x + dx, -.05, z + dz], 0, [.07, 1.0, .07]);
      B(G.box, '#8a6a4a', [x, .46, z], 0, [.85, .06, .7]);
      B(G.box, cb, [x, .78, z], 0, [.72, .6, .58]);
      B(G.roof, cr, [x, 1.08, z], 0, [.9, .42, .76]);
      L(G.box, '#fff0a0', [x - .15, .8, z + .3], 0, [.16, .16, .02]); B(G.box, '#5a3a2a', [x + .16, .68, z + .3], 0, [.16, .34, .02]);
    }
    B(G.box, '#8a6a4a', [-.1, .44, .3], [0, .6, 0], [1.3, .05, .22]);
    B(G.box, '#8a6a4a', [.1, .44, 1.2], 0, [.25, .05, 1.0]);
    B(G.box, '#5a3a2a', [.75, 1.3, -.65], 0, [.14, .3, .14]);
    c.E.push({ p: [.75, 1.48, -.65], col: '#e8eef4', size: .22, rise: 1.0, rate: .7, drift: [.1, 0, 0] });
    const cloud = new THREE.Group(); cloud.position.set(-.1, 2.9, -.1); c.g.add(cloud);
    cloud.add(subMesh(c, b => { [[0, 0, 0, .9], [-.6, -.1, .1, .65], [.6, -.08, -.05, .7], [-.25, .25, -.1, .6], [.3, .2, .1, .55]].forEach(([x, y, z, r]) => b.add(G.ico, '#9aa7b8', [x, y, z], 0, [r * 1.2, r, r])); }));
    const RN = 26, rp = new Float32Array(RN * 6), rs = Array.from({ length: RN }, () => [c.R(-.8, .8), c.R(-.4, .4), c.R(0, 1)]);
    const rg = track(new THREE.BufferGeometry()); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
    const rain = new THREE.LineSegments(rg, track(new THREE.LineBasicMaterial({ color: '#d8e8fa', transparent: true, opacity: .85 }))); rain.frustumCulled = false; cloud.add(rain);
    c.A.push(t => {
      cloud.position.y = 2.9 + Math.sin(t * 1.3) * .06; cloud.position.x = -.1 + Math.sin(t * .5) * .12;
      rs.forEach(([x, z, o], i) => { const u = (t * 1.6 + o) % 1, y = -.3 - u * 2.4; rp.set([x, y, z, x - .02, y - .22, z], i * 6); });
      rg.attributes.position.needsUpdate = true;
    });
  },
  pascua(c) {
    const B = (...a) => c.b.add(...a);
    B(G.cyl8, '#7a4b2a', [0, .2, 0], 0, [.24, .4, .24]);
    B(G.cone, '#2f9a5a', [0, .85, 0], 0, [1.9, 1.0, 1.9]); B(G.cone, '#38a865', [0, 1.42, 0], 0, [1.5, .85, 1.5]); B(G.cone, '#43b56f', [0, 1.95, 0], 0, [1.0, .72, 1.0]);
    const orn = subMesh(c, b => [[.55, .6, .55, '#e8423a'], [-.6, .62, .45, '#ffd94a'], [.05, .5, .8, '#4fa3e8'], [.4, 1.2, .45, '#ffd94a'], [-.42, 1.15, .4, '#e8423a'], [.1, 1.75, .38, '#4fa3e8'], [-.75, .55, -.2, '#ff7ad0'], [.7, .6, -.25, '#4fa3e8']].forEach(([x, y, z, col]) => b.add(G.sph, col, [x, y, z], 0, .16)), track(new THREE.MeshBasicMaterial({ vertexColors: true })));
    c.g.add(orn);
    const star = new THREE.Mesh(track(G.star.clone()), track(new THREE.MeshBasicMaterial({ color: '#ffd94a' }))); star.position.set(0, 2.45, 0); star.scale.setScalar(.6); c.g.add(star);
    for (const [x, z, s, cb, cr] of [[.8, .55, .42, '#e8423a', '#ffd94a'], [-.75, .6, .34, '#4fa3e8', '#ffffff'], [.2, .95, .3, '#9b6be8', '#ffd94a']]) {
      B(G.box, cb, [x, s / 2, z], [0, .3, 0], [s, s, s]); B(G.box, cr, [x, s / 2, z], [0, .3, 0], [s * 1.02, s * 1.02, s * .2]); B(G.box, cr, [x, s / 2, z], [0, .3, 0], [s * .2, s * 1.02, s * 1.02]);
      B(G.sph, cr, [x, s + .05, z], 0, [.14, .1, .14]);
    }
    B(G.sph, '#ffffff', [-1.2, .28, -.1], 0, .56); B(G.sph, '#ffffff', [-1.2, .7, -.1], 0, .38); B(G.cone, '#ff8a3a', [-1.2, .7, .12], [Math.PI / 2, 0, 0], [.07, .18, .07]);
    B(G.sph, '#2b2b2b', [-1.27, .76, .07], 0, .05); B(G.sph, '#2b2b2b', [-1.13, .76, .07], 0, .05); B(G.cyl, '#e8423a', [-1.2, .53, -.1], 0, [.4, .06, .4]);
    c.A.push(t => { star.rotation.y = t * 1.5; star.scale.setScalar(.6 * (1 + .1 * Math.sin(t * 5))); const k = .75 + .25 * Math.sin(t * 4); orn.material.color.setRGB(k, k, k); });
  },
  arabe(c) {
    const B = (...a) => c.b.add(...a);
    B(G.box, '#f6e3c0', [0, .5, 0], 0, [1.5, 1.0, 1.3]);
    B(G.box, '#e9cf9f', [0, 1.02, 0], 0, [1.56, .06, 1.36]);
    B(G.cyl, '#f6e3c0', [0, 1.12, 0], 0, [1.0, .2, 1.0]);
    B(G.hemi, '#3fb8a8', [0, 1.2, 0], 0, [1.2, 1.25, 1.2]); B(G.cone, '#ffd34a', [0, 2.0, 0], 0, [.12, .3, .12]); B(G.sph, '#ffd34a', [0, 1.84, 0], 0, .12);
    B(G.cyl, '#f6e3c0', [.95, .85, -.35], 0, [.28, 1.7, .28]); B(G.hemi, '#ffd34a', [.95, 1.7, -.35], 0, [.32, .36, .32]); B(G.cyl, '#e9cf9f', [.95, 1.4, -.35], 0, [.36, .06, .36]);
    for (const [x, h] of [[-.45, .34], [0, .48], [.45, .34]]) { B(G.box, '#7a4a3a', [x, h / 2 + .02, .66], 0, [.3, h, .03]); B(G.arch, '#7a4a3a', [x, h + .02, .66], 0, [.3, .3, .03]); }
    B(G.box, '#e8524a', [0, .01, 1.0], 0, [.9, .02, .5]); B(G.box, '#ffd34a', [0, .02, 1.0], 0, [.7, .02, .3]);
    const palms = [];
    for (const [x, z, s] of [[-1.15, .45, 1], [-.95, -.6, .85]]) {
      for (let i = 0; i < 4; i++) B(G.cyl8, i % 2 ? '#b98a55' : '#a97a4a', [x + i * .04 * s, (.2 + i * .38) * s, z], [0, 0, -.06], [.16 * s, .4 * s, .16 * s]);
      const fr = new THREE.Group(); fr.position.set(x + .15 * s, 1.55 * s, z); c.g.add(fr);
      fr.add(subMesh(c, b => { for (let i = 0; i < 6; i++) { const a = i * TAU / 6; b.add(G.sph, i % 2 ? '#4cb860' : '#5cc46a', [Math.cos(a) * .38 * s, -.08 * s, Math.sin(a) * .38 * s], [0, -a, -.45], [.8 * s, .08 * s, .26 * s]); } b.add(G.sph, '#8a5a34', [0, -.06 * s, 0], 0, .2 * s); }));
      palms.push(fr);
    }
    c.A.push(t => palms.forEach((p, i) => { p.rotation.z = Math.sin(t * 1.5 + i) * .08; p.rotation.x = Math.cos(t * 1.2 + i) * .06; }));
  },
  china(c) {
    const B = (...a) => c.b.add(...a), L = (...a) => c.gl.add(...a);
    B(G.box, '#c9b49a', [0, .07, 0], 0, [1.7, .14, 1.7]);
    const tiers = [[.14, 1.1, .6, 1.9, .36], [1.08, .8, .5, 1.45, .32], [1.88, .56, .4, 1.05, .4]];
    for (const [y, w, h, rw, rh] of tiers) {
      B(G.box, '#e04a3f', [0, y + h / 2, 0], 0, [w, h, w]);
      B(G.pyr, '#3f9e8a', [0, y + h, 0], 0, [rw, rh, rw]);
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B(G.sph, '#ffd34a', [sx * rw * .5, y + h + .04, sz * rw * .5], 0, .1);
      L(G.box, '#ffe9a0', [0, y + h * .5, w / 2 + .01], 0, [w * .3, h * .45, .02]);
    }
    B(G.cyl8, '#ffd34a', [0, 2.55, 0], 0, [.06, .4, .06]); B(G.sph, '#ffd34a', [0, 2.6, 0], 0, .14); B(G.sph, '#ffd34a', [0, 2.78, 0], 0, .09);
    const lanterns = [];
    for (const [x, z] of [[-.95, .95], [.95, .95]]) {
      B(G.cyl8, '#8a3a2a', [x, .7, z], 0, [.07, 1.4, .07]); B(G.box, '#8a3a2a', [x * .85, 1.38, z], 0, [.4, .05, .05]);
      const lg = new THREE.Group(); lg.position.set(x * .72, 1.36, z); c.g.add(lg);
      lg.add(subMesh(c, b => { b.add(G.cyl8, '#3a2a2a', [0, -.08, 0], 0, [.02, .16, .02]); b.add(G.cyl, '#ffd34a', [0, -.17, 0], 0, [.16, .04, .16]); b.add(G.cyl, '#ffd34a', [0, -.53, 0], 0, [.16, .04, .16]); }));
      lg.add(subMesh(c, b => b.add(G.sph, '#ff5a3a', [0, -.35, 0], 0, [.38, .38, .38]), c.M.glow));
      lanterns.push(lg);
    }
    c.A.push(t => lanterns.forEach((l, i) => { l.rotation.z = Math.sin(t * 2.2 + i * 1.3) * .2; l.rotation.x = Math.sin(t * 1.7 + i) * .1; }));
  },
  japon(c) {
    const B = (...a) => c.b.add(...a);
    for (const x of [-.6, .6]) B(G.cyl, '#e5483a', [x, .7, .55], 0, [.16, 1.4, .16]);
    B(G.box, '#2b2b2b', [0, 1.48, .55], 0, [1.75, .12, .22]); B(G.box, '#2b2b2b', [-.9, 1.52, .55], [0, 0, .25], [.2, .1, .22]); B(G.box, '#2b2b2b', [.9, 1.52, .55], [0, 0, -.25], [.2, .1, .22]);
    B(G.box, '#e5483a', [0, 1.37, .55], 0, [1.55, .1, .17]); B(G.box, '#e5483a', [0, 1.12, .55], 0, [1.35, .08, .1]); B(G.box, '#2b2b2b', [0, 1.25, .56], 0, [.16, .2, .05]);
    B(new THREE.CylinderGeometry(.08, .16, 1.0, 8), '#7a4b3a', [-.6, .5, -.5], [0, 0, .08]);
    B(G.cyl8, '#7a4b3a', [-.45, 1.0, -.5], [0, 0, -.7], [.08, .5, .08]); B(G.cyl8, '#7a4b3a', [-.78, .95, -.45], [0, 0, .7], [.08, .45, .08]);
    for (const [x, y, z, r, col] of [[-.6, 1.25, -.5, .55, '#ffb3cf'], [-.2, 1.15, -.45, .42, '#ffc6dc'], [-1.0, 1.1, -.45, .42, '#ffc6dc'], [-.6, 1.55, -.55, .4, '#ffa6c6'], [-.4, 1.1, -.2, .35, '#ffb3cf']]) B(G.ico, col, [x, y, z], 0, [r * 2, r * 1.7, r * 2]);
    B(G.box, '#b9b5ad', [.95, .1, -.4], 0, [.32, .2, .32]); B(G.cyl8, '#b9b5ad', [.95, .35, -.4], 0, [.12, .3, .12]); B(G.box, '#d0ccc4', [.95, .58, -.4], 0, [.3, .2, .3]); B(G.pyr, '#9a968e', [.95, .68, -.4], 0, [.46, .2, .46]);
    c.g.add(subMesh(c, b => b.add(G.box, '#fff0a0', [.95, .58, -.4], 0, [.32, .1, .1]), c.M.glow));
    let acc = 0;
    c.A.push((t, dt, near) => {
      acc += dt; if (near && acc > .22) { acc = 0; const p = c.g.localToWorld(new THREE.Vector3(c.R(-1.2, .1), c.R(1.2, 1.7), c.R(-.8, -.1))); c.W.sparkQ.push({ kind: 'petal', p }); }
    });
  },
  alien(c) {
    const B = (...a) => c.b.add(...a), L = (...a) => c.gl.add(...a);
    B(G.cyl, '#4a3a7a', [0, .02, 0], 0, [2.8, .06, 2.8]);
    B(G.tor, '#7e6cc0', [0, .02, 0], [Math.PI / 2, 0, 0], [3.0, 3.0, 2.2]);
    for (const [x, z, s, col] of [[1.2, .9, 1, '#7ff5e0'], [-1.3, .7, .8, '#b08cff'], [1.1, -.9, .7, '#8ff0a0']]) {
      L(G.cone6, col, [x, .35 * s, z], [0, 0, .2], [.22 * s, .7 * s, .22 * s]); L(G.cone6, col, [x + .15, .25 * s, z + .05], [0, 0, -.4], [.16 * s, .5 * s, .16 * s]);
    }
    const ufo = new THREE.Group(); ufo.position.set(0, .55, 0); ufo.rotation.z = .3; c.g.add(ufo);
    ufo.add(subMesh(c, b => {
      b.add(G.sph, '#d9def5', [0, 0, 0], 0, [1.9, .45, 1.9]); b.add(G.cyl, '#b49cf0', [0, .02, 0], 0, [1.5, .1, 1.5]); b.add(G.cyl, '#8a96b0', [0, -.18, 0], 0, [.9, .14, .9]);
      b.add(G.sph, '#8ef07a', [0, .28, 0], 0, .36); b.add(G.sph, '#1d1d2a', [-.07, .32, .15], 0, [.1, .13, .06]); b.add(G.sph, '#1d1d2a', [.07, .32, .15], 0, [.1, .13, .06]);
      b.add(G.cyl8, '#8ef07a', [-.1, .5, 0], [0, 0, .3], [.03, .16, .03]); b.add(G.sph, '#ffd34a', [-.13, .58, 0], 0, .06);
    }));
    const dome = new THREE.Mesh(track(G.hemi.clone()), track(new THREE.MeshBasicMaterial({ color: '#9ff7ff', transparent: true, opacity: .45, depthWrite: false })));
    dome.position.y = .1; dome.scale.set(.95, .9, .95); ufo.add(dome);
    const lm = track(new THREE.MeshBasicMaterial({ vertexColors: true }));
    const lights = subMesh(c, b => { for (let i = 0; i < 8; i++) { const a = i * TAU / 8; b.add(G.sph, i % 2 ? '#ffe45a' : '#ff6ad5', [Math.cos(a) * .82, .06, Math.sin(a) * .82], 0, .17); } }, lm);
    ufo.add(lights);
    c.E.push({ p: [-.7, .7, .2], col: '#d6c8ff', size: .26, rise: 1.2, rate: .6, drift: [-.1, 0, 0] });
    c.A.push(t => { ufo.position.y = .55 + Math.sin(t * 2.2) * .08; ufo.rotation.z = .3 + Math.sin(t * 1.7) * .05; ufo.rotation.y = t * .4; const k = .6 + .4 * Math.abs(Math.sin(t * 5)); lm.color.setRGB(k, k, k); });
  },
  infierno(c) {
    const B = (...a) => c.b.add(...a);
    B(new THREE.CylinderGeometry(.45, 1.5, 1.9, 10), '#6b2e2a', [0, .95, -.2]);
    B(new THREE.CylinderGeometry(.5, .55, .12, 10), '#4a1f1c', [0, 1.9, -.2]);
    for (const [x, z, s] of [[1.2, .6, .35], [-1.1, .7, .3], [-1.3, -.4, .4], [.9, 1.1, .22]]) B(G.dodec, '#3d2624', [x, s * .3, z], [0, x, 0], [s * 1.3, s, s * 1.1]);
    const lm = track(new THREE.MeshBasicMaterial({ vertexColors: true }));
    const lava = subMesh(c, b => {
      b.add(G.cyl, '#ffb03a', [0, 1.95, -.2], 0, [.82, .04, .82]);
      b.add(G.sph, '#ff7a2a', [.1, 1.55, .32], [.75, 0, -.1], [.28, .7, .1]);
      b.add(G.sph, '#ff7a2a', [.18, .95, .72], [.95, 0, -.15], [.3, .75, .1]);
      b.add(G.sph, '#ff9a3a', [.28, .35, 1.12], [1.3, 0, 0], [.34, .6, .08]);
      b.add(G.sph, '#ffb03a', [.35, .03, 1.55], 0, [1.1, .05, .7]);
    }, lm);
    c.g.add(lava);
    c.E.push({ p: [0, 2.05, -.2], col: '#5a4a4a', size: .38, rise: 1.6, rate: .55, drift: [.25, 0, -.1] });
    let acc = 0;
    c.A.push((t, dt, near) => {
      const k = .85 + .15 * Math.sin(t * 3.2) + .05 * Math.sin(t * 11); lm.color.setRGB(k * 1.1, k, k * .9);
      acc += dt; if (near && acc > .18) { acc = 0; const p = c.g.localToWorld(new THREE.Vector3(c.R(-.3, .3), 2.0, -.2 + c.R(-.2, .2))); c.W.sparkQ.push({ kind: 'ember', p }); }
    });
  },
  zombi(c) {
    const B = (...a) => c.b.add(...a);
    B(G.box, '#6c5b8a', [-.4, .6, -.3], [0, 0, .07], [1.0, 1.2, .9]);
    B(G.roof, '#3d3350', [-.43, 1.18, -.3], [0, 0, -.1], [1.3, .7, 1.1]);
    B(G.box, '#4a3a5a', [-.6, 1.6, -.45], [0, 0, .15], [.18, .45, .18]);
    B(G.box, '#3a2d48', [-.3, .28, .16], 0, [.28, .5, .03]);
    for (const [x, z, r] of [[.55, .55, -.12], [1.0, .25, .18], [.75, -.2, -.05], [1.25, .85, .1]]) { B(G.box, '#a9a6b8', [x, .2, z], [0, 0, r], [.3, .36, .1]); B(G.arch, '#a9a6b8', [x - Math.sin(r) * .18, .38, z], [0, 0, r], [.3, .3, .1]); B(G.sph, '#5a5272', [x, .02, z + .25], 0, [.35, .1, .45]); }
    B(G.sph, '#ff9a3a', [.3, .14, .95], 0, [.34, .28, .34]); B(G.cyl8, '#4a7a3a', [.3, .3, .95], 0, [.04, .08, .04]);
    B(G.cyl8, '#3f3550', [1.25, .6, -.6], [0, 0, -.12], [.12, 1.2, .12]); B(G.cyl8, '#3f3550', [1.1, 1.0, -.6], [0, 0, .9], [.07, .5, .07]); B(G.cyl8, '#3f3550', [1.4, 1.05, -.6], [0, 0, -.8], [.06, .4, .06]);
    const wm = track(new THREE.MeshBasicMaterial({ vertexColors: true }));
    c.g.add(subMesh(c, b => { b.add(G.box, '#ffd86a', [-.62, .78, .16], [0, 0, .07], [.22, .22, .03]); b.add(G.box, '#ffd86a', [-.15, .8, .16], [0, 0, .07], [.2, .2, .03]); b.add(G.sph, '#ffd86a', [-.45, 1.32, .2], 0, [.14, .14, .03]); }, wm));
    const moon = subMesh(c, b => { b.add(G.sph, '#fff5c8', [0, 0, 0], 0, .8); b.add(G.sph, '#efe2a8', [.12, .1, .3], 0, .14); }, c.M.glow); moon.position.set(-1.75, 2.0, -.9); c.g.add(moon);
    const halo = new THREE.Mesh(track(new THREE.PlaneGeometry(1, 1)), track(new THREE.MeshBasicMaterial({ map: c.M.blob, color: '#fff0b0', transparent: true, opacity: .55, depthWrite: false, blending: THREE.AdditiveBlending })));
    halo.position.copy(moon.position); halo.scale.setScalar(2.6); c.g.add(halo);
    const ghost = new THREE.Group(); ghost.position.set(.95, .9, .5); c.g.add(ghost);
    ghost.add(subMesh(c, b => {
      b.add(G.sph, '#f6f4ff', [0, .1, 0], 0, [.44, .46, .42]); b.add(G.cone, '#f6f4ff', [0, -.12, 0], [Math.PI, 0, 0], [.44, .34, .42]);
      b.add(G.sph, '#2b2440', [-.07, .14, .19], 0, [.06, .09, .04]); b.add(G.sph, '#2b2440', [.07, .14, .19], 0, [.06, .09, .04]); b.add(G.sph, '#ff9ab0', [0, .04, .2], 0, [.06, .04, .03]);
    }));
    c.A.push((t, dt, near, cam) => {
      ghost.position.y = .9 + Math.sin(t * 2.3) * .12; ghost.rotation.z = Math.sin(t * 1.6) * .12; ghost.position.x = .95 + Math.sin(t * .9) * .15;
      halo.scale.setScalar(2.6 + Math.sin(t * 1.5) * .2); if (cam) halo.quaternion.copy(cam.quaternion).premultiply(_q.copy(c.g.quaternion).invert());
      const k = .75 + .25 * (Math.sin(t * 13) > .7 ? .3 : 1) * (.8 + .2 * Math.sin(t * 3)); wm.color.setRGB(k, k, k);
    });
  },
  _start(c) {
    const B = (...a) => c.b.add(...a);
    B(G.cyl8, '#8a5a34', [0, .6, 0], 0, [.12, 1.2, .12]);
    B(G.box, '#e9c48e', [.1, 1.0, .05], [0, 0, .05], [.8, .3, .06]); B(G.cone, '#e9c48e', [.56, 1.02, .05], [0, 0, -Math.PI / 2], [.36, .22, .06]);
    B(G.box, '#c99a62', [-.05, .65, .05], [0, 0, -.05], [.6, .22, .05]);
    B(G.sph, '#ff8fb0', [-.3, .08, .3], 0, .2); B(G.sph, '#ffd34a', [.25, .07, .35], 0, .16);
  },
  _end(c) {
    const B = (...a) => c.b.add(...a);
    B(G.cyl, '#e9dcc5', [0, .15, 0], 0, [1.3, .3, 1.3]); B(G.cyl, '#d8c8ae', [0, .4, 0], 0, [.9, .2, .9]);
    const st = new THREE.Mesh(track(G.star.clone()), track(new THREE.MeshBasicMaterial({ color: '#ffd34a' }))); st.position.set(0, 1.15, 0); st.scale.setScalar(1.1); c.g.add(st);
    B(G.cyl8, '#eeeeee', [.75, .9, -.2], 0, [.06, 1.8, .06]);
    const f = flagMesh(c, [[0, 0, 1, .5, '#ff6b5a'], [0, .5, 1, 1, '#ffd34a']], .5, .34); f.position.set(.78, 1.78, -.2); c.g.add(f);
    c.A.push(t => { st.rotation.y = t * 1.2; st.position.y = 1.15 + Math.sin(t * 2) * .06; waveFlag(f, t, .05); });
  },
};

// ───────────────────────── pudú chibi ─────────────────────────
// [cuerpo, oscuro, claro], f: patas; head/ear/tail arman lo propio de cada uno (js/especies.js)
const MINI = {
  puma: { c: ['#d3924c', '#5e3a20', '#fbecd2'], f: '#fbecd2',
    head(b, { G, D, T }) { b.add(G.sph, T, [0, -.1, .2], 0, [.32, .2, .24]); for (const x of [-.055, .055]) b.add(G.sph, T, [x, -.07, .28], 0, [.14, .11, .12]); b.add(G.sph, '#d0646a', [0, -.03, .34], 0, [.07, .045, .04]); for (const x of [-.15, .15]) b.add(G.sph, D, [x, -.07, .24], 0, [.05, .12, .04]); },
    ear(b, { G, C, D }) { b.add(G.sph, C, [.02, .14, 0], 0, [.19, .2, .08]); b.add(G.sph, '#e9988a', [.02, .13, .03], 0, [.11, .13, .04]); b.add(G.sph, D, [.03, .21, -.01], 0, [.12, .09, .07]); },
    tail(b, { G, C, D }) { for (let i = 0; i < 9; i++) b.add(G.sph, i > 6 ? D : C, [.1 + Math.sin(i / 8 * 2) * .28, .16 + i * .05, -.26 - Math.sin(i / 8 * 3) * .06], 0, .085); } },
  pingu: { c: ['#33436e', '#1c2542', '#fbf8ee'], f: '#f08a24',
    head(b, { G, T }) { for (const x of [-.11, .11]) b.add(G.sph, T, [x, .02, .13], 0, [.27, .3, .3]); b.add(G.sph, T, [0, -.13, .12], 0, [.4, .26, .32]); b.add(G.cone, '#f08a24', [0, -.06, .36], [Math.PI / 2, 0, 0], [.14, .2, .1]); for (const x of [-.13, .13]) b.add(G.cone, '#ffc22e', [x, .24, .1], [-.3, 0, x > 0 ? -.8 : .8], [.05, .18, .05]); },
    tail(b, { G, C }) { b.add(G.cone, C, [0, .1, -.26], [-2, 0, 0], [.16, .16, .06]); } },
  alpaca: { c: ['#f3e2c4', '#cdab7e', '#fff6e4'], f: '#6b4a3c',
    head(b, { G, C, T }) { b.add(G.sph, T, [0, -.09, .24], 0, [.23, .23, .28]); b.add(G.sph, '#5e4038', [0, -.04, .37], 0, [.07, .045, .04]); for (const [x, y, z, r] of [[0, .23, .14, .17], [-.13, .22, .1, .15], [.13, .22, .1, .15], [-.28, .03, .02, .15], [.28, .03, .02, .15], [-.25, -.14, .05, .16], [.25, -.14, .05, .16]]) b.add(G.sph, C, [x, y, z], 0, r); },
    ear(b, { G, C }) { b.add(G.sph, C, [-.01, .24, -.04], [0, 0, -.25], [.1, .32, .07]); b.add(G.sph, '#f3aca0', [-.01, .24, -.01], [0, 0, -.25], [.055, .22, .04]); },
    tail(b, { G, C }) { b.add(G.sph, C, [0, .3, -.26], 0, .17); for (const x of [-.13, .13]) b.add(G.sph, C, [x, .42, .1], 0, .15); } },
  chancho: { c: ['#f6a9b2', '#c9606e', '#ffc9c8'], f: '#8a5058',
    head(b, { G, T }) { b.add(G.sph, T, [0, -.09, .19], 0, [.32, .2, .24]); b.add(G.cyl, '#ee8d98', [0, -.04, .32], [Math.PI / 2, 0, 0], [.17, .1, .14]); for (const x of [-.035, .035]) b.add(G.sph, '#8a5058', [x, -.04, .375], 0, [.03, .045, .02]); b.add(G.sph, '#8a5058', [.12, .06, .12], 0, [.26, .26, .3]); },
    ear(b, { G, C }) { b.add(G.sph, C, [.02, .13, 0], 0, [.18, .17, .07]); b.add(G.cone, C, [.03, .17, .07], [2.1, 0, 0], [.16, .17, .06]); },
    tail(b, { G, C }) { for (let i = 0; i < 12; i++) b.add(G.sph, C, [.06 + Math.cos(i * .8) * .05, .26 + Math.sin(i * .8) * .05, -.24 - i * .012], 0, .04); } },
  quiltro: { c: ['#8f7a68', '#50392c', '#fbeedb'], f: '#fbeedb',
    head(b, { G, D, T }) { b.add(G.sph, D, [.12, .05, .12], 0, [.27, .28, .3]); b.add(G.sph, T, [0, -.1, .22], 0, [.26, .21, .28]); b.add(G.sph, '#15100d', [0, -.035, .355], 0, [.095, .07, .06]); b.add(G.sph, T, [0, .2, .15], 0, [.1, .2, .16]); for (const x of [-.05, .05]) b.add(G.cone, T, [x, -.22, .2], [Math.PI, 0, 0], [.08, .12, .06]); },
    ear(b, { G, D }) { b.add(G.cone, D, [.0, .15, 0], [0, 0, -.15], [.17, .28, .08]); b.add(G.cone, '#dc9488', [.0, .13, .03], [0, 0, -.15], [.09, .18, .04]); },
    tail(b, { G, C, T }) { for (let i = 0; i < 7; i++) b.add(G.sph, i > 5 ? T : C, [-.08 - Math.sin(i / 6 * 2.2) * .22, .2 + i * .06, -.25], 0, .1); } },
};
function buildPudu(W) {
  const M = W.M, root = new THREE.Group(), rig = new THREE.Group(); root.add(rig);
  const BR = '#8d5a3b', HD = '#9b6644', MZ = '#e3c09a';
  rig.add(subMesh({ M }, b => {
    b.add(G.sph, BR, [0, .3, 0], 0, [.52, .5, .48]);
    b.add(G.sph, '#fffdf7', [0, .29, .12], 0, [.44, .42, .3]);
    for (const x of [-.07, .07]) b.add(G.box, '#9cc4e8', [x, .28, .265], 0, [.035, .22, .02]);
    b.add(G.tor, '#fffdf7', [0, .49, .03], [Math.PI / 2 - .3, 0, 0], [.38, .38, .5]);
    for (const [x, z] of [[-.11, .1], [.11, .1], [-.11, -.1], [.11, -.1]]) { b.add(G.cyl8, BR, [x, .08, z], 0, [.1, .16, .1]); b.add(G.cyl8, '#4a2f22', [x, .02, z], 0, [.11, .04, .11]); }
    b.add(G.sph, '#f3e6d6', [0, .36, -.24], 0, .1);
    for (const x of [-.2, .2]) b.add(G.sph, BR, [x, .32, .1], [0, 0, x > 0 ? .4 : -.4], [.1, .2, .1]);
  }));
  const head = new THREE.Group(); head.position.set(0, .66, .02); rig.add(head);
  head.add(subMesh({ M }, b => {
    b.add(G.sph, HD, [0, 0, 0], 0, [.6, .55, .57]);
    b.add(G.sph, MZ, [0, -.09, .22], 0, [.28, .2, .22]);
    b.add(G.sph, '#2b1d1a', [0, -.04, .33], 0, [.1, .07, .07]);
    for (const x of [-.17, .17]) b.add(G.sph, '#f59aa8', [x, -.08, .21], 0, [.1, .06, .04]);
    for (const x of [-.1, .1]) { b.add(G.cone, '#d9b98f', [x, .27, -.03], [0, 0, x > 0 ? -.25 : .25], [.08, .12, .08]); }
  }));
  const eyes = subMesh({ M }, b => {
    for (const x of [-.115, .115]) { b.add(G.sph, '#1d1412', [x, 0, 0], 0, [.11, .13, .06]); b.add(G.sph, '#ffffff', [x + .02, .03, .03], 0, .035); }
  });
  eyes.position.set(0, .03, .25); head.add(eyes);
  const hatMat = track0(W, new THREE.MeshToonMaterial({ gradientMap: M.grad, color: '#ffffff' }));
  const hat = new THREE.Mesh(subMesh({ M }, b => {
    b.add(G.cyl, '#ffffff', [0, .08, 0], 0, [.3, .16, .3]);
    b.add(G.sph, '#ffffff', [0, .22, 0], 0, [.34, .22, .34]); b.add(G.sph, '#ffffff', [-.08, .25, 0], 0, .2); b.add(G.sph, '#ffffff', [.08, .25, .02], 0, .2);
  }).geometry, hatMat);
  hat.position.set(0, .24, -.03); hat.rotation.z = -.12; head.add(hat);
  const earGeo = subMesh({ M }, b => { b.add(G.sph, BR, [.15, 0, 0], 0, [.34, .2, .08]); b.add(G.sph, '#f6a5b5', [.16, 0, .03], 0, [.24, .13, .04]); }).geometry;
  const ears = [-1, 1].map(sx => {
    const p = new THREE.Group(); p.position.set(.22 * sx, .1, -.02); p.scale.x = sx;
    p.add(new THREE.Mesh(earGeo, M.vc)); head.add(p); return p;
  });
  // el mono: mismas piezas animadas, otra cara (js/mono.js)
  const sp = { pudu: [rig.children[0], head.children[0], ...ears.map(e => e.children[0])] }, B2 = '#6b4430', T2 = '#f2cfa4';
  const bodyM = subMesh({ M }, b => {
    b.add(G.sph, B2, [0, .3, 0], 0, [.5, .5, .46]); b.add(G.sph, '#fffdf7', [0, .29, .12], 0, [.44, .42, .3]);
    for (const x of [-.07, .07]) b.add(G.box, '#9cc4e8', [x, .28, .265], 0, [.035, .22, .02]);
    b.add(G.tor, '#fffdf7', [0, .49, .03], [Math.PI / 2 - .3, 0, 0], [.38, .38, .5]);
    for (const [x, z] of [[-.11, .08], [.11, .08]]) { b.add(G.cyl8, B2, [x, .09, z], 0, [.1, .16, .1]); b.add(G.sph, T2, [x, .03, z + .04], 0, [.13, .07, .19]); }
    for (let i = 0; i < 9; i++) { const a = i / 8; b.add(G.sph, B2, [-.1 - Math.sin(a * 2.4) * .26, .2 + a * .42, -.24 - Math.sin(a * 3) * .08], 0, .085 - a * .02); }
    for (const x of [-.2, .2]) { b.add(G.sph, B2, [x, .32, .1], [0, 0, x > 0 ? .4 : -.4], [.1, .2, .1]); b.add(G.sph, T2, [x * 1.2, .23, .13], 0, .09); }
  });
  const headM = subMesh({ M }, b => {
    b.add(G.sph, B2, [0, 0, 0], 0, [.58, .55, .55]); for (const x of [-.1, .1]) b.add(G.sph, T2, [x, .04, .13], 0, [.27, .29, .3]);
    b.add(G.sph, T2, [0, -.1, .2], 0, [.36, .24, .26]); for (const x of [-.022, .022]) b.add(G.sph, '#3a2018', [x, -.05, .325], 0, [.025, .02, .02]);
    b.add(G.box, '#8a3a3a', [0, -.13, .325], 0, [.12, .014, .012]);
  });
  rig.add(bodyM); head.add(headM); sp.mono = [bodyM, headM];
  const earM = subMesh({ M }, b => { b.add(G.sph, B2, [.1, -.06, 0], 0, [.24, .24, .08]); b.add(G.sph, '#f6b8a0', [.1, -.06, .03], 0, [.16, .16, .04]); }).geometry;
  for (const e of ears) { const o = new THREE.Mesh(earM, M.vc); e.add(o); sp.mono.push(o); }
  const top = head;
  // los demás personajes: cada miniatura se arma recién cuando toca (mini)
  const mini = id => {
    const d = MINI[id]; if (sp[id] || !d) return; const [C, D, T] = d.c, X = { G, C, D, T };
    const body = subMesh({ M }, b => {
      b.add(G.sph, C, [0, .3, 0], 0, [.51, .5, .47]); b.add(G.sph, '#fffdf7', [0, .29, .12], 0, [.44, .42, .3]);
      for (const x of [-.07, .07]) b.add(G.box, '#9cc4e8', [x, .28, .265], 0, [.035, .22, .02]);
      b.add(G.tor, '#fffdf7', [0, .49, .03], [Math.PI / 2 - .3, 0, 0], [.38, .38, .5]);
      for (const x of [-.11, .11]) { b.add(G.cyl8, id === 'pingu' ? d.f : C, [x, .09, .08], 0, [.1, .16, .1]); b.add(G.sph, d.f, [x, .03, .12], 0, [.14, .07, .19]); }
      for (const x of [-.2, .2]) { b.add(G.sph, C, [x, .31, .1], [0, 0, x > 0 ? .4 : -.4], id === 'pingu' ? [.07, .3, .16] : [.1, .2, .1]); if (id !== 'pingu') b.add(G.sph, T, [x * 1.2, .23, .13], 0, .085); }
      d.tail(b, X);
    }), head = subMesh({ M }, b => { b.add(G.sph, C, [0, 0, 0], 0, [.59, .55, .56]); d.head(b, X); });
    rig.add(body); top.add(head); sp[id] = [body, head]; if (!d.ear) return; const g = subMesh({ M }, b => d.ear(b, X)).geometry; for (const e of ears) { const q = new THREE.Mesh(g, M.vc); e.add(q); sp[id].push(q); }
  };
  root.scale.setScalar(PUDU_S / 1.25);   // modelo mide ~1.25 con gorro
  const shadow = new THREE.Mesh(track0(W, new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), track0(W, new THREE.MeshBasicMaterial({ map: M.blob, color: '#3b2a55', transparent: true, opacity: .38, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })));
  shadow.renderOrder = 2;
  return { sp, mini, root, rig, head, eyes, ears, hat, hatMat, shadow, ear: 0, earV: 0 };
}
function track0(W, o) { W.track.push(o); return o; }

// ───────────────────────── plan de la animación ─────────────────────────
function makePlan(W, opt, rm) {
  let from = Number.isFinite(+opt.from) ? Math.round(+opt.from) : -1;
  let to = Number.isFinite(+opt.to) ? Math.round(+opt.to) : from + 1;
  to = clamp(to, 0, NLV - 1);
  if (from < 0 || from > NLV - 1) from = to;
  if (to < from) to = from;
  const s0 = W.nodeS[from], s1 = W.nodeS[to], dist = s1 - s0;
  const nh = dist < .01 ? 1 : rm ? 1 : clamp(Math.round(dist / 2.9), 1, 3);
  const dh = rm ? .8 : [0, .75, .52, .45][nh];
  const newRec = to % 3 === 0 && to !== from;
  /* presentación: aparece en vista amplia (dónde estás y adónde vas), el camino se enciende, sale el marcador del destino,
     la cámara se acerca, el pudú se prepara y salta; al llegar, celebración y una pausa para leer */
  const T = rm ? { in: .25, trail0: .3, trail1: .8, pin: .35, z0: 1.0, z1: 1.35, hop0: 1.4 }
               : { in: .45, trail0: .75, trail1: 1.55, pin: .95, z0: 1.85, z1: 2.55, hop0: 2.75 };
  T.hopEnd = T.hop0 + nh * dh;
  T.arrEnd = T.hopEnd + (rm ? .5 : .85) + (newRec ? (rm ? .3 : .7) : 0);
  T.holdEnd = T.arrEnd + (rm ? .6 : 1.0); T.end = T.holdEnd + (rm ? .25 : .4);
  return { from, to, s0, s1, dist, nh, dh, newRec, T, rm, rec: Math.floor(to / 3), stay: dist < .01 };
}

// ───────────────────────── estado por reproducción ─────────────────────────
function resetWorld(W, P, outfit, fat = 0, sp = 'pudu') {
  W.pud.mini(sp); if (!W.pud.sp[sp]) sp = 'pudu'; for (const k in W.pud.sp) W.pud.sp[k].forEach(o => { o.visible = k === sp; });
  for (const k in W.pud.sp) W.pud.sp[k][0].scale.set(1 + fat * .4, 1, 1 + fat * .4);   /* tan gordito como en «Tu pudú» */
  const c = new THREE.Color();
  for (let i = 0; i < NLV; i++) { W.nodeIM.setColorAt(i, c.set(i <= P.from ? '#ffc93c' : '#efe6d6')); W.nodeIM.setMatrixAt(i, _m.makeTranslation(W.nodePos[i])); }
  if (P.stay) W.nodeIM.setColorAt(P.to, c.set('#ffc93c'));
  W.nodeIM.instanceColor.needsUpdate = true; W.nodeIM.instanceMatrix.needsUpdate = true;
  W.dotPtr = 0;
  for (let i = 0; i < W.dotS.length; i++) { const done = W.dotS[i] < P.s0; W.dotIM.setColorAt(i, c.set(done ? '#ffd65a' : '#fffaf0')); if (done) W.dotPtr = i + 1; }
  W.dotIM.instanceColor.needsUpdate = true;
  for (const pl of W.places) pl.g.scale.setScalar(PSCALE);
  for (const s of W.sparks) s.on = false; W.sparkQ.length = 0; W.dust.length = 0;
  W.pud.hatMat.color.set(HAT[outfit] || '#ffffff');
  W.pud.ear = 0; W.pud.earV = 0;
  W.ring.visible = !P.stay;
}
const liftAt = (W, s) => {
  let d = 1e9; for (const sn of W.nodeS) { const q = Math.abs(s - sn); if (q < d) d = q; }
  return d < .45 ? W.nodeTop : d < .8 ? lerp(W.nodeTop, .05, (d - .45) / .35) : .05;
};
// Pose del pudú en el instante t
function puduAt(W, P, t) {
  const T = P.T; let s = P.s0, y = 0, sy = 1, air = 0, tilt = 0, phase = 'idle', hop = -1, u = 0, hh = 0;
  if (t < T.hop0) {
    sy = 1 + .03 * Math.sin(t * 6);
    const a = (t - (T.hop0 - .6)) / .6;   // se prepara: dos saltitos en el lugar, mirando hacia adonde va
    if (!P.rm && !P.stay && a > 0) { const b = Math.abs(Math.sin(a * TAU)); y = .14 * b * (1 - a * .3); sy = 1 + .08 * b - .1 * (1 - b) * a; phase = 'ready'; }
  }
  else if (t < T.hopEnd) {
    hop = Math.min(P.nh - 1, Math.floor((t - T.hop0) / P.dh)); u = ((t - T.hop0) - hop * P.dh) / P.dh;
    const sA = P.s0 + P.dist * hop / P.nh, sB = P.s0 + P.dist * (hop + 1) / P.nh, len = sB - sA;
    hh = P.rm ? .25 : P.stay ? .6 : .55 + .12 * len;
    const c0 = P.rm ? .05 : .16, c1 = P.rm ? .95 : .86;
    if (u < c0) { phase = 'crouch'; s = sA; sy = 1 - .22 * Math.sin(u / c0 * Math.PI / 2) * (P.rm ? .3 : 1); }
    else if (u < c1) {
      phase = 'air'; const a = (u - c0) / (c1 - c0); air = a;
      s = lerp(sA, sB, lerp(a, easeIO(a), .45)); y = 4 * hh * a * (1 - a);
      const st = 1 + .14 * Math.abs(1 - 2 * a); sy = lerp(.78, st, smooth(0, .12, a)); tilt = -.2 * (1 - 2 * a);
      if (P.rm) sy = 1;
    } else { phase = 'land'; s = sB; const l = (u - c1) / (1 - c1); sy = P.rm ? 1 : lerp(1.1, .76, smooth(0, 1, l)); }
  } else {
    s = P.s1; const tau = t - T.hopEnd; phase = 'arrive';
    sy = P.rm ? 1 : 1 - .24 * Math.exp(-7 * tau) * Math.cos(16 * tau);
    if (!P.rm) {   // saltito de alegría
      const a0 = .28, a1 = P.newRec ? .8 : .62, hj = P.newRec ? .65 : .35;
      if (tau > a0 && tau < a1) { const a = (tau - a0) / (a1 - a0); y = 4 * hj * a * (1 - a); sy = 1 + .1 * Math.abs(1 - 2 * a); }
      else if (tau >= a1) { const k = tau - a1; sy = 1 - .16 * Math.exp(-8 * k) * Math.cos(18 * k); }
    }
  }
  return { s, y, sy, air, tilt, phase, hop, u, hh };
}

// ───────────────────────── fotograma ─────────────────────────
const _p = new THREE.Vector3(), _t = new THREE.Vector3(), _f = new THREE.Vector3(), _c = new THREE.Color();
function frame(W, P, S, t, dt, cam) {
  const T = P.T, pud = W.pud;
  // pudú
  const st = puduAt(W, P, t), p = W.at(st.s), tg = W.tanAt(st.s);
  const gy = W.groundY(p.x, p.z) + liftAt(W, st.s);
  pud.root.position.set(p.x, gy + st.y, p.z);
  const sy = st.sy, sxz = 1 / Math.sqrt(sy);
  pud.rig.scale.set(sxz, sy, sxz);
  let face = t < T.z1 ? lerp(.85, .45, smooth(T.z0, T.z1, t)) : t < T.hopEnd ? .45 : lerp(.45, .85, smooth(0, .4, t - T.hopEnd));
  if (P.stay) face = .85;
  _f.copy(tg).multiplyScalar(1 - face).addScaledVector(CAM_FACE, face).normalize();
  let yaw = Math.atan2(_f.x, _f.z);
  if (P.newRec && !P.rm) { const tau = t - T.hopEnd; yaw += TAU * easeIO((tau - .28) / .52); }
  pud.root.rotation.y = yaw; pud.rig.rotation.x = st.tilt;
  pud.head.rotation.z = Math.sin(t * 2.4) * .05; pud.head.position.y = .66 + Math.sin(t * 5) * .006;
  const bl = (t % 2.3) < .1 ? .15 : 1; pud.eyes.scale.y = bl;
  // orejas: resorte que responde a la velocidad vertical y al aplaste
  const vy = (st.y - (S.prevY ?? st.y)) / Math.max(dt, 1e-3); S.prevY = st.y;
  const target = clamp(-vy * .08, -.6, .6) + (sy - 1) * 1.4;   // cae → orejas arriba; aplaste → caen
  pud.earV += ((target - pud.ear) * 140 - pud.earV * 9) * dt; pud.ear += pud.earV * dt;
  pud.ears.forEach((e, i) => { const sg = i ? 1 : -1; e.rotation.z = sg * (.35 + pud.ear); e.rotation.y = -sg * .25; });
  // sombra
  const hk = clamp(st.y / 1.2, 0, 1);
  pud.shadow.position.set(p.x, W.groundY(p.x, p.z) + liftAt(W, st.s) + .02, p.z);
  pud.shadow.scale.setScalar(1.25 * (1 - .45 * hk)); pud.shadow.material.opacity = .38 * (1 - .5 * hk);
  // polvo al despegar / aterrizar
  if (!P.rm) {
    const key = st.hop + ':' + st.phase;
    if (key !== S.lastKey) {
      if (st.phase === 'air') { spawnDust(W, p, 2, .7); S.snd?.('hop'); }
      if (st.phase === 'land' || (st.phase === 'arrive' && S.lastPhase === 'air')) { spawnDust(W, p, 5, 1); S.snd?.('land'); }
      S.lastKey = key; S.lastPhase = st.phase;
    }
  }
  // puntitos recorridos → dorados
  let ch = false; while (W.dotPtr < W.dotS.length && W.dotS[W.dotPtr] <= st.s) { W.dotIM.setColorAt(W.dotPtr++, _c.set('#ffd65a')); ch = true; }
  if (!P.stay && t < T.hop0 + .1) {   // el camino por recorrer se enciende de a poco, como una mecha
    const k = smooth(T.trail0, T.trail1, t), lim = P.s0 + P.dist * k;
    let i = S.trailI ?? W.dotPtr;
    while (i < W.dotS.length && W.dotS[i] <= lim && W.dotS[i] < P.s1) { W.dotIM.setColorAt(i, _c.set('#ff9a3c')); ch = true; if ((i - W.dotPtr) % 2 === 0) S.snd?.('step', i - W.dotPtr); i++; }
    S.trailI = i;
  }
  if (ch) W.dotIM.instanceColor.needsUpdate = true;
  // nodo de destino: late, y al llegar se pone dorado con un pop
  const np = W.nodePos[P.to];
  if (!P.stay) {
    if (t < T.hopEnd) {
      const k = 1 + .07 * Math.sin(t * 7);
      W.nodeIM.setMatrixAt(P.to, _m.compose(np, _q.identity(), _s.set(k, 1, k)));
      W.ring.position.set(np.x, np.y + .12, np.z); const rk = 1 + .12 * Math.sin(t * 7); W.ring.scale.set(rk, 1, rk); W.ring.material.opacity = .75 + .2 * Math.sin(t * 7);
    } else {
      const tau = t - T.hopEnd;
      if (!S.arrived) { S.arrived = true; W.nodeIM.setColorAt(P.to, _c.set('#ffc93c')); W.nodeIM.instanceColor.needsUpdate = true; burst(W, _p.set(np.x, np.y + .3, np.z), P.rm ? 4 : 8, .9, '#fff2a0'); }
      const k = 1 + .35 * Math.exp(-6 * tau) * Math.sin(tau * 18);
      W.nodeIM.setMatrixAt(P.to, _m.compose(np, _q.identity(), _s.set(k, 1 + (k - 1) * .5, k)));
      const rk = 1 + tau * 2.2; W.ring.scale.set(rk, 1, rk); W.ring.material.opacity = Math.max(0, .9 - tau * 2.4); W.ring.visible = W.ring.material.opacity > 0;
    }
    W.nodeIM.instanceMatrix.needsUpdate = true;
  }
  // lugar nuevo: pop + chispas
  if (P.newRec) {
    const pl = W.places[P.rec], tau = t - T.hopEnd - .15;
    if (tau > 0) {
      if (!S.popped) { S.popped = true; burst(W, _p.copy(pl.pos).add(_t.set(0, 1.6, 0)), P.rm ? 6 : 16, 2.2, null); }
      pl.g.scale.setScalar(PSCALE * (1 + .16 * Math.exp(-4 * tau) * Math.sin(tau * 14)));
    }
  }
  // cámara
  updateCamera(W, P, S, t, dt, cam, p);
  // animaciones vivas cerca de la cámara
  const cx = S.cam.x;
  for (const pl of W.places) { const dx = Math.abs(pl.pos.x - cx); if (dx < 24) for (const f of pl.A) f(t, dt, dx < 20, cam); }
  for (const a of W.anims) if (Math.abs(a.x - cx) < 22) a.f(t, dt);
  sway(W, t, cx);
  clouds(W, t);
  birds(W, t, S.cam);
  puffs(W, t, dt, cx);
  sparks(W, t, dt);
}
function updateCamera(W, P, S, t, dt, cam, pudP) {
  // objetivo: entre el pudú y el destino (el lugar nuevo, si cambia de receta), sin sacar al pudú del cuadro
  const pl = W.places[P.rec], tn = W.nodePos[P.to];
  const fx = P.newRec ? pl.pos.x : tn.x, fz = P.newRec ? pl.pos.z + 1.2 : tn.z;
  const b = (P.stay ? 0 : P.newRec ? .45 : .3) * (S.aspect < 1 ? 1.5 : 1), halfW = S.H * S.aspect / 2;
  let dx = lerp(pudP.x, fx, b); const lim = Math.max(0, halfW - 1.3);
  dx = clamp(dx, pudP.x - lim, pudP.x + lim);
  let dz = lerp(pudP.z, fz, b * .5) - 1.5;   // detrás: el lugar queda arriba del pudú y el pudú algo bajo el centro
  /* vista amplia al comienzo: el pudú y su destino juntos en cuadro */
  const ovk = P.stay ? 0 : 1 - smooth(P.T.z0, P.T.z1, t);
  const gx = Math.max(fx, pl.pos.x), span = Math.abs(gx - pudP.x) + 5;
  const ZO = clamp(span / Math.max(1, S.H * S.aspect), 1.15, 2.4);
  dx = lerp(dx, (pudP.x + gx) / 2, ovk); dz = lerp(dz, (pudP.z + Math.min(fz, pl.pos.z)) / 2 - .6, ovk);
  S.zoomO = lerp(1, ZO, ovk);
  const dy = W.groundY(dx, dz + 1.5);
  if (!S.cam) S.cam = new THREE.Vector3(dx, dy, dz);
  else { const k = 1 - Math.exp(-dt * (P.rm ? 5 : 3.2)); S.cam.x += (dx - S.cam.x) * k; S.cam.y += (dy - S.cam.y) * k; S.cam.z += (dz - S.cam.z) * k; }
  if (!cam) return;
  const zoom = (S.zoomO || 1) * (P.newRec && !P.rm ? lerp(1, .93, smooth(0, .8, t - P.T.hopEnd)) : 1);
  const H = S.H * zoom, A = S.aspect;
  cam.left = -H * A / 2; cam.right = H * A / 2; cam.top = H / 2; cam.bottom = -H / 2; cam.updateProjectionMatrix();
  cam.position.copy(S.cam).addScaledVector(CAM_DIR, 60); cam.lookAt(S.cam);
}
function sway(W, t, cx) {
  for (const [im, arr] of [[W.ballIM, W.balls], [W.coneIM, W.cones]]) {
    if (!im) continue;
    let lo = 0, hi = arr.length; while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m].x < cx - 15) lo = m + 1; else hi = m; }
    for (const c of im.chunks || [im]) {
      const i0 = c.userData.i0 || 0, i1 = i0 + c.count; let any = false;
      if (i1 <= lo || arr[i0].x > cx + 15) continue;
      for (let i = Math.max(lo, i0); i < i1 && arr[i].x < cx + 15; i++) {
        const o = arr[i], a = (o.bush ? .02 : .05) * Math.sin(t * 1.6 + o.ph);
        _e.set(0, o.ph, a * 1.2); _q.setFromEuler(_e);
        c.setMatrixAt(i - i0, _m.compose(_v.set(o.x + a * (o.h || 1) * .8, o.y, o.z), _q, _s.set(o.sx, o.sy * (1 + .02 * Math.sin(t * 2.1 + o.ph)), o.sz)));
        any = true;
      }
      if (any) c.instanceMatrix.needsUpdate = true;
    }
  }
}
function clouds(W, t) {
  if (!W.cloudIM) return; const im = W.cloudIM;
  W.clouds.forEach((o, i) => { im.setMatrixAt(i, _m.compose(_v.set(o.x + Math.sin(t * .15 + o.ph) * 1.4, o.y + Math.sin(t * .8 + o.ph) * .06, o.z), _q.identity(), _s.set(o.sx, o.sy, o.sz))); });
  im.instanceMatrix.needsUpdate = true;
}
function birds(W, t, c) {
  const im = W.birdIM;
  W.birds.forEach((b, i) => {
    const a = b.ph + t * b.sp, x = c.x + b.ox + Math.cos(a) * b.r * 1.6, z = c.z + b.oz + Math.sin(a) * b.r, y = b.h + Math.sin(t * 1.3 + b.ph) * .2;
    const yaw = Math.atan2(-Math.sin(a) * b.sp, Math.cos(a) * b.sp);   // tangente
    _e.set(0, yaw, 0); _q.setFromEuler(_e);
    im.setMatrixAt(i, _m.compose(_v.set(x, y, z), _q, _s.set(1, .4 + .9 * Math.abs(Math.sin(t * 9 + b.ph)), 1)));
  });
  im.instanceMatrix.needsUpdate = true;
}
function spawnDust(W, p, n, k) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + Math.random() * .6, sp = (.9 + Math.random() * .6) * k;
    W.dust.push({ t: 0, life: .45 + Math.random() * .15, p: new THREE.Vector3(p.x, W.groundY(p.x, p.z) + .12, p.z), v: new THREE.Vector3(Math.cos(a) * sp, .5 + Math.random() * .4, Math.sin(a) * sp * .7), s: (.28 + Math.random() * .12) * k });
  }
  if (W.dust.length > W.puffN - W.dustSlot0) W.dust.splice(0, W.dust.length - (W.puffN - W.dustSlot0));
}
function puffs(W, t, dt, cx) {
  const im = W.puffIM;
  for (const e of W.emitters) {
    const near = Math.abs(e.wp.x - cx) < 22;
    for (let k = 0; k < 6; k++) {
      const i = e.slot + k;
      if (!near) { im.setMatrixAt(i, _m.makeScale(0, 0, 0)); continue; }
      const u = (t * e.rate * .5 + k / 6) % 1, sc = e.size * PSCALE * Math.sin(Math.PI * Math.pow(u, .6)) * (.7 + u * .8);
      _v.set(e.wp.x + e.drift[0] * u * 2 + Math.sin(u * 7 + k) * .06, e.wp.y + u * e.rise * PSCALE, e.wp.z + e.drift[2] * u * 2);
      im.setMatrixAt(i, _m.compose(_v, _q.identity(), _s.setScalar(sc)));
      if (!e.colSet) im.setColorAt(i, _c.set(e.col));
    }
    if (near && !e.colSet) { e.colSet = true; im.instanceColor.needsUpdate = true; }
  }
  let i = W.dustSlot0;
  for (let j = W.dust.length - 1; j >= 0; j--) { const d = W.dust[j]; d.t += dt; if (d.t > d.life) W.dust.splice(j, 1); }
  for (const d of W.dust) {
    const u = d.t / d.life; d.p.addScaledVector(d.v, dt); d.v.multiplyScalar(Math.exp(-4 * dt));
    im.setMatrixAt(i, _m.compose(d.p, _q.identity(), _s.setScalar(d.s * Math.sin(Math.PI * Math.pow(u, .5)))));
    im.setColorAt(i, _c.set('#f6ecd8')); i++;
  }
  for (; i < W.puffN; i++) im.setMatrixAt(i, _m.makeScale(0, 0, 0));
  im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
}
const SPARK_COL = ['#fff2a0', '#ffd34a', '#ff9ad0', '#9ff0ff', '#ffffff'];
function burst(W, c, n, r, col) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, e = Math.random() * .8 + .3, sp = r * (.7 + Math.random() * .6);
    addSpark(W, { p: c.clone(), v: new THREE.Vector3(Math.cos(a) * Math.cos(e) * sp, Math.sin(e) * sp * 1.2 + 1, Math.sin(a) * Math.cos(e) * sp), life: .7 + Math.random() * .4, size: .2 + Math.random() * .12, col: col || SPARK_COL[i % SPARK_COL.length], g: -3.5, spin: 8 });
  }
}
function addSpark(W, o) { const s = W.sparks.find(q => !q.on); if (!s) return; Object.assign(s, { on: true, t: 0, cs: false, flat: false }, o); }
function sparks(W, t, dt) {
  for (const q of W.sparkQ) {
    if (q.kind === 'petal') addSpark(W, { p: q.p, v: new THREE.Vector3(.25 + Math.random() * .2, -.35, Math.random() * .2 - .1), life: 2.4, size: .16, col: Math.random() < .5 ? '#ffb7d0' : '#ffd6e6', g: 0, spin: 3, flat: true });
    else if (q.kind === 'ember') addSpark(W, { p: q.p, v: new THREE.Vector3(Math.random() * .6 - .3, 1.4 + Math.random() * .6, Math.random() * .4 - .2), life: 1.1, size: .13, col: Math.random() < .5 ? '#ffb03a' : '#ff6a2a', g: -.6, spin: 6 });
    else if (q.kind === 'glint') addSpark(W, { p: q.p, v: new THREE.Vector3(0, 0, 0), life: .6, size: .16, col: '#ffffff', g: 0, spin: 0, flat: true });
  }
  W.sparkQ.length = 0;
  const im = W.sparkIM; let colCh = false;
  W.sparks.forEach((s, i) => {
    if (!s.on) { im.setMatrixAt(i, _m.makeScale(0, 0, 0)); return; }
    s.t += dt; if (s.t > s.life) { s.on = false; im.setMatrixAt(i, _m.makeScale(0, 0, 0)); return; }
    if (!s.cs) { im.setColorAt(i, _c.set(s.col)); s.cs = true; colCh = true; }
    s.v.y += s.g * dt; s.p.addScaledVector(s.v, dt);
    if (s.flat) s.p.x += Math.sin(s.t * 3 + i) * .006;
    const u = s.t / s.life, sc = s.size * Math.sin(Math.PI * Math.min(1, u * 1.15));
    _e.set(s.flat ? 1.2 : s.t * s.spin, s.t * s.spin, 0); _q.setFromEuler(_e);
    im.setMatrixAt(i, _m.compose(s.p, _q, _s.set(sc, s.flat ? sc * .35 : sc * 1.3, sc)));
  });
  im.instanceMatrix.needsUpdate = true; if (colCh) im.instanceColor.needsUpdate = true;
}

// ───────────────────────── encuadre ─────────────────────────
function frameSize(w, h) {
  const aspect = w / Math.max(1, h);
  const H = aspect >= 1 ? 10 : clamp(7.8 / aspect, 10, 18);   // retrato: ~7.8 de ancho visible (cabe el lugar y el pudú no queda tan chico)
  return { H, aspect };
}

// ───────────────────────── API ─────────────────────────
let CURRENT = null;
export async function preloadMap(opt = {}) {
  try { const W = getWorld(opt.menus || DEF_ORDER);
    if (opt.warm) {   /* deja el motor creado y los sombreadores compilados mientras el jugador mira la pantalla de victoria */
      if (!MCV) { MCV = document.createElement('canvas'); MCV.addEventListener('webglcontextlost', () => { MR = null; MCV = null; }); }
      if (!MR) MR = new THREE.WebGLRenderer({ canvas: MCV, antialias: true, powerPreference: 'high-performance' });
      const c = new THREE.OrthographicCamera(-5, 5, 5, -5, .5, 200); c.position.set(0, 40, 40); c.lookAt(0, 0, 0);
      if (MR.compileAsync) await MR.compileAsync(W.scene, c); else MR.compile(W.scene, c);
    }
  } catch (e) { console.warn('worldmap preload', e); }
}
let MR = null, MCV = null;
export function releaseMap() { if (CURRENT) CURRENT.finish(); if (WORLD) { disposeWorld(WORLD); WORLD = null; } if (MR) { try { MR.dispose(); MR.forceContextLoss(); } catch (e) { } MR = null; MCV = null; } }

export function playMap(host, opt = {}) {
  host = host || document.body;
  if (CURRENT) CURRENT.finish();
  return new Promise(resolve => {
    const rm = opt.reducedMotion != null ? !!opt.reducedMotion : !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    let W;
    try { W = getWorld(opt.menus || DEF_ORDER); } catch (e) { console.warn('worldmap build', e); resolve(); return; }
    const P = makePlan(W, opt, rm);
    const names = Object.assign({}, DEF_NAMES, opt.names || {});
    const recId = W.menus[P.rec];

    // DOM
    const F = "'Lilita One',system-ui,sans-serif";
    const ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;z-index:9999;opacity:0;background:#a9dcf2;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;cursor:pointer;overflow:hidden';
    /* un solo lienzo y motor para todos los viajes: crear uno nuevo cada vez obligaba a recompilar todo (tirón en celular) */
    if (!MCV) { MCV = document.createElement('canvas'); MCV.addEventListener('webglcontextlost', () => { MR = null; MCV = null; }); }
    const cv = MCV; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
    const vig = document.createElement('div'); vig.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 45%,rgba(0,0,0,0) 55%,rgba(60,30,80,.26) 100%)';
    const el = (css, txt) => { const d = document.createElement('div'); d.style.cssText = css; if (txt != null) d.textContent = txt; return d; };
    // cartel de arriba: título + recorrido de las 16 recetas
    const ban = el(`position:absolute;left:50%;top:calc(env(safe-area-inset-top,0px) + 14px);transform:translate(-50%,-140%);pointer-events:none;background:#fffaf0;color:#5a3a2a;border-radius:20px;padding:8px 16px 10px;box-shadow:0 5px 0 rgba(120,80,60,.25),0 10px 26px rgba(40,20,60,.22);font-family:${F};text-align:center;width:min(86vw,440px);box-sizing:border-box`);
    const bt = el(`font-size:clamp(19px,5.4vw,27px);color:#e0702e;line-height:1.1`, P.stay ? '¡Comienza el viaje!' : '¡Siguiente parada!');
    const bs = el(`font-size:clamp(12px,3.3vw,15px);color:#8a6a5a;margin-top:2px`, `Receta ${P.rec + 1} de ${NREC}`);
    const trk = el('position:relative;height:16px;margin:8px 4px 0');
    const rail = el('position:absolute;left:0;right:0;top:7px;height:3px;border-radius:2px;background:#ecdcc4'); trk.append(rail);
    const fromRec = Math.floor(P.from / 3);
    const fill = el(`position:absolute;left:0;top:7px;height:3px;border-radius:2px;background:#ffb43c;width:${(fromRec / (NREC - 1) * 100).toFixed(2)}%`); trk.append(fill);
    for (let i = 0; i < NREC; i++) {
      const on = i < P.rec || (i === P.rec && P.to % 3 > 0), tgt = i === P.rec;
      const d = el(`position:absolute;top:${tgt ? 2 : 4}px;left:calc(${(i / (NREC - 1) * 100).toFixed(2)}% - ${tgt ? 6 : 4}px);width:${tgt ? 12 : 8}px;height:${tgt ? 12 : 8}px;border-radius:50%;background:${on ? '#ffb43c' : '#f3e7d4'};box-shadow:inset 0 0 0 2px ${tgt ? '#e0702e' : on ? '#e59a20' : '#dccab0'}`);
      trk.append(d);
    }
    const mk = el(`position:absolute;top:-3px;width:20px;height:20px;margin-left:-10px;border-radius:50%;background:#9b6644;box-shadow:0 0 0 2px #fffaf0,0 2px 4px rgba(0,0,0,.25);left:${(fromRec / (NREC - 1) * 100).toFixed(2)}%`);
    mk.append(el('position:absolute;left:3px;top:-4px;width:6px;height:9px;border-radius:50%;background:#9b6644;transform:rotate(-25deg)'), el('position:absolute;right:3px;top:-4px;width:6px;height:9px;border-radius:50%;background:#9b6644;transform:rotate(25deg)'), el('position:absolute;left:6px;top:9px;width:8px;height:6px;border-radius:50%;background:#e3c09a'));
    trk.append(mk);
    ban.append(bt, bs, trk);
    // globito "Aquí estás" sobre el pudú y marcador del destino
    const bubCss = `position:absolute;left:0;top:0;pointer-events:none;font-family:${F};white-space:nowrap;border-radius:14px;padding:4px 11px 5px;box-shadow:0 3px 0 rgba(120,80,60,.25),0 6px 14px rgba(40,20,60,.2);opacity:0`;
    const here = el(bubCss + ';background:#fffaf0;color:#5a3a2a;font-size:clamp(13px,3.6vw,17px)', 'Aquí estás');
    here.append(el('position:absolute;left:50%;bottom:-7px;margin-left:-7px;border:7px solid transparent;border-bottom:0;border-top-color:#fffaf0'));
    const pin = el(bubCss + ';background:#e0702e;color:#fff;font-size:clamp(14px,3.9vw,19px);text-align:center;line-height:1.1');
    pin.append(el('', `Nivel ${P.rec + 1}-${P.to % 3 + 1}`));
    if (P.newRec) pin.append(el('font-size:.75em;opacity:.92', names[recId] || recId));
    pin.append(el('position:absolute;left:50%;bottom:-8px;margin-left:-8px;border:8px solid transparent;border-bottom:0;border-top-color:#e0702e'));
    // tarjeta de llegada
    const card = el(`position:absolute;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 7%);transform:translate(-50%,30px) scale(.9);opacity:0;pointer-events:none;background:#fffaf0;color:#5a3a2a;border-radius:24px;padding:10px 22px 12px;box-shadow:0 5px 0 rgba(120,80,60,.25),0 12px 30px rgba(40,20,60,.25);font-family:${F};text-align:center;white-space:nowrap;max-width:92vw;overflow:visible`);
    const chip = el(`position:absolute;left:50%;top:-14px;transform:translate(-50%,0) scale(0);background:#ff7aa8;color:#fff;font-size:clamp(12px,3.4vw,16px);padding:3px 12px;border-radius:999px;box-shadow:0 3px 0 rgba(150,40,80,.3);white-space:nowrap`, '¡Nuevo destino!');
    const line = el('');
    const lv = document.createElement('span'); lv.style.cssText = 'font-size:clamp(20px,5.6vw,30px);color:#e0702e'; lv.textContent = `¡Llegaste! Nivel ${P.rec + 1}-${P.to % 3 + 1}`;
    const nm = document.createElement('span'); nm.style.cssText = 'font-size:clamp(15px,4.2vw,22px);color:#6a4a3a'; nm.textContent = ' · ' + (names[recId] || recId);
    line.append(lv, nm); card.append(chip, line);
    const skipH = el(`position:absolute;right:14px;bottom:calc(env(safe-area-inset-bottom,0px) + 10px);pointer-events:none;font-family:${F};font-size:12px;color:rgba(60,40,40,.45)`, 'toca para saltar');
    // cortina de salida: tapa hasta que el juego ya armó el nivel siguiente (opt.hold)
    const curtain = el(`position:absolute;inset:0;pointer-events:none;opacity:0;background:${opt.curtain || '#2a1812'}`);
    ov.append(cv, vig, here, pin, ban, card, skipH, curtain); host.appendChild(ov);

    // sonidos (los pone el juego)
    const sfx = opt.sfx || {}, play = (k, a) => { try { sfx[k] && sfx[k](a); } catch (e) { } };
    let lastStep = -9;

    let R = null, cam = null, raf = 0, done = false, skipT = -1, alpha = 0, started = false, t = 0, last = 0, t0 = 0, safety = 0, skipA = 1, cur = 0;
    const S = { H: 10, aspect: 1, cam: null };
    const resize = () => {
      const w = ov.clientWidth || innerWidth, h = ov.clientHeight || innerHeight;
      Object.assign(S, frameSize(w, h));
      if (R) R.setSize(w, h, false);
    };
    const reveal = () => {   // abre la cortina y se va
      curtain.style.transition = 'opacity .45s ease'; ov.style.background = 'transparent';
      requestAnimationFrame(() => { curtain.style.opacity = '0'; });
      setTimeout(() => ov.remove(), 520);
    };
    const finish = () => {
      if (done) return; done = true;
      cancelAnimationFrame(raf); clearTimeout(safety);
      removeEventListener('resize', resize); removeEventListener('keydown', onKey, true);
      ov.removeEventListener('pointerdown', onTap);
      if (R) { try { R.renderLists.dispose(); } catch (e) { } R = null; }   /* el motor queda vivo para el próximo viaje */
      if (CURRENT === ctl) CURRENT = null; play('musicStop');
      if (opt.hold && started) { curtain.style.opacity = '1'; ov.style.pointerEvents = 'none'; [cv, vig, here, pin, ban, card, skipH].forEach(e => e.remove()); resolve(reveal); }
      else { ov.remove(); resolve(() => { }); }
    };
    const ctl = { finish }; CURRENT = ctl;
    const onTap = e => { e.preventDefault(); e.stopPropagation(); if (skipT < 0 && !done) { skipT = t; skipA = alpha; cur = opt.hold ? parseFloat(curtain.style.opacity) || 0 : 0; try { opt.onSkip && opt.onSkip(); } catch (er) { } if (!started) finish(); } };
    const onKey = e => { if ([' ', 'Enter', 'Escape'].includes(e.key)) { e.preventDefault(); onTap(e); } };
    ov.addEventListener('pointerdown', onTap); addEventListener('keydown', onKey, true); addEventListener('resize', resize);
    safety = setTimeout(finish, (P.T.end / (opt.timeScale || 1) + 6) * 1000);

    try {
      R = MR || (MR = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }));
    } catch (e) { console.warn('worldmap: sin WebGL', e); finish(); return; }
    const mob = matchMedia('(pointer: coarse)').matches || innerWidth < 760;
    R.setPixelRatio(Math.min(devicePixelRatio || 1, mob ? 1.35 : 2));   /* celular: menos píxeles que pintar */
    R.setClearColor('#a9dcf2');
    resize();
    cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .5, 200);
    resetWorld(W, P, opt.outfit, opt.fat || 0, opt.sp);
    const S0 = { prevY: undefined, snd: (k, a) => { if (k === 'step') { if (a - lastStep < 2) return; lastStep = a; } play(k, a); } };
    Object.assign(S, S0);
    frame(W, P, S, 0, 1 / 60, cam);   // encuadre inicial: vista amplia

    const _sp = new THREE.Vector3();
    const toScreen = (v, elm, dy) => {
      _sp.copy(v).project(cam); const w = ov.clientWidth, h = ov.clientHeight;
      elm.style.transform = `translate(${((_sp.x + 1) / 2 * w).toFixed(1)}px,${((1 - _sp.y) / 2 * h).toFixed(1)}px) translate(-50%,-100%) translateY(${dy.toFixed(1)}px)`;
    };
    const fired = {};
    const once = (k, f) => { if (!fired[k]) { fired[k] = 1; f(); } };
    const loop = now => {
      if (done) return;
      raf = requestAnimationFrame(loop);
      const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; t = Math.max(t, (now - t0) / 1000 * (opt.timeScale || 1));
      const T = P.T;
      if (skipT >= 0) {
        const k = clamp((t - skipT) / .2, 0, 1);
        if (opt.hold) { curtain.style.opacity = lerp(cur, 1, k).toFixed(3); if (k >= 1) { finish(); return; } }
        else { alpha = skipA * (1 - k); ov.style.opacity = alpha.toFixed(3); if (k >= 1) { finish(); return; } }
      } else {
        alpha = t < T.in ? t / T.in : 1;
        if (t > T.holdEnd) { const k = clamp((t - T.holdEnd) / (T.end - T.holdEnd), 0, 1); if (opt.hold) curtain.style.opacity = k.toFixed(3); else alpha = 1 - k; }
        ov.style.opacity = alpha.toFixed(3);
        if (t >= T.end) { finish(); return; }
      }
      // sonidos de la presentación
      once('in', () => { play('whoosh'); play('music', T.end); });
      if (t > T.pin && !P.stay) once('pin', () => play('pin'));
      if (!P.rm && t > T.hop0 - .6 && !P.stay) once('ready', () => play('ready'));
      if (t > T.hopEnd + .05) once('arr', () => play(P.newRec ? 'fanfare' : 'arrive'));
      // cartel de arriba
      const bi = easeOutBack(smooth(.05, T.in + .3, t)), bo = 1 - smooth(T.holdEnd - .1, T.end, t);
      ban.style.transform = `translate(-50%,${((1 - bi) * -140).toFixed(1)}%)`; ban.style.opacity = bo.toFixed(3);
      const mp = smooth(T.hop0, T.hopEnd, t), mr = lerp(fromRec, P.rec, mp);
      mk.style.left = (mr / (NREC - 1) * 100).toFixed(2) + '%';
      fill.style.width = (mr / (NREC - 1) * 100).toFixed(2) + '%';
      mk.style.transform = `translateY(${(-6 * Math.abs(Math.sin(mp * Math.PI * P.nh))).toFixed(1)}px)`;
      skipH.style.opacity = (smooth(.6, 1.2, t) * bo).toFixed(3);
      frame(W, P, S, t, dt, cam);
      // globitos en el mundo
      const pr = W.pud.root.position;
      const hA = P.stay ? 0 : smooth(T.in * .6, T.in + .25, t) * (1 - smooth(T.z0 + .2, T.z0 + .55, t));
      here.style.opacity = hA.toFixed(3); toScreen(_p.set(pr.x, pr.y + 2.05, pr.z), here, -4 * Math.sin(t * 4) - (1 - hA) * 10);
      if (!P.stay) {
        const np = W.nodePos[P.to], pk = clamp((t - T.pin) / .4, 0, 1), pA = (t > T.pin ? 1 : 0) * (1 - smooth(T.hopEnd - .15, T.hopEnd + .1, t));
        pin.style.opacity = pA.toFixed(3);
        toScreen(_p.set(np.x, np.y + 1.15, np.z), pin, -(1 - easeOutBack(pk)) * 40 - 5 * Math.abs(Math.sin(t * 5)));
      }
      // tarjeta de llegada
      const ci = smooth(T.hopEnd + .05, T.hopEnd + .4, t);
      let cs = .9 + .1 * easeOutBack(ci);
      if (P.newRec) {
        const tau = t - T.hopEnd - .15;
        if (tau > 0) { cs *= 1 + .12 * Math.exp(-5 * tau) * Math.sin(tau * 16); chip.style.transform = `translate(-50%,0) scale(${easeOutBack(clamp(tau / .35, 0, 1)).toFixed(3)}) rotate(-4deg)`; }
      }
      card.style.opacity = (ci * bo).toFixed(3);
      card.style.transform = `translate(-50%,${((1 - ci) * 30).toFixed(1)}px) scale(${cs.toFixed(3)})`;
      R.render(W.scene, cam);
    };
    const start = () => { if (done) return; started = true; last = t0 = performance.now(); raf = requestAnimationFrame(loop); };
    // compila los shaders antes de arrancar el reloj (el overlay sigue invisible mientras tanto)
    Promise.resolve().then(() => R && R.compileAsync ? R.compileAsync(W.scene, cam) : null).catch(() => { }).then(() => {
      if (done) return; if (skipT >= 0) { finish(); return; }
      R.render(W.scene, cam); start();
    });
  });
}

// ───────────────────────── solo para pruebas (node / map-test.html) ─────────────────────────
export const _test = {
  makeCam: () => new THREE.OrthographicCamera(-1, 1, 1, -1, .5, 200), Renderer: THREE.WebGLRenderer,
  build: menus => { WORLD = null; return getWorld(menus || DEF_ORDER); },
  plan: (W, opt, rm) => makePlan(W, opt, rm),
  reset: (W, P, outfit) => resetWorld(W, P, outfit),
  frame: (W, P, S, t, dt, cam) => frame(W, P, S, t, dt, cam),
  frameSize,
  stats(W) {
    let meshes = 0, inst = 0, verts = 0; W.scene.traverse(o => { if (o.isMesh || o.isLineSegments) { meshes++; if (o.isInstancedMesh) inst++; verts += o.geometry.attributes.position.count; } });
    return { meshes, instanced: inst, verts, buildMs: Math.round(W.buildMs), counts: W.counts };
  },
};
