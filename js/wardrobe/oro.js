// Pudú de Oro: pelaje dorado, gorro de chef alto de oro plisado con corona de laureles y un brillante, chaqueta de chef
// cruzada de raso dorado (botones de oro, cuello bordado con laureles), medalla de oro con cinta tricolor y destellos que orbitan.
export function build(K) {
  const { THREE, mesh, felt, up, root, arms, group, torsoR, ball, hemi, M } = K;
  const DS = THREE.DoubleSide;
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const _Y = new THREE.Vector3(0, 1, 0), _Z = new THREE.Vector3(0, 0, 1);
  const facing = (o, n, ax = _Z) => { o.quaternion.setFromUnitVectors(ax, n.clone().normalize()); return o; };

  // ---------- materiales ----------
  const GOLD = { color: 0xffc83a, metalness: .65, roughness: .26, clearcoat: 1, clearcoatRoughness: .1, emissive: 0x3d2600 };
  const gold = new THREE.MeshPhysicalMaterial(GOLD), goldDS = new THREE.MeshPhysicalMaterial({ ...GOLD, side: DS });
  const deep = new THREE.MeshPhysicalMaterial({ color: 0xe39c1c, metalness: .7, roughness: .3, clearcoat: .8, clearcoatRoughness: .15, emissive: 0x2e1800 });
  const satin = new THREE.MeshPhysicalMaterial({ color: 0xf7d987, metalness: .35, roughness: .4, clearcoat: .6, clearcoatRoughness: .25, sheen: .7, sheenColor: new THREE.Color(0xfff2c4), emissive: 0x231500 });
  const diamond = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .02, metalness: 0, clearcoat: 1, clearcoatRoughness: 0, iridescence: .8, iridescenceIOR: 1.6, emissive: 0x8090a8, emissiveIntensity: .35, flatShading: true });
  const twinkle = new THREE.MeshBasicMaterial({ color: 0xfff4c8 });
  const glintTex = canvas(64, 64, (x, w) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.22, 'rgba(255,236,170,.55)'); g.addColorStop(1, 'rgba(255,210,120,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, w); x.fillStyle = 'rgba(255,255,255,.95)';
    x.beginPath(); x.moveTo(32, 0); x.lineTo(35, 29); x.lineTo(64, 32); x.lineTo(35, 35); x.lineTo(32, 64); x.lineTo(29, 35); x.lineTo(0, 32); x.lineTo(29, 29); x.closePath(); x.fill(); });
  const glintM = () => new THREE.SpriteMaterial({ map: glintTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });

  // ---------- gorro de chef de oro: banda con laureles, cuerpo plisado y copa abombada ----------
  const tq = group(up, [0, .33, -.07], [-.16, 0, .04]);
  const TP = [[.222, 0], [.226, .09], [.233, .18], [.25, .28], [.278, .35], [.306, .4], [.318, .445], [.305, .495], [.262, .535], [.17, .563], [.07, .575], [0, .578]];
  const tg = new THREE.LatheGeometry(TP.map(([r, y]) => new THREE.Vector2(r, y)), 64);
  { const p = tg.attributes.position;   // pliegues: 16 en el cuerpo, 8 globos en la copa
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < 1e-4) continue;
      const a = Math.atan2(x, z), wb = Math.max(0, Math.min(1, (y - .08) / .06)) * Math.max(0, Math.min(1, (.39 - y) / .06)), wt = y > .33 ? Math.min(1, (y - .33) / .07) * Math.min(1, r / .2) : 0;
      const k = 1 + .045 * Math.cos(a * 16) * wb + .06 * Math.cos(a * 8) * wt; p.setXYZ(i, x * k, y + .012 * Math.cos(a * 8) * wt, z * k); }
    tg.computeVertexNormals(); }
  tq.add(mesh(tg, goldDS));
  tq.add(mesh(new THREE.CylinderGeometry(.236, .236, .09, 48, 1, true), deep, [0, .045, 0]));
  for (const y of [.0, .09]) tq.add(mesh(new THREE.TorusGeometry(.236, .008, 6, 48), gold, [0, y, 0], null, [Math.PI / 2, 0, 0]));
  // corona de laureles en la banda: dos ramas que se juntan adelante en un brillante
  const leafG = new THREE.SphereGeometry(1, 8, 5), leaves = [];
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = s * (.2 + i * .19), r = .246;
    for (const side of [-1, 1]) { const y = .045 + side * .017, tilt = side * .5 * s;
      leaves.push(mesh(leafG, gold, [Math.sin(a) * r, y, Math.cos(a) * r], [.03, .011, .006], [0, a, tilt])); } }
  { const im = new THREE.InstancedMesh(leafG, gold, leaves.length); im.frustumCulled = false; leaves.forEach((o, i) => { o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); tq.add(im); }
  tq.add(mesh(new THREE.OctahedronGeometry(.034, 0), diamond, [0, .046, .262], [1, 1.25, .6]));
  tq.add(mesh(new THREE.TorusGeometry(.036, .006, 5, 20), gold, [0, .046, .252], [1, 1.2, 1]));
  // cuernitos de oro (reemplazan a los de fieltro)
  const ant = group(up);
  for (const s of [-1, 1]) ant.add(mesh(new THREE.ConeGeometry(.042, .125, 10), gold, [s * .13, .36, .22], null, [.45, 0, -s * .35]));
  // nariz de oro
  ant.add(mesh(ball, gold, [0, .02, .452], [.084, .059, .054]));

  // ---------- chaqueta de chef cruzada ----------
  const b = group(root);
  const jp = []; for (let y = .05; y <= .991; y += .05) jp.push(new THREE.Vector2(torsoR(y) + .02, y));
  b.add(mesh(new THREE.LatheGeometry(jp, 40), satin));
  const jr = y => torsoR(y) + .02;
  const onJ = (x, y, out = 0) => { const r = jr(y) + out; return new THREE.Vector3(x, y, Math.sqrt(Math.max(0, r * r - x * x))); };
  // canto de la solapa cruzada (vivo de oro que baja en curva) y dos filas de botones
  const edge = new THREE.CatmullRomCurve3([[.12, .97], [.13, .85], [.11, .65], [.1, .42], [.1, .2]].map(([x, y]) => onJ(x, y, .006)));
  b.add(mesh(new THREE.TubeGeometry(edge, 40, .009, 6, false), deep));
  const btnG = new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  for (const s of [-1, 1]) for (const y of [.84, .66, .48, .3]) { const x = s * (y > .8 ? .2 : .19), p = onJ(x, y, .002), n = new THREE.Vector3(p.x, .25, p.z);
    b.add(facing(mesh(btnG, gold, p.toArray(), [.03, .013, .03]), n, _Y));
    b.add(facing(mesh(new THREE.TorusGeometry(.03, .005, 4, 16), deep, p.toArray()), n)); }
  // cuello mao bordado con laureles
  const laurel = canvas(256, 32, (x, w, h) => {
    x.fillStyle = '#b5780f'; x.fillRect(0, 0, w, h); x.fillStyle = '#e8b347'; x.fillRect(0, 2, w, 2); x.fillRect(0, h - 4, w, 2);
    x.strokeStyle = '#ffe9a0'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke();
    x.fillStyle = '#ffe48a';
    for (let i = 0; i < w; i += 16) for (const s of [-1, 1]) { x.save(); x.translate(i + (s > 0 ? 4 : 10), h / 2); x.rotate(s * -.6); x.beginPath(); x.ellipse(5, 0, 6, 2.4, 0, 0, Math.PI * 2); x.fill(); x.restore(); }
  });
  laurel.wrapS = THREE.RepeatWrapping; laurel.repeat.set(3, 1);
  b.add(mesh(new THREE.CylinderGeometry(.245, .3, .08, 48, 1, true, .28, Math.PI * 2 - .56), new THREE.MeshPhysicalMaterial({ ...GOLD, color: 0xffffff, map: laurel, side: DS, metalness: .5 }), [0, .985, 0]));
  b.add(mesh(new THREE.TorusGeometry(.245, .007, 5, 40, Math.PI * 2 - .56), gold, [0, 1.025, 0], null, [Math.PI / 2, 0, Math.PI / 2 + .28]));
  // mangas de raso con puño de oro
  for (const a of arms) { const { el } = a.userData;
    group(a).add(mesh(new THREE.CapsuleGeometry(.095, .2, 4, 12), satin, [0, -.15, 0]));
    const f = group(el); f.add(mesh(new THREE.CapsuleGeometry(.085, .14, 4, 12), satin, [0, -.11, 0]));
    f.add(mesh(new THREE.CylinderGeometry(.094, .094, .055, 22, 1, true), deep, [0, -.22, 0]));
    f.add(mesh(btnG, gold, [0, -.22, .095], [.014, .008, .014], [Math.PI / 2, 0, 0])); }

  // ---------- medalla de oro con cinta tricolor ----------
  const ribT = canvas(48, 8, (x) => { for (const [i, c] of [[0, '#1f4fb4'], [1, '#fbf7ee'], [2, '#d8232a']]) { x.fillStyle = c; x.fillRect(i * 16, 0, 16, 8); } });
  const ribM = new THREE.MeshStandardMaterial({ map: ribT, roughness: .45, side: DS });
  const BOT = new THREE.Vector2(0, .69);
  for (const s of [-1, 1]) {
    const TOP = new THREE.Vector2(s * .15, .96), d = BOT.clone().sub(TOP).normalize(), pr = new THREE.Vector2(-d.y, d.x), L = TOP.distanceTo(BOT), W = .058;
    const g = new THREE.PlaneGeometry(1, 1, 1, 14), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const px = p.getX(i), k = .5 - p.getY(i), x = TOP.x + d.x * L * k + pr.x * px * W, y = TOP.y + d.y * L * k + pr.y * px * W, q = onJ(x, y, .008); p.setXYZ(i, q.x, q.y, q.z); }
    g.computeVertexNormals(); b.add(mesh(g, ribM));
  }
  const medal = group(root, onJ(0, .69, .016).toArray());
  medal.add(mesh(new THREE.BoxGeometry(.075, .028, .018), gold, [0, 0, .004]));
  medal.add(mesh(new THREE.TorusGeometry(.017, .006, 5, 14), gold, [0, -.026, .008], null, [0, Math.PI / 2, 0]));
  const disc = new THREE.Group(); disc.position.set(0, -.13, .028); medal.add(disc);
  const medT = canvas(128, 128, (x, w) => {
    const g = x.createRadialGradient(52, 48, 4, 64, 64, 64); g.addColorStop(0, '#fff4c0'); g.addColorStop(.65, '#f2bf45'); g.addColorStop(1, '#b37a12');
    x.fillStyle = g; x.fillRect(0, 0, w, w); x.strokeStyle = '#8a5a0e'; x.fillStyle = '#8a5a0e'; x.lineWidth = 3;
    x.beginPath(); x.arc(64, 64, 54, 0, Math.PI * 2); x.stroke();
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const a = Math.PI / 2 + s * (.5 + i * .33), px = 64 + Math.cos(a) * 44, py = 64 + Math.sin(a) * 44;
      x.save(); x.translate(px, py); x.rotate(a + s * .9); x.beginPath(); x.ellipse(0, 0, 7, 3, 0, 0, Math.PI * 2); x.fill(); x.restore(); }
    x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 13 : 30; x.lineTo(64 + Math.cos(a) * r, 62 + Math.sin(a) * r); } x.closePath();
    x.fillStyle = '#fff0b0'; x.fill(); x.lineWidth = 3; x.stroke();
  });
  disc.add(mesh(new THREE.CylinderGeometry(.1, .1, .022, 40), gold, null, null, [Math.PI / 2, 0, 0]));
  disc.add(mesh(new THREE.CircleGeometry(.09, 40), new THREE.MeshPhysicalMaterial({ ...GOLD, color: 0xffffff, map: medT }), [0, 0, .0115]));
  const beadG = new THREE.SphereGeometry(1, 8, 6), beads = [];
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; beads.push(mesh(beadG, gold, [Math.cos(a) * .1, Math.sin(a) * .1, .004], .011)); }
  { const im = new THREE.InstancedMesh(beadG, gold, beads.length); im.frustumCulled = false; beads.forEach((o, i) => { o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); disc.add(im); }
  disc.add(mesh(new THREE.OctahedronGeometry(.016, 0), diamond, [0, .002, .02], [1, 1, .5]));
  const medGlint = new THREE.Sprite(glintM()); medGlint.scale.setScalar(.001); medGlint.position.set(.035, .04, .03); disc.add(medGlint);

  // ---------- destellos que orbitan alrededor de la cabeza ----------
  const orbit = group(root, [0, 1.42, .03]);
  const starG = new THREE.OctahedronGeometry(1, 0), sparks = [];
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = .6 + .05 * Math.sin(i * 2.3), y = -.08 + .5 * ((i * 3) % 7) / 6;
    const g = new THREE.Group(); g.position.set(Math.sin(a) * r, y, Math.cos(a) * r); orbit.add(g);
    const st = mesh(starG, i % 2 ? twinkle : gold, null, [.022, .034, .022]); g.add(st);
    const sp = new THREE.Sprite(glintM()); sp.scale.setScalar(.02); g.add(sp);
    sparks.push({ g, st, sp, y, ph: i * 1.9 }); }

  let shadowsOff = false;
  return { fur: { fur: 0xd9a21c, furD: 0xa86e0c, tan: 0xffe08a, ear: 0xffb84d },
    cap: false, antlers: false, apron: false, scarf: false,
    tick(t) {
      if (!shadowsOff) { shadowsOff = true; orbit.traverse(o => { o.castShadow = false; o.receiveShadow = false; }); }
      orbit.rotation.y = t * .35;
      for (const s of sparks) { const k = Math.pow(.5 + .5 * Math.sin(t * 2.3 + s.ph), 4);
        s.g.position.y = s.y + Math.sin(t * 1.3 + s.ph) * .03; s.st.rotation.y = t * 2 + s.ph;
        s.st.scale.set(.016 + .016 * k, .024 + .024 * k, .016 + .016 * k);
        s.sp.scale.setScalar(.02 + .1 * k); s.sp.material.opacity = .25 + .75 * k; s.sp.material.rotation = t * .5 + s.ph; }
      const m = Math.pow(Math.max(0, Math.sin(t * 1.1)), 12); medGlint.scale.setScalar(.001 + .12 * m); medGlint.material.opacity = m;
      gold.emissiveIntensity = goldDS.emissiveIntensity = 1 + .3 * Math.sin(t * 1.6);
      diamond.emissiveIntensity = .3 + .5 * Math.pow(Math.max(0, Math.sin(t * 2.1)), 8);
      medal.rotation.z = Math.sin(t * 1.3) * .08; medal.rotation.x = -.03 - .03 * Math.sin(t * .9);
    } };
}
