// Cuchara de palo en 3D (three.js) que gira dentro del botón "Sacar":
// se ve como un objeto de la cocina, no como un botón de menú.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

// Pre-dibuja una escena 3D en N cuadros con un renderer temporal, lo libera y anima los cuadros en un lienzo 2D (sin gastar GPU después).
function bake(size, n, build, pose) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const R = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true });
  R.setClearColor(0, 0); R.outputColorSpace = THREE.SRGBColorSpace;
  const { S, C, parts } = build(), frames = [];
  for (let f = 0; f < n; f++) { pose(parts, f / n); R.render(S, C); const o = document.createElement('canvas'); o.width = o.height = size; o.getContext('2d').drawImage(cv, 0, 0); frames.push(o); }
  S.traverse(o => { o.geometry?.dispose?.(); o.material?.dispose?.(); }); R.dispose(); R.forceContextLoss?.();
  return frames;
}
function player(host, cls, size, frames, fps) {
  const cv = document.createElement('canvas'); cv.className = cls; cv.width = cv.height = size; host.appendChild(cv);
  const g = cv.getContext('2d'); let last = -1, vis = true;
  /* ¿se ve? lo avisa el navegador: preguntarlo en cada cuadro (offsetParent) obligaba a recalcular los estilos de toda la página */
  try { new IntersectionObserver(L => { vis = L[L.length - 1].isIntersecting; }).observe(cv); } catch (e) { }
  const loop = now => { requestAnimationFrame(loop); const f = Math.floor(now / 1000 * fps) % frames.length; if (f === last || !vis || document.hidden) return; last = f; g.clearRect(0, 0, size, size); g.drawImage(frames[f], 0, 0); };
  requestAnimationFrame(loop); return cv;
}
function spoonScene() {
  const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(30, 1, .1, 30);
  C.position.set(0, 0, 7); C.lookAt(0, 0, 0);
  S.add(new THREE.HemisphereLight(0xfff3e2, 0x3a2418, 1.1));
  const k = new THREE.DirectionalLight(0xfff0d0, 2.2); k.position.set(-2.5, 3, 4); S.add(k);
  const r = new THREE.DirectionalLight(0xdfe8ff, 1); r.position.set(2, 1, -3); S.add(r);
  const wood = new THREE.MeshStandardMaterial({ color: 0xc8894a, roughness: .55 }), dark = new THREE.MeshStandardMaterial({ color: 0x9a6232, roughness: .7, side: THREE.DoubleSide });
  const g = new THREE.Group();
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(.62, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), wood); bowl.scale.set(1, .42, 1.3); bowl.rotation.x = Math.PI;
  const inner = new THREE.Mesh(new THREE.CircleGeometry(.56, 32), dark); inner.rotation.x = -Math.PI / 2; inner.scale.set(1, 1.28, 1); inner.position.y = .01;
  const cup = new THREE.Group(); cup.add(bowl, inner); cup.rotation.x = .9; cup.position.y = -1.25;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(.13, .19, 2.6, 20), wood); handle.position.y = .35;
  const tip = new THREE.Mesh(new THREE.SphereGeometry(.13, 16, 12), wood); tip.position.y = 1.65;
  g.add(cup, handle, tip); g.rotation.z = -.55; S.add(g);
  return { S, C, parts: { g } };
}
export function spoonLive(host, size = 128) {
  const frames = bake(size, 36, spoonScene, ({ g }, u) => { g.rotation.y = u * Math.PI * 2; g.position.y = Math.sin(u * Math.PI * 4) * .08; });
  return player(host, 'sp3', size, frames, 16);
}

