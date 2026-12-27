// I pianeti: ognuno raccoglie uno stile di mappe, con i suoi piloti e i suoi kart. Per aggiungerne uno basta una voce in contenuti/pianeti.json.
import data from '../contenuti/pianeti.json' with { type: 'json' };
import { GARAGE } from '../garage.js';
import { CHARS } from './characters.js';
import { MOVER_NAMES, trackById } from './tracks.js';

/** `piloti` e `kart` sono id; se un pianeta non li dice, valgono tutti quelli che ci sono. `kart` conta anche quello di serie. */
export const PLANETS = data.map((p) => ({ piloti: CHARS.map((c) => c.id), kart: [null, ...GARAGE.body.map((b) => b.id)], ...p }));
export const planetById = (id) => PLANETS.find((p) => p.id === id);
export const mapsOf = (p) => p.mappe.map((m) => ({ ...trackById(m.id), ...m }));
/** Le caratteristiche di una mappa, prese da com'è fatta davvero. */
export function traits(m) {
  const t = trackById(m.id), ramps = t.ramps.length;
  return [`${String(m.km).replace('.', ',')} km`, ['', 'Facile', 'Media', 'Difficile'][m.difficile], ramps > 1 ? `${ramps} rampe` : 'Una rampa', t.grip < 0.8 && 'Scivolosa', (t.gravity ?? 1) < 1 && 'Poca gravità', t.cuts?.length && 'Scorciatoia', t.bridges && 'Ponte'].filter(Boolean);
}
export const danger = (m) => `Attenti a ${MOVER_NAMES[trackById(m.id).mover]}`;

/** Quante gare può avere un GP su questo pianeta. */
export const lengths = (p) => [4, 8].filter((n) => n < p.mappe.length).concat(p.mappe.length);
/** Le mappe di un GP: tutte diverse, e prima quelle che non si corrono da più tempo. Con tutte, si segue l'ordine del pianeta. */
export function pickMaps(p, n, recent = [], rng = Math.random) {
  const ids = p.mappe.map((m) => m.id); if (n >= ids.length) return ids;
  const age = (id) => recent.lastIndexOf(id), luck = new Map(ids.map((id) => [id, rng()])); // -1 = mai corsa di recente
  return [...ids].sort((a, b) => age(a) - age(b) || luck.get(a) - luck.get(b)).slice(0, n);
}
/** Tocca una mappa: se non c'era va in fondo, se c'era si toglie e le altre scalano. */
export const toggleMap = (p, list, id) => (list.includes(id) ? list.filter((x) => x !== id) : p.mappe.some((m) => m.id === id) ? [...list, id] : list);
/** Il pianeta in testa ai voti. A pari merito decide chi comanda; senza voti non c'è, tranne quando la scelta è una sola. */
export function leading(votes, boss = null, ids = PLANETS.map((p) => p.id)) {
  if (ids.length === 1) return ids[0]; const n = ids.map((id) => votes.filter((v) => v === id).length), top = Math.max(...n); if (!top) return null;
  const tied = ids.filter((_, i) => n[i] === top); return tied.includes(boss) ? boss : tied[0];
}

/** Il disegno del pianeta: mare, terre, e una pista che gli gira attorno. */
export function planetArt({ colori: c }) {
  return `<svg class="planet" viewBox="0 0 120 120" aria-hidden="true"><defs><clipPath id="pg"><circle cx="60" cy="60" r="44"/></clipPath></defs><circle cx="60" cy="60" r="53" fill="${c.cielo}" opacity=".3"/><circle cx="60" cy="60" r="44" fill="${c.mare}"/>
<g clip-path="url(#pg)"><path d="M10 34q18-20 36-14 14 5 8 17-7 12-20 10-9 9-26 3zM66 12q24-2 38 18 8 16-6 18-15 1-19-9-16-4-13-27zM22 74q12-7 23 1 10 9 1 20-6 13-20 8-12-14-4-29zM74 76q14-10 32-4l4 22-28 16q-15-8-13-20 1-9 5-14z" fill="${c.terra}" stroke="${c.ombra}" stroke-width="3"/>
<path d="M8 72Q60 32 112 56" fill="none" stroke="#fff" stroke-width="19"/><path d="M8 72Q60 32 112 56" fill="none" stroke="#e23b34" stroke-width="19" stroke-dasharray="7 7"/><path d="M8 72Q60 32 112 56" fill="none" stroke="${c.strada}" stroke-width="13"/><path d="M8 72Q60 32 112 56" fill="none" stroke="#fff" stroke-width="1.8" stroke-dasharray="6 6"/><circle cx="78" cy="80" r="50" fill="none" stroke="#0b1230" stroke-width="22" opacity=".16" transform="translate(-22 -24)"/></g>
<path d="M30 38q8-13 22-17" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".75"/><circle cx="60" cy="60" r="44" fill="none" stroke="#16181d" stroke-width="5"/></svg>`;
}

/** I passi prima di una partita, e a quale famiglia appartiene ogni modalità. */
export const STEPS = ['scelta', 'pianeti', 'pronti', 'classica'];
export const FAMILIES = { singola: ['gara'], battaglia: ['corona', 'stelle', 'patata', 'calcio'], altre: ['coppie', 'pazza'] };
export const familyOf = (mode) => Object.keys(FAMILIES).find((k) => FAMILIES[k].includes(mode));
