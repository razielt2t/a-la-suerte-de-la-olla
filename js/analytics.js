// Métricas. Hoy guarda los eventos en el navegador (últimos 300) para revisarlos en pruebas.
// Para producción, enviar cada evento a un servicio (Plausible, PostHog, Google Analytics, o el SDK del portal).
const K = 'paila-ev';
export function track(ev, data = {}) {
  try {
    const l = JSON.parse(localStorage.getItem(K) || '[]'); l.push({ ev, t: Date.now(), ...data });
    localStorage.setItem(K, JSON.stringify(l.slice(-300)));
  } catch (e) { }
  // Integración futura: window.plausible?.(ev, { props: data });
}
export function events() { try { return JSON.parse(localStorage.getItem(K) || '[]'); } catch (e) { return []; } }
