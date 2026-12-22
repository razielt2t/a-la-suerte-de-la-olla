// «Tu pudú»: modo mascota. El mismo títere del juego, con su ropa y ahora con patas, vive en un claro del bosque.
// Se le da de comer, se baña, se acaricia, se levanta y se lanza lejos, tiene juguetes, duerme y hace cosas por su cuenta.
// Aprende: si lo acarician después de una ocurrencia, la repite más; si lo retan, menos. Eso lo va haciendo tierno o travieso.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
import { lookSet, lookTick, lookNow, lookWide } from './look.js';
import { monoOnly, monoTick, spNow, spD } from './mono.js';
import { SPECIES } from './especies.js';

let api = null, rig = null, P = null, R = null, cv = null, S = null, C = null, el = null, built = false, on = false;
let G, T, W = {}, L = {}, D = null, home = null;
const V = (x, y, z) => new THREE.Vector3(x, y, z), _a = V(0, 0, 0), _b = V(0, 0, 0), _c = V(0, 0, 0);
const cl = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const sg = (t, a, b) => { const x = cl((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };           // sube suave de a a b
const hp = (t, a, b) => t <= a || t >= b ? 0 : Math.sin((t - a) / (b - a) * Math.PI);                        // montículo entre a y b
const FL = .52, MID = 1.05;   // alto de las patas bajo el cuerpo · centro del cuerpo (para girar en el aire)
const sfx = (k, ...a) => api.sfx(k, ...a), buzz = n => api.buzz(n);

/* ---------- estado guardado ---------- */
const DAY = 864e5;
const FRESH = () => ({ v: 1, h: .55, c: .7, e: .85, j: .55, xp: 0, lvl: 1, fat: .15, al: 0, t: Date.now(), sleep: 0, rec: 0, throws: 0, seed: Math.random() * 1e9 | 0, taste: {}, seen: {}, poo: 0, mus: 0, leaf: 0, hurt: 0,
  lk: { baile: 1, flor: 1, canto: 1, salto: 1, hoyo: 1, lengua: 1, pedo: 1, vidrio: 1 } });
const TRICK = { baile: ['💃', 1, 'bailar'], flor: ['🌼', 1, 'regalarte flores'], canto: ['🎵', 1, 'cantar'], salto: ['🤸', 1, 'hacer piruetas'], hoyo: ['🕳️', -1, 'hacer hoyos'], lengua: ['😝', -1, 'sacarte la lengua'], pedo: ['💨', -1, 'tirarse peos'], vidrio: ['👊', -1, 'golpear la pantalla'] };
const need = l => Math.round(8 * Math.pow(l, 1.45));
function catchUp() {   // lo que pasó mientras no estabas (con piso: nunca se enferma ni se muere)
  const h = cl((Date.now() - D.t) / 36e5, 0, 72); D.t = Date.now();
  const fl = (v, d, f) => Math.max(Math.min(v, f), v - d); D.h = fl(D.h, h / 9, .12); D.c = fl(D.c, h / 26, .15); D.j = fl(D.j, h / 8, .2);
  D.e = D.sleep || h > 4 ? Math.min(1, D.e + h / 5) : fl(D.e, h / 14, .2); D.fat = Math.max(0, D.fat - h / 60); D.mus = Math.max(0, (D.mus || 0) - h / 90); D.hurt = Math.max(0, (D.hurt || 0) - h / 8);
  if (h > 3 && Math.random() < .7) D.poo = Math.min(3, (D.poo || 0) + 1); return h;
}
const keepIt = () => { D.t = Date.now(); api.save(); };
function gain(n) { D.xp += n; while (D.xp >= need(D.lvl)) { D.xp -= need(D.lvl); D.lvl++; levelUp(); } hudLvl(); }

/* ---------- dibujos chicos para partículas ---------- */
const TX = {};
function tex(k) {
  if (TX[k]) return TX[k]; const c = document.createElement('canvas'), n = 64; c.width = c.height = n; const x = c.getContext('2d'); x.translate(32, 32); x.lineJoin = x.lineCap = 'round';
  const O = '#2b1408', dot = (r, f, s) => { x.beginPath(); x.arc(0, 0, r, 0, 7); x.fillStyle = f; x.fill(); if (s) { x.strokeStyle = s; x.lineWidth = 4; x.stroke(); } };
  if (k === 'heart') { x.beginPath(); x.moveTo(0, 22); x.bezierCurveTo(-36, -2, -20, -30, 0, -12); x.bezierCurveTo(20, -30, 36, -2, 0, 22); x.fillStyle = '#ff4d6d'; x.strokeStyle = O; x.lineWidth = 5; x.stroke(); x.fill(); x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.ellipse(-10, -9, 5, 3.5, -.6, 0, 7); x.fill(); }
  else if (k === 'star') { x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 11 : 25; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.strokeStyle = O; x.lineWidth = 5; x.stroke(); x.fillStyle = '#ffd35a'; x.fill(); }
  else if (k === 'glint') { const g = x.createRadialGradient(0, 0, 0, 0, 0, 30); g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,250,210,.9)'); g.addColorStop(1, 'rgba(255,240,180,0)'); x.fillStyle = g; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 7 : 31; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); }
  else if (k === 'note' || k === 'z' || k === 'huh' || k === 'bang') { x.font = "400 50px 'Lilita One',system-ui,sans-serif"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeStyle = O; x.lineWidth = 9; const s = { note: '♪', z: 'Z', huh: '?', bang: '!' }[k]; x.strokeText(s, 0, 2); x.fillStyle = { note: '#ffe27a', z: '#bfe0ff', huh: '#ffffff', bang: '#ff6a4d' }[k]; x.fillText(s, 0, 2); }
  else if (k === 'drop') { x.beginPath(); x.moveTo(0, -24); x.bezierCurveTo(20, 4, 16, 22, 0, 22); x.bezierCurveTo(-16, 22, -20, 4, 0, -24); x.fillStyle = '#7ccbff'; x.fill(); x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.ellipse(-6, 6, 3, 7, .3, 0, 7); x.fill(); }
  else if (k === 'bub') { x.beginPath(); x.arc(0, 0, 25, 0, 7); x.fillStyle = 'rgba(200,235,255,.28)'; x.fill(); x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 3; x.stroke(); x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.ellipse(-10, -11, 6, 4, -.7, 0, 7); x.fill(); }
  else if (k === 'dirt') dot(17, '#6a4326', '#3d2412'); else if (k === 'crumb') dot(14, '#f0c27a', '#9a6a30'); else if (k === 'conf') { x.fillStyle = '#fff'; x.fillRect(-10, -16, 20, 32); }
  else if (k === 'leaf') { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(0, 0, 9, 22, 0, 0, 7); x.fill(); }
  else { const g = x.createRadialGradient(0, 0, 2, 0, 0, 30); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.6, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-32, -32, 64, 64); }   // puff
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return TX[k] = t;
}
const PT = []; let ptI = 0;
function part(k, p, o = {}) {
  const q = PT[ptI = (ptI + 1) % PT.length]; q.on = true; q.k = k; q.t = 0; q.life = o.life || 1; q.s = o.s || .2; q.g = o.g || 0; q.gr = o.grow || 0; q.sp = o.spin || 0; q.sw = o.sway || 0; q.ph = Math.random() * 7; q.fl = o.floor; q.hold = o.hold || 0;
  q.v.set(o.vx || 0, o.vy || 0, o.vz || 0); q.m.position.copy(p); q.m.material.map = tex(k); q.m.material.color.set(o.c || 0xffffff); q.m.material.rotation = o.rot || 0; q.m.material.opacity = 1; q.m.visible = true; q.m.scale.setScalar(q.s); q.m.renderOrder = o.top ? 20 : 5; q.m.material.depthTest = !o.top; return q;
}
const burst = (k, p, n, sp, o = {}) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, u = rnd(.4, 1) * sp; part(k, p, { vx: Math.cos(a) * u, vy: rnd(.3, 1) * sp * (o.up || 1), vz: Math.sin(a) * u * .5, g: 5, life: rnd(.6, 1.1), s: rnd(.7, 1.2) * (o.s0 || .16), spin: rnd(-6, 6), ...o }); } };
function parts(dt) {
  for (const q of PT) { if (!q.on) continue; q.t += dt; const m = q.m; if (q.t >= q.life) { q.on = false; m.visible = false; continue; }
    q.v.y -= q.g * dt; m.position.addScaledVector(q.v, dt); if (q.sw) m.position.x += Math.sin(q.t * 3 + q.ph) * q.sw * dt; if (q.fl != null && m.position.y < q.fl) { m.position.y = q.fl; q.v.set(0, 0, 0); }
    const k = q.t / q.life, s = q.s * (1 + q.gr * k) * Math.min(1, q.t * 14 + .3); m.scale.setScalar(s); m.material.opacity = Math.min(1, (1 - k) * 3); m.material.rotation += q.sp * dt; }
}

/* ---------- escena ---------- */
const M = {};
function mats() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#dedede'; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 700; i++) { const v = Math.random() < .5 ? 255 : 170 + Math.random() * 50; x.strokeStyle = `rgba(${v},${v},${v},.5)`; x.beginPath(); const a = Math.random() * 7, px = Math.random() * 128, py = Math.random() * 128; x.moveTo(px, py); x.lineTo(px + Math.cos(a) * 5, py + Math.sin(a) * 5); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; M.tx = t; const g = t.clone(); g.repeat.set(26, 26); g.needsUpdate = true;
  const f = (k, col, o) => M[k] = new THREE.MeshLambertMaterial({ color: col, map: t, ...o });
  f('grass', 0x7fb457, { map: g }); f('h1', 0x6fa35a); f('h2', 0x5c9270); f('h3', 0x6c9aa8); f('snow', 0xf6f8ff); f('rock', 0x8f8aa0); f('pine', 0x3f7a45); f('pine2', 0x558f4a); f('trunk', 0x7a4f30); f('wood', 0xb9773c); f('wood2', 0x8c5527); f('roof', 0xc8412f); f('white', 0xfffaf0); f('red', 0xe0322b); f('yel', 0xffce4a); f('blue', 0x3f7fd0); f('pink', 0xf58ab4); f('dark', 0x33231a); f('poo', 0x7a4a26); f('steel', 0xb8c4d2); f('hoof', 0x3a2618); f('card', 0xcf9a5c); f('tape', 0xeadfc6); f('green', 0x3d9a4c); f('tuft', 0x96c765); f('cloud', 0xffffff, { map: null });
  M.win = new THREE.MeshBasicMaterial({ color: 0x6a4a2c }); M.water = new THREE.MeshLambertMaterial({ color: 0x8fd6ff, transparent: true, opacity: .8 }); M.shade = new THREE.MeshBasicMaterial({ color: 0x1c2a10, transparent: true, opacity: .3, depthWrite: false }); M.hole = new THREE.MeshBasicMaterial({ color: 0x24140a });
}
let ball, box, cone, cyl;
const mk = (g, m, p, s, r) => { const o = new THREE.Mesh(g, m); if (p) o.position.set(...p); if (s != null) typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s); if (r) o.rotation.set(...r); return o; };
const grp = (par, p, ...ch) => { const g = new THREE.Group(); if (p) g.position.set(...p); ch.forEach(c => g.add(c)); par?.add(g); return g; };
function skyTex(stops) { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256); stops.forEach(([k, v]) => g.addColorStop(k, v)); x.fillStyle = g; x.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function starTex() { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#0d1638'); g.addColorStop(.62, '#2c3a78'); g.addColorStop(1, '#5a5a9a'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 170; i++) { x.fillStyle = `rgba(255,250,225,${rnd(.3, 1)})`; x.beginPath(); x.arc(Math.random() * 512, Math.random() * 380, rnd(.5, 1.7), 0, 7); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function scene() {
  S = new THREE.Scene(); C = new THREE.PerspectiveCamera(34, 1, .1, 140); mats();
  ball = new THREE.SphereGeometry(1, 18, 12); box = new THREE.BoxGeometry(1, 1, 1); cone = new THREE.ConeGeometry(1, 1, 12); cyl = new THREE.CylinderGeometry(1, 1, 1, 18);
  L.hemi = new THREE.HemisphereLight(0xfff6e6, 0x8a7a55, 1.25); L.sun = new THREE.DirectionalLight(0xfff0d2, 2.1); L.sun.position.set(-3, 6, 6); L.rim = new THREE.DirectionalLight(0xfff0d8, 1.1); L.rim.position.set(2, 3, -5); S.add(L.hemi, L.sun, L.rim);
  const sky = mk(new THREE.PlaneGeometry(190, 95), new THREE.MeshBasicMaterial({ map: skyTex([[0, '#4fa9e8'], [.55, '#a9dcf5'], [.8, '#fdf0cf'], [1, '#fdf0cf']]), depthWrite: false }), [0, 18, -90]); sky.renderOrder = -10; S.add(sky);
  W.night = mk(new THREE.PlaneGeometry(190, 95), new THREE.MeshBasicMaterial({ map: starTex(), transparent: true, opacity: 0, depthWrite: false }), [0, 18, -89]); W.night.renderOrder = -9; S.add(W.night);
  W.sun = mk(ball, new THREE.MeshBasicMaterial({ color: 0xffe9a0 }), [-9, 17, -70], 2.6); W.moon = mk(ball, new THREE.MeshBasicMaterial({ color: 0xf4f0dc }), [8, 17, -70], 2.1); S.add(W.sun, W.moon);
  S.add(mk(new THREE.CircleGeometry(60, 40), M.grass, [0, 0, -18], null, [-Math.PI / 2, 0, 0]));
  for (const [x, h, w] of [[-24, 15, 13], [-9, 20, 14], [8, 16, 12], [23, 21, 15]]) { S.add(mk(cone, M.rock, [x, h / 2 - 2, -62], [w, h, 5])); S.add(mk(cone, M.snow, [x, h - 2 - h * .17, -61], [w * .345, h * .345, 2.3])); }   // cordillera
  for (const [x, z, w, h, m] of [[-13, -36, 14, 6, 'h3'], [12, -38, 16, 7, 'h3'], [-9, -24, 11, 4, 'h2'], [10, -22, 12, 3.6, 'h2'], [0, -30, 13, 4.4, 'h2'], [-8, -14, 8, 1.9, 'h1'], [8.5, -13, 8, 2.1, 'h1']]) S.add(mk(ball, M[m], [x, -.4, z], [w, h, 5]));
  const tree = (x, z, s, y = 0) => { const g = grp(S, [x, y, z]); g.scale.setScalar(s); g.add(mk(cyl, M.trunk, [0, 1.1, 0], [.12, 2.2, .12])); for (const [h, r] of [[1.7, .95], [2.2, .78], [2.65, .55]]) g.add(mk(cone, h > 2 ? M.pine2 : M.pine, [0, h, 0], [r, .5, r])); };   // araucarias
  tree(-2.5, -4.6, 1.25); tree(-4.6, -7.5, 1.5); tree(3.9, -8.5, 1.6); tree(5.6, -6, 1.3); tree(-7, -12, 1.5, 1); tree(7.5, -13, 1.6, 1.2); tree(1.2, -15, 1.1);
  { const h = grp(S, [2.35, 0, -4.4]); h.rotation.y = -.35; h.add(mk(box, M.wood, [0, .75, 0], [1.9, 1.5, 1.4])); { const sp = new THREE.Shape([[-.95, 0], [.95, 0], [0, .95]].map(a => new THREE.Vector2(...a))); h.add(mk(new THREE.ExtrudeGeometry(sp, { depth: 1.38, bevelEnabled: false }), M.wood, [0, 1.5, -.69])); for (const s of [-1, 1]) h.add(mk(box, M.roof, [s * .56, 1.94, 0], [1.58, .13, 1.72], [0, 0, -s * .785])); }
    h.add(mk(box, M.dark, [-.35, .5, .71], [.62, 1, .04])); h.add(mk(ball, M.dark, [-.35, 1, .69], [.31, .31, .04])); W.win = mk(box, M.win, [.5, .85, .72], [.42, .42, .03]); h.add(W.win, mk(box, M.white, [.5, .85, .735], [.05, .46, .03]), mk(box, M.white, [.5, .85, .735], [.46, .05, .03])); h.add(mk(box, M.wood2, [.55, 2.3, -.1], [.24, .7, .24])); W.house = h; }
  W.clouds = [[-6, 12, -44, 1], [5, 14.5, -48, 1.3], [13, 10.5, -42, .9]].map(([x, y, z, s]) => { const g = grp(S, [x, y, z]); for (const [a, b, r] of [[-1.5, 0, 1], [0, .4, 1.4], [1.5, 0, 1.05], [.6, -.3, 1.2]]) g.add(mk(ball, M.cloud, [a, b, 0], [r * 1.2, r * .75, r * .6])); g.scale.setScalar(s); return g; });
  // pasto en matas, piedras del sendero y cerco
  { const n = 150, im = new THREE.InstancedMesh(new THREE.ConeGeometry(.035, .24, 4), M.tuft, n * 3), o = new THREE.Object3D(); let k = 0; for (let i = 0; i < n; i++) { const a = i * 2.4, d = 1.3 + Math.sqrt(i) * .62, x = Math.cos(a) * d, z = Math.sin(a) * d * .75 - 1.6; if (z > .1) continue; for (let j = -1; j < 2; j++) { o.position.set(x + j * .055, .1, z); o.rotation.set(0, a, -j * .32); o.scale.setScalar(.75 + (i % 5) * .11); o.updateMatrix(); im.setMatrixAt(k++, o.matrix); } } im.count = k; im.frustumCulled = false; S.add(im); }
  for (const [x, z, r] of [[1.5, -3.2, .26], [1.05, -2.55, .22], [1.35, -1.95, .24], [.95, -1.4, .2], [1.2, 1.35, .17], [-1.3, 1.5, .2]]) S.add(mk(ball, M.rock, [x, .01, z], [r * 1.25, .05, r]));
  for (let i = 0; i < 7; i++) { const x = -5.2 + i * .82; S.add(mk(box, M.white, [x, .42, -5.6], [.14, .84, .06]), mk(cone, M.white, [x, .9, -5.6], [.1, .16, .05])); } S.add(mk(box, M.white, [-2.7, .32, -5.63], [5.4, .09, .04]), mk(box, M.white, [-2.7, .62, -5.63], [5.4, .09, .04]));
  // flores: aparecen más cuando es tierno; hongos cuando es travieso
  W.fl = []; W.mu = []; const pg = new THREE.SphereGeometry(1, 8, 6);
  for (let i = 0; i < 18; i++) { const a = i * 2.4, d = 1.5 + (i % 6) * .62, x = Math.cos(a) * d * 1.25, z = -Math.abs(Math.sin(a) * d) - .6 + (i % 5 === 0 ? 1.5 : 0), g = grp(S, [x, 0, z]); g.add(mk(cyl, M.pine2, [0, .11, 0], [.012, .22, .012])); const c = M[['pink', 'yel', 'white', 'blue'][i % 4]]; for (let k = 0; k < 5; k++) g.add(mk(pg, c, [Math.cos(k * 1.257) * .055, .24, Math.sin(k * 1.257) * .055], [.04, .02, .04])); g.add(mk(pg, i % 4 === 1 ? M.white : M.yel, [0, .25, 0], .03)); g.scale.setScalar(1.5); g.userData.p = i / 18; W.fl.push(g); }
  for (let i = 0; i < 9; i++) { const a = i * 2.1 + .5, d = 1.7 + (i % 4) * .7, g = grp(S, [Math.cos(a) * d * 1.2, 0, -Math.abs(Math.sin(a) * d) - .5]); g.add(mk(cyl, M.white, [0, .08, 0], [.035, .16, .035]), mk(ball, M.red, [0, .16, 0], [.11, .075, .11]), mk(pg, M.white, [.04, .215, .06], .018), mk(pg, M.white, [-.05, .2, .06], .018)); g.userData.p = i / 9; W.mu.push(g); }
  for (let i = 0; i < 70; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); m.visible = false; S.add(m); PT.push({ m, v: V(0, 0, 0), on: false }); }
  W.sh = mk(new THREE.CircleGeometry(1, 28), M.shade, [0, .012, 0], .5, [-Math.PI / 2, 0, 0]); S.add(W.sh);
  props();
}
const shade = () => { const m = mk(W.sh.geometry, M.shade.clone(), [0, .011, 0], .2, [-Math.PI / 2, 0, 0]); m.visible = false; S.add(m); return m; };
function glove(r, p, rot) { const g = grp(null, p); if (rot) g.rotation.set(...rot); g.add(mk(ball, M.red, [0, r * .35, 0], [r, r * 1.05, r * .95]), mk(ball, M.red, [-r * .75, r * .1, r * .35], [r * .38, r * .5, r * .4]), mk(cyl, M.white, [0, -r * .62, 0], [r * .62, r * .45, r * .62])); return g; }
function props() {
  // pelota
  { const g = grp(S); g.add(mk(ball, M.white, null, .25)); for (let i = 0; i < 3; i++) { const b = mk(new THREE.SphereGeometry(1, 8, 12, i * 2.094, 1.047), M[['red', 'blue', 'yel'][i]], null, .2535); g.add(b); } g.visible = false; W.ball = { g, p: g.position, v: V(0, 0, 0), on: false, sh: shade(), r: .25, n: 0 }; }
  // trompo de madera
  { const g = grp(S), top = grp(g); top.add(mk(new THREE.LatheGeometry([[0, 0], [.03, .05], [.2, .24], [.24, .34], [.2, .42], [.06, .46], [.05, .56], [0, .58]].map(a => new THREE.Vector2(...a)), 20), M.wood)); for (const [y, r, m] of [[.3, .238, 'red'], [.37, .235, 'blue']]) top.add(mk(new THREE.TorusGeometry(r, .016, 6, 24), M[m], [0, y, 0], null, [Math.PI / 2, 0, 0])); top.add(mk(ball, M.yel, [.19, .36, .1], .035)); g.visible = false; W.top = { g, top, on: false, t: 0, sh: shade() }; }
  // caja
  { const g = grp(S); const side = (p, r) => g.add(mk(box, M.card, p, [1.15, .95, .04], r)); side([0, .475, .55]); side([0, .475, -.55]); side([.555, .475, 0], [0, Math.PI / 2, 0]); side([-.555, .475, 0], [0, Math.PI / 2, 0]); g.add(mk(box, M.tape, [0, .475, .575], [.16, .95, .01]));
    const f = [-1, 1].map(s => { const p = grp(g, [s * .575, .95, 0]); p.add(mk(box, M.card, [-s * .287, 0, 0], [.575, .035, 1.13])); p.userData.s = s; return p; }); g.visible = false; W.box = { g, f, open: 0, to: 0, on: false, sh: shade() }; }
  // volantín
  { const g = grp(S), k = grp(g); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([0, .5, 0, -.42, .05, 0, 0, -.5, 0, 0, .5, 0, 0, -.5, 0, .42, .05, 0], 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(Array(6).fill([0, 0, 1]).flat(), 3)); q.setAttribute('color', new THREE.Float32BufferAttribute([...Array(3).fill([.9, .16, .13]).flat(), ...Array(3).fill([.13, .36, .8]).flat()], 3)); k.add(new THREE.Mesh(q, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }))); k.add(mk(ball, M.white, [0, .12, .02], [.09, .09, .02]));
    const tail = [0, 1, 2, 3, 4].map(i => { const m = mk(cone, M[i % 2 ? 'yel' : 'white'], [0, -.62 - i * .16, 0], [.05, .1, .02]); k.add(m); return m; }); const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(27), 3)); const line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xffffff })); line.frustumCulled = false; g.add(line); g.visible = false; W.kite = { g, k, tail, line, x: 0, y: 3, vx: 0, vy: 0, wind: 0, on: false }; }
  // tina
  { const g = grp(S); const st = new THREE.CylinderGeometry(.92, .78, .72, 22, 1, true); const m = M.wood.clone(); m.side = THREE.DoubleSide; g.add(mk(st, m, [0, .36, 0])); for (const y of [.18, .56]) g.add(mk(new THREE.TorusGeometry(y > .4 ? .905 : .84, .025, 6, 30), M.steel, [0, y, 0], null, [Math.PI / 2, 0, 0])); W.water = mk(new THREE.CircleGeometry(.88, 28), M.water, [0, .58, 0], null, [-Math.PI / 2, 0, 0]); g.add(W.water);
    const dk = grp(g, [.55, .66, .5]); dk.add(mk(ball, M.yel, null, [.13, .1, .16]), mk(ball, M.yel, [0, .13, .06], .085), mk(cone, M.roof, [0, .12, .16], [.035, .07, .02], [Math.PI / 2, 0, 0]), mk(ball, M.dark, [.05, .16, .125], .014), mk(ball, M.dark, [-.05, .16, .125], .014)); W.duck = dk; g.visible = false; W.tub = { g, k: 0, on: false }; }
  { const g = grp(S); g.add(mk(box, M.yel, null, [.36, .24, .16])); for (let i = 0; i < 9; i++) g.add(mk(ball, M.white, [rnd(-.18, .18), rnd(-.1, .16), .08], rnd(.03, .06))); g.visible = false; W.sponge = g; }
  { const g = grp(S); g.add(mk(cyl, M.steel, [0, 0, 0], [.24, .1, .24]), mk(cyl, M.steel, [.0, .34, 0], [.04, .6, .04]), mk(cone, M.steel, [0, .1, 0], [.16, .16, .16])); g.visible = false; W.shower = g; }
  // cama, flor, paraguas, cóndor, platillo, mariposa, globo, hoyo
  { const g = grp(S); g.add(mk(ball, M.red, [0, .12, 0], [1.25, .2, .62]), mk(ball, M.white, [-.85, .3, 0], [.36, .17, .42])); g.visible = false; W.bed = { g, k: 0 }; }
  { const g = grp(null); g.add(mk(cyl, M.pine2, [0, .2, 0], [.018, .42, .018])); for (let k = 0; k < 6; k++) g.add(mk(ball, M.pink, [Math.cos(k * 1.047) * .085, .44, Math.sin(k * 1.047) * .085], [.07, .035, .07])); g.add(mk(ball, M.yel, [0, .46, 0], .05)); W.flower = g; g.visible = false; }
  { const g = grp(null); for (let i = 0; i < 8; i++) g.add(mk(new THREE.SphereGeometry(1, 4, 6, i * Math.PI / 4, Math.PI / 4, 0, Math.PI / 2), M[i % 2 ? 'white' : 'red'], [0, 1.15, 0], [.95, .55, .95])); g.children.forEach(o => { o.material = o.material.clone(); o.material.side = THREE.DoubleSide; }); g.add(mk(cyl, M.dark, [0, .75, 0], [.022, 1.7, .022])); W.umb = g; g.visible = false; }
  { const g = grp(S), dk = M.dark; g.add(mk(ball, dk, null, [.42, .22, .3]), mk(ball, M.white, [-.42, .1, 0], [.12, .1, .13]), mk(ball, M.pink, [-.55, .16, 0], .1), mk(cone, M.yel, [-.68, .14, 0], [.04, .14, .04], [0, 0, Math.PI / 2]), mk(ball, M.white, [-.6, .2, .08], .03), mk(cone, dk, [.55, .02, 0], [.2, .45, .06], [0, 0, 1.6])); const w = [-1, 1].map(s => { const p = grp(g, [0, .1, s * .15]); p.add(mk(ball, dk, [0, 0, s * .75], [.26, .035, .8]), mk(ball, M.white, [.05, .02, s * .5], [.14, .03, .35])); p.userData.s = s; return p; }); g.visible = false; g.scale.setScalar(1.1); W.condor = { g, w }; }
  { const g = grp(S); g.add(mk(ball, M.steel, null, [1.25, .26, 1.25]), mk(ball, new THREE.MeshLambertMaterial({ color: 0xa8f0c8, transparent: true, opacity: .75 }), [0, .2, 0], [.55, .45, .55])); W.ulights = [...Array(8)].map((_, i) => { const m = mk(ball, new THREE.MeshBasicMaterial({ color: 0xffe25a }), [Math.cos(i * .785) * 1.05, -.1, Math.sin(i * .785) * 1.05], .09); g.add(m); return m; }); W.beam = mk(new THREE.CylinderGeometry(.35, 1.05, 1, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xc8ffb0, transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false }), [0, 0, 0]); S.add(W.beam); W.beam.visible = false; g.visible = false; W.ufo = g; }
  { const g = grp(S); const w = [-1, 1].map(s => { const p = grp(g); p.add(mk(ball, M.yel, [s * .09, .03, 0], [.09, .075, .008]), mk(ball, M.pink, [s * .07, -.05, 0], [.06, .05, .008])); p.userData.s = s; return p; }); g.add(mk(ball, M.dark, null, [.014, .07, .014])); g.scale.setScalar(.62); g.visible = false; W.fly = { g, w, on: false }; }
  { const g = grp(S); g.add(mk(ball, M.red, [0, .5, 0], [.4, .48, .4]), mk(cone, M.red, [0, .02, 0], [.07, .1, .07]), mk(cyl, M.white, [0, -.35, 0], [.01, .7, .01]), mk(box, M.yel, [0, -.85, 0], .36), mk(box, M.red, [0, -.85, 0], [.07, .37, .37]), mk(box, M.red, [0, -.85, 0], [.37, .37, .07])); g.scale.setScalar(.72); g.visible = false; W.gift = { g, on: false }; }
  { const g = grp(S); g.add(mk(new THREE.CircleGeometry(.36, 24), M.hole, [0, .015, 0], [1, .8, 1], [-Math.PI / 2, 0, 0]), mk(ball, M.poo, [.42, .02, -.1], [.26, .16, .2]), mk(ball, M.poo, [-.38, .02, -.16], [.2, .1, .16])); g.visible = false; W.hole = { g, t: 0 }; }
  { const g = grp(S); for (const s of [-1, 1]) g.add(glove(.34, [s * .34, 0, s * .08], [0, 0, -s * .35])); g.visible = false; W.gloves = g; }
  W.poos = [];
  W.foods = [];
}
/* ---------- el cuerpo completo: lo que el títere del juego no tenía ---------- */
function body() {
  const F = P.M; W.bodyG = grp(P.root);
  W.bodyG.add(new THREE.Mesh(new THREE.LatheGeometry([[0, 1.12], [.15, 1.09], [.2, 1.01], [.3, .93], [.38, .8], [.42, .55], [.44, .3], [.41, .1], [.3, -.04], [.14, -.1], [0, -.11]].map(a => new THREE.Vector2(...a)), 26), F.fur));
  const cola = mk(ball, F.tan, [0, .12, -.42], [.1, .13, .09]); W.bodyG.add(cola); monoOnly('pudu', cola);   // colita
  W.legs = [-1, 1].map(s => { const g = grp(W.bodyG, [s * .2, .06, .02]); g.add(mk(new THREE.CapsuleGeometry(.12, .32, 4, 10), F.fur, [0, -.2, 0])); const ft = grp(g, [0, -.49, .05]), pz = grp(ft), pm = grp(ft); pz.add(mk(ball, M.hoof, [-.045, 0, .03], [.075, .085, .13]), mk(ball, M.hoof, [.045, 0, .03], [.075, .085, .13]));
    pm.add(mk(ball, F.tan, [0, -.02, .05], [.105, .065, .17]), mk(ball, F.tan, [-s * .115, -.03, .06], [.042, .04, .085], [0, -s * .55, 0])); for (let i = -1; i <= 1; i++) pm.add(mk(ball, F.tan, [s * .012 + i * .058, -.03, .2 - Math.abs(i) * .018], [.034, .036, .05])); monoOnly(['pudu', 'alpaca', 'chancho'], pz); monoOnly('mono', pm);
    const pp = grp(ft), pw = grp(ft), or = P.webM ||= F.felt(0xf08a24); pp.add(mk(ball, F.tan, [0, -.01, .05], [.115, .08, .15])); for (let i = -1; i <= 1; i++) pp.add(mk(ball, F.tan, [i * .066, -.02, .17 - Math.abs(i) * .02], [.045, .05, .055])); pw.add(mk(ball, or, [0, -.04, .06], [.12, .042, .16])); for (let i = -1; i <= 1; i++) pw.add(mk(ball, or, [i * .075, -.045, .19 - Math.abs(i) * .025], [.036, .03, .075], [0, i * .3, 0])); monoOnly(['puma', 'quiltro'], pp); monoOnly('pingu', pw);
    const wl = grp(g); for (let i = 0; i < 5; i++) wl.add(mk(ball, F.fur, [Math.sin(i * 1.257) * .075, -.33, Math.cos(i * 1.257) * .075], .085)); monoOnly('alpaca', wl);   // pezuñas · pies con dedos y pulgar
     g.userData.ft = ft; return g; });
  P.legs = W.legs;
  // espuma
  W.foam = []; const fm = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x334455, emissiveIntensity: .35 });
  for (let i = 0; i < 34; i++) { const hd = i % 2, a = i * 2.4, m = mk(ball, fm, null, .1); if (hd) { const y = -.25 + (i % 9) / 9 * .62, r = Math.sqrt(Math.max(.02, .185 - y * y)); m.position.set(Math.sin(a) * r, y, Math.cos(a) * r * 1.05); (y > -.1 ? P.up : P.head).add(m); } else { const y = .15 + (i % 11) / 11 * .75, r = .43; m.position.set(Math.sin(a) * r, y, Math.cos(a) * r); W.bodyG.add(m); } m.userData.r = rnd(.09, .17); m.userData.noLook = true; if (!hd) m.userData.p0 = m.position.clone(); m.visible = false; W.foam.push(m); }
  W.lash = P.eyes.map(e => { const g = grp(e); g.add(mk(new THREE.TorusGeometry(.078, .0135, 6, 18, Math.PI), M.dark, [0, -.03, .128])); g.visible = false; return g; });   // rayita del ojo cerrado
  W.stars = grp(null); for (let i = 0; i < 4; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex('star'), depthWrite: false })); s.scale.setScalar(.17); s.userData.a = i * 1.571; W.stars.add(s); } P.head.add(W.stars); W.stars.position.y = .62; W.stars.visible = false;
  W.snot = mk(ball, new THREE.MeshLambertMaterial({ color: 0xbfe8ff, transparent: true, opacity: .6 }), [.07, .03, .56], .01); W.snot.visible = false; P.up.add(W.snot);
  W.gloveP = P.arms.map(a => { const g = glove(.17, [0, -.03, 0], [Math.PI, 0, 0]); g.visible = false; a.userData.hand.add(g); return g; });
  P.arms[1].userData.hand.add(W.flower); W.flower.position.set(0, -.08, .08); W.flower.rotation.x = 1.3; P.arms[1].userData.hand.add(W.umb); W.umb.position.set(0, 0, .05);
}

