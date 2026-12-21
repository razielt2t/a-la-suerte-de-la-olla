// Pescador de caleta: sombrero de agua amarillo (ala corta adelante y larga atrás, con costuras),
// impermeable de goma con cuello azul por dentro y botones de palito con presilla,
// un jurel asomado en el bolsillo del pecho y un rollo de cuerda colgado atrás del hombro.
export function build(K) {
  const { THREE, mesh, felt, up, root, group, torsoR, arms, ball, M } = K;
  const tex = (w, h, draw, rep) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t;
  };
  // pieza sobre el cuerpo: a (giro, 0 = adelante), y (altura), d (cuánto sobre el pelaje); +z local = hacia afuera
  const onBody = (o, a, y, d) => {
    const r = torsoR(y) + d, sl = (torsoR(y + .02) - torsoR(y - .02)) / .04;
    o.position.set(Math.sin(a) * r, y, Math.cos(a) * r); o.rotation.order = 'YXZ'; o.rotation.set(Math.atan(sl), a, 0); return o;
  };
  // capa sobre el torso (de arriba hacia abajo, para que las normales miren afuera)
  const shell = (y0, y1, d, seg, ph0 = 0, phL = Math.PI * 2, n = 16) => {
    const p = []; for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n;   /* de abajo hacia arriba: así las caras miran hacia afuera */ p.push(new THREE.Vector2(torsoR(y) + d, y)); }
    return new THREE.LatheGeometry(p, seg, ph0, phL);
  };
  // ala de sombrero: anillo que parte en el borde de la copa (elipse rx/rz) y se ensancha w(b) y cae dy(b,t); b = 0 adelante, 1 atrás
  const brim = (rx, rz, w, dy, nA = 48, nR = 4) => {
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

  // ---------- materiales ----------
  const YEL = 0xf5c016;
  const rubber = new THREE.MeshPhysicalMaterial({ color: YEL, roughness: .42, clearcoat: .75, clearcoatRoughness: .3, sheen: .35, sheenColor: new THREE.Color(0xfff2b8) });
  const rubberD = rubber.clone(); rubberD.color.set(0xe2a40c);                       // costuras, tapa del bolsillo, pechera
  const seams = tex(128, 64, (x, w, h) => {                                          // copa: 6 gajos con pespunte
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
    for (let k = 0; k < 6; k++) { const sx = k * w / 6; x.fillStyle = 'rgba(150,95,0,.55)'; x.fillRect(sx, 0, 2, h);
      x.fillStyle = 'rgba(150,95,0,.45)'; for (let y = 4; y < h; y += 7) { x.fillRect(sx + 5, y, 1.5, 4); x.fillRect(sx - 5, y, 1.5, 4); } }
    x.fillStyle = 'rgba(150,95,0,.45)'; for (let s = 0; s < w; s += 6) x.fillRect(s, h - 9, 4, 1.5);
  });
  const crownM = rubber.clone(); crownM.map = seams;
  const brimTex = tex(256, 32, (x, w, h) => {                                        // ala: tres pespuntes concéntricos
    x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(150,95,0,.55)';
    for (const v of [.3, .55, .8]) for (let s = 0; s < w; s += 5) x.fillRect(s, (1 - v) * h - 1, 3, 1.6);
  });
  const brimM = rubber.clone(); brimM.map = brimTex; brimM.side = THREE.DoubleSide;
  const navy = felt(0x1d3557), navyIn = felt(0x1d3557, { side: THREE.BackSide });
  const woodT = new THREE.MeshStandardMaterial({ color: 0x8a5428, roughness: .55 });
  const cord = new THREE.MeshStandardMaterial({ color: 0x1d3557, roughness: .85 });
  const ropeTex = tex(32, 8, (x, w, h) => { x.fillStyle = '#d7b77a'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(110,75,30,.7)'; x.lineWidth = 2;
    for (let s = -h; s < w + h; s += 6) { x.beginPath(); x.moveTo(s, 0); x.lineTo(s + h, h); x.stroke(); } }, [14, 1]);
  const rope = felt(0xffffff, { map: ropeTex, bumpScale: .6 });
  const fishTex = tex(64, 8, (x, w) => { const g = x.createLinearGradient(0, 0, w, 0);           // lomo azul (−x) → guata plateada (+x)
    g.addColorStop(0, '#2d5a86'); g.addColorStop(.32, '#6f9cc0'); g.addColorStop(.5, '#e4eef5'); g.addColorStop(.68, '#6f9cc0'); g.addColorStop(1, '#2d5a86');
    x.fillStyle = g; x.fillRect(0, 0, w, 8); });
  const fishM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: fishTex, roughness: .3, metalness: .25, clearcoat: 1, clearcoatRoughness: .15 });
  const finM = new THREE.MeshStandardMaterial({ color: 0x3f6f99, roughness: .5, side: THREE.DoubleSide });
  const anchorTex = tex(64, 64, (x) => {                                             // ancla estampada en el pecho
    x.strokeStyle = '#1d3557'; x.fillStyle = '#1d3557'; x.lineWidth = 6; x.lineCap = 'round';
    x.beginPath(); x.arc(32, 11, 6, 0, Math.PI * 2); x.stroke();
    x.beginPath(); x.moveTo(32, 17); x.lineTo(32, 54); x.moveTo(19, 25); x.lineTo(45, 25); x.stroke();
    x.beginPath(); x.arc(32, 36, 19, Math.PI * .15, Math.PI * .85); x.stroke();
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(32 + s * 18, 41); x.lineTo(32 + s * 23, 35); x.lineTo(32 + s * 13, 36); x.fill(); }
  });
  const anchorM = new THREE.MeshStandardMaterial({ map: anchorTex, transparent: true, alphaTest: .3, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 });

  // ---------- sombrero de agua ----------
  const h = group(up, [0, .28, -.05], [-.2, 0, 0]);   // copa grande que tapa la coronilla; la frente queda libre bajo el ala
  const RX = .4, RY = .31, RZ = .42;
  h.add(mesh(K.hemi, crownM, null, [RX, RY, RZ]));                                  // copa redonda de gajos
  h.add(mesh(ball, rubber, [0, RY - .002, 0], [.04, .022, .04]));                       // botoncito de arriba
  const B = brim(RX, RZ, b => .11 + .17 * b, (b, t) => -t * (.07 + .09 * b) - t * t * .04 * b);   // corta adelante, larga y caída atrás
  h.add(mesh(B.g, brimM));
  h.add(mesh(new THREE.TubeGeometry(B.edge, 64, .02, 6, true), rubber));            // borde enrollado
  h.add(mesh(new THREE.TorusGeometry(1, .035, 5, 40), rubberD, [0, .03, 0], [RX + .004, RZ + .004, 1], [Math.PI / 2, 0, 0]));   // cinta de la copa
  // gota que se junta en el borde del ala y cae (adelante, del lado de la cámara)
  const da = .85, db = (1 - Math.cos(da)) / 2, dr = 1 / Math.sqrt((Math.sin(da) / RX) ** 2 + (Math.cos(da) / RZ) ** 2) + .11 + .17 * db;
  const drop = mesh(ball, M.drop, [Math.sin(da) * dr, -(.07 + .09 * db) - .04 * db - .025, Math.cos(da) * dr], .001); h.add(drop);
  const dropY = drop.position.y;

  // ---------- impermeable ----------
  const c = group(root);
  c.add(mesh(shell(-.3, .99, .03, 30), rubber));                                     // cuerpo
  c.add(mesh(shell(-.3, .95, .037, 2, -.06, .12), rubberD));                         // pechera (donde cierra)
  for (const s of [-1, 1]) c.add(mesh(shell(-.3, .9, .034, 1, s * 1.45 - .006, .012), rubberD));   // costuras de los costados
  // cuello alto: amarillo por fuera, azul por dentro, abierto adelante
  const colG = new THREE.CylinderGeometry(.3, .335, .12, 28, 1, true, .5, Math.PI * 2 - 1);
  c.add(mesh(colG, rubber, [0, .96, 0])); c.add(mesh(colG, navyIn, [0, .96, 0]));
  c.add(mesh(new THREE.TorusGeometry(.3, .012, 5, 28, Math.PI * 2 - 1), rubberD, [0, 1.02, 0], null, [Math.PI / 2, 0, Math.PI / 2 + .5]));
  // botones de palito con presilla de cordel
  const togG = new THREE.CapsuleGeometry(.019, .07, 3, 8), loopG = new THREE.TorusGeometry(.026, .0065, 4, 12);
  for (const y of [.84, .66, .48, .3]) {
    const g = onBody(new THREE.Group(), 0, y, .04); c.add(g);
    g.add(mesh(togG, woodT, [.012, 0, .016], null, [0, 0, Math.PI / 2 + .12]));
    g.add(mesh(loopG, cord, [-.05, 0, .006], [1.5, .55, 1]));
    g.add(mesh(K.box, cord, [.062, 0, .006], [.03, .012, .008]));
  }
  // bolsillo del pecho (lado de la cámara) con un jurel que se asoma
  const pk = onBody(new THREE.Group(), .36, .73, .034); c.add(pk);
  pk.add(mesh(K.box, rubberD, null, [.16, .15, .028]));
  pk.add(mesh(K.box, navy, [0, .068, .004], [.165, .018, .03]));                     // ribete azul del bolsillo
  const fish = new THREE.Group(); fish.position.set(.012, .06, -.008); fish.rotation.z = .22; pk.add(fish);
  fish.add(mesh(ball, fishM, [0, .045, 0], [.034, .072, .02]));                     // cuerpo, cabeza arriba
  fish.add(mesh(ball, M.eye, [.009, .08, .014], .013));
  fish.add(mesh(ball, M.pupil, [.011, .081, .025], .0075));
  fish.add(mesh(ball, M.shine, [.007, .085, .03], .0025));
  fish.add(mesh(ball, K.M.mouth, [.004, .116, .004], [.009, .006, .009]));          // boquita
  fish.add(mesh(new THREE.TorusGeometry(.022, .0028, 3, 10, Math.PI * .8), finM, [.0, .066, .015], null, [0, 0, -Math.PI * .9]));   // agalla
  fish.add(mesh(new THREE.ConeGeometry(.02, .05, 3), finM, [-.038, .05, 0], [1, 1, .25], [0, 0, Math.PI / 2 + .25]));                // aleta del lomo
  // ancla estampada al otro lado del pecho
  c.add(onBody(mesh(new THREE.PlaneGeometry(.11, .11), anchorM), -.4, .72, .033));

  // ---------- mangas con puño azul ----------
  const slvU = new THREE.CapsuleGeometry(.1, .2, 4, 12), slvL = new THREE.CapsuleGeometry(.092, .14, 4, 12), cuffG = new THREE.CylinderGeometry(.1, .1, .045, 16, 1, true);
  for (const a of arms) {
    group(a).add(mesh(slvU, rubber, [0, -.14, 0]));
    const e = group(a.userData.el); e.add(mesh(slvL, rubber, [0, -.11, 0]));
    e.add(mesh(cuffG, navy, [0, -.205, 0]));
  }

  // ---------- rollo de cuerda colgado atrás del hombro (lado de la cámara) ----------
  const rp = group(root, [.34, .8, -.32], [.2, .75, 0]);
  const ringG = new THREE.TorusGeometry(.16, .021, 6, 30);
  for (let i = 0; i < 3; i++) rp.add(mesh(ringG, rope, [i * .012, -i * .012, i * .022], null, [0, 0, i * .5]));
  rp.add(mesh(new THREE.CylinderGeometry(.04, .04, .07, 10), rope, [.004, -.165, .02], [1, 1, 1], [0, 0, Math.PI / 2]));   // amarra de abajo
  const tailC = new THREE.CatmullRomCurve3([[0, -.17, .03], [.03, -.25, .05], [.0, -.33, .06], [.03, -.39, .06]].map(p => new THREE.Vector3(...p)));
  rp.add(mesh(K.taper(tailC, 10, .018, .014, 6), rope));                                // la punta que cuelga

  return { earDrop: .45,
    cap: false, antlers: false, apron: false, scarf: false,
    tick(t) {
      fish.rotation.z = .22 + Math.sin(t * 2.3) * .1 + Math.sin(t * 7.1) * .02;       // el jurel se menea
      rp.rotation.z = Math.sin(t * 1.3) * .045;
      const p = (t % 3.4) / 3.4;                                                       // gota: se junta… y cae
      if (p < .72) { drop.visible = true; const k = p / .72; drop.scale.set(.02 * k + .001, .028 * k + .001, .02 * k + .001); drop.position.y = dropY - .012 * k; }
      else if (p < .9) { const k = (p - .72) / .18; drop.position.y = dropY - .012 - 1.1 * k * k * .35; drop.scale.set(.018, .032, .018); }
      else drop.visible = false;
    },
  };
}
