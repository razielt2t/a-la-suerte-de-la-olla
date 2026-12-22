// Personajes extra en 3D (fieltro, mismo estilo que el chef y el pudú): el MESERO que se lleva cada plato
// servido y el PERRITO goloso que se asoma por el borde de la olla.
// Una sola capa WebGL transparente a pantalla completa, con cámara ortográfica en píxeles (x a la derecha,
// y hacia abajo como la pantalla). Solo dibuja mientras hay alguien en escena; si no, se esconde.
// API:
//   waiter({ x, y, h, dish, side, onTake })  entra por el costado, se para bajo (x,y), recibe el plato
//                                             (imagen `dish`) en la bandeja y se va. h = alto en px.
//   dogShow(x, y, h) · dogMove(x, y) · dogBite() · dogHide()
// Si WebGL falla, ok() devuelve false y main.js usa su respaldo 2D.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

import { lote } from './lote.js';
let R = null, S = null, C = null, cv = null, good = false, run = false, M = null, last = 0;
const acts = new Set(), MOB = matchMedia('(pointer: coarse)').matches;
export const ok = () => good;

function feltMats() {
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), d = x.createImageData(N, N);
  for (let i = 0; i < d.data.length; i += 4) { const v = 205 + Math.random() * 50; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0); x.lineCap = 'round';
  for (let i = 0; i < 1100; i++) { const px = Math.random() * N, py = Math.random() * N, a = Math.random() * Math.PI * 2, l = 2 + Math.random() * 5, v = Math.random() < .55 ? 150 + Math.random() * 50 | 0 : 255;
    x.strokeStyle = `rgba(${v},${v},${v},${.25 + Math.random() * .4})`; x.lineWidth = .6 + Math.random() * .7; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a + 1) * l * .5, py + Math.sin(a + 1) * l * .5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; const bump = new THREE.CanvasTexture(c);
  for (const t of [map, bump]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); }
  const W = new THREE.Color(0xffffff);
  const felt = col => new THREE.MeshStandardMaterial({ color: col, map, bumpMap: bump, bumpScale: 1.4, roughness: 1, metalness: 0, emissive: new THREE.Color(col).multiplyScalar(.06) });
  return {
    skin: felt(0xe8a070), black: felt(0x1a1414), white: felt(0xf6f2e8), red: felt(0xc81e2a), vest: felt(0x2a2030),
    eye: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .15 }), pupil: felt(0x0b0908),
    silver: new THREE.MeshStandardMaterial({ color: 0xe4e8ee, roughness: .3, metalness: .25 }),
    felt, tomato: new THREE.MeshPhysicalMaterial({ color: 0xd8261e, roughness: .35, clearcoat: .8 }), leaf: felt(0x3f9a3a),
    dog: felt(0xc98a4b), dogD: felt(0x6b3a1c), tan: felt(0xf1d3a8), nose: new THREE.MeshPhysicalMaterial({ color: 0x1a1008, roughness: .3, clearcoat: 1 }), tongue: felt(0xe8566a),
    gold: new THREE.MeshStandardMaterial({ color: 0xf0c040, roughness: .3, metalness: .6 }), frame: new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: .4 }),
  };
}
const ball = new THREE.SphereGeometry(1, 14, 10);
function mesh(g, m, p, s, r) { const o = new THREE.Mesh(g, m); if (p) o.position.set(...p); if (s != null) typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s); if (r) o.rotation.set(...r); return o; }
/* "hornear" un títere: las piezas que nunca se mueven solas (pelo, nariz, mantel, babero...) se funden en una sola malla por material,
   dentro de su mismo grupo. Se ve idéntico, pero el teléfono recibe una orden de dibujo en vez de diez. `keep`: lo que se anima aparte */
const _m4 = new THREE.Matrix4(), _n3 = new THREE.Matrix3(), _v = new THREE.Vector3();
/* dos fieltros del mismo color son el mismo material aunque se hayan creado por separado */
const msig = m => [m.type, m.color?.getHex(), m.emissive?.getHex(), m.map?.uuid, m.bumpMap?.uuid, m.bumpScale, m.roughness, m.metalness, m.side, m.transparent, m.opacity, m.depthWrite, m.clearcoat, m.vertexColors, m.flatShading].join(',');
function bake(root, keep) {
  let before = 0, after = 0;
  root.traverse(o => { if (o.isMesh) before++; });
  const groups = []; root.traverse(o => { if (o.children.length > 1) groups.push(o); });
  for (const par of groups) {
    const bins = new Map();
    for (const o of par.children) {
      const g = o.geometry, m = o.material;
      if (!o.isMesh || o.children.length || keep.has(o) || !o.visible || Array.isArray(m) || !g.index || !g.attributes.uv || !g.attributes.normal || g.morphAttributes.position) continue;
      o.updateMatrix(); if (o.matrix.determinant() <= 0) continue;
      const k = msig(m) + '|' + o.renderOrder; if (!bins.has(k)) bins.set(k, []); bins.get(k).push(o);
    }
    for (const L of bins.values()) {
      if (L.length < 2) continue;
      let nv = 0, ni = 0; for (const o of L) { nv += o.geometry.attributes.position.count; ni += o.geometry.index.count; }
      const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
      let vo = 0, io = 0;
      for (const o of L) {
        const g = o.geometry, pa = g.attributes.position, na = g.attributes.normal, ua = g.attributes.uv, ix = g.index; _m4.copy(o.matrix); _n3.getNormalMatrix(_m4);
        for (let i = 0; i < pa.count; i++) {
          _v.fromBufferAttribute(pa, i).applyMatrix4(_m4); P.set([_v.x, _v.y, _v.z], (vo + i) * 3);
          _v.fromBufferAttribute(na, i).applyMatrix3(_n3).normalize(); N.set([_v.x, _v.y, _v.z], (vo + i) * 3);
          U[(vo + i) * 2] = ua.getX(i); U[(vo + i) * 2 + 1] = ua.getY(i);
        }
        for (let i = 0; i < ix.count; i++) I[io + i] = ix.getX(i) + vo;
        vo += pa.count; io += ix.count; par.remove(o);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(new THREE.BufferAttribute(I, 1));
      g.computeBoundingSphere(); const me = new THREE.Mesh(g, L[0].material); me.renderOrder = L[0].renderOrder; par.add(me);
    }
  }
  root.traverse(o => { if (o.isMesh) after++; }); return [before, after];
}
const BAKE = () => !(location.hostname === 'localhost' && window.__nobake);   /* pruebas: comparar con y sin */
function eyes(par, y, z, dx, r) { const out = []; for (const s of [-1, 1]) { const e = mesh(ball, M.eye, [s * dx, y, z], r); const p = mesh(ball, M.pupil, [s * dx, y, z + r * .75], r * .5); par.add(e, p); out.push(p); } return out; }

function init() {
  if (cv) return good;
  try {
    cv = document.createElement('canvas'); cv.id = 'x3d'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
    R = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: !MOB, powerPreference: 'low-power' }); R.debug.checkShaderErrors = false; R.setClearColor(0, 0); R.outputColorSpace = THREE.SRGBColorSpace;
    R.setPixelRatio(Math.min(MOB ? .85 : 1.25, devicePixelRatio || 1));
    S = new THREE.Scene(); C = new THREE.OrthographicCamera(0, 1, 0, -1, -2000, 2000); C.position.z = 1000;
    S.add(new THREE.HemisphereLight(0xfff3e2, 0x3a2418, 1.1));
    const k = new THREE.DirectionalLight(0xffeedd, 1.9); k.position.set(-200, 400, 900); S.add(k);   /* luz de frente fuerte: el mesero y la comida se ven claros, no en sombra */
    const kf = new THREE.DirectionalLight(0xfff4e8, .9); kf.position.set(300, 100, 900); S.add(kf);
    const r = new THREE.DirectionalLight(0xfff0d8, 2.6); r.position.set(-300, 250, -700); S.add(r);   // contraluz: borde brillante que los separa del fondo
    const r2 = new THREE.DirectionalLight(0xfff0d8, 1.8); r2.position.set(300, 200, -700); S.add(r2);
    M = feltMats(); size(); addEventListener('resize', size);
    S.matrixWorldAutoUpdate = false;   /* lo hace rodsTick justo antes de dibujar */
    good = true;
  } catch (e) { console.warn('extras 3D no disponible', e); good = false; }
  return good;
}
function size() { if (!R) return; const w = innerWidth, h = innerHeight; R.setSize(w, h, false); Object.assign(cv.style, { width: w + 'px', height: h + 'px' }); C.left = 0; C.right = w; C.top = 0; C.bottom = -h; C.updateProjectionMatrix(); }
// pantalla (px, y hacia abajo) -> mundo
const at = (o, x, y) => o.position.set(x, -y, 0);
const atB = (o, x, y) => o.position.set(x, -y, -600);   // más atrás: el mesero pasa por detrás de los comensales
// varillas de títere: de cada mano hacia abajo, fuera de cuadro (como el chef y el pudú)
const RODS = []; let rodG = null, rodM = null; const _rw = new THREE.Vector3();
function addRod(hand, root, th = 2.2, front = false) { if (!rodG) { rodG = new THREE.CylinderGeometry(1, 1, 1, 6); rodM = new THREE.MeshStandardMaterial({ color: 0x1c1a18, roughness: .4, metalness: .6 }); }
  const rod = new THREE.Mesh(rodG, rodM); rod.renderOrder = -2; S.add(rod); RODS.push({ hand, root, rod, th, front }); }
function rodsTick() {
  S.updateMatrixWorld();   /* una sola pasada para todos: antes cada varilla recalculaba su títere completo y después se hacía de nuevo al dibujar */
  for (let i = RODS.length - 1; i >= 0; i--) { const r = RODS[i];
    if (!r.root.parent) { S.remove(r.rod); RODS.splice(i, 1); continue; }
    r.rod.visible = r.root.visible !== false; _rw.setFromMatrixPosition(r.hand.matrixWorld); const bot = -innerHeight - 40, L = Math.max(1, _rw.y - bot);
    r.rod.position.set(_rw.x, _rw.y - L / 2, _rw.z + (r.front === 'back' ? -80 : r.front ? 30 : -2)); r.rod.scale.set(r.th, L, r.th); r.rod.updateMatrixWorld(); }
}
function start() { cv.style.display = 'block'; if (!run) { run = true; last = performance.now(); requestAnimationFrame(loop); } }
let LD = null;   /* los comensales, todos en un solo lote (js/lote.js) */
let clipK = '', busyT = 0; export function busy(s) { busyT = Math.max(busyT, s); }
if (location.hostname === 'localhost') window.__x3dS = () => [S, R, C, LD], window.__x3dStep = (n, dt, T0) => { for (let i = 0; i < n; i++) for (const a of [...acts]) a.tick(dt, T0 + i * dt); rodsTick(); R.render(S, C); return R.info.render.calls; };   /* pruebas: cuadros fijos */
function loop(now) {
  if (now - last < (busyT > 0 ? 31 : 80)) { requestAnimationFrame(loop); return; }   // 30 cps con acción, 15 cps cuando solo comen
  const dt = Math.min(window.__dtcap || .1, (now - last) / 1000); last = now; busyT -= dt;
  for (const a of [...acts]) if (a.tick(dt, now / 1000) === false) { S.remove(a.g); acts.delete(a); a.end?.(); }
  rodsTick(); LD?.tick(); for (const a of acts) a.lote?.tick(); R.render(S, C);
  /* celular: con solo los comensales a la vista, se compone nada más la franja de abajo y no la pantalla entera */
  if (MOB) { let low = true; for (const a of acts) if (!a.low) low = false; const cp = low ? `inset(${Math.max(0, innerHeight - 260)}px 0px 0px 0px)` : ''; if (cp !== clipK) cv.style.clipPath = clipK = cp; }
  if (acts.size) requestAnimationFrame(loop); else { run = false; cv.style.display = 'none'; }
}
const ease = (a, b, k, dt) => a + (b - a) * Math.min(1, k * dt);

