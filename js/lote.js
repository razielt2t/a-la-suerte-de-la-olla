// LOTES: un títere son decenas de piezas de fieltro y el teléfono recibía una orden de dibujo por cada una (con sus ~15 ajustes).
// Acá todas las piezas compatibles viajan juntas en UNA sola orden: cada vértice sabe de qué pieza es, y una textura chica
// lleva la posición y el material de cada pieza en ese cuadro. La animación, los colores y lo que se esconde siguen saliendo
// de los objetos de siempre, así que se ve igual y nada más tiene que enterarse.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

/* three.js recalcula en cada cuadro la posición de TODO, hasta de los trajes escondidos y de lo que no se movió. Con esto solo
   recalcula lo que cambió y se salta lo escondido (al mostrarse de nuevo se pone al día solo). El resultado es el mismo */
if (!(location.hostname === 'localhost' && /nolote/.test(location.search))) THREE.Object3D.prototype.updateMatrixWorld = function (force) {
  if (this.matrixAutoUpdate) {
    const p = this.position, q = this.quaternion, s = this.scale, c = this._mc;
    if (!c || c[0] !== p.x || c[1] !== p.y || c[2] !== p.z || c[3] !== q.x || c[4] !== q.y || c[5] !== q.z || c[6] !== q.w || c[7] !== s.x || c[8] !== s.y || c[9] !== s.z) {
      const d = c || (this._mc = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]); d[0] = p.x; d[1] = p.y; d[2] = p.z; d[3] = q.x; d[4] = q.y; d[5] = q.z; d[6] = q.w; d[7] = s.x; d[8] = s.y; d[9] = s.z; this.updateMatrix(); }
  }
  if (this._mp !== this.parent) { this._mp = this.parent; force = true; }
  if (this.matrixWorldNeedsUpdate || force) {
    if (this.matrixWorldAutoUpdate === true) { if (this.parent === null) this.matrixWorld.copy(this.matrix); else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix); }
    this.matrixWorldNeedsUpdate = false; force = true;
  }
  const L = this.children; for (let i = 0, n = L.length; i < n; i++) { const o = L[i]; if (o.visible) o.updateMatrixWorld(force); else o.matrixWorldNeedsUpdate = true; }
};

const TW = 7, src = t => t ? t.source.uuid : '';
const plainTex = t => !t || (!t.rotation && !t.offset.x && !t.offset.y && !t.center.x && !t.center.y && t.channel === 0 && t.wrapS === THREE.RepeatWrapping);
function fits(o) {
  const m = o.material, g = o.geometry; if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.userData.noLote || o.renderOrder || Array.isArray(m) || !m || !g?.attributes.position || !g.attributes.normal || g.morphAttributes?.position) return false;
  if (!m.isMeshStandardMaterial || m.transparent || m.opacity < 1 || m.alphaTest || m.side !== THREE.FrontSide || m.vertexColors || m.flatShading || m.wireframe || m.colorWrite === false || !m.depthWrite || !m.depthTest) return false;
  if (m.clearcoat || m.transmission || m.iridescence || m.anisotropy || m.dispersion || m.normalMap || m.aoMap || m.emissiveMap || m.metalnessMap || m.alphaMap || m.lightMap || m.displacementMap || m.envMap || Object.hasOwn(m, 'onBeforeCompile') || m.isMeshPhysicalMaterial && (m.specularIntensity !== 1 || m.ior !== 1.5)) return false;
  if ((m.map || m.bumpMap) && !g.attributes.uv) return false; if (m.map && m.bumpMap && !(m.map.repeat.equals(m.bumpMap.repeat))) return false; if (m.map && !m.bumpMap) return false;
  return plainTex(m.map) && plainTex(m.bumpMap) && plainTex(m.roughnessMap) && (!m.roughnessMap || src(m.roughnessMap) === src(m.bumpMap));
}
const keyOf = m => m.map ? src(m.map) + src(m.bumpMap) : '';

