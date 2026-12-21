// El cuerpo del pudú según cómo lo cuidan en «Tu pudú»: guata, músculos, mugre, ojeras, chapes rosados, hojas y curitas.
// Lo usan la mascota (js/pet.js) y el títere del juego (js/helper.js): es el mismo muñeco, así que se ve igual en todos lados.
let THREE, P, mesh, B = null, tgt = null, cur = null, done = '', list = null, base = null, tickT = 0;
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), g = (y, c, s) => Math.exp(-(((y - c) / s) ** 2));
const KS = ['fat', 'mus', 'dirt', 'shine', 'bags', 'blush', 'sad', 'leaf', 'hurt'];

// de los datos guardados a lo que se ve (todo entre 0 y 1; fat va de -.25, flaco, a 1, guatón)
export function lookOf(D) {
  if (!D || !D.v) return null; const fat = D.fat ?? .15, full = D.c ?? 1, e = D.e ?? 1, j = D.j ?? .5;
  return { fat: fat < .15 ? (fat - .15) * 1.7 : (fat - .15) / .85, mus: cl(D.mus || 0), dirt: cl((.72 - full) / .6), shine: full > .93 ? 1 : 0, bags: cl((.42 - e) / .32), blush: cl((j - .55) / .4), sad: cl((.32 - j) / .25), leaf: cl(D.leaf || 0, 0, 4), hurt: cl(D.hurt || 0), lvl: D.lvl || 1, al: D.al || 0 };
}
const NONE = { fat: 0, mus: 0, dirt: 0, shine: 0, bags: 0, blush: 0, sad: 0, leaf: 0, hurt: 0, lvl: 0, al: 0 };