/* ---------- pose ---------- */
const BASE = { y: 0, sq: 0, rx: 0, ry: 0, rz: 0, hx: 0, hy: 0, hz: 0, a0z: .3, a0x: -.25, a0e: .55, a1z: .3, a1x: -.25, a1e: .55, l0: 0, l1: 0, lz: .04, ear: 0, lid: -.95, slant: 0, brow: 0, btilt: 0, mouth: 0, px: 0, py: 0, eyeS: 1, tng: 0 };
const cur = { ...BASE }, PO = { ...BASE };
const q = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, spin: 0, roll: 0, rollT: 0, tw: 0, twv: 0, sqv: 0, sq: 0, earA: 0, earV: 0, pvy: 0, py: 0, wag: 0 };   // cuerpo en el mundo
let lkT = 0, act = null, mode = 'idle', T0 = 0, clock = 0, idleT = 2, surT = 22, blinkT = 2, blink = 0, look = { x: 0, y: 0, t: 0 }, walk = null, tk = null, cool = 0, night = 0, mood = '', lastTouch = 0, shake = 0, boundX = 1, camZ = 8, camK = 0, upset = 0, tired = 0, idleSay = 9, kissT = 0;
const grow = () => .86 + .14 * Math.min(1, (D.lvl - 1) / 7);
const headW = (o = _a) => P.head.getWorldPosition(o), noseW = (o = _a) => P.up.localToWorld(o.set(0, .02, .5)), mouthW = (o = _a) => P.head.localToWorld(o.set(0, -.12, .48)), bellyW = (o = _a) => P.root.localToWorld(o.set(0, .42, .4 * lookWide(.42)));

function idlePose(o, t) {
  o.sq = Math.sin(t * 2.4) * .014; o.a0x += Math.sin(t * 1.7) * .05; o.a1x += Math.sin(t * 1.7 + 1.2) * .05; o.hz = Math.sin(t * 1.1) * .035; o.rz = Math.sin(t * .9) * .015;
  if (look.t > 0) { o.px = cl(look.x, -1, 1); o.py = cl(look.y, -1, 1); o.hy = cl(look.x, -1, 1) * .5; o.hx = -cl(look.y, -1, 1) * .28; } else { const k = Math.tanh(4 * Math.sin(t * .37)) ; o.hy = k * .22; o.px = k * .4; }
  const w = Math.sin(t * .6); if (w > .93) o.ear += Math.sin(t * 38) * .12;                       // sacudón de oreja
  if (D.h < .28) { o.a0z = o.a1z = .12; o.a0x = o.a1x = -.75 + Math.sin(t * 3) * .1; o.a0e = o.a1e = 1.3; o.btilt = .35; o.brow = .4; o.hx += .1; }   // se soba la guata
  if (D.e < .25) { o.lid = -.15 + Math.sin(t * .8) * .2; o.hx += .14; o.ear -= .25; }
  if (D.j < .25) { o.brow = .5; o.btilt = .45; o.ear -= .3; o.hx += .1; }
  if (D.al < -.35) { o.slant += .12; o.btilt -= .22; } if (D.j > .7 && D.h > .4) { o.ear += .12; o.mouth = .1; }
  if (upset > 0) { o.btilt = -.6; o.brow = -.5; o.slant = .2; o.a0z = o.a1z = .1; o.a0x = o.a1x = -1; o.a0e = o.a1e = 1.75; o.l0 = Math.max(0, Math.sin(t * 9)) * -.3; }
}
const laugh = (o, t) => { o.lid = 1.45; o.mouth = .7 + Math.sin(t * 24) * .2; o.brow = .8; o.ear += Math.sin(t * 24) * .08; o.hx -= .12; };
const shut = o => { o.lid = 1.45; }, happy = o => { o.lid = 1.45; o.brow = .7; o.mouth = Math.max(o.mouth, .25); };
const wavyArms = (o, t, k = 1) => { o.a0z = o.a1z = 2.4; o.a0z += Math.sin(t * 17) * .3 * k; o.a1z -= Math.sin(t * 17 + 1) * .3 * k; o.a0x = o.a1x = -.2; o.a0e = o.a1e = .3; };
const kick = (o, t, a = .7, w = 15) => { o.l0 = Math.sin(t * w) * a; o.l1 = -Math.sin(t * w) * a; };
const say = (m, d = .7) => sfx('voice', 'pudu', m, d);
const dust = (n = 6) => burst('puff', _c.set(q.x, .08, q.z + .1), n, 1.1, { up: .4, g: 0, c: 0xe8dcc0, s0: .3, grow: .8, life: .5 });

