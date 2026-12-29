// Il riassunto di una gara sul pianeta Formula: le posizioni giro per giro, le soste e dove si è perso tempo. Qui i conti (puri) e il disegno.
import { FACES } from './volti.js';

const sec = (t, n = 1) => t.toFixed(n).replace('.', ',');
/**
 * Dai dati della gara finita: { giri, linee: [{ slot, name, char, human, posti: [griglia, giro 1, …], soste: [giri], fine }], gialle }.
 * Un giro non finito resta senza posto. L'ultimo punto è quello della classifica, penalità comprese.
 */
export function storia(race, line) {
  const giri = race.laps, linee = race.karts.map((k) => ({ slot: k.slot, name: k.name, char: k.char, human: k.human, posti: [k.slot + 1], soste: [...(k.fermate ?? [])], fine: line.indexOf(k) + 1 }));
  for (let g = 0; g < giri; g++) for (const l of linee) { const at = (race.storia?.[g] ?? []).indexOf(l.slot); l.posti.push(at < 0 ? null : at + 1); }
  for (const l of linee) if (l.posti[giri] !== null) l.posti[giri] = l.fine;
  return { giri, linee, gialle: (race.gialle ?? []).map((x) => ({ ...x })) };
}
/** Dove `k` ha lasciato (o guadagnato) tempo rispetto a `o`: [{ che, t }] dal più grande, in secondi; positivo = perso. I box e l'erba si contano a parte, così il settore dice solo il passo. */
export function perso(k, o) {
  if (!k || !o || !k.somme || !o.somme) return []; const passo = (q, j) => q.somme[j] - q.persi.sett[j];
  return [...[0, 1, 2].map((j) => ({ che: `Settore ${j + 1}`, t: passo(k, j) - passo(o, j) })), { che: 'Box', t: k.persi.box - o.persi.box }, { che: 'Fuori pista', t: k.persi.erba - o.persi.erba }, { che: 'Penalità', t: k.pen - o.pen }].filter((r) => Math.abs(r.t) >= 0.1).sort((a, b) => Math.abs(b.t) - Math.abs(a.t));
}
/** Con chi confrontarsi: chi ha vinto, o il secondo per chi ha vinto. Solo chi ha finito la gara. */
export function confronto(race, line, k) { const arrivati = line.filter((q) => q.done !== null); return k.done === null ? null : arrivati[0] === k ? arrivati[1] ?? null : arrivati[0] ?? null; }

const W = 1000, H = 420, PAD = { l: 46, r: 190, t: 18, b: 40 };
/** Il grafico delle posizioni. Le persone sono in primo piano; chi guida il computer resta sottile. */
export function grafico({ giri, linee, gialle }, shade) {
  const n = linee.length, X = (g) => PAD.l + (g / giri) * (W - PAD.l - PAD.r), Y = (p) => PAD.t + ((p - 1) / Math.max(1, n - 1)) * (H - PAD.t - PAD.b), out = [];
  for (const g of gialle) out.push(`<rect class="gialla" x="${X(Math.max(0, g.da - 1))}" y="${PAD.t - 12}" width="${X(Math.min(giri, g.a)) - X(Math.max(0, g.da - 1))}" height="${H - PAD.t - PAD.b + 24}" rx="8"/>`);
  for (let g = 0; g <= giri; g++) out.push(`<path class="tacca" d="M${X(g)} ${PAD.t - 10}V${H - PAD.b + 10}"/><text class="giro" x="${X(g)}" y="${H - 8}">${g ? g : 'Via'}</text>`);
  for (let p = 1; p <= n; p++) if (n <= 10 || p === 1 || p === n || p % 2 === 1) out.push(`<text class="posto" x="${PAD.l - 20}" y="${Y(p) + 6}">${p}</text>`);
  const visti = new Set(); // due persone della stessa scuderia hanno lo stesso colore: la seconda ha un filo bianco in mezzo
  for (const l of [...linee].sort((a, b) => Number(a.human) - Number(b.human))) {
    const c = shade(l.char).color, gemella = l.human && visti.has(c), pts = l.posti.map((p, g) => (p === null ? null : [X(g), Y(p)])).filter(Boolean); if (l.human) visti.add(c); if (!pts.length) continue;
    const d = pts.map(([x, y], i) => { if (!i) return `M${x} ${y}`; const [a, b] = pts[i - 1], m = (a + x) / 2; return `C${m} ${b} ${m} ${y} ${x} ${y}`; }).join(''), [ex, ey] = pts.at(-1), esc = l.name.replace(/[&<>"]/g, (q) => `&#${q.charCodeAt(0)};`);
    out.push(`<g class="${l.human ? 'io' : 'cpu'}" style="--c:${c}"><path class="orlo" d="${d}"/><path class="filo" pathLength="1" d="${d}"/>${gemella ? `<path class="filo bianco" pathLength="1" d="${d}"/>` : ''}${l.soste.map((g) => { const i = Math.min(g, l.posti.length - 1), p = l.posti[i] ?? l.posti[i - 1]; return p ? `<g class="sosta" transform="translate(${X(i)} ${Y(p)})"><circle r="${l.human ? 13 : 9}"/><text y="${l.human ? 5 : 4}">B</text></g>` : ''; }).join('')}<circle class="fine" cx="${ex}" cy="${ey}" r="${l.human ? 9 : 5}"/>${ex >= X(giri) - 1 ? `<text class="nome" x="${ex + 18}" y="${ey + 6}">${esc}</text>` : ''}</g>`);
  }
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Posizioni giro per giro">${out.join('')}</svg>`;
}
/** Le schede sotto al grafico: per ogni persona dove ha perso o guadagnato tempo. */
export function schedine(race, line, shade, most = 4) {
  return line.filter((k) => k.human).slice(0, most).map((k) => {
    const o = confronto(race, line, k), rows = perso(k, o).slice(0, 3), li = document.createElement('li'), top = Math.max(1, ...rows.map((r) => Math.abs(r.t))); li.style.setProperty('--c', shade(k.char).color);
    li.innerHTML = `${FACES[k.char]}<div><b></b><small></small>${rows.map((r) => `<p class="${r.t > 0 ? 'giu' : 'su'}"><span>${r.che}</span><i style="--f:${Math.abs(r.t) / top}"></i><em>${r.t > 0 ? '+' : '−'}${sec(Math.abs(r.t))} s</em></p>`).join('')}</div>`;
    li.querySelector('b').textContent = k.name; li.querySelector('small').textContent = !o ? 'Gara non finita' : rows.length ? `Contro ${o.name}` : `Alla pari con ${o.name}`; return li;
  });
}
