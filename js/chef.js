// Chef títere (three.js): títere de mano de fieltro/polar, estilo TV, que asoma tras un mesón.
// Cabeza de "boca móvil": la ranura de la boca cruza casi toda la cara y al hablar se inclina hacia
// atrás la parte de arriba (ojos, gorro) sobre una bisagra; la mandíbula queda quieta.
// Ojos de media pelota de ping-pong con pupila de fieltro y párpados. Sin piernas: el cuerpo es una
// manga que sigue hacia abajo detrás del mesón. Brazos de tela con mitones movidos por varillas.
// API:
//   initChef(canvas) -> bool        chefTick(t, dt)          chefTalk(seg)
//   chefThrow(dir)                   chefMood('idle'|'happy'|'angry'|'hype')
//   chefHand() -> {x,y} px           chefFace(dir: -1|0|1)    chefLook(x: -1..1)
//   chefPass()  (pase alto hacia la derecha)                  chefScold() (reto con el dedo)
// Encuadre fijo para cualquier aspecto: punta del gorro al 8 % desde arriba, borde del mesón al 82 %.
// Si WebGL falla, todo queda como no-op.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { lote } from './lote.js';
let FC = 0;
const MOB = matchMedia('(pointer: coarse)').matches || innerWidth < 760;   // celular: menos resolución y sombras más livianas

let R = null, S = null, C = null, ok = false, cv = null;
/* tamaño del lienzo guardado: leerlo cada cuadro obligaba al navegador a recalcular la página entera */
let szW = 0, szH = 0, szBad = true, szRO = null;
const szRead = () => { if (szBad || !szRO) { szW = cv.clientWidth; szH = cv.clientHeight; szBad = false; } };
const cwPx = () => { szRead(); return szW; }, chPx = () => { szRead(); return szH; };
const szWatch = () => { szBad = true; try { szRO?.disconnect(); szRO = new ResizeObserver(() => { szBad = true; }); szRO.observe(cv); } catch (e) { szRO = null; } };
let P = {}; // piezas animables
const FOV = 30, TOP = .08, CTR = .82;           // encuadre compartido con el otro títere
const CTR_Y = 0, CTR_Z = .53;                   // arista trasera superior del mesón (mundo)
const st = {
  talk: 0, talkPh: 0, talkRate: 7, mouth: 0,
  thr: -1, thrDir: 1,
  pass: -1, passDir: 1,
  scold: 0, scoldDir: 1, finger: 0,
  bonk: 0, bonkK: 0,
  mood: 'idle', moodT: 0,
  brow: 0, flush: 0, up: 0, hap: 0, ang: 0, jump: 0,
  blinkT: 2, blink: 0,
  face: 0, yaw: 0, look: 0, lookS: 0,
  hat: { ax: 0, az: 0, vx: 0, vz: 0 },
  prev: null, pv: null, ry: 0, rvy: 0,
};

