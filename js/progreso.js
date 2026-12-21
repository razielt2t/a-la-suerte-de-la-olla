// Pasar el progreso de un lugar a otro (del enlace de Claude a la app, o a un celular nuevo) con un código que se copia y se pega.
import { save, freeze } from './store.js';
const PRE = 'OLLA1.', SKIP = /^paila-(reset|fps|ev|log|analytics)/;
const hash = b => { let h = 2166136261; for (const x of b) h = Math.imul(h ^ x, 16777619) >>> 0; return h.toString(36); };
const pipe = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(S)).arrayBuffer());
export async function makeCode() {
  save(); const o = {};
  for (const k of Object.keys(localStorage)) if (k.startsWith('paila') && !SKIP.test(k)) o[k] = localStorage.getItem(k);
  let b = new TextEncoder().encode(JSON.stringify(o)), z = '0';
  if (window.CompressionStream) { b = await pipe(b, new CompressionStream('gzip')); z = '1'; }
  let s = ''; for (const x of b) s += String.fromCharCode(x);
  return PRE + z + hash(b) + '.' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
// devuelve los datos si el código está completo y sano; si no, null
export async function readCode(t) {
  try {
    const m = /OLLA1\.([01])([0-9a-z]+)\.([\w-]+)/.exec(t.replace(/\s+/g, '')); if (!m) return null;
    let b = Uint8Array.from(atob(m[3].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    if (hash(b) !== m[2]) return null;
    if (m[1] === '1') b = await pipe(b, new DecompressionStream('gzip'));
    const o = JSON.parse(new TextDecoder().decode(b)), d = JSON.parse(o['paila-v1']);
    if (!d || typeof d.lst !== 'object' || !d.prefs || !Object.entries(o).every(([k, v]) => k.startsWith('paila') && typeof v === 'string')) return null;
    return o;
  } catch (e) { return null; }
}
export function applyCode(o) {
  freeze();   // desde aquí la partida en memoria ya no puede pisar lo que se trajo
  Object.keys(localStorage).filter(k => k.startsWith('paila') && !SKIP.test(k)).forEach(k => localStorage.removeItem(k));
  for (const k in o) if (!SKIP.test(k)) localStorage.setItem(k, o[k]);
  location.reload();
}
