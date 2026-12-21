// El mono: el otro personaje que puedes elegir. Es otro títere de fieltro sobre el mismo esqueleto del pudú (js/helper.js),
// así hereda animaciones, los 16 trajes, la guata, los músculos y todo lo de «Tu pudú»; cambia lo que lo hace mono:
// máscara de cara, hocico ancho, orejas redondas a los lados, mechón, panza clara, cola larga enroscada, dedos y pies con pulgar.
let T, P, mesh, taper, SP = 'pudu', A = null;
export const FURS = {
  pudu: { fur: 0x9a5a2a, furD: 0x6b3c1c, tan: 0xe8bf88, ear: 0xf0a48a },
  mono: { fur: 0x5a3520, furD: 0x3a2012, tan: 0xe2ac7c, ear: 0xe08c78 },
};
const HR = .42, YM = -.1;
export const spNow = () => SP;

export function monoInit(three, p, mk, tp) {
  T = three; P = p; mesh = mk; taper = tp; const M = P.M, ball = P.G.ball, hemi = P.G.hemi, hemiD = P.G.hemiD, dir = new T.Vector3(), Z = new T.Vector3(0, 1, 0);
  const only = A = { pudu: [], mono: [], tail: null }, add = (par, o) => { par.add(o); only.mono.push(o); o.visible = false; return o; };
  P.only = only;
  // máscara clara: casquetes que siguen la curva de la cabeza (dos alrededor de los ojos y las mejillas)
  const cap = (par, x, y, z, a, out, sx = 1) => { const o = mesh(new T.SphereGeometry(HR + out, 26, 8, 0, Math.PI * 2, 0, a), M.tan); o.quaternion.setFromUnitVectors(Z, dir.set(x, y, z).normalize()); const g = new T.Group(); g.add(o); g.scale.x = sx; return add(par, g); };
  for (const s of [-1, 1]) { cap(P.up, s * .2, .15, .34, .56, .006); cap(P.up, s * .3, -.02, .3, .34, .005); }
  // hocico ancho y redondo, nariz chata con dos hoyitos
  only.pudu.push(P.muz, P.muzD, P.nose);
  add(P.up, mesh(hemi, M.tan, [0, YM, .22], [.345, .215, .285])); add(P.head, mesh(hemiD, M.tan, [0, YM, .22], [.335, .17, .275]));
  const nz = new T.Group(); nz.position.set(0, .045, .43); nz.add(mesh(ball, M.tan, null, [.075, .042, .05])); for (const s of [-1, 1]) nz.add(mesh(ball, M.nose, [s * .034, -.004, .036], [.017, .013, .016], [0, 0, s * .5])); add(P.up, nz);
  // orejas redondas, a los lados
  P.ears.forEach(e => { only.pudu.push(...e.children.filter(c => c.isMesh)); add(e, mesh(ball, M.fur, [0, .13, 0], [.165, .165, .055])); add(e, mesh(ball, M.ear, [0, .135, .032], [.115, .115, .036])); });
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
  g.position.set(0, .2, -.3); g.userData.noLook = true; g.add(mesh(taper(cv, 46, .062, .036, 9), M.fur), mesh(ball, M.furD, cv.getPointAt(1).toArray(), .04)); P.root.add(g); A.tail = g; g.visible = false;
}
// piezas que agrega el modo mascota (patas): de un personaje o del otro
export function monoOnly(sp, ...o) { A[sp].push(...o); o.forEach(x => { x.visible = sp === SP; }); }

export function setSpecies(sp) {
  SP = sp === 'mono' ? 'mono' : 'pudu'; if (!A) return; const m = SP === 'mono'; P.sp = SP;
  A.pudu.forEach(o => o.visible = !m); A.mono.forEach(o => o.visible = m);
  P.ears.forEach(e => { const s = e.userData.s; e.position.set(s * (m ? .35 : .33), m ? .02 : .2, m ? -.02 : -.06); });
  P.theme.infierno.forEach(t => { if (P.ears.includes(t.parent)) t.position.y = m ? -.2 : 0; });
  P.antlers.forEach((a, i) => { a.geometry = m ? A.tuft[i] : A.antG; const s = i ? 1 : -1; m ? a.position.set(s * .035, .4, .14) : a.position.set(s * .13, .36, .22); m ? a.rotation.set(.25, 0, 0) : a.rotation.set(.45, 0, -s * .35); });
  P.antC = m ? 0x2a140a : 0xe6cf9f; P.antK = m ? .3 : 1; P.M.antler.color.set(P.antC); P.M.antler.sheenColor.set(P.antC).lerp(new T.Color(0xffffff), .45);
  P.lids.forEach(l => { l.material = m ? P.M.tan : P.M.fur; });
  P.furDef = { ...FURS[SP] };
}
// la cola se esconde con los trajes que ya traen la suya o que la guardan
export function monoDress(id) { if (A) A.tail.visible = SP === 'mono' && !['infierno', 'dino', 'astronauta'].includes(id); }
export function monoTick(t, k = 1) { if (A?.tail.visible) A.tail.rotation.set(Math.sin(t * 1.3) * .07, Math.sin(t * 1.9) * .2 * k, Math.sin(t * 2.6) * .08 * k); }
