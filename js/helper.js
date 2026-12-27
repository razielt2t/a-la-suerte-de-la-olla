// Pudú del jugador (three.js): títere de mano de fieltro que asoma tras un mesón, a la DERECHA de la paila,
// mirando hacia ella (a la izquierda del canvas). Boca de bisagra: al hablar la cabeza de arriba se echa
// atrás y la mandíbula queda quieta. Brazos de tela con varillas que bajan fuera de cuadro.
// API:
//   initHelper(canvas) → bool        helperTick(t, dt)            helperPace(0..1)
//   helperMood(m)  calm|nervous|desperate|cry (persisten) · laugh|cheer (~1.8 s y vuelven)
//   helperTalk(s)                     helperFace(dir)  -1 = 3/4 hacia la izquierda (defecto), 1 = derecha
//   helperHold(on, color?)  sostiene un bocado en la mano de lanzar (color CSS opcional)
//   helperToss(onRelease?) → s       lanza hacia la izquierda (~0.35 s); varía entre lanzamiento por arriba,
//                                     por abajo y clavada a dos manos. onRelease({x,y}) al soltar.
//   helperCatch(color?) → s          recibe algo que llega en arco desde arriba-izquierda; queda sosteniendo
//   helperHand() → {x,y}             mano de lanzar en px CSS del canvas
//   helperLook(x)                    mirada horizontal -1..1
// Encuadre igual al chef: tope de la cabeza ~8 % y borde del mesón ~82 % del alto, con cualquier proporción.
// Si WebGL falla, todo queda como no-op.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { OUTFITS } from './outfits.js';
import { lote } from './lote.js';
import { lookInit, lookSet, lookFur, lookRefit, lookTick, lookNow } from './look.js';
import { monoInit, setSpecies, monoDress, monoTick, spNow } from './mono.js';
let FC = 0;
const MOB = matchMedia('(pointer: coarse)').matches || innerWidth < 760;   // celular: menos resolución y sombras más livianas

let R = null, S = null, C = null, ok = false, cv = null;
/* tamaño del lienzo guardado: leerlo cada cuadro obligaba al navegador a recalcular la página entera */
let szW = 0, szH = 0, szBad = true, szRO = null;
const szRead = () => { if (szBad || !szRO) { szW = cv.clientWidth; szH = cv.clientHeight; szBad = false; } };
const cwPx = () => { szRead(); return szW; }, chPx = () => { szRead(); return szH; };
const szWatch = () => { szBad = true; try { szRO?.disconnect(); szRO = new ResizeObserver(() => { szBad = true; }); szRO.observe(cv); } catch (e) { szRO = null; } };
let P = {}; // piezas animables
const MOODS = ['calm', 'nervous', 'desperate', 'cry', 'laugh', 'cheer'];
const TOP = 2.03, COUNTER = .2;     // y del tope del gorro y del borde del mesón (mundo)
const CZ = .78;                      // z del canto trasero del mesón
const YM = -.1, HR = .42;            // línea de la boca y radio de la cabeza (local de la cabeza)
const st = {
  pace: 0, paceS: 0,
  base: 'calm', temp: null, tempT: 0,
  w: { calm: 1, nervous: 0, desperate: 0, cry: 0, laugh: 0, cheer: 0 },
  talk: 0, talkPh: 0, talkRate: 7, mouth: 0,
  blinkT: 2, blink: 0,
  face: -1, faceS: -1, look: 0, lookS: 0, lookT: 0,
  hold: false, holdW: 0, has: false,
  act: null, lastKind: '',
  sweatAcc: 0, tearAcc: 0, tearSide: 0,
  ear: { a: 0, v: 0 }, py: null, pv: 0,
  arm: [0, 1].map(() => ({ e: .9, ev: 0, w: 0, wv: 0, px: null, pz: null })),
};

// ---------- materiales ----------
function fleeceTex() {
  // vellón: pelusa de trazos cortos claros y oscuros sobre gris claro (multiplica el color sin apagarlo)
  const n = 128, c = document.createElement('canvas'); c.width = c.height = n;
  const x = c.getContext('2d');
  x.fillStyle = '#e4e4e4'; x.fillRect(0, 0, n, n);
  x.lineCap = 'round';
  for (let i = 0; i < 900; i++) {
    const v = Math.random() < .5 ? 255 : 150 + Math.random() * 40, a = Math.random() * Math.PI * 2, l = 1.5 + Math.random() * 3.5;
    const px = Math.random() * n, py = Math.random() * n;
    x.strokeStyle = `rgba(${v},${v},${v},${.35 + Math.random() * .4})`; x.lineWidth = .6 + Math.random();
    for (const [ox, oy] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) {
      x.beginPath(); x.moveTo(px + ox, py + oy); x.lineTo(px + ox + Math.cos(a) * l, py + oy + Math.sin(a) * l); x.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function stripeTex() {
  // delantal a rayas azul y blanco
  const c = document.createElement('canvas'); c.width = 80; c.height = 4;
  const x = c.getContext('2d');
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#fbf8f0' : '#2457c4'; x.fillRect(i * 10, 0, 10, 4); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function mats() {
  const fz = fleeceTex();
  // fieltro / polar: colores planos y saturados, sheen para el borde peludo
  const felt = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 1, metalness: 0, map: fz, bumpMap: fz, bumpScale: 1.2,
    sheen: 1, sheenRoughness: .55, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), .45), ...o });
  const M = {
    fur: felt(0x9a5a2a),          // café cálido
    furD: felt(0x6b3c1c),
    tan: felt(0xe8bf88),          // hocico y mitones
    ear: felt(0xf0a48a),
    antler: felt(0xe6cf9f),
    white: felt(0xfdfaf2, { sheen: .4 }),
    red: felt(0xd8232a),
    green: felt(0x2f8a45),
    apron: felt(0xffffff, { map: stripeTex(), side: THREE.DoubleSide, bumpMap: fz }),
    brow: felt(0x3a2010),
    pupil: felt(0x111111, { sheen: .2 }),
    nose: new THREE.MeshPhysicalMaterial({ color: 0x15100d, roughness: .45, sheen: .5, sheenColor: new THREE.Color(0x555555) }),
    mouth: new THREE.MeshStandardMaterial({ color: 0x5a0a14, roughness: 1 }),
    tongue: felt(0xe04a5e),
    eye: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .25, clearcoat: 1, clearcoatRoughness: .1 }),  // media pelota de ping-pong
    shine: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    rod: new THREE.MeshStandardMaterial({ color: 0x1d1a18, roughness: .5 }),
    wood: felt(0xb9773c, { sheen: .2, bumpScale: .5 }),
    morsel: new THREE.MeshStandardMaterial({ color: 0xe8a33a, roughness: .6 }),
    drop: new THREE.MeshStandardMaterial({ color: 0x6cc4ff, roughness: .15, emissive: 0x1d5a8a, transparent: true, opacity: .92 }),
    scarf: felt(0xd8232a),
  };
  M.felt = felt; M.fleece = fz;   /* para los trajes del armario */
  return M;
}