/* Cada gesto: d = duración · f(pose, u segundos) · ev = [segundo, qué pasa] · end */
const ACT = {
  hola: { d: 2.1, f(o, u) { o.a1z = 2.5 + Math.sin(u * 13) * .35 * sg(u, .1, .3); o.a1x = -.2; o.a1e = .25; o.y = hp(u, 0, .35) * .3 + hp(u, .35, .7) * .2; o.mouth = .4; o.brow = .7; o.hz = Math.sin(u * 6) * .1; }, ev: [[.05, () => say('cheer', .7)], [.35, () => land(.5)], [.7, () => land(.4)]] },
  si: { d: .7, f(o, u) { happy(o); o.hx = Math.sin(u * 18) * .18; } },
  no: { d: .9, f(o, u) { shut(o); o.hy = Math.sin(u * 18) * .5; o.btilt = -.3; }, ev: [[.05, () => say('nervous', .5)]] },
  salto: { d: 1.7, f(o, u) { const c = sg(u, 0, .3) - sg(u, .3, .38); o.sq = -.3 * c + hp(u, .35, .7) * .16; o.a0z = o.a1z = .3 + 2.1 * sg(u, .3, .45); o.y = hp(u, .35, 1.2) * 1.15; o.l0 = o.l1 = -hp(u, .4, 1.15) * 1.1; q.roll = -sg(u, .42, 1.14) * Math.PI * 2; o.lid = u > .4 && u < 1.1 ? 1.45 : -.95; o.mouth = u > 1.25 ? .6 : .2; }, ev: [[.34, () => { sfx('boing'); say('cheer', .8); }], [1.2, () => { land(1.3); burst('star', bellyW(_b), 5, 2.4); }]], end() { q.roll = 0; } },
  baile: { d: 5, f(o, u, t) { const b = u * 4.6, s = Math.sin(b); o.ry = Math.sin(u * 1.25) * .8 + (u > 3.1 && u < 4.1 ? sg(u, 3.1, 4.1) * 6.283 : 0); o.y = Math.abs(s) * .13; o.rz = s * .13; o.hz = -s * .16; o.a1z = 2.55 + Math.sin(b * 2) * .3; o.a1x = -.25; o.a1e = .2; o.a0z = .75; o.a0x = .25; o.a0e = 1.2; o.l0 = Math.max(0, s) * -.65; o.l1 = Math.max(0, -s) * -.65; o.mouth = .35; o.brow = .6; o.lid = Math.sin(b / 2) > .4 ? 1.45 : -.95; }, ev: [[0, () => say('cheer', .9)], ...[.35, 1.03, 1.7, 2.4, 3.1, 3.8, 4.4].map((s, i) => [s, () => { sfx('lala', i); part('note', headW(_b).add(_c.set(rnd(-.6, .6), .5, .3)), { vy: .8, sway: .6, life: 1.3, s: .3 }); land(.3); }])] },
  // gracias propias del mono
  rasca: { d: 2.6, f(o, u) { const k = sg(u, 0, .3) - sg(u, 2.2, 2.6), w = Math.sin(u * 26); o.a1z = .3 + 2.35 * k; o.a1x = -.25 + .1 * k; o.a1e = .55 + (1.35 + w * .22) * k; o.a0z = .3 + .5 * k; o.a0e = .55 + (1.5 + w * .2) * k; o.a0x = -.25 - .2 * k; o.hz = -.22 * k + w * .02 * k; o.py = .7 * k; o.px = .5 * k; o.mouth = .3 * k; o.l0 = Math.sin(u * 8) * .12 * k; o.rz = Math.sin(u * 8) * .06 * k; }, ev: [[.35, () => say('calm', .7)], [1.4, () => say('laugh', .6)]] },
  pecho: { d: 2.7, f(o, u) { const k = sg(u, 0, .35) - sg(u, 2.2, 2.7), a = Math.sin(u * 20); o.a0z = o.a1z = .55 + .25 * k; o.a0x = -.25 - k * (.75 + Math.max(0, a) * .35); o.a1x = -.25 - k * (.75 + Math.max(0, -a) * .35); o.a0e = o.a1e = .55 + 1.25 * k; o.hx = -.3 * k; o.mouth = (.55 + Math.abs(a) * .3) * k; o.brow = .5 * k; o.y = Math.abs(a) * .04 * k; o.sq = -.04 * k; }, ev: [[.35, () => say('cheer', 1.7)], ...[.5, .8, 1.1, 1.4, 1.7, 2].map(x => [x, () => sfx('thud')])] },
  // puma
  zarpa: { d: 1.9, f(o, u) { const c = sg(u, 0, .35) - sg(u, .5, .62), j = hp(u, .5, 1), k = sg(u, .5, .6) - sg(u, 1.3, 1.7); o.sq = -.18 * c; o.rx = .25 * c - .12 * k; o.y = j * .55; o.a1x = -.25 - 2.1 * k + 1.1 * hp(u, .7, 1.1); o.a1z = .3 + .5 * k; o.a1e = .55 - .3 * k; o.a0x = -.25 - .7 * k; o.a0e = 1.1 * k + .4; o.mouth = k; o.hx = -.25 * k; o.brow = -.7 * (c + k); o.btilt = .35 * k; o.ear = .3 * c; o.py = -.2 * c; }, ev: [[.05, () => say('nervous', .35)], [.52, () => { say('cheer', 1); sfx('whoosh'); }], [.8, () => burst('star', headW(_b).add(_c.set(.5, .1, .6)), 5, 2)], [1, () => land(.8)]] },
  acicala: { d: 3, f(o, u) { const k = sg(u, 0, .35) - sg(u, 2.6, 3), w = Math.sin(u * 9), h = u > 1.6; o.a1x = -.25 - (h ? 2.35 : 1.5) * k; o.a1z = .3 - .12 * k; o.a1e = .55 + (1.35 + (h ? w * .3 : 0)) * k; o.hx = (h ? .2 : .1 - w * .1) * k; o.hz = (h ? -.18 : 0) * k; if (k > .5) shut(o); o.tng = h ? 0 : Math.max(0, w) * .8 * k; o.mouth = h ? .05 : .25 * k; }, ev: [[.4, () => sfx('purr')], [1.3, () => sfx('purr')], [2.2, () => sfx('purr')]] },
  // pingüino
  aleteo: { d: 2.4, f(o, u) { const k = sg(u, 0, .2) - sg(u, 2, 2.4), w = Math.abs(Math.sin(u * 15)); o.a0z = o.a1z = .35 + (1.15 * w + .35) * k; o.a0x = o.a1x = .1 * k; o.a0e = o.a1e = .55 - .5 * k; o.y = Math.abs(Math.sin(u * 7.5)) * .26 * k; o.rz = Math.sin(u * 7.5) * .16 * k; o.hx = -.3 * k; o.mouth = .7 * k * (.5 + .5 * w); o.l0 = Math.sin(u * 7.5) * .4 * k; o.l1 = -o.l0; happy(o); }, ev: [[.1, () => say('cheer', 1.6)], ...[.42, .84, 1.26, 1.68].map(x => [x, () => { sfx('squeak'); dust(2); }])] },
  desliza: { d: 2.8, f(o, u) { const k = sg(u, .1, .45) - sg(u, 2.2, 2.6); q.roll = 1.42 * k; o.y = -.5 * k + .5 * hp(u, .05, .5) + .4 * hp(u, 2.15, 2.65); q.z = q.des + 1.1 * Math.sin(sg(u, .3, 2.4) * Math.PI); q.x = q.dsx + Math.sin(sg(u, .3, 2.4) * 6.283) * .55; o.ry = -Math.cos(sg(u, .3, 2.4) * 6.283) * .3 * k; o.a0z = o.a1z = .3 + 1.2 * k; o.a0x = o.a1x = .5 * k; o.hx = -1.05 * k; o.mouth = .6 * k; happy(o); if (k > .8 && Math.random() < .3) part('puff', _b.set(q.x, .1, q.z - .5), { s: .3, life: .5, grow: 1, c: 0xeaf6ff }); }, ev: [[0, () => { q.des = q.z; q.dsx = q.x; }], [.35, () => { sfx('whoosh'); say('laugh', 1.4); }], [2.6, () => land(.5)]], end() { q.roll = 0; } },
  // alpaca
  escupe: { d: 2.3, f(o, u) { const c = sg(u, 0, .9) - sg(u, .95, 1.03), s = hp(u, .95, 1.4); o.hx = -.42 * c + .4 * s; o.mouth = u < .95 ? .1 + Math.abs(Math.sin(u * 14)) * .14 : .8 * s; o.ear = -.5 * c; o.brow = -.6 * c; o.lid = u < .95 ? -.2 : -.95; o.sq = -.05 * c; o.rx = .16 * s; if (u > 1.5) happy(o); }, ev: [[.1, () => sfx('purr')], [.97, () => { sfx('splat'); buzz(15); burst('drop', mouthW(_b).add(_c.set(0, 0, .7)), 9, 1.6, { s0: .12, vz: 7, g: 4 }); }], [1.25, () => wetGlass()], [1.55, () => say('laugh', .7)]] },
  rumia: { d: 3.4, f(o, u) { const k = sg(u, 0, .3) - sg(u, 3, 3.4); o.mouth = (.14 + .16 * Math.sin(u * 9)) * k; o.hz = Math.sin(u * 9 + 1.2) * .1 * k; o.hy = Math.sin(u * 1.3) * .3 * k; o.lid = -.95 + 1.05 * k; o.ear = Math.sin(u * 4.5) * .12 * k; }, ev: [.3, 1, 1.7, 2.4].map(s => [s, () => sfx('chomp')]) },
  // chanchito
  revuelca: { d: 3, f(o, u) { const k = sg(u, .05, .45) - sg(u, 2.4, 2.8), w = Math.sin(u * 7); q.tw = (1.45 + w * .28) * k; o.y = -.32 * k + .4 * hp(u, .05, .5) + .35 * hp(u, 2.35, 2.85); o.l0 = (-.8 + w * .5) * k; o.l1 = (-.8 - w * .5) * k; o.a0z = o.a1z = .4 + (.9 + w * .3) * k; o.mouth = .5 * k; happy(o); if (k > .8 && Math.random() < .35) part('crumb', _b.set(q.x + rnd(-.8, .8), .12, q.z + rnd(-.3, .4)), { vy: rnd(1, 2.4), vx: rnd(-1, 1), g: 7, s: rnd(.09, .17), life: .7, c: 0x5a3a1e }); }, ev: [[.4, () => { sfx('splat'); say('laugh', 1.6); }], [1.2, () => sfx('splat')], [2, () => { sfx('splat'); if (spNow() === 'chancho') { D.c = Math.max(.35, D.c - .06); D.j = Math.min(1, D.j + .05); } }], [2.75, () => land(.5)]], end() { q.tw = 0; } },
  husmea: { d: 3.2, f(o, u, t) { const k = sg(u, 0, .4) - sg(u, 2.2, 2.6); o.rx = .62 * k; o.hx = .3 * k + Math.sin(t * 22) * .05 * k; o.hy = Math.sin(u * 3.4) * .4 * k; o.a0x = o.a1x = -.9 * k - .25; o.sq = -.06 * k; o.py = -.8 * k; if (u > 2.5) { o.a1z = .4 + 1.9 * hp(u, 2.5, 3.2); happy(o); o.y = hp(u, 2.5, 2.9) * .2; } }, ev: [...[.4, .8, 1.2, 1.6, 2].map(s => [s, () => { sfx('dig'); part('puff', _b.set(q.x + .1, .2, q.z + .7), { s: .15, life: .4, grow: 1, c: 0xe8dcc0 }); }]), [2.5, () => { sfx('twinkle'); say('cheer', .6); burst('glint', headW(_b).add(_c.set(.4, .4, .3)), 5, 1.2, { g: 0, s0: .3 }); bubble(pick(['🍄', '🥔', '🌰', '🥕']), 1.6); }]] },
  // quiltro
  persigue: { d: 3, f(o, u, t) { const k = sg(u, .1, .5) - sg(u, 2.2, 2.7); o.ry = sg(u, .1, 2.5) * 18.85; o.hy = -.75 * k; o.hx = .22 * k; o.mouth = (.4 + Math.abs(Math.sin(u * 12)) * .4) * k; o.tng = .5 * k; kick(o, t, .6 * k, 20); o.y = Math.abs(Math.sin(t * 20)) * .1 * k; o.a0x = o.a1x = -.8 * k - .2; }, ev: [[.2, () => say('cheer', .6)], ...[.6, 1.1, 1.6, 2.1].map(s => [s, () => { sfx('whoosh'); dust(2); }]), [2.3, () => say('laugh', .5)]], end() { if (spNow() === 'quiltro' && Math.random() < .5) setTimeout(() => { if (on && free()) play('mareo'); }, 60); } },
  aulla: { d: 3, f(o, u) { const k = sg(u, .1, .6) - sg(u, 2.4, 2.9); o.hx = -.62 * k; o.mouth = (.5 + Math.sin(u * 16) * .06) * k; o.lid = -.95 + 2.4 * k; o.a0x = o.a1x = -.25 + .3 * k; o.ear = -.4 * k; o.sq = .05 * k; o.brow = .7 * k; }, ev: [[.45, () => { say('cry', 2); part('note', mouthW(_b), { vy: 1.2, vx: .4, sway: .7, life: 1.6, s: .28 }); }], [1.2, () => part('note', mouthW(_b), { vy: 1.2, vx: -.4, sway: .7, life: 1.6, s: .24 })]] },
  canto: { d: 4.6, f(o, u) { const n = u * 2.6 % 1; o.hx = -.04; o.mouth = .25 + hp(n, 0, .8) * .5; shut(o); o.brow = .9; o.a0z = o.a1z = .5 + hp(u, .2, 4.4) * .6; o.a0x = o.a1x = -.9; o.a0e = o.a1e = .5; o.rz = Math.sin(u * 3) * .1; o.hz = Math.sin(u * 3) * .16; o.sq = hp(n, 0, .8) * .05; }, ev: [...Array(11)].map((_, i) => [.2 + i * .385, () => { sfx('lala', i * 3 + (i >> 1)); part('note', mouthW(_b), { vx: rnd(-.7, .7), vy: 1.1, sway: .8, life: 1.5, s: .28 }); }]) },
  flor: { d: 5.4, f(o, u) { const b = sg(u, 0, .5) - sg(u, .95, 1.3); o.rx = b * .75; o.hx = b * .3; o.a1x = -.25 - b * .9; o.a1e = .3; const g = sg(u, 1.4, 1.8); o.a1x -= g * 1.35; o.a1e = .3 - g * .2; o.a0x = -.5 * g; o.a0e = 1.4 * g + .5; o.ry = 0; if (u > 1.4) { o.brow = .9; o.btilt = .3; o.mouth = .2; o.eyeS = 1.12; o.ear = .15; o.hz = Math.sin(u * 2.6) * .14; o.rz = Math.sin(u * 2.6) * .05; o.px = 0; o.py = .1; } }, ev: [[.75, () => { W.flower.visible = true; sfx('pop'); burst('leaf', bellyW(_b).setY(.1), 5, 1, { c: 0x7ac05a, s0: .1 }); }], [1.7, () => say('happy', .6)], [4.7, () => { W.flower.visible = false; sfx('twinkle'); burst('heart', P.arms[1].userData.hand.getWorldPosition(_b), 6, 1.4, { g: 0, s0: .22 }); }]], end() { W.flower.visible = false; } },
  hoyo: { d: 5.6, f(o, u, t) { const dg = u < 3; if (dg) { o.rx = .85; o.hx = .25; o.a0x = -1.1 + Math.sin(t * 20) * .8; o.a1x = -1.1 - Math.sin(t * 20) * .8; o.a0e = o.a1e = .3; o.sq = -.08; o.ry = -.5; o.lid = -.5; o.tng = .6; } else if (u < 3.6) { o.rx = .5; o.y = 0; o.eyeS = 1.25; o.lid = -1.5; o.ear = .3; } else { o.a0z = o.a1z = 2.4; o.mouth = .6; o.brow = .8; o.y = Math.abs(Math.sin(u * 8)) * .18; } }, ev: [[.2, () => { W.hole.g.visible = true; W.hole.t = 14; W.hole.g.position.set(q.x - .25, 0, q.z + .62); W.hole.g.scale.setScalar(.3); }], ...[...Array(12)].map((_, i) => [.25 + i * .22, () => { sfx('dig'); W.hole.g.scale.setScalar(.3 + i * .06); burst('dirt', _b.copy(W.hole.g.position).setY(.1), 4, 2.4, { g: 7, s0: .14, vz: -rnd(.5, 1.6) }); D.c = Math.max(.05, D.c - .008); }]), [3.6, () => { const w = pick(['🧦', '🦴', '🪙', '🥔', '🪱', '👢']); bubble(w, 1.9); sfx(w === '🪱' ? 'squeak' : 'medal', 1); say('cheer', .7); if (w === '🪙') gain(2); }]] },
  lengua: { d: 2.4, f(o, u) { const k = sg(u, .2, .4) - sg(u, 1.9, 2.2); o.tng = k * 1.6; o.mouth = .3 * k + Math.random() * .1 * k; o.a0z = o.a1z = .3 + 1.7 * k; o.a0x = o.a1x = -.7 * k; o.a0e = o.a1e = 1.9 * k; o.lid = 1.45 * k - .95 * (1 - k); o.ry = 0; o.rz = Math.sin(u * 24) * .05 * k; o.hz = Math.sin(u * 5) * .2 * k; o.ear = Math.sin(u * 20) * .3 * k; }, ev: [[.4, () => sfx('toot')], [1, () => sfx('toot')], ...[.5, .8, 1.1, 1.4].map(s => [s, () => burst('drop', mouthW(_b), 2, 1.5, { s0: .08, vz: 1 })])] },
  pedo: { d: 3.4, f(o, u) { if (u < .8) { o.sq = -.12 * sg(u, 0, .6); o.btilt = -.4; o.lid = .4; o.rx = .2; } else if (u < 1.1) { o.y = .06; o.eyeS = 1.2; o.lid = -1.5; } else { o.px = Math.sin(u * 3.5) > 0 ? .9 : -.9; o.hy = o.px * .3; o.a0x = o.a1x = .5; o.mouth = 0; o.brow = .7; o.hx = -.2; } o.ry = -.9; }, ev: [[.85, () => { sfx('toot'); burst('puff', P.root.localToWorld(_b.set(0, .15, -.5)), 7, .9, { g: -.3, c: 0xb8d86a, s0: .34, grow: 1.3, life: 1.6, up: .3 }); }], [2.4, () => sfx('lala', 2)]] },
  vidrio: { d: 5, f(o, u) { const k = sg(u, .1, .9) - sg(u, 4.2, 4.8); act.k = k; o.ry = 0; o.px = o.py = 0; if (u < 1) kick(o, u, .6, 18); else if (u < 4.2) { const n = Math.max(0, Math.sin((u - 1) * 9)); if (u < 2.3) { o.a1x = -1.7 + n * .35; o.a1z = .35; o.a1e = .8; } else { o.sq = -.05; o.hx = .1; o.lid = -1.5; o.eyeS = 1.2; o.a0x = o.a1x = -1.75; o.a0z = o.a1z = .75; o.a0e = o.a1e = .5; o.mouth = .35; o.tng = .4; o.px = Math.sin(u * 4) * .7; } } }, ev: [[1.15, () => knock()], [1.5, () => knock()], [1.85, () => knock()], [2.4, () => { sfx('squeak'); fog(); }]], end() { act && (act.k = 0); } },
  estornudo: { d: 2.1, f(o, u) { const a = sg(u, 0, 1) * (u < 1.05 ? 1 : 0), b = hp(u, 1.05, 1.5); o.hx = -.45 * a + .55 * b; o.mouth = .5 * a + b * .4; o.lid = a ? .2 + a * 1.2 : b ? 1.45 : -.95; o.sq = .06 * a - .18 * b; o.y = b * .16; o.ear = -.3 * a + .9 * b; o.a0x = o.a1x = -.4 - a * .5; }, ev: [[.02, () => sfx('sneeze0')], [1.07, () => { sfx('sneeze'); buzz(25); burst('drop', noseW(_b), 9, 2.2, { s0: .09, vz: 1.6 }); q.vz -= 1.3; shake = 5; }], [1.5, () => land(.6)]] },
  hipo: { d: 3.6, f(o, u) { for (const s of [.3, 1.3, 2.3]) { const h = hp(u, s, s + .28); o.y += h * .28; o.ear += h * .7; o.mouth += h * .5; o.sq += h * .08; } o.lid = -1.3; o.brow = .6; }, ev: [.3, 1.3, 2.3].map(s => [s, () => { sfx('squeak'); part('bub', mouthW(_b), { vy: .9, s: .2, life: 1.2, sway: .5 }); }]) },
  mareo: { d: 2.9, f(o, u) { W.stars.visible = true; const k = 1 - sg(u, 2.2, 2.9); o.rz = Math.sin(u * 5) * .2 * k; o.hz = Math.cos(u * 5) * .3 * k; o.px = Math.cos(u * 9) * .8; o.py = Math.sin(u * 9) * .8; o.mouth = .3; o.tng = .5 * k; o.a0z = o.a1z = .9 * k; o.l0 = Math.sin(u * 5) * .25; o.l1 = -o.l0; o.btilt = .3; }, end() { W.stars.visible = false; } },
  cosquilla: { d: 2.3, f(o, u, t) { const k = sg(u, 0, .3) - sg(u, 1.9, 2.3); q.rl = 1.25 * k; laugh(o, t); o.mouth *= .7; o.l0 = -.6 + Math.sin(t * 22) * .6; o.l1 = -.6 - Math.sin(t * 22) * .6; o.a0x = o.a1x = -1 + Math.sin(t * 19) * .3; o.a0e = o.a1e = 1.2; q.low = k; }, ev: [[.05, () => say('laugh', 1.2)], [1.2, () => say('laugh', .9)], [2.15, () => land(.5)]], end() { q.rl = 0; q.low = 0; } },
  reto: { d: 1.9, f(o, u) { const k = sg(u, 0, .12) - sg(u, 1.4, 1.9); o.sq = -.16 * k; o.ear = -.75 * k; o.brow = k; o.btilt = .65 * k; o.eyeS = 1 + .18 * k; o.hx = .3 * k; o.a0z = o.a1z = .1; o.a0x = o.a1x = -1.1 * k; o.a0e = o.a1e = 1.6 * k; o.py = .7 * k; o.lid = -1.4; o.rz = Math.sin(u * 30) * .02 * k; }, ev: [[.02, () => { sfx('thud'); }], [.3, () => say('cry', .6)]] },
  berrinche: { d: 3, f(o, u, t) { o.ry = Math.PI * .85 * (sg(u, 0, .35) - sg(u, 2.6, 3)); o.btilt = -.6; o.brow = -.6; o.slant = .2; o.a0z = o.a1z = .1; o.a0x = o.a1x = -1; o.a0e = o.a1e = 1.8; o.l0 = Math.max(0, Math.sin(t * 12)) * -.45; o.hy = u > 1.4 && u < 2.3 ? -.9 : 0; }, ev: [[.05, () => say('angry', .7)], [.8, () => sfx('thud')], [1.7, () => say('nervous', .4)]] },
  susto: { d: 1.2, f(o, u, t) { o.y = hp(u, 0, .4) * .5; o.eyeS = 1.3; o.lid = -1.5; o.brow = 1; o.ear = .5; o.mouth = .7; wavyArms(o, t); o.sq = hp(u, 0, .3) * .12; }, ev: [[0, () => { say('desperate', .5); part('bang', headW(_b).add(_c.set(0, .8, .2)), { vy: .5, s: .45, life: .8 }); }], [.4, () => land(.7)]] },
  sacudir: { d: 1.9, f(o, u, t) { const k = hp(u, .05, 1.35); o.ry = Math.sin(t * 34) * .55 * k; o.hy = -Math.sin(t * 34) * .6 * k; o.ear = Math.sin(t * 34) * .8 * k; o.rx = .2 * k; o.lid = k > .1 ? 1.45 : -.95; o.a0z = o.a1z = .3 + .7 * k; o.mouth = u > 1.4 ? .5 : .1; }, ev: [...Array(9)].map((_, i) => [.1 + i * .13, () => { sfx('drip'); burst('drop', bellyW(_b).setY(q.y + rnd(.5, 1.6)), 5, 3, { s0: .11, g: 7 }); if (i === 4) wetGlass(); }]).concat([[1.4, () => { sfx('twinkle'); burst('glint', headW(_b), 6, 1.4, { g: 0, s0: .35 }); }]]) },
  bostezo: { d: 2.4, f(o, u) { const k = hp(u, .1, 2); o.mouth = k * 1.15; o.hx = -.3 * k; o.lid = -.4 + 1.8 * k; o.a0z = o.a1z = .3 + k * 2; o.a0e = o.a1e = .3; o.sq = .07 * k; o.ear = -.35 * k; }, ev: [[.3, () => sfx('snore', 1)]] },
  guagua: { d: 2, f(o, u) { o.a0z = o.a1z = .1; o.a0x = o.a1x = -.75 + Math.sin(u * 8) * .14; o.a0e = o.a1e = 1.35; o.btilt = .5; o.brow = .7; o.mouth = .15; }, ev: [[.1, () => bubble('🍽️', 1.7)], [.2, () => sfx('burp')]] },
  gano: { d: 2, f(o, u, t) { wavyArms(o, t, .6); o.y = Math.abs(Math.sin(u * 7)) * .32; laugh(o, t); }, ev: [[0, () => say('cheer', 1)], ...[.45, .9, 1.35].map(s => [s, () => land(.4)])] },
  cabezazo: { d: .55, f(o, u) { o.hx = -.45 * hp(u, 0, .22) + .75 * hp(u, .16, .5); o.y = hp(u, .05, .5) * .3; o.a0z = o.a1z = 1; } },
  crecer: { d: 3, f(o, u, t) { const k = hp(u, 0, 2.6); o.y = k * .5; o.sq = Math.sin(u * 18) * .05 * k; o.a0z = o.a1z = 1.6 * k + .3; o.hx = -.3 * k; o.ry = sg(u, .3, 2.4) * 12.566; o.lid = 1.45; o.brow = 1; }, ev: [[0, () => sfx('grow')], [1.2, () => burst('star', bellyW(_b), 12, 3, { g: 3 })], [2.6, () => { land(1); say('cheer', 1); }]] },
  caca: { d: 3.2, f(o, u) { const k = sg(u, 0, .4) - sg(u, 2, 2.3); o.sq = -.24 * k; o.l0 = o.l1 = -.5 * k; o.ry = -.9; if (u < 1.9) { o.btilt = -.5; o.lid = .7; o.rz = Math.sin(u * 30) * .015; o.a0x = o.a1x = -.9; o.a0e = o.a1e = 1.5; } else { happy(o); o.a0z = o.a1z = .5; } }, ev: [[.4, () => say('nervous', .8)], [1.9, () => { sfx('pop'); addPoo(q.x + .35, q.z - .45); }], [2.2, () => say('happy', .6)]] },
  rechazo: { d: 1.4, f(o, u) { o.hy = -.7 * hp(u, 0, 1.3); shut(o); o.a1x = -1.6 * hp(u, 0, 1.3); o.a1e = .1; o.btilt = -.2; o.mouth = 0; }, ev: [[.1, () => say('nervous', .5)]] },
};
function land(k = 1) { q.sqv -= 3.2 * k; if (k > .45) { dust(k > .9 ? 9 : 4); sfx('mapLand'); } if (k > 1) { buzz(18); shake = 4 * k; } }
function play(n, o) { if (act) endAct(); const d = ACT[n]; act = { n, d, u: 0, i: 0, k: 0, ...o }; act.ev = [...(d.ev || [])].sort((a, b) => a[0] - b[0]); }
function endAct() { const a = act; act = null; if (!a) return; a.d.end?.(); a.cb?.(a); }
function actTick(o, dt, t) {
  if (!act) return; const a = act; a.u += dt; while (a.i < a.ev.length && a.u >= a.ev[a.i][0]) { a.ev[a.i++][1](); if (act !== a) return; }
  a.d.f(o, a.u, t); if (a.u >= a.d.d && act === a) endAct();
}
const free = () => mode === 'idle' && !act && !walk;
function go(x, z, sp, cb) { walk = { x: cl(x, -boundX, boundX), z: cl(z, -2.6, 1.3), sp: (sp || 1.5) * (1 - .3 * Math.max(0, lookNow().fat)), cb, t: 0 }; }

function applyPose(dt, t) {
  for (const k in BASE) cur[k] = ease(cur[k], PO[k], k === 'lid' ? 26 : k === 'mouth' ? 24 : k[0] === 'l' ? 20 : 15, dt);
  const o = cur, r = P.root, g = grow();
  q.sqv += (-210 * q.sq - 13 * q.sqv) * dt; q.sq = cl(q.sq + q.sqv * dt, -.4, .35);
  const sy = 1 + o.sq + q.sq, sx = 1 - (o.sq + q.sq) * .55, f = Math.max(0, lookNow().fat); lkT -= dt; if (lkT <= 0) { lkT = .25; lookSet(D); } lookTick(t, dt); monoTick(t, mode === 'sleep' ? .25 : 1.3);
  G.position.set(q.x + (q.low || 0) * .2, q.y, q.z); G.scale.setScalar(g); G.rotation.y = q.yaw;
  T.position.y = MID + o.y / g - (q.low || 0) * (.52 - f * .16); T.rotation.set(q.roll, 0, q.tw + (q.rl || 0));
  r.position.set(0, FL * sy - MID, 0); r.scale.set(sx, sy, sx); r.rotation.set(o.rx, o.ry, o.rz);
  P.head.rotation.set(o.hx + o.mouth * .06, o.hy, o.hz); P.hinge.rotation.x = -(.05 + o.mouth * .62);
  P.tongue.scale.set(.14, .04, .16 + o.tng * .17); P.tongue.position.set(0, P.YT + .015, .2 + o.tng * .2); P.tongue.rotation.x = o.tng * .35;
  P.arms.forEach((a, i) => { const s = a.userData.s; a.rotation.set(i ? o.a1x : o.a0x, 0, s * ((i ? o.a1z : o.a0z) + (P.armOut || 0))); a.userData.el.rotation.x = -(i ? o.a1e : o.a0e); a.userData.hand.rotation.set(-.2, 0, s * .1); });
  W.legs.forEach((l, i) => { l.rotation.set(i ? o.l1 : o.l0, 0, (i ? 1 : -1) * o.lz); l.userData.ft.rotation.x = -(i ? o.l1 : o.l0) * .5; });
  blinkT -= dt; if (blinkT <= 0) { blink = .12; blinkT = rnd(1.6, 4.6); } blink -= dt;
  P.eyes.forEach((e, i) => { const s = i ? 1 : -1, K = P.eyeK?.[i]; e.scale.set(o.eyeS * (K ? K[0] : 1), o.eyeS * (K ? K[1] : 1), o.eyeS); e.rotation.z = -s * o.slant + (K ? K[2] : 0); P.lids[i].rotation.x = blink > 0 ? 1.45 : o.lid; });
  { const sh = o.lid > 1.1 || blink > 0, dn = mode === 'sleep'; W.lash.forEach(g => { g.visible = sh; g.rotation.z = dn ? Math.PI : 0; g.children[0].position.y = dn ? -.03 : -.03; }); P.pupils.forEach(p => { p.visible = !sh; }); P.eyes.forEach(e => { e.children[2].visible = !sh; }); }
  P.brows.forEach((b, i) => { const s = i ? 1 : -1; b.position.y = .3 + o.brow * .045; b.rotation.z = Math.PI / 2 - s * o.btilt; });
  const pl = Math.max(1, Math.hypot(o.px, o.py)); P.pupils.forEach(p => { _a.set(o.px / pl * .55, o.py / pl * .5, 1).normalize(); p.position.copy(_a).multiplyScalar(.132); p.quaternion.setFromUnitVectors(_b.set(0, 0, 1), _a); });
  // orejas con peso propio
  const vy = (q.y + o.y - q.py) / Math.max(.004, dt), ac = cl((vy - q.pvy) / Math.max(.004, dt), -160, 160); q.py = q.y + o.y; q.pvy = vy; q.earV += (-120 * q.earA - 8 * q.earV + ac * .16) * dt; q.earA = cl(q.earA + q.earV * dt, -.7, .7);
  P.ears.forEach(e => { const s = e.userData.s; e.rotation.set(-.15, s * .25, -s * (1 + (P.earDrop || 0) + (P.sad || 0) * .5 - o.ear - q.earA)); });
  if (P.otick) try { P.otick(t, dt, { mouth: o.mouth, mood: 'calm', look: o.px, face: 0 }); } catch (e) { P.otick = null; }
  W.sh.position.set(q.x, .012, q.z); const hgt = q.y + o.y; W.sh.scale.setScalar(.56 * g * (1 + f * .32) / (1 + hgt * .5)); W.sh.material.opacity = .32 / (1 + hgt * .7); W.sh.visible = G.visible;
}