// ---------- materiales ----------
function feltCanvas() {
  // polar: ruido fino + fibras cortas, valores altos para que el color siga plano y saturado
  const N = 128, c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d'), d = x.createImageData(N, N);
  for (let i = 0; i < d.data.length; i += 4) { const v = 205 + Math.random() * 50; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0);
  x.lineCap = 'round';
  for (let i = 0; i < 1100; i++) {
    const px = Math.random() * N, py = Math.random() * N, a = Math.random() * Math.PI * 2, l = 2 + Math.random() * 5;
    const v = Math.random() < .55 ? 150 + Math.random() * 50 | 0 : 255;
    x.strokeStyle = `rgba(${v},${v},${v},${.25 + Math.random() * .4})`; x.lineWidth = .6 + Math.random() * .7;
    x.beginPath(); x.moveTo(px, py);
    x.quadraticCurveTo(px + Math.cos(a + 1) * l * .5, py + Math.sin(a + 1) * l * .5, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
  }
  return c;
}
function mats() {
  const c = feltCanvas();
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const bump = new THREE.CanvasTexture(c);
  for (const t of [map, bump]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); }
  const W = new THREE.Color(0xffffff);
  const rep = (t, u, v) => { const c = t.clone(); c.repeat.set(u, v); c.needsUpdate = true; return c; };
  const felt = (col, o = {}) => new THREE.MeshPhysicalMaterial({
    color: col, map, bumpMap: bump, bumpScale: 1.6, roughnessMap: bump, roughness: 1, metalness: 0,
    sheen: 1, sheenRoughness: .55, sheenColor: new THREE.Color(col).lerp(W, .45), ...o,
  });
  return {
    skin: felt(0xd9782b),            // polar naranjo-café
    hand: felt(0xcf6f25),
    jacket: felt(0xf3f0e6, { map: rep(map, 4, 12), bumpMap: rep(bump, 4, 12), roughnessMap: rep(bump, 4, 12) }),
    hat: felt(0xfdfcf7),
    red: felt(0xd0202a),
    black: felt(0x17110e, { sheenColor: new THREE.Color(0x5a4a40) }),
    nose: felt(0xb24f1d),
    mouth: felt(0x7a1220, { sheen: .3 }),
    mouthTop: felt(0x8a1626, { sheen: .3, emissive: 0x2a0408 }),
    tongue: felt(0xe0566a),
    eye: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .18, clearcoat: 1, clearcoatRoughness: .08 }),
    pupil: felt(0x0b0908, { sheen: .3 }),
    btn: new THREE.MeshStandardMaterial({ color: 0x8a2a1e, roughness: .45 }),
    wood: felt(0x3e2416, { sheen: .4, bumpScale: .8 }),
    trim: felt(0x6e3f20, { sheen: .5 }),
    rod: new THREE.MeshStandardMaterial({ color: 0x1c1a18, roughness: .4, metalness: .6 }),
    cheek: felt(0xff7a8a, { sheen: .5 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: .3, metalness: .8 }),
    frame: new THREE.MeshStandardMaterial({ color: 0x3a1a10, roughness: .35, metalness: .3 }),
  };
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
const HEAD_Y = .95, HC = .67;                        // cuello (pivote) y centro de la cabeza sobre él
const RX = .8, RY = .7, RZ = .72, TC = Math.PI * .6;  // elipsoide de la cabeza y corte de la boca
const SH_X = .5, SH_Y = .66, ARM_L = .46;             // hombros y largo de cada tramo del brazo
function build() {
  const M = mats(); P.M = M;
  P.skinC = M.skin.color.clone(); P.handC = M.hand.color.clone(); P.angC = new THREE.Color(0xb8221c);
  const ball = new THREE.SphereGeometry(1, 20, 14);
  const hemi = new THREE.SphereGeometry(1, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2);

  // mesón / tabla del titiritero: queda fijo, el títere asoma detrás
  const counter = new THREE.Group(); S.add(counter); P.counter = counter; counter.visible = false;   // sin mesón: se asoma detrás de la olla
  counter.add(mesh(new THREE.BoxGeometry(40, 6, .36), M.wood, [0, -3.12, .74]));
  counter.add(mesh(new THREE.BoxGeometry(40, .13, .44), M.trim, [0, CTR_Y - .065, CTR_Z + .22]));

  const root = new THREE.Group(); S.add(root); P.root = root;        // rebote vertical
  const body = new THREE.Group(); root.add(body); P.body = body;     // giro 3/4 y squash

  // manga/torso: chaqueta de chef que sigue derecho hacia abajo, fuera de cuadro
  const prof = [[0, .86], [.2, .85], [.42, .8], [.55, .68], [.6, .5], [.6, -4], [0, -4]].map(([x, y]) => new THREE.Vector2(x, y));
  const torso = mesh(new THREE.LatheGeometry(prof, 28), M.jacket, null, [1, 1, .8]); body.add(torso); P.torso = torso;
  for (const [x, y] of [[-.17, .42], [.17, .42], [-.17, .16], [.17, .16]]) body.add(mesh(ball, M.btn, [x, y, Math.sqrt(.36 - x * x) * .8], .045));
  body.add(mesh(new THREE.CylinderGeometry(.26, .3, .3, 16), M.skin, [0, .9, 0]));          // cuello

  // pañuelo rojo: rollo + dos puntas
  const scarf = new THREE.Group(); scarf.position.y = .8; body.add(scarf);
  scarf.add(mesh(new THREE.TorusGeometry(.33, .095, 10, 28), M.red, null, [1, .85, 1], [Math.PI / 2, 0, 0]));
  for (const s of [-1, 1]) scarf.add(mesh(new THREE.ConeGeometry(.12, .3, 4), M.red, [s * .06, -.14, .3], [1, 1, .4], [Math.PI - .25, 0, s * .32]));

  // cabeza: pivote en el cuello; hc = centro del elipsoide
  const head = new THREE.Group(); head.position.y = HEAD_Y; body.add(head); P.head = head;
  const hc = new THREE.Group(); hc.position.y = HC; head.add(hc); P.hc = hc;
  const cy = Math.cos(TC) * RY, cr = Math.sin(TC);
  // mandíbula (queda quieta): casquete inferior + placa de boca + lengua
  hc.add(mesh(new THREE.SphereGeometry(1, 36, 8, 0, Math.PI * 2, TC, Math.PI - TC), M.skin, null, [RX, RY, RZ]));
  hc.add(mesh(new THREE.CircleGeometry(1, 36), M.mouth, [0, cy - .01, 0], [RX * cr * .96, RZ * cr * .96, 1], [-Math.PI / 2, 0, 0]));
  hc.add(mesh(ball, M.tongue, [0, cy + .02, .3], [.28, .08, .24]));
  // parte de arriba: bisagra atrás, a la altura de la boca
  const hz = -RZ * cr * .9;
  const up = new THREE.Group(); up.position.set(0, cy, hz); hc.add(up); P.up = up;
  const U = new THREE.Group(); U.position.set(0, -cy, -hz); up.add(U);
  U.add(mesh(new THREE.SphereGeometry(1, 36, 18, 0, Math.PI * 2, 0, TC), M.skin, null, [RX, RY, RZ]));
  U.add(mesh(new THREE.CircleGeometry(1, 36), M.mouthTop, [0, cy + .01, 0], [RX * cr * .96, RZ * cr * .96, 1], [Math.PI / 2, 0, 0]));
  P.ears = [-1, 1].map(s => { const o = mesh(ball, M.skin, [s * .79, .06, -.05], [.09, .16, .12]); U.add(o); return o; });  // orejas

  // nariz y bigote tupido (cae sobre la ranura de la boca)
  U.add(mesh(ball, M.nose, [0, .04, .74], [.14, .12, .12]));
  const mus = new THREE.Group(); mus.position.set(0, -.07, .66); U.add(mus); P.mus = mus;
  mus.add(mesh(ball, M.black, [0, 0, .07], [.14, .09, .09]));
  for (const s of [-1, 1]) {
    mus.add(mesh(ball, M.black, [s * .16, -.015, .04], [.17, .1, .1], [0, 0, s * .22]));
    mus.add(mesh(ball, M.black, [s * .33, -.06, -.04], [.13, .08, .08], [0, s * .35, s * .65]));
  }

  // ojos: media pelota de ping-pong, pupila de fieltro (casquete), párpado de fieltro, ceja
  P.eyes = []; P.pupils = []; P.lids = []; P.brows = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * .21, .28, .55); e.rotation.set(-.22, s * .2, 0); U.add(e); P.eyes.push(e);
    e.add(mesh(hemi, M.eye, null, .205, [Math.PI / 2, 0, 0]));
    const pv = new THREE.Group(); e.add(pv); P.pupils.push(pv);
    pv.add(mesh(new THREE.SphereGeometry(.209, 14, 4, 0, Math.PI * 2, 0, .4), M.pupil, null, null, [Math.PI / 2, 0, 0]));
    const lt = new THREE.Group(); e.add(lt);
    const lid = mesh(hemi, M.skin, null, .222); lt.add(lid); P.lids.push({ lt, lid, s });
    const b = mesh(new THREE.CapsuleGeometry(.045, .16, 4, 8), M.black, [s * .22, .53, .52], null, [0, 0, Math.PI / 2]);
    U.add(b); P.brows.push(b);
  }

  // gorro de chef: pivote en la coronilla, con resorte
  const hat = new THREE.Group(); hat.position.set(0, .6, -.05); hat.rotation.x = -.12; U.add(hat); P.hat = hat;
  hat.add(mesh(new THREE.CylinderGeometry(.47, .45, .26, 28), M.hat, [0, .05, 0]));
  hat.add(mesh(ball, M.hat, [0, .36, 0], [.6, .28, .52]));
  for (const s of [-1, 1]) hat.add(mesh(ball, M.hat, [s * .3, .32, .06], [.32, .25, .3]));
  hat.add(mesh(ball, M.hat, [0, .5, .02], [.36, .18, .32]));

  // rasgos de señora / abuelita (se encienden por receta en chefPersona): moño, pelo a los lados,
  // mejillas, aros y lentes. Van en la parte de arriba de la cabeza para moverse al hablar.
  const fem = new THREE.Group(); U.add(fem); P.fem = fem;
  fem.add(mesh(ball, M.black, [0, .62, -.52], .27));                                   // moño
  fem.add(mesh(ball, M.black, [0, .45, -.42], [.5, .28, .3]));                          // base del moño
  for (const s of [-1, 1]) {
    fem.add(mesh(ball, M.black, [s * .66, .28, -.18], [.2, .3, .28]));                  // pelo a los lados
    fem.add(mesh(ball, M.black, [s * .5, .5, .2], [.24, .14, .2], [0, 0, s * .4]));    // chasquilla bajo el gorro
    fem.add(mesh(ball, M.cheek, [s * .43, -.02, .56], [.12, .07, .05], [0, s * .6, 0])); // mejillas
    fem.add(mesh(ball, M.gold, [s * .8, -.14, -.04], .055));                             // aros
    for (const y of [.36, .42]) fem.add(mesh(new THREE.CapsuleGeometry(.012, .05, 2, 4), M.black, [s * .21 + s * .12, y, .7], null, [0, 0, s * (y > .4 ? .9 : .6)])); // pestañas
  }
  const gl = new THREE.Group(); U.add(gl); P.glasses = gl;
  for (const s of [-1, 1]) gl.add(mesh(new THREE.TorusGeometry(.2, .022, 6, 24), M.frame, [s * .22, .28, .72]));
  gl.add(mesh(new THREE.CylinderGeometry(.018, .018, .14, 6), M.frame, [0, .3, .74], null, [0, 0, Math.PI / 2]));
  fem.visible = gl.visible = false;

  // disfraces de las cocinas del mundo (reemplazan el gorro de chef): fez, gorrito chino de seda, hachimaki japonés
  P.cos = {};
  { const fezM = new THREE.MeshStandardMaterial({ color: 0xb0182a, roughness: .85 }), g = new THREE.Group(); g.position.set(0, .58, -.06); g.rotation.x = -.12; U.add(g);
    g.add(mesh(new THREE.CylinderGeometry(.34, .44, .5, 24), fezM, [0, .22, 0]));
    g.add(mesh(new THREE.CylinderGeometry(.012, .012, .3, 6), M.black, [.2, .38, .05], null, [0, 0, -.9]));
    g.add(mesh(new THREE.ConeGeometry(.06, .2, 8), M.black, [.38, .26, .08], null, [0, 0, .1])); P.cos.fez = g; }
  { const silk = new THREE.MeshStandardMaterial({ color: 0x141018, roughness: .5 }), g = new THREE.Group(); g.position.set(0, .42, -.06); U.add(g);
    g.add(mesh(hemi, silk, null, [.8, .5, .76]));
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.add(mesh(new THREE.CylinderGeometry(.008, .008, .5, 4), M.gold, [Math.sin(a) * .42, .28, Math.cos(a) * .4], null, [Math.cos(a) * .9, 0, -Math.sin(a) * .9])); }
    g.add(mesh(ball, M.red, [0, .52, 0], .1)); P.cos.china = g; }
  { const g = new THREE.Group(); g.position.set(0, .4, 0); U.add(g);
    g.add(mesh(new THREE.TorusGeometry(.7, .075, 8, 32), M.hat, null, [1, .95, 1], [Math.PI / 2 - .12, 0, 0]));
    g.add(mesh(new THREE.CircleGeometry(.09, 18), M.red, [0, .06, .7]));
    for (const s of [-1, 1]) g.add(mesh(new THREE.ConeGeometry(.08, .3, 6), M.hat, [s * .12, -.02, -.72], null, [Math.PI / 2 + .4, 0, s * .7])); P.cos.hachi = g; }
  // menús de fantasía: antenas de marciano, cuernos de diablito y venda de zombi (este último deja el gorro puesto)
  // antenas: salen de lo alto del cráneo abombado del marciano (ver P.theme.alien); se bambolean en chefTick
  P.glow = new THREE.MeshStandardMaterial({ color: 0xb8ff5a, emissive: 0x6aff2a, emissiveIntensity: .8, roughness: .4 });
  { const g = new THREE.Group(); g.position.set(0, .9, -.12); U.add(g); const stem = new THREE.MeshStandardMaterial({ color: 0x3a7a2a, roughness: .7 }); P.antArms = [];
    for (const sx of [-1, 1]) { const a = new THREE.Group(); a.position.set(sx * .2, 0, 0); a.rotation.z = -sx * .5; a.userData.rz = a.rotation.z; g.add(a); P.antArms.push(a);
      a.add(mesh(new THREE.CylinderGeometry(.022, .035, .36, 8), stem, [0, .18, 0])); a.add(mesh(ball, P.glow, [0, .4, 0], .09));
      a.add(mesh(new THREE.TorusGeometry(.075, .012, 5, 18), stem, [0, .4, 0], null, [Math.PI / 2 - .3, 0, 0])); } P.cos.antenas = g; }
  // cuernos de diablito: grandes, curvos (hacia afuera y la punta hacia adentro), a los lados del gorro
  { const g = new THREE.Group(); U.add(g); const horn = new THREE.MeshStandardMaterial({ color: 0x4a0c0a, emissive: 0x1a0200, roughness: .3, metalness: .15 });
    for (const sx of [-1, 1]) { const cu = new THREE.CatmullRomCurve3([[0, 0, 0], [sx * .16, .1, 0], [sx * .28, .3, -.02], [sx * .24, .52, -.06], [sx * .14, .66, -.08]].map(a => new THREE.Vector3(...a)));
      g.add(mesh(taper(cu, 16, .14, .012, 10), horn, [sx * .5, .36, .3])); } P.cos.cuernos = g; }
  { const g = new THREE.Group(); g.position.set(0, .2, 0); U.add(g); const band = new THREE.MeshStandardMaterial({ color: 0xe8dfc4, roughness: 1 }), dirt = new THREE.MeshStandardMaterial({ color: 0x8a7a5a, roughness: 1 });
    g.add(mesh(new THREE.TorusGeometry(.69, .07, 8, 30), band, null, [1, 1.15, 1], [Math.PI / 2 - .25, 0, .12]));
    g.add(mesh(new THREE.BoxGeometry(.2, .07, .03), band, [.32, -.2, .62], null, [0, .45, .7])); g.add(mesh(new THREE.BoxGeometry(.2, .07, .03), band, [.32, -.2, .63], null, [0, .45, -.7]));
    for (let i = 0; i < 4; i++) g.add(mesh(new THREE.BoxGeometry(.012, .09, .02), dirt, [-.42 + i * .06, -.38, .55], null, [0, -.6, 0]));
    g.add(mesh(new THREE.BoxGeometry(.24, .014, .02), dirt, [-.33, -.38, .57], null, [0, -.6, 0])); P.cos.venda = g; }
  for (const k in P.cos) P.cos[k].visible = false;

  // brazos de tela (2 tramos con IK simple) + mitón + varilla
  const capU = new THREE.CapsuleGeometry(.12, .3, 4, 10), capF = new THREE.CapsuleGeometry(.1, .3, 4, 10);
  const rodG = new THREE.CylinderGeometry(.016, .016, 1, 6);
  P.arms = [-1, 1].map(s => {
    const upA = mesh(capU, M.jacket), fo = mesh(capF, M.jacket); body.add(upA, fo);
    const hand = new THREE.Group(); body.add(hand);
    const mit = mesh(ball, M.hand, [0, .14, 0], [.15, .19, .1]); hand.add(mit);
    hand.add(mesh(ball, M.hand, [-s * .13, .1, .02], [.06, .1, .06], [0, 0, s * .6]));          // pulgar
    const finger = mesh(new THREE.CapsuleGeometry(.045, .14, 4, 8), M.hand, [0, .33, .02]); hand.add(finger);
    const rod = mesh(rodG, M.rod); S.add(rod);
    const p = new THREE.Vector3(s * .7, .1, .3);
    return { s, upA, fo, hand, mit, finger, rod, p, v: new THREE.Vector3() };
  });

  // ---------- menús de fantasía: rediseño por tema (marciano / diablito / zombi) ----------
  // Cada tema es una lista de grupos que solo se ven con su receta (chefPersona los prende y apaga). Cada grupo
  // cuelga de la pieza animada que le toca: U (cabeza de arriba, se abre al hablar), hc (mandíbula), body,
  // ojos, pupilas, cejas, bigote, gorro o brazos; así se mueve con el títere sin tocar la animación.
  P.theme = { alien: [], infierno: [], zombi: [] };
  const TH = (k, parent, p) => { const g = new THREE.Group(); if (p) g.position.set(...p); parent.add(g); P.theme[k].push(g); return g; };
  const ZA = new THREE.Vector3(0, 0, 1), qa = new THREE.Quaternion();
  const onHead = (parent, x, y, ang, o, out = .004) => {   // pega o sobre el elipsoide de la cabeza, de cara hacia afuera
    const z = RZ * Math.sqrt(Math.max(0, 1 - (x / RX) ** 2 - (y / RY) ** 2)), n = new THREE.Vector3(x / RX / RX, y / RY / RY, z / RZ / RZ).normalize();
    o.position.set(x, y, z).addScaledVector(n, out); o.quaternion.setFromUnitVectors(ZA, n).multiply(qa.setFromAxisAngle(ZA, ang)); parent.add(o); return o;
  };
  const box = new THREE.BoxGeometry(1, 1, 1);
  const stitches = (m, len, n) => { const g = new THREE.Group(); g.add(mesh(box, m, null, [len, .018, .014]));
    for (let i = 0; i < n; i++) g.add(mesh(box, m, [-len / 2 + len * (i + .5) / n, 0, .004], [.016, .085, .014], [0, 0, i % 2 ? .18 : -.18])); return g; };
  const shine = new THREE.MeshBasicMaterial({ color: 0xffffff });

  // MARCIANO: cráneo abombado con surcos, ojos grandes negros brillantes, tercer ojo que parpadea,
  // traje espacial plateado (cuello alto, hombreras, botones que brillan). Antenas en P.cos.antenas.
  { const k = 'alien', silver = new THREE.MeshPhysicalMaterial({ color: 0xcfd8e6, roughness: .25, metalness: .8, clearcoat: .7, clearcoatRoughness: .2 });
    const silverDS = silver.clone(); silverDS.side = THREE.DoubleSide;
    const iris = new THREE.MeshPhysicalMaterial({ color: 0x0a0c18, roughness: .1, clearcoat: 1, clearcoatRoughness: .04 });
    const g = TH(k, U);
    g.add(mesh(ball, M.skin, [0, .35, -.12], [.84, .72, .7]));                                       // cráneo grande
    const ridge = new THREE.TorusGeometry(1, .03, 6, 24, Math.PI);
    for (const x of [-.42, -.17, .17, .42]) { const f = Math.sqrt(1 - (x / .84) ** 2) * 1.01; g.add(mesh(ridge, M.nose, [x, .35, -.12], [.7 * f, .72 * f, 1], [0, Math.PI / 2, 0])); }   // surcos del "cerebro"
    // iris negro enorme y brillante sobre cada pupila (gira con la mirada)
    for (const pv of [P.pupils[0], P.pupils[1]]) { const c = TH(k, pv);
      c.add(mesh(new THREE.SphereGeometry(.212, 16, 6, 0, Math.PI * 2, 0, .82), iris, null, null, [Math.PI / 2, 0, 0]));
      c.add(mesh(ball, shine, [-.07, .08, .18], .03)); c.add(mesh(ball, shine, [.05, -.05, .195], .014)); }
    // tercer ojo en la frente (su pupila y párpado entran a P.pupils / P.lids: mira y parpadea con los otros)
    const e3 = new THREE.Group(); e3.position.set(0, .73, .45); e3.rotation.x = -.55; g.add(e3);
    e3.add(mesh(hemi, M.eye, null, .11, [Math.PI / 2, 0, 0]));
    const pv3 = new THREE.Group(); e3.add(pv3); P.pupils.push(pv3);
    pv3.add(mesh(new THREE.SphereGeometry(.113, 14, 5, 0, Math.PI * 2, 0, .75), iris, null, null, [Math.PI / 2, 0, 0]));
    pv3.add(mesh(ball, shine, [-.035, .04, .1], .016));
    const lt3 = new THREE.Group(); e3.add(lt3); const lid3 = mesh(hemi, M.skin, null, .12); lt3.add(lid3); P.lids.push({ lt: lt3, lid: lid3, s: 0 });
    // traje espacial
    const b = TH(k, body);
    b.add(mesh(new THREE.CylinderGeometry(.5, .4, .2, 28, 1, true), silverDS, [0, .86, 0]));      // cuello alto
    b.add(mesh(new THREE.TorusGeometry(.5, .028, 6, 28), silver, [0, .96, 0], null, [Math.PI / 2, 0, 0]));
    for (const a of [-.65, -.22, .22, .65]) b.add(mesh(ball, P.glow, [Math.sin(a) * .47, .88, Math.cos(a) * .47], .035));
    for (const s of [-1, 1]) { b.add(mesh(ball, silver, [s * .5, .7, 0], [.25, .1, .27], [0, 0, -s * .4]));                // hombreras
      b.add(mesh(ball, P.glow, [s * .56, .71, .2], .03)); }
    for (const [x, y] of [[-.17, .42], [.17, .42], [-.17, .16], [.17, .16]]) b.add(mesh(ball, P.glow, [x, y, Math.sqrt(.36 - x * x) * .8 + .008], .06));   // botones que brillan
    b.add(mesh(new THREE.TorusGeometry(.085, .015, 6, 20), silver, [-.3, .56, .4], null, [0, -.5, 0]));   // insignia: planetita con anillo
    b.add(mesh(ball, P.glow, [-.3, .56, .41], .045));
  }

  // DIABLITO: cuernos grandes (P.cos.cuernos), orejas en punta, chivita, bigote con rulos, cejas de llama,
  // cuello alto de capa (negro por fuera, rojo por dentro) y cola con punta de flecha que se menea.
  { const k = 'infierno', capeO = new THREE.MeshStandardMaterial({ color: 0x1c0c12, roughness: .7 }), capeI = new THREE.MeshStandardMaterial({ color: 0xc0141e, roughness: .6, side: THREE.BackSide });
    const g = TH(k, U);
    for (const s of [-1, 1]) g.add(mesh(new THREE.ConeGeometry(.13, .42, 8), M.skin, [s * .82, .1, -.05], [1, 1, .45], [0, 0, -s * .95]));   // orejas en punta
    TH(k, hc).add(mesh(new THREE.ConeGeometry(.11, .34, 8), M.black, [0, -.72, .36], [1, 1, .6], [Math.PI - .35, 0, 0]));                    // chivita
    const curl = new THREE.TorusGeometry(.065, .028, 6, 14, Math.PI * 1.3), mc = TH(k, P.mus);
    for (const s of [-1, 1]) mc.add(mesh(curl, M.black, [s * .46, .05, -.06], null, [0, s > 0 ? 0 : Math.PI, -Math.PI / 2]));               // rulos del bigote
    const flame = new THREE.ConeGeometry(.04, 1, 6);
    P.brows.forEach((br, i) => { const s = i ? 1 : -1, f = TH(k, br), d = -s * .35;                                                        // cejas de llama
      for (const [y, h] of [[-s * .1, .22], [-s * .02, .16], [s * .06, .11]]) f.add(mesh(flame, M.black, [.03 + h / 2 * Math.cos(d), y + h / 2 * Math.sin(d), 0], [1, h, 1], [0, 0, -Math.PI / 2 + d])); });
    const b = TH(k, body), cg = new THREE.CylinderGeometry(.95, .48, .8, 26, 1, true, Math.PI * .3, Math.PI * 1.4);
    b.add(mesh(cg, capeO, [0, 1.2, -.05])); b.add(mesh(cg, capeI, [0, 1.2, -.05]));                                                      // cuello de capa
    for (const s of [-1, 1]) b.add(mesh(new THREE.ConeGeometry(.08, .3, 4), capeO, [s * .76, 1.7, .5], [1, 1, .35], [0, 0, -s * .3]));
    const tail = new THREE.Group(); tail.position.set(-.3, .22, -.42); b.add(tail); P.tail = tail;                                        // cola
    const tcv = new THREE.CatmullRomCurve3([[0, 0, 0], [-.4, -.12, -.1], [-.8, .02, -.05], [-.95, .35, .08]].map(a => new THREE.Vector3(...a)));
    tail.add(mesh(taper(tcv, 24, .06, .035, 7), M.skin));
    const tip = mesh(new THREE.ConeGeometry(.14, .26, 4), M.skin, null, [1, 1, .3]), tan = tcv.getTangentAt(1);
    tip.position.copy(tcv.getPointAt(1)).addScaledVector(tan, .1); tip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan); tail.add(tip);
  }

  // ZOMBI: ojos disparejos (uno grande, otro chico y caído), ojeras, costuras en frente, mejilla y mandíbula,
  // diente salido, mechas sueltas bajo el gorro, gorro chueco y roto con parche, chaqueta con parche y hoyos,
  // brazo vendado y puño deshilachado. Sin sangre. (La venda de la cabeza sigue en P.cos.venda.)
  { const k = 'zombi', thread = new THREE.MeshStandardMaterial({ color: 0x2c2234, roughness: .8 }), bag = new THREE.MeshStandardMaterial({ color: 0x6e5a7e, roughness: 1 });
    const tooth = new THREE.MeshStandardMaterial({ color: 0xf4eed6, roughness: .4 }), band = new THREE.MeshStandardMaterial({ color: 0xe8dfc4, roughness: 1 });
    const patch = new THREE.MeshStandardMaterial({ color: 0x7f8f5c, roughness: 1 }), hole = new THREE.MeshStandardMaterial({ color: 0x2e2a22, roughness: 1 });
    const g = TH(k, U), j = TH(k, hc);
    onHead(g, .42, .44, .5, stitches(thread, .26, 4)); onHead(g, -.56, -.08, -.35, stitches(thread, .2, 3)); onHead(j, .45, -.42, .45, stitches(thread, .22, 3));
    g.add(mesh(new THREE.BoxGeometry(.075, .11, .04), tooth, [.13, cy - .035, .67], null, [0, 0, .12]));                                  // diente salido
    const tuft = new THREE.ConeGeometry(.05, .22, 5), dirY = new THREE.Vector3(0, 1, 0);
    for (const a of [.55, 1.2, 1.9, 2.6, -.8, -1.5, -2.2, 3.1]) { const t = mesh(tuft, M.black, [Math.sin(a) * .47, .55, Math.cos(a) * .42]);   // mechas
      t.quaternion.setFromUnitVectors(dirY, new THREE.Vector3(Math.sin(a), .5 + .4 * Math.abs(Math.sin(a * 3)), Math.cos(a)).normalize()); g.add(t); }
    TH(k, P.eyes[1]).add(mesh(hemi, M.skin, null, .226, [.22, 0, .14]));                                                                  // párpado caído fijo
    const bagG = new THREE.TorusGeometry(.2, .024, 5, 18, Math.PI);
    for (const e of P.eyes) TH(k, e).add(mesh(bagG, bag, [0, 0, .07], null, [0, 0, Math.PI]));                                         // ojeras
    const h = TH(k, hat);                                                                                                                 // gorro roto
    const hp = mesh(new THREE.BoxGeometry(.17, .14, .02), patch, [Math.sin(-.5) * .47, .06, Math.cos(-.5) * .47], null, [0, -.5, .08]); h.add(hp);
    { const s1 = stitches(thread, .17, 3); s1.position.set(0, .07, .012); hp.add(s1); }
    const holeG = new THREE.CircleGeometry(.055, 6);
    h.add(mesh(holeG, hole, [.22, .4, .485], null, [0, .33, 0])); h.add(mesh(holeG, hole, [-.45, .36, .325], [.8, .8, 1], [0, -.47, 0]));
    const toothG = new THREE.ConeGeometry(.045, .12, 4);
    for (const a of [-1.1, -.75, -.4, -.05, .3]) h.add(mesh(toothG, M.hat, [Math.sin(a) * .46, -.1, Math.cos(a) * .46], null, [Math.PI, a, 0]));   // borde rasgado
    const b = TH(k, body);                                                                                                                // chaqueta gastada
    const jp = mesh(new THREE.BoxGeometry(.2, .2, .015), patch, [.3, .3, .424], null, [0, .43, .08]); b.add(jp);
    for (const [x, y, r] of [[0, .1, 0], [0, -.1, 0], [.1, 0, Math.PI / 2], [-.1, 0, Math.PI / 2]]) { const s1 = stitches(thread, .2, 4); s1.position.set(x, y, .01); s1.rotation.z = r; jp.add(s1); }
    const hole2 = new THREE.CircleGeometry(.06, 5);
    b.add(mesh(hole2, hole, [-.36, .05, .395], null, [0, -.52, .3])); b.add(mesh(hole2, hole, [.42, -.05, .352], [.7, 1, 1], [0, .66, 0]));
    const bd = TH(k, P.arms[0].fo), ring = new THREE.TorusGeometry(.104, .03, 5, 16);                                                     // brazo vendado
    for (const [y, r] of [[-.14, .3], [-.05, -.25], [.04, .3], [.13, -.2]]) bd.add(mesh(ring, band, [0, y, 0], null, [Math.PI / 2 + r, 0, 0]));
    const fr = TH(k, P.arms[1].hand), frG = new THREE.ConeGeometry(.035, .13, 4);                                                         // puño deshilachado
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; fr.add(mesh(frG, M.jacket, [Math.sin(a) * .12, .02, Math.cos(a) * .09], null, [Math.cos(a) * .35, 0, -Math.sin(a) * .35])); }
  }
  for (const k in P.theme) for (const g of P.theme[k]) g.visible = false;

  // uslero (solo para la escena de perder): mango, rodillo y mango
  { const g = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0xd8a868, roughness: .55 }), dk = new THREE.MeshStandardMaterial({ color: 0x8a5424, roughness: .5 });
    const cy = (r, l, y, m) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 16), m); q.position.y = y; g.add(q); };
    cy(.045, .22, .05, dk); cy(.12, .8, .56, wood); cy(.045, .2, 1.06, dk);
    for (const y of [.16, .96]) { const q = new THREE.Mesh(new THREE.SphereGeometry(.12, 14, 8), wood); q.scale.y = .25; q.position.y = y; g.add(q); }
    g.scale.setScalar(1.5); g.visible = false; S.add(g); P.pin = g; }

  // referencia de encuadre: punta del gorro en reposo
  root.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(hat);
  P.Yt = bb.max.y; P.Zt = (bb.min.z + bb.max.z) / 2;
}