// ---------- armado ----------
function mesh(g, m, p, s, r) {
  const o = new THREE.Mesh(g, m);
  if (p) o.position.set(...p);
  if (s != null) typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s);
  if (r) o.rotation.set(...r);
  return o;
}
// tubo que se afina de r0 a r1 a lo largo de una curva (cuernos, cola)
function taper(curve, n, r0, r1, rad = 8) {
  const g = new THREE.TubeGeometry(curve, n, 1, rad, false), p = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    curve.getPointAt(i / n, c); const r = r0 + (r1 - r0) * i / n;
    for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c); p.setXYZ(k, v.x, v.y, v.z); }
  }
  p.needsUpdate = true; g.computeBoundingSphere(); return g;
}
const TORSO =[[0, 1.12], [.15, 1.09], [.2, 1.01], [.3, .93], [.38, .8], [.42, .55], [.43, -1.4], [0, -1.4]];
function torsoR(y) {
  for (let i = 1; i < TORSO.length; i++) if (y >= TORSO[i][1]) { const [r0, y0] = TORSO[i - 1], [r1, y1] = TORSO[i]; return r0 + (r1 - r0) * (y - y0) / (y1 - y0); }
  return .43;
}
function build() {
  const M = mats(); P.M = M;
  const ball = new THREE.SphereGeometry(1, 20, 14);
  const hemi = new THREE.SphereGeometry(1, 22, 8, 0, Math.PI * 2, 0, Math.PI / 2);          // domo hacia +y
  const hemiD = new THREE.SphereGeometry(1, 22, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); // cuenco hacia -y

  const root = new THREE.Group(); S.add(root); P.root = root;

  // manga / torso: baja derecho fuera de cuadro (sin piernas: es un títere de mano)
  P.torso = mesh(new THREE.LatheGeometry(TORSO.map(([r, y]) => new THREE.Vector2(r, y)), 28), M.fur); root.add(P.torso);
  const ap = []; for (let y = -.2; y <= .86; y += .06) ap.push(new THREE.Vector2(torsoR(y) + .018, y));
  P.apronMesh = mesh(new THREE.LatheGeometry(ap, 18, -1.05, 2.1), M.apron); root.add(P.apronMesh);

  // pañuelo rojo con nudo
  P.scarf = [mesh(new THREE.TorusGeometry(.21, .065, 8, 24), M.scarf, [0, 1.0, 0], null, [Math.PI / 2, 0, 0]), mesh(new THREE.ConeGeometry(.12, .22, 10), M.scarf, [0, .9, .22], null, [Math.PI + .3, 0, 0])];
  P.scarf.forEach(o => root.add(o));

  // cabeza: mandíbula fija (en "head") + parte de arriba con bisagra atrás ("up")
  const head = new THREE.Group(); head.position.set(0, 1.37, .03); root.add(head); P.head = head;
  const tc = Math.acos(YM / HR);
  head.add(mesh(new THREE.SphereGeometry(HR, 28, 8, 0, Math.PI * 2, tc, Math.PI - tc), M.fur));     // mentón
  head.add(P.muzD = mesh(hemiD, M.tan, [0, YM, .25], [.27, .11, .22]));                                     // hocico de abajo
  head.add(mesh(ball, M.mouth, [0, YM, .02], [.405, .05, .415]));                                    // piso de la boca
  P.tongue = mesh(ball, M.tongue, [0, YM + .015, .2], [.14, .04, .16]); head.add(P.tongue);
  const hinge = new THREE.Group(); hinge.position.set(0, YM, -.2); head.add(hinge); P.hinge = hinge;
  const up = new THREE.Group(); up.position.set(0, -YM, .2); hinge.add(up); P.up = up;            // coords = cabeza
  up.add(mesh(new THREE.SphereGeometry(HR, 28, 16, 0, Math.PI * 2, 0, tc), M.fur));                // cráneo
  up.add(P.muz = mesh(hemi, M.tan, [0, YM, .25], [.28, .16, .23]));                                         // hocico de arriba
  up.add(mesh(ball, M.mouth, [0, YM, .02], [.405, .05, .415]));                                       // paladar
  up.add(P.nose = mesh(ball, M.nose, [0, YM + .12, .45], [.08, .055, .05]));                                // nariz negra

  // ojos: media pelota brillante + pupila de fieltro + párpado de fieltro (domo que rota) + ceja
  P.eyes = []; P.pupils = []; P.lids = []; P.brows = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * .16, .13, .31); e.rotation.y = s * .28; up.add(e); P.eyes.push(e);
    e.add(mesh(hemi, M.eye, null, .13, [Math.PI / 2, 0, 0]));
    const p = mesh(new THREE.CircleGeometry(.055, 16), M.pupil); e.add(p); P.pupils.push(p);
    e.add(mesh(ball, M.shine, [-.045, .05, .105], .017));
    const l = mesh(hemi, M.fur, null, .147);   /* más grande que el borde de la pupila (.143): cerrado no la deja asomar */ e.add(l); P.lids.push(l);
    const b = mesh(new THREE.CapsuleGeometry(.028, .1, 3, 6), M.brow, [s * .16, .3, .29], null, [0, 0, Math.PI / 2]);
    up.add(b); P.brows.push(b);
  }

  // orejas grandes y blandas (pivote en la base) + cuernitos
  P.ears = [-1, 1].map(s => {
    const g = new THREE.Group(); g.position.set(s * .33, .2, -.06); up.add(g);
    g.add(mesh(ball, M.fur, [0, .2, 0], [.14, .24, .05]));
    g.add(mesh(ball, M.ear, [0, .2, .03], [.09, .17, .03]));
    g.userData.s = s; return g;
  });
  P.antlers = [-1, 1].map(s => { const o = mesh(new THREE.ConeGeometry(.04, .12, 8), M.antler, [s * .13, .36, .22], null, [.45, 0, -s * .35]); up.add(o); return o; });

  // gorro de papel con cinta roja
  const cap = new THREE.Group(); cap.position.set(0, .34, -.1); cap.rotation.x = -.25; up.add(cap); P.cap = cap;
  // disfraces de las cocinas del mundo
  P.cos = {};
  { const g = new THREE.Group(); g.position.set(0, .34, -.08); g.rotation.x = -.2; up.add(g); const fz2 = new THREE.MeshStandardMaterial({ color: 0xb0182a, roughness: .85 });
    g.add(mesh(new THREE.CylinderGeometry(.15, .19, .24, 20), fz2, [0, .1, 0])); g.add(mesh(new THREE.ConeGeometry(.03, .1, 6), M.brow, [.17, .1, .03])); P.cos.fez = g; }
  { const g = new THREE.Group(); g.position.set(0, .3, -.08); up.add(g); const silk = new THREE.MeshStandardMaterial({ color: 0x141018, roughness: .5 });
    g.add(mesh(new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), silk, null, [.24, .14, .23])); g.add(mesh(ball, M.red, [0, .15, 0], .045)); P.cos.china = g; }
  { const g = new THREE.Group(); g.position.set(0, .26, -.04); up.add(g);
    g.add(mesh(new THREE.TorusGeometry(.27, .03, 6, 24), M.white, null, null, [Math.PI / 2 - .15, 0, 0])); g.add(mesh(new THREE.CircleGeometry(.035, 14), M.red, [0, .04, .27])); P.cos.hachi = g; }
  P.glow = new THREE.MeshStandardMaterial({ color: 0xb8ff5a, emissive: 0x6aff2a, emissiveIntensity: .8, roughness: .4 });   // compartido: antenas, botones, pecas (late en helperTick)
  { const g = new THREE.Group(); g.position.set(0, .26, -.02); up.add(g); const stem = new THREE.MeshStandardMaterial({ color: 0x3a7a2a, roughness: .7 }); P.antArms = [];
    for (const sx of [-1, 1]) { const a = new THREE.Group(); a.position.set(sx * .12, 0, .04); a.rotation.z = -sx * .5; a.userData.rz = a.rotation.z; g.add(a); P.antArms.push(a);
      a.add(mesh(new THREE.CylinderGeometry(.02, .026, .42, 8), stem, [0, .21, 0])); a.add(mesh(ball, P.glow, [0, .45, 0], .085));
      a.add(mesh(new THREE.TorusGeometry(.065, .01, 5, 16), stem, [0, .45, 0], null, [Math.PI / 2 - .3, 0, 0])); } P.cos.antenas = g; }
  // cuernos de diablito: curvos, hacia afuera y con la punta hacia adentro (reemplazan los cuernitos de pudú)
  { const g = new THREE.Group(); up.add(g); const horn = new THREE.MeshStandardMaterial({ color: 0x4a0c0a, emissive: 0x1a0200, roughness: .3, metalness: .15 });
    for (const sx of [-1, 1]) { const cu = new THREE.CatmullRomCurve3([[0, 0, 0], [sx * .07, .08, 0], [sx * .12, .2, -.02], [sx * .09, .32, -.05], [sx * .03, .38, -.06]].map(a => new THREE.Vector3(...a)));
      g.add(mesh(taper(cu, 14, .06, .006, 9), horn, [sx * .17, .28, .14])); } P.cos.cuernos = g; }
  // (antes el aro iba en y .2 con radio .26 y quedaba casi entero dentro de la cabeza: ahora es una vincha justo sobre las cejas)
  { const g = new THREE.Group(); g.position.set(0, .34, -.02); up.add(g); const band = new THREE.MeshStandardMaterial({ color: 0xe8dfc4, roughness: 1 });
    g.add(mesh(new THREE.TorusGeometry(.265, .03, 6, 28), band, null, null, [Math.PI / 2, -.12, 0])); g.add(mesh(new THREE.BoxGeometry(.09, .03, .015), band, [-.15, 0, .225], null, [0, -.55, .7])); g.add(mesh(new THREE.BoxGeometry(.09, .03, .015), band, [-.15, 0, .23], null, [0, -.55, -.7])); P.cos.venda = g; }
  for (const k in P.cos) P.cos[k].visible = false;
  cap.add(mesh(new THREE.CylinderGeometry(.23, .19, .26, 20), M.white, [0, .14, 0]));
  cap.add(mesh(new THREE.CylinderGeometry(.198, .198, .06, 20), M.red, [0, .04, 0]));

  // brazos de tela: hombro → codo (resorte) → mitón; varilla oscura desde la muñeca
  const rodG = new THREE.CylinderGeometry(.011, .011, 1, 6); rodG.translate(0, .5, 0);
  P.arms = [-1, 1].map(s => {
    const a = new THREE.Group(); a.position.set(s * .33, .9, .02); a.rotation.order = 'ZXY'; root.add(a);   // x: adelante(-)/atrás, z: apertura
    a.add(mesh(new THREE.CapsuleGeometry(.085, .2, 4, 10), M.fur, [0, -.15, 0]));
    const el = new THREE.Group(); el.position.set(0, -.3, 0); a.add(el);
    el.add(mesh(new THREE.CapsuleGeometry(.075, .16, 4, 10), M.fur, [0, -.13, 0]));
    const h = new THREE.Group(); h.position.set(0, -.29, 0); el.add(h);
    h.add(mesh(ball, M.tan, [0, -.04, 0], [.1, .11, .085]));
    h.add(mesh(ball, M.tan, [-s * .085, .0, .03], [.045, .065, .045], [0, 0, s * .5]));
    const rod = mesh(rodG, M.rod); S.add(rod);
    a.userData = { s, el, hand: h, rod };
    return a;
  });
  // cuchillo de cocina en la otra mano: pica lo que prepara y lo lanza a la olla grande (el espacio de juego)
  { const steel = new THREE.MeshStandardMaterial({ color: 0xdfe4ea, roughness: .22, metalness: .85 }), wood = new THREE.MeshStandardMaterial({ color: 0x6a3a1a, roughness: .7 }), k = new THREE.Group();
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(.62, 0); sh.quadraticCurveTo(.7, .1, .55, .2); sh.lineTo(0, .2); sh.closePath();
    const bl = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .02, bevelEnabled: true, bevelThickness: .008, bevelSize: .008, bevelSegments: 1 }), steel); bl.position.set(.08, -.02, -.01); k.add(bl);
    k.add(mesh(new THREE.BoxGeometry(.2, .1, .07), wood, [-.04, .08, 0]));
    for (const x of [-.09, 0]) k.add(mesh(new THREE.CylinderGeometry(.012, .012, .075, 6), steel, [x, .08, 0], null, [Math.PI / 2, 0, 0]));
    k.scale.setScalar(1.1); k.position.set(.02, -.1, .12); k.rotation.set(0, 0, -.5); P.arms[0].userData.hand.add(k); P.knife = k; }
  // bocado en la mano de lanzar (la derecha de la pantalla con la cara a la izquierda)
  P.morsel = mesh(ball, M.morsel, [0, -.07, .1], .085); P.morsel.visible = false; P.arms[1].userData.hand.add(P.morsel);

  // mesón de madera con ribete de fieltro, cruza todo el ancho abajo
  const ct = new THREE.Group(); S.add(ct); P.counter = ct; ct.visible = false;   // sin mesón: se asoma detrás de la olla
  ct.add(mesh(new THREE.BoxGeometry(1, 3, .22), M.wood, [0, -1.5, .11]));
  ct.add(mesh(new THREE.BoxGeometry(1, .08, .04), M.green, [0, -.05, .23]));

  // gotas (sudor / lágrimas)
  P.drops = [0, 1, 2, 3, 4, 5].map(() => { const m = mesh(ball, M.drop, null, [.03, .045, .03]); m.visible = false; S.add(m); return { m, on: false, v: new THREE.Vector3(), life: 0 }; });

  // ---------- menús de fantasía: rediseño por tema (marciano / diablito / zombi) ----------
  // Grupos que solo se ven con su receta (helperCostume). Cada uno cuelga de la pieza animada que le toca:
  // up (cabeza de arriba), head (mandíbula), root (cuerpo), ojos, pupilas, cejas, orejas o brazos.
  P.furDef = { fur: 0x9a5a2a, furD: 0x6b3c1c, tan: 0xe8bf88, ear: 0xf0a48a };
  P.theme = { alien: [], infierno: [], zombi: [] };
  P.G = { ball, hemi, hemiD };
  const TH = (k, parent, p) => { const g = new THREE.Group(); if (p) g.position.set(...p); parent.add(g); P.theme[k].push(g); return g; };
  const ZA = new THREE.Vector3(0, 0, 1), qa = new THREE.Quaternion();
  const onBall = (parent, x, y, ang, o, out = .003) => {   // pega o sobre la esfera de la cabeza, de cara hacia afuera
    const z = Math.sqrt(Math.max(0, HR * HR - x * x - y * y)), n = new THREE.Vector3(x, y, z).normalize();
    o.position.set(x, y, z).addScaledVector(n, out); o.quaternion.setFromUnitVectors(ZA, n).multiply(qa.setFromAxisAngle(ZA, ang)); parent.add(o); return o;
  };
  const box = new THREE.BoxGeometry(1, 1, 1);
  const stitches = (m, len, n) => { const g = new THREE.Group(); g.add(mesh(box, m, null, [len, .011, .009]));
    for (let i = 0; i < n; i++) g.add(mesh(box, m, [-len / 2 + len * (i + .5) / n, 0, .003], [.01, .05, .009], [0, 0, i % 2 ? .18 : -.18])); return g; };
  const silver = new THREE.MeshPhysicalMaterial({ color: 0xcfd8e6, roughness: .25, metalness: .8, clearcoat: .7, clearcoatRoughness: .2 });
  const silverDS = silver.clone(); silverDS.side = THREE.DoubleSide;
  const apR = y => torsoR(y) + .018;   // radio del delantal a la altura y
  P.onBall = onBall; P.apR = apR; P.G.box = box;

  // PUDÚ MARCIANO: pelaje verde menta, ojos grandes rasgados con iris negro brillante, antenas (P.cos.antenas),
  // pecas que brillan, cuello de traje espacial con hombreras y botones luminosos en el delantal.
  { const k = 'alien', iris = new THREE.MeshPhysicalMaterial({ color: 0x0a0c18, roughness: .1, clearcoat: 1, clearcoatRoughness: .04 });
    for (const p of P.pupils) { const c = TH(k, p, [0, 0, -.132]);   // la pupila está en la superficie: el grupo vuelve al centro del ojo
      c.add(mesh(new THREE.SphereGeometry(.135, 14, 5, 0, Math.PI * 2, 0, .8), iris, null, null, [Math.PI / 2, 0, 0]));
      c.add(mesh(ball, M.shine, [-.045, .05, .122], .02)); c.add(mesh(ball, M.shine, [.035, -.035, .128], .01)); }
    const g = TH(k, up);
    for (const s of [-1, 1]) for (const [x, y] of [[.25, -.02], [.3, .01], [.29, -.06]]) onBall(g, s * x, y, 0, mesh(ball, P.glow, null, .016));
    const b = TH(k, root);
    b.add(mesh(new THREE.CylinderGeometry(.31, .25, .12, 24, 1, true), silverDS, [0, 1.0, 0]));
    b.add(mesh(new THREE.TorusGeometry(.31, .02, 6, 24), silver, [0, 1.06, 0], null, [Math.PI / 2, 0, 0]));
    for (const a of [-.7, 0, .7]) b.add(mesh(ball, P.glow, [Math.sin(a) * .3, 1.0, Math.cos(a) * .3], .022));
    for (const s of [-1, 1]) b.add(mesh(ball, silver, [s * .32, .93, 0], [.15, .07, .15], [0, 0, -s * .35]));
    for (const y of [.72, .58, .44]) b.add(mesh(ball, P.glow, [0, y, apR(y) + .012], .03));
  }

  // PUDÚ DIABLITO: pelaje rojo, cuernos curvos (P.cos.cuernos, sin los cuernitos de pudú), orejas con punta,
  // cejas de llama, cuello de capa negro/rojo con capa corta atrás y cola con punta de flecha que se menea.
  { const k = 'infierno', capeO = new THREE.MeshStandardMaterial({ color: 0x1c0c12, roughness: .7 }), capeI = new THREE.MeshStandardMaterial({ color: 0xc0141e, roughness: .6, side: THREE.BackSide });
    for (const e of P.ears) TH(k, e).add(mesh(new THREE.ConeGeometry(.07, .16, 8), M.fur, [0, .48, 0], [1, 1, .4]));
    const flame = new THREE.ConeGeometry(.022, 1, 6);
    P.brows.forEach((br, i) => { const s = i ? 1 : -1, f = TH(k, br), d = -s * .35;
      for (const [y, h] of [[-s * .055, .12], [-s * .005, .085], [s * .045, .06]]) f.add(mesh(flame, M.brow, [.02 + h / 2 * Math.cos(d), y + h / 2 * Math.sin(d), 0], [1, h, 1], [0, 0, -Math.PI / 2 + d])); });
    const b = TH(k, root);
    const cg = new THREE.CylinderGeometry(.58, .3, .45, 24, 1, true, Math.PI * .3, Math.PI * 1.4);
    b.add(mesh(cg, capeO, [0, 1.2, -.02])); b.add(mesh(cg, capeI, [0, 1.2, -.02]));
    const bk = new THREE.CylinderGeometry(.34, .52, .9, 24, 1, true, Math.PI * .6, Math.PI * .8);
    b.add(mesh(bk, capeO, [0, .55, 0])); b.add(mesh(bk, capeI, [0, .55, 0]));
    for (const s of [-1, 1]) b.add(mesh(new THREE.ConeGeometry(.05, .18, 4), capeO, [s * .47, 1.46, .32], [1, 1, .35], [0, 0, -s * .3]));
    const tail = new THREE.Group(); tail.position.set(-.3, .35, -.3); b.add(tail); P.tail = tail;
    const tcv = new THREE.CatmullRomCurve3([[0, 0, 0], [-.25, -.08, -.08], [-.5, .02, -.04], [-.6, .25, .05]].map(a => new THREE.Vector3(...a)));
    tail.add(mesh(taper(tcv, 20, .035, .022, 7), M.fur));
    const tip = mesh(new THREE.ConeGeometry(.08, .15, 4), M.furD, null, [1, 1, .3]), tan = tcv.getTangentAt(1);
    tip.position.copy(tcv.getPointAt(1)).addScaledVector(tan, .06); tip.quaternion.setFromUnitVectors(_y, tan); tail.add(tip);
  }

  // PUDÚ ZOMBI: pelaje gris verdoso, ojos disparejos (uno caído), ojeras, costuras, diente salido, mechas,
  // gorro chueco (P.cap), brazo vendado y delantal con parche y hoyos. Sin sangre. (Venda en P.cos.venda.)
  { const k = 'zombi', thread = new THREE.MeshStandardMaterial({ color: 0x2c2234, roughness: .8 }), bag = new THREE.MeshStandardMaterial({ color: 0x6e5a7e, roughness: 1 });
    const tooth = new THREE.MeshStandardMaterial({ color: 0xf4eed6, roughness: .4 }), band = new THREE.MeshStandardMaterial({ color: 0xe8dfc4, roughness: 1 });
    const patch = new THREE.MeshStandardMaterial({ color: 0x7f8f5c, roughness: 1 }), hole = new THREE.MeshStandardMaterial({ color: 0x2e2a22, roughness: 1 });
    TH(k, P.eyes[1]).add(mesh(hemi, M.fur, null, .146, [.25, 0, -.12]));                         // párpado caído fijo
    const bagG = new THREE.TorusGeometry(.135, .014, 5, 16, Math.PI);
    for (const e of P.eyes) TH(k, e).add(mesh(bagG, bag, [0, 0, .045], null, [0, 0, Math.PI]));   // ojeras
    const g = TH(k, up), j = TH(k, head);
    onBall(g, .32, -.04, .3, stitches(thread, .13, 3)); onBall(g, -.34, .06, -.3, stitches(thread, .12, 3)); onBall(j, -.3, -.22, -.4, stitches(thread, .12, 3));
    g.add(mesh(new THREE.BoxGeometry(.04, .06, .02), tooth, [.06, YM - .03, .46], null, [0, 0, .12]));   // diente salido
    const tuft = new THREE.ConeGeometry(.03, .12, 5);
    for (const a of [.7, 1.4, 2.4, -.5, -1.2, -2.2]) { const t = mesh(tuft, M.furD, [Math.sin(a) * .29, .3, Math.cos(a) * .29]);
      t.quaternion.setFromUnitVectors(_y, new THREE.Vector3(Math.sin(a), .7 + .3 * Math.abs(Math.sin(a * 3)), Math.cos(a)).normalize()); g.add(t); }
    const bd = TH(k, P.arms[0].userData.el), ring = new THREE.TorusGeometry(.079, .018, 5, 14);   // brazo vendado
    for (const [y, r] of [[-.06, .3], [-.12, -.25], [-.18, .3]]) bd.add(mesh(ring, band, [0, y, 0], null, [Math.PI / 2 + r, 0, 0]));
    const b = TH(k, root), pa = .4, py = .55, pr = apR(py) + .006;                                 // delantal gastado
    const ap = mesh(new THREE.BoxGeometry(.13, .13, .01), patch, [Math.sin(pa) * pr, py, Math.cos(pa) * pr], null, [0, pa, .08]); b.add(ap);
    for (const [x, y, r] of [[0, .065, 0], [0, -.065, 0], [.065, 0, Math.PI / 2], [-.065, 0, Math.PI / 2]]) { const s1 = stitches(thread, .13, 3); s1.position.set(x, y, .007); s1.rotation.z = r; ap.add(s1); }
    const holeG = new THREE.CircleGeometry(.04, 5);
    for (const [a, y, sc] of [[-.5, .35, 1], [.75, .72, .7]]) { const r = apR(y) + .004; b.add(mesh(holeG, hole, [Math.sin(a) * r, y, Math.cos(a) * r], [sc, 1, 1], [0, a, .3])); }
  }
  for (const k in P.theme) for (const g of P.theme[k]) g.visible = false;
}