/* ---------- interfaz ---------- */
const $ = s => el.querySelector(s);
let capT = 0, bubT = 0, tray = '', F = null, ptr = null, tdrag = null;
function cap(t, d = 2.6) { const c = $('.ptcap'); c.textContent = t; c.classList.add('on'); capT = d; }
function bubble(h, d = 2) { const b = $('.ptbub'); b.innerHTML = h; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); bubT = d; }
function big(t) { const b = $('.ptbig'); b.textContent = t; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); }
function fog() { const f = $('.ptfog'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
function wetGlass() { const w = $('.ptwet'); w.innerHTML = [...Array(16)].map(() => { const s = rnd(8, 30); return `<i style="left:${rnd(2, 95)}%;top:${rnd(4, 74)}%;width:${s}px;height:${s * 1.15}px;animation-delay:${rnd(0, .3)}s"></i>`; }).join(''); setTimeout(() => { if (el) w.innerHTML = ''; }, 2600); }
function knock() { sfx('thud'); buzz(20); shake = 7; const k = $('.ptcanvas'); k.classList.remove('kn'); void k.offsetWidth; k.classList.add('kn'); }
let hudK = '';
function hud() {
  const k = [D.h, D.c, D.j, D.e].map(v => Math.round(v * 50)).join(); if (k === hudK) return; hudK = k;
  [['food', D.h], ['bath', D.c], ['toys', D.j], ['bed', D.e]].forEach(([n, v]) => { const b = $(`[data-t=${n}]`); b.style.setProperty('--v', (v * 100).toFixed(0)); b.classList.toggle('low', v < .28); });
}
function hudLvl() { const e = $('.ptlvl'); e.style.setProperty('--v', (100 * D.xp / need(D.lvl)).toFixed(0)); e.querySelector('b').textContent = D.lvl; }
function snapIcon(o, sz, y = 0, rot = [.25, -.5, 0]) {   // iconos: los objetos 3D de verdad, retratados una vez
  const N = 128, rt = new THREE.WebGLRenderTarget(N, N, { samples: 4 }), s = new THREE.Scene(), c = new THREE.PerspectiveCamera(28, 1, .1, 20), was = [o.parent, o.visible, o.position.clone(), o.rotation.clone()];
  s.add(new THREE.HemisphereLight(0xffffff, 0xb09878, 1.6)); const l = new THREE.DirectionalLight(0xffffff, 2); l.position.set(-2, 3, 4); s.add(l); s.add(o); o.visible = true; o.position.set(0, -y, 0); o.rotation.set(...rot); c.position.z = sz;
  const cc = new THREE.Color(), ca = R.getClearAlpha(); R.getClearColor(cc); R.setClearColor(0, 0); R.setRenderTarget(rt); R.clear(); R.render(s, c); const px = new Uint8Array(N * N * 4); R.readRenderTargetPixels(rt, 0, 0, N, N, px); R.setRenderTarget(null); R.setClearColor(cc, ca); rt.dispose();
  o.visible = was[1]; o.position.copy(was[2]); o.rotation.copy(was[3]); was[0] ? was[0].add(o) : s.remove(o);
  const cn = document.createElement('canvas'); cn.width = cn.height = N; const x = cn.getContext('2d'), im = x.createImageData(N, N), f = v => { v /= 255; return 255 * (v <= .0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - .055); };
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const a = ((N - 1 - i) * N + j) * 4, b = (i * N + j) * 4, al = px[a + 3] / 255 || 1; for (let k = 0; k < 3; k++) im.data[b + k] = f(Math.min(255, px[a + k] / al)); im.data[b + 3] = px[a + 3]; }
  x.putImageData(im, 0, 0); return cn.toDataURL();
}
let ICO = null;
function icons() { const all = o => o; ICO = { bath: snapIcon(all(W.tub.g), 4.9, .42, [.5, -.4, 0]), ball: snapIcon(W.ball.g, 1.35, 0, [.3, .5, .2]), top: snapIcon(W.top.g, 1.6, .28, [.35, 0, .3]), box: snapIcon(W.box.g, 4, .5, [.45, -.6, 0]), fight: snapIcon(W.gloves, 2.6, .03, [.2, 0, 0]), kite: snapIcon(W.kite.k, 3.2, -.2, [0, 0, -.35]), bed: 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M40 8a25 25 0 1 0 16 36A21 21 0 0 1 40 8z" fill="#ffce4a" stroke="#2b1408" stroke-width="4" stroke-linejoin="round"/><path d="M42 20h13L43 34h13" fill="none" stroke="#3f7fd0" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>') }; }
function ui() {
  el.innerHTML = `<div class="ptcanvas"></div><div class="ptfog"></div><div class="ptwet"></div><div class="ptbig" aria-live="polite"></div><div class="ptbub"></div><p class="ptcap" aria-live="polite"></p>
  <button class="ptback" aria-label="Volver al inicio"><svg viewBox="0 0 24 24"><path d="M14.5 5 7.5 12l7 7"/></svg></button><div class="ptlvl" role="img" aria-label="Cariño"><svg viewBox="0 0 24 24"><path d="M12 21C3 14 4 5 9 5c2 0 3 2 3 2s1-2 3-2c5 0 6 9-3 16z"/></svg><b>1</b></div><button class="ptsp" aria-label="Elegir personaje"><span><img alt="" draggable="false"></span><i><svg viewBox="0 0 24 24"><path d="M5 9h13l-4-4M19 15H6l4 4"/></svg></i></button>
  <div class="pttray"></div><div class="ptdock">${[['food', 'Comida'], ['bath', 'Baño'], ['toys', 'Jugar'], ['bed', 'Dormir'], ['ward', 'Ropa']].map(([k, n]) => `<button data-t="${k}" aria-label="${n}"><span><img alt="" draggable="false"></span><small>${n}</small>${k === 'ward' ? '<i class="wbadge" hidden></i>' : ''}</button>`).join('')}</div>`;
  $('.ptback').onclick = () => { sfx('click'); api.exit(); }; $('.ptsp').onclick = () => { sfx('click'); if (!fg) openTray('sp'); };
  el.querySelectorAll('[data-t]').forEach(b => b.onclick = () => dock(b.dataset.t));
  const tr = $('.pttray'); tr.addEventListener('pointerdown', trayDown);
}
function setIcons() { const s = (k, u) => { const i = $(`[data-t=${k}] img`); if (u) i.src = u; }; s('food', foods[0]?.url); s('bath', ICO.bath); s('toys', ICO.ball); s('bed', ICO.bed); api.snap(api.outfitNow()).then(u => el && s('ward', u)); }
let foods = [];
function openTray(k) {
  tray = tray === k ? '' : k; const t = $('.pttray'); t.classList.toggle('on', !!tray); el.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('sel', b.dataset.t === (tray === 'foes' ? 'toys' : tray))); if (!tray) return; t.scrollLeft = 0; t.className = 'pttray on ' + k;
  if (k === 'food') t.innerHTML = foods.map((f, i) => `<button data-f="${i}" aria-label="${f.name}"><img alt="" draggable="false" src="${f.url}">${D.taste[f.id] === 2 ? '<em>❤️</em>' : D.taste[f.id] === -1 ? '<em>😖</em>' : ''}</button>`).join('');
  if (k === 'toys') t.innerHTML = [['ball', 'Pelota'], ['top', 'Trompo'], ['box', 'Caja'], ['kite', 'Volantín'], ['fight', 'Pelear con un chef']].map(([n, l]) => `<button data-y="${n}" aria-label="${l}"><img alt="" draggable="false" src="${ICO[n]}"></button>`).join('');
  if (k === 'ward') wardTray(); if (k === 'foes') foesTray(); if (k === 'sp') spTray();
}
function wardTray() {
  const t = $('.pttray'), L = api.outfits();
  t.innerHTML = L.map(o => `<button data-w="${o.id}" class="${o.ok ? '' : 'lock'}${o.on ? ' on' : ''}" aria-label="${o.name}${o.ok ? '' : ', bloqueado'}"><img alt="" draggable="false"${o.img ? ` src="${o.img}"` : ''}>${o.ok ? (o.nw ? '<em>¡Nuevo!</em>' : '') : `<s><u style="width:${(100 * o.have / o.need).toFixed(0)}%"></u></s>`}</button>`).join(''); api.wardSeen(); badge();
  const todo = [...t.querySelectorAll('img:not([src])')]; const step = () => { const i = todo.shift(); if (!i || tray !== 'ward' || !on) { api.snapDone(); return; } api.snap(i.parentNode.dataset.w).then(u => { if (u) i.src = u; setTimeout(step, 40); }); }; setTimeout(step, 60);
}
function badge() { const n = api.outfits().filter(o => o.ok && o.nw).length, b = $('.ptdock .wbadge'); b.hidden = !n; b.textContent = n; }
function dock(k) {
  sfx('click'); lastTouch = clock; if (mode === 'sleep' && k !== 'ward') { wake(true); if (k === 'bed') return; } if (busy()) return;
  if (k === 'bed') { openTray(''); if (tray) openTray(tray); return goSleep(); }
  if (k === 'bath') { if (tray) openTray(tray); return mode === 'bath' ? endBath() : goBath(); }
  if (mode === 'bath') endBath(true); openTray(k);
  if (k === 'food' && tray && !D.seen.food) { D.seen.food = 1; cap('Arrástrale la comida a la boca'); }
}
const busy = () => ['away', 'fly', 'held', 'ufo', 'back', 'busy', 'fight', 'kfly'].includes(mode);
/* bandeja: arrastrar hacia arriba saca la cosa; un toque también sirve */
function trayDown(e) {
  const b = e.target.closest('button'); if (!b) return; const d = { b, x: e.clientX, y: e.clientY, id: e.pointerId, t: performance.now(), out: false };
  const mv = ev => { if (ev.pointerId !== d.id) return; if (!d.out && b.dataset.f && Math.hypot(ev.clientX - d.x, ev.clientY - d.y) > 12 && (d.y - ev.clientY > 8 || ev.pointerType === 'mouse') && !busy() && mode !== 'sleep') { d.out = true; takeFood(+b.dataset.f, ev); } else if (d.out && F) dragFood(ev); };
  const up = ev => { if (ev.pointerId !== d.id) return; ['pointermove', 'pointerup', 'pointercancel'].forEach((n, i) => removeEventListener(n, i ? up : mv)); if (d.out) { dropFood(); return; } if (ev.type === 'pointercancel' || Math.hypot(ev.clientX - d.x, ev.clientY - d.y) > 14) return;
    if (b.dataset.f) throwFood(+b.dataset.f); else if (b.dataset.y) toy(b.dataset.y); else if (b.dataset.o) fight(b.dataset.o); else if (b.dataset.w) dress(b.dataset.w); else if (b.dataset.p) { sfx('click'); swTry = 0; swap(b.dataset.p); } };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
}
function dress(id) {
  const o = api.outfits().find(x => x.id === id); if (!o) return; if (!o.ok) { sfx('warn'); cap(`${o.name}: ${o.label} (${o.have} de ${o.need})`, 3.4); if (free()) play('no'); return; }
  if (o.on || busy()) return; if (mode === 'sleep') wake(); if (mode === 'bath') endBath(true); el.querySelectorAll('[data-w]').forEach(b => b.classList.toggle('on', b.dataset.w === id));
  sfx('whoosh'); q.spinY = 1; burst('puff', bellyW(_b).add(_c.set(0, .3, .4)), 14, 1.6, { g: 0, s0: .55, grow: .8, life: .7 }); setTimeout(() => { if (!on) return; api.wear(id); hush(); setTimeout(() => { if (on && free()) play(pick(['gano', 'hola', 'salto'])); }, 420); const i = $('[data-t=ward] img'); api.snap(id).then(u => { if (u && el) i.src = u; }); }, 170); cap(o.name, 1.8);
}
function hush() { W.legs.forEach(l => l.visible = true); }

/* ---------- comida ---------- */
function foodObj(i) {
  const f = foods[i], c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), im = new Image(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })); s.scale.setScalar(.62); s.renderOrder = 12; S.add(s); im.onload = () => { x.drawImage(im, 0, 0, 128, 128); t.needsUpdate = true; }; im.src = f.url;
  return { f, s, t, x, st: 'hand', n: 0, v: V(0, 0, 0), sh: shade() };
}
function bite(o) { const x = o.x; x.globalCompositeOperation = 'destination-out'; const px = [20, 108, 64][o.n], py = [24, 34, 64][o.n]; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(px + Math.cos(i) * 22, py + Math.sin(i) * 22 + 6, 26, 0, 7); x.fill(); } o.t.needsUpdate = true; o.n++; }
function noFood(o = F) { if (!o) return; S.remove(o.s); S.remove(o.sh); o.t.dispose(); o.s.material.dispose(); o.sh.material.dispose(); if (o === F) F = null; }
function takeFood(i, e) { if (F?.st === 'mouth') return; noFood(); F = foodObj(i); sfx('pop'); if (act && act.n !== 'comer') endAct(); walk = null; dragFood(e); }
function dragFood(e) { if (F?.st !== 'hand') return; toWorld(e, .75, _a); F.s.position.copy(_a); F.s.position.y += .12; }
function dropFood() { if (F?.st === 'hand') { F.st = 'fall'; F.v.set(0, 0, 0); } }
function throwFood(i) { if (busy() || F?.st === 'mouth') return; if (mode === 'sleep') { wake(); return; } noFood(); F = foodObj(i); F.st = 'arc'; F.t0 = 0; F.a = V(q.x + rnd(-.5, .5), -.2, 2.6); F.s.position.copy(F.a); walk = null; if (act) endAct(); sfx('whoosh'); }
const taste = f => { let h = (D.seed ^ 77) >>> 0; for (const c of f.id) h = (h * 31 + c.charCodeAt(0)) >>> 0; const k = h % 100; return /aj[ií]|pican|chil[ie]|merk|infier|lava|diabl/i.test(f.name + f.id) ? 3 : k < 24 ? 2 : k > 86 ? -1 : 1; };   // 2 favorita · 1 rica · -1 guácala · 3 pica
function eat() {
  const o = F, tst = taste(o.f); if (D.h > .97) { D.full = (D.full || 0) + 1; if (D.full % 4 === 1 || (D.fat >= .99 && D.full % 4)) { o.st = 'fall'; o.v.set(rnd(-1, 1), 1.5, .8); play('rechazo'); bubble('🙅', 1.2); return; } }
  o.st = 'mouth'; walk = null;
  const B = [.18, .62, 1.06]; ACT.comer = { d: tst === 1 ? 2.6 : 2.4, f(p, u, t) { p.px = 0; p.py = -.3; const n = B.find(b => u > b - .2 && u < b + .06); if (n != null) { p.mouth = u < n ? 1 : 0; p.hx = u < n ? -.12 : .12; p.eyeS = 1.08; } else if (u < 2.2) { p.mouth = .14 + Math.abs(Math.sin(t * 13)) * .3; p.hz = Math.sin(t * 6.5) * .05; p.lid = tst < 0 && u > 1.2 ? .6 : u > 1.2 ? 1.45 : -.6; p.ear = Math.sin(t * 13) * .06; } p.a0x = p.a1x = -1.35; p.a0z = p.a1z = .22; p.a0e = p.a1e = .85; },
    ev: [...B.map(b => [b, () => { bite(o); sfx('chomp'); q.sqv -= .5; burst('crumb', mouthW(_b), 5, 1.5, { s0: .07, g: 7, vz: .6 }); if (o.n === 3) o.s.visible = false; }]), [2.15, () => { sfx('gulp'); q.sqv += 1.4; }]], end() { noFood(o); }, };
  play('comer', { cb: () => ate(o.f, tst) });
}
// avisos cuando el cuerpo cambia de talla
const FATS = [[.4, '¡Gordito!'], [.68, '¡Qué guata!'], [.98, '¡Guatón total!']], MUS = [[.3, '¡Se está poniendo fuerte!'], [.65, '¡Qué músculos!'], [.98, '¡Forzudo!']];
const cross = (L, a, b) => { const m = L.find(([v]) => a < v && b >= v); if (m) { setTimeout(() => { if (on && !fg) { big(m[1]); sfx('grow'); q.sqv += 2; } }, 500); } };
const grew = (a, b) => cross(FATS, a, b);
function train(m, f) { const a = D.mus || 0; D.mus = Math.min(1, a + m); D.fat = Math.max(.05, D.fat - f); cross(MUS, a, D.mus); }
function ate(f, tst) {
  const was = D.h; D.h = Math.min(1, D.h + .2); grew(D.fat, D.fat = Math.min(1, D.fat + (was > .85 ? .1 : .05))); const first = !D.taste[f.id]; D.taste[f.id] = tst; D.pooIn = (D.pooIn || 0) + 1; keepIt();
  if (tst === 2) { D.j = Math.min(1, D.j + .12); gain(3); say('cheer', 1); play('gano'); burst('heart', headW(_b), 9, 2, { g: 0, s0: .26 }); if (first) cap(`¡${f.name}: su favorita!`); }
  else if (tst === 3) { ACT.fuego = { d: 2.6, f(o, u, t) { o.lid = -1.5; o.eyeS = 1.25; o.mouth = u > .5 ? 1 : .1; o.hx = -.15; wavyArms(o, t); kick(o, t, .5, 22); o.y = Math.abs(Math.sin(t * 11)) * .1; }, ev: [[.1, () => say('desperate', 1)], ...[...Array(12)].map((_, i) => [.5 + i * .12, () => { part('puff', mouthW(_b), { vx: rnd(-.4, .4), vy: rnd(0, .5), vz: 2.4, s: .3, grow: 2, life: .5, c: pick([0xff5a1a, 0xffa61a, 0xffe25a]) }); if (i % 4 === 0) sfx('whoosh'); }])] }; play('fuego'); gain(2); if (first) cap(`¡${f.name} pica!`); }
  else if (tst === -1) { ACT.guacala = { d: 1.8, f(o, u) { o.tng = 1.2; o.mouth = .5; o.lid = .5; o.btilt = .5; o.hy = Math.sin(u * 14) * .35; o.ear = -.4; }, ev: [[.1, () => { sfx('toot'); burst('crumb', mouthW(_b), 9, 2, { s0: .08, vz: 1.2 }); }]] }; play('guacala'); D.h = was + .08; if (first) cap(`${f.name} no le gusta`); }
  else if (was > .9) { ACT.lleno = { d: 2.6, f(o, u, t) { o.rx = -.12; o.a0x = o.a1x = -.7; o.a0z = o.a1z = .35; o.a0e = o.a1e = .9; o.lid = .4; o.mouth = u > 1 && u < 1.6 ? .9 : .05; o.sq = -.04; }, ev: [[1, () => { sfx('burp'); buzz(20); part('puff', mouthW(_b), { vz: .8, vy: .4, s: .3, grow: 1.6, life: .8, c: 0xd8e8b0 }); }]] }; play('lleno'); }
  else { gain(1.5); play('si'); say('happy', .6); burst('heart', headW(_b), 3, 1.2, { g: 0, s0: .2 }); }
}
function foodTick(dt) {
  if (!F || F.st === 'prop') return; const p = F.s.position, m = mouthW(_a); F.sh.visible = F.st === 'fall' || F.st === 'ground'; F.sh.position.set(p.x, .011, p.z); F.sh.scale.setScalar(.2);
  if (F.st === 'hand' || F.st === 'arc') {
    if (F.st === 'arc') { F.t0 += dt / .7; const k = Math.min(1, F.t0); p.lerpVectors(F.a, m, k); p.y += Math.sin(k * Math.PI) * .9; F.s.material.rotation = (1 - k) * 5; if (k >= 1) return eat(); }
    lookAtW(p); const d = p.distanceTo(m); F.near = d; if (d < .46 && !(act && ['comer', 'rechazo'].includes(act.n)) && ['idle'].includes(mode)) return eat(); if (d > 1.5 && F.st === 'hand' && free() && D.h < .9) { q.want = 1; } return;
  }
  if (F.st === 'fall') { F.v.y -= 11 * dt; p.addScaledVector(F.v, dt); p.z = ease(p.z, Math.min(p.z, .9), 3, dt); p.x = cl(p.x, -boundX, boundX); if (p.y < .26) { p.y = .26; if (F.v.y < -1.6) { F.v.y *= -.4; sfx('plate'); } else { F.st = 'ground'; F.g = 0; } } }
  if (F.st === 'ground') { F.g += dt; if (F.g > .5 && free()) { if (D.h > .97) { if (F.g > 6) { burst('puff', p, 5, .8, { g: 0 }); noFood(); } return; } const x = p.x + (q.x > p.x ? .55 : -.55); go(x, p.z - .3, 2, () => { if (!F || F.st !== 'ground') return; ACT.recoge = { d: .7, f(o, u) { o.rx = .8 * hp(u, 0, .7); o.a0x = o.a1x = -1.2; if (F?.st === 'ground' && u > .35) F.st = 'pick'; }, end() { if (F) eat(); } }; play('recoge'); }); } }
  if (F?.st === 'ground' && fg) noFood();
  if (F?.st === 'pick' || F?.st === 'mouth') { mouthW(_a); _a.z += .1; _a.y -= .02; p.lerp(_a, 1 - Math.exp(-22 * dt)); F.s.material.rotation = 0; }
}

