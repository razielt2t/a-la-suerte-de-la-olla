// Minero del norte: casco amarillo con nervios, autoadhesivo de seguridad y linterna que alumbra de verdad
// (lente encendida, halo y un cono de luz suave), overol naranjo con tirantes y cintura reflectantes,
// cuello de camisa, bolsillo con lápiz, parche de picota y pala, un poco de tierra en la cara y en el overol,
// y una picota chica metida atrás en la espalda.
export function build(K) {
  const { THREE, mesh, felt, up, root, group, torsoR, arms, ball, onBall } = K;
  const tex = (w, h, draw, rep) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t;
  };
  const onBody = (o, a, y, d) => {
    const r = torsoR(y) + d, sl = (torsoR(y + .02) - torsoR(y - .02)) / .04;
    o.position.set(Math.sin(a) * r, y, Math.cos(a) * r); o.rotation.order = 'YXZ'; o.rotation.set(Math.atan(sl), a, 0); return o;
  };
  const shell = (y0, y1, d, seg, ph0 = 0, phL = Math.PI * 2, n = 16) => {
    const p = []; for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n;   /* de abajo hacia arriba: así las caras miran hacia afuera */ p.push(new THREE.Vector2(torsoR(y) + d, y)); }
    return new THREE.LatheGeometry(p, seg, ph0, phL);
  };
  const brim = (rx, rz, w, dy, nA = 48, nR = 3) => {
    const pos = [], uv = [], idx = [], edge = [];
    for (let i = 0; i <= nA; i++) {
      const a = Math.PI + i / nA * Math.PI * 2, sa = Math.sin(a), ca = Math.cos(a), r0 = 1 / Math.sqrt((sa / rx) ** 2 + (ca / rz) ** 2), b = (1 - ca) / 2;
      for (let j = 0; j <= nR; j++) { const t = j / nR, r = r0 + w(b) * t; pos.push(sa * r, dy(b, t), ca * r); uv.push(i / nA, t); }
      if (i < nA) edge.push(new THREE.Vector3(sa * (r0 + w(b)), dy(b, 1), ca * (r0 + w(b))));
    }
    for (let i = 0; i < nA; i++) for (let j = 0; j < nR; j++) { const p = i * (nR + 1) + j, q = p + nR + 1; idx.push(p, p + 1, q, q, p + 1, q + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals(); return { g, edge: new THREE.CatmullRomCurve3(edge, true) };
  };
  // calcomanías, luz y tierra no proyectan sombra (el armario les pone castShadow a todas las mallas)
  const noShadow = o => { Object.defineProperty(o, 'castShadow', { get: () => false, set: () => {}, configurable: true }); return o; };
  const V = (x, y, z) => new THREE.Vector3(x, y, z), Z = V(0, 0, 1);

  // ---------- materiales ----------
  const hat = new THREE.MeshPhysicalMaterial({ color: 0xf7c51e, roughness: .32, clearcoat: .9, clearcoatRoughness: .15 });
  const hatDS = hat.clone(); hatDS.side = THREE.DoubleSide;
  const orange = felt(0xec6a1c), orangeD = felt(0xc9530f), orangeDS = felt(0xec6a1c, { side: THREE.DoubleSide }), orangeIn = felt(0xc9530f, { side: THREE.BackSide });
  const tapeTex = tex(32, 32, (x, w, h) => { x.fillStyle = '#dfe3e8'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.8)'; x.fillRect(0, 13, w, 3); x.fillRect(13, 0, 3, h);
    x.strokeStyle = '#8d939b'; x.lineWidth = 3; x.strokeRect(1.5, 1.5, w - 3, h - 3); });
  const tape = new THREE.MeshStandardMaterial({ map: tapeTex, roughness: .3, metalness: .35, emissive: 0xffffff, emissiveMap: tapeTex, emissiveIntensity: .16 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x8f969f, roughness: .35, metalness: .75 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x34373c, roughness: .45, metalness: .5 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe6e9ee, roughness: .15, metalness: .95 });
  const cable = new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: .6 });
  const lens = new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xfff0b8, emissiveIntensity: 1.8, roughness: .2 });
  const woodM = new THREE.MeshStandardMaterial({ color: 0xa86a32, roughness: .7 });
  const glowTex = tex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,248,215,1)'); g.addColorStop(.35, 'rgba(255,236,170,.45)'); g.addColorStop(1, 'rgba(255,230,150,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  const halo = new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false });
  const beamTex = tex(4, 64, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,240,190,.9)'); g.addColorStop(.5, 'rgba(255,236,170,.3)'); g.addColorStop(1, 'rgba(255,230,150,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  const beam = new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const dustTex = tex(64, 64, (x) => {                                                // mancha irregular de tierra, bordes suaves
    for (const [cx, cy, r, a] of [[30, 34, 22, .55], [42, 28, 14, .45], [20, 26, 12, .4], [36, 44, 12, .35], [24, 40, 8, .3]]) {
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }
  });
  const dust = new THREE.MeshStandardMaterial({ color: 0x5e4a38, map: dustTex, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -3 });
  const dustG = new THREE.PlaneGeometry(1, 1);

  // ---------- casco ----------
  const mg = group(up, [0, .27, -.04], [-.2, 0, 0]);   // casco que cubre la coronilla; visera sobre las cejas
  const RX = .45, RY = .37, RZ = .48;
  mg.add(mesh(K.hemi, hat, null, [RX, RY, RZ]));
  const surf = (az, el, k = 1) => V(Math.sin(az) * Math.cos(el) * RX * k, Math.sin(el) * RY * k, Math.cos(az) * Math.cos(el) * RZ * k);
  const nrm = (p) => V(p.x / RX / RX, p.y / RY / RY, p.z / RZ / RZ).normalize();
  // nervio central alto y dos laterales
  const rib = (psi, rad, t0, t1) => { const pts = []; for (let i = 0; i <= 16; i++) { const t = t0 + (t1 - t0) * i / 16; pts.push(V(Math.sin(psi) * RX * Math.cos(t), RY * Math.sin(t), Math.cos(psi) * RZ * Math.cos(t))); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, rad, 6, false); };
  mg.add(mesh(rib(0, .032, .5, Math.PI), hat));
  for (const s of [-1, 1]) mg.add(mesh(rib(s * .45, .018, .5, Math.PI - .3), hat));
  // ala corta con visera adelante y borde enrollado
  const B = brim(RX, RZ, b => .12 - .17 * b + .12 * b * b, (b, t) => -t * (.01 + .02 * b));
  mg.add(mesh(B.g, hatDS)); mg.add(mesh(new THREE.TubeGeometry(B.edge, 64, .016, 6, true), hat));
  // linterna: soporte, carcasa, aro cromado, lente encendida, halo y cono de luz
  const lp = surf(0, .4), ln = nrm(lp), lamp = new THREE.Group();
  lamp.position.copy(lp).addScaledVector(ln, .012); lamp.quaternion.setFromUnitVectors(Z, V(0, -.28, 1).normalize()); lamp.scale.setScalar(1.25); mg.add(lamp);
  lamp.add(mesh(K.box, dark, [0, -.01, -.012], [.1, .075, .03]));                    // soporte
  lamp.add(mesh(new THREE.CylinderGeometry(.056, .05, .08, 18), dark, [0, 0, .035], null, [Math.PI / 2, 0, 0]));
  lamp.add(mesh(new THREE.TorusGeometry(.053, .011, 6, 20), chrome, [0, 0, .075]));
  const lensM = mesh(new THREE.CircleGeometry(.047, 20), lens, [0, 0, .077]); lamp.add(lensM);
  const haloM = noShadow(mesh(new THREE.PlaneGeometry(.34, .34), halo, [0, 0, .082])); lamp.add(haloM);
  const coneG = new THREE.CylinderGeometry(.045, .24, .5, 24, 1, true); coneG.translate(0, -.25, 0);
  const cone = noShadow(mesh(coneG, beam, [0, 0, .08], null, [-Math.PI / 2, 0, 0])); lamp.add(cone);
  // cable de la linterna: por el costado del casco hacia atrás
  { const pts = []; for (let i = 0; i <= 10; i++) { const az = .28 + i / 10 * 2.5; pts.push(surf(az, .14 - .1 * i / 10, 1.03)); }
    mg.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .007, 5, false), cable));
    const q = surf(1.5, .1, 1.03); mg.add(mesh(K.box, dark, q.toArray(), [.03, .02, .025], [0, 1.5, 0])); }   // presilla
  // autoadhesivo de seguridad (cruz verde) en el costado de la cámara
  { const st = tex(64, 64, (x) => { x.fillStyle = '#fbfbf4'; x.beginPath(); x.roundRect ? x.roundRect(4, 4, 56, 56, 10) : x.rect(4, 4, 56, 56); x.fill(); x.fillStyle = '#2e9a44'; x.fillRect(25, 13, 14, 38); x.fillRect(13, 25, 38, 14); });
    const p = surf(1.2, .55), d = mesh(new THREE.PlaneGeometry(.11, .11), new THREE.MeshStandardMaterial({ map: st, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 }));
    d.position.copy(p).addScaledVector(nrm(p), .003); d.quaternion.setFromUnitVectors(Z, nrm(p)); mg.add(noShadow(d)); }
  { const p = surf(-.9, .7), d = mesh(dustG, dust, null, [.12, .09, 1]); d.position.copy(p).addScaledVector(nrm(p), .004); d.quaternion.setFromUnitVectors(Z, nrm(p)); mg.add(noShadow(d)); }

  // tierra en la cara: mejilla del lado de la cámara y un toque en la otra
  const face = group(up);
  noShadow(onBall(face, .3, -.03, .5, mesh(dustG, dust, null, [.13, .09, 1]), .004));
  noShadow(onBall(face, -.29, -.04, -.3, mesh(dustG, dust, null, [.08, .06, 1]), .004));

  // ---------- overol ----------
  const c = group(root);
  c.add(mesh(shell(-.3, .99, .03, 30), orange));
  c.add(mesh(shell(-.3, .93, .035, 1, -.018, .036), dark));                          // cierre
  c.add(mesh(ball, chrome, [0, .88, torsoR(.88) + .045], [.016, .026, .01]));        // tirador del cierre
  // tirantes reflectantes (suben del cinturón al cuello) y cintura reflectante
  for (const s of [-1, 1]) c.add(mesh(shell(.36, .96, .04, 2, s * .42 - .06, .12, 12), tape));
  c.add(mesh(shell(.3, .37, .044, 30, 0, Math.PI * 2, 3), tape));
  // cuello de camisa: banda alta y dos puntas
  const colG = new THREE.CylinderGeometry(.285, .325, .1, 28, 1, true, .36, Math.PI * 2 - .72);
  c.add(mesh(colG, orange, [0, .955, 0])); c.add(mesh(colG, orangeIn, [0, .955, 0]));
  for (const s of [-1, 1]) {
    const f = mesh(new THREE.CircleGeometry(.075, 3), orangeDS, null, [1, 1.2, 1]);
    f.position.set(s * .1, .935, .325); f.rotation.order = 'YXZ'; f.rotation.set(-.75, s * .32, -Math.PI / 2 + s * .5); c.add(f);
  }
  // bolsillo del pecho (lado de la cámara) con tapa, botón y lápiz
  const pk = onBody(new THREE.Group(), .78, .7, .033); c.add(pk);
  pk.add(mesh(K.box, orangeD, null, [.15, .14, .024]));
  pk.add(mesh(K.box, orange, [0, .062, .008], [.158, .045, .026]));
  pk.add(mesh(ball, dark, [0, .05, .024], [.012, .012, .006]));
  const pen = new THREE.Group(); pen.position.set(-.045, .09, -.004); pen.rotation.z = .12; pk.add(pen);
  pen.add(mesh(new THREE.CylinderGeometry(.01, .01, .1, 6), new THREE.MeshStandardMaterial({ color: 0x2f6fb5, roughness: .5 }), [0, 0, 0]));
  pen.add(mesh(new THREE.ConeGeometry(.01, .025, 6), woodM, [0, .062, 0]));
  // parche: picota y pala cruzadas (otro lado del pecho)
  { const pt = tex(64, 64, (x) => { x.beginPath(); x.arc(32, 32, 31, 0, Math.PI * 2); x.fillStyle = '#e8b830'; x.fill(); x.beginPath(); x.arc(32, 32, 26, 0, Math.PI * 2); x.fillStyle = '#25324a'; x.fill();
      x.strokeStyle = '#f3e6c4'; x.fillStyle = '#f3e6c4'; x.lineWidth = 4; x.lineCap = 'round';
      x.beginPath(); x.moveTo(18, 48); x.lineTo(44, 20); x.stroke(); x.beginPath(); x.moveTo(33, 11); x.quadraticCurveTo(46, 14, 53, 29); x.stroke();   // picota
      x.beginPath(); x.moveTo(46, 48); x.lineTo(25, 24); x.stroke(); x.beginPath(); x.ellipse(21, 19, 6, 9, -.75, 0, Math.PI * 2); x.fill(); });   // pala
    c.add(noShadow(onBody(mesh(new THREE.CircleGeometry(.058, 24), new THREE.MeshStandardMaterial({ map: pt, transparent: true, alphaTest: .4, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2 })), -.76, .74, .036))); }
  // tierra en el overol
  for (const [a, y, s] of [[.25, .5, .16], [-.35, .28, .12], [.75, .86, .1]]) c.add(noShadow(onBody(mesh(dustG, dust, null, [s, s * .75, 1]), a, y, .04)));

  // picota chica metida atrás (asoma por el lado de la espalda)
  { const g = group(root), top = V(.31, .77, -.41), bot = V(-.05, .3, -.5), yA = top.clone().sub(bot).normalize();
    const zA = V(top.x, 0, top.z).normalize(); zA.addScaledVector(yA, -zA.dot(yA)).normalize(); const xA = V().crossVectors(yA, zA);
    const pk2 = new THREE.Group(); pk2.position.copy(top); pk2.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xA, yA, zA)); g.add(pk2);
    const L = top.distanceTo(bot);
    pk2.add(mesh(new THREE.CylinderGeometry(.017, .02, L, 8), woodM, [0, -L / 2, 0]));
    pk2.add(mesh(new THREE.CylinderGeometry(.022, .022, .06, 8), cable, [0, -L + .05, 0]));   // empuñadura con huincha
    pk2.add(mesh(K.box, dark, [0, 0, 0], [.05, .045, .045]));
    for (const s of [-1, 1]) { const cv = new THREE.CatmullRomCurve3([V(0, 0, 0), V(s * .07, -.008, 0), V(s * .13, -.035, 0)]);
      pk2.add(mesh(K.taper(cv, 8, .02, .005, 6), metal)); }
    // correa que la sujeta
    g.add(mesh(shell(.47, .51, .034, 8, Math.PI - .5, .6, 2), cable)); }

  // ---------- mangas con franja y puño ----------
  const slvU = new THREE.CapsuleGeometry(.1, .2, 4, 12), slvL = new THREE.CapsuleGeometry(.092, .14, 4, 12);
  const bandG = new THREE.CylinderGeometry(.105, .105, .05, 18, 1, true), cuffG = new THREE.CylinderGeometry(.1, .1, .05, 16, 1, true);
  for (const a of arms) {
    const u = group(a); u.add(mesh(slvU, orange, [0, -.14, 0])); u.add(mesh(bandG, tape, [0, -.2, 0]));
    const e = group(a.userData.el); e.add(mesh(slvL, orange, [0, -.11, 0]));
    e.add(mesh(cuffG, orangeD, [0, -.205, 0]));
  }

  return {
    cap: false, antlers: false, apron: false, scarf: false,
    tick(t) {
      const f = .5 + .5 * Math.sin(t * 2.2), fl = Math.sin(t * 23) * Math.sin(t * 7.3) * .06;   // latido suave y un parpadeo mínimo
      lens.emissiveIntensity = 1.6 + .35 * f + fl;
      halo.opacity = .6 + .2 * f + fl;
      beam.opacity = .13 + .05 * f;
      haloM.scale.setScalar(1 + .06 * f);
    },
  };
}