// ---------- API ----------
export function initHelper(canvas) {
  try {
    cv = canvas; szWatch();
    R = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); R.debug.checkShaderErrors = false;
    R.setClearColor(0x000000, 0);
    R.outputColorSpace = THREE.SRGBColorSpace;
    R.setPixelRatio(Math.min(MOB ? 1.25 : 2, window.devicePixelRatio || 1));
    S = new THREE.Scene();
    C = new THREE.PerspectiveCamera(28, 1, .1, 50);
    // foco de escenario real: luz cenital que deja el resto en penumbra y proyecta sombras sobre el títere y el mesón
    R.shadowMap.enabled = !MOB;   /* en celular sin sombras: pesaban mucho */ R.shadowMap.type = THREE.PCFSoftShadowMap;
    S.add(new THREE.HemisphereLight(0xfff3e2, 0x1a0e08, .14));
    // foco de teatro de verdad: cae desde arriba, ilumina cabeza y hombros,
    { const top = new THREE.SpotLight(0xfff1d6, 220, 14, .16, .6, 1.1); top.position.set(0, 6.5, 2.6); top.target.position.set(0, 1.25, 0); S.add(top, top.target);
}
    const sp = new THREE.SpotLight(0xffe8c8, 2, 18, .6, .75, 1.2); sp.position.set(1.7, 3.2, 3.8); sp.target.position.set(0, .55, 0);
    const fill = new THREE.DirectionalLight(0xffeedd, .22); fill.position.set(-1.8, 1, 3); S.add(fill);   // relleno: caras amables
    sp.castShadow = true; sp.shadow.mapSize.set(MOB ? 512 : 1024, MOB ? 512 : 1024); sp.shadow.bias = -.0006; sp.shadow.radius = 4; S.add(sp, sp.target);
    const r = new THREE.DirectionalLight(0xfff0d8, 1.3); r.position.set(-1.8, 1.6, -2.5); S.add(r); const r2 = new THREE.DirectionalLight(0xfff0d8, .9); r2.position.set(1.8, 1.2, -2.5); S.add(r2);   // borde de luz a los dos lados (igual que los comensales)   // contraluz fría y suave
    build(); P.noSh = MOB; monoInit(THREE, P, mesh, taper); lookInit(THREE, P, mesh);
    S.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    if (MOB) P.lote = lote(P.root);   /* sin sombras: todo el títere en pocas órdenes de dibujo */
    ok = true; loadOutfits();   /* los trajes del armario cargan aparte */
    return true;
  } catch (e) { console.warn('ayudante 3D no disponible', e); ok = false; return false; }
}

