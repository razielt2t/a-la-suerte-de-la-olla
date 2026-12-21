// Encargos de la fonda: tres objetivos a la vez, cada vez más difíciles.
import { hash } from './rng.js';

const rnd = S => hash(S.seed, 900000 + (S.mn++));   // con semilla: el desafío diario da los mismos encargos

export function mkMission(S, items) {
  const lv = S.done, used = S.ms.map(m => m.k);
  const pool = ['make', 'make', 'combo', 'reach', 'merges', 'score'].filter(k => (k === 'make' || !used.includes(k)) && (k !== 'reach' || S.top < 9));
  const k = pool[Math.floor(rnd(S) * pool.length)], rw = 40 + lv * 25; let m;
  if (k === 'make') {
    let t = Math.min(7, 2 + Math.floor(lv / 2) + Math.floor(rnd(S) * 3));
    while (S.ms.some(o => o.k === 'make' && o.t === t) && t > 1) t--;
    const n = t < 4 ? 3 : t < 6 ? 2 : 1;
    m = { k, t, n, b: S.made[t], l: n > 1 ? `${n} ${items[t].p}` : `Un${(items[t].f ?? /a$/.test(items[t].n)) ? 'a' : ''} ${items[t].n.toLowerCase()}` };
  } else if (k === 'combo') { const n = 2 + Math.min(3, Math.floor(lv / 3)); m = { k, n, l: `Combo x${n}` }; }
  else if (k === 'reach') { const t = Math.min(9, Math.max(S.top + 1, 5 + Math.floor(lv / 2))); m = { k, t, n: 1, l: `Llega a ${items[t].n.toLowerCase()}` }; }
  else if (k === 'merges') { const n = 10 + lv * 4; m = { k, n, b: S.merges, l: `${n} fusiones` }; }
  else { const n = Math.ceil((S.score + 300 + lv * 150) / 50) * 50; m = { k, n, l: `${n} puntos` }; }
  m.rw = rw; m.p = 0; return m;
}
export const mGoal = m => m.k === 'combo' || m.k === 'reach' ? 1 : m.n;
export function mProg(S, m, combo) {
  if (m.k === 'make') return Math.min(m.n, S.made[m.t] - m.b);
  if (m.k === 'combo') return combo >= m.n ? 1 : m.p;
  if (m.k === 'reach') return S.top >= m.t ? 1 : 0;
  if (m.k === 'merges') return Math.min(m.n, S.merges - m.b);
  return Math.min(m.n, S.score);
}
