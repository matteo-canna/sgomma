// La pista: una curva chiusa campionata a passi di circa un metro.
// Convenzione: avanti = (sin h, cos h); destra = (-cos h, sin h).

import { TRACKS } from './tracks.js';

export const HALF = 9;        // mezza larghezza dell'asfalto
export const WALL = HALF + 7; // barriera, oltre il bordo d'erba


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

  const track = { N, step, length, x, z, tx, tz, curv, half: HALF, wall: WALL, id: def.id, name: def.name, theme: def.theme, grip: def.grip, mover: def.mover };
  for (const k of ['pads', 'ramps', 'movers']) track[k] = def[k].map((o) => ({ ...o, d: o.f * length }));

  /** Posizione a distanza `d` lungo la pista e `lat` metri a destra del centro. */
  track.at = (d, lat = 0) => {
    const u = (((d / step) % N) + N) % N, i = Math.floor(u) % N, j = (i + 1) % N, f = u - Math.floor(u);
    const hx = tx[i] + (tx[j] - tx[i]) * f, hz = tz[i] + (tz[j] - tz[i]) * f;
    return { x: x[i] + (x[j] - x[i]) * f - hz * lat, z: z[i] + (z[j] - z[i]) * f + hx * lat, h: Math.atan2(hx, hz) };
  };

  /** Campione più vicino a (px, pz), cercando solo attorno a `from`. */
  track.locate = (px, pz, from, win = 14) => {
    let best = from, bd = Infinity;
    for (let k = -win; k <= win; k++) {
      const i = (from + k + N) % N, d = (px - x[i]) ** 2 + (pz - z[i]) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  };
  return track;
}

const drawn = new Map();
/** Disegnino della pista, orientato come la mappa in gara. */
export function trackIcon(def) {
  if (!drawn.has(def.id)) {
    const t = makeTrack(def), xs = [...t.x], zs = [...t.z], a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...zs), d = Math.max(...zs), f = 84 / Math.max(b - a, d - c);
    let p = '';
    for (let i = 0; i < t.N; i += 12) p += `${i ? 'L' : 'M'}${(50 - (t.x[i] - (a + b) / 2) * f).toFixed(1)} ${(50 - (t.z[i] - (c + d) / 2) * f).toFixed(1)}`;
    drawn.set(def.id, `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${p}z" fill="none" stroke="currentColor" stroke-width="9" stroke-linejoin="round"/></svg>`);
  }
  return drawn.get(def.id);
}
