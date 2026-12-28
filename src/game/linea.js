// La traiettoria di gara: la usa l'asfalto per disegnare la gomma, e la gara per sapere dove la pista si asciuga prima.
const known = new WeakMap();
/** La traiettoria: la linea che piega meno restando in strada. Restituisce lato e quanto si frena o si curva, ogni `ds` metri. */
export function raceLine(track) {
  if (known.has(track)) return known.get(track);
  const n = Math.round(track.length / 9), ds = track.length / n, lim = track.half - 2.6, P = Array.from({ length: n }, (_, i) => track.at(i * ds)), nx = P.map((p) => -Math.cos(p.h)), nz = P.map((p) => Math.sin(p.h)), lat = new Float64Array(n), x = P.map((p) => p.x), z = P.map((p) => p.z), w = (i) => (i + n) % n;
  for (let it = 0; it < 2600; it++) for (let i = it % 2; i < n; i += 2) { const f = (a) => (-a[w(i - 2)] + 4 * a[w(i - 1)] - 6 * a[i] + 4 * a[w(i + 1)] - a[w(i + 2)]) / 6; lat[i] = Math.max(-lim, Math.min(lim, lat[i] + (f(x) * nx[i] + f(z) * nz[i]) * 0.9)); x[i] = P[i].x + nx[i] * lat[i]; z[i] = P[i].z + nz[i] * lat[i]; }
  const bend = Array.from({ length: n }, (_, i) => { const a = w(i - 1), b = w(i + 1), ux = x[i] - x[a], uz = z[i] - z[a], vx = x[b] - x[i], vz = z[b] - z[i]; return Math.abs(ux * vz - uz * vx) / (Math.hypot(ux, uz) * Math.hypot(vx, vz) * ds + 1e-6); });
  const brake = bend.map((_, i) => { let m = 0; for (let k = 1; k <= 8; k++) m = Math.max(m, bend[w(i + k)] * (1 - k / 11)); return Math.max(0, Math.min(1, (m - bend[i]) * 45)); }); // si frena prima di dove si curva
  const out = { n, ds, lat, bend, brake, at: (d) => { const u = (((d / ds) % n) + n) % n, i = Math.floor(u), f = u - i; return lat[i] * (1 - f) + lat[w(i + 1)] * f; } };
  known.set(track, out); return out;
}
