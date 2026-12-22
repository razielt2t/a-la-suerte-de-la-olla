// Súper Pudú: capa roja que flamea por la espalda, antifaz azul con amarras, escudo amarillo con la P en el pecho,
// traje azul, cinturón amarillo con hebilla, guantes y puños rojos de bota en los antebrazos.
export function build(K) {
  const { THREE, mesh, felt, up, root, arms, group, torsoR, ball, M } = K;
  const DS = THREE.DoubleSide;
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  // parte triángulos largos para poder doblar una figura plana sobre una superficie curva sin que se hunda
  const subdivide = (g, max) => {
    g = g.index ? g.toNonIndexed() : g;
    const P = g.attributes.position.array, U = g.attributes.uv ? g.attributes.uv.array : null;
    let tris = [];
    for (let i = 0; i < P.length / 9; i++) tris.push([0, 1, 2].map(k => ({ p: [P[i * 9 + k * 3], P[i * 9 + k * 3 + 1], P[i * 9 + k * 3 + 2]], u: U ? [U[i * 6 + k * 2], U[i * 6 + k * 2 + 1]] : [0, 0] })));
    const mid = (a, b) => ({ p: a.p.map((v, i) => (v + b.p[i]) / 2), u: a.u.map((v, i) => (v + b.u[i]) / 2) });
    const d2 = (a, b) => (a.p[0] - b.p[0]) ** 2 + (a.p[1] - b.p[1]) ** 2;
    for (let guard = 0; guard < 12; guard++) {
      const out = []; let split = false;
      for (const [a, b, c] of tris) {
        const e = [d2(a, b), d2(b, c), d2(c, a)], m = Math.max(...e);
        if (m <= max * max) { out.push([a, b, c]); continue; }
        split = true;
        if (e[0] === m) { const n = mid(a, b); out.push([a, n, c], [n, b, c]); }
        else if (e[1] === m) { const n = mid(b, c); out.push([a, b, n], [a, n, c]); }
        else { const n = mid(c, a); out.push([a, b, n], [n, b, c]); }
      }
      tris = out; if (!split) break;
    }
    const pos = new Float32Array(tris.length * 9), uv = new Float32Array(tris.length * 6);
    tris.forEach((t, i) => t.forEach((v, k) => { pos.set(v.p, i * 9 + k * 3); uv.set(v.u, i * 6 + k * 2); }));
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(pos, 3)); o.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return o;
  };
  const _Y = new THREE.Vector3(0, 1, 0);
  const facing = (o, n) => { o.quaternion.setFromUnitVectors(_Y, n.clone().normalize()); return o; };   // el eje y de o mira hacia n

  // ---------- materiales ----------
  const azul = felt(0x2c5fd0), azulO = felt(0x1a2a6e, { side: DS }), rojo = felt(0xd52232), amarillo = felt(0xffc21a);
  const capeTex = canvas(4, 128, (x, w, h) => {
    x.fillStyle = '#d52232'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#ffc21a'; x.fillRect(0, h - 11, w, 5);          // ribete amarillo cerca del borde de abajo
    x.fillStyle = '#a8121f'; x.fillRect(0, h - 5, w, 5);
  });
  const capaFuera = felt(0xffffff, { map: capeTex }), capaDentro = felt(0x9a1220, { side: THREE.BackSide });
  const metal = new THREE.MeshPhysicalMaterial({ color: 0xffc83a, metalness: .55, roughness: .28, clearcoat: 1, clearcoatRoughness: .12, emissive: 0x3a2600 });

  // ---------- traje azul (manga de tela un poco más ancha que el torso) ----------
  const b = group(root);
  const prof = []; for (let y = .05; y <= 1.061; y += .05) prof.push(new THREE.Vector2(torsoR(y) + .015, y));
  b.add(mesh(new THREE.LatheGeometry(prof, 36), azul));

  // cinturón amarillo con hebilla de metal y una P chiquita roja
  const by = .4, br = torsoR(by) + .028;
  b.add(mesh(new THREE.CylinderGeometry(br, br, .075, 44, 1, true), amarillo, [0, by, 0]));
  for (const dy of [-.037, .037]) b.add(mesh(new THREE.TorusGeometry(br, .007, 5, 44), metal, [0, by + dy, 0], null, [Math.PI / 2, 0, 0]));
  b.add(mesh(new THREE.BoxGeometry(.15, .1, .026), metal, [0, by, br + .006]));
  b.add(mesh(new THREE.BoxGeometry(.1, .056, .012), rojo, [0, by, br + .022]));
  const hp = new THREE.Group(); b.add(hp); hp.add(mesh(new THREE.BoxGeometry(.014, .04, .008), amarillo, [-.016, by, br + .03]));       // la P de la hebilla
  hp.add(mesh(new THREE.TorusGeometry(.012, .005, 4, 12, Math.PI * 1.2), amarillo, [-.008, by + .008, br + .03], null, [0, 0, -Math.PI * .6]));

  // ---------- escudo del pecho: amarillo con borde rojo y una P grande (doblado sobre el pecho) ----------
  const shield = s => { const sh = new THREE.Shape();
    sh.moveTo(-.13 * s, .12 * s); sh.quadraticCurveTo(0, .165 * s, .13 * s, .12 * s); sh.lineTo(.135 * s, .03 * s);
    sh.quadraticCurveTo(.125 * s, -.08 * s, 0, -.155 * s); sh.quadraticCurveTo(-.125 * s, -.08 * s, -.135 * s, .03 * s); sh.closePath(); return sh; };
  const SPAN = .4, uvOf = g => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / SPAN + .5, p.getY(i) / SPAN + .5); };
  const emblem = L => canvas(256, 256, (x, w) => {
    const k = w / SPAN, X = v => (v / SPAN + .5) * w, Y = v => (.5 - v / SPAN) * w;
    x.fillStyle = '#ffc21a'; x.fillRect(0, 0, w, w);
    const path = s => { x.beginPath(); x.moveTo(X(-.13 * s), Y(.12 * s)); x.quadraticCurveTo(X(0), Y(.165 * s), X(.13 * s), Y(.12 * s)); x.lineTo(X(.135 * s), Y(.03 * s));
      x.quadraticCurveTo(X(.125 * s), Y(-.08 * s), X(0), Y(-.155 * s)); x.quadraticCurveTo(X(-.125 * s), Y(-.08 * s), X(-.135 * s), Y(.03 * s)); x.closePath(); };
    path(.86); x.strokeStyle = '#d52232'; x.lineWidth = .012 * k; x.stroke();
    path(.97); x.strokeStyle = '#fff3a8'; x.lineWidth = .006 * k; x.stroke();                   // brillo del canto
    x.font = `900 ${.2 * k}px "Arial Black", Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineJoin = 'round'; x.strokeStyle = '#7a0c14'; x.lineWidth = .022 * k; x.strokeText(L, X(.008), Y(.0));
    x.fillStyle = '#d52232'; x.fillText(L, X(.008), Y(.0));
    x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(X(-.06), Y(.085), .035 * k, .014 * k, -.3, 0, Math.PI * 2); x.fill();
  });
  const EM = {}, emblemTex = EM.P = emblem('P');   // la letra del personaje que lo usa
  const bendChest = (g, cy, out) => { const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = cy + p.getY(i), r = torsoR(y) + .015 + out; p.setXYZ(i, x, y, Math.sqrt(Math.max(0, r * r - x * x))); }
    p.needsUpdate = true; g.computeVertexNormals(); return g; };
  const CY = .72;
  const gBack = new THREE.ShapeGeometry(shield(1.14), 10); uvOf(gBack);
  b.add(mesh(bendChest(subdivide(gBack, .03), CY, .006), rojo));
  const gFront = new THREE.ShapeGeometry(shield(1), 10); uvOf(gFront);
  const crest = felt(0xffffff, { map: emblemTex, sheen: .5 }); b.add(mesh(bendChest(subdivide(gFront, .03), CY, .013), crest));

  // ---------- capa: plano subdividido que rodea la espalda; se deforma en tick ----------
  const NU = 14, NV = 18, Y0 = 1.03, Y1 = .1;
  const capeG = new THREE.PlaneGeometry(1, 1, NU, NV);
  const capeP = capeG.attributes.position;
  const phiAt = v => v < .25 ? 1.0 + .7 * Math.pow(1 - v / .25, 2) : 1.0 + .22 * (v - .25) / .75;   // envuelve los hombros arriba
  let gust = 1;
  const shapeCape = t => {
    for (let k = 0; k < capeP.count; k++) {
      const ix = k % (NU + 1), iy = Math.floor(k / (NU + 1)), u = ix / NU * 2 - 1, v = iy / NV;
      const wave = Math.pow(v, 1.4) * gust * (.05 + .035 * Math.sin(t * 2.1 - v * 4.5 + u * 1.2) + .02 * Math.sin(t * 3.7 + u * 3.1 - v * 6));
      const y = Y0 - (Y0 - Y1) * v + v * v * .035 * gust * (1 + Math.sin(t * 2.1 - 4.5 + u));
      const R = Math.max(torsoR(Math.min(y, 1.05)), .24) + .035 + .1 * v * v + wave;
      const th = Math.PI + u * phiAt(v) * (1 + .03 * v * Math.sin(t * 1.7 + u * 2));
      capeP.setXYZ(k, R * Math.sin(th), y, R * Math.cos(th));
    }
    capeP.needsUpdate = true; capeG.computeVertexNormals(); capeG.computeBoundingSphere();
  };
  shapeCape(0);
  const capa = group(root);
  capa.add(mesh(capeG, capaFuera)); capa.add(mesh(capeG, capaDentro));
  // cuello de la capa (tubo rojo que pasa por atrás) y dos broches dorados adelante
  const cr = .27, cy = 1.0, ca = 1.05;
  const cpts = []; for (let i = 0; i <= 16; i++) { const a = ca + (Math.PI * 2 - 2 * ca) * i / 16; cpts.push(new THREE.Vector3(cr * Math.sin(a), cy + .015 * Math.cos(a), cr * Math.cos(a))); }
  capa.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cpts), 40, .03, 8, false), rojo));
  for (const s of [-1, 1]) { const n = new THREE.Vector3(s * Math.sin(ca), .25, Math.cos(ca)), p = new THREE.Vector3(s * cr * Math.sin(ca), cy + .01, cr * Math.cos(ca));
    capa.add(facing(mesh(new THREE.CylinderGeometry(.048, .048, .022, 22), metal, p.toArray()), n));
    capa.add(facing(mesh(new THREE.SphereGeometry(.026, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), rojo, p.clone().addScaledVector(n.normalize(), .01).toArray()), n)); }

  // ---------- antifaz azul con hoyos para los ojos, doblado sobre la cara ----------
  const RM = .436, mk = new THREE.Shape();
  const half = [[0, .06], [.05, .005], [.12, -.04], [.22, -.05], [.3, -.01], [.35, .08], [.37, .21], [.31, .27], [.22, .305], [.13, .315], [.05, .27], [0, .25]];
  mk.moveTo(...half[0]); for (const p of half.slice(1)) mk.lineTo(...p); for (const p of half.slice(1, -1).reverse()) mk.lineTo(-p[0], p[1]); mk.closePath();
  for (const s of [-1, 1]) { const h = new THREE.Path(); h.absarc(s * .16, .13, .15, 0, Math.PI * 2, s < 0); mk.holes.push(h); }
  const maskG = subdivide(new THREE.ExtrudeGeometry(mk, { depth: .014, bevelEnabled: false, curveSegments: 20 }), .025);
  { const p = maskG.attributes.position, n = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z0 = Math.sqrt(Math.max(0, RM * RM - x * x - y * y));
      n.set(x, y, z0).normalize(); p.setXYZ(i, n.x * (RM + p.getZ(i)), n.y * (RM + p.getZ(i)), n.z * (RM + p.getZ(i))); }
    p.needsUpdate = true; maskG.computeVertexNormals(); }
  const cara = group(up);
  cara.add(mesh(maskG, azulO));
  // amarra por detrás de la cabeza y nudo con dos puntas que flamean
  const ty = .21, tr = Math.sqrt(.445 * .445 - ty * ty), ta = 1.28, tp = [];
  for (let i = 0; i <= 14; i++) { const a = ta + (Math.PI * 2 - 2 * ta) * i / 14; tp.push(new THREE.Vector3(tr * Math.sin(a), ty, tr * Math.cos(a))); }
  cara.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tp), 28, .012, 6, false), azulO));
  cara.add(mesh(ball, azulO, [0, ty, -tr - .01], [.035, .03, .025]));
  const tails = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * .015, ty - .01, -tr - .02); cara.add(g);
    g.add(mesh(new THREE.BoxGeometry(.04, .15, .008), azulO, [0, -.075, 0])); g.userData.s = s; return g; });

  // ---------- brazos: mangas azules, puños rojos de bota con ribete y guantes rojos ----------
  const cuffG = new THREE.CylinderGeometry(.09, .12, .11, 22, 1, true), lipG = new THREE.TorusGeometry(.119, .011, 6, 22);
  for (const a of arms) { const { s, el, hand } = a.userData;
    group(a).add(mesh(new THREE.CapsuleGeometry(.093, .2, 4, 12), azul, [0, -.15, 0]));
    const f = group(el);
    f.add(mesh(new THREE.CapsuleGeometry(.083, .14, 4, 12), azul, [0, -.11, 0]));
    f.add(mesh(cuffG, felt(0xd52232, { side: DS }), [0, -.225, 0]));
    f.add(mesh(lipG, amarillo, [0, -.28, 0], null, [Math.PI / 2, 0, 0]));
    const h = group(hand);
    h.add(mesh(ball, rojo, [0, -.04, 0], [.106, .116, .091]));
    h.add(mesh(ball, rojo, [-s * .085, 0, .03], [.05, .07, .05], [0, 0, s * .5])); }

  return { cap: false, apron: false, scarf: false,
    tick(t, dt, st) {
      { const L = K.P.L || 'P'; hp.visible = L === 'P'; crest.map = EM[L] ||= emblem(L); }
      const want = st && (st.mood === 'cheer' || st.mood === 'laugh') ? 1.7 : st && st.mood === 'desperate' ? 1.3 : 1;
      gust += (want - gust) * Math.min(1, (dt || 0) * 2);
      shapeCape(t);
      tails.forEach((g, i) => { g.rotation.x = .35 + .25 * Math.sin(t * 3.1 + i * 1.3) * gust; g.rotation.z = g.userData.s * (.25 + .12 * Math.sin(t * 2.3 + i)); });
    } };
}