// ---------- API ----------
export function initChef(canvas) {
  try {
    cv = canvas; szWatch();
    R = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); R.debug.checkShaderErrors = false;
    R.setClearColor(0x000000, 0);
    R.outputColorSpace = THREE.SRGBColorSpace;
    R.setPixelRatio(Math.min(MOB ? 1.25 : 2, window.devicePixelRatio || 1));
    S = new THREE.Scene();
    C = new THREE.PerspectiveCamera(FOV, 1, .1, 60);
    // foco de escenario real: luz cenital que deja el resto en penumbra y proyecta sombras sobre el títere y el mesón
    R.shadowMap.enabled = !MOB;   /* en celular sin sombras: pesaban mucho */ R.shadowMap.type = THREE.PCFSoftShadowMap;
    S.add(new THREE.HemisphereLight(0xfff3e2, 0x1a0e08, .14));
    // foco de teatro de verdad: cae desde arriba, ilumina cabeza y hombros,
    { const top = new THREE.SpotLight(0xfff1d6, 220, 14, .16, .6, 1.1); top.position.set(0, 6.5, 2.6); top.target.position.set(0, 1.25, 0); S.add(top, top.target);
}
    const sp = new THREE.SpotLight(0xffe8c8, 2, 18, .6, .75, 1.2); sp.position.set(-1.7, 3.2, 3.8); sp.target.position.set(0, .55, 0);
    const fill = new THREE.DirectionalLight(0xffeedd, .22); fill.position.set(1.8, 1, 3); S.add(fill);   // relleno: caras amables
    sp.castShadow = true; sp.shadow.mapSize.set(MOB ? 512 : 1024, MOB ? 512 : 1024); sp.shadow.bias = -.0006; sp.shadow.radius = 4; S.add(sp, sp.target);
    const r = new THREE.DirectionalLight(0xfff0d8, 1.3); r.position.set(1.8, 1.6, -2.5); S.add(r); const r2 = new THREE.DirectionalLight(0xfff0d8, .9); r2.position.set(-1.8, 1.2, -2.5); S.add(r2);   // borde de luz a los dos lados (igual que los comensales)   // contraluz fría y suave
    build(); if (MOB) P.lote = lote(P.root);
    S.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    ok = true;
    return true;
  } catch (e) { console.warn('chef 3D no disponible', e); ok = false; return false; }
}