/* ---------- acariciar, levantar, lanzar ---------- */
const ray = new THREE.Raycaster(), nd = new THREE.Vector2();
function toWorld(e, z, out) { const b = cv.getBoundingClientRect(); nd.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(nd, C); const o = ray.ray.origin, d = ray.ray.direction, k = (z - o.z) / d.z; return out.copy(o).addScaledVector(d, k); }
function groundAt(e, out) { const b = cv.getBoundingClientRect(); nd.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(nd, C); const o = ray.ray.origin, d = ray.ray.direction; if (d.y > -.02) return null; return out.copy(o).addScaledVector(d, -o.y / d.y); }
function lookAtW(p) { headW(_c); look.x = cl((p.x - _c.x) * .9, -1, 1); look.y = cl((p.y - _c.y) * .9, -1, 1); look.t = .6; }
const scr2 = (w, b) => { _c.copy(w).project(C); return [b.left + (_c.x + 1) / 2 * b.width, b.top + (1 - _c.y) / 2 * b.height]; };
function partAt(e) {   // ¿qué parte del pudú toca el dedo?
  if (!G.visible || mode === 'away' || mode === 'ufo') return null; const b = cv.getBoundingClientRect(), X = e.clientX, Y = e.clientY, h = headW(V(0, 0, 0)), [hx, hy] = scr2(h, b), [, y2] = scr2(h.clone().setY(h.y + .5), b), k = Math.abs(hy - y2) / .5; ptr && (ptr.k = k);
  const [nx, ny] = scr2(noseW(V(0, 0, 0)), b), [bx, by] = scr2(bellyW(V(0, 0, 0)), b), [fx, fy] = scr2(P.root.localToWorld(V(0, -.32, .1)), b); const d = (x, y) => Math.hypot(X - x, Y - y) / k;
  if (d(nx, ny) < .13) return 'nose'; if (d(hx, hy - .1 * k) < .6) return 'head'; if (d(bx, by) < .5) return 'belly'; if (d(fx, fy) < .36) return 'feet'; return null;
}
const nearW = (e, p, r) => { const b = cv.getBoundingClientRect(), [x, y] = scr2(p, b), [x2, y2] = scr2(V(p.x, p.y + 1, p.z), b); return Math.hypot(e.clientX - x, e.clientY - y) < Math.max(r * Math.hypot(x2 - x, y2 - y), 30); };
function down(e) {
  if (!on || ptr) return; e.preventDefault(); if (fg) { const b = cv.getBoundingClientRect(); return order(e.clientX > b.left + b.width / 2 ? 'punch' : 'dodge'); } lastTouch = clock; try { cv.setPointerCapture(e.pointerId); } catch (_) { }
  ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), path: 0, h: [] };
  for (const p of W.poos) if (nearW(e, p.position, .3)) { ptr = null; return cleanPoo(p); }
  if (W.gift.on && nearW(e, W.gift.g.position, .8)) { ptr = null; return popGift(); }
  if (F && (F.st === 'ground' || F.st === 'fall') && nearW(e, F.s.position, .4)) { F.st = 'hand'; ptr.kind = 'food'; walk = null; return; }
  if (mode === 'bath') { ptr.kind = 'wash'; return wash(e); }
  if (W.ball.on && nearW(e, W.ball.p, .42)) { ptr.kind = 'ball'; W.ball.held = true; if (walk?.ball) walk = null; return; }
  if (W.box.on && W.box.in && nearW(e, V(W.box.g.position.x, .5, W.box.g.position.z), .7)) { ptr = null; return boxPop(); }
  const p = partAt(e); if (p) { ptr.kind = 'pet'; ptr.part = p; if (mode === 'sleep') { ptr.sl = 1; } return; }
  ptr.kind = W.kite.on ? 'wind' : 'air';
}
function move(e) {
  if (!ptr || e.pointerId !== ptr.id) { if (on && e.pointerType === 'mouse' && mode === 'idle') { toWorld(e, .5, _b); lookAtW(_b); } return; }
  const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y, d = Math.hypot(dx, dy), now = performance.now(); ptr.x = e.clientX; ptr.y = e.clientY; ptr.path += d; ptr.h.push([now, e.clientX, e.clientY]); while (ptr.h.length > 2 && now - ptr.h[0][0] > 90) ptr.h.shift(); lastTouch = clock;
  if (ptr.kind === 'food') { if (F) dragFood(e); return; } if (ptr.kind === 'wash') return wash(e, d); if (ptr.kind === 'wind') { W.kite.wind = cl(W.kite.wind + dx * .03, -7, 7); W.kite.vy += -dy * .012; if (Math.abs(dx) > 8 && Math.random() < .4) { toWorld(e, -1, _b); part('leaf', _b, { vx: dx * .12, vy: rnd(-.3, .5), sway: 1, s: .14, life: 1.1, c: 0xcfe8a0, spin: 5 }); sfx('whoosh'); } return; }
  if (ptr.kind === 'ball') { toWorld(e, W.ball.p.z, _b); W.ball.tx = _b.x; W.ball.ty = Math.max(.25, _b.y); return; }
  if (ptr.kind === 'pet' && mode !== 'held') {
    toWorld(e, q.z + .3, _b); const g = grow(), far = Math.hypot(_b.x - q.x, _b.y - cl(_b.y, .3, 2 * g)) > .66 * g, lift = _b.y > headW(_a).y + .8 * g || far;
    if (lift && !ptr.sl) return grab(e); if (ptr.sl) return;
    if (d > 1) stroke(d / (ptr.k || 100), partAt(e) || ptr.part, _b);
  }
  if (mode === 'held') { toWorld(e, .35, _b); q.tx = _b.x; q.ty = _b.y; }
}
function up(e) {
  if (!ptr || e.pointerId !== ptr.id) return; const p = ptr; ptr = null; p.x = e.clientX; p.y = e.clientY; if (p.kind === 'food') return dropFood(); if (p.kind === 'wash') { W.sponge.visible = W.shower.visible = false; return; }
  const now = performance.now(), h = p.h.filter(a => now - a[0] < 130); let vx = 0, vy = 0; if (h.length > 1) { const a = h[0], b = h[h.length - 1], s = Math.max(.012, (b[0] - a[0]) / 1000); toWorld({ clientX: a[1], clientY: a[2] }, .35, _a); toWorld({ clientX: b[1], clientY: b[2] }, .35, _b); vx = (_b.x - _a.x) / s; vy = (_b.y - _a.y) / s; }
  if (p.kind === 'ball') { const b = W.ball; b.held = false; b.v.set(cl(vx, -9, 9), cl(vy, -4, 9), vy > 5 ? -vy * .35 : 0); b.kicks = 0; if (Math.hypot(vx, vy) > 2) sfx('whoosh'); return; }
  if (mode === 'held') return release(vx, vy, e.type === 'pointercancel');
  if (e.type === 'pointercancel') return;
  const tap = p.path < 14 && now - p.t < 380; if (p.kind === 'pet') { if (p.sl) return wake(true); if (tap) return poke(p.part); if (tk) strokeEnd(); return; }
  if (tap && p.kind === 'air' && mode === 'idle') { const g = groundAt(e, _b); if (g && g.z > -3.5 && !act) { part('puff', g, { s: .3, grow: 1, life: .4 }); go(g.x, g.z, 2.1, () => { if (Math.random() < .4) play('si'); }); } else { toWorld(e, -1, _b); lookAtW(_b); look.t = 1.5; } }
}
/* caricias: ronronea, se inclina hacia el dedo y salen corazones */
function stroke(d, prt, p) {
  if (mode !== 'idle') return; if (!tk) { tk = { n: 0, t: 0, s: 0 }; if (act && !['comer', 'cosquilla'].includes(act.n)) { const l = act.n; endAct(); tk.after = l; } walk = null; }
  tk.n += d; tk.t = .3; tk.part = prt; tk.x = cl((p.x - q.x) * 1.6, -1, 1); upset = Math.max(0, upset - d * .5);
  if (prt === 'belly' && tk.n > 3.2 && !act) { strokeEnd(); D.j = Math.min(1, D.j + .06); gain(1); return play('cosquilla'); }
  tk.s += d; if (tk.s > .75) { tk.s = 0; sfx('purr'); buzz(6); part('heart', _b.copy(p).setZ(q.z + .7), { vx: rnd(-.3, .3), vy: .9, sway: .4, s: rnd(.17, .3), life: 1.2 }); D.j = Math.min(1, D.j + .012); gain(.25); if (tk.n > 1.6) learn(1); }
}
function strokeEnd() { if (!tk) return; const n = tk.n; tk = null; if (n > 5 && !act && Math.random() < .5) { play('si'); say('happy', .5); } }
let pokes = 0, pokeT = 0;
function poke(prt) {
  if (mode !== 'idle') return; if (act?.n === 'comer') return; pokes = clock - pokeT < 1.3 ? pokes + 1 : 1; pokeT = clock; walk = null;
  if (act?.n === 'vidrio') { endAct(); say('laugh', .6); return play('susto'); }
  if (pokes >= 6) { pokes = 0; upset = 5; D.j = Math.max(0, D.j - .05); return play('berrinche'); }
  if (prt === 'nose') { sfx('squeak'); return play('estornudo'); } if (prt === 'belly') { D.j = Math.min(1, D.j + .02); return play(pokes > 1 ? 'cosquilla' : 'hipo'); } if (prt === 'feet') { sfx('boing'); return play('salto'); }
  q.sqv -= 1.6; if (trick && clock < trick.until) { learn(-1); return play('reto'); } if (pokes >= 3) return play('reto'); look.x = 0; look.y = .5; look.t = 1; sfx('pop'); part('huh', headW(_b).add(_c.set(.35, .6, .2)), { vy: .5, s: .32, life: .9 });
}
function grab(e) { if (mode !== 'idle') return; if (act) endAct(); tk = null; walk = null; mode = 'held'; toWorld(e, .35, _b); q.tx = _b.x; q.ty = _b.y; q.heldT = 0; sfx('whoosh'); say(D.lvl > 3 ? 'happy' : 'nervous', .6); buzz(12); if (W.kite.on) stopKite(); cv.style.cursor = 'grabbing'; if (!D.seen.fling) { cap('Lánzalo hacia arriba, bien fuerte'); } }
function release(vx, vy, soft) {
  cv.style.cursor = ''; q.vx = cl(vx * .85, -13, 13); q.vy = cl(vy * .9, -8, 16); q.vz = 0; const sp = Math.hypot(vx, vy); if (soft) q.vx = q.vy = 0;
  if (!soft && vy > 3.8) { D.seen.fling = 1; return launch(vx, vy); }
  mode = 'fly'; q.fall = 0; q.top = q.y; q.sp = cl(-vx * 1.1, -13, 13); if (sp > 4) sfx('whoosh');
}
/* ¡lejos! sale volando detrás de los cerros, brilla una estrella… y vuelve de alguna forma */
function launch(vx, vy) {
  mode = 'away'; act && endAct(); D.throws++; D.leaf = Math.min(4, (D.leaf || 0) + 1); D.hurt = Math.min(1, (D.hurt || 0) + .12); D.c = Math.max(.1, D.c - .05); q.az = { u: 0, x: q.x, y: q.y, z: q.z, dx: cl(vx * 1.1, -9, 9), pow: cl(4 + vy * 1.1, 7.5, 22) }; sfx('fling'); say('desperate', 1.3); buzz([20, 30, 40]); shake = 6;
  const m = Math.round(q.az.pow * q.az.pow * .42 + Math.random() * 6); q.az.m = m; D.e = Math.max(.05, D.e - .02);
}
function awayTick(dt, t) {
  const a = q.az; a.u += dt; const D1 = 1.8; wavyArms(PO, t, 1.3); kick(PO, t, .9, 20); PO.mouth = 1; PO.eyeS = 1.25; PO.lid = -1.5;
  if (a.u < D1) { const k = a.u / D1; q.x = a.x + a.dx * k * 1.3; q.z = a.z - 44 * Math.pow(k, 1.1); q.y = a.y * (1 - k) + (5.6 + a.pow * .14) * Math.sin(k * 1.45); q.tw += dt * 11; q.roll += dt * 4; if (Math.random() < dt * 26) part('puff', _b.set(q.x, q.y + .8, q.z), { s: .25 + k * 1.4, life: .55, grow: .5 }); return; }
  if (!a.st) { a.st = 1; G.visible = false; q.roll = q.tw = 0; part('glint', _b.set(q.x, q.y + .8, q.z), { s: 7, life: .9, spin: 3, top: 1 }); sfx('twinkle'); const rec = a.m > D.rec; if (rec) D.rec = a.m; big(`${a.m} metros${rec ? ' ¡Récord!' : ''}`); if (rec && D.throws > 1) gain(2); keepIt(); }
  if (a.u > D1 + 1.9 && !a.b) { a.b = 1; let k; do k = pick(['corre', 'paraguas', 'condor', 'cabeza', 'caja']); while (k === q.lastBack); q.lastBack = k; bubT = 0; $('.ptbub').classList.remove('on'); BACK[k](); }
}
const landed = () => { q.y = 0; q.vy = 0; mode = 'idle'; };
const seq = { list: [], u: 0 }; const run = f => { seq.f = f; seq.u = 0; }, seqS = { u: 0 }, runS = f => { seqS.f = f; seqS.u = 0; };   // escenas largas: f(u, dt, t) devuelve true al terminar
const BACK = {
  corre() { mode = 'back'; q.x = rnd(-3, 3); q.z = -13; q.y = 0; q.yaw = 0; G.visible = true; const x0 = q.x; run((u, dt, t) => { const k = Math.min(1, u / 2.6); q.z = -13 + 13 * k; q.x = x0 * (1 - k) + Math.sin(u * 3) * .3 * (1 - k); kick(PO, t, .95, 19); PO.y = Math.abs(Math.sin(t * 19)) * .16; PO.rx = .22; wavyArms(PO, t); PO.mouth = .7; if (Math.random() < dt * 14) part('puff', _b.set(q.x, .1, q.z), { s: .4, life: .5, grow: 1, c: 0xe8dcc0 }); if (k < 1) return; landed(); land(.8); ACT.jadeo = { d: 2.2, f(o, v) { o.rx = .35; o.mouth = .5 + Math.sin(v * 16) * .25; o.tng = .8; o.a0x = o.a1x = -.6; o.sq = Math.sin(v * 16) * .03; o.lid = -.3; }, ev: [.2, .7, 1.2].map(s => [s, () => burst('drop', headW(_b), 2, 1.2, { s0: .09 })]) }; play('jadeo', { cb: afterThrow }); return true; }); },
  paraguas() { mode = 'back'; q.x = 0; q.z = 0; q.y = 6.6; G.visible = true; W.umb.visible = true; sfx('lala', 0); let n = 0; run((u, dt, t) => { q.y = Math.max(0, 6.6 - u * 1.75); q.x = Math.sin(u * 1.6) * .45 * Math.min(1, q.y); q.tw = Math.sin(u * 1.6) * .16; PO.a1z = 2.95; PO.a1x = 0; PO.a1e = 0; PO.l0 = Math.sin(u * 3) * .25; PO.l1 = -PO.l0; happy(PO); if (u > n * .5) sfx('lala', n++); if (q.y > 0) return; q.tw = 0; landed(); land(.4); setTimeout(() => { W.umb.visible = false; if (on) burst('puff', headW(_b), 6, 1, { g: 0 }); }, 500); play('hola', { cb: afterThrow }); return true; }); },
  condor() { mode = 'back'; const c = W.condor; c.g.visible = true; G.visible = true; q.z = -.2; let dr = false; sfx('boo'); run((u, dt, t) => { c.g.position.set(5.2 - u * 2.6, 3.35 + Math.sin(u * 3) * .18 + (u > 2 ? (u - 2) * 1.4 : 0), -.3); c.w.forEach(w => w.rotation.x = w.userData.s * (-.6 + Math.sin(t * 9) * .5)); if (!dr) { q.x = c.g.position.x; q.y = c.g.position.y - 2.5 * grow(); q.tw = Math.sin(t * 5) * .12; wavyArms(PO, t, .4); kick(PO, t, .4, 9); PO.lid = -1.4; if (u >= 2) { dr = true; q.vy = 0; sfx('fall'); say('desperate', .8); } } else if (q.y > 0) { q.vy -= 13 * dt; q.y = Math.max(0, q.y + q.vy * dt); wavyArms(PO, t); q.tw = 0; PO.mouth = .9; if (q.y <= 0) { land(1.6); splatT = 1; ACT.aplasta.f0 = 0; play('aplasta'); mode = 'idle'; } } if (u > 4.4) { c.g.visible = false; if (mode === 'back') landed(); return true; } }); },
  cabeza() { mode = 'back'; G.visible = true; q.x = 0; q.z = 2.6; q.roll = 0; q.tw = Math.PI; let b = 0; run((u, dt, t) => { const k = sg(u, .2, .8) - sg(u, 2.4, 2.8); q.y = C.position.y + 1.9 - k * 1.75; q.tw = Math.PI + Math.sin(u * 4) * .08; PO.a0z = PO.a1z = 2.6; PO.mouth = u > .9 ? .8 : .1; PO.eyeS = 1.1; PO.brow = .6; if (u > .9 && !b) { b = 1; say('cheer', 1); sfx('boo'); big('¡Bu!'); shake = 5; } if (u < 2.8) return; q.tw = 0; q.z = 0; q.y = 5; q.vy = 0; q.vx = q.vz = 0; q.sp = 6; q.top = 5; q.fall = 0; mode = 'fly'; sfx('fall'); return true; }); },
  caja() { mode = 'back'; const b = W.box; clearToys(); b.on = true; b.g.visible = true; b.g.position.set(0, 7, 0); b.open = b.to = 0; b.g.rotation.y = -.3; b.vy = 0; b.in = false; let hit = 0, s = 0; run((u, dt) => { b.vy -= 14 * dt; b.g.position.y += b.vy * dt; if (b.g.position.y < 0) { b.g.position.y = 0; if (b.vy < -2.5) { b.vy *= -.28; sfx('thud'); burst('puff', _b.set(0, .1, .4), 8, 1.4, { g: 0, c: 0xe8dcc0, s0: .35 }); shake = 6; } else b.vy = 0; hit = hit || u; } if (hit && u > hit + .7) { b.g.rotation.z = Math.sin(u * 40) * .04 * (Math.sin(u * 5) > 0 ? 1 : 0); if (u > s + .35) { s = u; sfx('dig'); } } if (hit && u > hit + 2.2) { b.g.rotation.z = 0; q.x = 0; q.z = 0; b.in = true; boxPop(); return true; } }); },
};
let splatT = 0;
ACT.aplasta = { d: 2, f(o, u, t) { const k = sg(u, 0, .05) - sg(u, 1.1, 1.35); o.sq = -.42 * k; q.sq = Math.min(q.sq, .1); o.a0z = o.a1z = .3 + 1.2 * k; o.lz = .04 + .9 * k; o.lid = k > .5 ? (Math.floor(u * 8) % 2 ? .4 : .2) : -.95; o.tng = k; o.mouth = .25 * k; o.ear = -.4 * k; }, ev: [[1.12, () => { sfx('pop'); q.sqv += 6; }]], end() { play(Math.random() < .5 ? 'mareo' : 'sacudir', { cb: afterThrow }); } };
function afterThrow() {   // ¿le gustó? depende de cuánto lo hayas lanzado y de su carácter
  q.fun = (clock - (q.lastThr || -99) < 40 ? (q.fun || 0) + 1 : 1); q.lastThr = clock; if (q.fun <= 3) { D.j = Math.min(1, D.j + .08); gain(1.5); play('gano'); bubble('🤩', 1.6); } else { upset = 7; D.j = Math.max(0, D.j - .06); play('berrinche'); bubble('😤', 1.8); }
}
function flyTick(dt, t) {   // caída y rebotes de cuando lo sueltas o lo lanzas de lado
  q.vy -= 14 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.top = Math.max(q.top, q.y); q.tw += q.sp * dt; wavyArms(PO, t); kick(PO, t, .7, 18); PO.mouth = .8; PO.eyeS = 1.2; PO.lid = -1.5;
  const w = boundX + .25; if (Math.abs(q.x) > w) { q.x = Math.sign(q.x) * w; if (Math.abs(q.vx) > 2) { sfx('boing'); buzz(15); shake = 4; q.sqv -= 2; burst('star', _b.set(q.x, q.y + .9, .3), 4, 2); } q.vx *= -.6; q.sp *= -.6; }
  if (q.y > 0) return; q.y = 0; const v = -q.vy; if (v > 5.2 && q.fall < 3) { q.fall++; q.vy = v * .42; q.vx *= .7; land(1); sfx('boing'); q.sp *= .55; return; }
  const hard = q.top > 2.6; q.vx = q.vy = 0; q.tw = 0; q.roll = 0; mode = 'idle'; land(hard ? 1.4 : .7); if (hard) play(pick(['aplasta', 'mareo']), { cb: afterThrow }); else { gain(.4); play(Math.random() < .5 ? 'si' : 'hola'); }
}
function heldTick(dt, t) {
  const g = grow(); q.heldT += dt; const ox = q.x, tx = q.tx, ty = Math.max(0, q.ty - 1.62 * g); q.x = ease(q.x, tx, 20, dt); q.y = ease(q.y, ty, 20, dt); q.z = ease(q.z, 0, 8, dt); const vx = (q.x - ox) / Math.max(dt, .004);
  q.twv += (-60 * q.tw - 5 * q.twv - vx * 5.5) * dt; q.tw = cl(q.tw + q.twv * dt, -1.5, 1.5); const s = Math.min(1, Math.abs(vx) / 5); PO.a0z = PO.a1z = .9 + s; PO.a0x = PO.a1x = -.4; PO.a0e = PO.a1e = .5; kick(PO, t, .22 + s * .6, 7 + s * 10); PO.sq = .06; PO.ear = -.1; PO.brow = .5; PO.eyeS = 1.08; PO.mouth = s > .4 ? .7 : .15; PO.py = -.4; if (q.heldT > 3.5 && s < .1) { shut(PO); kick(PO, t, .1, 3); PO.mouth = .05; }   // se queda colgando, tranquilo
}

/* ---------- baño ---------- */
let bath = null;
function goBath() {
  stopToys(); if (F) noFood(); if (act) endAct(); walk = null; W.tub.on = true; W.tub.g.visible = true; W.tub.g.position.set(0, 0, 0); W.foam.forEach(m => { const p = m.userData.p0; if (p) { const k = lookWide(p.y); m.position.set(p.x * k, p.y, p.z * k); } }); bath = { foam: 0, rinse: 0, t: 0, ph: 'in', s: 0 }; mode = 'busy'; sfx('splash'); el.querySelector('[data-t=bath]').classList.add('sel');
  const x0 = q.x, z0 = q.z; q.yaw = 0; if (D.c < .6 && D.lvl < 6) bubble('😬', 1); run((u, dt) => { W.tub.k = ease(W.tub.k, 1, 9, dt); const k = sg(u, .45, 1.15); q.x = x0 * (1 - k); q.z = z0 * (1 - k); q.y = Math.sin(k * Math.PI) * 1.5 + k * .1; PO.a0z = PO.a1z = .3 + 2 * hp(u, .4, 1.2); PO.l0 = PO.l1 = -hp(u, .5, 1.1); if (u < 1.15) return; q.y = .1; mode = 'bath'; bath.ph = 'soap'; sfx('splash'); burst('drop', _b.set(0, .7, .3), 16, 3.2, { s0: .14, g: 8 }); land(1); if (!D.seen.bath) { D.seen.bath = 1; cap('Frótalo con la esponja'); } return true; });
}
function wash(e, d = 0) {
  if (!bath || mode !== 'bath') return; toWorld(e, .8, _b); const tool = bath.ph === 'soap' ? W.sponge : W.shower, off = bath.ph === 'soap' ? W.shower : W.sponge; off.visible = false; tool.visible = true; tool.position.copy(_b); if (bath.ph !== 'soap') { tool.position.y += .55; tool.rotation.z = .15; } else tool.rotation.z = Math.sin(clock * 14) * .3;
  bath.on = Math.abs(_b.x - q.x) < .85 && _b.y > .3 && _b.y < 2.6; bath.x = _b.x; bath.y = _b.y; lookAtW(_b);
  if (bath.ph === 'soap' && bath.on && d > 1) { bath.foam = Math.min(1, bath.foam + d / 2300); bath.s += d; if (bath.s > 50) { bath.s = 0; sfx('scrub'); buzz(5); part('bub', _b, { vx: rnd(-.5, .5), vy: rnd(.4, 1), sway: .6, s: rnd(.1, .26), life: 1.8 }); } if (bath.foam >= 1) { bath.ph = 'rinse'; W.sponge.visible = false; sfx('twinkle'); if (!D.seen.rinse) { D.seen.rinse = 1; cap('¡Ahora la ducha!'); } } }
}
function bathTick(dt, t) {
  bath.t += dt; PO.y = 0; PO.a0x = PO.a1x = -.9; PO.a0e = PO.a1e = .8; PO.a0z = PO.a1z = .5; W.duck.position.set(.5 + Math.sin(t * .7) * .12, .64 + Math.sin(t * 2.3) * .02, .5); W.duck.rotation.y = Math.sin(t * .5) * .8; W.duck.rotation.z = Math.sin(t * 2.3) * .08;
  if (bath.ph === 'soap') { if (bath.on && ptr) { laugh(PO, t); PO.mouth = .3; PO.hz = Math.sin(t * 5) * .14; PO.rz = Math.sin(t * 5 + 1) * .05; } else if (bath.foam > .4) { PO.lid = -.6; PO.mouth = .1; } }
  else { const w = bath.on && ptr && W.shower.visible; if (w) { bath.rinse = Math.min(1, bath.rinse + dt / 2.6); D.c = Math.min(1, D.c + dt * .5); shut(PO); PO.brow = .6; PO.mouth = .25; PO.hx = -.2; PO.ear = -.5; PO.a0z = PO.a1z = 1.2; if (Math.random() < dt * 60) part('drop', _b.set(bath.x + rnd(-.22, .22), bath.y + .45, .7), { vy: -4.5, g: 6, s: .12, life: .55 }); if (Math.random() < dt * 12) sfx('drip'); } if (bath.rinse >= 1) return endBath(); }
  const n = W.foam.length * (bath.foam * (1 - bath.rinse)); W.foam.forEach((m, i) => { const v = i < n; m.visible = v; if (v) m.scale.setScalar(m.userData.r * (1 + Math.sin(t * 3 + i) * .07)); });
}
function endBath(abort) {
  if (!bath) return; const clean = bath.rinse >= 1; W.sponge.visible = W.shower.visible = false; W.foam.forEach(m => m.visible = false); el.querySelector('[data-t=bath]').classList.remove('sel'); const b = bath; bath = null; mode = 'busy'; sfx('splash');
  run((u, dt) => { const k = sg(u, .05, .65); q.y = .1 * (1 - k) + Math.sin(k * Math.PI) * 1.2; q.z = k * .9; PO.a0z = PO.a1z = 2.2 * hp(u, 0, .7); W.tub.k = u > .7 ? ease(W.tub.k, 0, 9, dt) : 1; if (u > .7 && !b.l) { b.l = 1; q.y = 0; land(.8); if (!abort) play('sacudir', { cb: () => { if (clean) { D.c = 1; D.leaf = 0; gain(4); say('happy', .8); play('hola'); keepIt(); } } }); mode = 'idle'; } if (u < 1.3) return; W.tub.g.visible = false; W.tub.on = false; return true; });
}

