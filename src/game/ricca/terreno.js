// Il terreno delle piste con i saliscendi: segue la strada da vicino, poi diventa colline; sotto i ponti scava una gola con il fiume.
import * as THREE from 'three';

const S = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); }, mix = (a, b, t) => a + (b - a) * t;
const GORGE = 24, DROP = 1.3, FLAT = -0.03; // metri: larghezza delle sponde, quanto il terreno passa sotto la strada; quota della pianura lontana
/** La scarpata oltre la barriera: [metri dal bordo, quota]. L'ultimo pezzo si infila nel terreno. */
export const BANK = [[0, 0.005], [6, -1.8], [10, -6]];
const bankAt = (q) => { for (let i = 1; i < BANK.length; i++) if (q <= BANK[i][0]) { const [a, y0] = BANK[i - 1], [b, y1] = BANK[i]; return y0 + ((y1 - y0) * (q - a)) / (b - a); } return BANK.at(-1)[1]; };

/** Il fiume: esce dal laghetto dentro il circuito, passa sotto il ponte e se ne va serpeggiando. Restituisce quanti metri mancano alla riva (negativo = in acqua). */
function riverOf(track) {
  const b = track.bridges.find((q) => q.lake); if (!b) return null;
  const [lx, lz, lr] = b.lake, m = track.at((b.d0 + b.d1) / 2), far = Math.hypot(m.x - lx, m.z - lz), ux = (m.x - lx) / far, uz = (m.z - lz) / far;
  return { level: m.y - b.deep, shore(x, z) {
    const dx = x - lx, dz = z - lz, u = dx * ux + dz * uz, out = Math.max(0, u - far - 34), v = -dx * uz + dz * ux - Math.sin(out * 0.024) * Math.min(1, out / 60) * 26;
    return Math.min(Math.hypot(dx, dz) - lr, u > 0 ? Math.abs(v) - 9 - Math.min(5, out * 0.05) : 1e9);
  } };
}

