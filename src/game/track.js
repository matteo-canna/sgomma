// La pista: una curva chiusa campionata a passi di circa un metro.
// Convenzione: avanti = (sin h, cos h); destra = (-cos h, sin h).

import { makeLeap } from './salti.js';
import { TRACKS } from './tracks.js';

export const HALF = 9;        // mezza larghezza dell'asfalto, se la pista non dice la sua
export const WALL = HALF + 7; // barriera, oltre il bordo d'erba
const ease = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
const LEAN = 0.2;             // quanto si può inclinare al massimo una curva: 20 cm per ogni metro di lato
export const CUT = { half: 3.7, clean: 2.4, padWide: 1.5, bend: 58 }; // scorciatoie: `bend` raggio delle curve; partono dal bordo della strada; mezza larghezza, fascia centrale dove si corre a piena velocità, quanto è larga da ogni lato la striscia turbo

/** Il percorso più corto fra due punti con due curve morbide in mezzo a un dritto: un campione al metro, [x, z, verso]. `s0`, `s1`: da che parte girano, 1 destra e -1 sinistra. */
function winding(p, h0, q, h1, s0, s1, R) {
  const T = 2 * Math.PI, mod = (a) => ((a % T) + T) % T, ax = p.x - Math.cos(h0) * s0 * R, az = p.z + Math.sin(h0) * s0 * R, bx = q.x - Math.cos(h1) * s1 * R, bz = q.z + Math.sin(h1) * s1 * R, D = Math.hypot(bx - ax, bz - az), h = Math.atan2(bx - ax, bz - az) - (s0 === s1 ? 0 : s0 * Math.asin(2 * R / D)), L = s0 === s1 ? D : Math.sqrt(D * D - 4 * R * R);
  const out = []; let { x, z } = p, k = h0; const go = (len, s) => { const n = Math.max(1, Math.round(len)), e = len / n; for (let i = 0; i < n; i++) { out.push([x, z, k]); const m = k - (s * e) / R / 2; x += Math.sin(m) * e; z += Math.cos(m) * e; k -= (s * e) / R; } };
  go(mod(s0 * (h0 - h)) * R, s0); go(L, 0); go(mod(s1 * (h - h1)) * R, s1); out.push([x, z, k]); return out;
}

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
    const src = raw.map((p) => [...p]), M = raw.length, W = def.soft ?? 26;
    for (let i = 0; i < M; i++) {
      let sx = 0, sz = 0;
      for (let k = -W; k <= W; k++) { const q = src[(i + k + M) % M]; sx += q[0]; sz += q[1]; }
      raw[i] = [sx / (2 * W + 1), sz / (2 * W + 1)];
    }
  }
  const cum = [0], measure = () => { cum.length = 1; for (let i = 0; i < raw.length; i++) { const a = raw[i], b = raw[(i + 1) % raw.length]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); } }; measure();
  // Esse: `waves` = [quante, metri di lato]. Si spengono verso la partenza e dove passa una scorciatoia, così quelle restano come sono.
  if (def.waves) {
    const [n, a] = def.waves, all = cum.at(-1), S = ease, src = raw.map((p) => [...p]), M = raw.length;
    for (let i = 0; i < M; i++) {
      const d = cum[i], f = d / all, p = src[(i - 3 + M) % M], q = src[(i + 3) % M], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; let on = Math.min(S((d - 130) / 90), S((all - 75 - d) / 90)); for (const c of def.cuts ?? []) on = Math.min(on, Math.max(c.from < 0.3 ? 0 : S((c.from - 0.02 - f) / 0.06), S((f - c.to - 0.02) / 0.06)));
      const o = a * on * Math.sin(f * n * Math.PI * 2); raw[i] = [src[i][0] - (q[1] - p[1]) / l * o, src[i][1] + (q[0] - p[0]) / l * o];
    }
    measure();
  }
  // Punti con la quota, e volendo la larghezza: [x, z, quota, mezza strada]. Così escono dalla curva disegnata in Blender.
  if (points[0].length > 2) { const at = (i) => cum[i * 60] / cum.at(-1); def = { ...def, hills: points.map((p, i) => [at(i), p[2]]), ...(points[0].length > 3 && { widths: points.map((p, i) => [at(i), p[3], p[3] + (def.edge ?? 4)]) }) }; }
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
  // `widths` = [frazione di giro, mezza larghezza, barriera]: la strada si stringe e si allarga. Senza, è larga uguale dappertutto.
  const halves = new Float64Array(N).fill(half), walls = new Float64Array(N).fill(wall);
  /** Valori dati a certe frazioni di giro: in mezzo si va dritti da uno all'altro. */
  const between = (list, out, j) => { const last = list.length - 1; for (let i = 0; i < N; i++) { const f = i / N; let k = last; while (k >= 0 && list[k][0] > f) k--; const a = k < 0 ? list[last] : list[k], b = k === last || last === 0 ? list[0] : list[k + 1], fa = k < 0 ? a[0] - 1 : a[0], fb = k === last ? b[0] + 1 : b[0]; out[i] = a[j] + (b[j] - a[j]) * (f - fa) / (fb - fa); } };
  if (def.widths) for (const [a, j] of [[halves, 1], [walls, 2]]) { between(def.widths, a, j); soften(a, 10); }
  // Strettoie: `lanes` = [da, a, mezza strada, barriera], in frazioni di giro. Fra una larghezza e l'altra si passa in 45 metri, prima e dopo il tratto.
  for (const [from, to, h, w] of def.lanes ?? []) for (let i = 0; i < N; i++) { const d = i * step, on = ease(1 - Math.max(0, from * length - d, d - to * length) / 45); if (on > 0) { halves[i] += (h - halves[i]) * on; walls[i] += (w - walls[i]) * on; } }
  if (def.hills) {
    const H = def.hills, last = H.length - 1; for (let i = 0; i < N; i++) { const f = i / N; let k = last; while (k >= 0 && H[k][0] > f) k--; const [fa, a] = k < 0 ? [H[last][0] - 1, H[last][1]] : H[k], [fb, b] = k === last ? [H[0][0] + 1, H[0][1]] : H[k + 1], t = (f - fa) / (fb - fa); if (!def.glide) hy[i] = a + (b - a) * t * t * (3 - 2 * t); const d = i * step, away = Math.max(0, Math.min(1, (d < length / 2 ? d - 120 : length - 62 - d) / 40)); /* davanti alle tribune si resta in piano */ tilt[i] = away * Math.max(-LEAN, Math.min(LEAN, -Math.sign(curv[i]) * Math.max(0, Math.abs(curv[i]) - 0.003) * (def.bank ?? 0))); }
    // `glide`: fra una quota e l'altra si sale costanti, raccordati su tanti metri.
    if (def.glide) { between(H, hy, 1); soften(hy, def.glide, 3); } else soften(hy, 12); soften(tilt, 14); for (let i = 0; i < N; i++) { const a = (i + 1) % N, b = (i - 1 + N) % N; rise[i] = (hy[a] - hy[b]) / (2 * step); twist[i] = (tilt[a] - tilt[b]) / (2 * step); }
  }

  if (def.start) { const k = Math.round(def.start / step); for (const a of [x, z, tx, tz, curv, hy, tilt, rise, twist, halves, walls]) { const b = a.slice(); for (let i = 0; i < N; i++) a[i] = b[(i + k) % N]; } }
  const track = { N, step, length, x, z, tx, tz, curv, hy, tilt, rise, flat: !def.hills, half, wall, halves, walls, varied: !!(def.widths || def.lanes), wide: half / HALF, pace: (def.pace ?? 1) * (def.slancio ?? 1), slancio: def.slancio ?? 1, id: def.id, base: def.base ?? def.id, name: def.name, theme: def.theme, grip: def.grip, gravity: def.gravity ?? 1, mover: def.mover, night: !!def.night, north: def.north ?? 0, town: !!def.town, long: def.long ?? 1, pure: !!def.pure, moto: !!def.moto, box: def.box ?? 1 }; // `box`: da che parte stanno i garage, 1 destra e -1 sinistra; `long`: quanto sono più lunghe le macchine di questa pista; `pure`: si corre senza bonus né ostacoli (guida.js)
  for (const k of ['pads', 'ramps', 'movers']) track[k] = def[k].map((o) => ({ ...o, d: o.f * length }));
  // Una rampa in curva porterebbe dritti contro la barriera: scivola fino al punto dritto più vicino, lontano dalle altre.
  for (const r of track.ramps) {
    const bent = (d) => { let m = 0; for (let q = -4; q < 32; q += 2) m = Math.max(m, Math.abs(curv[((Math.round((d + q) / step) % N) + N) % N])); return m; }, free = (d) => d > 40 && d < length - 60 && track.ramps.every((o) => o === r || Math.abs(o.d - d) > 45);
    if (bent(r.d) < 0.0115) continue; let best = r.d, bd = Infinity; for (let q = 0; q < 170; q += 4) for (const d of [r.d + q, r.d - q]) { const c = bent(d); if (free(d) && c < bd && bd > 0.0115) { bd = c; best = d; } } r.d = best; r.f = best / length;
  }

  const index = (d) => ((Math.round(d / step) % N) + N) % N, room = (i) => ({ half: halves[i], wall: walls[i] });
  /** Mezza larghezza e barriera a distanza `d`. */
  track.roomAt = (d) => room(index(d));
  /** Il terreno a distanza `d`: `lands` = [da che frazione di giro, nome]. null se la pista ne ha uno solo. */
  track.forma = def.forma ?? 0; // cresce quando la pista cambia percorso: i vecchi record non valgono più
  track.falls = (def.falls ?? []).map((f) => f * length); track.mare = def.mare ?? null; // cascate che si attraversano, in metri; e la quota del mare, se la strada ci va sotto
  const lands = def.lands ?? null; track.lands = lands; track.landAt = (d) => { if (!lands) return null; const f = (((d / length) % 1) + 1) % 1; let k = lands.length - 1; while (k > 0 && lands[k][0] > f) k--; return lands[lands[k][0] > f ? lands.length - 1 : k][1]; };
  /** Vero se a `a` e a `b` metri si sta su due piani diversi: una strada passa sopra l'altra. */
  track.split = (a, b) => !track.flat && Math.abs(hy[index(a)] - hy[index(b)]) > 5;
  const side = (lat, i) => Math.max(-walls[i] - 1, Math.min(walls[i] + 1, lat)); // oltre la barriera il terreno resta alla quota del bordo
  /** Ponti: tratti dove sotto la strada c'è il vuoto. */
  track.bridges = (def.bridges ?? []).map((b) => ({ ...b, d0: b.from * length, d1: b.to * length }));
  /** Posizione a distanza `d` lungo la pista e `lat` metri a destra del centro; `y` è la quota della strada lì. */
  track.at = (d, lat = 0) => {
    const u = (((d / step) % N) + N) % N, i = Math.floor(u) % N, j = (i + 1) % N, f = u - Math.floor(u);
    const hx = tx[i] + (tx[j] - tx[i]) * f, hz = tz[i] + (tz[j] - tz[i]) * f;
    return { x: x[i] + (x[j] - x[i]) * f - hz * lat, z: z[i] + (z[j] - z[i]) * f + hx * lat, h: Math.atan2(hx, hz), y: hy[i] + (hy[j] - hy[i]) * f + (tilt[i] + (tilt[j] - tilt[i]) * f) * side(lat, i) };
  };
  /** Quota della strada in (px, pz), sapendo che il campione più vicino è `i`. */
  track.over = (i, px, pz) => { // senza i salti: per quelli c'è `top`
    const dx = px - x[i], dz = pz - z[i], lat = dx * -tz[i] + dz * tx[i], road = hy[i] + (dx * tx[i] + dz * tz[i]) * rise[i] + side(lat, i) * (tilt[i] + (dx * tx[i] + dz * tz[i]) * twist[i]);
    const c = track.flat ? null : track.trail(px, pz, Math.abs(lat), 6, walls[i]); return c ? road + (c.y - road) * c.w : road;
  };
  /** Nel corridoio di una scorciatoia, oltre la barriera, la quota non è quella della strada ma va dritta da un capo all'altro. `w` = quanto conta (0-1); null fuori. */
  track.trail = (px, pz, lat, more = 6, edge = wall) => {
    for (const c of track.cuts) { const [s, n] = track.along(c, px, pz); if (s < -4 || s > c.len + 4 || Math.abs(n) > c.half + more) continue; const w = ease((lat - edge - 0.5) / 7) * ease((c.half + more - Math.abs(n)) / Math.max(1, more - 3)); if (w > 0) return { c, w, h: c.pts ? c.at(s).h : c.h, y: c.y0 + (c.y1 - c.y0) * ease(s / c.len), rise: (c.y1 - c.y0) / c.len }; }
    return null;
  };
  /** Come si inclina qualcosa che guarda nel verso `h` sopra il campione `i`: [beccheggio, rollio]. */
  track.lean = (i, h, px, pz) => {
    if (px !== undefined && track.cuts.length && !track.flat) { const t = track.trail(px, pz, Math.abs((px - x[i]) * -tz[i] + (pz - z[i]) * tx[i]), 6, walls[i]); if (t && t.w > 0.5) { const a = h - t.h; return [-Math.atan(t.rise * Math.cos(a)), Math.atan(-t.rise * Math.sin(a))]; } }
    const a = h - Math.atan2(tx[i], tz[i]), c = Math.cos(a), s = Math.sin(a); return [-Math.atan(rise[i] * c - tilt[i] * s), Math.atan(-rise[i] * s - tilt[i] * c)]; };
  /** Il campione più vicino in tutta la pista; con `d`, vicino a quella distanza: dove due strade si sovrappongono dice quale. */
  track.find = (px, pz, d) => { if (d !== undefined) return track.locate(px, pz, index(d), 40); let best = 0, bd = Infinity; for (let i = 0; i < N; i += 4) { const d = (px - x[i]) ** 2 + (pz - z[i]) ** 2; if (d < bd) { bd = d; best = i; } } return track.locate(px, pz, best, 5); };

  /** Scorciatoie: un corridoio da un bordo interno all'altro, dritto oppure con due curve (`turn` = di quanto si apre all'inizio e alla fine, in radianti). `len` è più corta di `d1 - d0`: lì sta il guadagno. `at(s)`: il punto a `s` metri. */
  track.cuts = (def.cuts ?? []).map(({ from, to, side, pads = [0.34], turn, half: broad = CUT.half }) => {
    const d0 = from * length, d1 = to * length, h0 = room(index(d0)).half, h1 = room(index(d1)).half, p = track.at(d0, side * h0), q = track.at(d1, side * h1), base = { d0, d1, side, pads, half: broad, clean: broad - CUT.half + CUT.clean, padWide: CUT.padWide * Math.min(1.6, broad / CUT.half), x: p.x, z: p.z, y0: p.y, y1: q.y };
    if (!turn) { const len = Math.hypot(q.x - p.x, q.z - p.z), fx = (q.x - p.x) / len, fz = (q.z - p.z) / len, h = Math.atan2(fx, fz); return { ...base, fx, fz, len, h, at: (s) => ({ x: p.x + fx * s, z: p.z + fz * s, fx, fz, h }) }; }
    const pts = winding(p, p.h - side * turn[0], q, q.h + side * turn[1], side, side, CUT.bend), n = pts.length - 1; let len = 0; for (let i = 0; i < n; i++) len += Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    const xs = pts.map((v) => v[0]), zs = pts.map((v) => v[1]), box = [Math.min(...xs) - 20, Math.max(...xs) + 20, Math.min(...zs) - 20, Math.max(...zs) + 20];
    return { ...base, pts, box, len, h: pts[0][2], fx: Math.sin(pts[0][2]), fz: Math.cos(pts[0][2]), at: (s) => { const u = Math.max(0, Math.min(n, s / len * n)), i = Math.min(n - 1, Math.floor(u)), f = u - i, a = pts[i], b = pts[i + 1], h = a[2] + Math.atan2(Math.sin(b[2] - a[2]), Math.cos(b[2] - a[2])) * f, fx = Math.sin(h), fz = Math.cos(h), more = s - u / n * len; return { x: a[0] + (b[0] - a[0]) * f + fx * more, z: a[1] + (b[1] - a[1]) * f + fz * more, fx, fz, h }; } };
  });
  /** Dove si è rispetto a una scorciatoia: [metri percorsi, metri dal centro]. */
  track.along = (c, x, z) => {
    if (!c.pts) return [(x - c.x) * c.fx + (z - c.z) * c.fz, (x - c.x) * -c.fz + (z - c.z) * c.fx];
    if (x < c.box[0] - 60 || x > c.box[1] + 60 || z < c.box[2] - 60 || z > c.box[3] + 60) return [-1e3, 1e3];
    const P = c.pts, n = P.length - 1; let k = 0, bd = Infinity; for (let i = 0; i <= n; i += 6) { const d = (x - P[i][0]) ** 2 + (z - P[i][1]) ** 2; if (d < bd) { bd = d; k = i; } } for (let i = Math.max(0, k - 5), e = Math.min(n, k + 5); i <= e; i++) { const d = (x - P[i][0]) ** 2 + (z - P[i][1]) ** 2; if (d < bd) { bd = d; k = i; } }
    const [px, pz, h] = P[k], fx = Math.sin(h), fz = Math.cos(h); return [k / n * c.len + (x - px) * fx + (z - pz) * fz, (x - px) * -fz + (z - pz) * fx];
  };
  track.inCut = (x, z, more = 0) => track.cuts.some((c) => { const [s, n] = track.along(c, x, z); return s > -7 - more && s < c.len + 7 + more && Math.abs(n) < c.half + more; });

  /** Campione più vicino a (px, pz), cercando solo attorno a `from`. */
  track.locate = (px, pz, from, win = 14) => {
    let best = from, bd = Infinity;
    for (let k = -win; k <= win; k++) {
      const i = (from + k + N) % N, d = (px - x[i]) ** 2 + (pz - z[i]) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  };
  track.correnti = def.correnti ?? []; // zone che spingono: { d0, d1, lat, w } in metri, `w` di qua e di là
  track.cubi = def.cubi ?? null; // cubi oggetto messi a mano (cubi.js); senza, le solite righe
  /** Salti (salti.js): `d` metri dal via, oppure dall'inizio della scorciatoia `cut`. */
  track.leaps = (def.leaps ?? []).map((o) => makeLeap({ cut: null, ...o }));
  /** Quanto il suolo sta sopra la strada, a `d` metri e `lat` di lato: rampe comprese no, quelle le conosce la gara. */
  track.bump = (d, lat, cut = null) => { let up = 0; for (const l of track.leaps) { if (l.cut !== cut) continue; const s = (cut === null ? (((d - l.d) % length) + length + 40) % length - 40 : d - l.d) - l.skew * (lat - l.lat); if (s < 0 || s > l.len || (l.w && Math.abs(lat - l.lat) > l.w / 2)) continue; up = Math.max(up, l.at(s, lat - l.lat)); } return up; };
  /** Quota del suolo con i salti compresi, sapendo che il campione più vicino è `i`. */
  track.top = track.leaps.length ? (i, px, pz) => {
    const y = track.over(i, px, pz), dx = px - x[i], dz = pz - z[i], lat = dx * -tz[i] + dz * tx[i]; if (Math.abs(lat) > walls[i]) for (const [n, c] of track.cuts.entries()) { const [s, m] = track.along(c, px, pz); if (s > 0 && s < c.len && Math.abs(m) < c.half + 1) return y + track.bump(s, m, n); }
    return Math.abs(lat) > walls[i] + 1 ? y : y + track.bump(i * step + dx * tx[i] + dz * tz[i], lat);
  } : track.over;
  track.arena = def.arena ?? null; if (track.arena) { const { W, L } = track.arena; track.inCut = (x, z, more = 0) => Math.abs(x) < W + 8 + more && Math.abs(z) < L + 12 + more; }
  return track;
}