export function helperPace(x = 0) { if (ok) st.pace = Math.max(0, Math.min(1, +x || 0)); }
export function helperTalk(seconds = 1) { if (ok) st.talk = Math.max(st.talk, +seconds || 0); }
export function helperMood(m = 'calm') {
  if (!ok) return;
  if (!MOODS.includes(m)) m = 'calm';
  if (m === 'laugh' || m === 'cheer') { st.temp = m; st.tempT = 1.8; }
  else st.base = m;
}
export function helperFace(dir = -1) { if (ok) st.face = dir > 0 ? 1 : -1; }
export function helperChop() { if (ok && P.knife) P.kT = 1.4; }   // el cuchillo sale solo cuando hay que cortar algo
export function helperLook(x = 0) { if (ok) { st.look = Math.max(-1, Math.min(1, +x || 0)); st.lookT = 1.6; } }
function setColor(c) { if (c != null) try { P.M.morsel.color.set(c); } catch (e) { } }
export function helperHold(on = true, color) {
  if (!ok) return;
  st.hold = !!on; setColor(color);
  if (!on) st.has = false;
  else if (!st.act || st.act.type !== 'catch' || st.act.grabbed) st.has = true;
}
export function helperToss(onRelease) {
  if (!ok) return 0;
  const r = Math.random();
  let kind = r < .5 ? 'over' : r < .75 ? 'lob' : 'dunk';
  if (kind === st.lastKind && kind !== 'over') kind = 'over';
  st.lastKind = kind;
  const rel = .05;   // suelta casi al tiro: la página lanza su sprite desde helperHand() apenas llama
  st.act = { type: 'toss', kind, t: 0, dur: .62, rel, fired: false, cb: typeof onRelease === 'function' ? onRelease : null };
  st.hold = false;
  return rel;
}
export function helperCatch(color) {
  if (!ok) return 0;
  setColor(color);
  st.act = { type: 'catch', t: 0, dur: .6, grab: .1, grabbed: false };
  st.has = false;
  return .1;
}
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _y = new THREE.Vector3(0, 1, 0);
let downT = 0, downV = 0;
export function helperDown(sec = 2) { if (ok) downT = sec; }
export function helperHead() {
  if (!ok || !cv) return { x: 0, y: 0, r: 0 };
  try { P.root.updateMatrixWorld(true); P.head.getWorldPosition(_v); const y0 = _v.y; _v.project(C); const x = (_v.x + 1) / 2 * cwPx(), y = (1 - _v.y) / 2 * chPx();
    P.head.getWorldPosition(_v); _v.y = y0 + .45; _v.project(C); return { x, y, r: Math.abs((1 - _v.y) / 2 * chPx() - y) }; } catch (e) { return { x: cwPx() / 2, y: chPx() * .35, r: 30 }; }
}
export function helperHand() {
  if (!ok || !cv) return { x: 0, y: 0 };
  try {
    P.root.updateMatrixWorld(true);
    (P.morsel.visible ? P.morsel : P.arms[1].userData.hand).getWorldPosition(_v).project(C);
    return { x: (_v.x + 1) / 2 * cwPx(), y: (1 - _v.y) / 2 * chPx() };
  } catch (e) { return { x: cwPx() * .4, y: chPx() * .4 }; }
}

// ---------- animación ----------
const ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const HOLD = [2.45, .45, .4];   // pose de sostener (apertura, adelante, codo) del brazo de lanzar
// a0 = brazo de la izquierda de la pantalla, a1 = derecha (el de lanzar). z: apertura (sube hacia afuera),
// x: negativo lleva la mano adelante, e: codo doblado hacia adelante.
const KEYS = ['x', 'y', 'rx', 'ry', 'rz', 'hx', 'hy', 'hz', 'a0z', 'a0x', 'a0e', 'a1z', 'a1x', 'a1e',
  'ear', 'flap', 'lid', 'slant', 'brow', 'btilt', 'mouth', 'px', 'py', 'eyeS'];
const base = () => ({ x: 0, y: 0, rx: 0, ry: 0, rz: 0, hx: 0, hy: 0, hz: 0, a0z: .28, a0x: -.55, a0e: .9, a1z: .28, a1x: -.55, a1e: .9,
  ear: 0, flap: 0, lid: -.95, slant: 0, brow: 0, btilt: 0, mouth: 0, px: 0, py: 0, eyeS: 1 });