/** `grid` = la griglia delle distanze dalla pista (survey), `noise` = rumore morbido fra 0 e 1, `calm` = posti da tenere in piano. */
export function* makeTerrain(track, grid, noise, { cx, cz, span, calm = [], lake = null, real = null, ramp = 38, steep = [1.42, 0.72, 1.05] }) {
  const n = grid.n, wall = track.wall, river = riverOf(track), H = new Float32Array(n * n), wet = river ? new Float32Array(n * n) : null, every = 9;
  const onBridge = (d) => track.bridges.some((b) => { const q = ((d % track.length) + track.length) % track.length; return q > b.d0 && q < b.d1; });
  const far = (x, z) => (lake && real.shore(x, z) > 4 && Math.max(Math.abs(x - cx), Math.abs(z - cz)) < span / 2 + 1 ? FLAT : real.ridge(x, z) - 1.5);
  const over = track.bridges.filter((b) => b.over).map((b) => track.at((b.d0 + b.d1) / 2)), calmAt = (x, z) => over.reduce((m, p) => Math.min(m, S((Math.hypot(x - p.x, z - p.z) - 50) / 70)), 1); // attorno al sovrappasso il terreno segue solo la strada
  for (let j = 0; j < n; j++) {
    if (j % 8 === 7) yield;
    for (let i = 0; i < n; i++) {
      const x = cx + grid.at(i), z = cz + grid.at(j), k = j * n + i, d = grid.d[k], idx = track.locate(x, z, grid.who[k], 4);
      // Vicino comanda il pezzo di strada lì accanto; più in là la media di tutti quelli intorno, così fra due tratti a quote diverse non nascono gradini.
      let y = track.over(idx, x, z); let cap = Infinity; // un altro tratto più basso lì vicino: il terreno gli resta sotto
      if (d > wall + 1) { let a = 0, w = 0; for (let q = 0; q < track.N; q += every) { if (real && track.bridges.some((b) => b.over && q * track.step > b.d0 - 14 && q * track.step < b.d1 + 14)) continue; const e = 1 / ((x - track.x[q]) ** 2 + (z - track.z[q]) ** 2 + 60) ** 2; a += e * track.hy[q]; w += e; if (real) { const far = Math.abs(q - idx), o = Math.min(far, track.N - far) * track.step; const off = Math.hypot(x - track.x[q], z - track.z[q]); if (o > 70 && off < wall + 22) cap = Math.min(cap, track.hy[q] - 1.7 + Math.max(0, off - wall - 13) * 0.35); } } y = mix(y, a / w, S((d - wall - 1) / 15)); }
      y -= DROP * (1 - S((d - wall - 1) / 11));
      const wild = 17 * (noise(x * 0.013, z * 0.013) - 0.3) + 5 * (noise(x * 0.045 + 9, z * 0.045) - 0.5); y = real ? y + real.rise(x, z) * S((d - wall - 3) / ramp) * calmAt(x, z) : mix(y, wild, S((d - wall - 12) / 70));
      for (const c of calm) y = mix(FLAT, y, S((Math.hypot(x - c.x, z - c.z) - c.r) / 30));
      if (river) { const s = river.shore(x, z) + (noise(x * 0.09, z * 0.09) - 0.5) * 4; wet[k] = Math.min(-s / 12, (span * 0.47 - Math.max(Math.abs(x - cx), Math.abs(z - cz))) / 20); y = mix(river.level, y, S((s - 1.5) / GORGE)); }
      if (real && d <= wall + 1) for (let q = 0; q < track.N; q += every) { const o = Math.abs(q - idx), off = Math.hypot(x - track.x[q], z - track.z[q]); if (off < wall + 22 && Math.min(o, track.N - o) * track.step > 70 && !track.bridges.some((b) => b.over)) cap = Math.min(cap, track.hy[q] - 1.7 + Math.max(0, off - wall - 13) * 0.35); }
      if (real && d < wall + 9.5) cap = Math.min(cap, track.over(idx, x, z) - 0.7 + 1.5 * S((d - wall - 3) / 6)); if (cap < y) y = cap;
      // Mare, laghi, lava: dove c'è acqua il terreno è piatto, alla quota più bassa; la riva scende da sola.
      if (lake) y = mix(y, FLAT, S((lake[k] + 0.75) / 0.72) * S((d - wall - 2) / 12));
      // Sotto le scorciatoie si resta un po' più giù: il sentiero ci passa sopra con le sue sponde.
      const c = track.trail(x, z, d, 15); if (c) y = mix(y, Math.min(y, c.y - DROP), c.w);
      H[k] = mix(real ? far(x, z) : FLAT, y, S((span * 0.5 - Math.max(Math.abs(x - cx), Math.abs(z - cz))) / 45));
    }
  }
  // La quota si legge dagli stessi punti della maglia che si disegna: così ciò che sta per terra non galleggia e non affonda.
  const skip = 2, c2 = Math.floor((n - 1) / skip), raw = (x, z) => { const u = ((x - cx) / span + 0.5) * (n - 1) / skip, v = ((z - cz) / span + 0.5) * (n - 1) / skip, i = Math.min(c2 - 1, Math.max(0, Math.floor(u))), j = Math.min(c2 - 1, Math.max(0, Math.floor(v))), e = Math.min(1, Math.max(0, u - i)), o = Math.min(1, Math.max(0, v - j)), q = (a, b) => H[b * skip * n + a * skip]; return mix(mix(q(i, j), q(i + 1, j), e), mix(q(i, j + 1), q(i + 1, j + 1), e), o); }, who = (x, z) => { const u = Math.min(n - 1, Math.max(0, Math.round(((x - cx) / span + 0.5) * (n - 1)))), v = Math.min(n - 1, Math.max(0, Math.round(((z - cz) / span + 0.5) * (n - 1)))); return track.locate(x, z, grid.who[v * n + u], 6); };
  /** Quota di ciò che sta per terra in (x, z): la strada dentro le barriere, la scarpata appena fuori, poi il terreno. */
  const ground = (x, z) => {
    if (Math.max(Math.abs(x - cx), Math.abs(z - cz)) > span / 2) return FLAT;
    const d = grid.dist(x, z); if (d > wall + 12) return raw(x, z);
    const i = who(x, z), lat = Math.abs((x - track.x[i]) * -track.tz[i] + (z - track.z[i]) * track.tx[i]), road = track.over(i, x, z); if (lat <= wall + 1.05 || (track.trail(x, z, lat)?.w ?? 0) > 0.6) return road;
    return onBridge(i * track.step) ? raw(x, z) : Math.max(raw(x, z), road + bankAt(lat - wall - 1));
  };
  yield;
  // Una maglia sola: fitta intorno alla pista (un punto ogni `skip`), larghissima fuori, fino all'orizzonte.
  const line = real ? [1300, 1120, 980, 900, 840, 780, 725, 675, 630, 590, 555, 525].filter((v) => v > span / 2 + 14).flatMap((v) => [-v, v]) : [-1300, -820, -560]; for (let i = 0; i < n - 1; i += skip) line.push(grid.at(i)); line.push(grid.at(n - 1), ...(real ? [] : [560, 820, 1300])); line.sort((a, b) => a - b);
  const m = line.length, pos = new Float32Array(m * m * 3), uv = new Float32Array(m * m * 2), tone = new Float32Array(m * m * 3).fill(1), ix = [], reach = span / 2 + 0.01, at = (i, j) => (Math.abs(line[i]) <= reach && Math.abs(line[j]) <= reach ? raw(cx + line[i], cz + line[j]) : real ? far(cx + line[i], cz + line[j]) * (Math.hypot(line[i], line[j]) > 1180 ? 0.4 : 1) : FLAT);
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const k = j * m + i; pos.set([cx + line[i], at(i, j), cz + line[j]], k * 3); uv.set([line[i] / 1800, -line[j] / 1800], k * 2); if (i < m - 1 && j < m - 1) { if ((i + j) % 2) ix.push(k, k + m, k + 1, k + 1, k + m, k + m + 1); else ix.push(k, k + m, k + m + 1, k, k + m + 1, k + 1); } }
  yield;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(tone, 3)); g.setIndex(ix); g.computeVertexNormals();
  // Dove è ripido affiora la terra.
  const up = g.attributes.normal; for (let k = 0; k < m * m; k++) { const t = S((0.93 - up.getY(k)) / 0.16); tone.set(steep.map((v) => mix(1, v, t)), k * 3); }
  return { ground, raw, wet, geometry: g, onBridge, level: river?.level ?? 0 };
}
