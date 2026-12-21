// Mago de la sopa: sombrero alto y blando con estrellas y lunas (punta doblada con estrellita colgando), túnica estrellada
// con cuello alto y capa, mangas de campana, cordón dorado, barba y bigote de algodón, cejas blancas y un cucharón-varita que chispea.
export function build(K) {
  const { THREE, mesh, felt, up, head, root, group, torsoR, arms, brows, ball, hemiD, taper } = K;
  const PI = Math.PI, DS = THREE.DoubleSide, V = (x, y, z) => new THREE.Vector3(x, y, z), ZA = V(0, 0, 1);
  const tube = (pts, r, m, closed = false, rad = 6) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), pts.length * 6, r, rad, closed), m);
  const noShadow = o => { Object.defineProperty(o, 'castShadow', { get: () => false, set: () => { }, configurable: true }); return o; };

  // tela de mago: índigo con estrellas de cinco puntas y lunitas doradas (un solo lienzo, dos texturas con distinta repetición)
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  { const x = cv.getContext('2d');
    x.fillStyle = '#3d2c8c'; x.fillRect(0, 0, 128, 128);
    const star = (cx, cy, r, col) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, rr = i % 2 ? r * .45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fillStyle = col; x.fill(); };
    const moon = (cx, cy, r) => { x.fillStyle = '#f2c14e'; x.beginPath(); x.arc(cx, cy, r, 0, PI * 2); x.fill(); x.fillStyle = '#3d2c8c'; x.beginPath(); x.arc(cx + r * .45, cy - r * .2, r * .85, 0, PI * 2); x.fill(); };
    for (const [cx, cy, r] of [[20, 22, 11], [86, 40, 9], [44, 92, 10], [110, 104, 8], [70, 118, 5], [8, 70, 6]]) star(cx, cy, r, '#f2c14e');
    moon(104, 12, 9); moon(30, 56, 7); moon(80, 80, 8);
    x.fillStyle = 'rgba(255,240,200,.7)'; for (const [cx, cy] of [[60, 14], [100, 66], [16, 110], [56, 64], [122, 40], [36, 8]]) x.fillRect(cx, cy, 2, 2);
  }
  const stTex = (rx, ry) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); return t; };
  const tela = felt(0xffffff, { map: stTex(6, 2), side: DS });         // túnica
  const telaH = felt(0xffffff, { map: stTex(1.6, 3), side: DS });      // sombrero
  const indigo = felt(0x3d2c8c, { side: DS }), indigoF = felt(0x3d2c8c);
  const forro = felt(0xe9b949, { side: THREE.BackSide });              // forro dorado (cuello y capa)
  const oroF = felt(0xe9b949);
  const oro = new THREE.MeshStandardMaterial({ color: 0xf2c14e, metalness: .65, roughness: .3, side: DS });
  const algodon = felt(0xfbf8f2, { sheen: 1, sheenRoughness: .35 });
  const plata = new THREE.MeshStandardMaterial({ color: 0xd9dee6, metalness: .85, roughness: .22 });
  const plataDS = plata.clone(); plataDS.side = DS;

  // estrella y luna en 3D (planas con un poco de grosor)
  const starShape = (r, k = .45) => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, rr = i % 2 ? r * k : r; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } s.closePath(); return s; };
  const ext = { depth: .01, bevelEnabled: false };
  const starG = new THREE.ExtrudeGeometry(starShape(.05), ext); starG.translate(0, 0, -.005);
  const moonG = (() => { const r1 = .05, r2 = .045, d = .025, ix = (r1 * r1 - r2 * r2 + d * d) / (2 * d), iy = Math.sqrt(r1 * r1 - ix * ix), a1 = Math.atan2(iy, ix), a2 = Math.atan2(iy, ix - d);
    const s = new THREE.Shape(); s.moveTo(ix, iy); s.absarc(0, 0, r1, a1, 2 * PI - a1, false); s.absarc(d, 0, r2, 2 * PI - a2, a2, true);
    const g = new THREE.ExtrudeGeometry(s, ext); g.translate(-.01, 0, -.005); return g; })();

  // ---------- sombrero: ala ondulada y cono blando que se dobla hacia atrás (queda bajo el tope del cuadro) ----------
  const hat = group(up, [0, .35, -.05], [-.12, 0, -.05]);
  { const g = new THREE.CylinderGeometry(.5, .5, .022, 56, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), th = Math.atan2(x, z); p.setY(i, p.getY(i) + .03 * Math.sin(2 * th + .6) * (r / .5) ** 2); }
    g.computeVertexNormals(); hat.add(mesh(g, indigoF)); }
  const cu = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, .17, 0), V(.02, .31, -.03), V(.1, .41, -.09), V(.22, .45, -.15), V(.34, .39, -.2)]);
  const R0 = .265, R1 = .018;
  hat.add(mesh(taper(cu, 30, R0, R1, 18), telaH));
  hat.add(mesh(new THREE.TorusGeometry(.262, .022, 8, 40), oroF, [0, .04, 0], null, [PI / 2, 0, 0]));          // cinta dorada
  // estrellas y una luna en relieve, pegadas al cono
  const onCone = (geo, u, dir, scale = 1, spin = 0) => { const p = cu.getPointAt(u), T = cu.getTangentAt(u), n = dir.clone().addScaledVector(T, -dir.dot(T)).normalize();
    const o = mesh(geo, oro, null, scale); o.position.copy(p).addScaledVector(n, R0 + (R1 - R0) * u + .004); o.quaternion.setFromUnitVectors(ZA, n); o.rotateZ(spin); hat.add(o); return o; };
  onCone(starG, .14, V(.15, 0, 1), 1.1, .2);
  onCone(moonG, .26, V(1, 0, .5), 1.1, .5);
  onCone(starG, .36, V(-.5, .2, 1), .85, -.3);
  onCone(starG, .55, V(.7, .3, .7), .7, .1);
  onCone(starG, .45, V(1, 0, -.4), .75, .4);
  // estrellita que cuelga de la punta (se mece)
  const tipG = new THREE.Group(); tipG.position.copy(cu.getPointAt(1)); hat.add(tipG);
  tipG.add(mesh(new THREE.CylinderGeometry(.004, .004, .06, 4), oroF, [0, -.03, 0]));
  tipG.add(mesh(starG, oro, [0, -.08, 0], .8, [0, .5, 0]));

  // ---------- cara: cejas blancas tupidas, bigote (en la parte que se mueve) y barba (en la mandíbula) ----------
  const browG = new THREE.CapsuleGeometry(.042, .1, 3, 8);
  brows.forEach(br => group(br).add(mesh(browG, algodon, [0, 0, .006], [1, 1, .8])));
  { const g = group(up);
    for (const s of [-1, 1]) { g.add(mesh(ball, algodon, [s * .085, -.045, .445], [.095, .042, .05], [0, s * .3, -s * .35])); g.add(mesh(ball, algodon, [s * .165, -.08, .4], [.04, .04, .035])); } }
  // la parte alta de la barba (mejillas y mentón) va pegada a la mandíbula
  const bj = group(head);
  const jawZ = (x, y) => Math.sqrt(Math.max(0, .1764 - x * x - y * y));
  for (const [x, r] of [[-.25, .08], [-.13, .09], [0, .09], [.13, .09], [.25, .08]]) bj.add(mesh(ball, algodon, [x, -.27, jawZ(x, -.27) + .02], r));
  for (const s of [-1, 1]) { bj.add(mesh(ball, algodon, [s * .32, -.19, .19], .075)); bj.add(mesh(ball, algodon, [s * .36, -.12, .07], .06)); }
  // el largo cuelga desde el mentón y se mantiene colgando aunque la cabeza se incline (tick)
  const bl = group(head, [0, -.3, .3]);
  const B = (x, y, z, r) => bl.add(mesh(ball, algodon, [x, y + .3, z - .3], r));
  for (const x of [-.17, -.06, .06, .17]) B(x, -.4, .31, .095);
  for (const x of [-.11, 0, .11]) B(x, -.53, .43, .09);
  for (const x of [-.06, .06]) B(x, -.66, .47, .08);
  B(0, -.78, .5, .065); B(.02, -.86, .52, .045);
  bl.add(mesh(ball, algodon, [0, -.2, .08], [.17, .28, .09], [-.25, 0, 0]));

  // ---------- túnica estrellada, cuello alto, capa y cordón ----------
  const b = group(root);
  const Rr = y => torsoR(y) + .04 + .045 * Math.max(0, (.6 - y) / .4) ** 1.5;
  { const pr = []; for (let y = .2; y <= 1.0; y += .04) pr.push(new THREE.Vector2(Rr(y), y));
    b.add(mesh(new THREE.LatheGeometry(pr, 36), tela)); }
  { const ps = []; for (let y = .2; y <= .98; y += .06) ps.push(V(0, y, Rr(y) + .006)); b.add(tube(ps, .016, oroF)); }   // franja dorada adelante
  // cuello alto: abierto adelante, forro dorado por dentro
  const c0 = 1.0, cl = 2 * PI - 2 * c0;                                // abierto ±57° adelante
  const collar = new THREE.CylinderGeometry(.48, .3, .32, 36, 1, true, c0, cl);
  b.add(mesh(collar, indigoF, [0, 1.12, 0])); b.add(mesh(collar, forro, [0, 1.12, 0]));
  { const pts = []; for (let i = 0; i <= 30; i++) { const a = c0 + cl * i / 30; pts.push(V(Math.sin(a) * .482, 1.28, Math.cos(a) * .482)); } b.add(tube(pts, .014, oroF)); }
  // capa atrás, acampanada
  const capeG = new THREE.CylinderGeometry(.37, .6, .8, 28, 1, true, PI / 2 + .5, PI - 1);
  b.add(mesh(capeG, indigoF, [0, .58, 0])); b.add(mesh(capeG, forro, [0, .58, 0]));
  { const pts = []; for (let i = 0; i <= 16; i++) { const a = PI / 2 + .5 + (PI - 1) * i / 16; pts.push(V(Math.sin(a) * .602, .18, Math.cos(a) * .602)); } b.add(tube(pts, .014, oroF)); }
  // cordón dorado en la cintura con nudo y dos borlas
  { const y = .4, r = Rr(y) + .012; b.add(mesh(new THREE.TorusGeometry(r, .022, 8, 40), oroF, [0, y, 0], null, [PI / 2, 0, 0]));
    const a = .45; b.add(mesh(ball, oroF, [Math.sin(a) * (r + .02), y, Math.cos(a) * (r + .02)], .04));
    for (const [da, l] of [[-.06, .15], [.07, .12]]) { const aa = a + da, rr = r + .03, g = new THREE.Group(); g.position.set(Math.sin(aa) * rr, y - .02, Math.cos(aa) * rr); g.rotation.z = da * 2; b.add(g);
      g.add(mesh(new THREE.CylinderGeometry(.008, .008, l, 5), oroF, [0, -l / 2, 0])); g.add(mesh(new THREE.ConeGeometry(.028, .07, 10), oroF, [0, -l - .02, 0])); } }
  // mangas: arriba ceñida, antebrazo en campana con ribete dorado
  const capU = new THREE.CapsuleGeometry(.1, .2, 4, 12), bell = new THREE.CylinderGeometry(.1, .17, .22, 20, 1, true), bellT = new THREE.TorusGeometry(.17, .014, 6, 24);
  arms.forEach(a => { const { el } = a.userData; group(a).add(mesh(capU, indigoF, [0, -.15, 0]));
    const ge = group(el); ge.add(mesh(bell, tela, [0, -.17, 0])); ge.add(mesh(bellT, oroF, [0, -.28, 0], null, [PI / 2, 0, 0])); });

  // ---------- varita: cucharón de plata con chispa en la mano de lanzar ----------
  const w = group(arms[1].userData.hand);
  const c = V(0, -.05, .02), d = V(0, -.3, 1).normalize(), f = V(0, -.958, -.287);
  { const hd = mesh(new THREE.CylinderGeometry(.012, .012, .42, 8), plata); hd.position.copy(c).addScaledVector(d, .1); hd.quaternion.setFromUnitVectors(V(0, 1, 0), d); w.add(hd);
    const ring = mesh(new THREE.TorusGeometry(.017, .006, 6, 14), oro); ring.position.copy(c).addScaledVector(d, .2); ring.quaternion.setFromUnitVectors(ZA, d); w.add(ring); }
  const tip = c.clone().addScaledVector(d, .31), bowlC = tip.clone().addScaledVector(d, .055);
  { const bw = mesh(hemiD, plataDS, null, [.06, .045, .06]); bw.position.copy(bowlC); bw.quaternion.setFromUnitVectors(V(0, 1, 0), f); w.add(bw); }
  const sp = new THREE.Group(); sp.position.copy(bowlC).addScaledVector(d, .1); w.add(sp);
  const spark = (() => { const s = new THREE.Shape(), r = .06, k = .014; s.moveTo(0, r); s.lineTo(k, k); s.lineTo(r, 0); s.lineTo(k, -k); s.lineTo(0, -r); s.lineTo(-k, -k); s.lineTo(-r, 0); s.lineTo(-k, k); s.closePath(); return new THREE.ShapeGeometry(s); })();
  const spM = new THREE.MeshBasicMaterial({ color: 0xfff3a8, side: DS, transparent: true, depthWrite: false });
  const glowM = new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: .5, depthWrite: false });
  const sp1 = noShadow(mesh(spark, spM)), sp2 = noShadow(mesh(spark, spM, null, .6, [0, 0, PI / 4])), glow = noShadow(mesh(ball, glowM, null, .03));
  sp.add(sp1, sp2, glow);
  const dots = [0, 1, 2].map(() => { const m = noShadow(mesh(ball, spM, null, .009)); sp.add(m); return m; });

  return {
    cap: false, antlers: false, apron: false, scarf: false,
    tick(t, dt) {
      const hx = head.rotation.x; bl.rotation.x = -hx * .85; bl.rotation.z = -head.rotation.z * .5; bl.position.z = .3 + .4 * Math.max(0, hx);        // la barba larga cuelga derecha
      tipG.rotation.set(.15 * Math.sin(t * 1.3 + 1), 0, .25 * Math.sin(t * 1.7));            // estrellita de la punta
      const tw = .5 + .5 * Math.sin(t * 6) * Math.sin(t * 2.3 + .5);
      sp1.scale.setScalar(.75 + .55 * tw); sp1.rotation.z = t * 1.4; sp2.scale.setScalar(.5 + .4 * (1 - tw)); sp2.rotation.z = PI / 4 - t * 2;
      glowM.opacity = .3 + .4 * tw; spM.opacity = .75 + .25 * tw;
      dots.forEach((m, i) => { const a = t * 3 + i * 2.1; m.position.set(Math.cos(a) * .075, Math.sin(a * 1.3) * .03, Math.sin(a) * .075); m.scale.setScalar(.006 + .006 * Math.abs(Math.sin(t * 5 + i))); });
    },
  };
}
