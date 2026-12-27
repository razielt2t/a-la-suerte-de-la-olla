// Motor 3D (three.js): cada comida es un modelo 3D de verdad, armado con formas simples.
// Cada modelo se arma una vez por expresión (normal, parpadeo, susto) y queda en dos geometrías
// fundidas (mate y brillante, con color por vértice), así cada pieza cuesta 2 llamadas de dibujo.
// La física sigue en 2D: cada pieza es un objeto 3D apoyado contra la pared del fondo de la paila.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { W, H, R } from './config.js';
import { CW, CH, pone } from './cuentos.js';

// Recetas: cada archivo js/models/<id>.js exporta RECIPE = { id, name, scene, models: [10 pasos], icons? }.
// Se cargan las que existan; si una falla, el juego sigue sin ella.
export const IDS = ['fonda', 'once', 'parrilla', 'campo', 'almuerzo', 'sangucheria', 'costa', 'dulces', 'sur', 'pascua', 'arabe', 'china', 'japon', 'alien', 'infierno', 'zombi'];
export const RECIPES = [], MODELS = {}, ICONS = {};
const got = await Promise.allSettled(IDS.map(id => import(`./models/${id}.js`)));
got.forEach((r, i) => {
  if (r.status !== 'fulfilled' || !r.value.RECIPE) { if (r.status === 'rejected' && !/Failed to fetch|404|Cannot find/i.test(r.reason?.message || '')) console.warn('receta', IDS[i], r.reason); return; }
  const R0 = r.value.RECIPE; if (!R0.models || R0.models.length !== 10) { console.warn('receta incompleta', IDS[i]); return; }
  RECIPES.push(R0); MODELS[R0.id] = R0.models; Object.assign(ICONS, R0.icons || {});
});
export const has = id => !!MODELS[id];

// ---------- materiales y luz ----------
const MAT = {
  m: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: 0 }),
  g: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .26, metalness: 0 }),
  x: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .38, metalness: .55 }),
};
// variantes por pieza: 1 = calentándose (rojiza), 2 = quemada (casi negra)
const HOT = {}, BURNT = {};
for (const k in MAT) { HOT[k] = MAT[k].clone(); HOT[k].color.set('#ffb08a'); HOT[k].emissive.set('#5a1000'); BURNT[k] = MAT[k].clone(); BURNT[k].color.set('#3a2c24'); BURNT[k].roughness = .95; }
function lights(sc) {
  sc.add(new THREE.HemisphereLight(0xfff4e0, 0x6a3a20, 1.25));
  const k = new THREE.DirectionalLight(0xfff1dc, 2.4); k.position.set(-.55, .8, 1); sc.add(k);
  const f = new THREE.DirectionalLight(0xffd9b0, .55); f.position.set(.8, -.3, .7); sc.add(f);
  const r = new THREE.DirectionalLight(0xffffff, 1.6); r.position.set(.5, .9, -1); sc.add(r);
  const r2 = new THREE.DirectionalLight(0xfff0d8, 1.2); r2.position.set(-.9, .2, -1); sc.add(r2);   // contraluz por los dos lados: dibuja el canto de cada comida
}

