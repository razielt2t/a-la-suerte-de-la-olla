// Azar con semilla: el mismo desafío da las mismas piezas a todos.
export function hash(a, b = 0) {
  let h = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b + 1, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ h >>> 16, 0x45d9f3b); h = Math.imul(h ^ h >>> 13, 0x45d9f3b); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
// Fecha local como número AAAAMMDD (nunca UTC).
export const dayKey = (d = new Date()) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
export const keyToDate = k => new Date(Math.floor(k / 10000), Math.floor(k / 100) % 100 - 1, k % 100);
export const prevKey = k => { const d = keyToDate(k); d.setDate(d.getDate() - 1); return dayKey(d); };
export const fmtKey = k => `${k % 100}/${Math.floor(k / 100) % 100}`;
export const dayIndex = k => Math.round(keyToDate(k).getTime() / 864e5);
