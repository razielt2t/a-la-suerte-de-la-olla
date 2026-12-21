// Pijama de dinosaurio: capucha verde con ojos de peluche arriba y dientes blanditos en el borde,
// una fila de púas naranjas que baja por la capucha, la espalda y la cola; barriga crema acolchada,
// mangas con garritas y una cola gorda que se menea. La cara del pudú queda enmarcada por la capucha.
export function build(K) {
  const { THREE, mesh, felt, up, root, group, torsoR, arms, ball, M } = K;
  const tex = (w, h, draw, rep) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t;
  };
  const shell = (y0, y1, d, seg, ph0 = 0, phL = Math.PI * 2, n = 16) => {
    const p = []; for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n;   /* de abajo hacia arriba: así las caras miran hacia afuera */ p.push(new THREE.Vector2(torsoR(y) + d, y)); }
    return new THREE.LatheGeometry(p, seg, ph0, phL);
  };
  const Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const aim = (o, dir, from = Y) => { o.quaternion.setFromUnitVectors(from, dir.clone().normalize()); return o; };

  // ---------- materiales ----------
  const green = felt(0x5cb547), greenDS = felt(0x5cb547, { side: THREE.DoubleSide });
  const orange = felt(0xf38a22), cream = felt(0xf6e8c3);
  const bellyTex = tex(8, 64, (x, w, h) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(190,150,90,.55)'; for (let y = 9; y < h - 4; y += 9) x.fillRect(0, y, w, 2); });
  const belly = felt(0xf6e8c3, { map: bellyTex });

  // ---------- capucha ----------
  // esfera con un hoyo redondo adelante (la cara) y una ranura abajo (el cuello): el polo de la esfera mira a +z
  const HC = V(0, .03, -.02), HRd = .47, OPEN = 1.0, SLOT = 1.05;
  const hood = group(up);
  const hg = new THREE.SphereGeometry(HRd, 30, 16, Math.PI / 2 + SLOT, Math.PI * 2 - 2 * SLOT, OPEN, Math.PI - OPEN); hg.rotateX(Math.PI / 2);
  hood.add(mesh(hg, greenDS, HC.toArray()));
  // borde acolchado de la cara (sin el tramo de abajo, que cae en la ranura)
  const rimR = HRd * Math.sin(OPEN), rimZ = HC.z + HRd * Math.cos(OPEN), arc = Math.PI * 2 - 2 * (SLOT + .06);
  hood.add(mesh(new THREE.TorusGeometry(rimR, .042, 8, 40, arc), green, [0, HC.y, rimZ], null, [0, 0, -Math.PI / 2 + SLOT + .06]));
  for (const s of [-1, 1]) { const a = -Math.PI / 2 + s * (SLOT + .06); hood.add(mesh(ball, green, [Math.cos(a) * rimR, HC.y + Math.sin(a) * rimR, rimZ], .043)); }
  // dientes blanditos en la mitad de arriba del borde
  const toothG = new THREE.ConeGeometry(.026, .055, 6);
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (.2 + .6 * i / 6), d = V(-Math.cos(a), -Math.sin(a), .15).normalize();
    const t = mesh(toothG, M.white, [Math.cos(a) * (rimR - .03), HC.y + Math.sin(a) * (rimR - .03), rimZ + .01]);
    t.position.addScaledVector(d, .02); aim(t, d); hood.add(t);
  }
  // ojos de peluche arriba de la capucha (miran adelante, párpado verde arriba)
  const dEyes = [];
  for (const s of [-1, 1]) {
    const n = V(s * .3, .93, .2).normalize(), e = new THREE.Group();
    e.position.copy(HC).addScaledVector(n, HRd + .02); aim(e, V(s * .25, .5, .83), Z); hood.add(e);
    e.add(mesh(ball, M.eye, null, [.085, .085, .07]));
    const p = new THREE.Group(); e.add(p); dEyes.push(p);
    p.add(mesh(ball, M.pupil, [0, -.008, .062], [.042, .046, .014]));
    p.add(mesh(ball, M.shine, [-.015, .01, .074], .011));
    e.add(mesh(K.hemi, green, null, [.093, .093, .08], [-.55, 0, 0]));              // párpado
  }
  // púas de la capucha: de la frente (detrás de los ojos) a la nuca
  const spikeG = new THREE.ConeGeometry(.07, .15, 8);
  const hoodSp = [[1.42, .8], [1.78, .95], [2.14, 1], [2.5, .95], [2.86, .85], [3.18, .72]];
  for (const [u, k] of hoodSp) { const d = V(0, Math.sin(u), Math.cos(u)); const sp = mesh(spikeG, orange, null, [.42 * k, k, k]);
    sp.position.copy(HC).addScaledVector(d, HRd + .045 * k); aim(sp, d); hood.add(sp); }

  // ---------- pijama ----------
  const b = group(root);
  b.add(mesh(shell(-.3, .99, .03, 30), green));
  b.add(mesh(new THREE.TorusGeometry(.235, .055, 8, 28), green, [0, 1.0, 0], null, [Math.PI / 2, 0, 0]));   // cuello abullonado
  b.add(mesh(ball, belly, [0, .52, .335], [.27, .34, .12]));                                                // guata crema con pliegues
  for (const [y, k] of [[.94, .7], [.8, .85], [.65, .85], [.5, .8]]) {                                       // púas por la espalda
    const r = torsoR(y) + .03, sp = mesh(spikeG, orange, [0, y, -r - .05 * k], [.42 * k, k, k], [-Math.PI / 2 + .35, 0, 0]); b.add(sp);
  }
  // botones de broche en el pecho (encima de la guata)
  for (const y of [.8, .68]) b.add(mesh(ball, orange, [0, y, torsoR(y) + .045], [.022, .022, .012]));

  // ---------- cola ----------
  const tail = group(root, [0, .42, -.36]);
  const tc = new THREE.CatmullRomCurve3([V(0, .02, .1), V(0, -.05, -.15), V(0, -.04, -.38), V(0, .06, -.55), V(0, .21, -.63)]);
  const TR0 = .15, TR1 = .035;
  tail.add(mesh(K.taper(tc, 24, TR0, TR1, 12), green));
  tail.add(mesh(ball, green, tc.getPointAt(1).toArray(), TR1));
  for (const f of [.3, .46, .62, .77, .9]) {
    const p = tc.getPointAt(f), T = tc.getTangentAt(f), N = Y.clone().addScaledVector(T, -T.y).normalize(), r = TR0 + (TR1 - TR0) * f, k = 1 - f * .55;
    const sp = mesh(spikeG, orange, null, [.42 * k, k, k]); sp.position.copy(p).addScaledVector(N, r + .04 * k); aim(sp, N.clone().addScaledVector(T, -.25)); tail.add(sp);
  }
  // panza de la cola, crema
  { const p = tc.getPointAt(.45), T = tc.getTangentAt(.45), N = Y.clone().addScaledVector(T, -T.y).normalize();
    const u = mesh(ball, cream, null, [.085, .17, .045]); u.position.copy(p).addScaledVector(N, -.07); aim(u, T); tail.add(u); }

  // ---------- mangas con garritas ----------
  const slvU = new THREE.CapsuleGeometry(.1, .2, 4, 12), slvL = new THREE.CapsuleGeometry(.092, .14, 4, 12);
  const cuffG = new THREE.TorusGeometry(.093, .022, 6, 16), clawG = new THREE.ConeGeometry(.019, .05, 6);
  for (const a of arms) {
    group(a).add(mesh(slvU, green, [0, -.14, 0]));
    const e = group(a.userData.el); e.add(mesh(slvL, green, [0, -.11, 0]));
    e.add(mesh(cuffG, green, [0, -.2, 0], null, [Math.PI / 2, 0, 0]));
    const h = group(a.userData.hand);
    for (const dx of [-.045, 0, .045]) h.add(mesh(clawG, cream, [dx, -.14, .035], null, [Math.PI - .5, 0, 0]));
  }

  return {
    cap: false, ears: false, antlers: false, apron: false, scarf: false,
    tick(t, dt, s) {
      const nerv = s && (s.mood === 'nervous' || s.mood === 'desperate'), sp = nerv ? 7 : 2.6;
      tail.rotation.set(Math.sin(t * 1.3) * .05, Math.sin(t * sp) * .38, Math.sin(t * sp + .8) * .06);
      const lk = s ? Math.max(-1, Math.min(1, s.look || 0)) : 0;
      dEyes.forEach(p => { p.position.x = lk * .02; p.position.y = Math.sin(t * .9) * .004; });
    },
  };
}
