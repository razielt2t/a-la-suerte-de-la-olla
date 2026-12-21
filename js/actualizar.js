// La app instalada se pone al día sola: baja la versión nueva por detrás y la aplica en la portada, nunca a mitad de partida.
const CADA = 5 * 60 * 1000;
export function appShell({ screen, show, version }) {
  // botón «atrás» del celular (lo llama la app de Android): true = el juego lo resolvió, false = salir
  window.ollaBack = () => {
    const s = screen();
    if (s === 'title' || s === 'pause') return false;
    if (s === 'play') show('pause'); else if (s === 'pet') document.querySelector('.ptback')?.click();
    else if (!['intro', 'how', 'newrec'].includes(s)) show('title');
    return true;
  };
  const local = location.hostname === 'localhost' && /[?&]app\b/.test(location.search);   // en pruebas locales solo con ?app
  if (!('serviceWorker' in navigator) || !(local || (location.protocol === 'https:' && !/claude/.test(location.hostname)))) return;
  let was; try { was = localStorage.getItem('app-version'); localStorage.setItem('app-version', version); } catch (e) { }
  if (was && was !== version) setTimeout(() => note('¡Juego actualizado!', 3200), 1500);
  let ready = null, going = false, asked = Date.now();
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    const see = () => { if (reg.waiting && navigator.serviceWorker.controller) ready = reg.waiting; };
    const watch = w => w && w.addEventListener('statechange', see);
    see(); watch(reg.installing); reg.addEventListener('updatefound', () => watch(reg.installing));
    const ask = () => { if (Date.now() - asked < CADA) return; asked = Date.now(); reg.update().catch(() => { }); };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) ask(); });
    setInterval(() => { if (!document.hidden) ask(); if (ready && !going && screen() === 'title') apply(); }, 1000);
  }).catch(() => { });
  function apply() {
    going = true; note('Actualizando…', 9000);
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    setTimeout(() => ready.postMessage('aplicar'), 700);
  }
}
function note(t, ms) {
  document.getElementById('appnote')?.remove();
  const e = document.createElement('div'); e.id = 'appnote'; e.textContent = t; document.body.append(e); setTimeout(() => e.remove(), ms);
}
