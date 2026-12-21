// Ajustes → «Instalar la app»: aparece solo si no se está jugando desde la app, con los pasos para cada aparato.
export const WEB = 'https://razielt2t.github.io/a-la-suerte-de-la-olla/';
export const APK = 'https://github.com/razielt2t/a-la-suerte-de-la-olla/releases/latest/download/A-la-olla.apk';
export const enApp = () => !!window.OllaApp || navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
if (enApp()) document.documentElement.classList.add('instalada');   // márgenes de pantalla completa (css: --sat, --sab)
const ua = navigator.userAgent, enWeb = location.href.startsWith(WEB);
const cual = /Android/i.test(ua) ? 'android' : /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'iphone' : 'pc';
let pide = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); pide = e; });   // Chrome y Edge en el computador
const T = {
  android: { url: APK, b: 'Descargar la app', p: ['Toca «Descargar la app»', 'Abre el archivo A-la-olla.apk', 'Si Android pregunta, permite instalar desde esta fuente'] },
  iphone: { url: WEB, b: 'Abrir el juego', p: ['Abre el juego en Safari', 'Toca Compartir', 'Elige «Agregar a inicio»'] },
  pc: { url: WEB, b: 'Abrir el juego', p: ['Abre el juego en Chrome o Edge', 'Toca el ícono de instalar en la barra de direcciones'] },
};
export function installUI({ show, click }) {
  const $ = i => document.getElementById(i), t = T[cual], aqui = enWeb && cual !== 'android';
  // medallita de la portada: no sale en la app, ni después de haber bajado o abierto la app desde aquí
  const K = 'paila-inst'; let ya = false, de = 'set'; try { ya = !!localStorage.getItem(K); } catch (e) { }
  const listo = () => { try { localStorage.setItem(K, '1'); } catch (e) { } $('instM').hidden = true; };
  $('instB').hidden = enApp(); $('instM').hidden = enApp() || ya;
  $('apGo').onclick = listo; addEventListener('appinstalled', listo);
  $('instM').onclick = () => abre('title'); $('instB').onclick = () => abre('set');
  const abre = desde => {
    de = desde; click(); $('apMsg').textContent = '';
    const directo = aqui && pide;
    $('apSteps').replaceChildren(...(directo ? ['Toca «Instalar» y acepta'] : aqui ? t.p.slice(1) : t.p).map(x => { const l = document.createElement('li'); l.textContent = x; return l; }));
    $('apGo').hidden = aqui; $('apGo').href = t.url; $('apGo').textContent = t.b; $('apCopy').hidden = aqui; $('apNow').hidden = !directo;
    show('inst');
  };
  $('apNow').onclick = async () => { click(); if (!pide) return; pide.prompt(); const r = await pide.userChoice; pide = null; $('apNow').hidden = true; $('apMsg').textContent = r.outcome === 'accepted' ? '¡Listo! Ya está instalada.' : ''; };
  $('apCopy').onclick = async () => { click(); try { await navigator.clipboard.writeText(t.url); $('apMsg').textContent = '¡Enlace copiado!'; } catch (e) { $('apMsg').textContent = t.url; } };
  $('apBack').onclick = () => { click(); show(de); };
}
