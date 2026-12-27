// La pista: una curva chiusa campionata a passi di circa un metro.
// Convenzione: avanti = (sin h, cos h); destra = (-cos h, sin h).

import { TRACKS } from './tracks.js';

export const HALF = 9;        // mezza larghezza dell'asfalto, se la pista non dice la sua
export const WALL = HALF + 7; // barriera, oltre il bordo d'erba
const LEAN = 0.2;             // quanto si può inclinare al massimo una curva: 20 cm per ogni metro di lato
export const CUT = { lat: 9, half: 3.7, clean: 2.4, padWide: 1.5 }; // scorciatoie: da dove partono, mezza larghezza, fascia centrale dove si corre a piena velocità, quanto è larga da ogni lato la striscia turbo


export function makeTrack(def = TRACKS[0]) {
  const { points } = def, n = points.length, raw = [];
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((k) => points[(i + k + n) % n]);
    for (let j = 0; j < 60; j++) {
      const t = j / 60, t2 = t * t, t3 = t2 * t;
      raw.push([0, 1].map((a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t3)));
    }
  }
  // Ammorbidisce le curve più strette, così la barriera interna non si accavalla.
  for (let pass = 0; pass < 3; pass++) {
    const src = raw.map((p) => [...p]), M = raw.length, W = 26;
    for (let i = 0; i < M; i++) {
      let sx = 0, sz = 0;
      for (let k = -W; k <= W; k++) { const q = src[(i + k + M) % M]; sx += q[0]; sz += q[1]; }
      raw[i] = [sx / (2 * W + 1), sz / (2 * W + 1)];
    }
  }
  const cum = [0];
  for (let i = 0; i < raw.length; i++) {
    const a = raw[i], b = raw[(i + 1) % raw.length];
    cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const length = cum.at(-1), N = Math.round(length), step = length / N;
  const x = new Float64Array(N), z = new Float64Array(N), tx = new Float64Array(N), tz = new Float64Array(N), curv = new Float64Array(N);
  for (let i = 0, k = 0; i < N; i++) {
    const d = i * step;
    while (cum[k + 1] < d) k++;
    const f = (d - cum[k]) / (cum[k + 1] - cum[k]), a = raw[k], b = raw[(k + 1) % raw.length];
    x[i] = a[0] + (b[0] - a[0]) * f; z[i] = a[1] + (b[1] - a[1]) * f;
  }
  for (let i = 0; i < N; i++) {
    const a = (i - 2 + N) % N, b = (i + 2) % N, dx = x[b] - x[a], dz = z[b] - z[a], l = Math.hypot(dx, dz);
    tx[i] = dx / l; tz[i] = dz / l;
  }
  for (let i = 0; i < N; i++) {
    const a = (i - 3 + N) % N, b = (i + 3) % N;
    // positiva quando la pista gira a destra
    curv[i] = -(tz[a] * tx[b] - tx[a] * tz[b]) / (6 * step);
  }

  // Saliscendi: `hills` = [frazione di giro, altezza], raccordati morbidi. `bank`: quanto si inclinano le curve. Senza, la pista è piatta.
  const hy = new Float64Array(N), tilt = new Float64Array(N), rise = new Float64Array(N), twist = new Float64Array(N), half = def.half ?? HALF, wall = def.wall ?? half + 7;
  const soften = (a, W, times = 2) => { for (let t = 0; t < times; t++) { const b = a.slice(); for (let i = 0; i < N; i++) { let s = 0; for (let k = -W; k <= W; k++) s += b[(i + k + N) % N]; a[i] = s / (2 * W + 1); } } };
  if (def.hills) {
    const H = def.hills, last = H.length - 1; for (let i = 0; i < N; i++) { const f = i / N; let k = last; while (k >= 0 && H[k][0] > f) k--; const [fa, a] = k < 0 ? [H[last][0] - 1, H[last][1]] : H[k], [fb, b] = k === last ? [H[0][0] + 1, H[0][1]] : H[k + 1], t = (f - fa) / (fb - fa); hy[i] = a + (b - a) * t * t * (3 - 2 * t); const d = i * step, away = Math.max(0, Math.min(1, (d < length / 2 ? d - 120 : length - 62 - d) / 40)); /* davanti alle tribune si resta in piano */ tilt[i] = away * Math.max(-LEAN, Math.min(LEAN, -Math.sign(curv[i]) * Math.max(0, Math.abs(curv[i]) - 0.003) * (def.bank ?? 0))); }
    soften(hy, 12); soften(tilt, 14); for (let i = 0; i < N; i++) { const a = (i + 1) % N, b = (i - 1 + N) % N; rise[i] = (hy[a] - hy[b]) / (2 * step); twist[i] = (tilt[a] - tilt[b]) / (2 * step); }
  }

  const track = { N, step, length, x, z, tx, tz, curv, hy, tilt, rise, flat: !def.hills, half, wall, wide: half / HALF, pace: def.pace ?? 1, id: def.id, base: def.base ?? def.id, name: def.name, theme: def.theme, grip: def.grip, gravity: def.gravity ?? 1, mover: def.mover, night: !!def.night };
  for (const k of ['pads', 'ramps', 'movers']) track[k] = def[k].map((o) => ({ ...o, d: o.f * length }));

  const side = (lat) => Math.max(-wall - 1, Math.min(wall + 1, lat)); // oltre la barriera il terreno resta alla quota del bordo
  /** Ponti: tratti dove sotto la strada c'è il vuoto. */
  track.bridges = (def.bridges ?? []).map((b) => ({ ...b, d0: b.from * length, d1: b.to * length }));
  /** Posizione a distanza `d` lungo la pista e `lat` metri a destra del centro; `y` è la quota della strada lì. */
  track.at = (d, lat = 0) => {
    const u = (((d / step) % N) + N) % N, i = Math.floor(u) % N, j = (i + 1) % N, f = u - Math.floor(u);
    const hx = tx[i] + (tx[j] - tx[i]) * f, hz = tz[i] + (tz[j] - tz[i]) * f;
    return { x: x[i] + (x[j] - x[i]) * f - hz * lat, z: z[i] + (z[j] - z[i]) * f + hx * lat, h: Math.atan2(hx, hz), y: hy[i] + (hy[j] - hy[i]) * f + (tilt[i] + (tilt[j] - tilt[i]) * f) * side(lat) };
  };
  /** Quota della strada in (px, pz), sapendo che il campione più vicino è `i`. */
  track.over = (i, px, pz) => { const dx = px - x[i], dz = pz - z[i]; return hy[i] + (dx * tx[i] + dz * tz[i]) * rise[i] + side(dx * -tz[i] + dz * tx[i]) * (tilt[i] + (dx * tx[i] + dz * tz[i]) * twist[i]); };
  /** Come si inclina qualcosa che guarda nel verso `h` sopra il campione `i`: [beccheggio, rollio]. */
  track.lean = (i, h) => { const a = h - Math.atan2(tx[i], tz[i]), c = Math.cos(a), s = Math.sin(a); return [-Math.atan(rise[i] * c - tilt[i] * s), Math.atan(-rise[i] * s - tilt[i] * c)]; };
  /** Il campione più vicino in tutta la pista. */
  track.find = (px, pz) => { let best = 0, bd = Infinity; for (let i = 0; i < N; i += 4) { const d = (px - x[i]) ** 2 + (pz - z[i]) ** 2; if (d < bd) { bd = d; best = i; } } return track.locate(px, pz, best, 5); };

  /** Scorciatoie: un corridoio dritto da un bordo interno all'altro. `len` è più corta di `d1 - d0`: lì sta il guadagno. */
  track.cuts = (def.cuts ?? []).map(({ from, to, side, pads = [0.34] }) => { const d0 = from * length, d1 = to * length, p = track.at(d0, side * CUT.lat), q = track.at(d1, side * CUT.lat), len = Math.hypot(q.x - p.x, q.z - p.z), fx = (q.x - p.x) / len, fz = (q.z - p.z) / len; return { d0, d1, side, pads, x: p.x, z: p.z, fx, fz, len, h: Math.atan2(fx, fz) }; });
  /** Dove si è rispetto a una scorciatoia: [metri percorsi, metri dal centro]. */
  track.along = (c, x, z) => [(x - c.x) * c.fx + (z - c.z) * c.fz, (x - c.x) * -c.fz + (z - c.z) * c.fx];
  track.inCut = (x, z, more = 0) => track.cuts.some((c) => { const [s, n] = track.along(c, x, z); return s > -7 - more && s < c.len + 7 + more && Math.abs(n) < CUT.half + more; });

  /** Campione più vicino a (px, pz), cercando solo attorno a `from`. */
  track.locate = (px, pz, from, win = 14) => {
    let best = from, bd = Infinity;
    for (let k = -win; k <= win; k++) {
      const i = (from + k + N) % N, d = (px - x[i]) ** 2 + (pz - z[i]) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  };
  track.arena = def.arena ?? null; if (track.arena) { const { W, L } = track.arena; track.inCut = (x, z, more = 0) => Math.abs(x) < W + 8 + more && Math.abs(z) < L + 12 + more; }
  return track;
}
