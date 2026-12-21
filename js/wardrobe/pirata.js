// Pirata de Chiloé: sombrero de tres puntas con ribete dorado y calavera de cucharas, parche con cinta,
// camisa a rayas, casaca azul marino corta (botones, solapas y puños rojos, charreteras) y un loro de fieltro que opina.
export function build(K) {
  const { THREE, mesh, felt, up, root, group, torsoR, arms, ears, eyes, ball, hemi } = K;
  const PI = Math.PI, DS = THREE.DoubleSide, V = (x, y, z) => new THREE.Vector3(x, y, z), ZA = V(0, 0, 1);
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const tube = (pts, r, m, closed = false, rad = 6) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), pts.length * 6, r, rad, closed), m);
  // pega o sobre el torso (ángulo a desde el frente, altura y, d sobre la superficie), de cara hacia afuera
  const stick = (par, o, a, y, d, spin = 0) => { const e = .02, r = torsoR(y) + d, dr = (torsoR(y + e) - torsoR(y - e)) / (2 * e);
    o.position.set(Math.sin(a) * r, y, Math.cos(a) * r); o.quaternion.setFromUnitVectors(ZA, V(Math.sin(a), -dr, Math.cos(a)).normalize());
    if (spin) o.rotateZ(spin); par.add(o); return o; };

  // materiales propios
  const navy = felt(0x22305f, { side: DS }), rojo = felt(0xc4262e, { side: DS }), negro = felt(0x1c1818, { side: DS });
  const oro = new THREE.MeshStandardMaterial({ color: 0xe6b54a, metalness: .7, roughness: .32 });
  const oroDS = oro.clone(); oroDS.side = DS;
  const hueso = felt(0xfaf1dc, { sheen: .4 }), parche = felt(0x141111, { sheen: .3 });
  const rayas = felt(0xffffff, { side: DS, map: tex(4, 80, (x, w, h) => { for (let i = 0; i < 10; i++) { x.fillStyle = i % 2 ? '#c4262e' : '#f6efe0'; x.fillRect(0, i * 8, w, 8); } }) });

  // ---------- sombrero de tres puntas: cara plana adelante (con la calavera), puntas a los lados y atrás ----------
  const h = group(up, [0, .35, -.04], [-.14, 0, .07]);
  const sh = th => 1 - .18 * Math.cos(3 * th);                         // radio: .82 en las caras planas, 1.18 en las puntas
  const hh = th => .15 + .05 * (1 + Math.cos(3 * th)) / 2;             // alto del ala levantada: más alta en las caras
  const wall = new THREE.CylinderGeometry(1, 1, 1, 60, 3, true), wp = wall.attributes.position;
  for (let i = 0; i < wp.count; i++) { const th = Math.atan2(wp.getX(i), wp.getZ(i)), v = wp.getY(i) + .5, r = (.37 + .13 * v) * sh(th);
    wp.setXYZ(i, Math.sin(th) * r, v * hh(th), Math.cos(th) * r); }
  wall.computeVertexNormals();
  h.add(mesh(wall, negro));
  const floor = new THREE.CircleGeometry(1, 60); floor.rotateX(-PI / 2); const fp = floor.attributes.position;
  for (let i = 0; i < fp.count; i++) { const x = fp.getX(i), z = fp.getZ(i), r = Math.hypot(x, z), th = Math.atan2(x, z); fp.setXYZ(i, Math.sin(th) * r * .375 * sh(th), .002, Math.cos(th) * r * .375 * sh(th)); }
  floor.computeVertexNormals();
  h.add(mesh(floor, negro));
  h.add(mesh(hemi, negro, null, [.27, .25, .27]));                                                  // copa
  const rim = []; for (let i = 0; i < 60; i++) { const th = i / 60 * PI * 2, r = .5 * sh(th) + .004; rim.push(V(Math.sin(th) * r, hh(th), Math.cos(th) * r)); }
  h.add(tube(rim, .014, oro, true, 5));                                                              // ribete dorado
  // emblema: calavera sonriente con dos cucharas cruzadas, en la cara de adelante (que mira un poco hacia abajo)
  { const em = new THREE.Group(); em.position.set(0, .1, .365); em.quaternion.setFromUnitVectors(ZA, V(0, -.47, .88).normalize()); h.add(em);
    const handle = new THREE.BoxGeometry(.012, .16, .006);
    for (const s of [-1, 1]) { em.add(mesh(handle, hueso, [0, 0, 0], null, [0, 0, s * .75])); em.add(mesh(ball, hueso, [-s * .062, .066, 0], [.022, .03, .008], [0, 0, s * .75])); }
    em.add(mesh(ball, hueso, [0, .012, .012], [.048, .044, .02]));
    em.add(mesh(ball, hueso, [0, -.024, .01], [.03, .02, .016]));
    for (const s of [-1, 1]) em.add(mesh(ball, parche, [s * .018, .016, .03], [.012, .013, .006]));
  }

  // ---------- parche: domo negro sobre el ojo de la izquierda de la pantalla (lo tapa aunque el ojo crezca) + cintas ----------
  group(eyes[0]).add(mesh(hemi, parche, null, [.152, .152, .152], [PI / 2, 0, 0]));
  { const g = group(up), pj = (x, y, z) => V(x, y, z).setLength(.432);
    g.add(tube([pj(-.06, .24, .34), pj(-.04, .31, .3), pj(-.02, .37, .22), pj(0, .42, .12)], .012, negro));        // sube a esconderse bajo el sombrero
    g.add(tube([pj(-.3, .15, .28), pj(-.37, .18, .17), pj(-.41, .2, 0), pj(-.36, .22, -.2), pj(-.2, .25, -.35), pj(0, .28, -.37), pj(.15, .33, -.33)], .012, negro)); }
  // argolla de oro en la oreja de la derecha de la pantalla (la que da a la cámara)
  group(ears[1]).add(mesh(new THREE.TorusGeometry(.032, .007, 6, 18), oro, [.11, .045, .01]));

  // ---------- cuerpo ----------
  const b = group(root);
  // camisa a rayas rojas y crema (se ve por la abertura de la casaca)
  { const ap = []; for (let y = .2; y <= 1.0; y += .04) ap.push(new THREE.Vector2(torsoR(y) + .02, y));
    b.add(mesh(new THREE.LatheGeometry(ap, 20, -1.1, 2.2), rayas)); }
  // cinturón negro con hebilla dorada
  b.add(mesh(new THREE.CylinderGeometry(.455, .455, .08, 32, 1, true), negro, [0, .3, 0]));
  stick(b, mesh(new THREE.BoxGeometry(.075, .065, .012), oro), 0, .3, .035);
  stick(b, mesh(new THREE.BoxGeometry(.038, .028, .014), negro), 0, .3, .039);
  // casaca corta azul marino, abierta adelante, un poco acampanada abajo
  const G = .36, Rd = q => .045 + .04 * (1 - q) ** 2, Y0 = .24, Y1 = .99, yq = y => (y - Y0) / (Y1 - Y0);
  { const pr = []; for (let i = 0; i <= 18; i++) { const q = i / 18, y = Y0 + (Y1 - Y0) * q; pr.push(new THREE.Vector2(torsoR(y) + Rd(q), y)); }
    b.add(mesh(new THREE.LatheGeometry(pr, 40, G, 2 * PI - 2 * G), navy)); }
  // ribete dorado por los cantos de adelante y el ruedo
  for (const g of [G, -G]) { const pts = []; for (let y = Y0; y <= Y1 + .001; y += .05) { const r = torsoR(y) + Rd(yq(y)) + .006; pts.push(V(Math.sin(g) * r, y, Math.cos(g) * r)); }
    b.add(tube(pts, .013, oro)); }
  { const pts = [], r = torsoR(Y0) + Rd(0) + .004; for (let i = 0; i <= 30; i++) { const a = G + (2 * PI - 2 * G) * i / 30; pts.push(V(Math.sin(a) * r, Y0, Math.cos(a) * r)); }
    b.add(tube(pts, .013, oro)); }
  // solapas rojas dobladas hacia afuera y botones dorados en dos filas
  for (const s of [-1, 1]) {
    stick(b, mesh(new THREE.BoxGeometry(.1, .22, .018), rojo), s * .52, .84, Rd(yq(.84)) + .014, -s * .3);
    for (const y of [.42, .54, .66]) stick(b, mesh(ball, oro, null, [.026, .026, .014]), s * .62, y, Rd(yq(y)) + .01);
  }
  // mangas, puños rojos con ribete y charreteras doradas con flecos
  const capU = new THREE.CapsuleGeometry(.098, .2, 4, 12), capF = new THREE.CapsuleGeometry(.088, .16, 4, 12);
  const cuffG = new THREE.CylinderGeometry(.112, .104, .09, 18, 1, true), trimG = new THREE.TorusGeometry(.106, .01, 6, 22);
  const fringeG = new THREE.CylinderGeometry(.118, .126, .05, 22, 1, true);
  arms.forEach(a => { const { el } = a.userData, ga = group(a), ge = group(el);
    ga.add(mesh(capU, navy, [0, -.15, 0]));
    ga.add(mesh(ball, oro, [0, .045, 0], [.12, .035, .11]));
    ga.add(mesh(fringeG, oroDS, [0, .015, 0]));
    ge.add(mesh(capF, navy, [0, -.12, 0]));
    ge.add(mesh(cuffG, rojo, [0, -.205, 0]));
    ge.add(mesh(trimG, oro, [0, -.25, 0], null, [PI / 2, 0, 0]));
  });

  // ---------- loro de fieltro en el hombro que da a la cámara ----------
  const P0 = [.43, .97, -.08];
  const pp = group(root, P0, [0, .35, -.12]);
  const verde = felt(0x2fb84a), rojoP = felt(0xe0262e), amarillo = felt(0xffcc2a), pico = felt(0xffa21a, { sheen: .3 }), pata = felt(0x9a8a70);
  for (const s of [-1, 1]) { pp.add(mesh(new THREE.CylinderGeometry(.009, .009, .05, 6), pata, [s * .022, .025, 0])); pp.add(mesh(ball, pata, [s * .022, .004, .012], [.02, .008, .028])); }
  const bd = new THREE.Group(); bd.position.set(0, .04, 0); pp.add(bd);
  bd.add(mesh(ball, verde, [0, .075, 0], [.062, .088, .06], [.22, 0, 0]));
  bd.add(mesh(ball, amarillo, [0, .065, .038], [.044, .058, .028], [.22, 0, 0]));
  const wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * .055, .125, -.005); bd.add(w);
    w.add(mesh(ball, rojoP, [0, -.045, -.006], [.022, .062, .046], [.2, 0, 0])); w.add(mesh(ball, amarillo, [0, -.098, -.02], [.017, .03, .03], [.2, 0, 0])); return w; });
  [[0, rojoP, .1], [-1, amarillo, .085], [1, verde, .08]].forEach(([k, m, l]) => bd.add(mesh(ball, m, [k * .016, .0, -.065], [.018, l, .008], [-.6, 0, k * .28])));
  const ph = new THREE.Group(); ph.position.set(0, .165, .012); bd.add(ph);
  ph.add(mesh(ball, verde, null, .052));
  ph.add(mesh(new THREE.ConeGeometry(.014, .05, 6), amarillo, [0, .05, -.004], null, [-.3, 0, 0]));
  ph.add(mesh(new THREE.ConeGeometry(.012, .042, 6), rojoP, [0, .044, -.024], null, [-.75, 0, 0]));
  for (const s of [-1, 1]) { ph.add(mesh(ball, K.M.eye, [s * .03, .012, .033], .016)); ph.add(mesh(ball, K.M.pupil, [s * .034, .014, .046], .008)); }
  ph.add(mesh(new THREE.ConeGeometry(.02, .045, 8), pico, [0, -.01, .058], null, [PI / 2 + .55, 0, 0]));
  const beakL = new THREE.Group(); beakL.position.set(0, -.022, .042); ph.add(beakL);
  beakL.add(mesh(new THREE.ConeGeometry(.013, .026, 8), pico, [0, -.002, .012], null, [PI / 2 + .25, 0, 0]));

  let fly = 0;
  return {
    cap: false, antlers: false, apron: false, scarf: 0xc4262e,
    tick(t, dt, s) {
      // cuando el brazo de lanzar sube, el loro aletea y se corre adelante para no chocar
      const want = Math.min(1, Math.max(0, (arms[1].rotation.z - .9) / .8));
      fly += (want - fly) * Math.min(1, dt * 7);
      pp.position.set(P0[0] + .03 * fly, P0[1] + .12 * fly + .006 * Math.sin(t * 3.1), P0[2] + .22 * fly);
      const preen = Math.pow(Math.max(0, Math.sin(t * .7)), 30);                    // a ratos se arregla las alas
      const flap = fly > .02 ? Math.abs(Math.sin(t * 28)) * 1.1 * fly : preen * Math.abs(Math.sin(t * 20)) * .6;
      wings[0].rotation.z = -(.04 + flap); wings[1].rotation.z = .04 + flap;
      bd.rotation.x = .06 * Math.sin(t * 1.3);
      // mira a un lado y al otro, ladea la cabeza; cuando el pudú habla, asiente; a ratos "opina" (abre el pico)
      ph.rotation.y = .6 * Math.sin(t * .6) * Math.sin(t * .23 + 1);
      ph.rotation.z = .2 * Math.sin(t * .37);
      ph.rotation.x = .25 * (s?.mouth || 0) * Math.sin(t * 14);
      const squawk = Math.pow(Math.max(0, Math.sin(t * .9 + 2)), 12);
      beakL.rotation.x = .5 * squawk * Math.abs(Math.sin(t * 16));
    },
  };
}