/* ---------- mesero ---------- */
/* formas repetidas: el mesero se rearmaba y subía entero a la tarjeta gráfica en cada pedido */
const GEOM = new Map();
function geoM(k, ...a) { const q = k + a.join(); let g = GEOM.get(q); if (!g) GEOM.set(q, g = new THREE[k + 'Geometry'](...a)); return g; }
function buildWaiter() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  // piernas
  const legG = geoM('Capsule', .11, .42, 4, 8), legs = [-1, 1].map(s => { const l = new THREE.Group(); l.position.set(s * .14, .55, 0); l.add(mesh(legG, M.black, [0, -.27, 0])); l.add(mesh(ball, M.black, [0, -.55, .08], [.13, .07, .2])); body.add(l); return l; });
  // torso: camisa blanca + chaleco
  body.add(mesh(geoM('Cylinder', .3, .34, .62, 20), M.white, [0, .88, 0]));
  const vest = mesh(geoM('Cylinder', .315, .355, .5, 20, 1, true, Math.PI * .62, Math.PI * 1.76), M.vest, [0, .84, 0]); body.add(vest);
  for (const s of [-1, 1]) body.add(mesh(geoM('Cone', .08, .16, 4), M.red, [s * .08, 1.14, .29], [1, 1, .5], [0, 0, s * Math.PI / 2]));   // humita
  body.add(mesh(ball, M.red, [0, 1.14, .3], .045));
  // cabeza
  const HD = buildHead({ skin: 0xf0b088, nose: 0xd8806a, hair: 'slick', hc: 0x141018, mus: .7 }); const head = HD.head; head.position.y = 1.78; head.scale.setScalar(.72); body.add(head);   // cabeza grande de títere, como los comensales   // Don Fermín
  const pup = HD.pup; HD.face('happy'); HD.jaw();
  // brazos: izquierdo arriba con la bandeja, derecho abajo con servilleta
  const armG = geoM('Capsule', .07, .42, 4, 8);
  const armU = new THREE.Group(); armU.position.set(.3, 1.08, 0); armU.rotation.z = 2.3; armU.scale.y = 1.55; armU.add(mesh(armG, M.white, [0, -.27, 0])); armU.add(mesh(ball, M.white, [0, -.55, 0], .09)); body.add(armU);
  const armD = new THREE.Group(); armD.position.set(-.3, 1.08, 0); armD.rotation.z = -.25; armD.add(mesh(armG, M.white, [0, -.27, 0])); armD.add(mesh(ball, M.white, [0, -.55, 0], .09)); armD.add(mesh(geoM('Box', .16, .3, .02), M.white, [0, -.68, .06])); body.add(armD); body.userData.armD = armD;
  // bandeja + plato (imagen de la comida, mirando a cámara)
  const tray = new THREE.Group(); tray.position.set(1.3, 2.05, .1); tray.rotation.x = .45; body.add(tray);
  tray.add(mesh(geoM('Cylinder', .42, .42, .035, 32), M.silver));
  const dish = new THREE.Mesh(geoM('Plane', .7, .7), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })); dish.position.set(0, .34, .05); dish.visible = false; tray.add(dish);
  const qm = qSprite(); qm.position.set(0, 2.9, 0); qm.visible = false; body.add(qm);
  return { g, body, legs, armU, armD, head, pup, tray, dish, qm, jaw: HD.jaw };
}
/* el mesero se armaba de nuevo (unas 60 piezas) justo al entregar cada pedido: ahora se guarda y vuelve a salir el mismo */
const WPOOL = [];
function takeWaiter() {
  const W = WPOOL.pop() || buildWaiter(), g = W.g, b = W.body; if (MOB) W.lote ||= lote(g); W.lote?.show(true);
  g.rotation.set(0, 0, 0); g.scale.setScalar(1); b.rotation.set(0, 0, 0); b.position.set(0, 0, 0); W.legs.forEach(l => l.rotation.set(0, 0, 0)); W.armU.rotation.z = 2.3; W.armD.rotation.z = -.25; W.head.rotation.y = 0;
  W.tray.position.set(1.3, 2.05, .1); W.tray.rotation.x = .45; W.tray.scale.setScalar(1); W.qm.visible = W.dish.visible = false; W.qm.scale.setScalar(.75); W.dish.material.opacity = 1; W.dish.material.map = null; W.jaw(); return W;
}
function qSprite() { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.font = '900 110px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 14; x.strokeStyle = '#2b1408'; x.strokeText('?', 64, 70); x.fillStyle = '#ffd35a'; x.fillText('?', 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false })); sp.scale.setScalar(.75); return sp; }
// comida 3D real: main entrega una fábrica (t, ghost) -> Group con userData.r
let FOOD = null; export function setFood(fn) { FOOD = fn; }
// arma un plato con las comidas (1 a 3), cada una del radio rad, amontonadas al centro; null si no hay modelos
/* mordiscos: pedacitos de la comida que suben del plato a la boca (y algunas migas que caen al mantel) */
let CRG = null; const CRM = new Map();
function crumbMat(col) { const k = col.getHexString().slice(0, 5); if (!CRM.has(k)) CRM.set(k, new THREE.MeshStandardMaterial({ color: col, roughness: .7 })); return CRM.get(k); }
const _cv = new THREE.Vector3();
function biteFx(D, st, at, n) {   /* at: de dónde salen (local de D.g); n: cuántas migas */
  if (!D.pile) return; CRG = CRG || new THREE.DodecahedronGeometry(1, 0);
  const cols = D.pile.userData.cols || (D.pile.userData.cols = []); if (!cols.length) D.pile.traverse(o => { if (!o.isMesh || !o.material || o.material.side === THREE.BackSide || o.material.transparent) return; const ca = o.geometry?.attributes?.color;   /* color real de la comida: sus vértices */
    if (ca) for (let j = 0; j < 6; j++) { const q = (Math.random() * ca.count) | 0; cols.push(new THREE.Color(ca.getX(q), ca.getY(q), ca.getZ(q)).multiply(o.material.color)); } else if (o.material.color) cols.push(o.material.color); }); if (!cols.length) return;
  if (!at) { D.pile.getWorldPosition(_cv); D.g.worldToLocal(_cv); at = new THREE.Vector3(_cv.x, _cv.y + .35, _cv.z); n = st.bc % 3 === 0 ? 3 : 1; }
  D.P.head.getWorldPosition(_cv); D.g.worldToLocal(_cv); const mx = _cv.x, my = _cv.y - .3, mz = _cv.z + .45;   /* boca: bajo el centro de la cabeza, adelante */
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(CRG, crumbMat(cols[(Math.random() * cols.length) | 0])), up = i === 0, r = up ? .14 + Math.random() * .05 : .07 + Math.random() * .07;
    m.scale.set(r, r * .8, r); m.rotation.set(Math.random() * 6, Math.random() * 6, 0); m.position.set(at.x + (Math.random() - .5) * .3, at.y + (Math.random() - .5) * .2, at.z + (Math.random() - .5) * .2); D.g.add(m);
    st.cr.push(up ? { m, t: 0, up, a: m.position.clone(), b: new THREE.Vector3(mx, my, mz) } : { m, t: 0, up, vx: (Math.random() - .5) * 3, vy: 1.4 + Math.random() * 1.6, vz: .4 + Math.random() * .8 });
  }
  while (st.cr.length > 16) { const o = st.cr.shift(); o.m.parent?.remove(o.m); }
}
/* la comida de verdad se va mordiendo: esferas de "mordisco" que borran pedazos del modelo (en el shader), con el interior más oscuro */
const NB = 12;
/* la primera vez que un comensal come, el teléfono tenía que preparar en ese instante los programas de la GPU del mordisco,
   la miga, el plato con foto y la comida transparente: un tirón justo en medio de las mezclas. Se preparan al empezar el nivel,
   fuera de cuadro, con las mismas luces de la escena */
let warmed = false;
function warmUp() {
  if (warmed || !R || !FOOD) return; warmed = true;
  try {
    const g = new THREE.Group(); g.position.set(-1e5, 0, 0);
    const p1 = foodPile([0], 1); if (p1) { g.add(p1); biteable(p1); }
    const p2 = foodPile([0], 1, true); if (p2) g.add(p2); const p3 = foodPile([0], 1); if (p3) g.add(p3);   /* mordida, fantasma y entera: tres materiales distintos */
    const c = document.createElement('canvas'); c.width = c.height = 4; const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    g.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: tx })));
    CRG = CRG || new THREE.DodecahedronGeometry(1, 0); g.add(new THREE.Mesh(CRG, crumbMat(new THREE.Color(1, .9, .7))));
    const w = buildWaiter(); w.qm.visible = w.dish.visible = true; w.dish.material.map = tx; g.add(w.g);   /* el mesero completo */
    S.add(g); const done = () => { g.traverse(o => { o.frustumCulled = false; }); try { rodsTick(); R.render(S, C); } catch (e) { } S.remove(g); tx.dispose(); w.g.removeFromParent(); w.dish.material.map = null; WPOOL.push(w); };   /* se dibujan una vez fuera de la vista: el primer uso real frenaba en pleno pedido */
    (R.compileAsync ? R.compileAsync(S, C) : Promise.resolve(R.compile(S, C))).then(done, done);
  } catch (e) { warmed = false; }
}
function biteable(pile) {
  const U = { uB: { value: Array.from({ length: NB }, () => new THREE.Vector4(0, 0, 0, 0)) }, uIn: { value: new THREE.Color(1, .85, .6) } };
  { const c = new THREE.Color(0, 0, 0); let n = 0; pile.traverse(o => { const ca = o.isMesh && o.material?.side !== THREE.BackSide && o.geometry?.attributes?.color; if (!ca) return; for (let j = 0; j < 40; j++) { const q = (Math.random() * ca.count) | 0; c.r += ca.getX(q); c.g += ca.getY(q); c.b += ca.getZ(q); n++; } });
    if (n) { c.multiplyScalar(1 / n); U.uIn.value.copy(c).lerp(new THREE.Color(1, .9, .72), .45); } }   /* color de la miga: el de la comida, más claro */
  pile.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(pile);
  const HDR = '\nvarying vec3 vBl; uniform vec4 uB[' + NB + ']; uniform vec3 uIn;\nfloat bHash(vec3 p) { return fract(sin(dot(floor(p), vec3(12.9898, 78.233, 37.719))) * 43758.5453); }';
  const BR = '\nfloat bR = 9.; for (int i = 0; i < ' + NB + '; i++) { if (uB[i].w > 0.) { vec2 q = vBl.xy - uB[i].xy; float rr = length(q) / (uB[i].w * (1. + .07 * sin(atan(q.y, q.x) * 11.))); bR = min(bR, rr); } }';
  const hook = (m, uL, frag) => { m.onBeforeCompile = sh => { sh.uniforms.uB = U.uB; sh.uniforms.uIn = U.uIn; sh.uniforms.uL = uL;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBl; uniform mat4 uL;').replace('#include <project_vertex>', '#include <project_vertex>\nvBl = (uL * vec4(transformed, 1.)).xyz;');
    sh.fragmentShader = frag(sh.fragmentShader.replace('#include <common>', '#include <common>' + HDR)); }; };
  const meshes = []; pile.traverse(o => { if (o.isMesh) meshes.push(o); });
  for (const o of meshes) {   /* el modelo queda tal cual (mismo lado visible); solo se le borran los mordiscos */
    const m = o.material.clone(), uL = { value: o.matrixWorld.clone() }, isOL = m.side === THREE.BackSide;   /* uL: de la pieza al montón (fijo) */
    hook(m, uL, f => { f = f.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>' + BR + ' if (bR < ' + (isOL ? '1.1' : '1.') + ') discard;');
      return isOL ? f : f.replace('#include <color_fragment>', '#include <color_fragment>\nif (bR < 1.14) diffuseColor.rgb = mix(diffuseColor.rgb, uIn * (.88 + .24 * bHash(vBl * 14.)), .8);'); });
    m.customProgramCacheKey = () => 'bite4' + m.side; o.material = m;
    if (isOL) continue;
    /* relleno: la cara de adentro del mismo modelo, color miga, que solo aparece junto a un mordisco (así la comida se ve maciza, no hueca) */
    const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .92, side: m.side === THREE.FrontSide ? THREE.BackSide : THREE.FrontSide });
    hook(cm, uL, f => f.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>' + BR + ' if (bR < 1. || bR > 1.6) discard;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = uIn * (.88 + .24 * bHash(vBl * 14.));')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = vec3(0., 0., 1.);'));
    cm.customProgramCacheKey = () => 'bitecap' + cm.side;
    const cap = new THREE.Mesh(o.geometry, cm); cap.position.copy(o.position); cap.quaternion.copy(o.quaternion); cap.scale.copy(o.scale); cap.renderOrder = o.renderOrder; o.parent.add(cap);
  }
  pile.userData.bite = { U, c: bb.getCenter(new THREE.Vector3()), h: bb.getSize(new THREE.Vector3()).multiplyScalar(.5), n: 0 };
}
const NBT = 7;   /* mordiscos por plato */
function chomp(D, st) {   /* se come desde UN costado hacia el otro, mordiscos grandes de alto completo: queda un trozo macizo con el borde mordido */
  const B = D.pile?.userData.bite; if (!B || B.n >= NBT) return; const i = B.n++, k = i / (NBT - 1);
  B.s = B.s || (Math.random() < .5 ? -1 : 1);
  const r = Math.max(B.h.y * .8, B.h.x * .34), x = B.c.x + B.s * (B.h.x + r * .45 - k * B.h.x * 1.7), y = B.c.y + (i % 2 ? .18 : .02) * B.h.y;
  B.U.uB.value[i].set(x, y, B.c.z, r);
  const e = new THREE.Vector3(x - B.s * r * .8, B.c.y + B.h.y * .3, B.c.z + B.h.z * .5); D.pile.updateMatrixWorld(true); e.applyMatrix4(D.pile.matrixWorld); D.g.worldToLocal(e); biteFx(D, st, e, 7);
}
function crumbsTick(st, dt) {
  for (let i = st.cr.length - 1; i >= 0; i--) { const o = st.cr[i]; o.t += dt;
    if (o.up) { const q = Math.min(1, o.t / .22), e = q * q * (3 - 2 * q); o.m.position.lerpVectors(o.a, o.b, e); o.m.position.y += Math.sin(q * Math.PI) * .45; o.m.rotation.x += dt * 9; if (q >= 1) o.m.scale.multiplyScalar(.6); if (o.t > .3) { o.m.parent?.remove(o.m); st.cr.splice(i, 1); } }
    else { o.vy -= 9 * dt; o.m.position.x += o.vx * dt; o.m.position.y += o.vy * dt; o.m.position.z += o.vz * dt; o.m.rotation.z += dt * 8; if (o.t > .7) { o.m.parent?.remove(o.m); st.cr.splice(i, 1); } }
  }
}
function foodPile(ts, rad, ghost) {
  if (!FOOD || !ts?.length) return null; const g = new THREE.Group(), n = ts.length;
  const pos = n === 1 ? [[0, 0, 0]] : n === 2 ? [[-.5, 0, 0], [.5, .1, -.15]] : [[-.55, 0, .1], [.55, 0, .1], [0, .35, -.25]];
  ts.forEach((t, i) => { let m = null; try { m = FOOD(t, ghost); } catch (e) { } if (!m) return; const k = (n === 1 ? 1 : .75) * rad / m.userData.r; m.scale.setScalar(k); m.position.set(pos[i][0] * rad, pos[i][1] * rad + rad * .8, pos[i][2] * rad); g.add(m); });
  return g.children.length ? g : null;
}
const texCache = new Map();
function tex(url) { if (texCache.has(url)) return texCache.get(url); const t = new THREE.TextureLoader().load(url); t.colorSpace = THREE.SRGBColorSpace; texCache.set(url, t); return t; }

