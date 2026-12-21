// Armario del pudú: trajes que el jugador desbloquea jugando y elige él (no dependen del menú).
// El orden es el de la progresión esperada: cada traje llega más o menos cuando el anterior ya se disfrutó.
// req: lv = niveles ganados · stars = estrellas (medallas) sumadas · gold = niveles con oro · miss = comandas servidas
//      daily = retos del día jugados · menu = ganar los 3 niveles de esa receta · all = ganar los 48 niveles · allgold = oro en todos
// mod: el diseño 3D vive en js/wardrobe/<id>.js (los de fantasía usan las piezas ya armadas en helper.js).
export const OUTFITS = [
  { id: 'aprendiz', name: 'Aprendiz', txt: 'El delantal y el gorro de papel de siempre.', req: null },
  { id: 'huaso', name: 'Huaso de fonda', txt: 'Chupalla, manta de colores y faja roja: listo para la cueca.', req: { k: 'lv', n: 3 }, mod: 1 },
  { id: 'pescador', name: 'Pescador de caleta', txt: 'Sombrero de agua, impermeable amarillo y un pescado de recuerdo.', req: { k: 'stars', n: 12 }, mod: 1 },
  { id: 'bombero', name: 'Bombero voluntario', txt: 'Casco rojo con escudo y chaqueta con franjas que brillan.', req: { k: 'lv', n: 12 }, mod: 1 },
  { id: 'dino', name: 'Pijama de dinosaurio', txt: 'Capucha con púas, cola y barriga de peluche.', req: { k: 'miss', n: 30 }, mod: 1 },
  { id: 'minero', name: 'Minero del norte', txt: 'Casco con linterna, overol naranjo y un poquito de tierra.', req: { k: 'stars', n: 40 }, mod: 1 },
  { id: 'pirata', name: 'Pirata de Chiloé', txt: 'Sombrero de tres puntas, parche y un loro que opina.', req: { k: 'lv', n: 21 }, mod: 1 },
  { id: 'mago', name: 'Mago de la sopa', txt: 'Sombrero de estrellas, capa y barba de algodón.', req: { k: 'gold', n: 12 }, mod: 1 },
  { id: 'rockero', name: 'Rockero de peña', txt: 'Chaqueta con tachas, lentes oscuros y jopo parado.', req: { k: 'daily', n: 5 }, mod: 1 },
  { id: 'astronauta', name: 'Astronauta de Atacama', txt: 'Casco de burbuja y traje espacial con mochila.', req: { k: 'lv', n: 30 }, mod: 1 },
  { id: 'superpudu', name: 'Súper Pudú', txt: 'Capa que flamea, antifaz y la P en el pecho.', req: { k: 'stars', n: 90 }, mod: 1 },
  { id: 'rey', name: 'Rey del Puchero', txt: 'Corona, capa de armiño y cetro-cucharón.', req: { k: 'all' }, mod: 1 },
  { id: 'oro', name: 'Pudú de Oro', txt: 'Todo de oro, de las orejas al gorro. Solo para leyendas.', req: { k: 'allgold' }, mod: 1 },
  { id: 'alien', name: 'Marcianito', txt: 'Antenas que brillan y traje plateado.', req: { k: 'menu', id: 'alien' } },
  { id: 'infierno', name: 'Diablito', txt: 'Cuernos, capa y cola con flecha.', req: { k: 'menu', id: 'infierno' } },
  { id: 'zombi', name: 'Zombi', txt: 'Costuras, ojo caído y vendas (sin sustos de verdad).', req: { k: 'menu', id: 'zombi' } },
];

// Avance hacia un traje. ctx = { lst: {nivel: medallas}, stats, daily, levels: total de niveles, menuAt(id) → índice de la receta o -1, menuName(id) }
export function progress(o, ctx) {
  const r = o.req; if (!r) return { ok: true, have: 1, need: 1, label: 'Lo tienes desde el principio' };
  const vals = Object.values(ctx.lst || {}), won = Object.keys(ctx.lst || {}).filter(k => ctx.lst[k] > 0).length;
  let have = 0, need = r.n || 1, label = '';
  if (r.k === 'lv') { have = won; label = need === 3 ? 'Gana la primera receta' : `Gana ${need} niveles`; }
  else if (r.k === 'stars') { have = vals.reduce((a, b) => a + (b || 0), 0); label = `Junta ${need} estrellas`; }
  else if (r.k === 'gold') { have = vals.filter(v => v >= 3).length; label = `Saca oro en ${need} niveles`; }
  else if (r.k === 'miss') { have = ctx.stats?.miss || 0; label = `Sirve ${need} comandas`; }
  else if (r.k === 'daily') { have = Object.keys(ctx.daily || {}).length; label = `Juega el reto del día en ${need} días distintos`; }
  else if (r.k === 'menu') { const i = ctx.menuAt(r.id); need = 3; have = i < 0 ? 0 : [0, 1, 2].filter(k => (ctx.lst[i * 3 + k] || 0) > 0).length; label = `Gana los 3 niveles de ${ctx.menuName(r.id)}`; }
  else if (r.k === 'all') { need = ctx.levels; have = won; label = 'Gana todas las recetas'; }
  else if (r.k === 'allgold') { need = ctx.levels; have = vals.filter(v => v >= 3).length; label = 'Saca oro en todos los niveles'; }
  return { ok: have >= need, have: Math.min(have, need), need, label };
}
