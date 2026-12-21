// Medallas 3D de la premiación: un solo lienzo sobre el cartel del final.
// Cada medalla se dibuja encima de su medalla SVG (que queda invisible, solo marca el lugar),
// así sigue el mismo diseño (una o tres medallas). Dibuja solo mientras el cartel está a la vista.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

const MCOL = ['', '#d08a45', '#dfe6ee', '#ffcc33'], RIB = ['', '#2f7d32', '#1d3f8f', '#d52b1e'];
let R = null, S, C, cv = null, panel = null, run = false, last = 0;
const M = [];   // { g, k, earn, t0 }

function envTex() {   // reflejo barato: degradé cálido con una franja de luz (el metal necesita algo que reflejar)
  const c = document.createElement('canvas'); c.width = 64; c.height = 32; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 32);
  gr.addColorStop(0, '#fff6dc'); gr.addColorStop(.38, '#ffe0a0'); gr.addColorStop(.46, '#ffffff'); gr.addColorStop(.55, '#a0402a'); gr.addColorStop(1, '#1e0814');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 32); const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function star(r) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } return s; }

function buildMedal(k) {
  const g = new THREE.Group(), metal = new THREE.MeshStandardMaterial({ color: MCOL[k], metalness: .85, roughness: .26 }), rib = new THREE.MeshStandardMaterial({ color: RIB[k], roughness: .85 });
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .16, 40), metal); disk.rotation.x = Math.PI / 2; g.add(disk);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, .09, 8, 40), metal); g.add(rim);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.72, .035, 6, 36), metal); ring.position.z = .08; g.add(ring);
  const ring2 = ring.clone(); ring2.position.z = -.08; g.add(ring2);
  const sg = new THREE.ExtrudeGeometry(star(k === 1 ? .4 : .3), { depth: .07, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 1 });
  for (let i = 0; i < k; i++) for (const sd of [1, -1]) { const m = new THREE.Mesh(sg, metal), ox = (i - (k - 1) / 2) * .5; m.position.set(ox * sd, k === 3 && i === 1 ? .1 : -.04, .08 * sd); if (sd < 0) m.rotation.y = Math.PI; g.add(m); }
  for (const sd of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(.46, 1.5, .05), rib); b.position.set(sd * .32, 1.55, -.06); b.rotation.z = sd * .32; g.add(b); }
  const loop = new THREE.Mesh(new THREE.TorusGeometry(.2, .06, 6, 16), metal); loop.position.y = 1.02; g.add(loop);
  g.userData.mats = [metal, rib]; return g;
}

function init() {
  if (R) return true;
  try {
    cv = document.createElement('canvas'); cv.className = 'm3d';
    R = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'low-power' });
    R.setPixelRatio(Math.min(1.5, devicePixelRatio || 1));
    S = new THREE.Scene(); S.environment = envTex(); C = new THREE.OrthographicCamera(0, 1, 0, -1, -500, 500); C.position.z = 100;
    S.add(new THREE.HemisphereLight(0xfff4dd, 0x401020, 1.2)); const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(-.5, .8, 1); S.add(d); S.userData.key = d;
    for (let k = 1; k <= 3; k++) { const g = buildMedal(k); S.add(g); M[k] = { g, k, earn: false, t0: 0 }; }
    return true;
  } catch (e) { R = null; return false; }
}

const look = (m, on) => { const [metal, rib] = m.g.userData.mats; metal.color.set(on ? MCOL[m.k] : '#5e4a52'); metal.metalness = on ? .85 : .2; metal.roughness = on ? .26 : .8; rib.color.set(on ? RIB[m.k] : '#3a2a30'); };

// pnl: el cartel (#s-win > div); stars: #winStars con sus 3 SVG. earned: cuántas ya se ganaron al abrir.
export function show(pnl, earned = 0) {
  if (!init()) return false; panel = pnl; if (cv.parentNode !== pnl) pnl.appendChild(cv);
  for (let k = 1; k <= 3; k++) { M[k].earn = k <= earned; M[k].t0 = -9; look(M[k], M[k].earn); }
  if (!run) { run = true; last = performance.now(); requestAnimationFrame(tick); } return true;
}
export function earn(k) { const m = M[k]; if (!m) return; m.earn = true; m.t0 = performance.now() / 1000; look(m, true); }

function tick() {
  const scr = document.getElementById('s-win');
  if (!panel || !scr || !scr.classList.contains('on')) { run = false; return; }
  requestAnimationFrame(tick);
  const now = performance.now(), T = now / 1000; last = now;
  const pr = panel.getBoundingClientRect(), W = pr.width, H = pr.height; if (W < 2) return;
  const sz = cv.width !== Math.round(W * R.getPixelRatio()) || cv.height !== Math.round(H * R.getPixelRatio()); if (sz) { R.setSize(W, H, false); cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
  C.left = 0; C.right = W; C.top = 0; C.bottom = -H; C.updateProjectionMatrix();
  S.userData.key.position.set(Math.sin(T * .7) * .8, .8, 1);   // el brillo pasea por el metal
  const svgs = panel.querySelectorAll('#winStars svg.medal');
  for (let k = 1; k <= 3; k++) {
    const m = M[k], el = svgs[k - 1], r = el && el.getBoundingClientRect(), vis = r && r.width > 2 && getComputedStyle(el).display !== 'none';
    m.g.visible = !!vis; if (!vis) continue;
    const rad = r.width * .38, x = r.left - pr.left + r.width / 2, y = r.top - pr.top + r.height * 30 / 48;
    let s = m.earn ? 1 : .82, ry = 0, bob = 0;
    if (m.earn) { const q = T - m.t0; if (q < .9) { const e = q / .9; s = q < .35 ? (q / .35) * 1.35 : 1.35 - .35 * Math.min(1, (q - .35) / .4); ry = (1 - (1 - e) ** 3) * Math.PI * 2; }
      else { ry = Math.sin(T * 1.6 + k) * .45; bob = Math.sin(T * 2.2 + k) * rad * .05; } }
    m.g.position.set(x, -(y + bob), 0); m.g.scale.setScalar(rad * s); m.g.rotation.set(0, ry, Math.sin(T * 1.3 + k) * .05);
  }
  R.render(S, C);
}