function pCalm(t) {
  const o = base();
  o.y = .018 * Math.sin(t * 2.1); o.rz = .035 * Math.sin(t * 1.3); o.hz = .04 * Math.sin(t * 1.7 + 1); o.hy = .08 * Math.sin(t * .6);
  o.a0x += .06 * Math.sin(t * 1.9); o.a1x += .06 * Math.sin(t * 1.9 + 1.5);
  o.px = .25 * Math.sin(t * .45); o.py = -.1;
  return o;
}
function pNervous(t) {
  const o = base(), look = Math.tanh(4 * Math.sin(t * 2.4));
  o.hy = .35 * look; o.px = look * .85; o.py = .1;
  o.x = Math.sin(t * 47) * .01; o.hz = Math.sin(t * 39) * .035;
  o.a0z = o.a1z = .15; o.a0x = o.a1x = -1.05; o.a0e = 1.35 + .2 * Math.sin(t * 9); o.a1e = 1.35 - .2 * Math.sin(t * 9);   // se retuerce las manos
  o.lid = -1.5; o.eyeS = 1.08; o.brow = .5; o.btilt = .4; o.mouth = .12; o.ear = -.25 + Math.sin(t * 31) * .06;
  return o;
}
function pDesperate(t) {
  const o = base(), r = Math.sin(t * 15);
  o.a0z = 2.6 + r * .3; o.a1z = 2.6 - r * .3; o.a0x = o.a1x = -.25; o.a0e = .5 + .4 * Math.sin(t * 13); o.a1e = .5 - .4 * Math.sin(t * 13);
  o.y = Math.abs(r) * .05; o.rz = Math.sin(t * 7.5) * .05; o.hz = Math.sin(t * 7.5) * .12; o.hx = -.08;
  o.flap = Math.sin(t * 22) * .5; o.ear = -.2;
  o.lid = -1.65; o.eyeS = 1.18; o.brow = .9; o.btilt = .5; o.px = Math.sin(t * 9) * .4;
  o.mouth = .7 + .25 * Math.sin(t * 11);
  return o;
}
function pCry(t) {
  const o = base(), sob = Math.abs(Math.sin(t * 5));
  o.hx = .32; o.hz = Math.sin(t * 5) * .05; o.y = sob * .025 - .02;
  o.a0z = .12; o.a0x = -2.05; o.a0e = 1.3 + .15 * Math.sin(t * 7);     // se seca el ojo con el mitón
  o.a1z = .2; o.a1x = -.7; o.a1e = 1.1;
  o.ear = .75; o.lid = -.35; o.slant = .35; o.brow = .2; o.btilt = .55;
  o.px = 0; o.py = -.6; o.mouth = .22 + .12 * Math.sin(t * 13);
  return o;
}
function pLaugh(t) {
  const o = base(), b = Math.abs(Math.sin(t * 9));
  o.y = b * .06; o.hx = -.15; o.hz = Math.sin(t * 4.5) * .12; o.rz = Math.sin(t * 4.5) * .05; o.rx = -.06;
  o.a0z = o.a1z = .3; o.a0x = o.a1x = -.75; o.a0e = o.a1e = 1.75;     // manos a la guata
  o.lid = .05; o.brow = .6; o.mouth = .55 + .45 * Math.abs(Math.sin(t * 13)); o.flap = Math.sin(t * 9) * .25; o.ear = -.1;
  return o;
}
function pCheer(t) {
  const o = base(), j = Math.abs(Math.sin(t * 5.6));
  o.y = j * .14; o.a0z = 2.55 + Math.sin(t * 11) * .2; o.a1z = 2.55 + Math.sin(t * 11 + 1.6) * .2; o.a0x = o.a1x = -.2;
  o.a0e = .4 + .3 * Math.sin(t * 11); o.a1e = .4 + .3 * Math.sin(t * 11 + 1.6);
  o.lid = -1.6; o.eyeS = 1.12; o.brow = .7; o.mouth = .75; o.hx = -.15; o.flap = Math.sin(t * 11) * .3; o.ear = -.3;
  return o;
}

// capa de acción: sostener, lanzar, recibir (manda sobre los brazos)
function action(o, dt) {
  // sostener: mano derecha de la pantalla arriba, al lado de la cabeza, lista para tirar
  st.holdW = ease(st.holdW, st.hold || st.has ? 1 : 0, 12, dt);
  const hw = st.holdW;
  o.a1z = lerp(o.a1z, HOLD[0], hw); o.a1x = lerp(o.a1x, HOLD[1], hw); o.a1e = lerp(o.a1e, HOLD[2], hw);
  const A = st.act; if (!A) return;
  if (!A.s0) A.s0 = [o.a1z, o.a1x, o.a1e, o.a0z, o.a0x, o.a0e];   // pose de partida
  const [Z, X, E, Z0, X0, E0] = A.s0;
  A.t += dt; const t = A.t, s = smooth;
  const out = t > A.dur - .26 ? s((A.dur - t) / .26) : 1;   // peso: suelta la pose al final
  let z1 = o.a1z, x1 = o.a1x, e1 = o.a1e, z0 = o.a0z, x0 = o.a0x, e0 = o.a0e, dy = 0, dry = 0, drz = 0, drx = 0, dhx = 0, mo = 0;
  if (A.type === 'toss') {
    if (A.kind === 'over') {             // por arriba: amaga atrás y latigazo adelante-abajo hacia la paila
      if (t < .06) { const k = s(t / .06); z1 = lerp(Z, 2.6, k); x1 = lerp(X, .85, k); e1 = lerp(E, .7, k); dry = .15 * k; dhx = -.06 * k; }
      else if (t < .2) { const k = s((t - .06) / .14); z1 = lerp(2.6, 1.5, k); x1 = lerp(.85, -1.45, k); e1 = lerp(.7, .15, k); dry = lerp(.15, -.38, k); drz = .14 * k; dhx = lerp(-.06, .14, k); }
      else { const k = s((t - .2) / .2); z1 = lerp(1.5, 1.0, k); x1 = lerp(-1.45, -1.25, k); e1 = lerp(.15, .6, k); dry = -.38; drz = .14; dhx = .14; }
      z0 = .5; x0 = .3;                   // contrapeso del otro brazo
      mo = .35;
    } else if (A.kind === 'lob') {        // por abajo: péndulo hacia adelante
      if (t < .08) { const k = s(t / .08); z1 = lerp(Z, .4, k); x1 = lerp(X, .9, k); e1 = lerp(E, .3, k); dy = -.03 * k; dry = .1 * k; }
      else if (t < .24) { const k = s((t - .08) / .16); z1 = lerp(.4, -.35, k); x1 = lerp(.9, -1.9, k); e1 = .3; dy = lerp(-.03, .05, k); dry = lerp(.1, -.3, k); dhx = -.1 * k; }
      else { const k = s((t - .24) / .2); z1 = -.35; x1 = -1.9; e1 = lerp(.3, .8, k); dy = .05 * (1 - k); dry = -.3; dhx = -.1; }
      mo = .25;
    } else {                              // clavada a dos manos: las dos arriba y ¡paf! adentro
      if (t < .1) { const k = s(t / .1); z1 = lerp(Z, 2.9, k); x1 = lerp(X, .2, k); e1 = lerp(E, .4, k); z0 = lerp(Z0, 2.9, k); x0 = lerp(X0, .2, k); e0 = lerp(E0, .4, k); dy = .1 * k; dhx = -.15 * k; }
      else if (t < .24) { const k = s((t - .1) / .14); z1 = lerp(2.9, .6, k); x1 = lerp(.2, -1.4, k); e1 = .4; z0 = lerp(2.9, .6, k); x0 = lerp(.2, -1.4, k); e0 = .4; dy = lerp(.1, -.05, k); drx = .18 * k; drz = .12 * k; dry = -.25 * k; dhx = lerp(-.15, .15, k); }
      else { const k = s((t - .24) / .2); z1 = z0 = .6; x1 = x0 = -1.4 + .3 * k; e1 = e0 = .4 + .4 * k; dy = -.05; drx = .18; drz = .12; dry = -.25; dhx = .15; }
      mo = .6;
    }
    if (!A.fired && t >= A.rel) {
      A.fired = true; st.has = false;
      if (A.cb) { const cb = A.cb; A.cb = null; setTimeout(() => { try { cb(helperHand()); } catch (e) { } }, 0); }
    }
  } else if (A.type === 'catch') {        // manos arriba hacia arriba-izquierda, salto chico, queda sosteniendo
    if (t < A.grab) { const k = s(t / A.grab); z1 = lerp(Z, 2.85, k); x1 = lerp(X, .3, k); e1 = lerp(E, .15, k); z0 = lerp(Z0, 2.4, k); x0 = lerp(X0, -.2, k); e0 = lerp(E0, .3, k); dy = .05 * k; drz = .08 * k; dhx = -.2 * k; }
    else {
      if (!A.grabbed) { A.grabbed = true; st.has = true; }
      const k = s((t - A.grab) / .35), b = Math.sin(Math.min(1, (t - A.grab) / .25) * Math.PI);
      z1 = lerp(2.85, HOLD[0], k); x1 = lerp(.3, HOLD[1], k); e1 = lerp(.15, HOLD[2], k); z0 = lerp(2.4, o.a0z, k); x0 = lerp(-.2, o.a0x, k); e0 = lerp(.3, o.a0e, k);
      dy = .05 * (1 - k) - .06 * b; drz = .08 * (1 - k); dhx = -.2 * (1 - k) + .1 * b; mo = .3 * b;
    }
    o.px = lerp(o.px, -.6, out); o.py = lerp(o.py, .5, out * (t < A.grab + .15 ? 1 : 0));
  }
  o.a1z = lerp(o.a1z, z1, out); o.a1x = lerp(o.a1x, x1, out); o.a1e = lerp(o.a1e, e1, out);
  o.a0z = lerp(o.a0z, z0, out); o.a0x = lerp(o.a0x, x0, out); o.a0e = lerp(o.a0e, e0, out);
  o.y += dy * out; o.ry += dry * out; o.rz += drz * out; o.rx += drx * out; o.hx += dhx * out; o.mouth = Math.max(o.mouth, mo * out);
  if (t >= A.dur) {
    if (A.type === 'catch') st.hold = true;
    st.act = null;
  }
}