// x,y = donde quedan sus pies (al centro de la bandeja en x). Devuelve { tray() -> {x,y} px, give() } o null.
export function waiter({ x, y, h = 120, dish, foods, side = 1, rise = false } = {}) {
  if (!init()) return null; busy(9);
  const W = takeWaiter(), sc = h / 2.2, off = rise ? x - .42 * sc : side > 0 ? innerWidth + h : -h;
  W.g.scale.setScalar(sc); S.add(W.g); addRod(W.armU.children[1], W.g, Math.max(1.3, sc * .035)); addRod(W.armD.children[1], W.g, Math.max(1.3, sc * .035));   /* varillas de títere */
  // (sin foco propio: agregar una luz cada vez que aparece obligaba a recompilar todo y daba tirones en el celular)
  const st = { ph: 'in', t: 0, px: off, walk: 0, given: false, r: rise ? 0 : 1 };
  if (location.hostname === 'localhost') window.__wt = W;
  atB(W.g, st.px, y);
  if (dish) { W.dish.material.map = tex(dish); W.dish.material.needsUpdate = true; }
  { const pile = foodPile(foods, 1.05); if (pile) { W.pile = pile; pile.visible = false; W.tray.add(pile); W.dish.material.opacity = 0; W.dish.material.transparent = true; } }   // la comida de verdad, grande y exagerada sobre la bandeja
  acts.add({ g: W.g, lote: W.lote, end() { W.lote?.show(false); W.pile?.removeFromParent(); W.pile = null; WPOOL.push(W); }, tick(dt, T) {
    st.t += dt; const tx = st.ph === 'out' ? (rise && st.gx != null ? st.px : off) : st.ph === 'conf' ? st.cx : st.ph === 'go' ? st.gx : x - .42 * sc;
    const v = tx - st.px, sp = Math.sign(v) * Math.min(Math.abs(v), h * 4.2 * dt); st.px += sp;
    const moving = Math.abs(sp) > .5; st.walk += moving ? dt * 12 : 0;
    W.legs.forEach((l, i) => l.rotation.x = moving ? Math.sin(st.walk + i * Math.PI) * .55 : ease(l.rotation.x, 0, 10, dt));
    W.body.position.y = moving ? Math.abs(Math.sin(st.walk)) * .06 : ease(W.body.position.y, 0, 10, dt);
    if (st.pl == null) W.g.rotation.y = ease(W.g.rotation.y, moving ? (sp < 0 ? -.55 : .55) * (st.mir || 1) : 0, 8, dt);
    W.g.scale.x = ease(W.g.scale.x, sc * (st.mir || 1), 9, dt);   /* se da vuelta para que la bandeja quede del lado del comensal */
    if (st.pl != null) {   // dejar el plato: gira hacia la mesa, se inclina y baja la bandeja
      st.pl += dt / .7; const k = Math.min(1, st.pl), dn = Math.sin(Math.min(1, k * 1.6) * Math.PI / 2) * (k < .75 ? 1 : 1 - (k - .75) / .25);
      W.g.rotation.y = ease(W.g.rotation.y, st.mir != null ? .15 : st.face * .6, 10, dt); W.body.rotation.x = dn * .38; W.armU.rotation.z = 2.3 - dn * 1.0; W.tray.position.set(1.3 + dn * .1, 2.05 - dn * .8, .1 + dn * .35); W.tray.rotation.x = .45 + dn * .6;
      if (k > .55 && st.plCb) { const cb = st.plCb; st.plCb = null; W.dish.visible = false; if (W.pile) W.pile.visible = false; cb(); }
      if (k >= 1) { st.pl = null; W.body.rotation.x = 0; W.tray.position.set(1.3, 2.05, .1); W.tray.rotation.x = .45; if (st.ph === 'go') { st.ph = 'out'; st.t = 0; } }
    } else W.armU.rotation.z = 2.3 + Math.sin(T * 3) * .04;
    W.pup.forEach(p => p.rotation.y = (moving ? Math.sign(sp) * .35 : -.3)); W.jaw(st.ph === 'wait' ? .15 + Math.abs(Math.sin(T * 9)) * .35 : .1);   // "¡Gracias, chef!"
    if (rise) st.r = ease(st.r, st.ph === 'out' ? 0 : 1, st.ph === 'out' ? 6 : 7, dt);
    if (st.ph === 'in' && Math.abs(v) < 1 && st.r > .95) { st.ph = 'wait'; st.t = 0; }
    if (st.ph === 'wait') { W.tray.scale.setScalar(ease(W.tray.scale.x, 1, 8, dt)); if (st.pl == null && ((st.given && st.t > (st.hold || .55)) || st.t > 5)) { st.ph = st.gx != null ? 'go' : st.cx != null ? 'conf' : 'out'; st.t = 0; } }
    if (st.ph === 'go' && st.pl == null && st.dcb && Math.abs(st.gx - st.px) < 1.5) { const cb = st.dcb; st.dcb = null; st.pl = 0; st.face = st.mir || 1; st.plCb = cb; busy(3); }   /* llegó a la mesa: deja el plato */
    if (st.ph === 'go' && st.t > 6 && st.dcb) { const cb = st.dcb; st.dcb = null; cb(); st.ph = 'out'; }   /* por si acaso: nunca deja un plato sin entregar */
    if (st.ph === 'conf') {   // llega a la torre de platos sucios y no sabe qué hacer
      const here = Math.abs(st.cx - st.px) < 2; W.qm.visible = here; W.armD.rotation.z = here ? -2.7 + Math.sin(T * 12) * .25 : -.25;
      if (here) { st.ct = (st.ct || 0) + dt; W.head.rotation.y = Math.sin(T * 5) * .7; W.qm.scale.setScalar(.75 + Math.sin(T * 8) * .08); W.body.rotation.z = Math.sin(st.ct * 2) * .05; }
      if ((st.ct || 0) > 2) { st.ph = 'out'; W.qm.visible = false; W.armD.rotation.z = -.25; W.head.rotation.y = 0; W.body.rotation.z = 0; }
    }
    if (st.given && st.ph !== 'in' && st.gt == null) st.gt = 0;
    atB(W.g, st.px, y + (1 - st.r) * h * 1.3);
    return !(st.ph === 'out' && (rise ? st.r < .02 : Math.abs(st.px - off) < 2));
  } });
  start();
  return {
    hold: s => { st.hold = s; },
    confuse: cx => { st.cx = cx; },
    tray: () => ({ x: x + .88 * sc, y: y - (2.05 + .5) * sc }),
    give: () => { st.given = true; st.t = 0; W.dish.visible = true; if (W.pile) W.pile.visible = true; W.tray.scale.setScalar(1.8); },
    place: (face, cb) => { st.pl = 0; st.face = face; st.plCb = cb; st.t = 0; busy(3); },
    // camina hasta el comensal (gx = donde se para, dir = hacia qué lado está el comensal) y le deja el plato
    deliver: (gx, dir, cb) => { st.gx = gx; st.mir = dir; st.dcb = cb; busy(9); },
  };
}

