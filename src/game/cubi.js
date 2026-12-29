// Come si mettono i cubi oggetto su una pista: file, punte, code, onde e anelli invece delle solite righe.

/** Ogni forma dice dove stanno i cubi: [metri in avanti, metri di lato]. `n` quanti, `a` quanto larga. */
const FORME = {
  fila: (n, a = 4) => Array.from({ length: n }, (_, i) => [0, (i - (n - 1) / 2) * a]),
  punta: (n, a = 3.4) => Array.from({ length: n }, (_, i) => { const k = i - (n - 1) / 2; return [-Math.abs(k) * 3.6, k * a]; }),
  coda: (n) => Array.from({ length: n }, (_, i) => [i * 7, 0]),
  onda: (n, a = 6) => Array.from({ length: n }, (_, i) => [i * 6, a * Math.sin(i * 0.9)]),
  scala: (n, a = 3.2) => Array.from({ length: n }, (_, i) => [i * 5, (i - (n - 1) / 2) * a]),
  anello: (n, a = 6) => Array.from({ length: n }, (_, i) => { const t = i / n * Math.PI * 2; return [Math.cos(t) * a, Math.sin(t) * a]; }),
};
/** `list` = [metri dal via, forma, quanti, { a: larghezza, lat: di lato, y: sospesi in aria, cut: numero della scorciatoia }]. Con `cut` i metri si contano da dove comincia. */
export function layBoxes(track, list) {
  const out = []; for (const [at, forma, n, { a, lat = 0, y = 0, cut = null } = {}] of list) for (const [ahead, side] of FORME[forma](n, a)) {
    const c = cut === null ? null : track.cuts[cut], s = at + ahead, l = lat + side;
    if (c) { const p = c.at(s); out.push({ x: p.x - p.fz * l, z: p.z + p.fx * l, d: c.d0 + (c.d1 - c.d0) * s / c.len, lat: l, y, off: 0 }); continue; }
    const d = (s + track.length) % track.length, room = track.roomAt(d).half - 1.6, q = Math.max(-room, Math.min(room, l)), p = track.at(d, q); out.push({ x: p.x, z: p.z, d, lat: q, y, off: 0 });
  }
  return out;
}