// ---------- constructor de modelos ----------
const col = h => new THREE.Color(h);
function hsh(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
const Q = { sw: 28, sh: 20, k: 1, cc: 8, cr: 20, tr: 12, bs: 5, cs: 28, big: .6, min: .3 };   /* detalle de la comida (ver Builder) */
/* cuánto detalle merece una pieza según su tamaño (1 = el radio de la comida): las grandes quedan igual, las diminutas
   (granos, semillas, ojitos de pocos píxeles) llevan menos caras, que de todos modos no se alcanzan a ver */
const qf = (r, o) => { const sc = o && o.s ? (Array.isArray(o.s) ? Math.max(...o.s) : o.s) : 1, z = Math.abs(r * sc); return Math.max(Q.min, Math.min(1, Math.sqrt(z / Q.big))); };
class Builder {
  constructor() { this.parts = { m: [], g: [], x: [] }; }
  // o: {p:[x,y,z], r:[x,y,z], s:[x,y,z]|n, c:color, c2:color, ax:'y'|'x'|'z'|'r', n:ruido, mat:'m'|'g'|'x'}
  add(geo, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r || [0, 0, 0])));
    const s = o.s == null ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s;
    m.compose(new THREE.Vector3(...(o.p || [0, 0, 0])), q, new THREE.Vector3(...s)); g.applyMatrix4(m);
    const P = g.attributes.position, n = P.count, C = new Float32Array(n * 3), a = col(o.c || '#ccc'), b = o.c2 ? col(o.c2) : null;
    g.computeBoundingBox(); const bb = g.boundingBox, cx = (bb.min.x + bb.max.x) / 2, cy = (bb.min.y + bb.max.y) / 2, ext = Math.max(1e-4, (bb.max.x - bb.min.x) / 2, (bb.max.y - bb.min.y) / 2);
    const tmp = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i); tmp.copy(a);
      if (b) {
        let t = 0; const ax = o.ax || 'y';
        if (ax === 'y') t = (bb.max.y - y) / Math.max(1e-4, bb.max.y - bb.min.y);
        else if (ax === 'x') t = (x - bb.min.x) / Math.max(1e-4, bb.max.x - bb.min.x);
        else if (ax === 'z') t = (bb.max.z - z) / Math.max(1e-4, bb.max.z - bb.min.z);
        else t = Math.min(1, Math.hypot(x - cx, y - cy) / ext);
        tmp.lerp(b, Math.pow(Math.max(0, Math.min(1, t)), o.k || 1));
      }
      if (o.n) { const v = 1 + (hsh(x * 9, y * 9, z * 9) - .5) * o.n; tmp.r *= v; tmp.g *= v; tmp.b *= v; }
      C[i * 3] = tmp.r; C[i * 3 + 1] = tmp.g; C[i * 3 + 2] = tmp.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); if (g.attributes.uv) g.deleteAttribute('uv');
    this.parts[o.mat || 'm'].push(g); return this;
  }
  // formas
  /* detalle de las formas: la comida mide ~60 px en pantalla; más caras que esto no se ven y frenaban el celular */
  sph(r, o) { const f = qf(r, o); return this.add(new THREE.SphereGeometry(r, Math.max(8, Math.round(Q.sw * f)), Math.max(6, Math.round(Q.sh * f))), o); }
  cyl(rt, rb, h, o, seg = 28) { return this.add(new THREE.CylinderGeometry(rt, rb, h, Math.max(6, Math.round(seg * Q.k * qf(Math.max(rt, rb), o))), 1), o); }
  cap(r, len, o) { const f = qf(r, o); return this.add(new THREE.CapsuleGeometry(r, len, Math.max(3, Math.round(Q.cc * f)), Math.max(8, Math.round(Q.cr * f))), o); }
  tor(R0, r, arc, o) { const f = qf(R0, o); return this.add(new THREE.TorusGeometry(R0, r, Math.max(5, Math.round(Q.tr * qf(r * 4, o))), Math.max(8, Math.round(40 * Q.k * f * (arc ?? Math.PI * 2) / (Math.PI * 2) + (arc ? 4 : 0))), arc ?? Math.PI * 2), o); }
  box(w, h, d, o) { return this.add(new THREE.BoxGeometry(w, h, d), o); }
  lathe(pts, o, seg = 32) { return this.add(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), Math.max(8, Math.round(seg * Q.k))), o); }
  // "inflado": extruye un contorno 2D con bordes redondeados (pan, masa, carne...)
  puff(pts, depth, bev, o) {
    const sh = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * .9, bevelSegments: Q.bs, curveSegments: Q.cs });
    g.translate(0, 0, -depth / 2); return this.add(g, o);
  }
  // cara: y, z de la superficie al centro; sph = radio si la cara va sobre una esfera; s = escala; ink = color de ojos
  face(m, o = {}) {
    const s = o.s || 1, y0 = o.y || 0, x0 = o.x || 0, ink = o.ink || '#2b1408', sp = o.sph;
    const zAt = (x, y) => sp ? Math.sqrt(Math.max(0, sp * sp - (x - x0) ** 2 - (y - (o.cy ?? y0)) ** 2)) + (o.z || 0) - sp : (o.z || 0);
    const ex = .26 * s, ey = y0 + .06 * s;
    for (const d of [-1, 1]) {
      const x = x0 + d * ex, z = zAt(x, ey);
      if (m === 1) this.tor(.075 * s, .022 * s, Math.PI, { p: [x, ey - .02 * s, z + .01], r: [0, 0, Math.PI], c: ink, mat: 'g' });
      else {
        const k = m === 2 ? 1.35 : 1;
        this.sph(.075 * s * k, { p: [x, ey, z], s: [1, 1.3, .55], c: ink, mat: 'g' });
        this.sph(.028 * s * k, { p: [x - .025 * s, ey + .045 * s * k, z + .04 * s], c: '#ffffff', mat: 'g' });
      }
      const cz = zAt(x0 + d * .42 * s, y0 - .1 * s);
      this.sph(.075 * s, { p: [x0 + d * .42 * s, y0 - .1 * s, cz - .01], s: [1.25, .75, .35], c: o.cheek || '#ff8f8f', mat: 'm' });
    }
    const mz = zAt(x0, y0 - .14 * s);
    if (m === 2) this.tor(.05 * s, .022 * s, Math.PI * 2, { p: [x0, y0 - .16 * s, mz], c: ink, mat: 'g' });
    else this.tor(.09 * s, .024 * s, Math.PI, { p: [x0, y0 - .08 * s, mz + .005], r: [0, 0, Math.PI], c: ink, mat: 'g' });
    return this;
  }
  done() {
    const out = {};
    for (const k in this.parts) { const L = this.parts[k]; if (L.length) out[k] = merge(L); }
    return out;
  }
}
function merge(L) {
  let n = 0; for (const g of L) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
  for (const g of L) { if (!g.attributes.normal) g.computeVertexNormals(); P.set(g.attributes.position.array, o); N.set(g.attributes.normal.array, o); C.set(g.attributes.color.array, o); o += g.attributes.position.count * 3; }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('color', new THREE.BufferAttribute(C, 3));
  r.computeBoundingSphere(); return r;
}
export const shapes = { THREE, Shape: THREE.Shape };
// el modelo 3D real de una comida, para que el mesero y los comensales lleven lo mismo que se cocinó en la olla
// (geometría compartida; ghost = transparente, para mostrar lo que alguien está pidiendo)
const GHOST = {}, LIT = {}; for (const k in MAT) { GHOST[k] = MAT[k].clone(); GHOST[k].transparent = true; GHOST[k].opacity = .38; GHOST[k].depthWrite = false; GHOST[k].color.setScalar(1.25); LIT[k] = MAT[k].clone(); LIT[k].color.setScalar(1.15); }   // fuera de la olla la luz es más tenue: color subido para que la comida se vea viva
const FOOD_OL = new THREE.MeshBasicMaterial({ color: 0x2b1408, side: THREE.BackSide });
export function foodModel(menu, t, ghost) {
  if (!MODELS[menu]?.[t]) return null; const G = geoFor(menu, t, 0), g = new THREE.Group(); let r = 0;
  for (const k in G) { g.add(new THREE.Mesh(G[k], (ghost ? GHOST : LIT)[k])); if (!ghost) { const ol = new THREE.Mesh(G[k], FOOD_OL); ol.scale.setScalar(1.07); g.add(ol); } const b = G[k].boundingSphere; r = Math.max(r, b.radius + b.center.length()); }   /* contorno oscuro: se lee sólida, como en la olla */
  g.userData.r = r || 1; return g;
}

