// Constantes del juego. Todo lo que se ajusta para balancear está aquí.
export const VERSION = '2.38';
export const W = 380, H = 560, LINE = 84, SPAWN = 44, G = 1500;
export const R = [28, 31, 35, 40, 46, 53, 60, 68, 76, 86];   // radio por nivel
export const SC = [1, 3, 6, 10, 15, 21, 28, 36, 45, 55];     // puntos al crear cada nivel
export const DANGER_TIME = 3;                               // segundos sobre la línea antes de perder
export const DROP_COOLDOWN = .45;
export const SPAWN_MAX = 5;                                   // se sueltan solo los 5 primeros niveles
export const CHI = ['¡Bacán!', '¡Pulento!', '¡Buena!', '¡Al tiro!', '¡Filete!', '¡Seco!', '¡De lujo!', '¡Viva Chile!', '¡Cachai!', '¡Huifa!', '¡Ya po!', '¡Bien ahí!'];

// Enlace base para compartir. En el dominio propio se usa la dirección de la página automáticamente.
export const ARTIFACT_URL = 'https://claude.ai/artifact/XXgPo8dUJ6Ev2yd6nfxqNL';

// Pailas desbloqueables: req = condición sobre las estadísticas guardadas.
export const SKINS = [
  { id: 'greda', name: 'Greda', a: '#a8462a', b: '#7d2f19', req: null, txt: 'La de siempre' },
  { id: 'cobre', name: 'Cobre', a: '#c97b3d', b: '#8a4a1c', req: ['miss', 10], txt: 'Cumple 10 encargos' },
  { id: 'enlozada', name: 'Enlozada', a: '#2f5fa8', b: '#1b3c78', req: ['games', 20], txt: 'Juega 20 partidas' },
  { id: 'fierro', name: 'De fierro', a: '#3b3633', b: '#1f1b19', req: ['streak', 3], txt: 'Racha de 3 días' },
  { id: 'plata', name: 'De plata', a: '#b8bcc4', b: '#7d828c', req: ['menus', 4], txt: 'Juega 4 menús distintos' },
  { id: 'oro', name: 'De oro', a: '#d9aa2b', b: '#9c7714', req: ['top', 9], txt: 'Completa cualquier menú' },
];

// Temporadas: cambian la decoración, el subtítulo y el menú destacado.
export const SEASONS = {
  fonda: { id: 'fonda', name: 'Fonda', sub: 'fonda de fusiones', pen: ['#d52b1e', '#ffffff', '#0039a6'], flags: true, hats: false, feat: null },
  dieciocho: { id: 'dieciocho', name: 'Fiestas Patrias', sub: 'edición Fiestas Patrias', pen: ['#d52b1e', '#ffffff', '#0039a6'], flags: true, hats: false, feat: 'fonda', extra: true },
  navidad: { id: 'navidad', name: 'Pascua', sub: 'edición Pascua', pen: ['#c4122f', '#1f7a3a', '#e8b53a'], flags: false, hats: false, feat: 'pascua' },
};
export function seasonFor(d = new Date()) {
  const m = d.getMonth() + 1, day = d.getDate();
  if (m === 9) return 'dieciocho';
  if (m === 12 || (m === 1 && day <= 6)) return 'navidad';
  return 'fonda';
}