/* ---------- perrito ---------- */
let dog = null;
function buildDog() {
  const g = new THREE.Group(), head = new THREE.Group(); g.add(head);
  head.add(mesh(ball, M.dog, null, [.5, .44, .44]));
  head.add(mesh(ball, M.tan, [0, -.16, .32], [.26, .19, .2]));
  head.add(mesh(ball, M.nose, [0, -.05, .5], [.09, .07, .07]));
  const tongue = mesh(ball, M.tongue, [0, -.34, .4], [.1, .16, .04]); head.add(tongue);
  const ears = [-1, 1].map(s => { const e = new THREE.Group(); e.position.set(s * .42, .2, 0); e.add(mesh(ball, M.dogD, [s * .06, -.28, 0], [.14, .34, .1])); e.rotation.z = s * .25; head.add(e); return e; });
  const pup = eyes(head, .1, .38, .17, .09);
  const paws = [-1, 1].map(s => { const p = mesh(ball, M.dog, [s * .32, -.55, .35], [.16, .11, .16]); g.add(p); return p; });
  return { g, head, tongue, ears, pup, paws };
}
export function dogShow(x, y, h = 90) {
  busy(8);
  if (!init()) return false; dogHide();
  const D = buildDog(), sc = h / 1.1; D.g.scale.setScalar(sc); S.add(D.g);
  const d = dog = { D, x, y, tx: x, ty: y, rise: 0, bite: 0, bye: false, t: 0 };
  at(D.g, x, y + h);
  acts.add({ g: D.g, tick(dt, T) {
    d.t += dt; d.rise = ease(d.rise, d.bye ? 0 : 1, d.bye ? 6 : 9, dt);
    d.x = ease(d.x, d.tx, 7, dt); d.y = ease(d.y, d.ty, 7, dt); d.bite = Math.max(0, d.bite - dt * 2.5);
    D.head.rotation.z = Math.sin(T * 5) * .12; D.head.scale.set(1 + d.bite * .15, 1 - d.bite * .2, 1);
    D.tongue.scale.y = .16 * (1 + .35 * Math.sin(T * 14)); D.ears.forEach((e, i) => e.rotation.z = (i ? 1 : -1) * (.25 + Math.sin(T * 6 + i) * .15));
    at(D.g, d.x, d.y + (1 - d.rise) * h * 1.3); D.g.visible = d.rise > .02;
    return !(d.bye && d.rise < .02);
  } });
  start(); return true;
}
/* ---------- gato títere que cae al caldo: chapotea asustado hasta que lo sacas (o se roba una pieza y arranca) ---------- */
export function cat(x, y, h = 70) {
  busy(8); if (!init()) return null;
  const g = new THREE.Group(), fur = felt(0xe8913a), lt = felt(0xfff0dc), pk = felt(0xff8aa8);
  const body = mesh(ball, fur, [0, .35, 0], [.55, .45, .45]); g.add(body);
  const head = new THREE.Group(); head.position.set(0, .95, .05); g.add(head);
  head.add(mesh(ball, fur, null, [.5, .44, .44])); head.add(mesh(ball, lt, [0, -.12, .3], [.26, .18, .16]));
  for (const sd of [-1, 1]) { head.add(mesh(new THREE.ConeGeometry(.16, .32, 4), fur, [sd * .3, .4, 0], null, [0, 0, -sd * .35])); head.add(mesh(new THREE.ConeGeometry(.08, .16, 4), pk, [sd * .3, .38, .05], null, [0, 0, -sd * .35]));
    for (const k of [-1, 1]) head.add(mesh(new THREE.CylinderGeometry(.008, .008, .42, 4), M.black, [sd * .32, -.1 + k * .04, .36], null, [0, 0, Math.PI / 2 + sd * k * .15])); }
  for (let i = 0; i < 3; i++) head.add(mesh(new THREE.TorusGeometry(.2, .035, 6, 12, Math.PI * .7), felt(0xb85a1a), [0, .3 - i * .02, .2 + i * .08], null, [-.9 - i * .2, 0, Math.PI * .65]));
  eyes(head, .08, .34, .16, .14); head.add(mesh(ball, pk, [0, -.06, .44], .06));
  const mouth = mesh(ball, M.black, [0, -.2, .42], [.09, .02, .04]); head.add(mouth);
  const paws = [-1, 1].map(sd => { const p = mesh(ball, lt, [sd * .55, .55, .25], .14); g.add(p); return p; });
  const tail = mesh(new THREE.CapsuleGeometry(.06, .5, 4, 8), fur, [-.45, .5, -.2], null, [0, 0, .8]); g.add(tail);
  g.scale.setScalar(h / 1.5); S.add(g);
  const c = { x, y, tx: x, ty: y, t: 0, mode: 'fall', vy: 0, done: false, yy: y - 400 };
  acts.add({ g, tick(dt, T) {
    c.t += dt;
    if (c.mode === 'fall') { c.vy += 1400 * dt; c.yy += c.vy * dt; if (c.yy >= c.ty) { c.yy = c.ty; c.mode = 'swim'; c.onSplash?.(); } }
    else if (c.mode === 'swim') { c.x = ease(c.x, c.tx, 3, dt); c.yy = ease(c.yy, c.ty + Math.sin(T * 5) * 4, 8, dt); paws.forEach((p, i) => { p.position.y = .55 + Math.sin(T * 14 + i * Math.PI) * .18; }); mouth.scale.y = .02 + Math.abs(Math.sin(T * 7)) * .07; head.rotation.z = Math.sin(T * 6) * .2; tail.rotation.z = .8 + Math.sin(T * 9) * .5; }
    else { c.vy += 1600 * dt; c.x += c.vx * dt; c.yy += c.vy * dt; g.rotation.z += dt * 8 * Math.sign(c.vx || 1); if (c.yy > innerHeight + 200) c.done = true; }
    at(g, c.x, c.yy); g.rotation.y = Math.sin(T * 1.5) * .4;
    return !c.done;
  } });
  start();
  return { get x() { return c.x; }, get y() { return c.yy; }, h, swim: () => c.mode === 'swim', move(x, y) { c.tx = x; c.ty = y; }, onSplash(f) { c.onSplash = f; },
    out(dir = 1) { c.mode = 'out'; c.vx = dir * 420; c.vy = -900; }, remove() { c.done = true; } };
}
// bota vieja que cae al caldo y flota (si no la sacas, sube el caldo)
export function boot(x, y, h = 60) {
  busy(8); if (!init()) return null;
  const g = new THREE.Group(), lea = new THREE.MeshStandardMaterial({ color: 0x5a3a1e, roughness: .55 }), sole = new THREE.MeshStandardMaterial({ color: 0x1e1612, roughness: .8 });
  g.add(mesh(new THREE.CylinderGeometry(.28, .32, .8, 14), lea, [-.18, .75, 0])); g.add(mesh(ball, lea, [.12, .3, 0], [.6, .3, .32])); g.add(mesh(new THREE.BoxGeometry(1.3, .1, .66), sole, [.05, .02, 0]));
  for (let i = 0; i < 4; i++) g.add(mesh(new THREE.TorusGeometry(.1, .02, 4, 10), felt(0xe8dcc0), [-.02, .45 + i * .14, .28], null, [0, 0, Math.PI / 2]));
  g.add(mesh(ball, felt(0x9adc5a), [-.18, 1.17, 0], [.12, .04, .12]));
  g.scale.setScalar(h / 1.3); S.add(g);
  const c = { x, tx: x, ty: y, yy: y - 400, vy: 0, mode: 'fall', done: false };
  acts.add({ g, tick(dt, T) {
    if (c.mode === 'fall') { c.vy += 1400 * dt; c.yy += c.vy * dt; if (c.yy >= c.ty) { c.yy = c.ty; c.mode = 'swim'; c.onSplash?.(); } }
    else if (c.mode === 'swim') { c.x = ease(c.x, c.tx, 3, dt); c.yy = ease(c.yy, c.ty + Math.sin(T * 2.5) * 3, 6, dt); g.rotation.z = Math.sin(T * 1.7) * .25; }
    else { c.vy += 1600 * dt; c.x += c.vx * dt; c.yy += c.vy * dt; g.rotation.z += dt * 9 * Math.sign(c.vx || 1); if (c.yy > innerHeight + 200) c.done = true; }
    at(g, c.x, c.yy); g.rotation.y = .5 + Math.sin(T) * .3; return !c.done;
  } });
  start();
  return { swim: () => c.mode === 'swim', move(x, y) { c.tx = x; c.ty = y; }, onSplash(f) { c.onSplash = f; }, out(dir = 1) { c.mode = 'out'; c.vx = dir * 420; c.vy = -900; }, remove() { c.done = true; } };
}
export function dogMove(x, y) { if (dog) { dog.tx = x; dog.ty = y; } }
export function dogBite() { if (dog) dog.bite = 1; }
export function dogHide() { if (dog) { dog.bye = true; dog = null; } }

/* ---------- taller de títeres: TODOS los personajes son títeres de fieltro con boca que se abre (como el chef y el pudú) ---------- */
// Elenco con personalidad; cada uno sale con su pinta. hair: tipo de peinado/sombrero.
export const CAST = [
  { id: 'tito', n: 'Tío Tito', skin: 0xd9874a, nose: 0xb05a2a, hair: 'boina', hc: 0x1a1414, mus: 1, shirt: 0xc8302a, fat: .45, hd: [.46, .4, .42] },
  { id: 'chela', n: 'Tía Chela', skin: 0xf2a3b8, nose: 0xd8738f, hair: 'bun', hc: 0xe9e4f0, glasses: 1, ear: 1, shirt: 0x8e5cc8, hd: [.42, .42, .4] },
  { id: 'cabro', n: 'El Cabro', skin: 0x7ac8e8, nose: 0xf07a3a, hair: 'gorro', hc: 0xe0402a, shirt: 0x3cba54, hd: [.46, .46, .42], ey: 1.3, freck: 1 },
  { id: 'jefa', n: 'La Jefa', skin: 0xb87ad8, nose: 0x9a58b8, hair: 'afro', hc: 0xd8402a, pearls: 1, shirt: 0x1a3a7a, hd: [.4, .44, .4], lips: 1 },
  { id: 'flaco', n: 'El Flaco', skin: 0x9ad860, nose: 0x6aa840, hair: 'spikes', hc: 0x2a1640, shirt: 0xf2c230, hd: [.34, .52, .36], ey: .9 },
  { id: 'huaso', n: 'Don Lucho', skin: 0xe0b07a, nose: 0xc08850, hair: 'chupalla', hc: 0xd8b860, mus: 1.3, shirt: 0x7a2a1e, fat: .25, hd: [.44, .4, .42] },
  { id: 'cata', n: 'La Cata', skin: 0xffc89a, nose: 0xf0906a, hair: 'pigtails', hc: 0xf2d030, shirt: 0xff7ab0, hd: [.42, .42, .4], freck: 1, ey: 1.15 },
  { id: 'profe', n: 'El Profe', skin: 0x8ab0e0, nose: 0x5a80c0, hair: 'bald', hc: 0xdedad2, glasses: 1, mus: .8, shirt: 0x6a5a40, hd: [.44, .46, .42] },
];
/* elencos de los menús temáticos (mismo taller de títeres, con piezas extra):
   eyes: 1 cíclope / 3 tres ojos · ant: antenas (glow = color de la punta, antL = largo) · helmet: burbujita en la cabeza · collar: 'space'
   earT: 'point' | 'fin' | 'none' · horns · fang · goatee · tail · cape · nose: null = sin nariz
   odd: ojos dispares · droop: párpado caído (1 = un ojo, 2 = los dos) · sclera · stitch · band · plaster · torn · wrap · tooth · fc: color de pecas */
