// La serata: punti che si sommano di gara in gara e voto della prossima pista.
import { POINTS } from './sim.js';

/** Aggiunge una gara. `rows` in ordine d'arrivo: { pid, name, char, done }; senza pid = computer. */
export function addRace(series, rows) {
  rows.forEach((r, i) => {
    r.pts = r.done === null ? 0 : POINTS[i] ?? 0;
    if (!r.pid) return;
    const s = series.get(r.pid) ?? { pts: 0, wins: 0, races: 0 };
    series.set(r.pid, { name: r.name, char: r.char, pts: s.pts + r.pts, wins: s.wins + (i === 0 ? 1 : 0), races: s.races + 1 });
    r.total = s.pts + r.pts;
  });
  return rows;
}
export const ranking = (series) => [...series.entries()].map(([pid, s]) => ({ pid, ...s })).sort((a, b) => b.pts - a.pts || b.wins - a.wins || a.name.localeCompare(b.name));

/** Vince la pista più votata; a pari voti si sorteggia, senza voti si passa alla successiva. */
export function pickTrack(ids, votes, current, rng = Math.random) {
  const n = ids.map((id) => votes.filter((v) => v === id).length), top = Math.max(...n);
  if (!top) return current === null ? ids[0] : ids[(ids.indexOf(current) + 1) % ids.length];
  const tied = ids.filter((_, i) => n[i] === top);
  return tied[Math.floor(rng() * tied.length)];
}
