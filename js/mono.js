// Cambio de personaje: todos son títeres de fieltro sobre el mismo esqueleto del pudú (js/helper.js). Acá está el mono completo
// (máscara de cara, hocico ancho, orejas redondas, mechón, cola enroscada, dedos) y el mecanismo que muestra las piezas de cada uno;
// los demás personajes se arman en js/especies.js, recién cuando se eligen.
import { SPECIES, BUILD, spDef } from './especies.js';
let T, P, mesh, taper, SP = 'pudu', A = null;
const HR = .42, YM = -.1;
export const spNow = () => SP, spD = () => spDef(SP);

export function monoInit(three, p, mk, tp) {
  T = three; P = p; mesh = mk; taper = tp; const M = P.M, ball = P.G.ball, hemi = P.G.hemi, hemiD = P.G.hemiD, dir = new T.Vector3(), Z = new T.Vector3(0, 1, 0);
  A = { all: [], tails: {}, mats: [], built: { pudu: 1, mono: 1 } }; const add = (par, o) => put(['mono'], par, o);
  // máscara clara: casquetes que siguen la curva de la cabeza (dos alrededor de los ojos y las mejillas)
  const cap = (par, x, y, z, a, out, sx = 1) => { const o = mesh(new T.SphereGeometry(HR + out, 26, 8, 0, Math.PI * 2, 0, a), M.tan); o.quaternion.setFromUnitVectors(Z, dir.set(x, y, z).normalize()); const g = new T.Group(); g.add(o); g.scale.x = sx; return add(par, g); };
  for (const s of [-1, 1]) { cap(P.up, s * .2, .15, .34, .56, .006); cap(P.up, s * .3, -.02, .3, .34, .005); }
  // hocico ancho y redondo, nariz chata con dos hoyitos
  own(['pudu'], P.muz, P.muzD, P.nose); { const no = SPECIES.map(s => s.id).filter(s => s !== 'pingu'); P.arms.forEach(a => own(no, ...a.userData.hand.children.slice(0, 2))); }   /* el pingüino no tiene manos: aletas */
  add(P.up, mesh(hemi, M.tan, [0, YM, .22], [.345, .215, .285])); add(P.head, mesh(hemiD, M.tan, [0, YM, .22], [.335, .17, .275]));
  const nz = new T.Group(); nz.position.set(0, .045, .43); nz.add(mesh(ball, M.tan, null, [.075, .042, .05])); for (const s of [-1, 1]) nz.add(mesh(ball, M.nose, [s * .034, -.004, .036], [.017, .013, .016], [0, 0, s * .5])); add(P.up, nz);
  // orejas redondas, a los lados
  P.ears.forEach(e => { own(['pudu'], ...e.children.filter(c => c.isMesh)); add(e, mesh(ball, M.fur, [0, .13, 0], [.165, .165, .055])); add(e, mesh(ball, M.ear, [0, .135, .032], [.115, .115, .036])); });
  // mechón: en vez de cuernitos; también crece con el cariño (usa los mismos dos nodos)
  A.antG = P.antlers[0].geometry; const cu = s => new T.CatmullRomCurve3([[0, -.05, 0], [s * .015, .05, .02], [s * .06, .1, .035], [s * .1, .085, .06]].map(a => new T.Vector3(...a)));
  A.tuft = [-1, 1].map(s => taper(cu(s), 10, .042, .008, 7));
  P.antlers.forEach((a, i) => { const s = i ? 1 : -1; for (const [x, z, r] of [[.05, -.03, -.55], [.02, -.07, -.1]]) { const o = mesh(A.tuft[i], M.antler, [s * x, -.01, z], [.9, .8, .9], [0, 0, s * r]); add(a, o); } });
  // patillas despeinadas
  const tf = new T.ConeGeometry(.045, .15, 6); for (const s of [-1, 1]) for (const [x, y, z, r] of [[.385, -.13, .1, 2.2], [.375, -.2, .13, 2.5], [.35, -.27, .12, 2.75]]) add(P.head, mesh(tf, M.fur, [s * x, y, z], [1, 1, .6], [0, 0, -s * r]));
  // panza clara
  add(P.root, mesh(ball, M.tan, [0, .46, .2], [.3, .42, .232]));
  // dedos en las manos
  P.arms.forEach(a => { const s = a.userData.s; for (let i = -1; i <= 1; i++) add(a.userData.hand, mesh(ball, M.tan, [i * .047 + s * .012, -.13 + Math.abs(i) * .014, .012], [.03, .055, .034], [0, 0, i * .22])); });
  // cola larga con rulo
  const g = new T.Group(), cv = new T.CatmullRomCurve3([[0, 0, 0], [-.16, -.06, -.22], [-.42, -.02, -.3], [-.62, .2, -.26], [-.66, .48, -.2], [-.55, .68, -.16], [-.4, .66, -.13], [-.38, .53, -.12], [-.47, .5, -.12]].map(a => new T.Vector3(...a)));
  g.position.set(0, .2, -.3); g.userData.noLook = true; g.add(mesh(taper(cv, 46, .062, .036, 9), M.fur), mesh(ball, M.furD, cv.getPointAt(1).toArray(), .04)); P.root.add(g); A.tails.mono = g; g.visible = false;
}
// de quién es cada pieza: sp = un personaje o una lista
function own(sp, ...o) { sp = [].concat(sp); o.forEach(x => { x.userData.sps = sp; A.all.push(x); x.visible = sp.includes(SP); }); }
function put(sp, par, o) { par.add(o); own(sp, o); return o; }
export const monoOnly = own;   // piezas que agrega el modo mascota (patas)
let Q = null;
function make(id) {   // arma un personaje la primera vez que hace falta
  if (A.built[id] || !BUILD[id]) return; A.built[id] = 1; const M = P.M, Z = new T.Vector3(0, 1, 0), dir = new T.Vector3();
  Q ||= { wire: new T.CylinderGeometry(.006, .003, 1, 5), lash: new T.ConeGeometry(.011, .1, 4), G: { ...P.G, ball: new T.SphereGeometry(1, 11, 7), big: P.G.ball, hemi: new T.SphereGeometry(1, 16, 5, 0, Math.PI * 2, 0, Math.PI / 2), hemiD: new T.SphereGeometry(1, 16, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2) } };   /* piezas livianas: son chicas y no se nota */ const sh = o => { if (P.noSh) return o; o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return o; };
  const add = (par, o) => put([id], par, sh(o)), cap = (par, x, y, z, a, out, m, sx = 1) => { const o = mesh(new T.SphereGeometry(HR + out, 24, 7, 0, Math.PI * 2, 0, a), m); o.quaternion.setFromUnitVectors(Z, dir.set(x, y, z).normalize()); const g = new T.Group(); g.add(o); g.scale.x = sx; return add(par, g); };
  const mat = c => { const m = M.felt(c); A.mats.push([m, new T.Color(c), id]); return m; };
  const tail = BUILD[id]({ T, P, M, mesh, taper, add, cap, mat, HR, YM, tuft: A.tuft, ...Q }); if (tail) { tail.userData.noLook = true; tail.visible = false; P.root.add(sh(tail)); A.tails[id] = tail; }
  weld(id); if (tail) fuse(tail, [tail]);
}

