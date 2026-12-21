// Rockero de peña: jopo negro brillante con patillas, lentes oscuros, chaqueta de cuero con cuello parado y tachas,
// polera blanca con guitarra y rayo dibujados, y una guitarra roja colgando atrás con la correa cruzada por el pecho.
export function build(K) {
  const { THREE, mesh, felt, up, root, group, torsoR, arms, ball, taper, onBall } = K;
  const PI = Math.PI, DS = THREE.DoubleSide, V = (x, y, z) => new THREE.Vector3(x, y, z), ZA = V(0, 0, 1), YA = V(0, 1, 0);
  const tube = (pts, r, m, closed = false, rad = 6) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), pts.length * 6, r, rad, closed), m);
  const noShadow = o => { Object.defineProperty(o, 'castShadow', { get: () => false, set: () => { }, configurable: true }); return o; };
  const nrm = (a, y) => { const e = .02, dr = (torsoR(y + e) - torsoR(y - e)) / (2 * e); return V(Math.sin(a), -dr, Math.cos(a)).normalize(); };
  const stick = (par, o, a, y, d, spin = 0) => { const r = torsoR(y) + d; o.position.set(Math.sin(a) * r, y, Math.cos(a) * r); o.quaternion.setFromUnitVectors(ZA, nrm(a, y)); if (spin) o.rotateZ(spin); par.add(o); return o; };
  const bar = (p, q, r, m) => { const o = mesh(new THREE.CylinderGeometry(r, r, p.distanceTo(q), 6), m); o.position.copy(p).add(q).multiplyScalar(.5); o.quaternion.setFromUnitVectors(YA, q.clone().sub(p).normalize()); return o; };

  // materiales
  const cuero = new THREE.MeshPhysicalMaterial({ color: 0x1b1b20, roughness: .38, clearcoat: .6, clearcoatRoughness: .3, side: DS });
  const pelo = new THREE.MeshPhysicalMaterial({ color: 0x141216, roughness: .28, clearcoat: 1, clearcoatRoughness: .15, sheen: .4, sheenColor: new THREE.Color(0x4a4a66) });
  const plata = new THREE.MeshStandardMaterial({ color: 0xdfe3ea, metalness: .9, roughness: .22 });
  const lente = new THREE.MeshPhysicalMaterial({ color: 0x0b0d12, roughness: .06, metalness: .25, clearcoat: 1, clearcoatRoughness: .04 });
  const marco = new THREE.MeshPhysicalMaterial({ color: 0x101012, roughness: .25, clearcoat: 1 });
  const blanco = felt(0xfaf8f2, { sheen: .4, side: DS }), rojo = felt(0xd4202a), rojoDS = felt(0xd4202a, { side: DS });
  const lacaR = new THREE.MeshPhysicalMaterial({ color: 0xd4202a, roughness: .25, clearcoat: 1, clearcoatRoughness: .08 });
  const negroM = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: .5 }), madera = new THREE.MeshStandardMaterial({ color: 0x8a5228, roughness: .6 });
  // estampado de la polera: guitarra roja cruzada por un rayo amarillo, con estrellitas (dibujo propio)
  const print = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.lineJoin = 'round'; x.lineCap = 'round';
    x.save(); x.translate(128, 112); x.rotate(-.5);
    x.fillStyle = '#d4202a'; x.strokeStyle = '#141414'; x.lineWidth = 6;
    x.beginPath(); x.arc(0, 34, 34, 0, PI * 2); x.moveTo(26, 0); x.arc(0, 0, 26, 0, PI * 2); x.fill(); x.stroke();
    x.beginPath(); x.arc(0, 34, 34, 0, PI * 2); x.fill(); x.beginPath(); x.arc(0, 0, 26, 0, PI * 2); x.fill();
    x.fillStyle = '#141414'; x.beginPath(); x.arc(0, 20, 9, 0, PI * 2); x.fill();
    x.fillStyle = '#8a5228'; x.fillRect(-6, -92, 12, 84); x.strokeRect(-6, -92, 12, 84);
    x.fillStyle = '#141414'; x.fillRect(-11, -112, 22, 24); x.fillRect(-12, 44, 24, 7);
    x.restore();
    x.fillStyle = '#ffd23a'; x.strokeStyle = '#141414'; x.lineWidth = 5;
    x.beginPath(); [[150, 40], [104, 120], [132, 120], [96, 196], [168, 104], [138, 104], [170, 40]].forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fill(); x.stroke();
    const st = (cx, cy, r) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, rr = i % 2 ? r * .45 : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); x.fill(); x.stroke(); };
    x.lineWidth = 3; st(78, 70, 13); st(186, 160, 11); st(70, 176, 8);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();

  // ---------- jopo: casquete de pelo atrás y arriba + gran ola hacia adelante que se enrosca ----------
  const hair = group(up), quiff = new THREE.Group(); hair.add(quiff);
  hair.add(mesh(new THREE.SphereGeometry(.44, 28, 12, 0, PI * 2, 0, 1.05), pelo, null, null, [-.5, 0, 0]));
  quiff.add(mesh(ball, pelo, [0, .45, .08], [.23, .15, .26], [-.3, 0, 0]));
  for (const [x, dy, r0] of [[-.11, 0, .1], [0, .035, .11], [.11, 0, .1]]) {
    const cu = new THREE.CatmullRomCurve3([V(x * .8, .38, -.22), V(x, .52 + dy, -.05), V(x, .6 + dy, .14), V(x * 1.05, .62 + dy, .3), V(x, .56 + dy, .4), V(x * .9, .49 + dy, .37)]);
    quiff.add(mesh(taper(cu, 26, r0, .025, 12), pelo));
  }
  for (const s of [-1, 1]) onBall(hair, s * .37, .04, 0, mesh(ball, pelo, null, [.045, .11, .022]));   // patillas

  // ---------- lentes oscuros: dos lentes redondeados con marco, puente y patas hacia las orejas ----------
  const gl = group(up), lensG = new THREE.CylinderGeometry(.13, .13, .03, 28), rimG = new THREE.TorusGeometry(.13, .014, 8, 32);
  const shineM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5, depthWrite: false });
  const shines = [];
  for (const s of [-1, 1]) {
    const L = new THREE.Group(); L.position.set(s * .21, .13, .483); L.rotation.y = s * .28; gl.add(L);
    L.add(mesh(lensG, lente, null, [1.12, 1, .82], [PI / 2, 0, 0]));
    L.add(mesh(rimG, marco, null, [1.12, .82, 1]));
    const sh = noShadow(mesh(new THREE.BoxGeometry(.02, .16, .002), shineM, [-.04, .02, .017], null, [0, 0, .7])); L.add(sh); shines.push(sh);
    gl.add(bar(V(s * .35, .15, .44), V(s * .41, .16, .05), .011, marco));
  }
  gl.add(bar(V(-.075, .16, .52), V(.075, .16, .52), .012, marco));

  // ---------- polera blanca con estampado ----------
  const b = group(root);
  { const pr = []; for (let y = .18; y <= 1.0; y += .04) pr.push(new THREE.Vector2(torsoR(y) + .02, y)); b.add(mesh(new THREE.LatheGeometry(pr, 32), blanco)); }
  { const pr = []; for (let y = .45; y <= .925; y += .025) pr.push(new THREE.Vector2(torsoR(y) + .025, y));
    b.add(mesh(new THREE.LatheGeometry(pr, 20, -.6, 1.2), new THREE.MeshStandardMaterial({ map: print, alphaTest: .3, roughness: .9, side: DS }))); }

  // ---------- chaqueta de cuero corta, abierta, con cierre, solapas, cuello parado y tachas ----------
  const G = .5, Y0 = .34, Y1 = 1.0, D = .045;
  { const pr = []; for (let i = 0; i <= 18; i++) { const y = Y0 + (Y1 - Y0) * i / 18; pr.push(new THREE.Vector2(torsoR(y) + D, y)); }
    b.add(mesh(new THREE.LatheGeometry(pr, 40, G, 2 * PI - 2 * G), cuero)); }
  { const pr = [new THREE.Vector2(torsoR(Y0) + D + .012, Y0 - .02), new THREE.Vector2(torsoR(Y0) + D + .012, Y0 + .05)];   // pretina
    b.add(mesh(new THREE.LatheGeometry(pr, 40, G, 2 * PI - 2 * G), cuero)); }
  { const pts = []; for (let y = Y0; y <= .9; y += .06) { const r = torsoR(y) + D + .008; pts.push(V(Math.sin(G) * r, y, Math.cos(G) * r)); } b.add(tube(pts, .008, plata)); }   // cierre
  stick(b, mesh(new THREE.BoxGeometry(.022, .045, .008), plata), G + .02, .56, D + .016);
  const studG = new THREE.ConeGeometry(.016, .022, 4); studG.rotateX(PI / 2);   // tacha piramidal que apunta hacia +z
  for (const s of [-1, 1]) {
    const lap = stick(b, mesh(new THREE.BoxGeometry(.13, .26, .016), cuero), s * .62, .82, D + .016, -s * .32);
    for (const y of [-.07, 0, .07]) lap.add(mesh(studG, plata, [s * .02, y, .012]));
  }
  // cuello parado atrás y a los costados
  b.add(mesh(new THREE.CylinderGeometry(.42, .27, .2, 30, 1, true, .9, 2 * PI - 1.8), cuero, [0, 1.04, 0]));
  for (const a of [1.5, 2.4, PI, 2 * PI - 2.4, 2 * PI - 1.5]) { const o = mesh(studG, plata); o.position.set(Math.sin(a) * .40, 1.1, Math.cos(a) * .40); o.quaternion.setFromUnitVectors(ZA, V(Math.sin(a), .6, Math.cos(a)).normalize()); b.add(o); }
  // mangas de cuero, tachas en los hombros y argolla de cierre en el puño
  const capU = new THREE.CapsuleGeometry(.1, .2, 4, 12), capF = new THREE.CapsuleGeometry(.09, .16, 4, 12), cuffG = new THREE.TorusGeometry(.092, .012, 6, 20);
  arms.forEach(a => { const { s, el } = a.userData, ga = group(a);
    ga.add(mesh(capU, cuero, [0, -.15, 0]));
    for (const zo of [-.6, -.2, .2, .6]) for (const xo of [0, s * .55]) { const n = V(xo, 1, zo).normalize(), o = mesh(studG, plata); o.position.set(0, -.05, 0).addScaledVector(n, .1); o.quaternion.setFromUnitVectors(ZA, n); ga.add(o); }
    const ge = group(el); ge.add(mesh(capF, cuero, [0, -.12, 0])); ge.add(mesh(cuffG, plata, [0, -.22, 0], null, [PI / 2, 0, 0])); });

  // ---------- guitarra atrás (mango asomando sobre el hombro de la cámara) y correa cruzada ----------
  const gt = group(root, [.12, .42, -.53], [0, 0, -.36]);
  gt.add(mesh(ball, lacaR, [0, 0, 0], [.2, .17, .06]));
  gt.add(mesh(ball, lacaR, [0, .2, 0], [.15, .13, .06]));
  gt.add(mesh(ball, negroM, [.06, -.04, -.052], [.08, .07, .012]));
  gt.add(mesh(new THREE.CylinderGeometry(.03, .03, .01, 16), negroM, [0, .12, -.058], null, [PI / 2, 0, 0]));
  gt.add(mesh(new THREE.BoxGeometry(.08, .025, .015), negroM, [0, -.08, -.06]));
  gt.add(mesh(new THREE.BoxGeometry(.05, .62, .03), madera, [0, .6, -.01]));
  gt.add(mesh(new THREE.BoxGeometry(.085, .16, .03), negroM, [0, .98, -.01]));
  for (const s of [-1, 1]) for (const y of [.94, 1.0]) gt.add(mesh(new THREE.CylinderGeometry(.009, .009, .03, 6), plata, [s * .055, y, -.01], null, [0, 0, PI / 2]));
  // correa: cinta plana que sube del cuerpo de la guitarra, cruza el pecho en diagonal y pasa sobre el hombro
  { const path = [[-2.8, .36], [-2.2, .36], [-1.4, .4], [-.7, .5], [0, .67], [.6, .86], [1.2, .99], [1.9, .97], [2.55, .84]];
    const pts = path.map(([a, y]) => { const r = torsoR(y) + .078; return V(Math.sin(a) * r, y, Math.cos(a) * r); });
    const cu = new THREE.CatmullRomCurve3(pts), N = 70, W = .032, pos = [], idx = [];
    for (let i = 0; i <= N; i++) { const p = cu.getPointAt(i / N), T = cu.getTangentAt(i / N), n = nrm(Math.atan2(p.x, p.z), Math.min(1.08, p.y)), bn = T.clone().cross(n).normalize();
      pos.push(p.x + bn.x * W, p.y + bn.y * W, p.z + bn.z * W, p.x - bn.x * W, p.y - bn.y * W, p.z - bn.z * W);
      if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    b.add(mesh(g, rojoDS));
    stick(b, mesh(new THREE.CylinderGeometry(.028, .028, .012, 16).rotateX(PI / 2), plata), -.22, .63, .088);   // remache
  }

  return {
    cap: false, antlers: false, apron: false, scarf: false,
    tick(t, dt, s) {
      // destello que cruza los lentes de vez en cuando
      const k = (t * .25) % 1, g = k < .2 ? k / .2 : -1;
      shines.forEach((m, i) => { m.visible = g >= 0; if (g >= 0) { m.position.x = -.14 + .28 * g + i * .01; } });
      shineM.opacity = g >= 0 ? .55 * Math.sin(g * PI) : 0;
      // el jopo rebota un poquito y se echa atrás al hablar
      quiff.rotation.x = .025 * Math.sin(t * 2.3) - (s?.mouth || 0) * .05;
      quiff.position.y = .006 * Math.sin(t * 4.1);
      gt.rotation.z = -.36 + .02 * Math.sin(t * 1.4);
    },
  };
}