// ---------- cámara de cine (escena inicial): órbita alrededor de la cabeza, de un encuadre a otro ----------
// a/b = { d: distancia, yaw: giro (0 = de frente), pitch: + desde arriba / − contrapicado, roll: plano holandés, tx, ty: corrimiento del punto mirado, sh: cámara en mano }
/* ---------- actuar en los cuentos: igual que el chef (ver js/chef.js) ---------- */
let ACTO = null; const APX = 320, AY0 = -.05, AY1 = 2.75;
const luzActo = on => S.children.forEach(l => { if (!l.isLight) return; if (on) { l._i = l.intensity; l.intensity = l.isHemisphereLight ? 1.25 : l.isDirectionalLight && l.position.z > 0 ? 1.7 : l.isSpotLight && l.position.y > 6 ? 45 : l.intensity; } else if (l._i != null) l.intensity = l._i; });
export const helperCuadro = { k: 44, y0: AY0, y1: AY1 };
export function helperActo(on) { if (!ok || PETON || !!on === !!ACTO) return; luzActo(on); if (on) { ACTO = { mes: P.counter.visible }; st.act = null; downT = downV = 0; ZT = ZC = 0; } else { P.counter.visible = ACTO.mes; ACTO = null; P.arms.forEach(a => a.userData.rod.visible = true); szBad = true; st.temp = null; st.tempT = 0; st.base = 'calm'; st.talk = 0; st.face = -1; st.hold = st.has = true; } }
export function helperPinta(t, dt, o) {   /* o: { mood, habla, cara, plato } */
  if (!ok || !ACTO) return null; st.base = o.mood || 'calm'; st.temp = null; st.tempT = 0; st.hold = st.has = !!o.plato; st.pace = 0; st.talk = o.habla ? Math.max(st.talk, .3) : 0; st.face = o.cara ?? 1; helperTick(t, dt); return R.domElement;
}
let CAMO = null; const _cT = new THREE.Vector3();
export function helperCam(a, b, dur = 1) { CAMO = a ? { a, b: b || a, t0: performance.now(), dur: Math.max(.05, dur) * 1000 } : null; }
function camOverride() {
  if (!CAMO) return; const A = CAMO.a, B = CAMO.b, u = smooth((performance.now() - CAMO.t0) / CAMO.dur), L = k => lerp(A[k] ?? 0, B[k] ?? A[k] ?? 0, u), tn = performance.now() / 1000, sh = L('sh');
  P.root.updateMatrixWorld(true); P.head.getWorldPosition(_cT); _cT.x += L('tx'); _cT.y += L('ty');
  const d = L('d'), yaw = L('yaw') + sh * (Math.sin(tn * 13) * .6 + Math.sin(tn * 29) * .4) * .03, pit = L('pitch') + sh * Math.sin(tn * 17) * .025;
  C.position.set(_cT.x + Math.sin(yaw) * Math.cos(pit) * d, _cT.y + Math.sin(pit) * d, _cT.z + Math.cos(yaw) * Math.cos(pit) * d);
  C.up.set(0, 1, 0); C.lookAt(_cT); C.rotateZ(L('roll'));
}
function resize() {
  if (ACTO) { if (R.getPixelRatio() !== 1) R.setPixelRatio(1); const z = R.getSize(_v); if (z.x !== APX || z.y !== APX) R.setSize(APX, APX, false); const c = (AY0 + AY1) / 2, d = (AY1 - AY0) / 2 / Math.tan(THREE.MathUtils.degToRad(C.fov / 2)); C.aspect = 1; C.position.set(0, c, d); C.lookAt(0, c, 0); C.updateProjectionMatrix(); P.counter.visible = false; return; }
  const w = Math.max(1, cwPx() | 0), h = Math.max(1, chPx() | 0);
  const pr = Math.min(MOB ? 1.25 : 2, window.devicePixelRatio || 1);
  if (R.getPixelRatio() !== pr) R.setPixelRatio(pr);
  const sz = R.getSize(_v);
  if (sz.x !== w || sz.y !== h) R.setSize(w, h, false);
  // encuadre fijo en alto: tope del gorro al 16 % (aire para gritar con los brazos arriba) y canto del mesón al 82 %, cámara sin inclinación
  const asp = w / h, tf = Math.tan(THREE.MathUtils.degToRad(C.fov / 2));
  const d = (TOP - COUNTER) / (1.32 * tf), cy = TOP - .68 * d * tf, cx = -.06;
  C.aspect = asp; C.position.set(cx, cy, d); C.lookAt(cx, cy, 0); C.updateProjectionMatrix();
  if (ZC > .001) { P.head.getWorldPosition(_hz); const e = ZC * ZC * (3 - 2 * ZC); C.position.set(cx + (_hz.x - cx) * e, cy + (_hz.y - .55 - cy) * e, d + (_hz.z + 6.4 - d) * e); C.lookAt(cx + (_hz.x - cx) * e, cy + (_hz.y - .55 - cy) * e, _hz.z * e); }
  // el mesón está más cerca: se ubica para que su canto trasero caiga justo en el 82 %
  P.counter.position.set(cx, cy - .64 * (d - CZ) * tf, CZ);
  P.counter.scale.x = 2.4 * (d - CZ) * tf * asp + .5;
  camOverride();
}

// baile: rebote al pulso de la música (fase 0 = golpe). null = sin música, se queda quieto.
let BEAT = null, beatAmt = 0;
export function helperBeat(ph) { BEAT = ph; }
// primer plano: la cámara se acerca a la cara (0 = encuadre normal, 1 = cara llenando la pantalla)
let ZT = 0, ZC = 0; const _hz = new THREE.Vector3();
export function helperZoom(z) { ZT = Math.max(0, Math.min(1, +z || 0)); if (!ZT) ZC = 0; }
// disfraz por cocina: cambia el gorro y el color del delantal
const COS = { arabe: ['fez', 0x1f7a5a], china: ['china', 0xc8202a], japon: ['hachi', 0x1f2f66], alien: ['antenas', 0xb8a0ff], infierno: ['cuernos', 0x3a1414], zombi: ['venda', 0xb8b098, 1] };   /* [disfraz, delantal, deja la gorra] */
// menús de fantasía: color del pelaje (con cualquier otra receta vuelve al café de siempre, P.furDef)
const TINT = {
  alien: { fur: 0x5cc49a, furD: 0x2f8a6a, tan: 0xd6f2c2, ear: 0xb08cf0 },
  infierno: { fur: 0xc8342a, furD: 0x6a1410, tan: 0xffb27a, ear: 0x3a0a0e },
  zombi: { fur: 0x78a85a, furD: 0x4a6a38, tan: 0xb8d498, ear: 0xa88a96 },
};
const _W = new THREE.Color(0xffffff);
export function helperCostume(id) { if (!ok || !P.cos) return; const c = COS[id];
  for (const k in P.cos) P.cos[k].visible = !!c && c[0] === k; if (P.cap) P.cap.visible = !c || !!c[2];
  if (P.M?.apron) P.M.apron.color.set(c ? c[1] : 0xffffff);
  const th = P.theme && P.theme[id] ? id : null; P.pose = th;
  if (P.theme) for (const k in P.theme) for (const g of P.theme[k]) g.visible = k === th;
  if (P.furDef) for (const k in P.furDef) { const m = P.M[k], col = (TINT[th] || P.furDef)[k]; m.color.set(col); m.sheenColor.set(col).lerp(_W, .45); }
  if (P.cap) P.cap.rotation.z = th === 'zombi' ? .28 : 0;
  if (P.antlers) P.antlers.forEach(a => { a.visible = th !== 'infierno'; });
  P.eyeK = th === 'alien' ? [[1.15, 1.08, -.22], [1.15, 1.08, .22]] : th === 'zombi' ? [[1.2, 1.2, 0], [.88, .88, 0]] : null;   // [escala x, escala y, giro z] por ojo
  if (P.antArms) P.antArms.forEach(a => { a.rotation.set(0, 0, a.userData.rz); });
  if (P.tail) P.tail.rotation.set(0, 0, 0); }
// ---------- armario: el traje lo elige el jugador (js/outfits.js + js/wardrobe/<id>.js) ----------
// Cada módulo exporta build(K) y arma sus piezas con K.group(padre, pos?, rot?) (quedan ocultas hasta ponerse el traje).
// build devuelve opciones: { fur:{fur,furD,tan,ear}, apron: color | false, scarf: color | false, cap: false, antlers: false, ears: false,
//   eyeK: [[sx,sy,rz],[sx,sy,rz]], pose: 'zombi' | 'arms' , tick(t, dt, s) }   (s = { mouth, mood, look, face })
const FANT = ['alien', 'infierno', 'zombi'];
let OUTFIT = 'aprendiz', outfitsReady = false;
function outfitKit() {
  const list = [], group = (parent, pos, rot) => { const g = new THREE.Group(); if (pos) g.position.set(...pos); if (rot) g.rotation.set(...rot); parent.add(g); g.visible = false; list.push(g); return g; };
  return { THREE, M: P.M, felt: P.M.felt, mesh, taper, ...P.G, HR, YM, torsoR, apR: P.apR, onBall: P.onBall,
    P, root: P.root, head: P.head, up: P.up, hinge: P.hinge, ears: P.ears, arms: P.arms, eyes: P.eyes, pupils: P.pupils, lids: P.lids, brows: P.brows, cap: P.cap, group, list };
}
/* los trajes se arman recién cuando hacen falta (el puesto, o al mirarlos en el armario): armar los 12 al partir trababa el celular */
const OB = {};
export function helperOutfitLoad(id) {
  const o = OUTFITS.find(x => x.id === id); if (!ok || !o || !o.mod || P.outfit?.[id]) return Promise.resolve();
  return OB[id] || (OB[id] = (async () => {
    try { const m = await import(`./wardrobe/${id}.js`), K = outfitKit(), opt = m.build(K) || {};
      for (const g of K.list) { g.traverse(x => { if (x.isMesh) { x.castShadow = true; x.receiveShadow = true; } }); g.visible = false; }
      P.outfit[id] = { ...opt, list: K.list };
    } catch (e) { console.warn('traje', id, e); }
    if (id === OUTFIT) helperOutfit(OUTFIT);
  })());
}
async function loadOutfits() { P.outfit = P.outfit || {}; await helperOutfitLoad(OUTFIT); outfitsReady = true; }
function setFur(c) { for (const k in P.furDef) { const m = P.M[k], col = (c && c[k] != null ? c[k] : P.furDef[k]); m.color.set(col); m.sheenColor.set(col).lerp(_W, .45); } }
const STAGE = ['fur', 'furD', 'tan', 'ear'];
export function helperOutfit(id) { dress(id); const gold = OUTFIT === 'oro' || FANT.includes(OUTFIT); monoDress(OUTFIT, PETON ? 1 : gold ? .6 : .32, PETON ? .8 : .25);
  if (spNow() !== 'pudu') for (const k of STAGE) { const m = P.M[k]; m.sheenColor.copy(m.color).multiplyScalar(PETON ? .8 : .25); if (!PETON) m.color.multiplyScalar(gold ? .7 : k === 'tan' ? .3 : k === 'ear' ? .36 : .28); }   /* el foco del teatro lavaba a blanco la cara del mono */
  lookFur(); P.lote?.fix(); }   /* la ropa nueva también se ajusta a la guata */