const sgn = d => (+d < 0 ? -1 : 1);
export function chefTalk(seconds = 1) { if (ok) st.talk = Math.max(st.talk, +seconds || 0); }
export function chefThrow(dir = 1) { if (ok) { st.thr = 0; st.thrDir = sgn(dir); } }
let onBonk = null;
/* pegar con el uslero: on = true/false; fn(i) se llama en cada golpe */
export function chefBonk(on, fn) { if (!ok) return; st.bonk = on ? 1 : 0; st.bonkK = 0; onBonk = fn || null; if (P.pin) P.pin.visible = !!on; if (on) { st.face = 1; st.mood = 'angry'; st.moodT = 99; st.talk = 9; } else { st.moodT = .5; st.talk = 0; } }
const BONK_HI = new THREE.Vector3(.3, 1.55, -.3), BONK_LO = new THREE.Vector3(1.0, 1.5, .2), BEND_HI = 1.5, BEND_LO = -.85;   /* al alcance del brazo (2 tramos de .46 desde el hombro) */
function pinPlace(A, bend = BEND_LO) {   /* el uslero sigue al antebrazo: del codo a la mano y más allá */
  A.hand.getWorldPosition(_H); A.upA.getWorldPosition(_E); _t.subVectors(_H, _E); const ang = Math.atan2(_t.y, _t.x) + bend; _t.set(Math.cos(ang), Math.sin(ang), .15).normalize();   /* del hombro a la mano, en el plano de la pantalla: que se vea entero */
  P.pin.position.copy(_H).addScaledVector(_t, -.08); P.pin.quaternion.setFromUnitVectors(_Y, _t); P.pin.updateMatrixWorld(true);
}
/* punta del uslero en el momento del golpe, en px del lienzo (para alinearlo con la cabeza del pudú) */
export function chefBonkTip() {
  if (!ok || !cv || !P.pin) return null; const A = P.arms[1], keep = A.p.clone();
  try { A.p.copy(BONK_LO); solveArm(A); P.root.updateMatrixWorld(true); pinPlace(A); _v.set(0, .85, 0); P.pin.localToWorld(_v); _v.project(C);
    return { x: (_v.x + 1) / 2 * cwPx(), y: (1 - _v.y) / 2 * chPx() }; }
  finally { A.p.copy(keep); solveArm(A); }
}
export function chefPass() { if (ok) { st.pass = 0; st.passDir = 1; st.thr = -1; } }
export function chefScold() {
  if (!ok) return;
  st.scold = 1.6; st.scoldDir = st.face ? st.face : 1;
  st.talk = Math.max(st.talk, 1.4);
  st.mood = 'angry'; st.moodT = 1.7;
}
// Un chef distinto por receta: color de la piel (fieltro), pelo/bigote/cejas, nariz, pañuelo, chaqueta y gorro;
// con o sin bigote y gorro más alto o más bajo. Solo cambia materiales y escalas (mismo títere, otra persona).
const PERSONAS = {
  fonda:       { skin: 0xd9782b, nose: 0xb24f1d, hair: 0x17110e, scarf: 0xd0202a, jacket: 0xf3f0e6, hat: 0xfdfcf7, mus: 1, hatH: 1 },
  once:        { skin: 0xf2a3b8, nose: 0xd8738f, hair: 0xe9e4f0, scarf: 0x8e5cc8, jacket: 0xfbeff4, hat: 0xfdfcf7, mus: 0, hatH: .9, fem: 1, glasses: 1, lips: 0xc8304a },   // abuelita de la once
  parrilla:    { skin: 0xa8502e, nose: 0x7e3018, hair: 0x120c0a, scarf: 0xe8a21e, jacket: 0x3a3a40, hat: 0xfdfcf7, mus: 1.35, hatH: .8 },
  campo:       { skin: 0xe0b07a, nose: 0xc08850, hair: 0xb8b8b4, scarf: 0x3f9a3a, jacket: 0xf3f0e6, hat: 0xe9c97a, mus: 0, hatH: .85, fem: 1, glasses: 1, lips: 0xa02838 },   // abuelita del campo
  almuerzo:    { skin: 0x9a6ad0, nose: 0x7a48b0, hair: 0x2a1640, scarf: 0xf2c230, jacket: 0xf3f0e6, hat: 0xfdfcf7, mus: 0, hatH: 1, fem: 1, lips: 0xe0306a },   // señora del almuerzo
  sangucheria: { skin: 0x8fcf6a, nose: 0x5fa040, hair: 0x5a3216, scarf: 0x2f6fd0, jacket: 0xd0302a, hat: 0xfdfcf7, mus: .8, hatH: 1 },
  costa:       { skin: 0x5aa8e0, nose: 0x3a80c0, hair: 0xfdfcf7, scarf: 0x1a3a7a, jacket: 0xdcecf8, hat: 0xfdfcf7, mus: 1.2, hatH: .85 },
  dulces:      { skin: 0xf07ab0, nose: 0xd0508a, hair: 0x6a2a10, scarf: 0xfde060, jacket: 0xfff2e0, hat: 0xffc8dc, mus: 0, hatH: 1.1, fem: 1, lips: 0xb0103a },   // señora repostera
  sur:         { skin: 0x7a4a2a, nose: 0x5a3018, hair: 0xd8642a, scarf: 0x2a5a3a, jacket: 0x2f5a46, hat: 0xfdfcf7, mus: 1.3, hatH: .95 },
  arabe:       { skin: 0xc8804a, nose: 0x9a5a2a, hair: 0x1a1010, scarf: 0x1f7a5a, jacket: 0xf3e6c8, hat: 0xfdfcf7, mus: 1.3, hatH: 1, cos: 'fez' },
  china:       { skin: 0xf0c070, nose: 0xd89840, hair: 0x111111, scarf: 0xf2c230, jacket: 0xc8202a, hat: 0xfdfcf7, mus: .6, hatH: 1, cos: 'china' },
  japon:       { skin: 0xf2b8a0, nose: 0xd88a70, hair: 0x1a1a1a, scarf: 0xfdfcf7, jacket: 0x1f2f66, hat: 0xfdfcf7, mus: 0, hatH: 1, cos: 'hachi' },
  alien:       { skin: 0x8ce06a, nose: 0x5aa83a, hair: 0x1f3a14, scarf: 0x9a4aff, jacket: 0xd4dcec, hat: 0xfdfcf7, mus: 0, hatH: 1, cos: 'antenas', lips: 0x4a2a8a },   // marciano
  infierno:    { skin: 0xe0402e, nose: 0xb02016, hair: 0x140606, scarf: 0xffb020, jacket: 0x2a1212, hat: 0xfdfcf7, mus: 1.2, hatH: 1, cos: 'cuernos', keepHat: 1 },   // diablito
  zombi:       { skin: 0x5aae86, nose: 0x3f8a66, hair: 0x2e2e22, scarf: 0x6a2a4a, jacket: 0xc4bca0, hat: 0xd8d2bc, mus: .7, hatH: .85, keepHat: 1, tilt: .25, lips: 0x4a3a40 },   // zombi
  pascua:      { skin: 0xf6d24a, nose: 0xd8a820, hair: 0xdedad2, scarf: 0x9a4ad0, jacket: 0xf3f0e6, hat: 0xfdfcf7, mus: 0, hatH: .95, fem: 1, glasses: 1, lips: 0xd0405a },   // abuelita de Pascua
};
/* modo mascota: el mismo chef baja del escenario a pelear con el pudú (js/pet.js) */
export const chefRig = () => ok ? { P, R, solve: solveArm } : null;
export function chefTake(par) { par.add(P.root); P.torso.visible = false; P.root.position.set(0, 0, 0); }
export function chefGive() { S.add(P.root); P.torso.visible = true; P.body.position.set(0, 0, 0); P.head.scale.setScalar(1); st.prev = null; szBad = true; chefPersona(P.pid || 'fonda'); }
export function chefPersona(id, tmp) {
  if (!ok || !P.M) return; P.lote?.fix(1); if (!tmp) P.pid = id; const p = PERSONAS[id] || PERSONAS.fonda, M = P.M, hand = new THREE.Color(p.skin).multiplyScalar(.92);
  M.skin.color.set(p.skin); M.hand.color.copy(hand); P.skinC = M.skin.color.clone(); P.handC = hand.clone();
  M.nose.color.set(p.nose); M.black.color.set(p.hair); M.red.color.set(p.scarf); M.jacket.color.set(p.jacket); M.hat.color.set(p.hat);
  if (P.mus) { P.mus.visible = p.mus > 0; P.mus.scale.setScalar(p.mus || 1); }
  if (P.hat) { P.hat.scale.set(1, p.hatH, 1); P.hat.visible = !p.cos || !!p.keepHat; }
  P.hatTilt = p.tilt || 0;   // gorro chueco (se suma al resorte en chefTick)
  if (P.cos) for (const k in P.cos) P.cos[k].visible = p.cos === k;
  if (P.fem) P.fem.visible = !!p.fem; if (P.glasses) P.glasses.visible = !!p.glasses;
  if (!P.mouthC) P.mouthC = M.mouth.color.clone(); M.mouthTop.color.set(p.lips || 0x8a1626);   // labios pintados
  // menús de fantasía: prende las piezas del tema y ajusta ojos/orejas/cejas; con cualquier otra receta todo vuelve a lo normal
  const th = P.theme && P.theme[id] ? id : null; P.pose = th;
  if (P.theme) for (const k in P.theme) for (const g of P.theme[k]) g.visible = k === th;
  if (P.ears) P.ears.forEach(o => { o.visible = th !== 'alien' && th !== 'infierno'; });
  if (P.eyes) P.eyes.forEach((e, i) => { const s = i ? 1 : -1;
    e.position.set(s * (th === 'alien' ? .245 : th === 'zombi' && !i ? .24 : .21), .28, .55); e.rotation.set(-.22, s * .2, th === 'alien' ? s * .22 : 0);
    if (th === 'alien') e.scale.set(1.15, 1.1, 1); else if (th === 'zombi') e.scale.setScalar(i ? .86 : 1.2); else e.scale.setScalar(1); });
  P.browDY = th === 'alien' ? [.08, .08] : th === 'zombi' ? [.07, -.03] : [0, 0];
  if (P.antArms) P.antArms.forEach(a => { a.rotation.set(0, 0, a.userData.rz); });
  if (P.tail) P.tail.rotation.set(0, 0, 0);
}

