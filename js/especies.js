// Los personajes que puedes elegir en «Tu pudú». Todos son títeres de fieltro sobre el mismo esqueleto (js/helper.js),
// así heredan animaciones, los 16 trajes, la guata, los músculos y el avance; aquí va lo que hace único a cada uno.
// n: nombre · de/el: con artículo · who: cómo se llama el ayudante · L: letra del traje de súper héroe · fur: colores de fieltro
// ear: dónde nacen las orejas · ant: color de lo que le crece con el cariño (en el pudú, los cuernitos) · bag: cuánto se adelantan las ojeras
// tail: vaivén de la cola [giro, rapidez, ladeo] · feet: tipo de patas en «Tu pudú» · acts: gestos propios (js/pet.js)
export const SPECIES = [
  { id: 'pudu', n: 'pudú', el: 'el pudú', de: 'del pudú', who: 'Pancracio', L: 'P', fur: { fur: 0x9a5a2a, furD: 0x6b3c1c, tan: 0xe8bf88, ear: 0xf0a48a }, ear: [.33, .2, -.06], ant: 0xe6cf9f, feet: 'hoof', acts: ['hola'] },
  { id: 'mono', n: 'mono', el: 'el mono', de: 'del mono', who: 'Pancho', L: 'M', fur: { fur: 0x5a3520, furD: 0x3a2012, tan: 0xe2ac7c, ear: 0xe08c78 }, ear: [.35, .02, -.02], ant: 0x2a140a, bag: 1.13, lid: 'tan', tail: [.2, 1.9, .08], feet: 'mono', acts: ['pecho', 'rasca'] },
  { id: 'puma', n: 'puma', el: 'el puma', de: 'del puma', who: 'Renato', L: 'P', fur: { fur: 0xc4803c, furD: 0x54301a, tan: 0xf7e6cc, ear: 0xe0907c }, ear: [.27, .25, -.03], ant: 0x54301a, tail: [.3, 1.4, .12], feet: 'paw', acts: ['zarpa', 'acicala'] },
  { id: 'pingu', n: 'pingüino', el: 'el pingüino', de: 'del pingüino', who: 'Tomás', L: 'P', fur: { fur: 0x2c3a5e, furD: 0x18203a, tan: 0xf6f2e6, ear: 0xf29aa2 }, ear: [.33, .1, -.02], ant: 0xffc22e, bag: 1.13, feet: 'web', acts: ['aleteo', 'desliza'] },
  { id: 'alpaca', n: 'alpaca', el: 'la alpaca', de: 'de la alpaca', who: 'Amparo', L: 'A', fur: { fur: 0xf0dcba, furD: 0xc7a273, tan: 0xfff3de, ear: 0xf0a096 }, ear: [.24, .3, -.1], ant: 0xe6cba0, tail: [.12, 3, .05], feet: 'hoof', acts: ['escupe', 'rumia'] },
  { id: 'chancho', n: 'chanchito', el: 'el chanchito', de: 'del chanchito', who: 'Porfirio', L: 'C', fur: { fur: 0xf09aa4, furD: 0xc9606e, tan: 0xffbdbc, ear: 0xe0707e }, ear: [.27, .28, .02], ant: 0x7a4048, tail: [.25, 5, .2], feet: 'hoof', acts: ['revuelca', 'husmea'] },
  { id: 'quiltro', n: 'quiltro', el: 'el quiltro', de: 'del quiltro', who: 'Cachupín', L: 'Q', fur: { fur: 0x86705e, furD: 0x4a372c, tan: 0xf6e8d2, ear: 0xdc9488 }, ear: [.29, .25, -.04], ant: 0x4a372c, tail: [.55, 9, .1], feet: 'paw', acts: ['persigue', 'aulla'] },
];
export const spDef = id => SPECIES.find(s => s.id === id) || SPECIES[0];

