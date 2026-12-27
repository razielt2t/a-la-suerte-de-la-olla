// Service worker: deja el juego disponible sin internet una vez abierto.
// publicar.py sube el número de CACHE; js/actualizar.js decide cuándo pasar a la versión nueva.
const CACHE = 'paila-2.46';
const FILES = ['./', 'index.html', 'css/style.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/main.js', 'js/config.js', 'js/cuentos.js', 'js/fieltro.js', 'js/rng.js', 'js/store.js', 'js/draw.js', 'js/foods.js', 'js/foods2.js', 'js/sprites.js', 'js/audio.js', 'js/decor.js',
  'js/physics.js', 'js/missions.js', 'js/share.js', 'js/ads.js', 'js/analytics.js', 'js/three3d.js', 'js/chef.js', 'js/lote.js', 'js/helper.js', 'js/extras3d.js', 'js/medal3d.js', 'js/models/fonda.js', 'js/models/arabe.js', 'js/models/china.js', 'js/models/japon.js', 'js/scenes/arabe.js', 'js/scenes/china.js', 'js/scenes/japon.js', 'js/models/once.js', 'js/models/parrilla.js', 'js/models/campo.js', 'js/models/almuerzo.js', 'js/models/sangucheria.js', 'js/models/costa.js', 'js/models/dulces.js', 'js/models/sur.js', 'js/models/pascua.js', 'js/scene.js', 'js/ambient.js', 'js/spoon3d.js', 'js/scenesA.js', 'js/scenesB.js', 'js/actions.js', 'js/models/alien.js', 'js/models/infierno.js', 'js/models/zombi.js', 'js/scenes/alien.js', 'js/scenes/infierno.js', 'js/scenes/zombi.js', 'js/outfits.js', 'js/worldmap.js', 'js/pet.js', 'js/actualizar.js', 'js/progreso.js', 'js/instalar.js', 'js/look.js', 'js/mono.js', 'js/especies.js', 'js/wardrobe/astronauta.js', 'js/wardrobe/bombero.js', 'js/wardrobe/dino.js', 'js/wardrobe/huaso.js', 'js/wardrobe/mago.js', 'js/wardrobe/minero.js', 'js/wardrobe/oro.js', 'js/wardrobe/pescador.js', 'js/wardrobe/pirata.js', 'js/wardrobe/rey.js', 'js/wardrobe/rockero.js', 'js/wardrobe/superpudu.js'];
const EXT = 'paila-ext';   // three.js y letras: vienen de afuera y no cambian con cada versión
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
const FONT_URL = 'https://fonts.googleapis.com/css2?family=Lilita+One&family=Nunito:wght@600;800&display=swap';
const OUT = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];
async function ext() {
  const c = await caches.open(EXT);
  if (!await c.match(THREE_URL)) await c.add(THREE_URL);
  if (!await c.match(FONT_URL)) { await c.add(FONT_URL); const t = await (await c.match(FONT_URL)).text(); await Promise.all([...t.matchAll(/url\((https:[^)]+)\)/g)].map(m => c.add(m[1]))); }
}
// cache:'reload' = directo del servidor, para no mezclar archivos de dos versiones
self.addEventListener('install', e => { e.waitUntil(Promise.all([caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))), ext().catch(() => { })])); });
self.addEventListener('message', e => { if (e.data === 'aplicar') self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('paila-') && k !== CACHE && k !== EXT).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url), own = u.origin === location.origin;
  if (!own && !OUT.includes(u.hostname)) return;
  e.respondWith(caches.open(own ? CACHE : EXT).then(c => c.match(e.request, { ignoreSearch: own }).then(r => r || fetch(e.request).then(res => {
    if (res.ok) c.put(e.request, res.clone());
    return res;
  }))).catch(err => { if (e.request.mode === 'navigate') return caches.match('index.html'); throw err; }));
});
