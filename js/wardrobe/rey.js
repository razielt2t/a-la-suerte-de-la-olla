// Rey del Puchero: corona de oro con puntas, terciopelo rojo y gemas; manto de terciopelo con cuello y franjas de armiño;
// cadena con medallón (un puchero grabado) que se mece, y un cetro que es un cucharón de oro con un rubí en la cuchara.
export function build(K) {
  const { THREE, mesh, felt, up, root, arms, group, torsoR, ball, hemiD, M } = K;
  const DS = THREE.DoubleSide;
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

  // ---------- materiales ----------
  const goldP = { color: 0xf5c04a, metalness: .6, roughness: .28, clearcoat: 1, clearcoatRoughness: .12, emissive: 0x3a2400 };
  const gold = new THREE.MeshPhysicalMaterial(goldP), goldDS = new THREE.MeshPhysicalMaterial({ ...goldP, side: DS });
  const velvet = felt(0xa3112c, { side: DS, sheenColor: new THREE.Color(0xff6a7a), sheenRoughness: .35 });
  const ermine = felt(0xfbf7ee, { sheen: .6 }), spot = felt(0x171212, { sheen: .2 });
  const tunic = felt(0xf2e2b6);
  const gemM = (c, e) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .06, metalness: .1, clearcoat: 1, clearcoatRoughness: .03, emissive: e, emissiveIntensity: .4 });
  const gems = [gemM(0xd4103c, 0x6a0018), gemM(0x12a050, 0x00451e), gemM(0x2358e0, 0x0a2470)];
  const pearl = new THREE.MeshPhysicalMaterial({ color: 0xfff6ea, roughness: .25, clearcoat: 1, clearcoatRoughness: .1, sheen: .4, sheenColor: new THREE.Color(0xffd8f0) });
  const glintTex = canvas(64, 64, (x, w) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,240,200,.5)'); g.addColorStop(1, 'rgba(255,220,150,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, w); x.fillStyle = 'rgba(255,255,255,.9)';
    x.beginPath(); x.moveTo(32, 0); x.lineTo(35, 29); x.lineTo(64, 32); x.lineTo(35, 35); x.lineTo(32, 64); x.lineTo(29, 35); x.lineTo(0, 32); x.lineTo(29, 29); x.closePath(); x.fill(); });
  const glints = [];
  const glint = (parent, p, size, ph) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glintTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    s.position.set(...p); s.scale.setScalar(.001); s.userData = { size, ph }; parent.add(s); glints.push(s); return s; };
  const spotG = new THREE.SphereGeometry(1, 8, 6);
  // muchas piezas iguales (motas de armiño, eslabones) van en un solo InstancedMesh
  const inst = (parent, geo, mat, objs) => { const im = new THREE.InstancedMesh(geo, mat, objs.length); im.frustumCulled = false;
    objs.forEach((o, i) => { o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); parent.add(im); return im; };
  const crS = [], bS = [], links = [];

  // ---------- corona ----------
  const NP = 8, SEG = 12, NC = NP * SEG, R0 = .245, FL = .22, H0 = .1, H1 = .215;
  const hAt = i => { const s = ((i + SEG / 2) % SEG) / SEG * 2 - 1; return H0 + (H1 - H0) * Math.pow(1 - Math.abs(s), 1.8); };   // punta en el frente (i = 0)
  const wall = (dr, hk) => { const pos = [], uv = [], idx = [], ROWS = 4;
    for (let i = 0; i <= NC; i++) { const a = i / NC * Math.PI * 2, h = hAt(i % NC) * hk;
      for (let j = 0; j <= ROWS; j++) { const y = h * j / ROWS, r = R0 + dr + FL * y; pos.push(r * Math.sin(a), y, r * Math.cos(a)); uv.push(i / NC, j / ROWS); } }
    for (let i = 0; i < NC; i++) for (let j = 0; j < ROWS; j++) { const a = i * (ROWS + 1) + j, b = a + ROWS + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals(); return g; };
  const cr = group(up, [0, .35, -.04], [-.17, 0, .09]);
  cr.add(mesh(wall(0, 1), goldDS));
  cr.add(mesh(wall(-.012, .9), velvet));
  cr.add(mesh(new THREE.TorusGeometry(R0 + .002, .01, 6, 48), gold, [0, .012, 0], null, [Math.PI / 2, 0, 0]));
  // gorro de terciopelo que asoma entre las puntas, dos arcos de oro y un orbe con cruz arriba
  cr.add(mesh(ball, velvet, [0, .04, 0], [.235, .17, .235]));
  const arcG = new THREE.TorusGeometry(.238, .013, 6, 28, Math.PI);
  for (const ry of [0, Math.PI / 2]) cr.add(mesh(arcG, gold, [0, .045, 0], [1, .82, 1], [0, ry, 0]));
  cr.add(mesh(ball, gold, [0, .25, 0], .036));
  cr.add(mesh(new THREE.BoxGeometry(.016, .075, .016), gold, [0, .3, 0]));
  cr.add(mesh(new THREE.BoxGeometry(.05, .016, .016), gold, [0, .31, 0]));
  // perlas en las puntas y gemas en la banda (la del frente más grande)
  for (let k = 0; k < NP; k++) { const a = k / NP * Math.PI * 2, rT = R0 + FL * H1;
    cr.add(mesh(ball, pearl, [rT * Math.sin(a), H1 + .016, rT * Math.cos(a)], .02));
    const big = k === 0, gy = .07, rg = R0 + FL * gy + .004, sz = big ? 1.45 : 1;
    cr.add(mesh(ball, gems[k % 3], [rg * Math.sin(a), gy, rg * Math.cos(a)], [.03 * sz, .034 * sz, .015 * sz], [0, a, 0]));
    cr.add(mesh(new THREE.TorusGeometry(.034 * sz, .005, 4, 16), gold, [(rg - .002) * Math.sin(a), gy, (rg - .002) * Math.cos(a)], [1, 1.12, 1], [0, a, 0]));
    cr.add(mesh(ball, M.shine, [(rg + .014 * sz) * Math.sin(a - .05), gy + .012 * sz, (rg + .014 * sz) * Math.cos(a - .05)], .005 * sz)); }
  // franja de armiño en la base de la corona
  cr.add(mesh(new THREE.TorusGeometry(R0 + .012, .03, 8, 40), ermine, [0, -.005, 0], [1, 1, .85], [Math.PI / 2, 0, 0]));
  for (let k = 0; k < 10; k++) { const a = (k + .5) / 10 * Math.PI * 2, r = R0 + .04;
    crS.push(mesh(spotG, spot, [r * Math.sin(a), 0, r * Math.cos(a)], [.009, .02, .006], [0, a, 0])); }
  inst(cr, spotG, spot, crS);
  glint(cr, [0, .07, R0 + .06], .13, 0); glint(cr, [(R0 + .05) * Math.sin(2.36), H1 + .02, (R0 + .05) * Math.cos(2.36)], .09, 2.1);

  // ---------- túnica y cinturón (bajo el manto abierto) ----------
  const b = group(root);
  const tp = []; for (let y = .05; y <= 1.011; y += .05) tp.push(new THREE.Vector2(torsoR(y) + .012, y));
  b.add(mesh(new THREE.LatheGeometry(tp, 32), tunic));
  const by = .36, br = torsoR(by) + .03;
  b.add(mesh(new THREE.CylinderGeometry(br, br, .07, 40, 1, true), gold, [0, by, 0]));
  b.add(mesh(ball, gems[0], [0, by, br + .006], [.04, .03, .016]));
  b.add(mesh(new THREE.TorusGeometry(.04, .007, 5, 18), gold, [0, by, br + .004], [1, .78, 1]));

  // ---------- manto: capa de terciopelo por detrás de los brazos + esclavina de armiño sobre los hombros ----------
  const lath = (pts, d, seg, p0, pl, m) => mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r + d, y)).reverse(), seg, p0, pl), m);
  const rAt = (pts, y) => { for (let i = 1; i < pts.length; i++) if (y >= pts[i][1]) { const [r0, y0] = pts[i - 1], [r1, y1] = pts[i]; return r0 + (r1 - r0) * (y - y0) / (y1 - y0); } return pts[pts.length - 1][0]; };
  const BK = [[.33, .97], [.4, .9], [.47, .75], [.51, .5], [.55, .25], [.58, .08]], BA = 1.28;   // capa: desde atrás de los hombros hasta abajo
  b.add(lath(BK, 0, 32, Math.PI - BA, BA * 2, velvet));
  const ermDS = felt(0xfbf7ee, { side: DS, sheen: .6 });
  for (const s of [-1, 1]) { b.add(lath(BK, .012, 4, s < 0 ? Math.PI - BA - .01 : Math.PI + BA - .17, .18, ermDS));   // franjas de armiño en los cantos
    for (const y of [.72, .56, .4, .24]) { const a = Math.PI + s * (BA - .08), r = rAt(BK, y) + .022; bS.push(mesh(spotG, spot, [r * Math.sin(a), y, r * Math.cos(a)], [.01, .024, .006], [0, a, 0])); } }
  const CP = [[.24, 1.06], [.33, 1.0], [.42, .93], [.48, .86], [.505, .8]];   // esclavina
  b.add(lath(CP, 0, 40, 0, Math.PI * 2, ermDS));
  b.add(mesh(new THREE.TorusGeometry(.505, .022, 6, 48), ermine, [0, .8, 0], null, [Math.PI / 2, 0, 0]));
  b.add(mesh(new THREE.TorusGeometry(.27, .055, 8, 36), ermine, [0, 1.04, 0], [1, 1, .8], [Math.PI / 2, 0, 0]));
  for (const [y, n, o] of [[.835, 13, 0], [.915, 10, .5], [.985, 7, .2]]) for (let k = 0; k < n; k++) { const a = (k + o) / n * Math.PI * 2, r = rAt(CP, y) + .006;
    const sp = mesh(spotG, spot, [r * Math.sin(a), y, r * Math.cos(a)], [.011, .026, .006]); sp.rotation.order = 'YXZ'; sp.rotation.set(-.55, a, 0); bS.push(sp); }
  inst(b, spotG, spot, bS);
  // broche de la capa: dos discos de oro con rubí sobre la esclavina
  for (const s of [-1, 1]) { const y = .975, r = rAt(CP, y) + .008, x = s * .13, z = Math.sqrt(r * r - x * x), n = new THREE.Vector3(x, .75 * r, z).normalize();
    const c = mesh(new THREE.CylinderGeometry(.036, .036, .014, 20), gold, [x, y, z]); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); b.add(c);
    const g = mesh(ball, gems[0], [x + n.x * .01, y + n.y * .01, z + n.z * .01], [.018, .018, .018]); b.add(g); }

  // ---------- cadena con medallón ----------
  const linkG = new THREE.TorusGeometry(.018, .0065, 5, 12), _m = new THREE.Matrix4(), _t = new THREE.Vector3(), _n = new THREE.Vector3(), _b = new THREE.Vector3();
  const surf = (x, y, out) => new THREE.Vector3(x, y, Math.sqrt(Math.max(0, (torsoR(y) + out) ** 2 - x * x)));
  const PIV = surf(0, .64, .045);
  for (const s of [-1, 1]) {
    const cv = new THREE.CatmullRomCurve3([surf(s * .2, .92, .05), surf(s * .16, .8, .04), surf(s * .08, .69, .04), PIV.clone()]);
    const n = 12;
    for (let i = 0; i < n; i++) { const p = cv.getPointAt((i + .5) / n); cv.getTangentAt((i + .5) / n, _t);
      _n.set(p.x, 0, p.z).normalize(); _b.crossVectors(_t, _n).normalize(); _n.crossVectors(_b, _t).normalize();
      const l = mesh(linkG, gold, p.toArray(), [1.45, 1, 1]);
      if (i % 2) _m.makeBasis(_t, _b, _n.clone().negate()); else _m.makeBasis(_t, _n, _b);   // eslabones alternados: plano y de canto
      l.quaternion.setFromRotationMatrix(_m); links.push(l); }
  }
  inst(b, linkG, gold, links);
  const medT = canvas(128, 128, (x, w) => {
    const g = x.createRadialGradient(54, 50, 4, 64, 64, 64); g.addColorStop(0, '#fff1b8'); g.addColorStop(.7, '#e8b84a'); g.addColorStop(1, '#b07a1a');
    x.fillStyle = g; x.fillRect(0, 0, w, w);
    x.strokeStyle = '#7a4c0c'; x.lineWidth = 4; x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath(); x.arc(64, 64, 56, 0, Math.PI * 2); x.stroke();
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; x.beginPath(); x.arc(64 + Math.cos(a) * 49, 64 + Math.sin(a) * 49, 2.2, 0, Math.PI * 2); x.fillStyle = '#7a4c0c'; x.fill(); }
    // puchero: olla con asas, tapa y tres hilos de vapor
    x.beginPath(); x.moveTo(36, 66); x.lineTo(92, 66); x.quadraticCurveTo(92, 96, 64, 96); x.quadraticCurveTo(36, 96, 36, 66); x.closePath(); x.stroke();
    x.beginPath(); x.moveTo(36, 72); x.quadraticCurveTo(26, 72, 28, 80); x.moveTo(92, 72); x.quadraticCurveTo(102, 72, 100, 80); x.stroke();
    x.beginPath(); x.moveTo(40, 60); x.quadraticCurveTo(64, 50, 88, 60); x.stroke(); x.beginPath(); x.arc(64, 52, 3, 0, Math.PI * 2); x.stroke();
    for (const sx of [50, 64, 78]) { x.beginPath(); x.moveTo(sx, 44); x.bezierCurveTo(sx - 7, 38, sx + 7, 32, sx, 24); x.stroke(); }
  });
  const med = group(root, PIV.toArray());
  med.add(mesh(new THREE.TorusGeometry(.016, .006, 5, 12), gold, [0, -.02, .01], null, [0, Math.PI / 2, 0]));
  const disc = new THREE.Group(); disc.position.set(0, -.125, .028); med.add(disc);
  disc.add(mesh(new THREE.CylinderGeometry(.092, .092, .02, 36), gold, null, null, [Math.PI / 2, 0, 0]));
  disc.add(mesh(new THREE.TorusGeometry(.092, .011, 6, 36), gold));
  disc.add(mesh(new THREE.CircleGeometry(.084, 36), new THREE.MeshPhysicalMaterial({ ...goldP, color: 0xffffff, map: medT }), [0, 0, .0105]));
  disc.add(mesh(ball, gems[0], [0, .098, .012], [.02, .02, .012]));
  for (const [x, y] of [[-.092, 0], [.092, 0], [0, -.092]]) disc.add(mesh(ball, gems[2], [x, y, .012], .011));
  glint(disc, [.03, .03, .03], .1, 4.2);

  // ---------- cetro-cucharón en la mano del cuchillo (lejana): mango vertical, cuchara arriba con un rubí ----------
  const sc = group(arms[0].userData.hand, [0, -.04, .02], [Math.PI / 2, 0, -arms[0].userData.s * .35]);   // el +y del grupo queda hacia arriba con el brazo en reposo
  sc.scale.setScalar(1.08); const sx = arms[0].userData.s;   // la cuchara queda hacia afuera del cuerpo
  const hc = new THREE.CatmullRomCurve3([[0, -.2, 0], [0, .15, 0], [0, .44, 0], [-sx * .018, .56, 0], [0, .64, 0]].map(a => new THREE.Vector3(...a)));
  sc.add(mesh(new THREE.TubeGeometry(hc, 40, .017, 10, false), gold));
  for (const y of [-.2, .02, .3]) sc.add(mesh(new THREE.TorusGeometry(.022, .009, 6, 16), gold, [0, y, 0], null, [Math.PI / 2, 0, 0]));
  sc.add(mesh(ball, gold, [0, -.225, 0], .032));
  const bowl = new THREE.Group(); bowl.position.set(sx * .082, .655, 0); bowl.rotation.z = -.22 * sx; sc.add(bowl);
  bowl.add(mesh(hemiD, goldDS, null, [.085, .065, .085]));
  bowl.add(mesh(new THREE.TorusGeometry(.085, .008, 6, 28), gold, null, null, [Math.PI / 2, 0, 0]));
  bowl.add(mesh(ball, gems[0], [0, .005, 0], .052));
  bowl.add(mesh(ball, M.shine, [-sx * .018, .045, .026], .008));
  glint(bowl, [0, .04, .04], .16, 1.1);

  const sparkle = (t, ph, k) => Math.pow(Math.max(0, Math.sin(t * k + ph)), 10);
  return { cap: false, antlers: false, apron: false, scarf: false,
    tick(t) {
      gems.forEach((m, i) => { m.emissiveIntensity = .35 + .9 * sparkle(t, i * 2.1, 1.7 + i * .3); });
      glints.forEach(s => { const k = sparkle(t, s.userData.ph, 1.3); s.scale.setScalar(.001 + s.userData.size * k); s.material.opacity = k; s.material.rotation = t * .6 + s.userData.ph; });
      med.rotation.z = Math.sin(t * 1.4) * .09; med.rotation.x = -.03 - .03 * Math.sin(t * 1.1);
    } };
}
