// Huaso de fonda: chupalla de paja con cinta, manta corta de colores sobre los hombros y faja roja.
export function build(K) {
  const { THREE, mesh, felt, up, root, group, M } = K;
  // paja tejida: trama de líneas sobre un amarillo pajizo
  const straw = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    x.fillStyle = '#e2bd72'; x.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 64; i += 4) { x.fillStyle = i % 8 ? 'rgba(150,100,40,.35)' : 'rgba(255,240,190,.45)'; x.fillRect(0, i, 64, 2); }
    for (let i = 0; i < 64; i += 8) { x.fillStyle = 'rgba(120,80,30,.18)'; x.fillRect(i, 0, 1, 64); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 2); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const paja = new THREE.MeshStandardMaterial({ color: 0xffffff, map: straw, roughness: .9, side: THREE.DoubleSide });
  const negro = felt(0x1a1414), rojo = felt(0xc81e2a);
  // manta: franjas horizontales de colores (azul, rojo, blanco, verde, mostaza), con flecos abajo
  const manta = (() => {
    const c = document.createElement('canvas'); c.width = 8; c.height = 96; const x = c.getContext('2d');
    const cols = ['#1f3f8a', '#c81e2a', '#f4ecd6', '#c81e2a', '#2f7a3a', '#e0a82a', '#1f3f8a', '#f4ecd6', '#c81e2a', '#1f3f8a'];
    cols.forEach((col, i) => { x.fillStyle = col; x.fillRect(0, i * 9.6, 8, 9.6); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return felt(0xffffff, { map: t, side: THREE.DoubleSide });
  })();

  // chupalla: ala ancha y plana, copa baja, cinta negra con rosetón rojo
  const h = group(up, [0, .37, -.05], [-.2, 0, .06]);
  h.add(mesh(new THREE.CylinderGeometry(.6, .62, .025, 40), paja));
  h.add(mesh(new THREE.TorusGeometry(.61, .018, 6, 40), paja, [0, 0, 0], null, [Math.PI / 2, 0, 0]));
  h.add(mesh(new THREE.CylinderGeometry(.25, .29, .2, 32, 1, true), paja, [0, .11, 0]));
  h.add(mesh(new THREE.CylinderGeometry(.25, .25, .02, 32), paja, [0, .21, 0]));
  h.add(mesh(new THREE.CylinderGeometry(.295, .3, .06, 32, 1, true), negro, [0, .045, 0]));
  h.add(mesh(new THREE.SphereGeometry(.05, 12, 8), rojo, [.27, .05, .1], [1, 1, .5], [0, 1.2, 0]));

  // manta corta: cono abierto desde el cuello, con flecos
  const m = group(root);
  const prof = []; for (let i = 0; i <= 8; i++) { const q = i / 8; prof.push(new THREE.Vector2(.21 + .45 * Math.pow(q, .8), 1.06 - .5 * q)); }
  m.add(mesh(new THREE.LatheGeometry(prof, 32), manta));
  const fl = new THREE.CylinderGeometry(.006, .006, .07, 4);
  for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; m.add(mesh(fl, M.white, [Math.sin(a) * .66, .52, Math.cos(a) * .66])); }
  // cuello de la manta (el hoyo por donde sale la cabeza)
  m.add(mesh(new THREE.TorusGeometry(.21, .03, 6, 24), negro, [0, 1.06, 0], null, [Math.PI / 2, 0, 0]));
  // faja roja en la cintura
  m.add(mesh(new THREE.CylinderGeometry(.445, .445, .16, 32, 1, true), rojo, [0, .32, 0]));
  m.add(mesh(new THREE.BoxGeometry(.1, .22, .03), rojo, [.22, .2, .39], null, [0, .5, .2]));

  return { earDrop: .45, cap: false, apron: false, scarf: false };
}