export function lookInit(three, p, mk) {
  THREE = three; P = p; mesh = mk; cur = { ...NONE }; tgt = { ...NONE }; B = {};
  const ball = new THREE.SphereGeometry(1, 16, 12), on = (o, x, y, z) => { o.position.set(x, y, z); o.lookAt(x * 3, y * 3, z * 3); o.updateMatrix(); return o; }, add = (par, o) => { o.visible = false; o.userData.noLook = true; par.add(o); return o; };
  const flat = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
  // mejillas y papada
  B.jowl = [-1, 1].map(s => add(P.head, mesh(ball, P.M.fur, [s * .29, -.2, .16], .1))); B.chin = add(P.head, mesh(ball, P.M.fur, [0, -.33, .14], .1));
  // chapes rosados
  const pink = flat(0xff7f8e, { transparent: true, opacity: .8, depthWrite: false }); B.pink = pink;
  B.blush = [-1, 1].map(s => { const n = Math.hypot(.8, .02, .5), k = .424 / n, o = mesh(ball, pink, null, [.075, .05, .012]); return add(P.up, on(o, s * .8 * k, .02 * k, .5 * k)); });
  // ojeras: dos bolsitas bajo cada ojo
  const bag = flat(0x5b3a5e); B.bags = P.eyes.map((e, i) => { const h = new THREE.Group(); h.position.copy(e.position); h.rotation.y = (i ? 1 : -1) * .28; for (const [r, w] of [[.142, .02], [.178, .011]]) h.add(mesh(new THREE.TorusGeometry(r, w, 6, 16, 1.7), bag, [0, 0, .062], null, [0, 0, Math.PI * 1.5 - .85])); return add(P.up, h); });
  // mugre: manchas de barro que aparecen de a poco
  const mud = flat(0x5a3a1e); B.mud = [[P.up, -.24, .22, .3, .1], [P.up, .3, .06, .26, .085], [P.head, .2, -.24, .28, .09], [P.root, .26, .5, .34, .1], [P.root, -.3, .34, .32, .12], [P.root, 0, .7, .39, .08], [P.arms[0].userData.el, 0, -.1, .07, .06], [P.arms[1], 0, -.12, .08, .06]].map(([par, x, y, z, r]) => { const m = mesh(ball, mud, [x, y, z], [r, r * .8, r * .4]); m.lookAt(0, 0, 0); m.userData.y = y; m.userData.p0 = [x, y, z]; return add(par, m); });
  // moscas y destellos
  B.fly = [0, 1].map(() => { const h = new THREE.Group(); h.add(mesh(ball, flat(0x15120f), null, [.02, .018, .028])); for (const s of [-1, 1]) h.add(mesh(ball, flat(0xdfeaf5, { transparent: true, opacity: .7 }), [s * .022, .016, 0], [.022, .004, .014])); return add(P.head, h); });
  const sh = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? .22 : 1; sh[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
  const gl = new THREE.MeshBasicMaterial({ color: 0xffffff }), sg = new THREE.ShapeGeometry(sh); B.glint = [[.36, .1, .34], [-.34, -.2, .36], [-.3, .34, .32]].map(p => add(P.head, mesh(sg, gl, p, .01)));
  // hojas enredadas de tanto volar
  const lf = [flat(0x4f9a3c, { side: THREE.DoubleSide }), flat(0xd08a2a, { side: THREE.DoubleSide })]; B.leaf = [[.27, .33, .1, -.7], [-.26, .35, .06, .8], [.36, .22, .02, -1.3], [-.36, .16, .12, 1.4]].map(([x, y, z, r], i) => { const h = new THREE.Group(); h.position.set(x, y, z); h.rotation.set(.3, 0, r); h.add(mesh(ball, lf[i & 1], [0, .09, 0], [.05, .1, .012]), mesh(ball, lf[i & 1], [.05, .03, .01], [.03, .065, .01], [0, 0, -.9])); return add(P.up, h); });
  // curitas de las peleas
  const cu = flat(0xf3c9a0), pad = flat(0xfff4e2), cur1 = () => { const h = new THREE.Group(); for (const a of [.6, -.6]) h.add(mesh(new THREE.BoxGeometry(.17, .052, .014), cu, null, null, [0, 0, a])); h.add(mesh(new THREE.BoxGeometry(.055, .055, .02), pad)); return h; };
  { const k = .428 / Math.hypot(.93, .28, .3); B.cur = [add(P.up, on(cur1(), .93 * k, .28 * k, .3 * k))]; const b = cur1(); b.position.set(0, -.13, .078); B.cur.push(add(P.arms[0].userData.el, b)); const c = cur1(); c.position.set(0, -.12, .088); B.cur.push(add(P.arms[1], c)); }
  // bíceps
  B.bic = P.arms.map(a => add(a, mesh(ball, P.M.fur, [0, -.13, .035], .08)));
}

// los datos cambiaron. now = sin transición (al abrir o al volver al juego)
export function lookSet(D, now) { if (!B) return; cur.src = D; tgt = lookOf(D) || { ...NONE }; if (now) { KS.forEach(k => cur[k] = tgt[k]); cur.lvl = tgt.lvl; cur.al = tgt.al; done = ''; draw(); } }
// cambió la ropa o la escena: hay piezas nuevas que ajustar
export function lookRefit() { if (!B) return; list = null; done = ''; }
export function lookFur() { if (!B) return; base = {}; for (const k of ['fur', 'furD', 'tan', 'ear']) base[k] = P.M[k].color.clone(); lookRefit(); }
export const lookNow = () => cur || NONE, lookWide = y => cur ? wide(y) : 1;

// ancho del cuerpo a cada altura: la guata crece abajo y los músculos arriba
const wide = y => 1 + (cur.fat > 0 ? cur.fat * (.84 * g(y, .3, .38) + .1 * g(y, .85, .2)) : cur.fat * (g(y, .45, .5))) + cur.mus * .34 * g(y, .8, .19);
const slope = y => (wide(y + .01) - wide(y - .01)) / .02;
let _m, _i, _v, _n, _nm, _q;
function gather() {
  list = []; const skip = new Set([P.head, ...P.arms, ...(P.legs || [])]);
  const walk = o => { for (const c of o.children) { if (skip.has(c) || c.userData.noLook) continue; if (c.isMesh && c.geometry?.attributes.position && !c.isInstancedMesh) list.push(c); walk(c); } };
  walk(P.root);
}
function shape() {
  _m ||= new THREE.Matrix4(); _i ||= new THREE.Matrix4(); _v ||= new THREE.Vector3(); _n ||= new THREE.Vector3(); _nm ||= new THREE.Matrix3(); _q ||= new THREE.Matrix3();
  if (!list) gather();
  for (const o of list) {
    let L = o.userData.look; if (!L) { o.geometry = o.geometry.clone(); const a = o.geometry.attributes; L = o.userData.look = { p: a.position.array.slice(), n: a.normal?.array.slice() }; }
    o.updateMatrix(); _m.copy(o.matrix); for (let p = o.parent; p && p !== P.root; p = p.parent) { p.updateMatrix(); _m.premultiply(p.matrix); }
    _i.copy(_m).invert(); _nm.getNormalMatrix(_m); _q.getNormalMatrix(_i); const a = o.geometry.attributes, pa = a.position, na = a.normal;
    for (let i = 0; i < pa.count; i++) {
      _v.fromArray(L.p, i * 3).applyMatrix4(_m); const y = _v.y, k = wide(y);
      if (L.n) { _n.fromArray(L.n, i * 3).applyMatrix3(_nm); const d = slope(y); _n.set(_n.x / k, _n.y - d / k * (_v.x * _n.x + _v.z * _n.z), _n.z / k).applyMatrix3(_q).normalize(); na.setXYZ(i, _n.x, _n.y, _n.z); }
      _v.x *= k; _v.z *= k; _v.applyMatrix4(_i); pa.setXYZ(i, _v.x, _v.y, _v.z);
    }
    pa.needsUpdate = true; if (na) na.needsUpdate = true; o.geometry.computeBoundingSphere();
  }
}
function thick(o, s) { const b = o.userData.lk0 ||= o.scale.clone(); o.scale.set(b.x * s, b.y, b.z * s); }
function draw() {
  const f = Math.max(0, cur.fat), key = [cur.fat, cur.mus].map(v => Math.round(v * 80)).join(); if (key !== done) { done = key; shape(); }
  P.armOut = f * .38 + cur.mus * .2; const arm = 1 + f * .25 + Math.min(0, cur.fat) * 1.3 + cur.mus * .34;
  P.arms.forEach(a => { a.position.x = a.userData.s * (.33 + f * .035 + cur.mus * .09); const el = a.userData.el; a.children.forEach(c => { if (c !== el && !c.userData.noLook) thick(c, arm); }); el.children.forEach(c => { if (c !== a.userData.hand && !c.userData.noLook) thick(c, 1 + (arm - 1) * .7); }); });
  B.bic.forEach(o => { o.visible = cur.mus > .12; o.scale.set(.07 + cur.mus * .085, .1 + cur.mus * .03, .07 + cur.mus * .09); });
  P.head.scale.set(1 + f * .1, 1, 1 + f * .05);
  B.jowl.forEach(o => { o.visible = f > .08; o.scale.set(.09 + f * .1, .08 + f * .085, .09 + f * .09); }); B.chin.visible = f > .3; B.chin.scale.set(.16 + f * .14, .05 + f * .07, .14 + f * .1);
  B.blush.forEach(o => { o.visible = cur.blush > .05; const s = .55 + cur.blush * .45; o.scale.set(.085 * s, .058 * s, .012); }); B.pink.opacity = .35 + cur.blush * .45;
  B.bags.forEach((o, i) => { const m = P.sp === 'mono' ? 1.13 : 1; o.position.copy(P.eyes[i].position).multiplyScalar(m); o.position.y = P.eyes[i].position.y + (m > 1 ? .02 : 0); o.visible = cur.bags > .08; o.children[1].visible = cur.bags > .55; });
  B.mud.forEach((o, i) => { o.visible = cur.dirt > .08 + i * .1; const [x, y, z] = o.userData.p0; if (o.parent === P.root) { const k = wide(y); o.position.set(x * k, y, z * k); } });
  B.leaf.forEach((o, i) => { o.visible = cur.leaf > i + .5; });
  B.cur.forEach((o, i) => { o.visible = cur.hurt > [.05, .35, .7][i]; });
  if (base) { const d = cur.dirt * .55; for (const k in base) P.M[k].color.copy(base[k]).lerp(MUDC ||= new THREE.Color(0x4a3420), k === 'ear' ? d * .6 : d); }
  if (!tgt.lvl) { P.antlers.forEach(a => a.scale.set(1, 1, 1)); P.M.antler.color.set(P.antC || 0xe6cf9f); } else { const l = cur.lvl, an = P.sp === 'mono' ? .8 + Math.min(12, l) * .045 : .75 + Math.min(12, l) * .13; P.antlers.forEach(a => a.scale.set(1 + l * .03, an * 1.25, 1 + l * .03)); P.M.antler.color.set(P.antC || 0xe6cf9f).lerp(new THREE.Color(cur.al < 0 ? 0x5a1a14 : 0xffe9a8), Math.abs(cur.al) * .8 * (P.antK || 1)); }
  P.sad = cur.sad; P.tired = cur.bags;
}
let MUDC = null;
// cada cuadro: transición suave hacia el look nuevo, moscas y destellos
export function lookTick(t, dt) {
  if (!B) return; let mv = done === '';
  for (const k of KS) { const d = tgt[k] - cur[k]; if (Math.abs(d) > .004) { cur[k] += d * Math.min(1, dt * 2.6); mv = true; } else if (d) { cur[k] = tgt[k]; mv = true; } }
  if (cur.lvl !== tgt.lvl || cur.al !== tgt.al) { cur.lvl = tgt.lvl; cur.al = tgt.al; mv = true; }
  if (mv) draw();
  const fl = cur.dirt > .72; B.fly.forEach((o, i) => { o.visible = fl; if (fl) { const a = t * (2.3 + i) + i * 3; o.position.set(Math.sin(a) * .55, .3 + Math.sin(t * 5 + i * 2) * .12, Math.cos(a) * .5); o.rotation.y = a + 1.6; } });
  const sh = cur.shine > .6; B.glint.forEach((o, i) => { const k = Math.max(0, Math.sin(t * 1.9 + i * 2.1)) ** 6; o.visible = sh && k > .02; if (o.visible) { o.scale.setScalar(.085 * k); o.rotation.z = t * .8; } });
}