// junta en una sola malla todo lo que comparte dueño, padre y material: se ve igual y se dibuja mucho más rápido (la lana de la alpaca eran 40 piezas)
function weld(id) {
  const mine = A.all.filter(o => o.userData.sps.length === 1 && o.userData.sps[0] === id && o.parent), by = new Map(); mine.forEach(o => { if (!by.has(o.parent)) by.set(o.parent, []); by.get(o.parent).push(o); });
  A.all = A.all.filter(o => !mine.includes(o)); for (const [par, L] of by) own([id], ...fuse(par, L));
}
function fuse(par, L) {   // mallas de L (y lo que cuelga de ellas) → una por material, en coordenadas de par
  const by = new Map(), v = new T.Vector3(), nm = new T.Matrix3(); let sh = false;
  const walk = (o, m) => { if (o !== par) { o.updateMatrix(); m = m.clone().multiply(o.matrix); } if (o.isMesh) { sh ||= o.castShadow; if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push([o.geometry, m]); } o.children.forEach(c => walk(c, m)); };
  L.forEach(o => walk(o, new T.Matrix4())); if (L[0] === par) par.clear(); else L.forEach(o => par.remove(o)); const out = [];
  for (const [mat, G] of by) {
    let n = 0, k = 0; for (const [g] of G) { n += g.attributes.position.count; k += g.index ? g.index.count : g.attributes.position.count; } const pa = new Float32Array(n * 3), na = new Float32Array(n * 3), ua = new Float32Array(n * 2), ix = n > 65535 ? new Uint32Array(k) : new Uint16Array(k); let b = 0, j = 0;
    for (const [g, m] of G) { const a = g.attributes, c = a.position.count; nm.getNormalMatrix(m); for (let i = 0; i < c; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(m).toArray(pa, (b + i) * 3); v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize().toArray(na, (b + i) * 3); if (a.uv) { ua[(b + i) * 2] = a.uv.getX(i); ua[(b + i) * 2 + 1] = a.uv.getY(i); } } if (g.index) for (let i = 0; i < g.index.count; i++) ix[j++] = g.index.getX(i) + b; else for (let i = 0; i < c; i++) ix[j++] = i + b; b += c; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pa, 3)); g.setAttribute('normal', new T.BufferAttribute(na, 3)); g.setAttribute('uv', new T.BufferAttribute(ua, 2)); g.setIndex(new T.BufferAttribute(ix, 1)); const o = new T.Mesh(g, mat); o.castShadow = o.receiveShadow = sh; par.add(o); out.push(o);
  }
  return out;
}

