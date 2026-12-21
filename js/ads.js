// Anuncios con recompensa ("mira un video y salva la paila").
// Hoy no hay red de anuncios conectada: la recompensa se entrega directo.
// Para conectar:
//  - Portales web (CrazyGames, Poki): usar su SDK y llamar a su anuncio con recompensa aquí.
//  - App Android/iOS (Capacitor): plugin de AdMob, anuncio "rewarded".
// Debe devolver true solo si el jugador vio el anuncio completo.
import { track } from './analytics.js';
export const ADS_CONNECTED = false;
export async function rewarded(reason) {
  track('ad_request', { reason, connected: ADS_CONNECTED });
  return true;
}