/* ---------- dormir ---------- */
function goSleep(quiet) {
  stopToys(); if (F) noFood(); if (mode === 'bath') endBath(true); if (act) endAct(); walk = null; mode = 'busy'; W.bed.g.visible = true; W.bed.g.position.set(0, 0, 0); const x0 = q.x, z0 = q.z; q.yaw = 0; let y = 0;
  if (quiet) { W.bed.k = 1; lie(1); mode = 'sleep'; q.x = q.z = 0; D.sleep = 1; api.ix(0); return; }
  run((u, dt) => { W.bed.k = ease(W.bed.k, 1, 9, dt); if (u < 1.5) { ACT.bostezo.f(PO, u * 1.3); if (!y) { y = 1; sfx('snore', 1); } } const k = sg(u, 1.4, 2.1); q.x = x0 * (1 - k); q.z = z0 * (1 - k); q.y = Math.sin(k * Math.PI) * .7; lie(sg(u, 1.6, 2.2)); if (u < 2.25) return; land(.7); mode = 'sleep'; D.sleep = 1; q.sl = 0; api.ix(0); keepIt(); return true; });
}
const lie = k => { q.tw = 1.45 * k; q.low = 1.02 * k; };
const DREAM = ['🥟', '🌈', '🚀', '🦋', '🍦', '👑', '🎪'];
function sleepTick(dt, t) {
  q.sl = (q.sl || 0) + dt; D.e = Math.min(1, D.e + dt / 50); D.hurt = Math.max(0, (D.hurt || 0) - dt / 25); lie(1); shut(PO); PO.brow = .3; const b = Math.sin(t * 1.6); PO.sq = b * .035; PO.mouth = .12 + Math.max(0, b) * .22; PO.a0x = PO.a1x = -1; PO.a0e = PO.a1e = 1.5; PO.a0z = PO.a1z = .1; PO.l0 = -.5; PO.l1 = -.25; PO.ear = -.25;
  W.snot.visible = true; const s = Math.max(.01, .055 + b * .045); W.snot.scale.setScalar(s); W.snot.position.set(.02, -.03 - s * .7, .5 + s * .6); const sg2 = b > 0; if (sg2 !== q.sn) { q.sn = sg2; sfx('snore', sg2 ? 0 : 1); if (!sg2) part('z', headW(_b).add(_c.set(.2, .3, .3)), { vx: .25, vy: .7, sway: .4, s: .34, life: 2.2, grow: .5 }); }
  if (q.sl % 9 > 5 && bubT <= 0) bubble(D.h < .4 ? `<img alt="" src="${foods[0]?.url}">` : pick(DREAM), 3.4); if (Math.sin(t * .31) > .985) PO.l0 = Math.sin(t * 25) * .4; if (D.e >= 1 && q.sl > 6) wake();
}
function wake(tap) {
  if (mode !== 'sleep') return; D.sleep = 0; api.ix(.5); W.snot.visible = false; $('.ptbub').classList.remove('on'); if (tap) { sfx('pop'); burst('bub', headW(_b), 4, 1, { s0: .12, g: 0 }); } const good = D.e > .6; mode = 'busy'; run((u, dt) => { const k = sg(u, .1, .55); lie(1 - k); q.y = Math.sin(k * Math.PI) * .7; q.z = k * .8; W.bed.k = ease(W.bed.k, u > .5 ? 0 : 1, 9, dt); if (u < 1) return; lie(0); q.low = 0; q.y = 0; W.bed.g.visible = false; mode = 'idle'; land(.5); if (good) { play('bostezo', { cb: () => play('hola') }); gain(1.5); } else { upset = 4; play('berrinche'); bubble('🥱', 1.6); } return true; });
}

/* ---------- juguetes ---------- */
function clearToys() { W.ball.on = W.ball.g.visible = W.ball.sh.visible = false; W.top.on = W.top.g.visible = W.top.sh.visible = false; W.box.on = W.box.g.visible = W.box.sh.visible = W.box.in = false; stopKite(); }
function stopToys() { if (W.box.in) { G.visible = true; W.box.in = false; q.y = 0; mode = 'idle'; } clearToys(); }
function toy(k) {
  if (busy()) return; if (k === 'fight') { if (!api.chef()) return; return openTray('foes'); } if (mode === 'sleep') return wake(true); if (D.e < .1) { cap('Está muy cansado para jugar'); return play('bostezo'); } const was = W[k].on; if (mode === 'box') boxOut(); if (act) endAct(); walk = null; stopToys(); if (was) { sfx('pop'); return; }
  D.e = Math.max(.05, D.e - .03); sfx('pop'); if (k === 'ball') { const b = W.ball; b.on = b.g.visible = true; b.p.set(rnd(-.4, .4), 3.6, .7); b.v.set(0, 0, 0); b.n = 0; if (!D.seen.ball) { D.seen.ball = 1; cap('Tírale la pelota'); } }
  if (k === 'top') { const o = W.top; o.on = o.g.visible = true; o.t = 0; o.g.position.set(cl(q.x + (q.x > 0 ? -.85 : .85), -boundX, boundX), 1.6, .75); o.vy = 0; o.hit = 0; train(.02, .015); sfx('whoosh'); topAct(); }
  if (k === 'box') { const b = W.box; b.on = b.g.visible = true; b.open = b.to = 1; b.vy = 0; b.g.position.set(cl(q.x > 0 ? -.35 : .35, -boundX, boundX), 0, .1); b.g.rotation.set(0, -.25, 0); b.g.scale.setScalar(1); b.pop = 0; train(.02, .015); land(0); burst('puff', _b.copy(b.g.position).setY(.4), 9, 1.4, { g: 0, s0: .4 }); boxIn(); }
  if (k === 'kite') { const o = W.kite; o.on = o.g.visible = true; o.x = q.x + .3; o.y = 2; o.vx = 0; o.vy = 1.5; o.wind = 0; o.t = 0; go(0, .2, 1.8); if (!D.seen.kite) { D.seen.kite = 1; cap('Desliza el dedo por el cielo para hacer viento'); } }
}
function ballTick(dt, t) {
  const b = W.ball; if (!b.on) return; b.sh.visible = true;
  if (b.held) { const ox = b.p.x; b.p.x = ease(b.p.x, b.tx ?? b.p.x, 24, dt); b.p.y = ease(b.p.y, b.ty ?? b.p.y, 24, dt); b.p.z = ease(b.p.z, .7, 6, dt); b.g.rotation.z -= (b.p.x - ox) * 3; }
  else { b.v.y -= 11 * dt; b.p.addScaledVector(b.v, dt); if (b.p.y < b.r) { b.p.y = b.r; if (b.v.y < -1.2) { sfx('boing'); b.v.y *= -.68; } else b.v.y = 0; b.v.x *= 1 - 1.4 * dt; b.v.z *= 1 - 1.4 * dt; } const w = boundX + .3; if (Math.abs(b.p.x) > w) { b.p.x = Math.sign(b.p.x) * w; b.v.x *= -.75; if (Math.abs(b.v.x) > 1) sfx('boing'); } if (b.p.z > 1.5) { b.p.z = 1.5; b.v.z *= -.6; } if (b.p.z < -3) { b.p.z = -3; b.v.z = Math.abs(b.v.z) * .7; } b.g.rotation.z -= b.v.x * dt * 4; b.g.rotation.x += b.v.z * dt * 4; }
  b.sh.position.set(b.p.x, .011, b.p.z); b.sh.scale.setScalar(.24 / (1 + b.p.y * .4)); if (mode !== 'idle' || tk) return; if (!act) { lookAtW(b.p); q.exc = b.held ? 1 : 0; }
  if (b.held || act) return; const dx = b.p.x - q.x, dz = b.p.z - q.z, d = Math.hypot(dx, dz), hd = 1.35 * grow();
  if (d < .62 && Math.abs(b.p.y - hd) < .5 && b.v.y < 1) return hitBall(1);                 // cabezazo en el aire
  if (d < .6 && b.p.y < .5 && Math.abs(b.v.y) < 2) return hitBall(0);
  if (!walk || (walk.ball && Math.hypot(walk.x - b.p.x, walk.z - b.p.z) > .25)) { walk = null; go(b.p.x - Math.sign(dx || 1) * .1, Math.min(b.p.z - .4, 1), 2.7); walk.ball = 1; }
}
function hitBall(hd) { const b = W.ball; walk = null; b.n++; b.v.set(rnd(-1.6, 1.6) - q.x * 1.1, hd ? rnd(4.6, 5.4) : rnd(5, 5.8), rnd(.1, .6) - (b.p.z - .5) * .6); sfx('boing'); buzz(10); D.j = Math.min(1, D.j + .02); D.e = Math.max(.05, D.e - .006); train(.014, .012); burst('star', b.p, 3, 1.6, { s0: .13 }); play('cabezazo'); if (b.n % 5 === 0) { big(`${b.n}`); gain(2); say('cheer', .6); } else gain(.4); }
function topAct() { ACT.mira = { d: 6.4, f(o, u) { const g = W.top.g.position, a = u * 5; o.px = cl((g.x - q.x) * 1.2, -1, 1) + Math.cos(a) * .3; o.py = -.7 + Math.sin(a) * .2; o.hy = cl((g.x - q.x) * .7, -.6, .6); o.hx = .25; if (u > 1.6) { const k = sg(u, 1.6, 3); o.hz = Math.sin(a) * .3 * k; o.hx = .25 + Math.cos(a) * .2 * k; o.mouth = .3 * k; } if (u > 3.4 && u < 6.1) { q.yaw = (u - 3.4) * 9; o.a0z = o.a1z = 1.5; o.a0e = o.a1e = .1; o.y = .05; happy(o); } }, ev: [[3.4, () => { sfx('whoosh'); say('laugh', 1); }], [4.6, () => sfx('whoosh')]], end() { q.yaw = 0; } }; play('mira', { cb: () => { gain(2); D.j = Math.min(1, D.j + .1); play('mareo'); } }); }
function topTick(dt, t) {
  const o = W.top; if (!o.on) return; o.t += dt; const p = o.g.position; o.sh.visible = true; if (p.y > 0) { o.vy -= 12 * dt; p.y = Math.max(0, p.y + o.vy * dt); if (!p.y) { if (o.vy < -2) { o.vy *= -.25; p.y = .001; sfx('plate'); } } }
  const k = cl(1 - o.t / 8, 0, 1); o.top.rotation.y -= dt * (6 + 34 * k); p.x += Math.cos(o.t * 1.7) * .22 * dt; p.z += Math.sin(o.t * 1.7) * .16 * dt; const w = o.t > 5.2 ? sg(o.t, 5.2, 8) : .03; o.g.rotation.set(Math.sin(o.t * 9) * w * .7, 0, Math.cos(o.t * 9) * w * .7); if (o.t > 8) { o.g.rotation.z = 1.35; if (!o.hit) { o.hit = 1; sfx('thud'); } } o.sh.position.set(p.x, .011, p.z); o.sh.scale.setScalar(.2); if (o.t > 10.5) { burst('puff', p, 5, .8, { g: 0 }); o.on = o.g.visible = o.sh.visible = false; }
}
function boxIn() {   // se mete solo: los pudúes y las cajas
  const b = W.box, p = b.g.position; play('susto', { cb: () => go(p.x + (q.x > p.x ? 1 : -1), .1, 2, () => { mode = 'busy'; const x0 = q.x, z0 = q.z; let l = 0; run((u, dt) => { const k = sg(u, .2, .85); q.x = x0 + (p.x - x0) * k; q.z = z0 + (p.z - .02 - z0) * k; q.y = Math.sin(k * Math.PI) * 1.5; PO.a0z = PO.a1z = .3 + 2 * hp(u, .2, .9); PO.sq = -.25 * hp(u, 0, .2); if (u > .85 && !l) { l = 1; sfx('thud'); b.wob = 1; } if (l) { q.y = -1.35 * sg(u, .85, 1.1); PO.sq = -.2; } if (u < 1.15) return; b.to = 0; b.in = true; mode = 'box'; b.t = 0; b.st = 0; sfx('plate'); return true; }); }) });
}
function boxTick(dt, t) {
  const b = W.box; if (!b.on) return; b.open = ease(b.open, b.to, 12, dt); b.f.forEach(f => f.rotation.z = -f.userData.s * (b.open * 2.3)); b.sh.visible = b.g.visible; b.sh.position.set(b.g.position.x, .011, b.g.position.z); b.sh.scale.setScalar(.85); if (mode !== 'box') return;
  b.t += dt; const u = b.t % 4.2; G.visible = u > 1.6 && u < 3.4; b.to = G.visible ? .32 : 0; if (G.visible) { const k = sg(u, 1.6, 1.9) - sg(u, 3.1, 3.4); q.y = -1.35 + k * .52; PO.px = Math.sin(u * 5) * .9; PO.lid = -1.2; PO.ear = .3; PO.sq = -.2; PO.a0z = PO.a1z = .1; PO.a0x = PO.a1x = -.3; } else if (u < .5) b.g.rotation.z = Math.sin(t * 45) * .035; else b.g.rotation.z = 0; if (b.t > 24) boxPop();
}
function boxOut() { G.visible = true; q.y = 0; q.z = Math.max(q.z, .2); mode = 'idle'; W.box.in = false; }
function boxPop() {   // ¡sorpresa!
  const b = W.box, p = b.g.position; b.in = false; b.to = 1; b.open = .7; b.g.rotation.z = 0; G.visible = true; q.x = p.x; q.z = p.z; mode = 'busy'; sfx('boing'); const kind = pick(['conf', 'heart', 'bub', 'star', 'leaf']); let l = 0;
  sfx(kind === 'star' ? 'twinkle' : 'pop'); for (let i = 0; i < 26; i++) part(kind, _b.set(p.x, .9, p.z), { vx: rnd(-2.2, 2.2), vy: rnd(2.5, 6), vz: rnd(-.5, 1.6), g: kind === 'bub' ? 1.4 : 5, sway: 1, life: rnd(1.2, 2.2), s: rnd(.13, .28), spin: rnd(-8, 8), c: kind === 'conf' || kind === 'leaf' ? pick([0xff5a5a, 0xffd35a, 0x5ac8ff, 0x7ae07a, 0xff8ad0]) : 0xffffff }); shake = 6; buzz([15, 25, 30]); say('cheer', 1.1);
  run((u, dt, t) => { const k = Math.min(1, u / .95); q.y = -.3 * (1 - k) + Math.sin(k * Math.PI) * 1.8; q.z = p.z + k * .95; wavyArms(PO, t); PO.mouth = .9; q.roll = -sg(u, .1, .85) * 6.283; if (k < 1) return; if (!l) { l = 1; q.roll = 0; q.y = 0; land(1.1); mode = 'idle'; D.j = Math.min(1, D.j + .12); gain(3); play('gano'); } b.g.scale.setScalar(Math.max(.01, 1 - sg(u, 1.4, 1.8))); if (u < 1.8) return; b.on = b.g.visible = b.sh.visible = false; b.g.scale.setScalar(1); return true; });
}
function stopKite() { const k = W.kite; k.on = k.g.visible = false; if (mode === 'kfly') { mode = 'fly'; q.vx = q.vy = 0; q.top = q.y; q.fall = 0; q.sp = 0; } }
function kiteTick(dt, t) {
  const k = W.kite; if (!k.on) return; k.t += dt; k.wind = ease(k.wind, Math.sin(t * .4) * .6, .7, dt); const tx = q.x + .35 + k.wind * .24, ty = 3.05 + Math.abs(k.wind) * .1 + Math.sin(t * 1.3) * .12 + q.y * .5; k.vx += ((tx - k.x) * 9 - k.vx * 2.4) * dt; k.vy += ((ty - k.y) * 9 - k.vy * 2.4) * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.k.position.set(k.x, k.y, -.7); k.k.rotation.z = -k.vx * .3 + Math.sin(t * 4) * .06; k.tail.forEach((m, i) => m.position.x = Math.sin(t * 6 - i * .8) * .05 * (i + 1) - k.vx * .03 * (i + 1));
  const h = P.arms[1].userData.hand.getWorldPosition(_a), a = k.line.geometry.attributes.position; for (let i = 0; i < 9; i++) { const u = i / 8; a.setXYZ(i, h.x + (k.x - h.x) * u, h.y + (k.y - .05 - h.y) * u - Math.sin(u * Math.PI) * .16, h.z + (-.7 - h.z) * u); } a.needsUpdate = true;
  if (mode === 'kfly') { q.kt += dt; q.y = ease(q.y, .9 + Math.sin(t * 2) * .2, 1.6, dt); q.x = cl(q.x + k.wind * .16 * dt, -boundX, boundX); PO.a1z = 2.9; PO.a1x = -.1; PO.a1e = 0; kick(PO, t, .5, 9); PO.mouth = .8; PO.eyeS = 1.15; q.tw = Math.sin(t * 2) * .16; if (q.kt > 3.4) { mode = 'fly'; q.tw = 0; q.vx = 0; q.vy = 0; q.top = 3; q.fall = 0; q.sp = 0; gain(3); D.j = Math.min(1, D.j + .1); } }
  else if (mode === 'idle' && Math.abs(k.wind) > 5.2 && !act && !walk) { mode = 'kfly'; q.kt = 0; say('cheer', 1); sfx('whoosh'); } if (Math.abs(k.vx) > 1.6) { train(dt * .006, dt * .005); } if (Math.abs(k.vx) > 1.6) D.j = Math.min(1, D.j + dt * .012); if (k.t > 45 && mode === 'idle') stopKite();
}

