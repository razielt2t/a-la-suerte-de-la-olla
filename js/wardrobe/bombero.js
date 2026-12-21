// Bombero voluntario: casco rojo clásico (cresta y nervios arriba, ala corta adelante y larga atrás,
// escudo de cuero negro con borde dorado y el "1" de la Primera Compañía), barbiquejo de cuero,
// chaqueta azul marino con franjas reflectantes amarillo-plata en el pecho, el ruedo y los antebrazos.
export function build(K) {
  const { THREE, mesh, felt, up, root, head, group, torsoR, arms, ball } = K;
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
  const red = new THREE.MeshPhysicalMaterial({ color: 0xc8161e, roughness: .3, clearcoat: 1, clearcoatRoughness: .12 });
  const redDS = red.clone(); redDS.side = THREE.DoubleSide;
  const black = new THREE.MeshStandardMaterial({ color: 0x18171a, roughness: .55 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd8a634, roughness: .3, metalness: .75 });
  const navy = felt(0x223150), navyD = felt(0x18233b), navyIn = felt(0x18233b, { side: THREE.BackSide });
  const stripeTex = tex(4, 32, (x, w, h) => { x.fillStyle = '#f4d21c'; x.fillRect(0, 0, w, h); x.fillStyle = '#d4d8de'; x.fillRect(0, 10, w, 12);
    x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(0, 13, w, 2); });
  const stripe = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: .32, metalness: .2, emissive: 0xffffff, emissiveMap: stripeTex, emissiveIntensity: .18 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xcfd4da, roughness: .25, metalness: .85 });

  // ---------- casco ----------
  const hg = group(up, [0, .27, -.04], [-.2, 0, 0]);   // casco grande: cubre la coronilla, el ala de adelante queda sobre las cejas
  const RX = .44, RY = .33, RZ = .46;
  hg.add(mesh(K.hemi, red, null, [RX, RY, RZ]));
  // cresta al centro y cuatro nervios que bajan desde la coronilla
  const rib = (psi, rad, k = 1.0) => {
    const pts = []; for (let i = 0; i <= 18; i++) { const t = i / 18 * Math.PI; pts.push(new THREE.Vector3(Math.sin(psi) * RX * Math.cos(t) * k, RY * Math.sin(t) * k, Math.cos(psi) * RZ * Math.cos(t) * k)); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, rad, 6, false);
  };
  hg.add(mesh(rib(0, .036, 1.03), red));
  for (const p of [-1.15, -.6, .6, 1.15]) hg.add(mesh(rib(p, .016, 1.0), red));
  // ala: corta y casi plana adelante, larga y caída atrás (la "cola de pato"), con borde negro
  const B = brim(RX, RZ, b => .08 + .26 * b * b, (b, t) => t * (.01 - .13 * b) - .04 * b * t * t);
  hg.add(mesh(B.g, redDS));
  hg.add(mesh(new THREE.TubeGeometry(B.edge, 64, .018, 6, true), black));
  // escudo frontal: cuero negro, borde dorado, número de la compañía
  const sw = .2, sh = .2, shp = new THREE.Shape();
  shp.moveTo(0, 0); shp.quadraticCurveTo(.1, .02, .1, .12); shp.quadraticCurveTo(.1, .195, 0, .2); shp.quadraticCurveTo(-.1, .195, -.1, .12); shp.quadraticCurveTo(-.1, .02, 0, 0);
  const shieldTex = tex(128, 128, (x, w, h) => {
    const P = (px, py) => [(px + sw / 2) / sw * w, (1 - py / sh) * h];
    const path = (k) => { x.beginPath(); const c = [64, 66], m = ([a, b]) => [c[0] + (a - c[0]) * k, c[1] + (b - c[1]) * k];
      x.moveTo(...m(P(0, 0))); x.quadraticCurveTo(...m(P(.1, .02)), ...m(P(.1, .12))); x.quadraticCurveTo(...m(P(.1, .195)), ...m(P(0, .2)));
      x.quadraticCurveTo(...m(P(-.1, .195)), ...m(P(-.1, .12))); x.quadraticCurveTo(...m(P(-.1, .02)), ...m(P(0, 0))); x.closePath(); };
    x.fillStyle = '#d8a634'; x.fillRect(0, 0, w, h);
    path(.86); x.fillStyle = '#16141a'; x.fill();
    x.beginPath(); x.ellipse(64, 70, 28, 31, 0, 0, Math.PI * 2); x.fillStyle = '#f6f1e4'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#d8a634'; x.stroke();
    x.fillStyle = '#c8161e'; x.font = 'bold 46px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('1', 64, 73);
    x.fillStyle = '#d8a634'; x.font = 'bold 13px sans-serif'; x.fillText('BOMBA', 64, 26);
    for (const s of [-1, 1]) { x.beginPath(); x.arc(64 + s * 30, 108, 3, 0, Math.PI * 2); x.fill(); }
  });
  shieldTex.repeat.set(1 / sw, 1 / sh); shieldTex.offset.set(.5, 0);
  const shieldM = new THREE.MeshStandardMaterial({ map: shieldTex, roughness: .4, metalness: .25 });
  const shield = mesh(new THREE.ExtrudeGeometry(shp, { depth: .014, bevelEnabled: false }), shieldM, [0, .03, .445], 1.3, [-.3, 0, 0]); hg.add(shield);
  hg.add(mesh(K.box, black, [0, .22, .36], [.04, .035, .09], [-.3, 0, 0]));            // soporte del escudo (lo une a la cresta)
  hg.add(mesh(ball, gold, [0, .285, .355], .027));                                     // remache dorado arriba del escudo

  // barbiquejo de cuero: el tramo de arriba va con la cabeza que habla, el del mentón con la mandíbula
  const SR = .435, SZ = .1, sx = y => Math.sqrt(Math.max(0, SR * SR - SZ * SZ - y * y));
  const strapUp = group(up), strapJaw = group(head);
  for (const s of [-1, 1]) {
    strapUp.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([.33, .2, .06, -.07].map(y => new THREE.Vector3(s * sx(y), y, SZ))), 10, .011, 5, false), black));
  }
  strapJaw.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-.07, -.2, -.31, -.39, -.423, -.39, -.31, -.2, -.07].map((y, i) => new THREE.Vector3((i < 4 ? -1 : i > 4 ? 1 : 0) * sx(y), y, SZ))), 24, .011, 5, false), black));
  const bk = mesh(K.box, steel, null, [.04, .035, .012]); bk.position.set(sx(-.12) + .004, -.12, SZ); bk.rotation.set(0, Math.PI / 2, 0); strapJaw.add(bk);   // hebilla

  // ---------- chaqueta ----------
  const c = group(root);
  c.add(mesh(shell(-.3, .99, .03, 30), navy));
  c.add(mesh(shell(-.3, .95, .036, 2, -.055, .11), navyD));                            // tapeta del cierre
  // franjas reflectantes: pecho y ruedo
  c.add(mesh(shell(.565, .665, .042, 30, 0, Math.PI * 2, 4), stripe));
  c.add(mesh(shell(.27, .37, .042, 30, 0, Math.PI * 2, 4), stripe));
  // cuello alto con lengüeta de cierre
  const colG = new THREE.CylinderGeometry(.3, .335, .12, 28, 1, true, .42, Math.PI * 2 - .84);
  c.add(mesh(colG, navy, [0, .96, 0])); c.add(mesh(colG, navyIn, [0, .96, 0]));
  c.add(mesh(K.box, navyD, [0, .965, .302], [.25, .045, .02]));
  c.add(mesh(new THREE.CylinderGeometry(.012, .012, .01, 10), steel, [.1, .965, .314], null, [Math.PI / 2, 0, 0]));
  // broches de gancho
  for (const y of [.8, .47]) { const g = onBody(new THREE.Group(), 0, y, .045); c.add(g);
    g.add(mesh(K.box, black, [0, 0, .006], [.075, .028, .014]));
    g.add(mesh(new THREE.TorusGeometry(.016, .005, 4, 10), steel, [.042, 0, .012])); }
  // parche redondo de la compañía (lado de la cámara) y cinta con el nombre (el otro lado)
  const patchTex = tex(64, 64, (x) => {
    x.beginPath(); x.arc(32, 32, 31, 0, Math.PI * 2); x.fillStyle = '#d8a634'; x.fill();
    x.beginPath(); x.arc(32, 32, 26, 0, Math.PI * 2); x.fillStyle = '#c8161e'; x.fill();
    x.fillStyle = '#fff6dc'; x.beginPath(); x.moveTo(32, 12); x.bezierCurveTo(44, 26, 46, 36, 40, 46); x.bezierCurveTo(37, 51, 27, 51, 24, 46);
    x.bezierCurveTo(18, 37, 24, 30, 27, 24); x.bezierCurveTo(28, 31, 31, 33, 33, 34); x.bezierCurveTo(35, 27, 34, 19, 32, 12); x.fill();
  });
  c.add(onBody(mesh(new THREE.CircleGeometry(.062, 24), new THREE.MeshStandardMaterial({ map: patchTex, transparent: true, alphaTest: .4, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2 })), .5, .8, .036));
  const nameTex = tex(128, 40, (x, w, h) => { x.fillStyle = '#f2ead2'; x.fillRect(0, 0, w, h); x.fillStyle = '#223150'; x.font = 'bold 28px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PUDÚ', w / 2, h / 2 + 2); });
  c.add(onBody(mesh(new THREE.PlaneGeometry(.13, .04), new THREE.MeshStandardMaterial({ map: nameTex, roughness: .8, polygonOffset: true, polygonOffsetFactor: -2 })), -.48, .8, .036));

  // ---------- mangas con franja en el antebrazo y puño negro ----------
  const slvU = new THREE.CapsuleGeometry(.1, .2, 4, 12), slvL = new THREE.CapsuleGeometry(.092, .14, 4, 12);
  const bandG = new THREE.CylinderGeometry(.097, .097, .055, 18, 1, true), cuffG = new THREE.CylinderGeometry(.1, .1, .045, 16, 1, true);
  for (const a of arms) {
    group(a).add(mesh(slvU, navy, [0, -.14, 0]));
    const e = group(a.userData.el); e.add(mesh(slvL, navy, [0, -.11, 0]));
    e.add(mesh(bandG, stripe, [0, -.13, 0]));
    e.add(mesh(cuffG, black, [0, -.205, 0]));
  }

  return { earDrop: .45,
    cap: false, antlers: false, apron: false, scarf: false,
    tick(t) { stripe.emissiveIntensity = .14 + .12 * Math.pow(.5 + .5 * Math.sin(t * 1.4), 3); },   // las franjas "pillan" la luz de vez en cuando
  };
}
