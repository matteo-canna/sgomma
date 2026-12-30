// I pianeti: ognuno raccoglie uno stile di mappe, con i suoi piloti e i suoi kart. Per aggiungerne uno basta una voce in contenuti/pianeti.json.
import data from '../contenuti/pianeti.json' with { type: 'json' };
import CLASSIC from '../contenuti/classiche.json' with { type: 'json' };
import { GARAGE } from '../garage.js';
import { CHARS } from './characters.js';
import { MOVER_NAMES, trackById } from './tracks.js';

/** `piloti` e `kart` sono id; se un pianeta non li dice, valgono tutti quelli che ci sono. `kart` conta anche quello di serie. */
export const PLANETS = data.map((p) => ({ piloti: CHARS.map((c) => c.id), kart: [null, ...GARAGE.body.map((b) => b.id)], ...p }));
/** Quante piste avrà ogni pianeta: quelle che mancano si vedono come « In arrivo ». */
export const MAPS = 3;
export const planetById = (id) => PLANETS.find((p) => p.id === id);
export const mapsOf = (p) => p.mappe.map((m) => ({ ...trackById(m.id), ...m }));
/** Le caratteristiche di una mappa, prese da com'è fatta davvero. */
export function traits(m) {
  const t = trackById(m.id), ramps = t.ramps.length;
  return [`${String(m.km).replace('.', ',')} km`, ['', 'Facile', 'Media', 'Difficile'][m.difficile], ramps > 1 ? `${ramps} rampe` : ramps === 1 && 'Una rampa', t.grip < 0.8 && 'Scivolosa', (t.gravity ?? 1) < 1 && 'Poca gravità', t.cuts?.length && 'Scorciatoia', t.bridges && 'Ponte'].filter(Boolean);
}
export const danger = (m) => { const { mover, pure, moto } = trackById(m.id); return moto ? 'Due ruote: si frena, si piega, e chi esagera cade' : pure ? 'Sola guida: tre settori e il boost' : mover ? `Attenti a ${MOVER_NAMES[mover]}` : 'Nessun ostacolo: solo turbo'; };
export const howMany = (p, one = 'mappa', more = 'mappe') => `${p.mappe.length} ${p.mappe.length === 1 ? one : more}`;
/** Il pianeta di una pista. */
export const homeOf = (id) => PLANETS.find((p) => p.mappe.some((m) => m.id === id));
/** Quanto è lunga e quanto è difficile una pista, che stia su un pianeta o no. */
export const about = (id) => homeOf(id)?.mappe.find((m) => m.id === id) ?? CLASSIC[id];

/** Un GP corre tutte le mappe del pianeta, dalla prima all'ultima. */
export const allMaps = (p) => p.mappe.map((m) => m.id);
/** Toglie o rimette una mappa; l'ordine resta quello del pianeta. */
export const toggleMap = (p, list, id) => allMaps(p).filter((x) => (x === id) !== list.includes(x));
/** Il pianeta in testa ai voti. A pari merito decide chi comanda; senza voti non c'è, tranne quando la scelta è una sola. */
export function leading(votes, boss = null, ids = PLANETS.map((p) => p.id)) {
  if (ids.length === 1) return ids[0]; const n = ids.map((id) => votes.filter((v) => v === id).length), top = Math.max(...n); if (!top) return null;
  const tied = ids.filter((_, i) => n[i] === top); return tied.includes(boss) ? boss : tied[0];
}


/** I passi prima di una partita, e a quale famiglia appartiene ogni modalità. */
export const STEPS = ['ingresso', 'scelta', 'pianeti', 'pronti', 'classica'];
export const FAMILIES = { singola: ['gara'], battaglia: ['corona', 'stelle', 'patata', 'calcio'], altre: ['coppie', 'pazza'] };
export const familyOf = (mode) => Object.keys(FAMILIES).find((k) => FAMILIES[k].includes(mode));
/** Che cosa per ora non si gioca: resta in vista, spento, con « Coming soon ». Per riaccenderlo basta toglierlo da qui. */
export const SOON = ['battaglia', 'cups', 'school'];
export const isSoon = (k) => SOON.includes(k) || SOON.includes(familyOf(k));