/* ---------- pelea con los chefs: guantes, amagos y esquives ---------- */
let fg = null, E = null, FG = null; const FO = {};
const FB = { x: 1.9, y: 0, yaw: -.95, lean: 0, side: 0, sq: 0, hx: 0, hy: 0, hz: 0, mouth: .1, lid: -1.2, ang: 0, brow: 0, lx: -.34, ly: .98, lz: .72, rx: .34, ry: .98, rz: .72, l0: 0, l1: 0, spin: 0 }, fc = { ...FB };
function foeRig() {   // el chef del juego con barriga, piernas y guantes; se arma una sola vez
  if (E) { api.chefTake(FG); } else { E = api.chef(); if (!E) return false; const p = E.P; FG = grp(S); FG.scale.setScalar(.56); api.chefTake(FG);
    W.foeB = grp(p.body); W.foeB.add(new THREE.Mesh(new THREE.LatheGeometry([[0, .86], [.2, .85], [.42, .8], [.55, .68], [.62, .4], [.66, .1], [.6, -.22], [.36, -.42], [0, -.46]].map(a => new THREE.Vector2(...a)), 26), p.M.jacket)); W.foeB.children[0].scale.z = .82; W.foeB.add(mk(new THREE.CylinderGeometry(.655, .63, .13, 26), M.dark, [0, -.06, 0], [1.01, 1, .84]), mk(ball, M.blue, [0, -.13, 0], [.655, .37, .55]), mk(box, M.yel, [0, -.06, .55], [.17, .15, .04]));
    W.foeL = [-1, 1].map(s => { const g = grp(W.foeB, [s * .27, -.32, 0]); g.add(mk(new THREE.CapsuleGeometry(.19, .3, 4, 10), M.blue, [0, -.2, 0]), mk(ball, M.dark, [0, -.62, .1], [.2, .14, .31])); return g; });
    W.foeG = p.arms.map(a => { const g = glove(.27, [0, .12, 0]); a.hand.add(g); return g; }); W.pin = p.pin.clone(); W.pin.visible = false; W.pin.position.set(0, .1, .12); W.pin.scale.setScalar(1.05); p.arms[1].hand.add(W.pin); W.foeSh = shade(); }
  W.foeB.visible = true; W.foeG.forEach(g => g.visible = true); p0(); return true;
}
const p0 = () => { E.P.arms.forEach(a => { a.finger.visible = false; a.rod.visible = false; }); };
function foeBack() { if (!E || !FG.children.length) return; W.foeB.visible = false; W.foeG.forEach(g => g.visible = false); W.pin.visible = false; W.foeSh.visible = false; E.P.body.rotation.set(0, 0, 0); E.P.arms.forEach(a => { a.rod.visible = true; }); api.chefGive(); }
function foePose(o, dt, k = 16) {
  const p = E.P; for (const n in FB) fc[n] = ease(fc[n], o[n], n === 'x' || n === 'y' || n === 'spin' ? 60 : k, dt); const c = fc, sq = c.sq;
  FG.position.set(c.x, c.y + .43 * (1 - sq) + .0, -.05); FG.rotation.set(0, 0, 0); FG.rotation.z = c.spin; p.root.position.set(0, .32, 0); p.body.position.set(0, 0, 0); p.body.rotation.set(c.lean, c.yaw, c.side); p.body.scale.set(1 + sq * .5, 1 - sq, 1 + sq * .5);
  p.head.rotation.set(c.hx + c.mouth * .06, c.hy, c.hz); p.up.rotation.x = -c.mouth * .52; p.arms[0].p.set(c.lx, c.ly, c.lz); p.arms[1].p.set(c.rx, c.ry, c.rz); p.arms.forEach(E.solve);
  fg.bl = (fg.bl ?? 2) - dt; const bl = fg.bl < .12; if (fg.bl < 0) fg.bl = rnd(1.5, 3.5); p.lids.forEach(l => { l.lid.rotation.x = bl ? 1.5 : c.lid; l.lt.rotation.z = l.s * .45 * c.ang; }); p.brows.forEach((b, i) => { const s = i ? 1 : -1; b.position.y = .52 + (p.browDY ? p.browDY[i] : 0) + c.brow * .06; b.rotation.z = Math.PI / 2 - s * (c.brow < 0 ? -c.brow * .45 : c.brow * .15); });
  W.foeL.forEach((l, i) => { l.rotation.x = i ? c.l1 : c.l0; }); p.hat.rotation.set(-.12, 0, (p.hatTilt || 0) + (1 - fg.f) * .3 + c.hz * .6); p.M.skin.color.copy(p.skinC).lerp(p.angC, Math.max(0, c.ang) * .35);
  W.foeSh.visible = FG.visible; W.foeSh.position.set(c.x, .012, -.05); W.foeSh.scale.setScalar(.55 / (1 + Math.max(0, c.y) * .6));
}
function foesTray() {
  const t = $('.pttray'), w = D.wins ||= {}; t.innerHTML = api.foes().map(o => `<button data-o="${o.id}" class="${o.ok ? '' : 'lock'}" aria-label="${o.name}"><img alt="" draggable="false"${FO[o.id] ? ` src="${FO[o.id]}"` : ''}>${w[o.id] ? '<em>⭐</em>' : ''}</button>`).join('');
  const todo = api.foes().filter(o => !FO[o.id]); if (!todo.length) return; const step = () => { if (tray !== 'foes' || !on || fg) return; const o = todo.shift(); if (!o) return; try { if (!foeRig()) return; shot1(o.id); foeBack(); const i = t.querySelector(`[data-o="${o.id}"] img`); if (i) i.src = FO[o.id]; } catch (e) { fg = null; console.warn('retrato', e); } setTimeout(step, 30); }; setTimeout(step, 40);
}
const shot1 = id => { fg = { f: 1 }; api.persona(id); Object.assign(fc, FB); foePose({ ...FB, yaw: -.35, mouth: .25 }, 0); E.P.lote?.off(); FO[id] = snapIcon(E.P.root, 6.2, 1.5, [0, 0, 0]); fg = null; };
const says = (w, p, c = '#ffce4a') => { const e = document.createElement('b'); e.className = 'ptpow'; e.textContent = w; const [x, y] = scr2(p, { left: 0, top: 0, width: szW, height: szH }); e.style.cssText = `left:${cl(x, 60, szW - 60)}px;top:${y}px;color:${c};--r:${rnd(-14, 14).toFixed(0)}deg`; el.append(e); setTimeout(() => e.remove(), 620); };
function fight(id) {
  const o = api.foes().find(x => x.id === id); if (!o || busy()) return; if (!o.ok) { sfx('warn'); cap('Primero gánale al chef anterior', 3); if (free()) play('no'); return; }
  if (D.e < .1) { cap('Está muy cansado para pelear'); return play('bostezo'); } if (mode === 'sleep') return wake(true); if (mode === 'bath') endBath(true); if (act) endAct(); stopToys(); if (F) noFood(); walk = null; tk = null; seq.f = null; if (!foeRig()) return; if (!FO[id]) shot1(id); api.persona(id); if (tray) openTray('foes');
  fg = { o, f: 1, me: 1, ch: 0, st: 'enter', u: 0, m: 'guard', mu: 0, wait: 1.4, slow: 0, tele: Math.max(.5, .95 - o.i * .028), gap: Math.max(.55, 1.5 - o.i * .06), x0: q.x, z0: q.z, tough: 1 + o.i * .07 }; mode = 'fight'; trick = null; Object.assign(fc, FB, { y: 4.5, x: .74 }); FG.visible = true; W.gloveP.forEach(g => g.visible = true); api.mus('pelea'); api.ix(.4); sfx('bell');
  el.classList.add('fight'); const h = document.createElement('div'); h.className = 'ptfight'; h.innerHTML = `<div class="ptvs"><i class="me"><img alt="" src="${el.querySelector('[data-t=ward] img').src}"><s><u></u></s></i><i class="fo"><s><u></u></s><img alt="" src="${FO[id] || ''}"></i></div><div class="ptbtn"><button data-k="dodge" aria-label="Esquivar"><svg viewBox="0 0 48 48"><path d="M40 34c0-15-9-22-24-22M24 4l-10 8 10 9"/></svg><small>Esquivar</small></button><button data-k="super" hidden aria-label="Súper golpe"><svg viewBox="0 0 48 48"><path class="f" d="M24 3l6 13 14 2-10 10 3 15-13-7-13 7 3-15L4 18l14-2z"/></svg><small>¡Súper!</small></button><button data-k="punch" aria-label="Golpe"><img alt="" src="${ICO.fight}"><small>Golpe</small></button></div>`; el.append(h); fg.h = h;
  h.querySelectorAll('[data-k]').forEach(b => { b.addEventListener('pointerdown', e => { e.preventDefault(); order(b.dataset.k); }); b.addEventListener('click', e => { if (!e.detail) order(b.dataset.k); }); }); bars(); if (!D.seen.fight) { D.seen.fight = 1; cap('Esquiva cuando salga el «!» y pega cuando quede mareado', 5); }
}
const bars = () => { if (!fg?.h) return; const [a, b] = fg.h.querySelectorAll('u'); a.style.width = Math.max(0, fg.me * 100) + '%'; b.style.width = Math.max(0, fg.f * 100) + '%'; a.parentNode.classList.toggle('low', fg.me < .35); fg.h.querySelector('[data-k=super]').hidden = fg.ch < 1; };
function order(k) { if (!fg || fg.st === 'enter' || fg.over) return; if (k === 'super' && fg.ch < 1) return; if (fg.m !== 'guard') { if (fg.mu > .12) fg.next = k; return; } fg.m = k; fg.mu = 0; fg.hit = false; if (k === 'punch') { fg.arm = !fg.arm; sfx('whoosh'); } if (k === 'dodge') sfx('boing'); if (k === 'super') { fg.ch = 0; bars(); say('cheer', .8); sfx('fling'); } }
const foeHead = o => E.P.hc.getWorldPosition(o);
function strikeFoe(sup) {
  const g = fg, open = g.st === 'dizzy', p = foeHead(V(0, 0, 0)); p.x -= .3; p.z += .3; if (!sup && !open && (g.st === 'guard' || g.st === 'block') && Math.random() < .5 + g.o.i * .012) { sfx('block'); g.st = 'block'; g.u = 0; says('¡Tac!', p, '#fff3dc'); g.wait = Math.min(g.wait, .5); return; }
  const dm = (sup ? .19 : open ? .065 : .035) / g.tough; g.f -= dm; g.ch = Math.min(1, g.ch + (sup ? 0 : .13)); sfx('punch', sup ? 1.4 : 1); buzz(sup ? 40 : 14); shake = sup ? 12 : 5; burst('star', p, sup ? 14 : 5, sup ? 4 : 2.4, { s0: .15 }); says(sup ? '¡CATAPLUM!' : pick(['¡Paf!', '¡Pum!', '¡Zas!', '¡Toma!', '¡Plaf!']), p.setY(p.y + rnd(.1, .4)), sup ? '#ff6a4d' : '#ffce4a'); g.push = sup ? .32 : .1; g.sh = 1; if (Math.random() < .4) sfx('voice', 'chef', 'angry', .3);
  if (g.f <= 0) { g.f = 0; g.st = 'ko'; g.u = 0; g.over = 'win'; g.slow = .75; sfx('crash'); sfx('bell'); } else if (sup) { g.st = 'dizzy'; g.u = 0; } bars(); api.ix(.4 + .6 * (1 - Math.min(g.f, g.me)));
}
function strikeMe() {
  const g = fg, p = headW(V(0, 0, 0)); p.x += .25; p.z += .3; const ok = g.m === 'dodge' && g.mu < .52; if (ok) { g.st = 'dizzy'; g.u = 0; g.ch = Math.min(1, g.ch + .2); says('¡Uy!', p.setY(p.y + .5), '#fff3dc'); sfx('whoosh'); bars(); return; }
  g.me -= .15 + g.o.i * .006; g.m = 'hurt'; g.mu = 0; g.next = null; sfx('punch', 1.1); buzz(35); shake = 8; burst('star', p, 6, 2.6); says(g.k === 'pin' ? '¡Cloc!' : pick(['¡Ay!', '¡Plaf!', '¡Puaj!']), p, '#ff8a6a'); g.st = 'laugh'; g.u = 0; if (g.me <= 0) { g.me = 0; g.over = 'lose'; g.st = 'won'; g.slow = .5; } bars(); api.ix(.4 + .6 * (1 - Math.min(g.f, g.me)));
}
function fightTick(dt, t) {
  const g = fg, o = { ...FB, x: .74 }; g.u += dt; g.mu += dt; q.yaw = ease(q.yaw, 1.0, 8, dt); q.z = ease(q.z, 0, 6, dt); let mx = -.66; g.push = ease(g.push || 0, 0, 7, dt); g.sh = ease(g.sh || 0, 0, 9, dt);
  // --- chef
  const b = Math.sin(t * 5.2); o.y = Math.abs(b) * .05; o.side = b * .04; o.ang = .7; o.brow = -1; o.l0 = b * .12; o.l1 = -b * .12; o.ly += b * .05; o.ry -= b * .05; let k = 16;
  if (g.st === 'enter') { const f = Math.max(0, 4.5 - 13 * g.u * g.u * .5); o.y = f; fc.y = f; if (!g.ld && f === 0) { g.ld = 1; shake = 9; sfx('thud'); burst('puff', _b.set(.74, .1, .2), 9, 1.6, { g: 0, c: 0xe8dcc0, s0: .4 }); sfx('voice', 'chef', 'angry', .7); } if (g.ld && g.u < 1.2) o.sq = .14; if (g.u > 1.2) { o.mouth = .4 + Math.sin(t * 22) * .4; o.ry = 1.5; } if (g.u > 1.5 && !g.go) { g.go = 1; big('¡A pelear!'); sfx('bell'); } if (g.u > 2.3) { g.st = 'guard'; g.u = 0; } }
  else if (g.st === 'guard') { o.x -= Math.sin(t * 1.3) * .05; if (g.u > g.wait) { g.st = 'tele'; g.u = 0; g.k = pick(g.o.i > 0 ? ['jab', 'jab', 'pin', 'dish'] : ['jab', 'pin']); part('bang', foeHead(_b).add(_c.set(-.05, .85, .4)), { s: .6, life: g.tele + .15, vy: .15, top: 1 }); sfx('squeak'); W.pin.visible = g.k === 'pin'; if (g.k === 'dish') { noFood(); F = foodObj(Math.random() * foods.length | 0); F.st = 'prop'; } } }
  else if (g.st === 'tele') { const w = sg(g.u, 0, g.tele * .5), tr = Math.sin(t * 46) * .03 * w; o.x += .1 * w; o.lean = -.22 * w; o.mouth = .7 * w; o.lid = -1.4; if (g.k === 'pin') { o.rx = .3; o.ry = .98 + 1.0 * w; o.rz = -.1 * w + .2 + tr; } else { o.rx = .75; o.ry = 1.05 + tr; o.rz = .7 - 1.35 * w; o.yaw = -.95 - .35 * w; } if (g.k === 'dish' && F) E.P.arms[1].hand.getWorldPosition(F.s.position).setZ(.5); if (g.u > g.tele) { g.st = 'strike'; g.u = 0; g.done = false; sfx('whoosh'); } }
  else if (g.st === 'strike') { k = 42; const w = hp(g.u, -.1, .42); o.lean = .3 * w; o.mouth = .8; if (g.k === 'dish') { o.rx = 0; o.ry = 1.3; o.rz = 1.25; if (F) { const v = Math.min(1, g.u / .24); foeHead(_a); F.s.position.set(_a.x - .3 + (-.62 - _a.x + .2) * v, 1.55 + Math.sin(v * 3.14) * .25, .45); F.s.material.rotation += dt * 14; if (v >= 1 && !g.done) { g.done = true; const pp = F.s.position.clone(); strikeMe(); if (g.st === 'laugh' || g.st === 'won') { burst('crumb', pp, 12, 2.4, { s0: .12 }); sfx('splat'); noFood(); } else { F.st = 'fall'; F.v.set(-3, 1.5, .5); } } } } else { o.x -= .34 * w; if (g.k === 'pin') { o.rx = .05; o.ry = .75; o.rz = 1.25; } else { o.rx = -.1; o.ry = 1.12; o.rz = 1.35; o.yaw = -1.15; } if (g.u > .13 && !g.done) { g.done = true; strikeMe(); } } if (g.u > .42 && g.st === 'strike') { g.st = 'guard'; g.u = 0; g.wait = g.gap; } }
  else if (g.st === 'dizzy') { W.pin.visible = false; const w = 1 - sg(g.u, 1.5, 1.9); o.side = Math.sin(t * 6) * .2 * w; o.hz = Math.cos(t * 6) * .3 * w; o.lean = .12; o.ly = o.ry = .2; o.lx = -.75; o.rx = .75; o.lz = o.rz = .3; o.ang = 0; o.brow = 1; o.lid = -.1; o.mouth = .5; o.x -= .1; if (Math.random() < dt * 7) part('star', foeHead(_b).add(_c.set(Math.cos(t * 6) * .4, .5, Math.sin(t * 6) * .3 + .2)), { s: .18, life: .5, vy: .3 }); if (g.u > 1.9) { g.st = 'guard'; g.u = 0; g.wait = g.gap * rnd(.6, 1.1); } }
  else if (g.st === 'block') { o.lx = -.16; o.rx = .16; o.ly = o.ry = 1.5; o.lz = o.rz = .82; o.lean = -.08; if (g.u > .3) { g.st = 'guard'; g.u = 0; } }
  else if (g.st === 'laugh' || g.st === 'won') { W.pin.visible = false; o.ang = 0; o.brow = 1; o.lid = .1; o.mouth = .5 + Math.sin(t * 24) * .3; o.lean = -.15; o.y = Math.abs(Math.sin(t * 12)) * .08; if (g.st === 'won') { o.ly = o.ry = 2; o.lx = -.7; o.rx = .7; o.yaw = -.3; } if (!g.ha) { g.ha = 1; sfx('voice', 'chef', 'happy', .6); } if (g.st === 'laugh' && g.u > .75) { g.ha = 0; g.st = 'guard'; g.u = 0; g.wait = g.gap; } }
  else if (g.st === 'ko') { W.pin.visible = false; const u = g.u; o.ang = 0; o.lid = -1.5; o.brow = 1; o.mouth = 1; o.ly = o.ry = 1.7; o.lx = -1; o.rx = 1; o.l0 = Math.sin(t * 20) * .8; o.l1 = -o.l0; const v = u / 1.35; o.x = .74 + v * 1.4 + v * v * 7; o.y = 11 * Math.sin(Math.min(1, v * .75) * 1.57); o.spin = -u * 11; FG.position.z = 0; if (Math.random() < dt * 24 && v < 1) part('puff', _b.copy(FG.position), { s: .5 + v, life: .6, grow: .6 }); }
  o.x += g.push + g.sh * .04 * Math.sin(t * 60); o.hx -= g.sh * .5; o.sq += g.sh * .1;
  foePose(o, dt, k); if (g.st === 'ko') { FG.position.z = -Math.pow(Math.min(1.2, g.u / 1.35), 1.5) * 42; if (g.u > 1.35 && !g.gl) { g.gl = 1; FG.visible = false; part('glint', FG.position, { s: 6, life: .8, spin: 3, top: 1 }); sfx('twinkle'); } }
  // --- pudú
  PO.px = .1; PO.lid = -1; PO.btilt = -.4; PO.brow = -.2; const mb = Math.sin(t * 6 + 1); PO.y = Math.abs(mb) * .06; PO.a0z = PO.a1z = .12; PO.a0x = -1.35 + mb * .08; PO.a1x = -1.35 - mb * .08; PO.a0e = PO.a1e = 1.15; PO.l0 = mb * .18; PO.l1 = -mb * .18; PO.hy = 0; PO.hx = .05;
  const u = g.mu; if (g.m === 'punch') { const w = sg(u, .02, .1) - sg(u, .16, .3), a = g.arm ? 'a1' : 'a0'; mx += .36 * w; PO[a + 'x'] = -1.35 - .32 * w; PO[a + 'e'] = 1.15 * (1 - w); cur[a + 'e'] = PO[a + 'e']; cur[a + 'x'] = PO[a + 'x']; PO.ry = (g.arm ? -1 : 1) * .35 * w; PO.rx = .14 * w; PO.mouth = .5 * w; if (u > .1 && !g.hit) { g.hit = true; strikeFoe(); } if (u > .3) g.m = 'guard'; }
  else if (g.m === 'super') { const c = sg(u, 0, .4), w = sg(u, .42, .52) - sg(u, .75, .95); PO.sq = -.2 * c * (u < .42 ? 1 : 0); PO.y = w * .55; mx += -.15 * c * (1 - w) + .5 * w; PO.a1x = 1.1 * c * (1 - w) - 2.3 * w; PO.a1e = .1; PO.ry = .6 * c * (1 - w); PO.mouth = .8; if (u < .42 && Math.random() < dt * 40) part('glint', _b.set(q.x + rnd(-.6, .6), rnd(.2, 2.2), .3), { s: .3, life: .3, c: 0xffd35a }); if (u > .52 && !g.hit) { g.hit = true; strikeFoe(true); } if (u > .95) { g.m = 'guard'; land(.6); } }
  else if (g.m === 'dodge') { const w = sg(u, 0, .09) - sg(u, .42, .58); if (g.k === 'pin') { mx -= .26 * w; PO.y = hp(u, 0, .5) * .4; PO.rz = .25 * w; } else if (g.k === 'dish') { PO.sq = -.38 * w; PO.ear = -.6 * w; PO.rx = .3 * w; } else { mx -= .22 * w; PO.rx = -.55 * w; PO.hx = -.2 * w; PO.l0 = -.4 * w; } PO.brow = .8; PO.lid = -1.5; PO.a0z = PO.a1z = .12 + 1.2 * w; if (u > .6) g.m = 'guard'; }
  else if (g.m === 'hurt') { const w = hp(u, 0, .5); mx -= .28 * w; PO.rx = -.35 * w; PO.hz = .5 * w; PO.lid = 1.45; PO.mouth = .8 * w; PO.tng = w; PO.a0z = PO.a1z = 1.3 * w; if (u > .5 && !g.over) g.m = 'guard'; }
  if (g.m === 'guard' && g.next) { const n = g.next; g.next = null; order(n); }
  if (g.over) { g.end = (g.end || 0) + dt; if (g.over === 'win') { if (g.end > .5) { wavyArms(PO, t, .5); PO.y = Math.abs(Math.sin(t * 7)) * .3; PO.btilt = 0; laugh(PO, t); q.yaw = ease(q.yaw, 0, 9, dt); mx = -.66 * (1 - sg(g.end, .6, 1.4)); } if (g.end > 1.3 && !g.w) { g.w = 1; big('¡Ganaste!'); sfx('medal', 3); say('cheer', 1.2); for (let i = 0; i < 26; i++) part('conf', _b.set(rnd(-1.2, 1.2), 3.6 + Math.random(), .4), { vx: rnd(-.5, .5), vy: rnd(-1.6, -.3), g: 1, sway: 1.4, life: rnd(1.8, 2.8), s: rnd(.1, .18), spin: rnd(-8, 8), c: pick([0xff5a5a, 0xffd35a, 0x5ac8ff, 0x7ae07a]) }); } if (g.end > 3.8) return endFight(true); }
    else { const w = sg(g.end, .1, .3); PO.sq = -.42 * w; PO.lz = .9 * w; PO.a0z = PO.a1z = 1.5; PO.a0x = PO.a1x = 0; PO.a0e = PO.a1e = .1; PO.lid = .3; PO.tng = w; PO.ear = -.4; W.stars.visible = true; q.yaw = ease(q.yaw, 0, 6, dt); if (g.end > .6 && !g.w) { g.w = 1; big('¡Casi!'); } if (g.end > 3) return endFight(false); } }
  q.x = ease(q.x, mx, g.m === 'guard' ? 9 : 30, dt);
}
function endFight(win) {
  const g = fg; if (!g) return; noFood(); g.h?.remove(); el.classList.remove('fight'); W.gloveP.forEach(x => x.visible = false); W.stars.visible = false; q.spin = 0; FG.visible = true; foeBack(); fg = null; mode = 'idle'; api.mus('mascota'); api.ix(.5); D.e = Math.max(.08, D.e - .05); D.c = Math.max(.05, D.c - .05);
  if (win == null) return; if (win) { const f = !D.wins[g.o.id]; D.wins[g.o.id] = (D.wins[g.o.id] || 0) + 1; D.j = Math.min(1, D.j + .15); D.hurt = Math.min(1, (D.hurt || 0) + .3); D.e = Math.max(.05, D.e - .05); train(.09, .05); gain(f ? 8 : 4); play('gano'); } else { D.j = Math.min(1, D.j + .03); D.hurt = 1; D.e = Math.max(.05, D.e - .08); train(.04, .03); gain(1); play('sacudir'); } keepIt(); openTray('foes');
}