// baile: rebote al pulso de la música (fase 0 = golpe). null = sin música, se queda quieto.
let BEAT = null, beatAmt = 0;
export function chefBeat(ph) { BEAT = ph; }
const beatY = dt => { beatAmt += ((BEAT == null ? 0 : 1) - beatAmt) * Math.min(1, dt * 3); if (BEAT == null || beatAmt < .01) return 0; return Math.pow(1 - BEAT, 3) * .07 * beatAmt; };
export function chefFace(dir = 1) { if (ok) st.face = +dir > 0 ? 1 : +dir < 0 ? -1 : 0; }
export function chefLook(x = 0) { if (ok) st.look = Math.max(-1, Math.min(1, +x || 0)); }
export function chefMood(m = 'idle') {
  if (!ok) return;
  if (!['happy', 'angry', 'hype', 'idle'].includes(m)) m = 'idle';
  if (m !== st.mood && (m === 'happy' || m === 'hype')) st.jump = 1;   // saltito al entrar
  st.mood = m; st.moodT = m === 'idle' ? 0 : 1.5;
}
const _v = new THREE.Vector3();
function activeArm() {
  if (st.pass >= 0) return P.arms[st.passDir > 0 ? 1 : 0];
  if (st.scold > 0) return P.arms[st.scoldDir > 0 ? 1 : 0];
  return P.arms[st.thrDir > 0 ? 1 : 0];
}
// cae detrás del mesón (escena cómica: "lo mataron") y vuelve a asomar después de `sec`
let downT = 0, downV = 0;
export function chefDown(sec = 2) { if (ok) downT = sec; }
// cabeza en px del canvas (para clavarle cosas encima)
export function chefHead() {
  if (!ok || !cv) return { x: 0, y: 0, r: 0 };
  try { P.root.updateMatrixWorld(true); P.hc.getWorldPosition(_v); const y0 = _v.y; _v.project(C); const x = (_v.x + 1) / 2 * cwPx(), y = (1 - _v.y) / 2 * chPx();
    P.hc.getWorldPosition(_v); _v.y = y0 + .7; _v.project(C); return { x, y, r: Math.abs((1 - _v.y) / 2 * chPx() - y) }; } catch (e) { return { x: cwPx() / 2, y: chPx() * .4, r: 30 }; }
}
export function chefHand() {
  if (!ok || !cv) return { x: 0, y: 0 };
  try {
    P.root.updateMatrixWorld(true);
    activeArm().mit.getWorldPosition(_v).project(C);
    return { x: (_v.x + 1) / 2 * cwPx(), y: (1 - _v.y) / 2 * chPx() };
  } catch (e) { return { x: cwPx() / 2, y: chPx() / 2 }; }
}