export const ALIENS = [
  { id: 'zorp', n: 'Zorp', skin: 0x7ee05a, nose: null, eyes: 1, shine: 1, ant: 2, glow: 0xff4fd8, hair: 'none', hc: 0x2a5a1a, earT: 'fin', shirt: 0x5a3ad0, collar: 'space', cc: 0x40e0f0, hd: [.46, .42, .42] },
  { id: 'blip', n: 'Blip', skin: 0xb07ae8, nose: 0x8a58c8, eyes: 3, shine: 1, ant: 1, glow: 0x7dffb0, hair: 'none', hc: 0x4a2a6a, earT: 'none', shirt: 0x30c0d8, collar: 'space', cc: 0xd0d8e8, hd: [.44, .44, .42] },
  { id: 'quixi', n: 'Quixi', skin: 0x5ad8e0, nose: 0x38a8c0, ey: 1.4, shine: 1, fem: 1, helmet: 1, ant: 1, antL: .45, glow: 0xffe040, hair: 'none', hc: 0x1a5a6a, earT: 'fin', shirt: 0xf0a030, collar: 'space', cc: 0xffffff, hd: [.42, .42, .4] },
  { id: 'gloop', n: 'Gloop', skin: 0xc8f060, nose: 0x98c040, eyes: 1, shine: 1, ant: 2, glow: 0x5ae8ff, hair: 'none', hc: 0x5a7a20, earT: 'fin', freck: 1, fc: 0x6aa030, shirt: 0xe04a8a, collar: 'space', cc: 0x40e0f0, fat: .4, hd: [.46, .4, .42] },
  { id: 'nibu', n: 'Nibu', skin: 0x8a8af0, nose: 0x6a6ad0, ey: 1.2, shine: 1, ant: 2, glow: 0xff8a30, hair: 'brain', hc: 0xc0b8ff, earT: 'none', shirt: 0x40c070, collar: 'space', cc: 0xf0c040, hd: [.42, .46, .42] },
];
export const DEVILS = [
  { id: 'chispa', n: 'Chispa', skin: 0xe8402a, nose: 0xb82a1a, horns: 0xfff0d0, earT: 'point', hair: 'tuft', hc: 0x2a0a0a, fang: 1, tail: 1, shirt: 0x2a1a2a, cape: 0x3a1a4a, hd: [.44, .42, .42] },
  { id: 'brasita', n: 'Brasita', skin: 0xff8a3a, nose: 0xe05a2a, horns: 0xffe8b0, earT: 'point', hair: 'pigtails', hc: 0x3a1010, fem: 1, freck: 1, fc: 0xb83a1a, tail: 1, shirt: 0xffd040, hd: [.42, .42, .4], ey: 1.15 },
  { id: 'azufre', n: 'Don Azufre', skin: 0xc0283a, nose: 0x8a1828, horns: 0xf4e0c0, earT: 'point', hair: 'slick', hc: 0x1a0a0a, mus: .8, goatee: 1, tail: 1, cape: 0x141014, shirt: 0x6a1a8a, fat: .35, hd: [.44, .4, .42] },
  { id: 'pimenton', n: 'Pimentón', skin: 0xf05a30, nose: 0xc03a1a, horns: 0xfff6e0, earT: 'point', hair: 'spikes', hc: 0x2a0808, fang: 1, glasses: 1, tail: 1, shirt: 0x2a8a3a, hd: [.36, .5, .38], ey: .95 },
  { id: 'fueguina', n: 'Fueguina', skin: 0xff6a7a, nose: 0xe0485a, horns: 0xf0c040, earT: 'point', hair: 'bun', hc: 0x2a0a1a, pearls: 1, lips: 1, tail: 1, cape: 0x8a1030, shirt: 0x1a1a2a, hd: [.42, .42, .4] },
];
export const ZOMBIES = [
  { id: 'ramon', n: 'Ramón', skin: 0x9ab88a, nose: 0x7a9a6a, hair: 'messy', hc: 0x3a3020, odd: 1, droop: 1, sclera: 0xf4f0d0, stitch: 1, torn: 1, tooth: 1, shirt: 0x8a6a4a, hd: [.44, .42, .42] },
  { id: 'vendada', n: 'La Vendada', skin: 0xa8c8a0, nose: 0x88a880, hair: 'bun', hc: 0x6a6a5a, fem: 1, odd: 1, sclera: 0xf4f0d0, band: 1, plaster: 1, wrap: 1, shirt: 0xb07aa8, hd: [.42, .42, .4] },
  { id: 'sombrero', n: 'Don Sombrero', skin: 0x8ab0a0, nose: 0x6a9080, hair: 'tophat', hc: 0x2a2a30, mus: .6, droop: 2, sclera: 0xf4f0d0, stitch: 1, torn: 1, shirt: 0x4a5a7a, fat: .3, hd: [.44, .4, .42] },
  { id: 'pelusa', n: 'Pelusa', skin: 0xb8d0a0, nose: 0x98b080, hair: 'mohawk', hc: 0x5a8a3a, ey: 1.2, odd: 1, freck: 1, fc: 0x6a8a5a, sclera: 0xf4f0d0, tooth: 1, plaster: 1, torn: 1, shirt: 0xe0b030, hd: [.42, .42, .4] },
  { id: 'profez', n: 'Profe Zombi', skin: 0x9aa8b8, nose: 0x7a88a0, hair: 'bald', hc: 0xd8d8c8, glasses: 1, droop: 1, sclera: 0xf4f0d0, stitch: 1, wrap: 1, shirt: 0x6a5a40, hd: [.44, .46, .42] },
];
export const THEME_CAST = { alien: ALIENS, infierno: DEVILS, zombi: ZOMBIES };
const fm = new Map(); const felt = c => { if (!fm.has(c)) fm.set(c, M.felt(c)); return fm.get(c); };
const HEMI = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
// piezas compartidas de los personajes temáticos (una geometría para todos, se escala)
const CYL = new THREE.CylinderGeometry(1, 1, 1, 10), CONE = new THREE.ConeGeometry(1, 1, 8), CONE4 = new THREE.ConeGeometry(1, 1, 4), BOX = new THREE.BoxGeometry(1, 1, 1);
const TORB = new THREE.TorusGeometry(1, .09, 6, 24), LID = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI, 0, Math.PI / 2);
const COLL = new THREE.CylinderGeometry(.52, .3, .28, 20, 1, true), CAPE = new THREE.CylinderGeometry(.66, .95, 1.5, 16, 1, true, Math.PI * .55, Math.PI * .9);
const TAILR = .4, TAILA = Math.PI * .6, TAILG = new THREE.TorusGeometry(TAILR, .05, 6, 14, TAILA);
const XM = new Map(), xm = (k, f) => { if (!XM.has(k)) XM.set(k, f()); return XM.get(k); };
const glowM = c => xm('g' + c, () => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.4, roughness: .3 }));
const feltDS = c => xm('d' + c, () => { const m = M.felt(c); m.side = THREE.DoubleSide; return m; });
const glassM = () => xm('glass', () => new THREE.MeshPhysicalMaterial({ color: 0xd8f6ff, transparent: true, opacity: .26, roughness: .05, clearcoat: 1, depthWrite: false }));
const scleraM = c => xm('s' + c, () => new THREE.MeshStandardMaterial({ color: c, roughness: .2 }));
const shineM = () => xm('shine', () => new THREE.MeshBasicMaterial({ color: 0xffffff }));
export const PH = 2.5;   // alto del títere (unidades) hasta la coronilla
const RX = .8, RY = .7, RZ = .72, TC = Math.PI * .6;
function buildHead(c) {
  const cy = Math.cos(TC) * RY, cr = Math.sin(TC), sk = felt(c.skin), hc = felt(c.hc ?? 0x1a1414);
  const head = new THREE.Group(), hk = c.hd ? c.hd[1] / .42 : 1;
  const hcG = new THREE.Group(); hcG.scale.set(1, hk > 1.1 ? 1.15 : 1, 1); head.add(hcG);
  hcG.add(mesh(geoM('Sphere', 1, 28, 8, 0, Math.PI * 2, TC, Math.PI - TC), sk, null, [RX, RY, RZ]));            // mandíbula
  hcG.add(mesh(geoM('Circle', 1, 28), felt(0x7a1220), [0, cy - .01, 0], [RX * cr * .96, RZ * cr * .96, 1], [-Math.PI / 2, 0, 0]));
  hcG.add(mesh(ball, felt(0xe0566a), [0, cy + .02, .3], [.28, .08, .24]));                                                // lengua
  const hz = -RZ * cr * .9, up = new THREE.Group(); up.position.set(0, cy, hz); hcG.add(up);
  const U = new THREE.Group(); U.position.set(0, -cy, -hz); up.add(U);
  U.add(mesh(geoM('Sphere', 1, 28, 14, 0, Math.PI * 2, 0, TC), sk, null, [RX, RY, RZ]));
  U.add(mesh(geoM('Circle', 1, 28), felt(c.lips ? 0xd0204a : 0x8a1626), [0, cy + .01, 0], [RX * cr * .96, RZ * cr * .96, 1], [Math.PI / 2, 0, 0]));
  if (c.earT !== 'none') for (const s of [-1, 1]) U.add(c.earT === 'point' ? mesh(CONE, sk, [s * .84, .12, -.05], [.1, .36, .08], [0, 0, -s * 1.15])   // orejas (puntudas de diablito, aletas de alien)
    : c.earT === 'fin' ? mesh(ball, sk, [s * .82, .12, -.06], [.05, .28, .2], [0, 0, -s * .45]) : mesh(ball, sk, [s * .79, .06, -.05], [.09, .16, .12]));
  if (c.nose != null) U.add(mesh(ball, felt(c.nose), [0, .04, .74], [.14, .12, .12]));                                   // nariz
  if (c.mus) { const m = new THREE.Group(); m.position.set(0, -.07, .66); m.scale.setScalar(c.mus); U.add(m); m.add(mesh(ball, hc, [0, 0, .07], [.14, .09, .09]));
    for (const s of [-1, 1]) { m.add(mesh(ball, hc, [s * .16, -.015, .04], [.17, .1, .1], [0, 0, s * .22])); m.add(mesh(ball, hc, [s * .33, -.06, -.04], [.13, .08, .08], [0, s * .35, s * .65])); } }
  // ojos: media pelota de ping-pong + pupila de fieltro + ceja
  const er0 = .205 * (c.ey || 1), pup = [], brows = [], ek = c.ey > 1 ? 1.1 : 1, base = !c.eyes, er = er0;
  // [x, y, tamaño]: dos ojos normales (o dispares), cíclope o tres ojos
  const EY = c.eyes === 1 ? [[0, .3, 1.55]] : c.eyes === 3 ? [[-.25, .22, .78], [.25, .22, .78], [0, .52, .7]] : [[-.21 * ek, .28, c.odd ? 1.12 : 1], [.21 * ek, .28, c.odd ? .8 : 1]];
  const scl = c.sclera ? scleraM(c.sclera) : M.eye, srf = (x, y) => RZ * Math.sqrt(Math.max(.03, 1 - (x / RX) ** 2 - (y / RY) ** 2));
  EY.forEach(([ex, ey, ks], k) => {
    const s = Math.sign(ex), r = er0 * ks;
    const e = new THREE.Group(); e.position.set(ex, ey, base ? .55 : srf(ex, ey) - .08 - (r - .205) * .3); e.rotation.set(-.22 - Math.max(0, ey - .3) * 1.4, s * .2, 0); U.add(e);
    e.add(mesh(HEMI, scl, null, r, [Math.PI / 2, 0, 0]));
    const pv = new THREE.Group(); e.add(pv); pup.push(pv); pv.add(mesh(geoM('Sphere', r * 1.02, 12, 4, 0, Math.PI * 2, 0, .4), M.pupil, null, null, [Math.PI / 2, 0, 0]));
    if (c.shine) pv.add(mesh(ball, shineM(), [r * .3, r * .32, r * .97], r * .16));                                    // brillo de ojo de alien
    if (c.droop && (k === 0 || c.droop > 1)) e.add(mesh(LID, sk, null, r * 1.1, [k ? .5 : .35, 0, 0]));                // párpado caído de zombi
    if (k === 2) return;                                                                                                // el tercer ojo no lleva ceja
    const bx = base ? s * .22 : ex, by = ey + r + .07, b = mesh(geoM('Capsule', .045, .16, 4, 8), hc, [bx, by, base ? .52 : srf(bx, by) + .01], s ? null : [1, 1.6, 1], [0, 0, Math.PI / 2]);
    b.userData.s = s; b.userData.y0 = ey + r; U.add(b); brows.push(b);
  });
  if (c.horns) for (const s of [-1, 1]) U.add(mesh(CONE, felt(c.horns), [s * .44, .8, .02], [.11, .3, .11], [0, 0, -s * .4]));   // cachitos
  const ant = [];
  if (c.ant) { const L = c.antL || 1, tip = glowM(c.glow ?? 0x7dffb0), stk = felt(c.antC ?? c.skin), ay = c.hair === 'brain' ? .95 : .58;   // antenas con la punta que brilla
    for (let k = 0; k < c.ant; k++) { const s = c.ant === 1 ? 0 : k ? 1 : -1, a = new THREE.Group(); a.position.set(s * .3, ay, -.08); a.rotation.z = -s * .4; U.add(a);
      a.add(mesh(CYL, stk, [0, .22 * L, 0], [.03, .44 * L, .03])); a.add(mesh(ball, tip, [0, .46 * L, 0], .1)); ant.push(a); } }
  if (c.helmet) { U.add(mesh(HEMI, glassM(), [0, .38, -.02], [.7, .66, .64])); U.add(mesh(TORB, M.silver, [0, .38, -.02], [.7, .64, 1], [Math.PI / 2, 0, 0])); }   // burbuja espacial
  if (c.fang) for (const s of [-1, 1]) U.add(mesh(CONE, M.white, [s * .16, cy - .04, .6], [.045, .1, .045], [Math.PI, 0, 0]));   // colmillitos
  if (c.tooth) U.add(mesh(BOX, M.white, [.1, cy - .04, .61], [.09, .1, .03]));                                         // un diente salido
  if (c.goatee) hcG.add(mesh(CONE, hc, [0, -.66, .36], [.1, .26, .08], [Math.PI - .5, 0, 0]));                        // perita
  if (c.stitch) { const st = new THREE.Group(); st.position.set(.22, .5, srf(.22, .5) - .02); st.rotation.set(-.75, .25, .3); U.add(st); const dk = felt(0x2a2020);   // costura
    st.add(mesh(BOX, dk, null, [.32, .022, .02])); for (let i = 0; i < 4; i++) st.add(mesh(BOX, dk, [-.12 + i * .08, 0, 0], [.02, .1, .02])); }
  if (c.band) { const bd = felt(0xf0e8d2); U.add(mesh(TORB, bd, [0, .42, -.04], [.74, .66, 1], [Math.PI / 2 + .15, 0, .2])); for (const z of [-.3, -.48]) U.add(mesh(ball, bd, [-.66, .32, z], [.08, .12, .06])); }   // venda
  if (c.plaster) for (const s of [-1, 1]) U.add(mesh(BOX, felt(0xf0c8a0), [.4, .02, .56], [.22, .06, .02], [0, .55, s * .6]));   // parche curita
  if (c.lips || c.fem) for (const s of [-1, 1]) U.add(mesh(ball, felt(0xff7a8a), [s * .43, -.02, .56], [.12, .07, .05], [0, s * .6, 0]));     // mejillas
  if (c.freck) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) U.add(mesh(ball, felt(c.fc ?? 0x8a4a2a), [s * (.36 + i * .07), .02 - (i % 2) * .05, .6 - i * .03], .022));
  if (c.glasses) { for (const s of [-1, 1]) U.add(mesh(geoM('Torus', er, .022, 6, 22), M.frame, [s * .22, .28, .72])); U.add(mesh(geoM('Cylinder', .018, .018, .14, 6), M.frame, [0, .3, .74], null, [0, 0, Math.PI / 2])); }
  if (c.ear) for (const s of [-1, 1]) U.add(mesh(ball, M.gold, [s * .8, -.14, -.04], .055));
  const H = c.hair, cap = (y = .36, k = 1) => U.add(mesh(ball, hc, [0, y, -.14], [.85 * k, .48 * k, .78 * k]));
  if (H === 'boina') { U.add(mesh(ball, hc, [.06, .6, -.04], [.86, .2, .84], [0, 0, -.16])); U.add(mesh(ball, hc, [.06, .8, -.04], .05)); }
  if (H === 'bun') { cap(.36); U.add(mesh(ball, hc, [0, .66, -.5], .27)); for (const s of [-1, 1]) U.add(mesh(ball, hc, [s * .66, .24, -.18], [.2, .3, .28])); }
  if (H === 'gorro') { U.add(mesh(HEMI, hc, [0, .3, -.04], [.86, .64, .82])); U.add(mesh(geoM('Torus', .84, .09, 8, 28), felt(0xfff3dc), [0, .32, -.04], [1, .97, 1], [Math.PI / 2 + .08, 0, 0])); U.add(mesh(ball, felt(0xfff3dc), [0, 1.0, -.08], .17)); }
  if (H === 'afro') { U.add(mesh(ball, hc, [0, .42, -.22], [1.18, .92, .98])); }
  if (H === 'spikes') { cap(.3, .97); for (let i = -2; i <= 2; i++) U.add(mesh(geoM('Cone', .11, .42, 6), hc, [i * .14, .78 - Math.abs(i) * .05, -.08], null, [-.2, 0, -i * .3])); }
  if (H === 'chupalla') { U.add(mesh(geoM('Cylinder', 1.45, 1.45, .05, 32), hc, [0, .55, -.05], null, [-.08, 0, 0])); U.add(mesh(geoM('Cylinder', .58, .66, .38, 24), hc, [0, .76, -.08])); U.add(mesh(geoM('Cylinder', .665, .665, .08, 24), M.black, [0, .62, -.08])); }
  if (H === 'pigtails') { cap(.36); for (const s of [-1, 1]) { U.add(mesh(ball, hc, [s * .95, .12, -.1], [.22, .32, .22])); U.add(mesh(ball, M.red, [s * .8, .3, -.1], .08)); } }
  if (H === 'bald') { for (const s of [-1, 1]) U.add(mesh(ball, hc, [s * .74, .18, -.1], [.14, .2, .22])); }
  if (H === 'slick') { cap(.34, .99); }
  if (H === 'brain') U.add(mesh(ball, hc, [0, .48, -.12], [.82, .62, .78]));                                              // cabezón de alien
  if (H === 'tuft') { cap(.33, .97); for (let i = -1; i <= 1; i++) U.add(mesh(CONE, hc, [i * .13, .84 - Math.abs(i) * .05, -.02], [.1, .28, .1], [-.3, 0, -i * .45])); }   // chasquilla de llamita
  if (H === 'messy') { cap(.34, .98); for (const [x, y, z, r] of [[-.3, .74, .1, .15], [.1, .82, 0, .17], [.36, .68, -.1, .14], [-.1, .76, -.36, .16], [.5, .48, .18, .1], [-.52, .54, .14, .11]]) U.add(mesh(ball, hc, [x, y, z], r));
    for (const s of [-1, 1]) U.add(mesh(CONE, hc, [s * .22, .86, -.2], [.06, .26, .06], [s * .3, 0, -s * .7])); }   // pelo revuelto con mechas paradas
  if (H === 'mohawk') { cap(.32, .96); for (let k = 0; k < 5; k++) U.add(mesh(CONE, hc, [0, .86 - Math.abs(k - 1.5) * .04, .32 - k * .17], [.07, .3, .12], [-.35 + k * .18, 0, 0])); }
  if (H === 'tophat') { cap(.32, .96); const th = new THREE.Group(); th.position.set(.16, .66, -.08); th.rotation.set(-.12, 0, -.38); U.add(th);   // sombrero de copa chueco
    th.add(mesh(CYL, hc, null, [.62, .05, .6])); th.add(mesh(CYL, hc, [0, .32, 0], [.4, .62, .4])); th.add(mesh(CYL, felt(0x7a3a8a), [0, .08, 0], [.41, .1, .41])); th.add(mesh(BOX, felt(0x8a8a5a), [.25, .4, .3], [.14, .14, .02], [0, .6, .3])); th.add(mesh(ball, felt(0xf2e060), [-.36, .12, .18], .08)); }
  let open = .1;
  const face = m => { const ang = m === 'angry'; brows.forEach(b => { const s = b.userData.s; b.rotation.z = Math.PI / 2 + s * (ang ? -.5 : .18); b.position.y = b.userData.y0 + (ang ? .02 : .09); }); open = m === 'happy' ? .4 : ang ? .06 : .14; };
  return { head, up, pup, brows, face, ant, jaw: v => { up.rotation.x = -(v ?? open) * .55; }, open: () => open };
}
// cuerpo de títere: manga de tela (torso que sigue hacia abajo), cuello, brazos de tela con mitón y pulgar
function buildPerson(happy, c) {
  c = c || pick(CAST);
  const g = new THREE.Group(), shirt = felt(c.shirt), sk = felt(c.skin), hand = felt(new THREE.Color(c.skin).multiplyScalar(.9).getHex());
  const prof = [[0, .86], [.2, .85], [.42, .8], [.55, .68], [.6, .5], [.6, -1.2], [0, -1.2]].map(([x, y]) => new THREE.Vector2(x, y));
  const torso = mesh(new THREE.LatheGeometry(prof, 24), shirt, null, [1, 1, .8]); g.add(torso);
  const belly = mesh(ball, shirt, [0, .05, .22], [.5, .55, .42]); g.add(belly);
  g.add(mesh(new THREE.CylinderGeometry(.26, .3, .3, 14), sk, [0, .9, 0]));
  if (c.pearls) for (let i = 0; i < 11; i++) { const a = -1.3 + i * .26; g.add(mesh(ball, M.white, [Math.sin(a) * .36, .8 - Math.cos(a) * .06, Math.cos(a) * .3], .05)); }
  else if (c.collar === 'space') { g.add(mesh(COLL, feltDS(c.cc ?? 0xd0d8e8), [0, .86, 0])); for (const s of [-1, 1]) g.add(mesh(ball, glowM(c.glow ?? 0x7dffb0), [s * .4, .86, .26], .05)); }   // cuello espacial con lucecitas
  else g.add(mesh(new THREE.TorusGeometry(.33, .08, 8, 24), felt(new THREE.Color(c.shirt).multiplyScalar(.7).getHex()), [0, .8, 0], [1, .85, 1], [Math.PI / 2, 0, 0]));
  if (c.cape) { const cm = feltDS(c.cape); torso.add(mesh(CAPE, cm, [0, .1, -.02])); for (const s of [-1, 1]) g.add(mesh(CONE4, cm, [s * .34, 1.02, -.28], [.2, .38, .05], [-.3, 0, -s * .5])); }   // capita con cuello parado (crece con la guata)
  let tail = null;
  if (c.tail) { tail = new THREE.Group(); tail.position.set(.5, .25, -.3); tail.rotation.set(0, -.4, .6); tail.userData.ry = -.4; torso.add(tail);   // cola de flecha
    const tm = felt(c.tailC ?? c.skin), ex = TAILR + TAILR * Math.cos(Math.PI - TAILA), ey = TAILR * Math.sin(Math.PI - TAILA), ta = Math.PI - TAILA, tx = Math.sin(ta), ty = -Math.cos(ta);
    tail.add(mesh(TAILG, tm, [TAILR, 0, 0], null, [0, 0, Math.PI - TAILA])); tail.add(mesh(CONE4, felt(c.hc ?? 0x1a1414), [ex + tx * .1, ey + ty * .1, 0], [.14, .24, .05], [0, 0, Math.atan2(ty, tx) - Math.PI / 2])); }
  const Hh = buildHead(c); Hh.head.position.y = .95 + .67; g.add(Hh.head);
  const mkArm = s => { const a = new THREE.Group(); a.position.set(s * .5, .66, 0); g.add(a);
    a.add(mesh(new THREE.CapsuleGeometry(.12, .5, 4, 10), shirt, [0, -.32, 0]));
    if (c.torn) { a.add(mesh(BOX, felt(0x6a8a4a), [s * .02, -.26, .12], [.15, .15, .03], [0, 0, .3])); for (const x of [-.07, .07]) a.add(mesh(CONE, shirt, [x, -.66, .06], [.06, .13, .05], [Math.PI, 0, 0])); }   // parche y manga rota
    if (c.wrap && s < 0) for (let k = 0; k < 3; k++) a.add(mesh(TORB, felt(0xf0e8d2), [0, -.12 - k * .15, 0], [.15, .15, 1.4], [Math.PI / 2, 0, (k - 1) * .2]));   // brazo vendado
    const h = new THREE.Group(); h.position.y = -.68; a.add(h); h.add(mesh(ball, hand, [0, -.1, 0], [.16, .2, .11])); h.add(mesh(ball, hand, [-s * .13, -.04, .02], [.06, .1, .06], [0, 0, -s * .6])); return a; };
  const arm = mkArm(1), arm2 = mkArm(-1);
  Hh.face(happy ? 'happy' : 'angry'); Hh.jaw();
  return { g, head: Hh.head, arm, arm2, skin: sk, face: Hh.face, jaw: Hh.jaw, open: Hh.open, torso, belly, c, fat0: c.fat || 0, ant: Hh.ant, tail, brows: Hh.brows, up: Hh.up, pup: Hh.pup };
}
/* ---------- público enojado: suben desde abajo, agitan el puño y le tiran tomates al chef y al pudú ---------- */
const pick = a => a[Math.random() * a.length | 0];
function buildTomato() { const g = new THREE.Group(); g.add(mesh(ball, M.tomato, null, [.5, .44, .5])); for (let i = 0; i < 5; i++) g.add(mesh(new THREE.ConeGeometry(.08, .3, 4), M.leaf, [Math.cos(i * 1.26) * .12, .44, Math.sin(i * 1.26) * .12], null, [Math.sin(i * 1.26) * 1.2, 0, -Math.cos(i * 1.26) * 1.2])); return g; }
// targets: [() => {x,y}] (cabezas en px); onHit(i). n personas; cada una tira 1–2 tomates.
export function crowd({ n = 3, h = 120, targets = [], onHit } = {}) {
  if (!init() || !targets.length) return false; busy(9);
  const W0 = innerWidth, H0 = innerHeight, ppl = [], narrow = W0 < 700, seated = DN ? DN.cast : [], free = CAST.filter(c => !seated.includes(c)).sort(() => Math.random() - .5);
  for (let i = 0; i < n; i++) {
    const P = buildPerson(false, free[i % free.length]), sc = h / PH; P.g.scale.setScalar(sc); S.add(P.g);
    const x = narrow ? W0 * (.3 + .4 * (i + .5) / n) : W0 * (i + .5) / n + (Math.random() - .5) * W0 * .08, d = .15 + i * .35 + Math.random() * .2;
    const p = { P, x, rise: 0, t: -d, shots: 1 + (Math.random() < .5 ? 1 : 0), next: .7 + Math.random() * .4, bye: false };
    ppl.push(p);
    acts.add({ g: P.g, tick(dt, T) {
      p.t += dt; if (p.t < 0) { P.g.visible = false; return true; } P.g.visible = true;
      p.rise = ease(p.rise, p.bye ? 0 : 1, p.bye ? 5 : 7, dt);
      P.head.rotation.z = Math.sin(T * 9 + i) * .12; P.arm2.rotation.z = -2.5 + Math.sin(T * 14 + i) * .35; P.jaw(.3 + Math.abs(Math.sin(T * 7 + i)) * .5);   // agita el puño y abuchea
      if (!p.bye && p.shots > 0 && p.t > p.next) { p.shots--; p.next = p.t + .9; P.arm.rotation.z = 2.6; throwT(p, i); }
      P.arm.rotation.z = ease(P.arm.rotation.z, .3, 4, dt);
      if (p.shots <= 0 && p.t > p.next + .3) p.bye = true;
      at(P.g, p.x, H0 + (1 - p.rise) * h * 1.2 - h * .02);
      return !(p.bye && p.rise < .02);
    } });
  }
  function throwT(p, i) {
    const k = (i + p.shots) % targets.length, T0 = { x: p.x + .5 * h / PH, y: H0 - h * .9 }, tg = targets[k](); if (!tg) return;
    const Tm = buildTomato(), s = h * .16; Tm.scale.setScalar(s); S.add(Tm); let u = 0; const dur = .55;
    acts.add({ g: Tm, tick(dt) {
      u += dt / dur; const q = targets[k]() || tg, x = T0.x + (q.x - T0.x) * u, y = T0.y + (q.y - T0.y) * u - Math.sin(Math.min(1, u) * Math.PI) * h * 1.1;
      Tm.rotation.z += dt * 9; at(Tm, x, y);
      if (u >= 1) { onHit?.(k); return false; } return true;
    } });
  }
  start(); return true;
}