export function _setQ(q) { Object.assign(Q, q); for (const k in GEO) delete GEO[k]; }   /* pruebas */
// GEO[menu][tipo][expresión] = {m, g, x}
const GEO = {};
function geoFor(menu, t, m) {
  const G = GEO[menu] || (GEO[menu] = []), T = G[t] || (G[t] = []);
  if (!T[m]) { const b = new Builder(); try { MODELS[menu][t].build(b, m, THREE); } catch (e) { console.error('modelo', menu, t, e); b.sph(1, { c: '#ccc' }); } T[m] = b.done(); }
  return T[m];
}

// ---------- render: paila de greda en 3D, cámara en perspectiva desde arriba, sombras reales ----------
const canvas = document.createElement('canvas');
export const glCanvas = canvas;   /* el juego lo muestra directo, en capas, en vez de copiarlo cada cuadro */
const ren = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); ren.debug.checkShaderErrors = false;   /* preguntar por errores frena todo hasta que el celular termina de compilar */   /* sin preserveDrawingBuffer: cada imagen se copia al lienzo del juego en el mismo instante; guardarla costaba una copia extra por cuadro en celular */
ren.setClearColor(0, 0); ren.outputColorSpace = THREE.SRGBColorSpace; ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.05;
let RF = 0; const MOB3 = matchMedia('(pointer: coarse)').matches || innerWidth < 760;
ren.shadowMap.enabled = true; ren.shadowMap.type = MOB3 ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;   /* celular: sombra más simple */
const ZW = -100;                      // pared del fondo de la paila
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xfff4e0, 0x6a3a20, 1.05));
const key = new THREE.DirectionalLight(0xfff1dc, 2.5); key.castShadow = true;
key.position.set(W / 2 - 260, -H / 2 + 420, 700); key.target.position.set(W / 2, -H / 2, ZW); scene.add(key, key.target);
Object.assign(key.shadow.camera, { left: -420, right: 420, top: 420, bottom: -420, near: 100, far: 1600 }); key.shadow.camera.updateProjectionMatrix();
{ const mob = matchMedia('(pointer: coarse)').matches; key.shadow.mapSize.set(mob ? 512 : 1024, mob ? 512 : 1024); } key.shadow.radius = 4; key.shadow.bias = -.002;
const fill = new THREE.DirectionalLight(0xffd9b0, .5); fill.position.set(W + 300, -H, 500); scene.add(fill);
const rim = new THREE.DirectionalLight(0xffffff, .9); rim.position.set(W / 2 + 200, 400, -600); scene.add(rim);
// interior de la paila: pared del fondo, piso y paredes laterales, de greda con textura
// Cada receta tiene su recipiente: colores de pared, lo que sube desde el fondo y el fuego.
export const POTS = {
  fonda:       { a: '#b8643a', b: '#7a3a1e', l: '#c8741f', lt: '#dc9334', e: '#2a0e00', f: '#ff7a2a', fi: 1, liq: 'el caldo', rim: ['#c8693a', '#8a3d1e'] },
  once:        { a: '#f4eee4', b: '#bdb3a2', l: '#efe6d4', lt: '#fff8ea', e: '#1a1410', f: '#ffb36a', fi: .35, liq: 'la leche', rim: ['#ffffff', '#3a64b0'] },
  parrilla:    { a: '#5a5a5e', b: '#202024', l: '#7a1a08', lt: '#ff6a1a', e: '#8a2000', f: '#ff4a1a', fi: 1.6, liq: 'la brasa', rim: ['#6a6a70', '#26262a'] },
  campo:       { a: '#dcb46a', b: '#94702f', l: '#e2bf3c', lt: '#f4d860', e: '#2a1e00', f: '#ff9a3a', fi: .8, liq: 'la crema de choclo', rim: ['#e6c67a', '#9a7430'] },
  almuerzo:    { a: '#4a7cc0', b: '#20406e', l: '#d6992e', lt: '#ecb84e', e: '#2a1400', f: '#ff8a3a', fi: .9, liq: 'la cazuela', rim: ['#f2f4f8', '#2f5a9a'] },
  sangucheria: { a: '#c2c6cc', b: '#6e747a', l: '#e2b028', lt: '#f6d050', e: '#3a2600', f: '#ff9a2a', fi: 1, liq: 'el aceite', rim: ['#dadde2', '#7f858c'] },
  costa:       { a: '#3a8ab2', b: '#173f5a', l: '#1a6f94', lt: '#46b4cc', e: '#001a24', f: '#7fd0ff', fi: .25, liq: 'el mar', rim: ['#f4f1e6', '#2a6f98'] },
  dulces:      { a: '#f4b2c0', b: '#b8667a', l: '#9a501a', lt: '#c4782e', e: '#2a1000', f: '#ffa0b0', fi: .5, liq: 'el manjar', rim: ['#ffd6df', '#c8607c'] },
  sur:         { a: '#7a7468', b: '#36322c', l: '#6e7a3a', lt: '#93a04e', e: '#101400', f: '#ff6a2a', fi: 1.3, liq: 'el curanto', rim: ['#8e887c', '#45403a'] },
  arabe:       { a: '#c8803a', b: '#6a3a14', l: '#d8a040', lt: '#f0c060', e: '#2a1400', f: '#ff9a3a', fi: 1, liq: 'el caldo de especias', rim: ['#e0b060', '#8a5a1e'] },
  china:       { a: '#b02a2a', b: '#4a0e0e', l: '#a8541a', lt: '#d07a2a', e: '#2a0a00', f: '#ff6a2a', fi: 1.2, liq: 'la salsa de soya', rim: ['#3a3a3e', '#141416'] },
  japon:       { a: '#3a3a44', b: '#141418', l: '#c89a5a', lt: '#e8c080', e: '#2a1800', f: '#ff9a4a', fi: .7, liq: 'el caldo de ramen', rim: ['#c83a2a', '#1a1a1e'] },
  alien:       { a: '#5a6a8a', b: '#1a2038', l: '#5aff6a', lt: '#b8ff7a', e: '#003a10', f: '#7affd8', fi: .9, liq: 'la baba espacial', rim: ['#c8d4e8', '#6a3ad0'] },
  infierno:    { a: '#3a1410', b: '#120404', l: '#ff4a10', lt: '#ffb020', e: '#5a0a00', f: '#ff3a10', fi: 1.8, liq: 'la lava', rim: ['#5a1a10', '#ff6a1a'] },
  zombi:       { a: '#5a6a4a', b: '#1e2618', l: '#7aa83a', lt: '#b0d84a', e: '#142000', f: '#9aff5a', fi: .6, liq: 'el caldo de pantano', rim: ['#8a8a78', '#4a2a5a'] },
  pascua:      { a: '#c03a40', b: '#6e161c', l: '#b07a54', lt: '#d4a070', e: '#2a1000', f: '#ffb060', fi: .8, liq: 'la cola de mono', rim: ['#f0e0a8', '#2f7a3a'] },
};
let potId = '';
function clay(w, h, sx, sy, dark, th = { ...POTS.fonda, a: '#9aa2ac', b: '#3a4048' }) {
  const g = new THREE.PlaneGeometry(w, h, sx, sy), P = g.attributes.position, C = new Float32Array(P.count * 3), a = col(th.a).multiplyScalar(dark ? .5 : .7), b = col(th.b).multiplyScalar(dark ? .45 : .7), t = new THREE.Color();
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i) / w + .5, y = P.getY(i) / h + .5, edge = Math.min(x, 1 - x) * 2;
    t.copy(a).lerp(b, Math.min(1, (1 - edge) * .55 + (1 - y) * .35)); const v = 1 + (hsh(x * 40, y * 40, 1) - .5) * .12; t.r *= v; t.g *= v; t.b *= v;
    C.set([t.r, t.g, t.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g;
}
// la pared del fondo es semitransparente: deja ver el escenario de cada receta detrás de la paila
const potM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 });
const backM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, transparent: true, opacity: .8, depthWrite: false });   // adentro de una olla: se ve la pared, apenas el escenario
const pot = new THREE.Group(); scene.add(pot);
const back = new THREE.Mesh(clay(W + 40, H + 80, 30, 40), backM); back.position.set(W / 2, -H / 2 + 20, ZW); back.receiveShadow = true; pot.add(back);
const floor = new THREE.Mesh(clay(W + 40, 260, 30, 12, true), potM); floor.rotation.x = -Math.PI / 2; floor.position.set(W / 2, -H, ZW + 130); floor.receiveShadow = true; pot.add(floor);
const sides = [0, 1].map(sd => { const wl = new THREE.Mesh(clay(260, H + 80, 12, 40, true), backM); wl.rotation.y = sd ? -Math.PI / 2 : Math.PI / 2; wl.position.set(sd ? W : 0, -H / 2 + 20, ZW + 130); wl.receiveShadow = true; pot.add(wl); return wl; });
// caldo hirviendo: sube desde el fondo (presión del juego) y burbujea
const liqM = new THREE.MeshStandardMaterial({ color: '#c8741f', roughness: .18, metalness: 0, transparent: true, opacity: .88, emissive: '#2a0e00' });
const liq = new THREE.Mesh(new THREE.BoxGeometry(W + 6, 1, 260, 24, 1, 8), liqM); liq.position.set(W / 2, -H, ZW + 130); liq.receiveShadow = true; scene.add(liq);
const topG = new THREE.PlaneGeometry(W + 6, 260, 40, 14); topG.rotateX(-Math.PI / 2);
const liqTop = new THREE.Mesh(topG, new THREE.MeshStandardMaterial({ color: '#dc9334', roughness: .1, transparent: true, opacity: .92, emissive: '#3a1400' })); liqTop.position.set(W / 2, -H, ZW + 130); scene.add(liqTop);
const topBase = Float32Array.from(topG.attributes.position.array);
let _lqT = -1;
const bubM = new THREE.MeshStandardMaterial({ color: '#fff0c8', roughness: .1, transparent: true, opacity: .8 });
const bubs = Array.from({ length: 18 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), bubM); m.userData = { x: hsh(i, 3, 1) * W, z: ZW + 10 + hsh(i, 5, 2) * 150, ph: hsh(i, 7, 3) }; scene.add(m); return m; });
const POP = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), bubM); m.userData = { a: i / 9, v: .5 + Math.random() * .6, x: Math.random() * W, z: ZW + 20 + Math.random() * 140 }; scene.add(m); return m; });
const BOIL = Array.from({ length: 5 }, () => ({ x: Math.random() * W, z: ZW + 30 + Math.random() * 120, p: Math.random(), v: .6 + Math.random() * .7 }));
const steamTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const STEAM = Array.from({ length: 8 }, (_, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false, opacity: 0 })); m.userData = { a: i / 8, v: .25 + Math.random() * .2, x: Math.random() * W, ph: Math.random() }; scene.add(m); return m; });
const fire = new THREE.PointLight('#ff7a2a', 0, 520, 1.6); fire.position.set(W / 2, -H - 30, ZW + 60); scene.add(fire);
/* cuento en la pared: las siluetas se arman en una imagen aparte (20 veces por segundo, un solo dibujo) y esa imagen se
   pega muy suave en la pared del fondo. Así las piezas no se transparentan entre ellas y casi no cuesta */