// ---------- animación ----------
const ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const smooth = x => (x = Math.max(0, Math.min(1, x)), x * x * (3 - 2 * x));
const lerp = (a, b, u) => a + (b - a) * u;


// ---------- cámara de cine (escena inicial): órbita alrededor de la cabeza, de un encuadre a otro ----------
// a/b = { d: distancia, yaw: giro (0 = de frente), pitch: + desde arriba / − contrapicado, roll: plano holandés, tx, ty: corrimiento del punto mirado, sh: cámara en mano }
/* ---------- actuar en los cuentos (js/cuentos.js): el mismo títere, dibujado en un cuadro fijo y con luz pareja; quien lo llama copia el lienzo ---------- */
let ACTO = null; const APX = 400, AY0 = -.3, AY1 = 3.3;   /* el cuadro muestra de AY0 a AY1 (unidades del títere), centrado */
const luzActo = on => S.children.forEach(l => { if (!l.isLight) return; if (on) { l._i = l.intensity; l.intensity = l.isHemisphereLight ? 1.25 : l.isDirectionalLight && l.position.z > 0 ? 1.7 : l.isSpotLight && l.position.y > 6 ? 45 : l.intensity; } else if (l._i != null) l.intensity = l._i; });
export const chefCuadro = { k: 50, y0: AY0, y1: AY1, sx: SH_X, sy: SH_Y };
export function chefActo(on) { if (!ok || !!on === !!ACTO) return; luzActo(on); if (on) { ACTO = { pid: P.pid || 'fonda' }; st.thr = st.pass = -1; st.scold = 0; downT = downV = 0; } else { const q = ACTO; ACTO = null; P.root.visible = true; P.arms.forEach(a => a.rod.visible = true); szBad = true; chefPersona(q.pid); st.mood = 'idle'; st.moodT = 0; st.talk = 0; } }
/* o: { id, mood, habla, brazo: [x, y, z] de la mano izquierda de la pantalla, cara, gorro } */
export function chefPinta(t, dt, o) {
  if (!ok || !ACTO) return null; if (ACTO.id !== o.id) { ACTO.id = o.id; chefPersona(o.id, true); } Object.assign(ACTO, o); ACTO.gorro = o.gorro; st.mood = o.mood || 'idle'; st.moodT = 9; st.talk = o.habla ? Math.max(st.talk, .3) : Math.min(st.talk, .05); st.face = o.cara ?? -1; st.look = -.5;
  const h0 = P.hat.visible; if (o.gorro === false) P.hat.visible = false; chefTick(t, dt); if (o.gorro === false) P.hat.visible = h0; return R.domElement;
}
let CAMO = null; const _cT = new THREE.Vector3();
export function chefCam(a, b, dur = 1) { CAMO = a ? { a, b: b || a, t0: performance.now(), dur: Math.max(.05, dur) * 1000 } : null; }
function camOverride() {
  if (!CAMO) return; const A = CAMO.a, B = CAMO.b, u = smooth((performance.now() - CAMO.t0) / CAMO.dur), L = k => lerp(A[k] ?? 0, B[k] ?? A[k] ?? 0, u), tn = performance.now() / 1000, sh = L('sh');
  P.root.updateMatrixWorld(true); P.hc.getWorldPosition(_cT); _cT.x += L('tx'); _cT.y += L('ty');
  const d = L('d'), yaw = L('yaw') + sh * (Math.sin(tn * 13) * .6 + Math.sin(tn * 29) * .4) * .03, pit = L('pitch') + sh * Math.sin(tn * 17) * .025;
  C.position.set(_cT.x + Math.sin(yaw) * Math.cos(pit) * d, _cT.y + Math.sin(pit) * d, _cT.z + Math.cos(yaw) * Math.cos(pit) * d);
  C.up.set(0, 1, 0); C.lookAt(_cT); C.rotateZ(L('roll'));
}
function resize() {
  if (ACTO) { if (R.getPixelRatio() !== 1) R.setPixelRatio(1); const z = R.getSize(_v); if (z.x !== APX || z.y !== APX) R.setSize(APX, APX, false); const c = (AY0 + AY1) / 2, d = (AY1 - AY0) / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2)); C.aspect = 1; C.position.set(0, c, d); C.lookAt(0, c, 0); C.updateProjectionMatrix(); return; }
  const w = Math.max(1, cwPx() | 0), h = Math.max(1, chPx() | 0);
  const pr = Math.min(MOB ? 1.25 : 2, window.devicePixelRatio || 1);
  if (R.getPixelRatio() !== pr) R.setPixelRatio(pr);
  const sz = R.getSize(_v);
  if (sz.x !== w || sz.y !== h) R.setSize(w, h, false);
  // cámara horizontal: punta del gorro (Yt,Zt) al 8 % y arista del mesón (CTR_Y,CTR_Z) al 82 %, para cualquier aspecto
  const T = Math.tan(THREE.MathUtils.degToRad(FOV / 2)), a = 1 - 2 * TOP, b = 2 * CTR - 1;
  const d = ((P.Yt - CTR_Y) / T + a * P.Zt + b * CTR_Z) / (a + b);
  const camY = P.Yt - a * (d - P.Zt) * T;
  C.aspect = w / h; C.position.set(0, camY, d); C.lookAt(0, camY, 0); C.updateProjectionMatrix();
  camOverride();
}

