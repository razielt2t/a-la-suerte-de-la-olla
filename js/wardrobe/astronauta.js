// Astronauta de Atacama: traje blanco acolchado con anillo de cuello, casco de burbuja de vidrio (orejitas dentro),
// panel de control en el pecho con luces que parpadean, parches de misión (desierto y estrella), guantes y mochila con tanques y antena.
export function build(K) {
  const { THREE, mesh, felt, up, root, group, torsoR, arms, ball, hemi, M } = K;
  const PI = Math.PI, DS = THREE.DoubleSide, V = (x, y, z) => new THREE.Vector3(x, y, z), ZA = V(0, 0, 1);
  const tube = (pts, r, m, closed = false, rad = 8) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), pts.length * 8, r, rad, closed), m);
  const noShadow = o => { Object.defineProperty(o, 'castShadow', { get: () => false, set: () => { }, configurable: true }); return o; };
  const stick = (par, o, a, y, d, spin = 0) => { const e = .02, r = torsoR(y) + d, dr = (torsoR(y + e) - torsoR(y - e)) / (2 * e);
    o.position.set(Math.sin(a) * r, y, Math.cos(a) * r); o.quaternion.setFromUnitVectors(ZA, V(Math.sin(a), -dr, Math.cos(a)).normalize()); if (spin) o.rotateZ(spin); par.add(o); return o; };

  // materiales
  const tela = felt(0xf3f2ec, { sheen: .6 }), telaDS = felt(0xf3f2ec, { sheen: .6, side: DS });
  const orej = [];   // orejitas dentro del casco (el pingüino no tiene)
  const gris = new THREE.MeshPhysicalMaterial({ color: 0xc4c9d2, metalness: .55, roughness: .32, clearcoat: .5 });
  const grisO = new THREE.MeshStandardMaterial({ color: 0x5a606a, metalness: .3, roughness: .5 });
  const naranjo = felt(0xf07a28);
  const plast = new THREE.MeshStandardMaterial({ color: 0xe4e7ec, roughness: .45 });
  const pantalla = new THREE.MeshStandardMaterial({ color: 0x0d2a36, emissive: 0x1a8aa0, emissiveIntensity: .45, roughness: .3 });
  const luz = c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: .2, roughness: .3 });
  // parche de misión: cielo de noche con una estrella grande, dunas del desierto y ribete (dibujo propio)
  const patchTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#16205a'); g.addColorStop(.6, '#3a3a8a'); g.addColorStop(1, '#e07a3a');
    x.fillStyle = g; x.beginPath(); x.arc(64, 64, 62, 0, PI * 2); x.fill();
    x.fillStyle = '#fff6c8'; x.beginPath(); for (let i = 0; i < 8; i++) { const a = -PI / 2 + i * PI / 4, r = i % 2 ? 6 : 20; x.lineTo(78 + Math.cos(a) * r, 38 + Math.sin(a) * r); } x.closePath(); x.fill();
    for (const [sx, sy] of [[34, 30], [50, 52], [100, 60], [26, 58], [62, 20]]) x.fillRect(sx, sy, 3, 3);
    x.fillStyle = '#c8602a'; x.beginPath(); x.moveTo(0, 96); x.quadraticCurveTo(40, 70, 72, 90); x.quadraticCurveTo(100, 76, 128, 88); x.lineTo(128, 128); x.lineTo(0, 128); x.fill();
    x.fillStyle = '#f0a050'; x.beginPath(); x.moveTo(0, 112); x.quadraticCurveTo(50, 92, 90, 108); x.quadraticCurveTo(110, 100, 128, 106); x.lineTo(128, 128); x.lineTo(0, 128); x.fill();
    x.globalCompositeOperation = 'destination-in'; x.beginPath(); x.arc(64, 64, 62, 0, PI * 2); x.fill(); x.globalCompositeOperation = 'source-over';
    x.strokeStyle = '#f07a28'; x.lineWidth = 8; x.beginPath(); x.arc(64, 64, 59, 0, PI * 2); x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const patchM = new THREE.MeshStandardMaterial({ map: patchTex, roughness: .9, alphaTest: .4 });
  const patchG = new THREE.CircleGeometry(.07, 28);

  // ---------- casco de burbuja: va en el cuerpo (la cabeza se mueve adentro); vidrio sin sombra ----------
  const hb = group(root, [0, 1.42, -.01]);
  const RB = .62, TB = 2.3;                                    // radio y corte abajo (anillo a y≈1.0, radio .46)
  const vidrio = new THREE.MeshPhysicalMaterial({ color: 0xe6f4ff, roughness: .05, metalness: 0, clearcoat: 1, clearcoatRoughness: .05, transparent: true, opacity: .16, depthWrite: false });
  const vidrioB = new THREE.MeshPhysicalMaterial({ color: 0xcfe8ff, roughness: .1, transparent: true, opacity: .08, depthWrite: false, side: THREE.BackSide });
  const bubG = new THREE.SphereGeometry(RB, 40, 24, 0, PI * 2, 0, TB);
  const back = noShadow(mesh(bubG, vidrioB)); back.renderOrder = 1; hb.add(back);
  const front = noShadow(mesh(bubG, vidrio)); front.renderOrder = 3; hb.add(front);
  const brillo = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .42, depthWrite: false, side: DS });
  for (const [p0, pl, t0, tl] of [[1.45, .55, .5, .32], [1.62, .2, .92, .12]]) { const o = noShadow(mesh(new THREE.SphereGeometry(RB + .004, 12, 4, p0, pl, t0, tl), brillo)); o.renderOrder = 4; hb.add(o); }
  // anillo de cuello metálico + cuello blando acolchado debajo
  const b = group(root);
  const yR = 1.42 + RB * Math.cos(TB), rR = RB * Math.sin(TB);
  b.add(mesh(new THREE.TorusGeometry(rR, .045, 10, 44), gris, [0, yR, -.01], null, [PI / 2, 0, 0]));
  b.add(mesh(new THREE.TorusGeometry(rR - .02, .018, 6, 44), naranjo, [0, yR - .05, -.01], null, [PI / 2, 0, 0]));
  b.add(mesh(new THREE.TorusGeometry(.33, .08, 10, 32), tela, [0, .97, 0], null, [PI / 2, 0, 0]));
  // orejitas cortas dentro del casco (las orejas largas no caben)
  const ge = group(up);
  for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * .3, .22, -.02); e.rotation.set(-.1, s * .2, -s * .7); ge.add(e);
    orej.push(e); e.add(mesh(ball, M.fur, [0, .09, 0], [.07, .1, .035])); e.add(mesh(ball, M.ear, [0, .09, .02], [.042, .065, .022])); }

  // ---------- traje acolchado ----------
  { const pr = []; for (let y = .18; y <= 1.0; y += .02) { const k = Math.sin(PI * (y - .18) / .16); pr.push(new THREE.Vector2(torsoR(y) + .035 + .016 * k * k, y)); }
    b.add(mesh(new THREE.LatheGeometry(pr, 40), tela)); }
  b.add(mesh(new THREE.TorusGeometry(.47, .03, 8, 40), gris, [0, .3, 0], null, [PI / 2, 0, 0]));                  // cinturón
  stick(b, mesh(new THREE.BoxGeometry(.09, .06, .03), grisO), 0, .3, .07);
  // panel de control en el pecho
  const pn = stick(b, new THREE.Group(), 0, .63, .075);
  pn.add(mesh(new THREE.BoxGeometry(.3, .19, .05), plast));
  pn.add(mesh(new THREE.BoxGeometry(.31, .2, .04), grisO, [0, 0, -.006]));
  pn.add(mesh(new THREE.BoxGeometry(.13, .065, .01), pantalla, [-.07, .035, .026]));
  const blip = mesh(ball, new THREE.MeshBasicMaterial({ color: 0x8affd8 }), [-.07, .035, .032], [.008, .008, .003]); pn.add(blip);
  const lights = [0xff3b30, 0xffcc00, 0x34c759, 0x2a8cff, 0xff8a1f].map((c, i) => { const m = luz(c);
    const o = mesh(new THREE.CylinderGeometry(.016, .016, .012, 14), m, i < 3 ? [-.115 + i * .045, -.04, .028] : [.05 + (i - 3) * .05, -.045, .028], null, [PI / 2, 0, 0]); pn.add(o); return m; });
  pn.add(mesh(new THREE.CylinderGeometry(.032, .032, .012, 20), plast, [.08, .035, .028], null, [PI / 2, 0, 0]));
  pn.add(mesh(new THREE.TorusGeometry(.032, .006, 6, 20), grisO, [.08, .035, .034]));
  const needle = new THREE.Group(); needle.position.set(.08, .035, .036); pn.add(needle);
  needle.add(mesh(new THREE.BoxGeometry(.005, .026, .003), grisO, [0, .011, 0]));
  // parches de misión: pecho (lado de la cámara) y manga
  stick(b, mesh(patchG, patchM), .5, .86, .055);
  // mangas acolchadas con anillos, franja naranja, guantes blancos con puño gris
  const capU = new THREE.CapsuleGeometry(.1, .2, 4, 12), capF = new THREE.CapsuleGeometry(.09, .16, 4, 12);
  const ringU = new THREE.TorusGeometry(.105, .024, 8, 22), ringF = new THREE.TorusGeometry(.094, .02, 8, 22);
  arms.forEach(a => { const { s, el, hand } = a.userData, ga = group(a), gf = group(el), gh = group(hand);
    ga.add(mesh(capU, tela, [0, -.15, 0]));
    ga.add(mesh(ball, tela, [0, -.02, 0], [.135, .09, .13]));                                                         // hombrera
    for (const y of [-.235, -.285]) ga.add(mesh(ringU, tela, [0, y, 0], null, [PI / 2, 0, 0]));
    gf.add(mesh(capF, tela, [0, -.12, 0]));
    gf.add(mesh(ringF, naranjo, [0, -.05, 0], null, [PI / 2, 0, 0]));
    gf.add(mesh(new THREE.CylinderGeometry(.1, .1, .05, 18), gris, [0, -.24, 0]));
    gh.add(mesh(ball, plast, [0, -.045, 0], [.115, .125, .098]));
    gh.add(mesh(ball, plast, [-s * .088, 0, .03], [.055, .075, .055], [0, 0, s * .5]));
    if (s > 0) { ga.add(mesh(patchG, patchM, [.104, -.135, 0], .85, [0, PI / 2, 0])); }
  });

  // ---------- mochila de soporte vital: caja, dos tanques, rejilla, antena que parpadea y manguera al cuello ----------
  b.add(mesh(new THREE.BoxGeometry(.5, .56, .18), plast, [0, .68, -.55]));
  b.add(mesh(new THREE.BoxGeometry(.42, .48, .02), grisO, [0, .68, -.645]));
  for (let i = 0; i < 4; i++) b.add(mesh(new THREE.BoxGeometry(.3, .018, .012), plast, [0, .58 + i * .05, -.66]));
  const tankG = new THREE.CylinderGeometry(.075, .075, .5, 18);
  for (const s of [-1, 1]) { b.add(mesh(tankG, tela, [s * .27, .68, -.55])); b.add(mesh(hemi, tela, [s * .27, .93, -.55], .075));
    b.add(mesh(new THREE.CylinderGeometry(.078, .078, .05, 18), naranjo, [s * .27, .8, -.55])); }
  b.add(mesh(new THREE.CylinderGeometry(.008, .008, .34, 6), grisO, [.3, 1.12, -.58]));
  const antM = new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff2010, emissiveIntensity: .5, roughness: .3 });
  b.add(mesh(ball, antM, [.3, 1.3, -.58], .025));
  b.add(tube([V(-.28, .9, -.5), V(-.5, .98, -.3), V(-.53, .99, -.05), V(-.5, .99, .12)], .022, grisO));   // manguera por el lado de lejos (el brazo de lanzar no la cruza)

  return {
    cap: false, ears: false, apron: false, scarf: false,
    tick(t) { orej.forEach(e => { e.visible = K.P.sp !== 'pingu'; });
      // luces del panel: cada una con su ritmo; antena lenta; aguja y punto de la pantalla
      lights.forEach((m, i) => { const on = Math.sin(t * (1.3 + i * .7) + i * 1.9) > (i === 2 ? -.6 : .1); m.emissiveIntensity = on ? 1.4 : .12; });
      antM.emissiveIntensity = .3 + 1.2 * Math.pow(Math.max(0, Math.sin(t * 2.4)), 6);
      needle.rotation.z = .9 * Math.sin(t * .8) + .2 * Math.sin(t * 3.1);
      blip.position.x = -.125 + .11 * ((t * .6) % 1); blip.position.y = .035 + .012 * Math.sin(t * 14);
      pantalla.emissiveIntensity = .4 + .1 * Math.sin(t * 7);
    },
  };
}