const MUR = (() => {
  const RW = 608, RH = 480, rt = new THREE.WebGLRenderTarget(RW, RH, { depthBuffer: false, samples: 0 }), sc = new THREE.Scene(), oc = new THREE.OrthographicCamera(0, CW, 0, CH, -1, 1);
  const pm = new THREE.ShaderMaterial({ uniforms: { t: { value: null } }, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute float al;varying vec2 u;varying float a;void main(){u=uv;a=al;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D t;varying vec2 u;varying float a;void main(){vec4 q=texture2D(t,u);gl_FragColor=vec4(q.rgb,q.a*a);}' });
  const dm = new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture }, o: { value: 0 }, k: { value: new THREE.Vector3() } }, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D t;uniform float o;uniform vec3 k;varying vec2 u;void main(){vec2 e=smoothstep(vec2(0.),vec2(.09,.07),u)*smoothstep(vec2(0.),vec2(.09,.05),1.-u);vec4 q=texture2D(t,u);float l=dot(q.rgb,vec3(.3,.59,.11))/max(q.a,.01);float a=q.a*o*e.x*e.y*(1.-.22*l);gl_FragColor=vec4(k*a,a);}' });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(W - 6, (W - 6) * CH / CW), dm); pl.position.set(W / 2, -244, ZW + 6); pl.renderOrder = 1; pl.visible = false; scene.add(pl);
  let me = null, e = null, kx = null, last = -1, P = 0;
  const arma = x => {
    if (me) { sc.remove(me); me.geometry.dispose(); pm.uniforms.t.value?.dispose(); } e = x; const K = .75, D = x.parts, ord = D.map((d, i) => i).sort((a, b) => D[b].h - D[a].h), AW = 1024, at = []; let px = 0, py = 0, rh = 0;
    for (const i of ord) { const w = Math.ceil(D[i].w * 2 * K), h = Math.ceil(D[i].h * 2 * K); if (px + w + 2 > AW) { px = 0; py += rh + 2; rh = 0; } at[i] = [px, py, w, h]; px += w + 2; rh = Math.max(rh, h); }
    const AH = Math.ceil((py + rh) / 4) * 4, cv = document.createElement('canvas'); cv.width = AW; cv.height = AH; const c = cv.getContext('2d'); D.forEach((d, i) => c.drawImage(d.cv, ...at[i]));
    const tx = new THREE.CanvasTexture(cv); tx.flipY = false; tx.colorSpace = THREE.NoColorSpace; tx.generateMipmaps = false; tx.minFilter = THREE.LinearFilter; pm.uniforms.t.value = tx;
    const n = D.length, g = new THREE.BufferGeometry(), uv = new Float32Array(n * 8), ix = []; at.forEach(([a, b, w, h], i) => { uv.set([a / AW, b / AH, (a + w) / AW, b / AH, (a + w) / AW, (b + h) / AH, a / AW, (b + h) / AH], i * 8); ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 12), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('al', new THREE.BufferAttribute(new Float32Array(n * 4), 1).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix); me = new THREE.Mesh(g, pm); me.frustumCulled = false; sc.add(me);
  };
  return { put(x, p, op) {   /* x: escena de cuentos.js; p: avance del cuento; op: qué tan visible */
    if (!x) { pl.visible = false; return; } if (x !== e) { arma(x); P = p; last = -1; } pl.visible = true; dm.uniforms.o.value = op; if (x !== kx) { kx = x; const n = parseInt(x.c[0].slice(1), 16); dm.uniforms.k.value.set((n >> 16 & 255) / 340, (n >> 8 & 255) / 340, (n & 255) / 340); } pl._p = p;
  }, tick(t) {
    if (!pl.visible || !me || (last >= 0 && Math.abs(t - last) < .048)) return; P += (pl._p - P) * (last < 0 ? 1 : Math.min(1, Math.abs(t - last) * 1.2)); last = t;
    const A = me.geometry.attributes, q = A.position.array, al = A.al.array; e.parts.forEach((d, i) => { const v = pone(d, t, P), c = Math.cos(v.r), s = Math.sin(v.r), x0 = -d.ax * v.sx, x1 = (d.w - d.ax) * v.sx, y0 = -d.ay * v.sy, y1 = (d.h - d.ay) * v.sy, k = i * 12;
      q[k] = v.x + x0 * c - y0 * s; q[k + 1] = v.y + x0 * s + y0 * c; q[k + 3] = v.x + x1 * c - y0 * s; q[k + 4] = v.y + x1 * s + y0 * c; q[k + 6] = v.x + x1 * c - y1 * s; q[k + 7] = v.y + x1 * s + y1 * c; q[k + 9] = v.x + x0 * c - y1 * s; q[k + 10] = v.y + x0 * s + y1 * c;
      al[i * 4] = al[i * 4 + 1] = al[i * 4 + 2] = al[i * 4 + 3] = Math.max(0, Math.min(1, v.a)); }); A.position.needsUpdate = A.al.needsUpdate = true;
    const au = ren.shadowMap.autoUpdate, nu = ren.shadowMap.needsUpdate; ren.shadowMap.autoUpdate = ren.shadowMap.needsUpdate = false; ren.setRenderTarget(rt); ren.clear(); ren.render(sc, oc); ren.setRenderTarget(null); ren.shadowMap.autoUpdate = au; ren.shadowMap.needsUpdate = nu;
  } };
})();
export const mural = (x, p = 0, op = .3) => MUR.put(x, p, op);
function setPot(id) {
  if (potId === id) return; potId = id; const th = { ...(POTS[id] || POTS.fonda), a: '#9aa2ac', b: '#3a4048' };   // olla de metal para todas: acero por dentro
  for (const m of [back, floor, ...sides]) { const old = m.geometry, p = old.parameters; m.geometry = clay(p.width, p.height, p.widthSegments, p.heightSegments, m !== back, th); old.dispose(); }
  liqM.color.set(th.l); liqM.emissive.set(th.e); liqTop.material.color.set(th.lt); liqTop.material.emissive.set(th.e); fire.color.set(th.f); fire.userData.k = th.fi;
}
// curiosidades del caldo: de vez en cuando algo chistoso sale a flote (patito, periscopio, burbuja con ojos)
const CU = (() => {
  const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .35, ...o }), sph = new THREE.SphereGeometry(1, 16, 12), g = {};
  { const d = new THREE.Group(), y = M('#ffd21e'); d.add(new THREE.Mesh(sph, y)); d.children[0].scale.set(1.25, .8, 1);
    const h = new THREE.Mesh(sph, y); h.scale.setScalar(.6); h.position.set(.65, .85, 0); d.add(h);
    const b = new THREE.Mesh(new THREE.ConeGeometry(.28, .5, 10), M('#ff7a1a')); b.rotation.z = -Math.PI / 2; b.position.set(1.35, .8, 0); d.add(b);
    for (const z of [-.3, .3]) { const e = new THREE.Mesh(sph, M('#111')); e.scale.setScalar(.1); e.position.set(.95, 1.05, z); d.add(e); }
    d.scale.setScalar(13); g.pato = d; }
  { const d = new THREE.Group(), gr = M('#5a6068', { metalness: .6 }); const tb = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, 3, 10), gr); tb.position.y = 1.5; d.add(tb);
    const hd = new THREE.Mesh(new THREE.BoxGeometry(.5, .5, 1), gr); hd.position.set(0, 3.1, .3); d.add(hd);
    const ln = new THREE.Mesh(new THREE.CircleGeometry(.2, 14), M('#9adcff', { emissive: '#2a6a9a' })); ln.position.set(0, 3.1, .81); d.add(ln); d.scale.setScalar(11); g.peri = d; }
  { const d = new THREE.Group(); d.add(new THREE.Mesh(sph, M('#e8f6ff', { transparent: true, opacity: .55, roughness: .05 })));
    for (const x of [-.3, .3]) { const w = new THREE.Mesh(sph, M('#fff')); w.scale.setScalar(.25); w.position.set(x, .2, .85); d.add(w); const p = new THREE.Mesh(sph, M('#111')); p.scale.setScalar(.12); p.position.set(x, .2, 1.06); d.add(p); }
    d.scale.setScalar(16); g.burbuja = d; }
  for (const k in g) { g[k].visible = false; scene.add(g[k]); }
  return { g, cur: null, t: 0, next: 9 };
})();
function curio(top, t, dt, on) {
  const c = CU; if (!c.cur) { c.next -= dt; if (c.next > 0 || !on || top < -H + 40) return; const ks = Object.keys(c.g); c.cur = ks[Math.floor(Math.random() * ks.length)]; c.t = 0; c.x = Math.random() < .5 ? -30 : W + 30; c.g[c.cur].visible = true; }
  const k = c.cur, o = c.g[k], z = ZW + 70; c.t += dt; const u = c.t;
  if (k === 'pato') { const dir = c.x < 0 ? 1 : -1, x = c.x + dir * u * 55; o.position.set(x, top + 4 + Math.sin(u * 3) * 2, z); o.rotation.set(0, dir > 0 ? 0 : Math.PI, Math.sin(u * 4) * .12); if (x < -40 || x > W + 40) c.cur = null; }
  else if (k === 'peri') { const up = u < 1 ? u : u < 4 ? 1 : Math.max(0, 5 - u); o.position.set(W * .62, top - 36 + up * 36, z); o.rotation.y = u > 1 && u < 4 ? Math.sin((u - 1) * 2.1) * 1.3 : 0; if (u > 5) c.cur = null; }
  else { const s = u < 2.2 ? Math.min(1, u * 1.5) * (1 + u * .12) : 0; o.position.set(W * .35, top + 8 + u * 6, z); o.scale.setScalar(16 * s); if (u > 2.2) c.cur = null; }
  if (!c.cur) { o.visible = false; if (k === 'burbuja') o.scale.setScalar(16); c.next = 10 + Math.random() * 10; }
}
let _cuT = 0;
function liquid(lvl, t, heat) {
  { const dt = Math.min(.1, Math.max(0, t - _cuT)); _cuT = t; curio(-H + Math.max(.5, lvl), t, dt, lvl > 30); }
  const h = Math.max(.5, lvl), on = lvl > .5; liq.visible = liqTop.visible = on;
  fire.intensity = 2.2e4 * (fire.userData.k ?? 1) * (.7 + .3 * Math.sin(t * 9) * Math.sin(t * 5.3)) * (1 + heat);
  if (!on) { bubs.forEach(b => b.visible = false); return; }
  liq.scale.y = h; liq.position.y = -H + h / 2; liqTop.position.y = -H + h + .5;
  /* la superficie se mueve 60 veces por segundo, no más: a 120 Hz se rehacía el doble (y hervía al doble de velocidad) */
  const fr = _lqT < 0 || t < _lqT ? 1 / 60 : t - _lqT; if (fr < 1 / 72) return; _lqT = t; const st = Math.min(.05, fr);
  const P = topG.attributes.position;
  // hervor: borbotones que se inflan y revientan en puntos que cambian, sobre un oleaje suave (sin dibujo regular)
  for (const b of BOIL) { b.p += st * b.v * (1 + heat); if (b.p > 1) { b.p = 0; b.x = 20 + Math.random() * (W - 40); b.z = ZW + 30 + Math.random() * 120; } }
  const BB = MOB3 ? BOIL.slice(0, 3) : BOIL;
  for (let i = 0; i < P.count; i++) { const x = topBase[i * 3], z = topBase[i * 3 + 2], wz = z + ZW + 130; let y = Math.sin(x * .021 + t * 1.7) * .7 + Math.sin(z * .033 - t * 1.3 + x * .011) * .6;
    for (const b of BB) { const d2 = ((x + W / 2) - b.x) ** 2 + (wz - b.z) ** 2, k = Math.sin(b.p * Math.PI); y += k * 7 * Math.exp(-d2 / 260); } P.setY(i, y); }
  P.needsUpdate = true; topG.computeVertexNormals();
  bubs.forEach((b, i) => { const u = b.userData, c = (t * (.35 + u.ph * .6) + u.ph * 7) % 1, y = -H + c * h; b.visible = h > 8 && c < .97; const r = 1.5 + u.ph * 3.5 + (c > .88 ? (c - .88) * 50 : 0); b.scale.setScalar(r); b.position.set(u.x + Math.sin(t * 3 + i) * 3, y, u.z); });
  // burbujas que revientan arriba: cúpulas que crecen sobre la superficie y desaparecen
  for (const q of POP) { const u = q.userData; u.a += st * u.v * (1 + heat); if (u.a > 1) { u.a = 0; u.x = 15 + Math.random() * (W - 30); u.z = ZW + 20 + Math.random() * 140; } const k = u.a < .85 ? u.a / .85 : 0; q.scale.set(2 + k * 9, 1 + k * 7, 2 + k * 9); q.position.set(u.x, -H + h + 1, u.z); q.visible = h > 8 && k > 0; }
  // vapor que sube desde la superficie
  for (const v of STEAM) { const u = v.userData; u.a += st * u.v; if (u.a > 1) { u.a = 0; u.x = 30 + Math.random() * (W - 60); } v.position.set(u.x + Math.sin(t + u.ph) * 10, -H + h + u.a * 120, ZW + 60 + u.ph * 40); v.scale.setScalar(30 + u.a * 60); v.material.opacity = Math.sin(u.a * Math.PI) * .22; v.visible = h > 20; }
}
// cámara: perspectiva suave, un poco desde arriba; el plano de juego (z=ZP) llena el lienzo
const ZP = -50, FOV = 24, TILT = .16;
const cam = new THREE.PerspectiveCamera(FOV, W / H, 50, 5000);
const dist = (H / 2) / Math.tan(FOV / 2 * Math.PI / 180) * 1.03;
cam.position.set(W / 2, -H / 2 + Math.sin(TILT) * dist, ZP + Math.cos(TILT) * dist); cam.lookAt(W / 2, -H / 2, ZP);
cam.updateMatrixWorld();
const pool = [];
function slot(i) {
  if (!pool[i]) { const g = new THREE.Group(), ms = {}, os = {}; for (const k in MAT) { const me = new THREE.Mesh(undefined, MAT[k]); me.castShadow = true; me.receiveShadow = true; me.visible = false; g.add(me); ms[k] = me;
      const ol = new THREE.Mesh(undefined, OUTLINE); ol.scale.setScalar(1.075); ol.visible = false; ol.renderOrder = -1; g.add(ol); os[k] = ol; } scene.add(g); pool[i] = { g, ms, os }; }
  return pool[i];
}
// contorno de cada comida: casco invertido oscuro (se ve solo por el borde), la separa del fondo y de las demás
const OUTLINE = new THREE.MeshBasicMaterial({ color: 0x2b1408, side: THREE.BackSide });
const zOf = r => ZW + r * .95;
// Proyecta un punto del mundo del juego (x, y) a coordenadas del lienzo 2D (W×H), en la profundidad z de una pieza de radio r.
const v3 = new THREE.Vector3();
export function proj(x, y, r = 30) { v3.set(x, -y, zOf(r)).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }
// Inversa en x: de la x del lienzo a la x del mundo, a la altura y (para apuntar).
export function unprojX(sx, y, r = 30) { const [a] = proj(0, y, r), [b] = proj(W, y, r); return (sx - a) / (b - a) * W; }
// list: [{t, x, y, a, s, sq, m, id}] en coordenadas del mundo (W×H)
export function render(menu, list, pw, ph, time, env = {}) {
  if (MOB3) { ren.shadowMap.autoUpdate = false; if ((RF = (RF + 1) % 2) === 0) ren.shadowMap.needsUpdate = true; }   // celular: sombra de la comida cada 2 cuadros
  setPot(menu);
  liquid(env.lvl || 0, time, env.heat || 0);
  if (canvas.width !== pw || canvas.height !== ph) ren.setSize(pw, ph, false);
  let i = 0;
  for (const o of list) {
    const p = slot(i++), geo = geoFor(menu, o.t, o.m || 0), r = R[o.t] * (o.s ?? 1), sq = (o.sq || 0) + (env.beat || 0) * .07 * (hsh(o.id || 0, 3, 4) > .5 ? 1 : -.6), id = o.id || 0;   // la comida también baila al ritmo
    p.g.visible = true; p.g.position.set(o.x, -o.y, zOf(R[o.t]));
    p.g.rotation.set(.22 + Math.sin(time * 1.3 + id) * .05, (hsh(id, 1, 2) - .5) * .7 + Math.sin(time * .9 + id * 1.7) * .12, -(o.a || 0), 'ZYX');
    p.g.scale.set(r * (1 + sq), r * (1 - sq), r);
    const V = o.b === 2 ? BURNT : o.b === 1 ? HOT : MAT;
    for (const k in MAT) { const me = p.ms[k], ol = p.os[k]; me.material = V[k]; if (geo[k]) { me.geometry = ol.geometry = geo[k]; me.visible = true; ol.visible = false; } else me.visible = ol.visible = false; }   // contorno apagado: aplanaba la comida
  }
  for (; i < pool.length; i++) pool[i].g.visible = false;
  MUR.tick(time); ren.render(scene, cam); return canvas;
}