const _S = new THREE.Vector3(), _D = new THREE.Vector3(), _E = new THREE.Vector3(), _H = new THREE.Vector3();
const _pole = new THREE.Vector3(), _t = new THREE.Vector3(), _w = new THREE.Vector3(), _b = new THREE.Vector3();
const _Y = new THREE.Vector3(0, 1, 0);
function place(m, a, b) {
  m.position.lerpVectors(a, b, .5);
  m.quaternion.setFromUnitVectors(_Y, _t.subVectors(b, a).normalize());
}
function solveArm(A) {
  const s = A.s;
  _S.set(s * SH_X, SH_Y, 0);
  _D.copy(A.p).sub(_S);
  let d = _D.length(); const mx = 2 * ARM_L * 1.3;      // la tela se estira hasta 30 %
  if (d < 1e-3) { _D.set(0, -1, 0); d = 1e-3; }
  if (d > mx) { _D.multiplyScalar(mx / d); d = mx; }
  const L = Math.max(ARM_L, d / 1.99), str = L / ARM_L;
  A.upA.scale.set(1 / Math.sqrt(str), str, 1 / Math.sqrt(str)); A.fo.scale.copy(A.upA.scale);
  const Dn = _t.copy(_D).divideScalar(d);
  _pole.set(s * .7, -1, -.25); _pole.addScaledVector(Dn, -_pole.dot(Dn));
  if (_pole.lengthSq() < 1e-6) _pole.set(s, 0, 0);
  _pole.normalize();
  const hh = Math.sqrt(Math.max(0, L * L - d * d / 4));
  _E.copy(_S).addScaledVector(Dn, d / 2).addScaledVector(_pole, hh);
  _H.copy(_S).add(_D);
  place(A.upA, _S, _E); place(A.fo, _E, _H);
  A.hand.position.copy(_H);
  A.hand.quaternion.setFromUnitVectors(_Y, _w.subVectors(_H, _E).normalize());
}