/* ---------- lo que hace solo, y lo que aprende ---------- */
let trick = null;
function learn(s) {
  if (!trick || clock > trick.until || trick.done) return; trick.done = true; const [ic, g, nm] = TRICK[trick.n], w = D.lk[trick.n]; D.lk[trick.n] = s > 0 ? Math.min(5, w * 1.6) : Math.max(.12, w * .5); D.al = cl(D.al + (s > 0 ? .09 * g : g > 0 ? -.05 : .08), -1, 1); gain(s > 0 ? 2 : .5); keepIt(); meadow();
  bubble(`${ic}<i>${s > 0 ? '❤️' : '🚫'}</i>`, 2.2); cap(s > 0 ? `Le gustó el cariño: va a ${nm} más` : `Entendió: va a ${nm} menos`, 3);
}
function ownIdea() {
  const T = Object.keys(TRICK).map(k => [k, D.lk[k] * (TRICK[k][1] > 0 ? 1 + D.al * .7 : 1 - D.al * .7)]).filter(([k]) => k !== trick?.n); let r = Math.random() * T.reduce((a, b) => a + b[1], 0), n = T[0][0]; for (const [k, w] of T) { r -= w; if (r <= 0) { n = k; break; } }
  play(n, { cb: () => { trick = { n, until: clock + 7, done: false }; look.x = 0; look.y = .2; look.t = 2.5; if (!D.seen.learn) { D.seen.learn = 1; cap('Acarícialo si te gustó · Tócale la cabeza si no', 4.5); } } }); trick = { n, until: clock + 14, done: false };
}
function meadow() { const g = .5 + D.al * .5; W.fl.forEach(f => { f.visible = f.userData.p < Math.max(.12, g); }); W.mu.forEach(f => { f.visible = f.userData.p < -D.al * 1.2; }); }
function levelUp() { setTimeout(() => { if (!on) return; const f = () => { if (!on) return; if (!free()) return setTimeout(f, 500); play('crecer'); big('¡Creció!'); for (let i = 0; i < 24; i++) part('conf', _b.set(q.x + rnd(-1, 1), 3.4 + Math.random(), .4), { vx: rnd(-.5, .5), vy: rnd(-1.5, -.3), g: 1, sway: 1.4, life: rnd(1.8, 2.8), s: rnd(.1, .18), spin: rnd(-8, 8), c: pick([0xff5a5a, 0xffd35a, 0x5ac8ff, 0x7ae07a]) }); }; f(); }, 300); }
function addPoo(x, z, quiet) { const g = grp(S, [x, 0, z]); for (const [y, r] of [[.06, .17], [.15, .125], [.225, .08]]) g.add(mk(ball, M.poo, [0, y, 0], [r, r * .55, r])); g.add(mk(cone, M.poo, [.015, .3, 0], [.045, .1, .045], [0, 0, -.3])); for (const s of [-1, 1]) { g.add(mk(ball, M.white, [s * .05, .15, .115], .032), mk(ball, M.dark, [s * .05, .15, .143], .015)); } g.userData.t = 0; W.poos.push(g); if (!quiet) { D.poo = Math.min(3, (D.poo || 0) + 1); D.pooIn = 0; } }
function cleanPoo(p) { W.poos.splice(W.poos.indexOf(p), 1); D.poo = W.poos.length; sfx('pop'); setTimeout(() => sfx('twinkle'), 90); burst('glint', p.position.clone().setY(.2), 7, 1.4, { g: 0, s0: .3 }); S.remove(p); gain(1); D.c = Math.min(1, D.c + .04); if (free()) play('si'); }
const SUR = {
  mariposa() { const f = W.fly; f.on = true; f.g.visible = true; let st = 0; const s = pick([-1, 1]); runS((u, dt, t) => { const p = f.g.position; f.w.forEach(w => w.rotation.y = w.userData.s * (.3 + Math.abs(Math.sin(t * 16)) * 1.1) * (st === 1 ? .5 : 1)); if (mode !== 'idle' || ptr?.kind === 'pet' && st !== 1) st = Math.max(st, 3); P.up.localToWorld(_a.set(0, .1, .53)); if (u < 3.2) { const k = sg(u, 0, 3.2); p.set(s * 3.4 * (1 - k) + _a.x * k + Math.sin(u * 4) * .2 * (1 - k), _a.y + (1 - k) * 1.2 + Math.sin(u * 7) * .1 * (1 - k), _a.z + .04); if (!act && mode === 'idle') lookAtW(p); } else if (st < 1) { st = 1; f.t = u; walk = null; if (act || mode !== 'idle') st = 3; else { ACT.bizco = { d: 2.3, f(o, v) { o.px = 0; o.py = -.6; o.eyeS = 1.15; o.lid = -1.5; o.mouth = .1; o.ear = .2; o.sq = -.02; } }; play('bizco', { cb: () => { st = 2; f.t = u; play('estornudo'); } }); } } if (st === 1) p.copy(_a); if (st >= 2) { p.x += s * dt * 1.8; p.y += dt * (1.3 + Math.sin(u * 9)); if (p.y > 4.6) { f.on = f.g.visible = false; return true; } } }); },
  regalo() { const g = W.gift; g.on = g.g.visible = true; const s = pick([-1, 1]); g.s = s; runS((u, dt) => { if (!g.on) return true; g.g.position.set(s * (boundX + 1.4) - s * u * .42, 2.05 + Math.sin(u * 1.4) * .25, .3); g.g.rotation.z = Math.sin(u * 1.4) * .12; if (free()) lookAtW(g.g.position); if (Math.abs(g.g.position.x) > boundX + 2) { g.on = g.g.visible = false; return true; } }); },
  ovni() { const o = W.ufo; mode = 'ufo'; o.visible = true; sfx('ufo'); let k0 = 0; run((u, dt, t) => { const inn = sg(u, 0, 1.2), out = sg(u, 4.4, 5.2), bk = sg(u, 6.6, 7.4), en = sg(u, 9, 9.8); o.position.set((1 - inn) * 6 - out * 7 + bk * 7 + en * 6, 4.15 + Math.sin(u * 3) * .06 + (out - bk + en) * 2, -.6); o.rotation.y = u * 3; o.rotation.z = Math.sin(u * 2) * .06; W.ulights.forEach((m, i) => m.material.color.set((i + (u * 6 | 0)) % 2 ? 0xffe25a : 0x5affc8)); const beam = (u > 1.3 && u < 4.3) || (u > 7.4 && u < 8.9); W.beam.visible = beam; if (beam) { W.beam.position.set(o.position.x, 2, -.3); W.beam.scale.set(1, 4, .7); W.beam.material.opacity = .22 + Math.sin(t * 20) * .05; }
      if (u < 1.4) { PO.px = 0; PO.py = 1; PO.hx = -.4; PO.lid = -1.5; q.x = ease(q.x, 0, 4, dt); } else if (u < 4.3) { q.y = sg(u, 1.4, 4.1) * 3.6; q.yaw = (u - 1.4) * 3; wavyArms(PO, t); kick(PO, t, .6, 14); PO.mouth = .9; if (k0 < 1) { k0 = 1; say('desperate', 1.4); } const s = 1 - sg(u, 3.5, 4.2) * .95; G.visible = s > .1; } else if (u < 7.4) { G.visible = false; if (u > 6.6 && k0 < 2) { k0 = 2; sfx('ufo'); } } else if (u < 8.9) { G.visible = true; q.yaw = 0; q.y = 3.4 * (1 - sg(u, 7.5, 8.8)); PO.lid = .4; PO.a0z = PO.a1z = .4; PO.tng = .5; } else if (k0 < 3) { k0 = 3; q.y = 0; q.yaw = 0; mode = 'idle'; land(.6); bubble(pick(['👽', '🛸', '🥨', '🤯']), 2.4); gain(3); play('mareo'); } if (u < 10) return; o.visible = W.beam.visible = false; return true; }); },
  fugaz() { sfx('twinkle'); const x = rnd(-6, -1); runS((u) => { if (u < .9) for (let i = 0; i < 2; i++) part('glint', _b.set(x + u * 13, 15 - u * 5, -40), { s: 1.6 - i * .5, life: .7, top: 1 }); if (u < .5) return; if (u > .9) { if (free()) { look.x = .4; look.y = 1; look.t = 2; play('hola'); bubble('🌠', 2.2); } return true; } }); },
  hipo() { play('hipo'); }, pelusa() { play('sacudir'); },
};
function popGift() { const g = W.gift; g.on = g.g.visible = false; const p = g.g.position.clone(); sfx('pop'); sfx('medal', 2); buzz(25); burst('star', p, 8, 2.6); burst('heart', p, 6, 2, { g: 1 }); const it = pick(['⭐', '🧁', '🍬', '🎈']); bubble(it, 2); D.j = Math.min(1, D.j + .1); gain(5); if (free()) play('gano'); }
function brain(dt, t) {
  idleT -= dt; surT -= dt; idleSay -= dt; if (!free() || tk || ptr?.kind === 'pet' || F) { idleT = Math.max(idleT, 1.2); return; } const toyOn = W.ball.on || W.top.on || W.box.on || W.kite.on;
  if (surT <= 0 && !seq.f && !seqS.f && !toyOn) { surT = rnd(26, 52); const L = ['mariposa', 'regalo', 'mariposa', 'regalo', 'hipo']; if (night > .4) L.push('fugaz', 'fugaz'); if (D.throws > 1 || D.lvl > 2) L.push('ovni'); if (D.c > .5) L.push('pelusa'); return SUR[pick(L)](); }
  if (toyOn || idleT > 0 || upset > 0) return; idleT = rnd(3.5, 7.5);
  if ((D.pooIn || 0) >= 4 && W.poos.length < 3) return play('caca'); if (D.e < .12) { cap('Se quedó dormido'); return goSleep(); }
  const low = [['🍽️', D.h, 'guagua'], ['🛁', D.c, 'sacudir'], ['💤', D.e, 'bostezo'], ['⚽', D.j, 'no']].filter(a => a[1] < .28).sort((a, b) => a[1] - b[1])[0]; if (low && idleSay <= 0) { idleSay = 15; bubble(low[0], 2.4); return low[2] === 'no' ? 0 : play(low[2]); }
  const r = Math.random(); if (r < .33) return go(rnd(-boundX, boundX), rnd(-1.4, .6), 1.1); if (clock - lastTouch > 22 && r < .55) { lastTouch = clock; play('vidrio', { cb: () => { trick = { n: 'vidrio', until: clock + 7 }; } }); return; } if (spNow() !== 'pudu' && Math.random() < .4) return play(pick(spD().acts)); ownIdea();
}
function walkTick(dt, t) {
  const w = walk, dx = w.x - q.x, dz = w.z - q.z, d = Math.hypot(dx, dz); w.t += dt; if (d < .06 || w.t > 6) { walk = null; w.cb?.(); return; } const s = Math.min(w.sp * dt, d), f = 7 + w.sp * 3.4; q.x += dx / d * s; q.z += dz / d * s; const want = Math.atan2(dx, dz); PO.ry = cl(want, -1.35, 1.35); kick(PO, t, .35 + w.sp * .16, f); PO.y = Math.abs(Math.sin(t * f)) * (.04 + w.sp * .025); PO.a0x = -.25 + Math.sin(t * f) * .4; PO.a1x = -.25 - Math.sin(t * f) * .4; PO.rx = w.sp > 2 ? .14 : .04; PO.rz = Math.sin(t * f) * (spNow() === 'pingu' ? .17 : .05); if (spNow() === 'pingu') { PO.a0z = PO.a1z = .75; PO.a0x = PO.a1x = 0; } if (w.sp > 2) PO.mouth = .3; q.stp = (q.stp || 0) + dt * f; if (q.stp > Math.PI) { q.stp = 0; if (w.sp > 1.8) dust(1); }
}

/* ---------- ciclo ---------- */
let szW = 0, szH = 0, szBad = true, ro = null;
function fit() {
  if (!szBad) return; szBad = false; const w = cv.clientWidth | 0, h = cv.clientHeight | 0; if (!w || !h) { szBad = true; return; } szW = w; szH = h; R.setPixelRatio(Math.min(rig.MOB ? 1.5 : 2, devicePixelRatio || 1)); R.setSize(w, h, false);
  C.aspect = w / h; C.fov = 34; camZ = cl(2.6 / Math.min(1, C.aspect * 1.18) + 2.3, 6.5, 8.6); if (h < 560) C.setViewOffset(w, h, 0, h * .15, w, h); else C.clearViewOffset(); C.updateProjectionMatrix(); boundX = cl(Math.tan(.2967) * camZ * C.aspect - .56, .45, 3.2);
}
export function tick(now, dt) {
  if (!on || !G) return; try {
    dt = Math.min(.05, Math.max(0, dt)); if (fg?.slow > 0) { fg.slow -= dt; dt *= .22; } clock += dt; const t = clock; fit(); Object.assign(PO, BASE); look.t -= dt; upset = Math.max(0, upset - dt); kissT -= dt;
    D.h = Math.max(.05, D.h - dt / 2600); D.c = Math.max(.05, D.c - dt / 5200); D.j = Math.max(.05, D.j - dt / 2400); if (mode !== 'sleep') D.e = Math.max(.05, D.e - dt / 3400);
    idlePose(PO, t);
    if (tk) { tk.t -= dt; if (tk.t <= 0 && !ptr) strokeEnd(); else { const b = tk.part === 'belly', k = Math.min(1, tk.n); if (!act) { PO.lid = 1.45 * k - .95 * (1 - k); PO.brow = .7; PO.hz = -tk.x * .28 * k; PO.hy = tk.x * .3; PO.rz = -tk.x * .06; PO.mouth = b ? .4 : .12; PO.ear = -.2 + Math.sin(t * 9) * .1; PO.tng = tk.n > 4 ? .7 : 0; PO.sq = -.03; if (b) PO.l1 = Math.sin(t * 26) * .4; PO.a0x = PO.a1x = -.7; PO.a0e = PO.a1e = 1.2; } } }
    if (F && !act && mode === 'idle' && F.st === 'hand') { PO.mouth = F.near < 1.25 ? cl(1.5 - F.near, .25, 1) : .15; PO.ear = .25; PO.brow = .7; PO.eyeS = 1.1; PO.a0x = PO.a1x = -1.2; PO.a0z = PO.a1z = .4; PO.a0e = PO.a1e = .5; PO.y = F.near > 1.25 ? Math.abs(Math.sin(t * 9)) * .07 : 0; }
    if (W.kite.on && !act && mode === 'idle') { PO.a1z = 2.2; PO.a1x = -.4; PO.a1e = .2; look.x = cl((W.kite.x - q.x) * .8, -1, 1); look.y = 1; look.t = .3; }
    if (q.exc && mode === 'idle' && !act && W.ball.held) { PO.y = Math.abs(Math.sin(t * 11)) * .08; PO.ear = .3; PO.mouth = .3; }
    if (walk && mode === 'idle' && !act) walkTick(dt, t);
    if (mode === 'held') heldTick(dt, t); else if (mode === 'fly') flyTick(dt, t); else if (mode === 'away') awayTick(dt, t); else if (mode === 'sleep') sleepTick(dt, t); else if (mode === 'bath') bathTick(dt, t); else if (mode === 'fight') { fightTick(dt, t); if (!fg) return; }
    if (mode === 'idle') { q.x += q.vx * dt; q.z = cl(q.z + q.vz * dt, -3, 1.4); q.vz = ease(q.vz, 0, 6, dt); q.vx = 0; }
    actTick(PO, dt, t);
    if (seq.f) { const f = seq.f; seq.u += dt; if (f(seq.u, dt, t) && seq.f === f) seq.f = null; }
    if (seqS.f) { seqS.u += dt; if (seqS.f(seqS.u, dt, t)) seqS.f = null; }
    if (mode !== 'held') { q.twv = 0; if (mode === 'idle') q.tw = ease(q.tw, 0, 12, dt); }
    ballTick(dt, t); topTick(dt, t); boxTick(dt, t); kiteTick(dt, t); foodTick(dt); brain(dt, t);
    if (q.spinY) { q.spinY = Math.max(0, q.spinY - dt * 1.7); q.yaw = (1 - Math.pow(1 - q.spinY, 2)) * 6.283 * 2; if (!q.spinY) q.yaw = 0; }
    applyPose(dt, t); if (W.stars.visible) { W.stars.children.forEach(s => { const a = s.userData.a + t * 5; s.position.set(Math.cos(a) * .45, Math.sin(a * 2) * .04, Math.sin(a) * .45); }); }
    W.tub.g.scale.setScalar(Math.max(.01, W.tub.k)); W.bed.g.scale.setScalar(Math.max(.01, W.bed.k)); if (W.hole.g.visible) { W.hole.t -= dt; if (W.hole.t < 1) W.hole.g.scale.setScalar(Math.max(.01, W.hole.t)); if (W.hole.t <= 0) W.hole.g.visible = false; }
    W.poos.forEach((p, i) => { p.scale.set(1, 1 + Math.sin(t * 3 + i) * .05, 1); p.userData.t += dt; if (p.userData.t > 1.4) { p.userData.t = 0; part('puff', _b.copy(p.position).setY(.42), { vy: .5, sway: .5, s: .16, grow: 1, life: 1.3, c: 0xc8d88a }); } });
    if (D.c < .25 && Math.random() < dt * 1.3) part('puff', _b.set(q.x + rnd(-.4, .4), 1.2, q.z + .3), { vy: .5, sway: .7, s: .2, grow: 1, life: 1.3, c: 0xb8cc6a }); else if (D.al > .5 && Math.random() < dt * .8) part('glint', _b.set(q.x + rnd(-.8, .8), rnd(.4, 2), q.z), { vy: .3, s: .16, life: 1 });
    parts(dt); const hr = new Date().getHours(), nt = mode === 'sleep' ? .92 : hr >= 21 || hr < 6 ? .62 : hr >= 19 || hr < 7 ? .3 : 0; night = ease(night, nt, 1.6, dt); W.night.material.opacity = night; L.hemi.intensity = 1.25 - night * .62; L.sun.intensity = 2.1 - night * 1.35; L.sun.color.setRGB(1, .94 - night * .1, .82 + night * .25); M.win.color.setRGB(.42 + night * .58, .29 + night * .5, .17 + night * .2); M.cloud.color.setScalar(1 - night * .55); W.sun.position.y = 17 - night * 26; W.moon.position.y = -6 + night * 22; W.clouds.forEach((c, i) => { c.position.x += dt * (.12 + i * .05); if (c.position.x > 24) c.position.x = -24; });
    // cámara: sigue apenas al pudú, tiembla con los golpes y se deja golpear el vidrio
    shake = Math.max(0, shake - dt * 22); const kx = act?.n === 'vidrio' ? act.k || 0 : 0; camK = ease(camK, kx, 12, dt); const sh = api.RM ? 0 : shake * .006, high = mode === 'held' || mode === 'fly' ? cl(q.y * .16, 0, .5) : 0; q.camY = ease(q.camY ?? 0, high + (mode === 'ufo' ? .85 : W.kite.on ? .3 : mode === 'back' ? .25 : 0), 4, dt); const zw = mode === 'fight' ? Math.max(camZ, 3.12 / (.6115 * C.aspect)) : camZ * (mode === 'ufo' ? 1.32 : W.kite.on || W.box.on || mode === 'back' ? 1.22 : mode === 'sleep' || act?.n === 'cosquilla' ? 1.2 : 1); q.cz = ease(q.cz ?? camZ, zw, 4, dt); q.camX = ease(q.camX ?? 0, mode === 'fight' ? 0 : q.x, 6, dt);
    C.position.set(q.camX * .12 * (1 - camK) + q.x * camK + rnd(-sh, sh), 1.75 + q.camY - camK * .35 + rnd(-sh, sh), q.cz - camK * (q.cz - q.z - 2.25)); C.lookAt(q.camX * .16 * (1 - camK) + q.x * camK, 1.12 + q.camY + camK * .38, camK * q.z);
    if (capT > 0 && (capT -= dt) <= 0) $('.ptcap').classList.remove('on'); const bb = $('.ptbub'); if (bubT > 0) { bubT -= dt; headW(_a); _a.y += .75; _a.project(C); const bw = 46; bb.style.transform = `translate(${cl((_a.x + 1) / 2 * szW, bw, szW - bw).toFixed(1)}px,${cl((1 - _a.y) / 2 * szH, 120, szH).toFixed(1)}px)`; if (bubT <= 0) bb.classList.remove('on'); }
    hud(); P.lote?.tick(); if (FG?.children.length) E.P.lote?.tick(); R.render(S, C); if ((saveT -= dt) < 0) { saveT = 8; keepIt(); }
  } catch (e) { console.warn('mascota', e); if (++errs > 20) api.exit(); }
}
let saveT = 8, errs = 0;
function loadD() { const nw = !api.D.pet.v; if (nw) api.D.pet = FRESH(); D = api.D.pet; D.lk = { ...FRESH().lk, ...D.lk }; D.taste ||= {}; D.wins ||= {}; D.seen ||= {}; return [nw, nw ? 0 : catchUp()]; }
const poosUp = () => { W.poos.splice(0).forEach(p => S.remove(p)); for (let i = 0; i < (D.poo || 0); i++) addPoo([-.75, .8, -.2][i], [-1.1, -.9, -1.7][i], true); };
/* retratos: cada personaje como está hoy, con la ropa puesta */
const SPI = {}, spFace = id => { const p = id === spNow() ? D : api.D.pets[id] || {}, k = [id, api.outfitNow(), Math.round((p.fat || 0) * 8), p.lvl].join(); return SPI[k] ||= api.spSnap(id); };
function spIcon() { const u = spFace(spNow()); api.snapDone(); if (u) $('.ptsp img').src = u; }
function spTray() {
  const t = $('.pttray'); t.innerHTML = SPECIES.map(s => `<button data-p="${s.id}" class="${s.id === spNow() ? 'on' : ''}" aria-label="${s.n}"><span><img alt="" draggable="false"></span></button>`).join(''); const todo = [...t.children];
  const step = () => { const b = todo.shift(); if (!b || tray !== 'sp' || !on) { api.snapDone(); return; } const u = spFace(b.dataset.p); if (u) b.querySelector('img').src = u; setTimeout(step, 30); }; setTimeout(step, 60); t.querySelector('.on')?.scrollIntoView({ inline: 'center', block: 'nearest' });
}
let swTo = '';
function swap(to) {   // cambia de personaje: gira, humo y aparece el otro, con su propia vida
  if (to) swTo = to; if (!on || fg || swapping || !swTo) return; if (swTo === spNow()) { if (free()) play(pick(spD().acts)); return; } if (mode === 'sleep') { D.sleep = 0; wake(true); } if (busy() || !free()) { if (swTry < 45) { swTry++; clearTimeout(swT); swT = setTimeout(() => swap(), 150); } else swTry = 0; return; } swTry = 0; swapping = true; if (tray) openTray(''); if (F) noFood(); trick = null; keepIt(); lastTouch = clock;
  sfx('whoosh'); q.spinY = 1; burst('puff', bellyW(_b).add(_c.set(0, .3, .4)), 22, 2, { g: 0, s0: .7, grow: .8, life: .8 });
  setTimeout(() => { swapping = false; if (!on) return; api.pickSp(swTo); const [nw] = loadD(); D.sleep = 0; poosUp(); hudK = ''; meadow(); lookSet(D, true); hudLvl(); hud(); badge(); setIcons(); spIcon(); hush(); keepIt();
    cap(nw ? `¡Llegó ${spD().el}! Ahora juegas con ${spD().el[0] === 'l' ? 'ella' : 'él'}` : `¡${spD().el[0].toUpperCase() + spD().el.slice(1)}!`, 3); setTimeout(() => { if (on && free()) play(spD().acts[0]); }, 420); }, 190);
}
let swapping = false, swTry = 0, swT = 0;
export function open(r, a, root) {
  api = a; rig = r; R = r.R; P = r.P; cv = r.cv; el = root; const [nw, away] = loadD();
  if (!built) { scene(); G = grp(S); T = grp(G); P.YT = P.YM ?? -.1; body(); built = true; }
  ui(); home = [cv.parentNode, cv.nextSibling, cv.getAttribute('style')]; cv.removeAttribute('style'); $('.ptcanvas').append(cv); szBad = true; ro = new ResizeObserver(() => { szBad = true; }); ro.observe(cv);
  a.take({ par: T, on() { W.bodyG.visible = true; if (P.apronMesh) { P.apronMesh.scale.y = .8; P.apronMesh.position.y = .19; } }, off() { W.bodyG.visible = false; if (P.apronMesh) { P.apronMesh.scale.y = 1; P.apronMesh.position.y = 0; } W.foam.forEach(m => m.visible = false); W.stars.visible = false; W.snot.visible = false; W.flower.visible = false; W.umb.visible = false; W.lash.forEach(g => g.visible = false); P.pupils.forEach(p => { p.visible = true; }); P.eyes.forEach(e => { e.children[2].visible = true; }); W.gloveP.forEach(g => g.visible = false); setTimeout(() => on && meadow(), 0); } });
  Object.assign(q, { x: 0, y: 0, z: -.2, vx: 0, vy: 0, vz: 0, yaw: 0, roll: 0, tw: 0, low: 0, sq: 0, sqv: 0, spinY: 0 }); Object.assign(cur, BASE); act = walk = tk = ptr = trick = null; seq.f = seqS.f = null; bath = null; mode = 'idle'; upset = 0; F = null; tray = ''; hudK = ''; errs = 0; lastTouch = clock; idleT = 3.5; surT = rnd(14, 24); G.visible = true; clearToys(); W.tub.g.visible = W.bed.g.visible = W.hole.g.visible = W.condor.g.visible = W.ufo.visible = W.beam.visible = W.gift.g.visible = W.fly.g.visible = false; W.gift.on = false; W.tub.k = W.bed.k = 0;
  poosUp();
  on = true; meadow(); lookSet(D, true); foods = []; if (!ICO) icons(); setIcons(); setTimeout(() => on && !fg && spIcon(), 900); hudLvl(); hud(); badge(); a.foods(L => { foods = L; if (el && on) { const i = $('[data-t=food] img'); if (L[0]) i.src = L[0].url; if (tray === 'food') { tray = ''; openTray('food'); } } });
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  if (D.sleep) goSleep(true); else { q.z = -9; q.x = .8; mode = 'back'; run((u, dt, t) => { const k = Math.min(1, u / 1.7); q.z = -9 + 9 * k; q.x = .8 * (1 - k); kick(PO, t, .9, 18); PO.y = Math.abs(Math.sin(t * 18)) * .15; PO.mouth = .6; wavyArms(PO, t, .7); if (k < 1) return; landed(); land(.7); play('hola', { cb: () => { if (away > 6) { bubble('🥹', 2); play('gano'); } } }); if (nw) cap(`Este es tu ${spD().n}. ¡Acarícialo!`, 4); return true; }); }   /* llega corriendo a saludarte */
}
export function close() {
  if (!on) return; clearTimeout(swT); if (fg) endFight(null); if (tray) openTray(''); on = false; stopToysSafe(); api.ix(0); if (FG) foeBack(); if (F) noFood(); W.flower.visible = W.umb.visible = false; keepIt(); ro?.disconnect(); cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up); cv.style.cursor = ''; PT.forEach(p => { p.on = false; p.m.visible = false; });
  G.visible = true; api.give(); lookSet(D, true); if (home) { if (home[2] != null) cv.setAttribute('style', home[2]); home[0].insertBefore(cv, home[1] && home[1].parentNode === home[0] ? home[1] : null); } el.innerHTML = ''; api.snapDone();
}
function stopToysSafe() { try { clearToys(); } catch (e) { } }
if (location.hostname === 'localhost') window.__pet = { spTray: () => openTray('sp'), swap, wearTest: id => { api.wear(id); }, play: n => play(n), acts: () => Object.keys(ACT), sur: n => SUR[n](), back: n => { q.az = { u: 9, b: 1, st: 1 }; BACK[n](); }, st: () => ({ mode, act: act?.n, walk: !!walk, q: { ...q }, D, errs, seq: !!seq.f, trick, tray, F: F?.st }), launch: (x, y) => { mode = 'held'; launch(x, y); }, toy, dock, throwFood: i => throwFood(i), set: o => Object.assign(D, o), eat: () => eat(), hold: () => { idleT = 999; surT = 999; }, screen: (k) => { const b = cv.getBoundingClientRect(); return scr2(({ head: headW, nose: noseW, belly: bellyW, mouth: mouthW })[k](V(0, 0, 0)), b); }, fight, order, fg: () => fg && { st: fg.st, f: fg.f, me: fg.me, k: fg.k, u: fg.u, ch: fg.ch, over: fg.over, m: fg.m }, info: () => ({ calls: R.info.render.calls, tris: R.info.render.triangles }), learn, meadow };