export const helperBody = (D, now) => lookSet(D, now);   // cómo está el pudú según «Tu pudú» (js/look.js)
export const helperSpecies = sp => { if (ok) { setSpecies(sp); helperOutfit(OUTFIT); } };   // pudú o mono (js/mono.js)
export function helperSpSnap(sp, D, id) {   // retrato de cualquiera de los dos, sin cambiar el que está puesto
  if (!ok) return null; const was = spNow(), wo = OUTFIT, wd = lookNow().src; setSpecies(sp); lookSet(D, true); const u = helperSnap(id || 'aprendiz', 160); setSpecies(was); lookSet(wd, true); helperOutfit(wo); return u;
}
function dress(id) {
  if (!OUTFITS.some(o => o.id === id)) id = 'aprendiz'; OUTFIT = id; if (!ok || !P.cos) return;
  helperCostume(FANT.includes(id) ? id : '');   /* deja todo como el aprendiz (o arma el disfraz de fantasía) */
  const o = P.outfit?.[id];
  if (!o && OUTFITS.find(x => x.id === id)?.mod) helperOutfitLoad(id);   /* se arma y se pone solo al terminar */
  if (P.outfit) for (const k in P.outfit) for (const g of P.outfit[k].list) g.visible = k === id;
  P.otick = null; if (P.apronMesh) P.apronMesh.visible = true; P.scarf.forEach(x => x.visible = true); P.M.scarf.color.set(0xd8232a); P.M.scarf.sheenColor.set(0xd8232a).lerp(_W, .45);
  if (P.ears) P.ears.forEach(e => e.visible = true); P.earDrop = 0;
  if (!o) return;
  if (o.earDrop) P.earDrop = o.earDrop;   /* sombreros de ala ancha: las orejas salen por debajo del ala */
  if (o.fur) setFur(o.fur);
  if (o.apron === false) P.apronMesh.visible = false; else if (o.apron != null) P.M.apron.color.set(o.apron);
  if (o.scarf === false) P.scarf.forEach(x => x.visible = false); else if (o.scarf != null) { P.M.scarf.color.set(o.scarf); P.M.scarf.sheenColor.set(o.scarf).lerp(_W, .45); }
  if (o.cap === false && P.cap) P.cap.visible = false;
  if (o.antlers === false && P.antlers) P.antlers.forEach(a => a.visible = false);
  if (o.ears === false && P.ears) P.ears.forEach(e => e.visible = false);
  if (o.eyeK) P.eyeK = o.eyeK; if (o.pose) P.pose = o.pose; P.otick = o.tick || null;
}
export const helperOutfitNow = () => OUTFIT;
// ---------- modo mascota (js/pet.js): presta el mismo pudú, con su ropa, a otra escena ----------
let PETON = null;   /* { par: grupo de la escena de la mascota, off(), on() } */
export const petRig = () => ok ? { R, P, cv, mesh, MOB } : null;
export function petTake(h) {
  if (!ok) return; PETON = h; h.par.add(P.root); P.torso.visible = false; if (P.knife) P.knife.visible = false; P.morsel.visible = false;
  st.has = st.hold = false; st.act = null; h.on?.(); helperOutfit(OUTFIT);
}
export function petGive() {
  if (!PETON) return; PETON.off?.(); PETON = null; S.add(P.root); P.torso.visible = true;
  P.root.position.set(0, 0, 0); P.root.rotation.set(0, 0, 0); P.root.scale.set(1, 1, 1); szBad = true; st.hold = true; st.has = true; helperOutfit(OUTFIT);
}
// foto del pudú con un traje, para las tarjetas del armario (lienzo aparte; no toca el del juego)
let SNAPB = false;   /* sacando fotos: no dibujar en el lienzo a la vista */
let SR = null, SC = null, SNAPN = 0; const SNAPT = 1000;
export function helperSnap(id, px = 256) {
  if (!ok) return null;
  try {
    if (!SR) { SR = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); SR.outputColorSpace = THREE.SRGBColorSpace; SR.toneMapping = THREE.ACESFilmicToneMapping; SR.toneMappingExposure = .8; SR.setClearColor(0, 0); SC = new THREE.PerspectiveCamera(30, 1, .1, 50); }
    SR.setPixelRatio(1); SR.setSize(px, px, false);
    const was = OUTFIT, pet = PETON; if (pet) { petGive(); PETON = null; } SNAPB = true; P.lote?.off(); helperOutfit(id); lookTick(SNAPT, 0);
    if (!SNAPN) { st.base = 'calm'; st.temp = null; for (const k in st.w) st.w[k] = k === 'calm' ? 1 : 0; st.talk = 0; st.act = null; st.hold = false; st.holdW = 0; st.pace = st.paceS = 0;
      for (let i = 0; i < 40; i++) helperTick(SNAPT + i / 30, 1 / 30); }   /* calma y pose quieta antes de la foto */
    SNAPN++; P.drops.forEach(d => { d.m.visible = false; d.on = false; });
    if (P.otick) try { P.otick(SNAPT + 1.3, 1 / 30, { mouth: 0, mood: 'calm', look: 0, face: -1 }); } catch (e) { }   /* el traje toma su pose animada */
    const rx = P.root.rotation.y, hx = P.hinge.rotation.x; P.root.rotation.y = -.42; P.hinge.rotation.x = -.08;   /* de tres cuartos, mirando a la izquierda y con la boca cerrada */
    SC.position.set(-.32, 1.64, 4.55); SC.lookAt(-.02, 1.5, 0); SC.updateProjectionMatrix();
    SR.render(S, SC); const url = SR.domElement.toDataURL('image/png');
    P.root.rotation.y = rx; P.hinge.rotation.x = hx; helperOutfit(was); SNAPB = false; if (pet) petTake(pet); return url;
  } catch (e) { SNAPB = false; console.warn('foto del traje', e); return null; }
}
export function helperSnapDone() { SNAPN = 0; try { SR?.dispose(); SR?.forceContextLoss(); } catch (e) { } SR = null; }

const beatY = dt => { beatAmt += ((BEAT == null ? 0 : 1) - beatAmt) * Math.min(1, dt * 3); if (BEAT == null || beatAmt < .01) return 0; return Math.pow(1 - BEAT, 3) * .07 * beatAmt; };