/* las piezas escondidas (gestos, utensilios) se dibujan una vez al partir: su primera aparición frenaba en plena partida */
let wmRoot = null;
function warmHidden() { if (wmRoot === P.root) return; wmRoot = P.root; const off = []; P.root.traverse(o => { if (!o.visible && !o.isLight) { let li = false; o.traverse(q => { if (q.isLight) li = true; }); if (!li) { off.push(o); o.visible = true; } } }); try { R.render(S, C); } finally { off.forEach(o => { o.visible = false; }); } }
let HD = 0;
export function chefTick(t, dt) {
  if (MOB && !ACTO) { if (++FC & 1) { HD += +dt || 0; return; } dt = (+dt || 0) + HD; HD = 0; }   /* celular: chef y pudú se dibujan en cuadros alternados; en el que no le toca tampoco se calcula su pose */
  if (!ok) return;
  try {
    t = +t || 0; dt = Math.min(.1, Math.max(0, +dt || 0));
    resize();
    const { root, body, head, up, hat, arms } = P;

    // ánimo: decae a idle
    if (st.moodT > 0) { st.moodT -= dt; if (st.moodT <= 0) st.mood = 'idle'; }
    const m = st.mood;
    st.brow = ease(st.brow, m === 'happy' || m === 'hype' ? 1 : m === 'angry' ? -1 : 0, 10, dt);
    st.flush = ease(st.flush, m === 'angry' ? 1 : 0, 6, dt);
    st.ang = ease(st.ang, m === 'angry' ? 1 : 0, 10, dt);
    st.hap = ease(st.hap, m === 'happy' ? 1 : 0, 8, dt);
    st.up = ease(st.up, m === 'hype' ? 1 : 0, 9, dt);
    st.jump = Math.max(0, st.jump - dt * 2.6);
    st.yaw = ease(st.yaw, st.face * .72, 5, dt);
    st.lookS = ease(st.lookS, st.look, 9, dt);

    // tiempos de acciones
    if (st.thr >= 0) { st.thr += dt; if (st.thr > .8) st.thr = -1; }
    if (st.pass >= 0) { st.pass += dt; if (st.pass > 1.35) st.pass = -1; }
    if (st.bonk) { const k0 = st.bonkK % 1, n0 = Math.floor(st.bonkK); st.bonkK += dt * 1.6; const k1 = st.bonkK % 1; if ((k0 < .66 && k1 >= .66) || Math.floor(st.bonkK) > n0 && k1 >= .66) { st.jump = .4; try { onBonk?.(n0); } catch (e) { } } }
    const sc = st.scold > 0 ? Math.min(1, st.scold / .25, (1.6 - st.scold) / .2) : 0;
    if (st.scold > 0) st.scold = Math.max(0, st.scold - dt);
    st.finger = ease(st.finger, st.scold > 0 ? 1 : 0, 14, dt);

    // habla: aleteo irregular (más rápido al retar)
    let open = 0;
    if (st.talk > 0) {
      st.talk -= dt;
      st.talkPh += dt * (st.scold > 0 ? 10 : st.talkRate) * Math.PI * 2;
      if (st.talkPh > Math.PI * 2) { st.talkPh -= Math.PI * 2; st.talkRate = 5.5 + Math.random() * 3; }
      open = Math.max(0, Math.sin(st.talkPh)) * (.75 + .25 * Math.sin(t * 3.7) * Math.sin(t * 2.3 + 1));
    }
    if (m === 'hype' || m === 'happy') open = Math.max(open, .3 * Math.max(st.up, st.hap * .7, st.jump));
    // pase: "¡hup!" con la boca abierta en el impulso
    let pu = 0;   // 0..1 fuerza del pase (lean / mirada arriba)
    if (st.pass >= 0) {
      const k = st.pass;
      pu = k < .3 ? -smooth(k / .3) * .5 : k < .55 ? lerp(-.5, 1, smooth((k - .3) / .25)) : k < .85 ? 1 : 1 - smooth((k - .85) / .5);
      if (k > .3 && k < .8) open = Math.max(open, .8);
    }
    st.mouth = ease(st.mouth, Math.max(open, .1), 38, dt);   // en reposo queda una rendija oscura
    up.rotation.x = -st.mouth * .52;                      // se abre la parte de arriba; la mandíbula queda

    // cuerpo: respiración, rebote, saltos, squash
    const breath = Math.sin(t * 2.2);
    const jumpH = st.jump > 0 ? Math.sin((1 - st.jump) * Math.PI) * .22 : 0;
    const hop = Math.abs(Math.sin(t * 8.5));
    let y = breath * .012 + jumpH + hop * .15 * st.up + Math.abs(Math.sin(st.talkPh)) * .025 * Math.min(1, st.talk * 4);
    let x = 0;
    if (m === 'angry') x += Math.sin(t * 40) * .02 * st.flush;
    y += beatY(dt);
    downT = Math.max(0, downT - dt); downV += ((downT > 0 ? 1 : 0) - downV) * Math.min(1, dt * (downT > 0 ? 9 : 4)); y -= downV * 2.6;
    root.position.set(x, y, 0);
    // velocidad/aceleración vertical para la ropa y los brazos
    const vy = dt > 0 ? (y - st.ry) / dt : 0, ay = dt > 0 ? (vy - st.rvy) / dt : 0;
    st.ry = y; st.rvy = vy;
    let sq = Math.pow(1 - hop, 6) * .09 * st.up + (st.mouth - .1) * .025 + (st.jump > .85 ? (st.jump - .85) * .5 : 0);
    sq += breath * .008;
    body.scale.set(1 + sq * .6, 1 - sq, 1 + sq * .6);
    body.rotation.set(-pu * .1, st.yaw * .8, Math.sin(t * 1.3) * .035 - st.passDir * pu * .05);

    // cabeza: balanceo, asentir al hablar, sacudida al retar, mirada
    const shake = sc * Math.sin(t * 15) * .28;
    head.rotation.set(
      st.mouth * .06 - pu * .14 + st.ang * .06 + Math.sin(t * 1.9) * .02,
      st.yaw * .2 + st.lookS * .3 + shake,
      Math.sin(t * 1.7) * .05 + st.hap * Math.sin(t * 6) * .06);
    head.position.y = HEAD_Y + breath * .01;

    // brazos: objetivo por estado + resorte (cuelgan sueltos)
    for (const A of arms) {
      const s = A.s;
      const tg = _b.set(s * .72 + Math.sin(t * 1.3 + s) * .03, .1 + breath * .02, .3 + Math.sin(t * 1.1 + s * 2) * .03);
      if (st.talk > 0 && st.scold <= 0) {                              // gesticula al hablar
        const g = Math.min(1, st.talk * 3) * (s === (st.face || -1) ? 1 : .4);
        tg.y += g * (.25 + .12 * Math.sin(t * 5 + s)); tg.z += g * .15;
      }
      if (P.pose === 'zombi') tg.lerp(_w.set(s * .48, .62 + Math.sin(t * 2.1 + s) * .05, .78), .7);   // zombi: brazos estirados hacia adelante en reposo
      tg.lerp(_w.set(s * .85, .55 + Math.sin(t * 9 + s) * .06, .35), st.hap * .8);
      tg.lerp(_w.set(s * .95, 1.95 + Math.sin(t * 12 + s * 1.7) * .15, .15), st.up);
      tg.lerp(_w.set(s * .42, .45 + Math.sin(t * 28 + s) * .04, .5), st.ang * (st.scold > 0 ? 0 : .8));
      let act = false;
      if (st.thr >= 0 && s === st.thrDir) {
        act = true; const k = st.thr;
        if (k < .22) tg.lerp(_w.set(s * .55, 1.6, -.35), smooth(k / .22));
        else if (k < .45) tg.copy(_w.set(s * .55, 1.6, -.35)).lerp(_D.set(s * 1.15, 1.05, .55), smooth((k - .22) / .23));
        else tg.lerp(_w.set(s * 1.15, 1.05, .55), 1 - smooth((k - .45) / .35));
      }
      if (st.pass >= 0 && s === st.passDir) {
        act = true; const k = st.pass;
        const low = _w.set(s * .75, .02, -.35), hi = _D.set(s * .85, 2.25, .75);
        if (k < .3) tg.lerp(low, smooth(k / .3));
        else if (k < .55) tg.copy(low).lerp(hi, smooth((k - .3) / .25));
        else if (k < .85) tg.copy(hi);
        else tg.lerp(hi, 1 - smooth((k - .85) / .5));
      }
      if (st.bonk && s === 1) {
        act = true; const k = st.bonkK % 1;
        if (k < .55) { tg.copy(BONK_LO).lerp(BONK_HI, smooth(k / .55)); st.bend = lerp(BEND_LO, BEND_HI, smooth(k / .55)); }
        else if (k < .68) { tg.copy(BONK_HI).lerp(BONK_LO, (k - .55) / .13); st.bend = lerp(BEND_HI, BEND_LO, (k - .55) / .13); }
        else { tg.copy(BONK_LO); st.bend = BEND_LO; }
      }
      if (ACTO?.brazo && s === -1) { act = true; tg.set(...ACTO.brazo); }
      if (st.scold > 0 && s === st.scoldDir) {
        act = true;
        tg.lerp(_w.set(s * .8, 1.3 + Math.sin(t * 16) * .09, .95), sc);
      }
      // resorte: rígido en acciones, flojo en reposo; la aceleración del cuerpo los sacude
      const K = act ? 300 : 70, Cd = act ? 24 : 6.5;
      const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n;
      for (let i = 0; i < n; i++) {
        A.v.x += (K * (tg.x - A.p.x) - Cd * A.v.x) * h;
        A.v.y += (K * (tg.y - A.p.y) - Cd * A.v.y - Math.max(-30, Math.min(30, ay)) * .35) * h;
        A.v.z += (K * (tg.z - A.p.z) - Cd * A.v.z) * h;
        A.p.addScaledVector(A.v, h);
      }
      solveArm(A);
      const f = s === st.scoldDir ? st.finger : 0;
      A.finger.scale.set(1, Math.max(.01, f), 1); A.finger.visible = f > .02;
    }

    // ánimo en la cara: cejas, párpados, rubor
    P.brows.forEach((b, i) => {
      const sd = i ? 1 : -1;
      b.position.y = .52 + (P.browDY ? P.browDY[i] : 0) + Math.max(0, st.brow) * .06 - Math.max(0, -st.brow) * .03;
      b.rotation.z = Math.PI / 2 - sd * (st.brow < 0 ? -st.brow * .45 : st.brow * .15);
    });
    st.blinkT -= dt;
    if (st.blinkT <= 0) { st.blink = .14; st.blinkT = 1.8 + Math.random() * 3.5; }
    if (st.blink > 0) st.blink -= dt;
    let lidA = -1.2 - st.up * .2 + st.ang * 1.05 + st.hap * .15;
    if (st.blink > 0) lidA = Math.PI / 2 - .05;
    for (const L of P.lids) { L.lid.rotation.x = lidA; L.lt.rotation.z = L.s * .45 * st.ang * (st.blink > 0 ? 0 : 1); }
    P.M.skin.color.copy(P.skinC).lerp(P.angC, st.flush * .7);     // se pone rojo de rabia
    P.M.hand.color.copy(P.handC).lerp(P.angC, st.flush * .5);

    // resorte del gorro: reacciona a la aceleración de la cabeza
    root.updateMatrixWorld(true);
    const hp = hat.getWorldPosition(_w);
    if (!st.prev || dt <= 0) { st.prev = hp.clone(); st.pv = new THREE.Vector3(); }
    else {
      const v = hp.clone().sub(st.prev).divideScalar(dt), acc = v.clone().sub(st.pv).divideScalar(dt);
      st.prev.copy(hp); st.pv.copy(v);
      const H = st.hat, k = 140, c = 7, g = .8;
      const n = Math.max(1, Math.ceil(dt / .008)), h = dt / n;
      for (let i = 0; i < n; i++) {
        H.vz += (-k * H.az - c * H.vz + acc.x * g) * h; H.az += H.vz * h;
        H.vx += (-k * H.ax - c * H.vx - acc.y * g * .5) * h; H.ax += H.vx * h;
      }
      H.az = Math.max(-.5, Math.min(.5, H.az)); H.ax = Math.max(-.4, Math.min(.4, H.ax));
    }
    hat.rotation.set(-.12 + st.hat.ax, 0, st.hat.az + (P.hatTilt || 0));
    // piezas vivas de los menús de fantasía
    if (P.pose === 'alien') { P.glow.emissiveIntensity = .7 + .35 * Math.sin(t * 4); P.antArms.forEach((a, i) => { a.rotation.z = a.userData.rz + Math.sin(t * 3 + i * 1.7) * .1 + st.hat.az * .6; a.rotation.x = Math.sin(t * 2.3 + i) * .08 + st.mouth * .2; }); }
    else if (P.pose === 'infierno' && P.tail) P.tail.rotation.set(Math.sin(t * 1.7) * .06, Math.sin(t * 2.4) * .2, Math.sin(t * 3.1) * .12);

    // pupilas: mirada horizontal + arriba en el pase / hype
    const lx = st.lookS * .5 + (st.thr >= 0 ? st.thrDir * .25 : 0) + (st.pass >= 0 ? .2 : 0) + Math.sin(t * .5) * .04;
    const ly = -(Math.max(0, pu) * .35 + st.up * .15) + st.ang * .12;
    P.pupils.forEach(p => p.rotation.set(ly, lx, 0));

    if (st.bonk && P.pin) pinPlace(arms[1], st.bend ?? BEND_LO);
    // varillas: de la muñeca hacia abajo, fuera de cuadro y detrás del mesón
    for (const A of arms) {
      A.hand.getWorldPosition(_w);
      _b.set(_w.x * .8 + A.s * .1, -3, Math.min(_w.z, .4));
      place(A.rod, _w, _b); A.rod.scale.y = _w.distanceTo(_b);
    }

    warmHidden(); if (ACTO) arms.forEach(a => a.rod.visible = false);
    if (MOB) { R.shadowMap.autoUpdate = false; if (FC % 6 === 0) R.shadowMap.needsUpdate = true; }   // celular: 30 cps y sombra cada 3 cuadros
    P.lote?.tick(); R.render(S, C);
  } catch (e) { console.warn('chef tick', e); ok = false; }
}
export const _rinfo = () => R && { calls: R.info.render.calls, tris: R.info.render.triangles, prog: R.info.programs?.length, geo: R.info.memory.geometries, tex: R.info.memory.textures, size: [R.domElement.width, R.domElement.height], pr: R.getPixelRatio(), shadow: R.shadowMap.enabled };   /* diagnóstico */