// ---------- imágenes de cada pieza (siguiente, menús, portada, cadena, compartir) ----------
const sScene = new THREE.Scene(); lights(sScene);
const sCam = new THREE.OrthographicCamera(-1.18, 1.18, 1.18, -1.18, -10, 10); sCam.position.z = 5;
const sG = new THREE.Group(); sScene.add(sG); const sMs = {}; for (const k in MAT) { const me = new THREE.Mesh(undefined, MAT[k]); sG.add(me); sMs[k] = me; }
sG.rotation.set(.3, -.45, 0);
export function sprites(menu, SS = 3, pad = 1.12) {
  const prev = [canvas.width, canvas.height];
  const SPR = [0, 1, 2].map(m => MODELS[menu].map((_, t) => {
    const s = Math.ceil(R[t] * 2 * SS * pad + 6);
    ren.setSize(s, s, false); sCam.left = sCam.bottom = -s / (2 * SS * R[t]); sCam.right = sCam.top = s / (2 * SS * R[t]); sCam.updateProjectionMatrix();
    const geo = geoFor(menu, t, m); for (const k in MAT) { sMs[k].visible = !!geo[k]; if (geo[k]) sMs[k].geometry = geo[k]; }
    ren.render(sScene, sCam);
    const o = document.createElement('canvas'); o.width = o.height = s; o.getContext('2d').drawImage(canvas, 0, 0); o.is3d = true; return o;
  }));
  ren.setSize(prev[0] || 1, prev[1] || 1, false);
  return { SPR, URLS: SPR[0].map(c => c.toDataURL()) };
}
export const _ren = () => ren;
export const _rinfo = () => ({ calls: ren.info.render.calls, tris: ren.info.render.triangles, prog: ren.info.programs?.length, geo: ren.info.memory.geometries, tex: ren.info.memory.textures, size: [ren.domElement.width, ren.domElement.height], pr: ren.getPixelRatio(), shadow: ren.shadowMap.enabled });   /* diagnóstico */
