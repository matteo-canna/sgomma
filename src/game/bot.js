// Come guida il computer: tre livelli di bravura e quattro caratteri.
/** `skill`: velocità di punta; `wait`: calma nell'usare gli oggetti; `cut`: voglia di scorciatoie; `wit`: come spende il boost elettrico; `leash`: quanto aspetta o insegue le persone; `passo`: la velocità sul pianeta Formula, dove non aspetta e non insegue nessuno. */
export const LEVELS = [
  { id: 'facile', skill: [0.85, 0.035], wait: 1.7, cut: 0.4, wit: 0, leash: [0.74, 1.01], passo: [0.86, 0.04] },
  { id: 'normale', skill: [0.92, 0.045], wait: 1, cut: 1, wit: 0.5, leash: [0.84, 1.05], passo: [0.92, 0.035] },
  { id: 'tosto', skill: [0.968, 0.03], wait: 0.6, cut: 1.5, wit: 1, leash: [0.93, 1.08], passo: [0.965, 0.03] },
];
/** Il carattere va col pilota: chi gioca impara a riconoscerlo. */
export const NATURE = { volpe: 'furbo', gatto: 'furbo', camaleonte: 'furbo', unicorno: 'furbo', orso: 'grintoso', leone: 'grintoso', elefante: 'grintoso', squalo: 'grintoso', pinguino: 'prudente', panda: 'prudente', gufo: 'prudente', mucca: 'prudente', rana: 'pasticcione', maiale: 'pasticcione', coniglio: 'pasticcione', scimmia: 'pasticcione' };

/** Il carattere costa o rende qualcosa: qui si rimette in pari, solo per il computer. */
export const EDGE = { furbo: 0.999, grintoso: 0.9985, prudente: 1.004, pasticcione: 1.0015 };
/** Dove mettersi in strada secondo il carattere. `near(k)`: gli avversari vicini { o, g, side } con g metri davanti (+) o dietro (-). */
export function mood(race, k, lat, near) {
  const kind = NATURE[k.char], t = race.time;
  if (kind === 'pasticcione') return lat + Math.sin(t * 0.8 + k.slot * 2.1) * 1.9;
  if (t < 3.5) return lat;
  if (kind === 'prudente') { for (const { g, side } of near) if (g > -5 && g < 13 && Math.abs(side) < 3.6) lat -= (Math.sign(side) || 1) * 2.6; return lat; }
  if (kind === 'grintoso' && !race.pure) { // ogni tanto punta chi ha di fianco e gli dà una sportellata
    if (k.ram > 0) { k.ram -= 1 / 60; const prey = near.find((x) => x.o.slot === k.ramAt); if (prey && Math.abs(prey.g) < 7) return prey.o.lat; k.ram = 0; }
    k.calmFor = Math.max(0, (k.calmFor ?? 2) - 1 / 60);
    if (!k.calmFor) { const prey = near.find(({ g, side }) => Math.abs(g) < 4 && Math.abs(side) > 2.4 && Math.abs(side) < 7); if (prey) { k.ram = 0.9; k.ramAt = prey.o.slot; k.calmFor = 5 + race.rng() * 4; } }
  }
  return lat;
}
/** Il pasticcione non vede un pericolo su tre; gli altri li schivano tutti. */
export const sees = (k, id) => NATURE[k.char] !== 'pasticcione' || (k.slot * 7 + Math.floor(id)) % 3 !== 0;
/** Furbi e prudenti riconoscono il Pacco Finto; gli altri ci cascano. */
export const wary = (k) => ['furbo', 'prudente'].includes(NATURE[k.char]);
/** L'oggetto si usa adesso? null = non cambia nulla rispetto al solito. `danger`: metri dal razzo in arrivo. */
export function patience(race, k, danger) {
  const kind = NATURE[k.char], old = k.aiItem;
  if (k.item === 'scudo' && (kind === 'prudente' || kind === 'furbo')) return danger < 22 || old < -9;
  if (k.item === 'razzo' && kind === 'furbo') return k.place > 1 || old < -9;
  // Ciò che si lascia per terra serve solo se qualcuno insegue.
  if (k.item === 'bomba' || (kind === 'furbo' && ['banana', 'pacco'].includes(k.item))) return race.karts.some((o) => o !== k && o.done === null && k.dist - o.dist > 4 && k.dist - o.dist < (k.item === 'bomba' ? 45 : 26)) || old < (k.item === 'bomba' ? -5 : -9);
  return null;
}
export const greed = (k) => ({ furbo: 1.7, prudente: 0.4 }[NATURE[k.char]] ?? 1);