export function setSpecies(sp) {
  const d = spDef(sp); SP = d.id; if (!A) return; make(SP); const pu = SP === 'pudu'; P.sp = SP; P.L = d.L; P.bagK = d.bag || 1;
  A.all.forEach(o => { o.visible = o.userData.sps.includes(SP); });
  P.ears.forEach(e => { const s = e.userData.s; e.position.set(s * d.ear[0], d.ear[1], d.ear[2]); });
  P.theme.infierno.forEach(t => { if (P.ears.includes(t.parent)) t.position.y = pu ? 0 : SP === 'alpaca' ? -.08 : -.2; });
  P.antlers.forEach((a, i) => { a.geometry = pu ? A.antG : A.tuft[i]; const s = i ? 1 : -1; if (pu) { a.position.set(s * .13, .36, .22); a.rotation.set(.45, 0, -s * .35); } else { a.position.set(s * (SP === 'pingu' ? .15 : .035), SP === 'alpaca' ? .5 : SP === 'pingu' ? .36 : .4, SP === 'alpaca' ? .16 : .14); a.rotation.set(SP === 'pingu' ? -.1 : .25, 0, SP === 'pingu' ? -s * .5 : 0); } });
  P.antC = d.ant; P.antK = pu ? 1 : .3; P.M.antler.color.set(P.antC); P.M.antler.sheenColor.set(P.antC).lerp(new T.Color(0xffffff), .45);
  P.lids.forEach(l => { l.material = d.lid ? P.M[d.lid] : P.M.fur; });
  P.furDef = { ...d.fur };
}
// la cola se esconde con los trajes que ya traen la suya o que la guardan; dim: el foco del teatro lava a blanco los colores claros
export function monoDress(id, dim, sheen) {
  if (!A) return; for (const k in A.tails) A.tails[k].visible = k === SP && !['infierno', 'dino', 'astronauta'].includes(id);
  for (const [m, c, sp] of A.mats) if (sp === SP) { m.color.copy(id === 'oro' ? P.M.furD.color : c).multiplyScalar(dim); m.sheenColor.copy(m.color).multiplyScalar(sheen); }
  if (SP !== 'pudu' && SP !== 'mono') P.theme.infierno.forEach(t => { if (P.ears.includes(t.parent)) t.visible = false; });
}
export function monoTick(t, k = 1) { const g = A?.tails[SP], d = spD().tail; if (g?.visible && d) { const w = g.userData.r0 ||= g.rotation.clone(), f = d[1] / 1.9; g.rotation.set(w.x + Math.sin(t * 1.3 * f) * .07, w.y + Math.sin(t * d[1]) * d[0] * k, w.z + Math.sin(t * 2.6 * f) * d[2] * k); } }