/* las piezas escondidas (gestos, utensilios) se dibujan una vez al partir: su primera aparición frenaba en plena partida */
let wmRoot = null;
function warmHidden() { if (wmRoot === P.root) return; wmRoot = P.root; const off = []; P.root.traverse(o => { if (!o.visible && !o.isLight) { let li = false; o.traverse(q => { if (q.isLight) li = true; }); if (!li) { off.push(o); o.visible = true; } } }); try { R.render(S, C); } finally { off.forEach(o => { o.visible = false; }); } }
let HD = 0;
export function helperTick(t, dt) {
  if (MOB && !SNAPB && !ACTO) { if (!(++FC & 1)) { HD += +dt || 0; return; } dt = (+dt || 0) + HD; HD = 0; }
  if (P.knife) { P.kT = Math.max(0, (P.kT || 0) - (dt || 0)); P.knife.visible = !ZT && P.kT > 0; const c = Math.max(0, Math.sin(t * 9)); P.knife.rotation.z = -.5 - c * c * .8; }   // aparece solo un rato después de lanzar: pica la pieza que sigue
  if (!ok) return;
  try {
    t = +t || 0; dt = Math.min(.1, Math.max(0, +dt || 0));
    ZC += (ZT - ZC) * Math.min(1, dt * 2.2); if (!SNAPB) resize();

    // ánimo: el pasajero vence y vuelve al persistente; mezcla suave (~0.2 s)
    if (st.tempT > 0) { st.tempT -= dt; if (st.tempT <= 0) st.temp = null; }
    const eff = st.temp || st.base, W = st.w;
    let ws = 0;
    for (const m of MOODS) { W[m] = ease(W[m], m === eff ? 1 : 0, 14, dt); ws += W[m]; }
    ws = Math.max(1e-4, ws);
    st.paceS = ease(st.paceS, st.pace, 4, dt);
    const tp = t * (1 + .5 * st.paceS);
    const poses = { calm: pCalm(tp), nervous: pNervous(t), desperate: pDesperate(t), cry: pCry(t), laugh: pLaugh(t), cheer: pCheer(t) };
    const o = {};
    for (const k of KEYS) { let v = 0; for (const m of MOODS) if (W[m] > 1e-3) v += W[m] * poses[m][k]; o[k] = v / ws; }
    if (st.paceS > .5) { o.x += Math.sin(t * 41) * .006 * st.paceS; o.brow += .3 * (st.paceS - .5); }
    if (P.pose === 'zombi') {   // zombi: en calma, los dos brazos estirados hacia adelante (las acciones mandan encima)
      const k = W.calm / ws * .85;
      o.a0x = lerp(o.a0x, -1.45 + Math.sin(t * 2) * .06, k); o.a1x = lerp(o.a1x, -1.45 + Math.sin(t * 2 + 1) * .06, k);
      o.a0e = lerp(o.a0e, .15, k); o.a1e = lerp(o.a1e, .15, k); o.a0z = lerp(o.a0z, .2, k); o.a1z = lerp(o.a1z, .2, k);
    }
    action(o, dt);

    // mirada pedida
    if (st.lookT > 0) st.lookT -= dt;
    st.lookS = ease(st.lookS, st.lookT > 0 ? st.look : 0, 8, dt);
    o.px = Math.max(-1, Math.min(1, o.px + st.lookS * .9)); o.hy += st.lookS * .22;

    // habla: aleteo irregular ~7 Hz
    let open = o.mouth;
    if (st.talk > 0) {
      st.talk -= dt;
      st.talkPh += dt * st.talkRate * Math.PI * 2;
      if (st.talkPh > Math.PI * 2) { st.talkPh -= Math.PI * 2; st.talkRate = 5.5 + Math.random() * 3; }
      open = Math.max(open, Math.max(0, Math.sin(st.talkPh)) * (.75 + .25 * Math.sin(t * 3.7) * Math.sin(t * 2.3 + 1)));
    }
    st.mouth = ease(st.mouth, open, 30, dt);

    // cuerpo y cabeza (la cabeza de arriba se echa atrás en la bisagra; la mandíbula queda)
    st.faceS = ease(st.faceS, st.face, 6, dt);
    const { root, head, hinge, arms } = P;
    downT = Math.max(0, downT - dt); downV += ((downT > 0 ? 1 : 0) - downV) * Math.min(1, dt * (downT > 0 ? 9 : 4));
    const gz = Math.max(0, lookNow().fat); root.scale.setScalar(1 - gz * .14);   /* con guata se corre y se achica un poco: que quepa en su recuadro */
    root.position.set(o.x - gz * .2, o.y + gz * .22 + beatY(dt) - downV * 2.2, 0);
    root.rotation.set(o.rx, st.faceS * .62 + o.ry, o.rz);
    head.rotation.set(o.hx + st.mouth * .06, o.hy, o.hz);
    hinge.rotation.x = -(.06 + st.mouth * .6);   // la ranura de la boca nunca cierra del todo

    // brazos de tela: codo y muñeca con resorte (quedan colgando y rebotan)
    arms.forEach((a, i) => {
      const s = a.userData.s, z = i ? o.a1z : o.a0z, x = i ? o.a1x : o.a0x, e = i ? o.a1e : o.a0e, A = st.arm[i];
      a.rotation.z = s * (z + (P.armOut || 0)); a.rotation.x = x;
      if (A.px == null || dt <= 0) { A.px = x; A.pz = z; A.e = e; A.ev = 0; }
      const vx = dt > 0 ? (x - A.px) / dt : 0, vz = dt > 0 ? (z - A.pz) / dt : 0; A.px = x; A.pz = z;
      const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n;
      for (let j = 0; j < n; j++) {
        A.ev += (180 * (e - A.e) - 11 * A.ev + vx * 6) * h; A.e += A.ev * h;
        A.wv += (-150 * A.w - 9 * A.wv + (vx + vz * .5) * 5) * h; A.w += A.wv * h;
      }
      A.e = Math.max(-.4, Math.min(2.4, A.e)); A.w = Math.max(-.9, Math.min(.9, A.w));
      a.userData.el.rotation.x = -A.e;
      a.userData.hand.rotation.set(-.25 + A.w, 0, s * .15 * Math.sin(t * 2 + i));
    });

    // ojos: párpado, cejas, pupilas de fieltro sobre la media pelota, parpadeo
    st.blinkT -= dt;
    if (st.blinkT <= 0) { st.blink = .12; st.blinkT = 1.8 + Math.random() * 3.5; }
    if (st.blink > 0) st.blink -= dt;
    lookTick(t, dt); monoTick(t);
    const lid = st.blink > 0 ? 1.45 : Math.min(1.1, o.lid + (P.tired || 0) * .55);
    P.eyes.forEach((e, i) => { const s = i ? 1 : -1, K = P.eyeK && P.eyeK[i]; e.scale.set(o.eyeS * (K ? K[0] : 1), o.eyeS * (K ? K[1] : 1), o.eyeS); e.rotation.z = -s * o.slant + (K ? K[2] : 0); P.lids[i].rotation.x = lid; });
    if (P.otick) try { P.otick(t, dt, { mouth: st.mouth, mood: st.base, look: st.lookS, face: st.faceS }); } catch (e) { P.otick = null; console.warn('traje', e); }
    if (P.pose === 'alien') { P.glow.emissiveIntensity = .7 + .35 * Math.sin(t * 4); P.antArms.forEach((a, i) => { a.rotation.z = a.userData.rz + Math.sin(t * 3 + i * 1.7) * .12 - o.hz * .8; a.rotation.x = Math.sin(t * 2.3 + i) * .1 + st.mouth * .25; }); }
    else if (P.pose === 'infierno' && P.tail) P.tail.rotation.set(Math.sin(t * 1.7) * .06, Math.sin(t * 2.6) * .25, Math.sin(t * 3.3) * .14);
    P.brows.forEach((b, i) => { const s = i ? 1 : -1; b.position.y = .3 + o.brow * .045; b.rotation.z = Math.PI / 2 - s * o.btilt; });
    const pl = Math.hypot(o.px, o.py), pk = pl > 1 ? 1 / pl : 1;
    P.pupils.forEach((p, i) => {
      const s = i ? 1 : -1;
      _v.set(o.px * pk * .55, o.py * pk * .5, 1).normalize();
      p.position.copy(_v).multiplyScalar(.132);
      _q.setFromUnitVectors(_w.set(0, 0, 1), _v); p.quaternion.copy(_q);
    });

    // orejas: pose + resorte por el rebote vertical
    if (st.py == null || dt <= 0) { st.py = o.y; st.pv = 0; }
    else {
      const v = (o.y - st.py) / dt, acc = (v - st.pv) / dt; st.py = o.y; st.pv = v;
      const E = st.ear; E.v += (-120 * E.a - 7 * E.v + acc * .012 + st.mouth * 0) * dt; E.a += E.v * dt; E.a = Math.max(-.5, Math.min(.5, E.a));
    }
    P.ears.forEach(g => { const s = g.userData.s; g.rotation.set(-.15, s * .25, -s * (1.0 + (P.earDrop || 0) + (P.sad || 0) * .5 + o.ear + o.flap + st.ear.a)); });

    // bocado
    P.morsel.visible = st.has;
    root.updateMatrixWorld();

    // varillas: de la muñeca hacia abajo, fuera de cuadro tras el mesón
    arms.forEach(a => {
      const { s, hand, rod } = a.userData;
      hand.getWorldPosition(_v);
      _w.set(_v.x * .6 + s * .25 + C.position.x * .4, COUNTER - 1.6, _v.z * .5 + .15).sub(_v);
      const L = _w.length(); _w.divideScalar(L);
      rod.position.copy(_v); rod.quaternion.setFromUnitVectors(_y, _w); rod.scale.set(1, L, 1);
    });

    // gotas: sudor (nervioso, desesperado o apurado) y lágrimas (llanto)
    const up = P.up;
    const sweat = W.nervous / ws * 3 + W.desperate / ws * 5 + Math.max(0, st.paceS - .55) * 9;
    st.sweatAcc += sweat * dt;
    while (st.sweatAcc >= 1) {
      st.sweatAcc -= 1;
      const s = Math.random() < .5 ? -1 : 1;
      up.localToWorld(_w.set(s * .34, .28, .1));
      drop(_w, _v.set(s * (.6 + Math.random() * .4), 1 + Math.random() * .4, .25), .8);
    }
    st.tearAcc += W.cry / ws * 9 * dt;
    while (st.tearAcc >= 1) {
      st.tearAcc -= 1; st.tearSide ^= 1;
      const s = st.tearSide ? 1 : -1;
      up.localToWorld(_w.set(s * .2, .02, .42));
      drop(_w, _v.set(s * (.25 + Math.random() * .2), .3, .35), 1.1);
    }
    for (const d of P.drops) {
      if (!d.on) continue;
      d.life -= dt; d.v.y -= 5 * dt; d.m.position.addScaledVector(d.v, dt);
      if (d.life <= 0 || d.m.position.y < COUNTER) { d.on = false; d.m.visible = false; }
    }

    if (SNAPB) return;
    warmHidden(); if (ACTO) arms.forEach(a => a.userData.rod.visible = false);
    if (MOB) { R.shadowMap.autoUpdate = false; if (FC % 6 === 3) R.shadowMap.needsUpdate = true; }   /* en los cuadros que el chef descansa: nunca dibujan los dos en el mismo cuadro */   // celular: 30 cps y sombra cada 3 cuadros
    P.lote?.tick(); R.render(S, C);
  } catch (e) { console.warn('ayudante tick', e); ok = false; }
}
function drop(p, v, life) {
  const d = P.drops.find(d => !d.on) || P.drops.reduce((a, b) => (a.life < b.life ? a : b));
  d.on = true; d.m.visible = true; d.m.position.copy(p); d.v.copy(v); d.life = life;
}
export const _rinfo = () => R && { calls: R.info.render.calls, tris: R.info.render.triangles, prog: R.info.programs?.length, geo: R.info.memory.geometries, tex: R.info.memory.textures, size: [R.domElement.width, R.domElement.height], pr: R.getPixelRatio(), shadow: R.shadowMap.enabled };   /* diagnóstico */
