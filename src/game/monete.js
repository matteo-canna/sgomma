// Le monete sulla pista: dove stanno e come si prendono. Quante se ne possono avere e che cosa ci si sblocca sta in shared/monete.js; il disegno in ricca/moneta.js.
import { IN_GARA } from '../../shared/monete.js';

/** File di tre, sparse sul giro. `gap`: metri fra una e l'altra; `TORNA`: secondi prima che ricompaia; `air`: metri liberi da cubi, salti e ostacoli prima e dopo la fila. */
export const TORNA = 4;
const FILE = 8, IN_FILA = 3, GAP = 5, AIR = 11, CORTA = 1400;
/** Da che parte della strada sta ogni fila: 0 in mezzo, 1 sul bordo. Un po' di qua e un po' di là: per prenderle bisogna andarci. */
const LATI = [-0.5, 0.35, -0.15, 0.6, -0.65, 0.1, 0.55, -0.35];

/** Le monete di una pista, sempre le stesse. `boxes` = i cubi già messi: le file stanno negli spazi liberi. In ogni scorciatoia ce n'è una fila in più. */
export function layMonete(track, boxes = []) {
  const L = track.length, out = [], w = (d) => ((d % L) + L) % L, far = (a, b) => { const g = Math.abs(w(a) - w(b)); return Math.min(g, L - g); }, lungo = (IN_FILA - 1) * GAP, n = L < CORTA ? FILE - 2 : FILE;
  const pieni = [...boxes.map((b) => [b.d, 0]), ...[...track.pads, ...track.ramps, ...track.movers].map((o) => [o.d, 5]), ...track.leaps.filter((l) => l.cut === null).flatMap((l) => Array.from({ length: Math.ceil((l.len + 24) / 6) }, (_, i) => [l.d + i * 6, 0]))];
  /** Quanti metri liberi ci sono intorno a una fila che comincia a `d`; sul traguardo non se ne mettono. */
  const libero = (d) => { let m = Math.min(far(d, 0), far(d + lungo, 0)) - 30; for (const [p, more] of pieni) { const q = w(p - d); m = Math.min(m, (q <= lungo ? 0 : Math.min(q - lungo, L - q)) - more); } return m; };
  for (let i = 0; i < n; i++) {
    const at = (i + 0.5) / n * L; let best = at, room = -Infinity;
    for (let q = 0; q <= L / n / 2 - 12 && room < AIR; q += 3) for (const d of q ? [at + q, at - q] : [at]) { const m = libero(d); if (m > room) { room = m; best = d; } if (room >= AIR) break; }
    for (let j = 0; j < IN_FILA; j++) { const d = w(best + j * GAP), lat = LATI[i % LATI.length] * (track.roomAt(d).half - 2.4), p = track.at(d, lat); out.push({ x: p.x, z: p.z, d, lat, off: 0 }); }
  }
  for (const [c, cut] of track.cuts.entries()) { // nelle scorciatoie: nel punto più lontano da strisce, cubi e salti
    const vie = [...cut.pads.map((f) => f * cut.len), ...track.leaps.filter((l) => l.cut === c).flatMap((l) => [l.d, l.d + l.len, l.d + l.len + 18])], cubi = boxes.filter((b) => { const [s, m] = track.along(cut, b.x, b.z); return s > 0 && s < cut.len && Math.abs(m) < cut.half + 2; }).map((b) => track.along(cut, b.x, b.z)[0]);
    let best = cut.len / 2, room = -Infinity; for (let s = 16; s < cut.len - 16 - lungo; s += 3) { const m = Math.min(...[...vie, ...cubi].map((v) => (v < s ? s - v : v > s + lungo ? v - s - lungo : 0)), 40); if (m > room) { room = m; best = s; } }
    for (let j = 0; j < IN_FILA; j++) { const s = best + j * GAP, p = cut.at(s); out.push({ x: p.x, z: p.z, d: w(cut.d0 + (cut.d1 - cut.d0) * s / cut.len), lat: 0, off: 0, cut: c }); }
  }
  return out;
}
/** Dove ci sono: non sul pianeta Formula e sulle moto, dove conta solo la guida, non allo stadio, né in qualifica; e nella Caccia alle Stelle si confonderebbero con le stelle. */
export const conMonete = (race) => !race.pure && !race.track.arena && race.mode !== 'stelle';

/** Un passo di gara. Le prendono solo le persone: i computer ci passano attraverso e non le tolgono a nessuno. `apart` = su un altro piano della strada. */
export function raccogli(race, dt, apart) {
  if (!race.monete.length || race.time <= 0) return; const chi = race.karts.filter((k) => k.human && !k.auto && k.done === null && k.y < 2 && k.monete < IN_GARA);
  for (const m of race.monete) {
    if (m.off > 0) { m.off = Math.max(0, m.off - dt); continue; }
    for (const k of chi) if ((k.x - m.x) ** 2 + (k.z - m.z) ** 2 < 4.8 && !apart(race, k, m)) { m.off = TORNA; k.monete++; race.events.push({ type: 'moneta', slot: k.slot, x: m.x, z: m.z, d: m.d }); break; }
  }
}