/* ---------- comensales: gente sentada a la mesa (esquinas de abajo) que recibe y se come lo que cocinas ---------- */
let BEAT = null; export function beat(ph) { BEAT = ph; }
let DN = null;
let _chk = null;
function checkM() { if (_chk) return _chk; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#f6f0e2' : '#c8202a'; x.fillRect(i * 16, j * 16, 16, 16); }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(3, 1.2); tx.magFilter = THREE.NearestFilter; return (_chk = new THREE.MeshStandardMaterial({ map: tx, roughness: .95 })); }
function buildDiner(c) {
  const P = buildPerson(true, c), g = new THREE.Group(); g.add(P.g);
  const t = new THREE.Group(); t.position.set(0, .45, .75); t.scale.setScalar(1.3); g.add(t);
  // mesa de comedor que se lea al tiro: mantel a cuadros rojo y blanco, plato blanco grande inclinado hacia ti
  t.add(mesh(new THREE.BoxGeometry(1.7, .62, .5), checkM(), [0, -.32, 0]));                   // mantel a cuadros
  t.add(mesh(new THREE.BoxGeometry(1.74, .05, .55), checkM(), [0, -.04, 0]));
  const plate = new THREE.Group(); plate.position.set(0, .1, .1); plate.rotation.x = .95; t.add(plate);
  plate.add(mesh(new THREE.CylinderGeometry(.42, .34, .05, 28), M.white)); plate.add(mesh(new THREE.TorusGeometry(.36, .035, 6, 28), M.white, [0, .03, 0], null, [Math.PI / 2, 0, 0]));
  plate.add(mesh(new THREE.TorusGeometry(.26, .012, 4, 28), M.red, [0, .03, 0], null, [Math.PI / 2, 0, 0]));   // filete rojo del plato
  // tenedor y cuchillo parados en los puños (el típico comensal con hambre) + babero
  const utensil = knife => { const u = new THREE.Group(); u.add(mesh(new THREE.BoxGeometry(.07, .3, .05), felt(0x6a3a1a), [0, .05, 0]));
    if (knife) u.add(mesh(new THREE.BoxGeometry(.1, .34, .025), M.silver, [.015, .36, 0])); else { u.add(mesh(new THREE.BoxGeometry(.05, .16, .03), M.silver, [0, .26, 0])); u.add(mesh(new THREE.BoxGeometry(.16, .04, .03), M.silver, [0, .34, 0])); for (const x of [-.06, 0, .06]) u.add(mesh(new THREE.BoxGeometry(.025, .16, .025), M.silver, [x, .43, 0])); }
    return u; };
  const fists = [];
  { const fist = felt(new THREE.Color(c?.skin ?? P.c.skin).multiplyScalar(.9).getHex());
    for (const [x, kn] of [[-.66, false], [.66, true]]) { const u = utensil(kn); u.position.set(x, .02, .12); u.rotation.z = x < 0 ? .12 : -.12; u.add(mesh(ball, fist, [0, .06, .03], [.13, .12, .11])); t.add(u); fists.push(u); } }   // puños en la mesa, tenedor y cuchillo parados
  { const sh = new THREE.Shape(); sh.moveTo(-.34, 0); sh.lineTo(.34, 0); sh.lineTo(0, -.5); sh.closePath(); const bib = mesh(new THREE.ShapeGeometry(sh), felt(0xfbf6ea), [0, .8, .5], null, [-.45, 0, 0]); bib.material.side = THREE.DoubleSide; P.g.add(bib);
    const tr = new THREE.Shape(); tr.moveTo(-.34, 0); tr.lineTo(.34, 0); tr.lineTo(.3, -.06); tr.lineTo(-.3, -.06); tr.closePath(); P.g.add(mesh(new THREE.ShapeGeometry(tr), M.red, [0, .8, .505], null, [-.45, 0, 0])); }   // babero con ribete
  const dish = new THREE.Mesh(new THREE.PlaneGeometry(.78, .78), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false })); dish.position.set(0, .36, .32); dish.visible = false; t.add(dish);   // la comida servida grande, que se vea qué le llegó
  // esqueleto de fieltro: aparece cuando un comensal se muere de hambre (solo de adorno)
  const sk = new THREE.Group(), bn = felt(0xf3ecd8), dk = felt(0x2a1e18); sk.visible = false; g.add(sk);
  sk.add(mesh(ball, bn, [0, 1.6, 0], [.62, .58, .55])); for (const x of [-1, 1]) sk.add(mesh(ball, dk, [x * .22, 1.66, .46], [.15, .17, .08]));
  sk.add(mesh(ball, dk, [0, 1.48, .5], [.06, .08, .05])); const sj = new THREE.Group(); sj.position.set(0, 1.3, .1); sk.add(sj); sj.add(mesh(ball, bn, [0, -.06, .12], [.42, .16, .4]));
  for (let i = 0; i < 5; i++) sj.add(mesh(new THREE.BoxGeometry(.06, .08, .04), M.white, [-.16 + i * .08, .05, .46]));
  sk.add(mesh(new THREE.CylinderGeometry(.07, .07, 1, 8), bn, [0, .5, -.1]));
  for (let i = 0; i < 4; i++) sk.add(mesh(new THREE.TorusGeometry(.36 - i * .03, .045, 6, 18, Math.PI * 1.3), bn, [0, .9 - i * .2, 0], null, [Math.PI / 2, 0, -Math.PI * .15 - Math.PI / 2]));
  const sa = [-1, 1].map(x => { const a = new THREE.Group(); a.position.set(x * .45, .95, 0); sk.add(a); a.add(mesh(new THREE.CylinderGeometry(.05, .05, .7, 8), bn, [0, -.35, 0])); a.add(mesh(ball, bn, [0, -.72, 0], .1)); return a; });
  if (BAKE()) { const keep = new Set([P.torso, P.belly, dish, ...P.brows]); g.userData.bake = bake(g, keep); }
  return { g, P, dish, plate, sk, sj, sa, t, fists };
}
// spots: [{x, y (borde de abajo), h}]
// cada comensal lleva su propio foco desde arriba: cara iluminada, cuerpo en sombra
export function diners(spots, cb = {}) {
  if (!init()) return null; if (DN) DN.remove();
  const cast = [...(THEME_CAST[cb.theme] || CAST)].sort(() => Math.random() - .5), list   /* cb.theme = id del menú: 'alien' | 'infierno' | 'zombi' usan su elenco */ = spots.map((sp, i) => { const D = buildDiner(cast[i % cast.length]); S.add(D.g); D.fists.forEach(f => addRod(f, D.g, Math.max(1.3, sp.h / PH * .04), 'back'));   /* varillas desde los puños, por detrás de la mesa */ { const sp = new THREE.SpotLight(0xfff1d6, 6, 0, .42, .55, 0), tg = new THREE.Object3D(); tg.position.set(0, PH * .75, 0); sp.position.set(0, PH * 2.2, PH * 1.1); sp.target = tg; D.g.add(sp, tg); } const st = { sp, eat: 0, food: 0, mood: 'wait', moodT: 0, ph: Math.random() * 6, idle: 0, gag: null, gT: 0, nextGag: 4 + Math.random() * 5, i }; return { D, st }; });
  const place = () => list.forEach(({ D, st }) => { const sc = st.sp.h / PH, ry = st.sp.x < innerWidth / 2 ? .6 : -.6; D.g.scale.setScalar(sc); at(D.g, st.sp.x, st.sp.y - sc * .55); D.g.rotation.y = ry; D.dish.rotation.y = -ry; });
  place(); setTimeout(warmUp, 400);
  const act = { g: new THREE.Group(), tick(dt, T) {
    for (const { D, st } of list) {
      const P = D.P, i = st.i, other = list[1 - i]; st.moodT = Math.max(0, st.moodT - dt);
      const b = BEAT == null ? 0 : Math.pow(1 - BEAT, 3);   // rebote al ritmo de la música
      const sw = (i % 2 ? 1 : -1) * Math.sin(T * 2.2 + i);   // bailan al ritmo: saltito, cabeza de lado a lado y brazos arriba en cada golpe
      let px = 0, bob = b * .28, headX = .12, headY = 0, headZ = Math.sin(T * 1.3 + st.ph) * .08 + b * .3 * Math.sign(sw || 1), a1 = .12 + b * 1.3, a2 = -.12 - b * 1.3, jaw = P.open(), lean = -.22;
      if (D.ghost) { const j = Math.abs(Math.sin(T * 4.5 + st.ph)), q = j < .25 ? (.25 - j) * 1.2 : 0; D.ghost.position.y = .25 + j * .55; D.ghost.scale.set(1 + q, 1 - q, 1 + q); }   /* lo que pide salta en su plato: "¡esto quiero!" */
      st.cr = st.cr || []; if (st.cr.length) crumbsTick(st, dt);
      if (st.food > 0) {   // come EXAGERADO: cuchara a la boca a toda velocidad, cabeza que se zambulle, boca enorme
        st.eat += dt; const c = (st.eat % .45) / .45; a1 = -(c < .5 ? c * 2 : (1 - c) * 2) * 2.6; a2 = -(c < .5 ? (1 - c * 2) : (c - .5) * 2) * .9;
        jaw = c > .3 && c < .6 ? .95 : Math.abs(Math.sin(st.eat * 22)) * .5; headX = .25 + Math.sin(st.eat * 11) * .12; lean = .12; bob += Math.abs(Math.sin(st.eat * 11)) * .06;
        { const bc = Math.floor(st.eat / .45); if (bc !== st.bc) { st.bc = bc; try { biteFx(D, st); const B = D.pile?.userData.bite; if (B && B.n < Math.min(NBT, Math.floor((1 - st.food) * (NBT + .6)))) chomp(D, st); } catch (e) { } } }   /* cada cucharada saca un pedacito */
        st.food = Math.max(0, st.food - dt / 42);   /* se demoran: saborean lo que cocinaste */ D.dish.scale.setScalar(.2 + .8 * st.food);
        if (D.pile) { const bite = Math.abs(Math.sin(st.eat * 7)); const z = .6 + .4 * st.food; D.pile.scale.set(z * (1 + bite * .08), z * (1 - bite * .1), z); D.pile.rotation.z = Math.sin(st.eat * 9) * .12; }   // la comida se achica a mordiscos, bamboleándose
        if (st.food <= 0) { D.dish.visible = false; if (D.pile) { D.pile.parent?.remove(D.pile); D.pile = null; } st.fat = Math.min(1, (st.fat || 0) + .2); st.idle = 0;
          const r = Math.random(); st.gag = r < .3 ? 'plato' : r < .6 ? 'eructo' : r < .8 ? 'lamer' : 'feliz'; st.gT = 0; cb.onEat?.(i, st.gag); }
      } else if (!st.gag) {
        st.idle += dt; st.nextGag -= dt;
        if (st.nextGag <= 0) { st.nextGag = 1.5 + Math.random() * 3; const G = ['mirar', 'sueno', 'golpe', 'baile', 'trompo', 'salto', 'estornudo', 'lamer', 'feliz', 'pelea']; st.gag = st.idle > 20 && Math.random() < .5 ? 'huesos' : st.idle > 12 ? 'golpe' : G[Math.floor(Math.random() * G.length)]; st.gT = 0;
          if (st.gag === 'pelea') { const nb = list.filter(o => o.st !== st && o.st.food <= 0 && !o.st.gag).sort((a, b) => Math.abs(a.st.sp.x - st.sp.x) - Math.abs(b.st.sp.x - st.sp.x))[0]; if (nb) { st.vs = nb; cb.sfx?.('whoosh'); } else st.gag = 'feliz'; } if (st.gag === 'golpe') cb.sfx?.('bang'); }
      }
      if (st.gag) { st.gT += dt; const g = st.gT;
        switch (st.gag) {
          case 'plato': {   // ¡se come el plato!
            jaw = .3 + Math.abs(Math.sin(g * 16)) * .7; headX = .45; lean = .2; D.plate.scale.setScalar(Math.max(0, 1 - g / 1.4));
            if (g > 1.5) { D.plate.scale.setScalar(0); jaw = .2; headX = -.1; bob += Math.abs(Math.sin(g * 20)) * .05; }
            if (g > 2.3) { D.plate.scale.setScalar(Math.min(1, (g - 2.3) * 3)); }
            if (g > 2.7) st.gag = null; if (g < .05) cb.sfx?.('chomp'); break; }
          case 'eructo': {   // eructo que lo levanta de la silla
            if (g < .5) { jaw = .1; headX = .15; P.torso.scale.x *= 1 + g * .3; } else { jaw = 1.2; headX = -.55; bob += Math.max(0, Math.sin((g - .5) * 6)) * .5; a1 = 2.4; a2 = -2.4; }
            if (g > .5 && !st.bp) { st.bp = 1; cb.sfx?.('burp'); } if (g > 1.6) { st.gag = null; st.bp = 0; } break; }
          case 'lamer': jaw = .6 + Math.sin(g * 30) * .3; headX = .6; lean = .3; headZ = Math.sin(g * 9) * .3; if (g > 1.6) st.gag = null; break;
          case 'feliz': a1 = 2.5; a2 = -2.5; jaw = .5; bob += Math.abs(Math.sin(g * 9)) * .15; if (g > 1.4) st.gag = null; break;
          case 'golpe': {   // impaciente: golpea la mesa con los puños gritando
            a1 = -.4 - Math.max(0, Math.sin(g * 14)) * 1.1; a2 = .4 + Math.max(0, Math.sin(g * 14 + Math.PI)) * 1.1; jaw = .3 + Math.abs(Math.sin(g * 7)) * .7; P.face('angry'); headX = .1;
            if (g > 1.8) { st.gag = null; P.face('happy'); } break; }
          case 'mirar': {   // mira el plato del otro con hambre
            const k = Math.min(1, g * 3) * (g > 1.8 ? Math.max(0, 1 - (g - 1.8) * 3) : 1); headY = (i ? -1 : 1) * 1.1 * k; lean = .15 * k; jaw = .5 * k; a1 = -.9 * k;
            if (g > 2.2) st.gag = null; break; }
          case 'sueno': {   // se queda dormido y despierta de golpe
            if (g < 1.8) { headX = Math.min(.7, g * .6); headZ = .3; jaw = .45; bob -= Math.min(.1, g * .06); } else { bob += .35 * Math.max(0, 1 - (g - 1.8) * 4); jaw = 1.1; a1 = 2.6; a2 = -2.6; }
            if (g > 2.3) st.gag = null; break; }
          case 'trompo': P.g.rotation.y = (P.g.userData.ry ?? (P.g.userData.ry = P.g.rotation.y)) + Math.min(1, g / 1.2) * Math.PI * 4; a1 = 2.4; a2 = -2.4; jaw = .7; if (g > 1.25) { P.g.rotation.y = P.g.userData.ry; st.gag = null; } break;   // gira como trompo
          case 'salto': bob += Math.max(0, Math.sin(Math.min(1, g / .9) * Math.PI)) * .9; a1 = 2.6; a2 = -2.6; jaw = 1; if (g > .95) st.gag = null; break;   // salta de la silla
          case 'estornudo': if (g < .7) { headX = -.5 * g / .7; jaw = .6 * g / .7; } else { headX = .7; jaw = .1; bob += .1 * Math.max(0, 1 - (g - .7) * 5); if (!st.sn) { st.sn = 1; cb.sfx?.('sneeze'); } } if (g > 1.3) { st.gag = null; st.sn = 0; } break;
          case 'pelea': {   // le pega un coscorrón al vecino de mesa
            const dir = Math.sign(st.vs.st.sp.x - st.sp.x) || 1, k = g < .35 ? g / .35 : g < .55 ? 1 : Math.max(0, 1 - (g - .55) / .4); px = dir * .35 * k; headZ = dir * -.2 * k;
            if (dir > 0) a1 = .3 + k * 1.9; else a2 = -.3 - k * 1.9; jaw = .2 + .6 * k; if (g < .05) P.face('angry');
            if (g > .4 && !st.hit) { st.hit = 1; cb.sfx?.('thud'); const v = st.vs.st; if (v.food <= 0) { v.gag = 'ouch'; v.gT = 0; v.by = list.find(o => o.st === st); } }
            if (g > 1) { st.gag = null; st.hit = 0; P.face('happy'); } break; }
          case 'ouch': {   // le pegaron: la cabeza se va para el lado, grita y a veces se la devuelve
            const dir = Math.sign(st.sp.x - st.by.st.sp.x) || 1, k = Math.max(0, 1 - g / .9); headZ = -dir * .7 * k + Math.sin(g * 24) * .12 * k; px = dir * .25 * k; headX = -.3 * k; jaw = 1; a1 = 1.6; a2 = -1.6; if (g < .05) P.face('angry');
            if (g > 1.1) { if (Math.random() < .5) { st.gag = 'pelea'; st.vs = st.by; st.gT = 0; cb.sfx?.('whoosh'); } else { st.gag = null; P.face('happy'); } } break; }
          case 'huesos': {   // se muere de hambre: se desinfla, ¡puf!, queda en huesitos que castañetean y después vuelve
            if (g < 1.2) { headX = .6 * g; jaw = .9; a1 = -.2; a2 = .2; bob -= .2 * g; P.g.scale.setScalar(1 - .15 * g + Math.sin(g * 40) * .02); }
            else if (g < 4.2) { if (!st.sk) { st.sk = 1; P.g.visible = false; D.sk.visible = true; cb.sfx?.('crash'); }
              D.sj.position.y = 1.3 - Math.abs(Math.sin(g * 18)) * .12; D.sk.rotation.z = Math.sin(g * 9) * .06; D.sa[0].rotation.z = .3 + Math.sin(g * 6) * .3; D.sa[1].rotation.z = -.3 - Math.sin(g * 6 + 1) * .3; D.sk.scale.setScalar(Math.min(1, (g - 1.2) * 6)); }
            else { D.sk.visible = false; P.g.visible = true; P.g.scale.setScalar(Math.min(1, (g - 4.2) * 3)); a1 = 2.4; a2 = -2.4; jaw = .7; if (g > 4.6) { P.g.scale.setScalar(1); st.gag = null; st.sk = 0; st.idle = 0; } }
            break; }
          case 'baile': a1 = 2.2 + Math.sin(g * 10) * .4; a2 = -2.2 - Math.sin(g * 10) * .4; headZ = Math.sin(g * 10) * .25; bob += Math.abs(Math.sin(g * 10)) * .12; jaw = .4; if (g > 2) st.gag = null; break;
        }
      }
      if (st.moodT > 0 && st.mood === 'angry' && !st.gag && st.food <= 0) { a2 = -2.4 + Math.sin(T * 14) * .5; headZ = Math.sin(T * 10) * .15; jaw = .2 + Math.abs(Math.sin(T * 8)) * .5; }
      else if (st.moodT > 0 && st.mood === 'happy' && !st.gag && st.food <= 0) { a1 = 2.5; a2 = -2.5; bob += Math.abs(Math.sin(T * 9)) * .12; }
      if (st.moodT <= 0 && st.mood !== 'wait' && st.food <= 0) { st.mood = 'wait'; P.face('happy'); }
      P.arm.rotation.z = ease(P.arm.rotation.z, a1, 14, dt); P.arm2.rotation.z = ease(P.arm2.rotation.z, a2, 14, dt);
      P.head.rotation.set(ease(P.head.rotation.x, headX, 12, dt), ease(P.head.rotation.y, headY, 8, dt), headZ); P.jaw(jaw); P.g.rotation.x = ease(P.g.rotation.x, lean, 8, dt);
      if (P.ant) for (let k = 0; k < P.ant.length; k++) P.ant[k].rotation.x = Math.sin(T * 6 + k * 1.7 + st.ph) * .2 + b * .3;   // antenas que se bambolean
      if (P.tail) P.tail.rotation.y = P.tail.userData.ry + Math.sin(T * 4 + st.ph) * .35;                                  // cola que se menea
      const f = st.fatS = ease(st.fatS || 0, Math.min(1, (st.fat || 0) + P.fat0), 3, dt); if (st.gag !== 'eructo') P.torso.scale.set(1 + f * .45, 1, .8 + f * .45); P.belly.scale.set(.5 + f * .4, .55 + f * .2, .42 + f * .45);   // engorda con cada plato
      P.g.position.y = bob; P.g.position.x = ease(P.g.position.x, px, 14, dt);
    }
    return DN === handle;
  } };
  const handle = {
    n: list.length, cast: list.map(({ D }) => D.P.c),
    spot: i => list[i].st.sp,
    busy: i => list[i].st.food > 0,
    // el comensal que espera muestra en su plato, transparente, lo que pidió (fantasma); null lo borra
    want: (i, url, foods) => list.forEach(({ D, st }, k) => { if (st.food > 0) return; const u = k === i ? url : null; if (st.want === u) return; st.want = u;
      if (D.ghost) { D.ghost.parent?.remove(D.ghost); D.ghost = null; }
      if (u) { const gp = foodPile(foods, .7, true); if (gp) { D.ghost = gp; gp.position.set(0, .05, .35); D.t.add(gp); D.dish.visible = false; return; } }
      if (u) { D.dish.material.map = tex(u); D.dish.material.opacity = .6; D.dish.material.needsUpdate = true; D.dish.scale.setScalar(1); D.dish.visible = true; } else D.dish.visible = false; }),
    serve: (i, url, foods) => { const { D, st } = list[i]; st.gag = null; if (D.ghost) { D.ghost.parent?.remove(D.ghost); D.ghost = null; } if (D.pile) D.pile.parent?.remove(D.pile); D.pile = foodPile(foods, 1.1); if (D.pile) { try { biteable(D.pile); } catch (e) { } st.cr = st.cr || []; D.pile.position.set(0, .05, .35); D.t.add(D.pile); setTimeout(() => { if (D.pile) D.dish.visible = false; }, 0); } D.plate.scale.setScalar(1); D.dish.material.map = tex(url); D.dish.material.needsUpdate = true; D.dish.material.opacity = 1; D.dish.visible = true; D.dish.scale.setScalar(1); st.want = null; st.food = 1; st.eat = 0; st.mood = 'happy'; st.moodT = .8; D.P.face('happy'); },
    mood: m => list.forEach(({ D, st }) => { st.mood = m; st.moodT = m === 'angry' ? 3 : 1.6; D.P.face(m); }),
    layout: sp => { sp.forEach((s, i) => { if (list[i]) list[i].st.sp = s; }); place(); },
    remove: () => { list.forEach(({ D }) => S.remove(D.g)); if (DN === handle) { DN = null; LD?.clear(); LD = null; } },
  };
  LD?.clear(); LD = MOB ? lote([...list.map(({ D }) => D.g), ...RODS.filter(r => list.some(({ D }) => D.g === r.root)).map(r => { r.rod.renderOrder = 0; return r.rod; })]) : null;   /* con sus varillas */
  DN = handle; act.low = 1; acts.add(act); start(); return handle;
}

