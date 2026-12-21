// Fondo ilustrado: ramada, banderines (o guirnaldas de Pascua), copihues y estrellas.
const ri = n => Math.floor(Math.random() * n);
export function buildDecor(season) {
  const $ = id => document.getElementById(id);
  let s = ''; for (let i = 0; i < 60; i++) s += `<circle cx="${ri(1200)}" cy="${ri(330)}" r="${(1 + Math.random() * 1.8).toFixed(1)}" fill="#fff"/>`; $('stars').innerHTML = s;
  s = ''; for (let x = -20; x < 1240; x += 26) s += `<circle cx="${x}" cy="${6 + ri(18)}" r="${26 + ri(16)}" style="fill:var(--leaf2)"/>`;
  for (let x = -10; x < 1240; x += 30) s += `<circle cx="${x}" cy="${ri(14)}" r="${20 + ri(14)}" style="fill:var(--leaf)"/>`;
  s += '<rect y="28" width="1200" height="10" style="fill:var(--wood)"/>'; $('ram').innerHTML = s;
  s = ''; const cols = season.pen, lines = season.extra ? [[70, 60], [150, 80], [235, 60]] : [[70, 60], [150, 80]];
  lines.forEach(([y0, sag], k) => {
    let d = `M0 ${y0}`; for (let u = 0; u <= 1.001; u += .05) d += ` L${u * 1200} ${y0 + sag * 4 * u * (1 - u)}`;
    s += `<path d="${d}" fill="none" stroke="#3a2616" stroke-width="2"/>`;
    let n = 0;
    for (let u = .02; u < .99; u += .042) {
      const x = u * 1200, y = y0 + sag * 4 * u * (1 - u), dl = (-(n * .23 + k)).toFixed(2);
      if (n % 5 === 2 && season.flags) s += `<g class="pn" style="animation-delay:${dl}s"><rect x="${x - 17}" y="${y}" width="34" height="11" fill="#fff"/><rect x="${x - 17}" y="${y + 11}" width="34" height="11" fill="#d52b1e"/><rect x="${x - 17}" y="${y}" width="11" height="11" fill="#0039a6"/><circle cx="${x - 11.5}" cy="${y + 5.5}" r="2.6" fill="#fff"/><rect x="${x - 17}" y="${y}" width="34" height="22" fill="url(#pnsh)"/></g>`;
      else if (n % 5 === 2) s += `<g class="pn" style="animation-delay:${dl}s"><path d="M${x} ${y}l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#e8b53a" stroke="#9c7714"/></g>`;
      else s += `<path class="pn" style="animation-delay:${dl}s" d="M${x - 13} ${y}L${x + 13} ${y}L${x} ${y + 30}Z" fill="${cols[n % 3]}"/><path class="pn" style="animation-delay:${dl}s" d="M${x} ${y}L${x + 13} ${y}L${x} ${y + 30}Z" fill="rgba(0,0,0,.14)"/>`;
      s += `<circle cx="${x + 25}" cy="${y + 6}" r="5" style="fill:var(--bulb)"/>`; n++;
    }
  });
  $('str').innerHTML = s;
  s = '';
  [[60, 1], [1140, -1]].forEach(([x0, dir]) => {
    s += `<path d="M${x0} 30 Q${x0 + dir * 40} 200 ${x0 + dir * 10} 360 Q${x0 - dir * 20} 480 ${x0 + dir * 30} 600" fill="none" stroke="#3f5a1c" stroke-width="4"/>`;
    [[120, 26], [230, 16], [330, 22], [450, 12], [540, 20]].forEach(([y, o], i) => {
      const x = x0 + dir * o;
      s += `<g class="cp" style="animation-delay:-${i * .7}s"><ellipse cx="${x - dir * 10}" cy="${y - 6}" rx="9" ry="4" fill="#4f6b2a"/><path d="M${x} ${y}C${x - 9} ${y + 6} ${x - 11} ${y + 26} ${x - 14} ${y + 36}L${x + 14} ${y + 36}C${x + 11} ${y + 26} ${x + 9} ${y + 6} ${x} ${y}Z" fill="#c4122f"/><path d="M${x + 2} ${y + 2}C${x + 8} ${y + 10} ${x + 10} ${y + 26} ${x + 13} ${y + 35}L${x + 4} ${y + 35}C${x + 4} ${y + 24} ${x + 3} ${y + 12} ${x + 2} ${y + 2}Z" fill="rgba(0,0,0,.18)"/><path d="M${x} ${y + 4}C${x - 3} ${y + 14} ${x - 4} ${y + 26} ${x - 5} ${y + 35}" stroke="#ff6b7d" stroke-width="2.5" fill="none"/></g>`;
    });
  });
  $('cop').innerHTML = s;
}