function material(map, bump, sheen, rmap, U) {
  const o = { color: 0xffffff, roughness: 1, metalness: 0 }; if (map) { const own = t => { const c = t.clone(); c.repeat.set(1, 1); c.needsUpdate = true; return c; }; o.map = own(map); o.bumpMap = own(bump); o.bumpScale = 1; }
  if (sheen) { o.sheen = 1; o.sheenColor = new THREE.Color(1, 1, 1); }
  const m = new THREE[sheen ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial'](o);
  m.customProgramCacheKey = () => 'lote' + !!map + sheen + rmap;
  m.onBeforeCompile = sh => {
    sh.uniforms.tP = U;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute float aP; uniform highp sampler2D tP; flat varying vec4 vPc, vPs, vPe, vPt;
      vec4 pT(int i) { return texelFetch(tP, ivec2(i, int(aP + .5)), 0); }`)
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n vPc = pT(3); vPs = pT(4); vPe = pT(5); vPt = pT(6);' + (map ? '\n vMapUv = uv * vPt.yz; vBumpMapUv = vMapUv;' : ''))
      .replace('#include <beginnormal_vertex>', `vec4 p0 = pT(0), p1 = pT(1), p2 = pT(2); vec3 c0 = vec3(p0.x, p1.x, p2.x), c1 = vec3(p0.y, p1.y, p2.y), c2 = vec3(p0.z, p1.z, p2.z);
      float pS = 1. / max(1e-6, length(c0)); vec3 objectNormal = cross(c1, c2) * normal.x + cross(c2, c0) * normal.y + cross(c0, c1) * normal.z; objectNormal *= pS * pS;`)
      .replace('#include <begin_vertex>', 'vec4 pV = vec4(position, 1.); vec3 transformed = vec3(dot(p0, pV), dot(p1, pV), dot(p2, pV));');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nflat varying vec4 vPc, vPs, vPe, vPt;')
      .replace('#include <map_fragment>', 'diffuseColor.rgb = vPc.rgb;' + (map ? ' diffuseColor *= mix(vec4(1.), texture2D(map, vMapUv), step(.0001, vPe.w));' : ''))
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vPc.w;' + (rmap ? ' roughnessFactor *= mix(1., texture2D(bumpMap, vMapUv).g, vPt.w);' : ''))
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vPs.w;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = vPe.rgb;')
      .replace('#include <normal_fragment_maps>', map ? '{ vec2 bD = dHdxy_fwd() * vPe.w; normal = perturbNormalArb(- vViewPosition, normal, bD, faceDirection); }' : '')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>' + (sheen ? '\n material.sheenColor = vPs.rgb; material.sheenRoughness = clamp(vPt.x, .07, 1.);' : ''));
  };
  return m;
}

const OFF = location.hostname === 'localhost' && /nolote/.test(location.search);   // pruebas: comparar con y sin
/* roots: títeres (o uno solo). Llamar a fix() cuando cambien de ropa, de personaje o de elenco; tick() antes de dibujar */
export function lote(roots) {
  if (!Array.isArray(roots)) roots = [roots];
  let packs = [], dirty = true, on = !OFF, wait = 0;
  function clear() { for (const k of packs) { k.P.forEach(p => { p.o.layers.mask = p.mask; }); k.mesh.removeFromParent(); k.mesh.geometry.dispose(); k.mesh.material.map?.dispose(); k.mesh.material.bumpMap?.dispose(); k.mesh.material.dispose(); k.tex.dispose(); } packs = []; }
  function build() {
    clear(); dirty = false; const bins = new Map(), plain = [], v = new THREE.Vector3();
    for (const r of roots) { r.updateWorldMatrix(true, true); const walk = o => { if (!o.visible) return; if (o.layers.mask === 1 && fits(o) && o.matrixWorld.determinant() > 0) { const k = keyOf(o.material); if (k) { if (!bins.has(k)) bins.set(k, []); bins.get(k).push(o); } else plain.push(o); } for (const c of o.children) walk(c); }; walk(r); }
    let L = [...bins.values()].sort((a, b) => b.length - a.length); if (!L.length) L = [[]]; L[0].push(...plain);   // lo liso viaja con el fieltro
    for (const list of L) if (list.length > 1) pack(list, v);
  }
  function pack(list, v) {
    list = list.map(o => [o, v.setFromMatrixPosition(o.matrixWorld).z]).sort((a, b) => b[1] - a[1]).map(q => q[0]);   // de adelante hacia atrás: se pinta menos dos veces
    let nv = 0, ni = 0; for (const o of list) { const g = o.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), id = new Float32Array(nv), ix = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let b = 0, j = 0;
    const P = list.map((o, n) => { const g = o.geometry, a = g.attributes, c = a.position.count, p = { o, g, m: o.material, b, c, mask: o.layers.mask, vp: a.position.version };
      copy(a.position, pos, b, c, 3); copy(a.normal, nor, b, c, 3); if (a.uv) copy(a.uv, uv, b, c, 2); id.fill(n, b, b + c); if (g.index) for (let i = 0; i < g.index.count; i++) ix[j++] = g.index.getX(i) + b; else for (let i = 0; i < c; i++) ix[j++] = i + b; b += c; o.layers.mask = 0; return p; });
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); G.setAttribute('aP', new THREE.BufferAttribute(id, 1)); G.setIndex(new THREE.BufferAttribute(ix, 1));
    const D = new Float32Array(TW * 4 * list.length), tex = new THREE.DataTexture(D, TW, list.length, THREE.RGBAFormat, THREE.FloatType), f = list.find(o => o.material.map)?.material;
    const mesh = new THREE.Mesh(G, material(f?.map, f?.bumpMap, list.some(o => o.material.sheen > 0), list.some(o => o.material.roughnessMap), { value: tex })); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.userData.noLote = mesh.userData.noLook = true;
    const k = { P, D, tex, mesh, G }; packs.push(k); mesh.onBeforeRender = () => { try { fill(k); } catch (e) { dirty = true; } }; fill(k); home(k);
  }
  const copy = (a, out, b, c, n) => { if (!a.isInterleavedBufferAttribute && !a.normalized && a.itemSize === n) out.set(c * n === a.array.length ? a.array : a.array.subarray(0, c * n), b * n); else for (let i = 0; i < c; i++) { out[(b + i) * n] = a.getX(i); out[(b + i) * n + 1] = a.getY(i); if (n > 2) out[(b + i) * n + 2] = a.getZ(i); } };
  const home = k => { let s = k.P[0].o; while (s.parent) s = s.parent; if (k.mesh.parent !== s && s.isScene) s.add(k.mesh); };
  function fill({ P, D, tex, G }) {
    for (let n = 0, q = 0; n < P.length; n++, q += TW * 4) {
      const p = P[n], o = p.o, m = o.material; let vis = true, s = o; for (; ;) { if (!s.visible) { vis = false; break; } if (!s.parent) break; s = s.parent; } if (vis && !s.isScene) vis = false;
      if (!vis) { if (D[q] || D[q + 1] || D[q + 2]) D.fill(0, q, q + 12); continue; }
      const e = o.matrixWorld.elements; D[q] = e[0]; D[q + 1] = e[4]; D[q + 2] = e[8]; D[q + 3] = e[12]; D[q + 4] = e[1]; D[q + 5] = e[5]; D[q + 6] = e[9]; D[q + 7] = e[13]; D[q + 8] = e[2]; D[q + 9] = e[6]; D[q + 10] = e[10]; D[q + 11] = e[14];
      if (m !== p.m || o.geometry !== p.g) dirty = true;   // cambió de tela o de forma: se rearma en el próximo cuadro
      const c = m.color, h = m.sheenColor, sk = m.sheen || 0, em = m.emissive, ei = m.emissiveIntensity, t = m.map; D[q + 12] = c.r; D[q + 13] = c.g; D[q + 14] = c.b; D[q + 15] = m.roughness;
      if (h && sk) { D[q + 16] = h.r * sk; D[q + 17] = h.g * sk; D[q + 18] = h.b * sk; } else D[q + 16] = D[q + 17] = D[q + 18] = 0; D[q + 19] = m.metalness; D[q + 20] = em.r * ei; D[q + 21] = em.g * ei; D[q + 22] = em.b * ei; D[q + 23] = t ? m.bumpScale : 0;
      D[q + 24] = m.sheenRoughness ?? 1; D[q + 25] = t ? t.repeat.x : 1; D[q + 26] = t ? t.repeat.y : 1; D[q + 27] = m.roughnessMap ? 1 : 0;
      const a = p.g.attributes; if (a.position.version !== p.vp) { p.vp = a.position.version; const gp = G.attributes.position, gn = G.attributes.normal; copy(a.position, gp.array, p.b, p.c, 3); copy(a.normal, gn.array, p.b, p.c, 3); gp.addUpdateRange(p.b * 3, p.c * 3); gn.addUpdateRange(p.b * 3, p.c * 3); gp.needsUpdate = gn.needsUpdate = true; }   // la guata creció
    }
    tex.needsUpdate = true;
  }
  return {
    fix(n = 0) { dirty = true; wait = n; },
    tick() { if (!on) return; if (dirty && wait-- <= 0) try { build(); } catch (e) { console.warn('lote', e); clear(); on = false; } packs.forEach(home); },
    off() { clear(); dirty = true; wait = 0; }, clear() { clear(); on = false; },
    show(v) { packs.forEach(k => { k.mesh.visible = v; }); },
    info: () => packs.map(k => k.P.length),
  };
}