// Cada constructor usa el kit K de js/mono.js: K.add(padre, pieza) deja la pieza solo para ese personaje; K.mat(color) es un fieltro propio
const V3 = (T, L) => L.map(a => new T.Vector3(...a));
function paws(K, m) { K.P.arms.forEach(a => { const s = a.userData.s; for (let i = -1; i <= 1; i++) K.add(a.userData.hand, K.mesh(K.G.ball, m, [i * .052 + s * .008, -.12 + Math.abs(i) * .016, .03], [.036, .044, .042])); }); }   // deditos redondos
function belly(K, m, s = [.3, .42, .232], z = .2) { K.add(K.P.root, K.mesh(K.G.big, m, [0, .46, z], s)); }
function whisk(K, x, y, z, m) { for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) { const o = K.mesh(K.wire, m, [s * (x + .1), y + i * .03, z], [1, .24, 1], [0, -s * .5, s * (Math.PI / 2 + i * .16)]); K.add(K.P.up, o); } }

export const BUILD = {
  puma(K) {
    const { T, P, M, G, mesh, taper, add, cap, YM } = K, { ball, hemi, hemiD } = G, pink = K.mat(0xd0646a);
    add(P.up, mesh(hemi, M.tan, [0, YM, .22], [.27, .17, .25])); for (const s of [-1, 1]) add(P.up, mesh(ball, M.tan, [s * .1, -.015, .385], [.135, .1, .115]));   // bigotera de gato grande
    add(P.head, mesh(hemiD, M.tan, [0, YM, .22], [.25, .16, .25]));
    add(P.up, mesh(ball, pink, [0, .075, .475], [.07, .042, .04])); add(P.up, mesh(ball, pink, [0, .04, .485], [.022, .04, .025]));
    for (const s of [-1, 1]) { cap(P.up, s * .1, .3, .3, .2, .004, M.tan); cap(P.up, s * .27, -.03, .3, .2, .005, M.furD, .7); for (let i = -1; i <= 1; i++) add(P.up, mesh(ball, M.furD, [s * (.1 + i * .035), -.01 + Math.abs(i) * -.018, .497 - Math.abs(i) * .014], .009)); }   // cejas claras, marca oscura junto al hocico y puntitos
    whisk(K, .15, 0, .43, M.white);
    P.ears.forEach(e => { const s = e.userData.s, g = new T.Group(); g.rotation.z = s * .5; g.add(mesh(ball, M.fur, [0, .1, 0], [.135, .155, .055]), mesh(ball, M.furD, [0, .185, -.012], [.09, .075, .05]), mesh(ball, M.ear, [0, .095, .034], [.085, .105, .03])); add(e, g); });
    const st = new T.ConeGeometry(.03, .13, 6); P.antlers.forEach((a, i) => { const s = i ? 1 : -1; add(a, mesh(st, M.antler, [s * .05, -.02, -.02], [1, .8, 1], [0, 0, -s * .5])); });
    belly(K, M.tan); paws(K, M.fur);
    const g = new T.Group(), cv = new T.CatmullRomCurve3(V3(T, [[0, 0, 0], [.2, -.1, -.2], [.48, -.08, -.26], [.66, .14, -.22], [.66, .42, -.18], [.56, .62, -.15], [.62, .8, -.14]])), n = mesh(taper(cv, 18, .068, .056, 7), M.fur), c2 = new T.CatmullRomCurve3(V3(T, [[.57, .6, -.15], [.575, .7, -.147], [.62, .8, -.14]]));
    g.position.set(0, .2, -.3); g.add(n, mesh(taper(c2, 5, .068, .07, 7), M.furD), mesh(ball, M.furD, [.625, .81, -.14], .07)); return g;
  },
  pingu(K) {
    const { T, P, M, G, mesh, add, cap, YM } = K, { ball, hemi, hemiD } = G, nar = K.mat(0xf08a24), osc = K.mat(0x3a2a26);
    for (const s of [-1, 1]) { cap(P.up, s * .19, .13, .34, .52, .006, M.tan); cap(P.up, s * .32, -.04, .24, .34, .005, M.tan); cap(P.head, s * .16, -.4, .3, .5, .004, M.tan); }   // antifaz blanco y corona oscura
    // pico: arriba con gancho, abajo cuchara
    add(P.up, mesh(ball, M.ear, [0, YM + .075, .36], [.15, .075, .09])); add(P.up, mesh(hemi, nar, [0, YM, .34], [.135, .125, .3])); add(P.up, mesh(ball, osc, [0, YM + .022, .625], [.03, .036, .028])); for (const s of [-1, 1]) add(P.up, mesh(ball, osc, [s * .045, YM + .096, .5], [.012, .008, .022]));
    add(P.head, mesh(hemiD, nar, [0, YM, .32], [.125, .07, .27]));
    // alas de aleta en vez de manos
    P.arms.forEach(a => { const s = a.userData.s, el = a.userData.el, h = a.userData.hand; add(a, mesh(ball, M.fur, [0, -.16, 0], [.125, .22, .062])); add(el, mesh(ball, M.fur, [0, -.13, 0], [.125, .22, .052])); add(h, mesh(ball, M.fur, [-s * .01, -.03, 0], [.095, .17, .045])); add(h, mesh(ball, M.tan, [-s * .005, -.02, -.012], [.07, .14, .042])); });
    P.antlers.forEach((a, i) => { const s = i ? 1 : -1; for (const [r, k] of [[.35, .85], [.75, .65]]) add(a, mesh(K.tuft[i], M.antler, [s * .02, -.02, -.02], [1.1, k, 1.1], [0, 0, -s * r])); });   // penacho amarillo
    { const L = [[.27, -.06], [.385, .02]].map(a => new T.Vector2(...a)); for (let i = 0; i <= 12; i++) { const y = .11 + i * .078; L.push(new T.Vector2(P.apR(y) - .011, y)); } add(P.root, mesh(new T.LatheGeometry(L, 14, -1.02, 2.04), M.tan)); }   // pechera blanca pegada al cuerpo: no atraviesa la ropa
    for (const [a, y] of [[-.5, .83], [.4, .87], [.72, .74], [-.75, .7], [.1, .78]]) { const r = P.apR(y) - .012; add(P.root, mesh(ball, M.furD, [Math.sin(a) * r, y, Math.cos(a) * r], [.018, .018, .006], [0, a, 0])); }
    const g = new T.Group(); g.position.set(0, .1, -.4); for (const s of [-1, 0, 1]) g.add(mesh(new T.ConeGeometry(.07, .26, 8), M.fur, [s * .06, -.02, -.05], [1, 1, .5], [-2.1, 0, s * .3])); return g;
  },
  alpaca(K) {
    const { T, P, M, G, mesh, add, YM } = K, { ball, hemi, hemiD } = G, br = K.mat(0x5e4038);
    add(P.up, mesh(hemi, M.tan, [0, YM, .26], [.205, .19, .29])); add(P.head, mesh(hemiD, M.tan, [0, YM, .26], [.185, .12, .265]));
    add(P.up, mesh(ball, br, [0, .015, .515], [.062, .036, .04])); add(P.up, mesh(ball, br, [0, -.04, .54], [.011, .05, .014])); for (const s of [-1, 1]) add(P.up, mesh(ball, M.nose, [s * .034, .012, .548], [.014, .01, .012], [0, 0, -s * .5]));
    // lana: chasquilla, patillas y nuca esponjosas
    for (const [x, y, z, r] of [[0, .37, .2, .125], [-.13, .36, .16, .115], [.13, .36, .16, .115], [-.07, .43, .1, .12], [.07, .43, .1, .12], [-.25, .33, .05, .11], [.25, .33, .05, .11]]) add(P.up, mesh(ball, M.fur, [x, y, z], r));
    for (const s of [-1, 1]) for (const [x, y, z, r] of [[.38, .1, .02, .11], [.41, -.02, .04, .115]]) add(P.up, mesh(ball, M.fur, [s * x, y, z], r)); for (const s of [-1, 1]) for (const [x, y, z, r] of [[.38, -.17, .07, .12], [.3, -.29, .12, .12], [.13, -.37, .16, .11]]) add(P.head, mesh(ball, M.fur, [s * x, y, z], r));
    P.ears.forEach(e => { const s = e.userData.s, g = new T.Group(); g.rotation.z = s * .72; g.add(mesh(ball, M.fur, [0, .2, 0], [.075, .23, .05]), mesh(ball, M.ear, [0, .2, .026], [.045, .17, .032])); add(e, g); });
    P.eyes.forEach((e, i) => { const s = i ? 1 : -1; for (let k = 0; k < 3; k++) add(e, mesh(K.lash, M.nose, [s * (.055 + k * .034), .118 - k * .03, .075], [1, .8, 1], [.5, 0, -s * (.35 + k * .38)])); });   // pestañas
    P.antlers.forEach((a, i) => { const s = i ? 1 : -1; for (const [x, y, r] of [[.02, .02, .075], [.075, -.01, .06], [-.02, .06, .055]]) add(a, mesh(ball, M.antler, [s * x, y, 0], r)); });   // copete
    P.arms.forEach(a => { for (const [x, z] of [[.045, .035], [-.045, .035], [0, -.05]]) add(a.userData.hand, mesh(ball, M.fur, [x, .06, z], .068)); });   // puños de lana
    const g = new T.Group(); g.position.set(0, .2, -.42); g.add(mesh(ball, M.fur, [0, 0, 0], [.13, .15, .12]), mesh(ball, M.fur, [.05, .08, -.03], .09), mesh(ball, M.fur, [-.05, .07, -.03], .09)); return g;
  },
  chancho(K) {
    const { T, P, M, G, mesh, taper, add, cap, YM } = K, { ball, hemi, hemiD } = G, sp = K.mat(0x8a5058);
    cap(P.up, .19, .15, .34, .5, .005, sp); cap(P.up, -.3, .28, -.1, .36, .004, sp);   // manchas
    add(P.up, mesh(hemi, M.tan, [0, YM, .24], [.27, .13, .215])); add(P.head, mesh(hemiD, M.tan, [0, YM, .24], [.255, .14, .215]));
    add(P.up, mesh(new T.CylinderGeometry(.128, .15, .2, 18), M.tan, [0, .035, .42], [1.12, 1, .92], [Math.PI / 2, 0, 0])); add(P.up, mesh(ball, M.ear, [0, .035, .515], [.138, .113, .035])); for (const s of [-1, 1]) add(P.up, mesh(ball, sp, [s * .046, .035, .545], [.021, .036, .01]));   // jeta
    const tip = new T.ConeGeometry(.115, .2, 14); P.ears.forEach(e => { const s = e.userData.s, g = new T.Group(), t = new T.Group(); g.rotation.set(.3, 0, s * .35); g.add(mesh(ball, M.fur, [0, .09, 0], [.125, .13, .045]), mesh(ball, M.ear, [0, .085, .026], [.08, .09, .03])); t.position.set(0, .17, .012); t.rotation.x = 1.05; t.add(mesh(tip, M.fur, [0, .075, 0], [1, 1, .36])); g.add(t); add(e, g); });   // orejas con la punta caída
    P.antlers.forEach((a, i) => { const s = i ? 1 : -1; for (const [x, r] of [[.01, .3], [-.02, -.25]]) add(a, mesh(K.tuft[i], M.antler, [s * x, -.03, -.04], [.7, .9, .7], [0, 0, -s * r])); });
    belly(K, M.tan, [.31, .43, .235]); P.arms.forEach(a => { for (const s of [-1, 1]) add(a.userData.hand, mesh(ball, sp, [s * .036, -.115, .012], [.04, .05, .055])); });   // pezuñitas
    const L = []; for (let i = 0; i <= 26; i++) { const a = i * .5, k = i / 26; L.push(new T.Vector3(Math.cos(a) * .085 * Math.min(1, k * 4), Math.sin(a) * .085 * Math.min(1, k * 4) + k * .06, -.03 - k * .24)); } const g = new T.Group(); g.position.set(-.18, .26, -.38); g.rotation.set(-.2, .75, 0); g.scale.setScalar(1.25); g.add(mesh(taper(new T.CatmullRomCurve3(L), 34, .032, .016, 5), M.fur)); return g;
  },
  quiltro(K) {
    const { T, P, M, G, mesh, taper, add, cap, YM } = K, { ball, hemi, hemiD } = G, cone = new T.ConeGeometry(.04, .15, 6);
    cap(P.up, .19, .15, .34, .5, .005, M.furD); cap(P.up, 0, .36, .26, .2, .006, M.tan, .7);   // parche en un ojo y lista en la frente
    add(P.up, mesh(hemi, M.tan, [0, YM, .28], [.22, .175, .275])); for (const s of [-1, 1]) add(P.up, mesh(ball, M.tan, [s * .085, -.035, .43], [.115, .085, .115])); add(P.head, mesh(hemiD, M.tan, [0, YM, .26], [.2, .13, .265]));
    add(P.up, mesh(ball, M.nose, [0, .06, .535], [.088, .062, .058])); add(P.up, mesh(ball, M.shine, [-.026, .088, .578], [.018, .01, .01]));
    for (const [x, y, r] of [[0, -.22, .1], [-.085, -.2, .075], [.085, -.2, .075], [-.04, -.27, .07], [.045, -.27, .07], [0, -.31, .055]]) add(P.head, mesh(ball, M.tan, [x, y, .4 + y * .1], [r, r * .95, r * .85]));   // barbita redonda
    for (const s of [-1, 1]) for (const [x, y, z, r] of [[.385, -.12, .1, 2.1], [.375, -.2, .13, 2.5], [.33, -.28, .12, 2.8]]) add(P.head, mesh(cone, M.fur, [s * x, y, z], [1.1, 1, .6], [0, 0, -s * r]));
    P.ears.forEach(e => { const s = e.userData.s, g = new T.Group(); if (s < 0) { g.rotation.z = s * .7; g.add(mesh(new T.ConeGeometry(.13, .36, 16), M.furD, [0, .15, 0], [1, 1, .42]), mesh(new T.ConeGeometry(.08, .25, 14), M.ear, [0, .125, .032], [1, 1, .3])); }   // una parada…
      else { g.rotation.z = s * .25; const f = new T.Group(); f.position.set(0, .15, 0); f.rotation.z = -s * 1.7; g.add(mesh(ball, M.furD, [0, .07, 0], [.105, .12, .05])); f.add(mesh(ball, M.furD, [0, .1, .02], [.1, .17, .045])); g.add(f); } add(e, g); });   // …y otra caída
    P.antlers.forEach((a, i) => { const s = i ? 1 : -1; for (const [x, z, r] of [[.05, -.02, -.6], [.0, -.06, .1], [.03, .03, -.25]]) add(a, mesh(K.tuft[i], M.antler, [s * x, -.02, z], [.9, .85, .9], [0, 0, s * r])); });
    belly(K, M.tan); paws(K, M.tan);
    const g = new T.Group(), cv = new T.CatmullRomCurve3(V3(T, [[0, 0, 0], [-.14, .02, -.18], [-.34, .16, -.22], [-.44, .4, -.18], [-.36, .6, -.14]])); g.position.set(0, .24, -.3); g.add(mesh(taper(cv, 14, .06, .085, 7), M.fur), mesh(ball, M.tan, [-.34, .63, -.135], [.085, .11, .085])); for (const [t, r] of [[.45, 1.5], [.62, 1.1], [.78, .7], [.92, .3]]) { const p = cv.getPointAt(t); g.add(mesh(cone, M.fur, [p.x - .05, p.y + .02, p.z], [1.3, 1.1, .8], [0, 0, r])); } return g;
  },
};