/* ---------- torre de platos vacíos (crece con cada plato comido; a los 10 se derrumba) ---------- */
let PS = null;
export function plates({ x, y, r = 16 } = {}) {
  if (!init()) return null; PS?.remove();
  const g = new THREE.Group(); S.add(g); const list = [], fall = [], geo = new THREE.CylinderGeometry(1, .8, .22, 24), rim = new THREE.TorusGeometry(.95, .08, 6, 24);
  const st = { x, y, r, sw: 0 };
  const mk = () => { const p = new THREE.Group(); p.add(mesh(geo, M.white)); p.add(mesh(rim, M.white, [0, .1, 0], null, [Math.PI / 2, 0, 0])); p.add(mesh(ball, felt(0xc8502a), [(Math.random() - .5) * .6, .14, (Math.random() - .5) * .4], [.22, .05, .16])); p.scale.setScalar(st.r); p.rotation.x = .35; g.add(p); return p; };
  const act = { g: new THREE.Group(), tick(dt, T) {
    st.sw = ease(st.sw, 0, 2, dt); const n = list.length, wob = Math.max(0, n - 5) * .012 + st.sw;
    list.forEach((p, k) => { const h = k * st.r * .32; p.position.set(st.x + Math.sin(T * 3 + k * .2) * wob * h, -(st.y - st.r * .3 - h), 0); p.rotation.z = Math.sin(T * 3) * wob * .6 * (k / Math.max(1, n)); });
    for (const f of [...fall]) { f.v.y -= 900 * dt; f.p.position.x += f.v.x * dt; f.p.position.y += f.v.y * dt; f.p.rotation.z += f.w * dt; if (f.p.position.y < -innerHeight - 60) { g.remove(f.p); fall.splice(fall.indexOf(f), 1); } }
    return PS === handle;
  } };
  const handle = {
    top: () => ({ x: st.x, y: st.y - st.r * .3 - list.length * st.r * .32 }),
    add: () => { list.push(mk()); st.sw = .08; busy(2); if (list.length >= 10) { busy(3); list.splice(0).forEach(p => fall.push({ p, v: { x: (Math.random() - .5) * 500, y: 200 + Math.random() * 300 }, w: (Math.random() - .5) * 14 })); return true; } return false; },
    layout: (o) => { Object.assign(st, o); list.forEach(p => p.scale.setScalar(st.r)); },
    n: () => list.length,
    remove: () => { S.remove(g); if (PS === handle) PS = null; },
  };
  PS = handle; act.low = 1; acts.add(act); start(); return handle;
}
export function flyPlate(from, to, done) {   // plato vacío que vuela de la mesa a la torre
  if (!init()) return; const p = new THREE.Group(); p.add(mesh(new THREE.CylinderGeometry(1, .8, .22, 24), M.white)); p.scale.setScalar(PS ? 16 : 14); S.add(p); let u = 0; busy(2);
  acts.add({ g: p, tick(dt) { u += dt / .55; const k = Math.min(1, u); const q = to(); p.position.set(from.x + (q.x - from.x) * k, -(from.y + (q.y - from.y) * k - Math.sin(k * Math.PI) * 120), 0); p.rotation.z += dt * 14;
    if (u >= 1) { done?.(); return false; } return true; } });
}
export const _rinfo = () => R && { calls: R.info.render.calls, tris: R.info.render.triangles, prog: R.info.programs?.length, geo: R.info.memory.geometries, tex: R.info.memory.textures, size: [R.domElement.width, R.domElement.height], pr: R.getPixelRatio(), shadow: R.shadowMap.enabled };   /* diagnóstico */