// Olla de greda en 3D para la portada: sopa que burbujea y una cuchara de palo que revuelve rápido (el pudú apurado).
export function potLive(host, size = 240) {
  const frames = bake(size, 30, () => {
    const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(30, 1, .1, 40);
    C.position.set(0, 3.4, 7.4); C.lookAt(0, .3, 0);
    S.add(new THREE.HemisphereLight(0xfff3e2, 0x3a2418, 1));
    const k = new THREE.DirectionalLight(0xfff0d0, 2.4); k.position.set(-1, 5, 3); S.add(k);
    const r = new THREE.DirectionalLight(0xdfe8ff, .8); r.position.set(3, 2, -3); S.add(r);
    const clay = new THREE.MeshStandardMaterial({ color: 0xb4532a, roughness: .7, side: THREE.DoubleSide });
    const pts = [[0, -.9], [1.05, -.85], [1.45, -.4], [1.55, .25], [1.42, .7], [1.5, .82], [1.62, .9]].map(([x, y]) => new THREE.Vector2(x, y));
    S.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 48), clay));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.58, .09, 12, 48), clay); rim.rotation.x = Math.PI / 2; rim.position.y = .9; S.add(rim);
    for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(.26, .08, 10, 20, Math.PI), clay); h.position.set(s * 1.6, .45, 0); h.rotation.z = s * -Math.PI / 2; S.add(h); }
    const soup = new THREE.Mesh(new THREE.CircleGeometry(1.44, 40), new THREE.MeshStandardMaterial({ color: 0xe0902a, roughness: .35 })); soup.rotation.x = -Math.PI / 2; soup.position.y = .62; S.add(soup);
    const bubM = new THREE.MeshStandardMaterial({ color: 0xffc35a, roughness: .2 }), bubs = [];
    for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 8), bubM); b.userData = { a: i * 2.3, r: .3 + (i % 3) * .35, p: i / 7 }; S.add(b); bubs.push(b); }
    for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(.22, .1, .22), new THREE.MeshStandardMaterial({ color: [0xf2c94c, 0x6fb24a, 0xd9542c][i % 3], roughness: .5 })); const a = i * 1.05, rr = .5 + (i % 2) * .5; c.position.set(Math.cos(a) * rr, .66, Math.sin(a) * rr); c.rotation.y = a; S.add(c); }
    const wood = new THREE.MeshStandardMaterial({ color: 0xc8894a, roughness: .55 });
    const sp = new THREE.Group(), st = new THREE.Mesh(new THREE.CylinderGeometry(.07, .1, 2.6, 12), wood); st.position.y = 1.3; sp.add(st); S.add(sp);
    return { S, C, parts: { sp, bubs } };
  }, ({ sp, bubs }, u) => {
    const a = u * Math.PI * 2;   // una vuelta de cuchara por ciclo
    sp.position.set(Math.cos(a) * .7, .45, Math.sin(a) * .5); sp.rotation.set(Math.sin(a) * .35, 0, -Math.cos(a) * .35 - .25);
    for (const b of bubs) { const d = b.userData, ph = (u * 2 + d.p) % 1; b.position.set(Math.cos(d.a) * d.r, .62 + ph * .12, Math.sin(d.a) * d.r); b.scale.setScalar(.4 + ph * 1.1); b.visible = ph < .92; }
  });
  return player(host, 'tpot', size, frames, 20);
}

// Mano de títere (mitón de fieltro con el índice estirado), pre-dibujada una vez como imagen
export function mittenURL(size = 160, col = 0xd9a46a) {
  const fr = bake(size, 1, () => {
    const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(30, 1, .1, 30); C.position.set(0, .1, 6); C.lookAt(0, .1, 0);
    S.add(new THREE.HemisphereLight(0xfff3e2, 0x3a2418, 1.2));
    const k = new THREE.DirectionalLight(0xfff0d0, 2.4); k.position.set(-2, 3, 4); S.add(k);
    const r = new THREE.DirectionalLight(0xfff0d8, 2); r.position.set(2, 2, -3); S.add(r);
    const N = 96, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), d = x.createImageData(N, N);
    for (let i = 0; i < d.data.length; i += 4) { const v = 205 + Math.random() * 50; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(2, 2);
    const felt = new THREE.MeshStandardMaterial({ color: col, map, bumpMap: map, bumpScale: 1.2, roughness: 1 }), cuff = new THREE.MeshStandardMaterial({ color: 0xf3f0e6, map, roughness: 1 });
    const ball = new THREE.SphereGeometry(1, 28, 20), g = new THREE.Group();
    const m = (geo, mat, p, sc, rot) => { const o = new THREE.Mesh(geo, mat); o.position.set(...p); if (sc) o.scale.set(...sc); if (rot) o.rotation.set(...rot); g.add(o); return o; };
    m(ball, felt, [0, -.35, 0], [.62, .72, .42]);                                       // palma (mitón)
    m(new THREE.CapsuleGeometry(.2, .85, 6, 14), felt, [.02, .65, .05]);                 // índice estirado
    m(ball, felt, [-.6, -.15, .12], [.2, .34, .2], [0, 0, .7]);                          // pulgar
    m(new THREE.CylinderGeometry(.5, .55, .35, 24), cuff, [0, -1.05, 0]);                // puño de la manga
    m(new THREE.TorusGeometry(.5, .07, 8, 24), cuff, [0, -.88, 0], null, [Math.PI / 2, 0, 0]);
    g.rotation.set(-.15, .35, -.18); g.scale.setScalar(1.05); S.add(g);
    return { S, C, parts: {} };
  }, () => { });
  return fr[0].toDataURL();
}
