// Le piste del pianeta Formula: dai punti preparati da modelli/circuiti.py a src/contenuti/formula.json, più i disegni in tracciati.json.
// Uso: node scripts/formula.mjs <piste.json>
import fs from 'node:fs';
import path from 'node:path';
import { makeTrack } from '../src/game/track.js';

const root = path.resolve(import.meta.dirname, '..'), at = (f) => path.join(root, 'src/contenuti', f), raw = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
// nome, difficoltà 1-3, quote [frazione di giro, metri] (la partenza è sempre in piano), frase. In ordine di calendario 2026.
const INFO = {
  melbourne: ['Melbourne', 1, [[0.5, 3]], 'Il parco attorno al lago: larga, veloce, perfetta per cominciare.'],
  shanghai: ['Shanghai', 2, [[0.4, 4], [0.7, 2]], 'La prima curva è una chiocciola che non finisce mai. Poi il rettilineo più lungo.'],
  suzuka: ['Suzuka', 3, null, 'Un otto: la pista passa sopra sé stessa. Le esse non perdonano.'],
  miami: ['Miami', 2, [[0.5, 2]], 'Palme, tetti color acqua e tre rettilinei da turbo.'],
  montreal: ['Montréal', 2, [[0.5, 2]], 'L’isola sul fiume: si vola fra i muretti fino al tornante.'],
  monaco: ['Monaco', 3, [[0.1, 7], [0.17, 18], [0.25, 29], [0.3, 30], [0.355, 25], [0.41, 13], [0.465, 1], [0.7, 1]], 'Fra i palazzi e gli yacht. Muri vicinissimi, tornante strettissimo.'],
  barcellona: ['Barcellona', 2, [[0.2, 6], [0.42, 13], [0.6, 4], [0.76, 10]], 'Curve lunghe in collina: chi derapa bene va in testa.'],
  spielberg: ['Spielberg', 1, [[0.14, 9], [0.32, 21], [0.55, 10], [0.75, 7]], 'Corta e in montagna: subito una salita, poi giù a tutta.'],
  silverstone: ['Silverstone', 2, [[0.4, 4], [0.7, 2]], 'Curvoni veloci uno dopo l’altro: Maggotts, Becketts, Chapel.'],
  spa: ['Spa', 3, [[0.055, 2], [0.1, 0], [0.18, 21], [0.33, 27], [0.5, 12], [0.66, 2], [0.85, 4]], 'La più lunga, nel bosco delle Ardenne. Giù, e poi su per l’Eau Rouge.'],
  budapest: ['Budapest', 2, [[0.18, 3], [0.3, 12], [0.55, 15], [0.8, 5]], 'Una curva tira l’altra, in fondo a una valle assolata.'],
  zandvoort: ['Zandvoort', 3, [[0.12, 3], [0.25, 9], [0.4, 4], [0.55, 11], [0.8, 4]], 'Fra le dune sul mare, con le curve inclinate come in un catino.'],
  monza: ['Monza', 1, [[0.45, 4], [0.7, 0]], 'Il tempio della velocità: rettilinei nel parco e tre varianti.'],
  madrid: ['Madrid', 2, [[0.3, 4], [0.52, 11], [0.66, 5]], 'La novità dell’anno: mezza città e mezza collina, con la curva a catino.'],
  baku: ['Baku', 3, [[0.35, 3], [0.46, 14], [0.58, 11], [0.72, 1]], 'Si passa accanto al castello, poi due chilometri col piede giù.'],
  sepang: ['Sepang', 2, [[0.25, 6], [0.5, 3], [0.72, 7]], 'Al posto del Bahrain: due rettilinei gemelli nella foresta della Malesia.'],
  singapore: ['Singapore', 3, [[0.5, 1]], 'Di notte fra i grattacieli: tanti angoli retti e nessun respiro.'],
  austin: ['Austin', 2, [[0.13, 17], [0.23, 10], [0.35, 8], [0.55, 11], [0.8, 4]], 'Si parte e c’è un muro da salire: in cima, curva cieca.'],
  messico: ['Città del Messico', 1, [[0.5, 2]], 'Un rettilineo infinito e uno stadio pieno di gente da attraversare.'],
  interlagos: ['San Paolo', 2, [[0.09, 2], [0.2, 0], [0.45, 10], [0.62, 3], [0.8, 8]], 'Si gira a sinistra, su e giù per la collina. La esse della prima curva fa paura.'],
  lasvegas: ['Las Vegas', 2, [[0.5, 1]], 'Luci, alberghi e il viale più veloce della notte.'],
  lusail: ['Lusail', 2, [[0.5, 2]], 'Nel deserto, sotto mille fari: curve medie e veloci senza sosta.'],
  yasmarina: ['Yas Marina', 2, [[0.5, 2]], 'L’ultima dell’anno: il porto al tramonto e l’albergo che si illumina.'],
};
const tracks = [], planet = [], shapes = JSON.parse(fs.readFileSync(at('tracciati.json'), 'utf8'));
for (const [id, [name, hard, hills, text]] of Object.entries(INFO)) {
  const r = raw[id], def = { id, name, theme: id, half: r.half, wall: r.wall, pace: 1.28, bank: id === 'zandvoort' ? 16 : id === 'madrid' ? 12 : 8, soft: 8, grip: 1, long: 1.45, points: r.points, hills: hills ? [[0, 0], [0.045, 0], ...hills, [0.94, 0]] : [[0, 0], [0.94, 0]], pads: [], ramps: [], movers: [], north: r.north, town: r.half < 12 };
  let t = makeTrack(def); const L = t.length, near = (d) => Math.abs(t.curv[((Math.round(d / t.step) % t.N) + t.N) % t.N]);
  if (id === 'suzuka') { // l'incrocio: il primo passaggio sta sotto, il secondo sopra
    let best = null; for (let i = 0; i < t.N; i += 2) for (let j = i + 200; j < t.N; j += 2) { const q = Math.hypot(t.x[i] - t.x[j], t.z[i] - t.z[j]); if (!best || q < best[0]) best = [q, i, j]; }
    const lo = best[1] / t.N, hi = best[2] / t.N, w = 48 / L; def.bridges = [{ from: hi - w, to: hi + w, over: true }];
    def.hills = [[0, 0], [0.05, 0], [0.13, 5], [0.24, 13], [0.33, 9], [lo - 0.035, 0], [lo + 0.035, 0], [0.55, 6], [0.68, 7], [hi - 0.03, 11], [hi + 0.03, 11], [0.93, 0]]; console.log('  incrocio', lo.toFixed(3), hi.toFixed(3)); t = makeTrack(def);
  }
  // Zone turbo: nei rettilinei più lunghi, dove le vere aprono le ali.
  const runs = []; for (let d = 60, from = null; d < L - 40; d += 3) { const ok = near(d) < 0.0035; if (ok && from === null) from = d; if ((!ok || d + 3 >= L - 40) && from !== null) { if (d - from > 110) runs.push([from, d]); from = null; } }
  runs.sort((a, b) => b[1] - b[0] - a[1] + a[0]); runs.slice(0, 4).forEach(([a, b], i) => { for (const f of b - a > 330 ? [0.22, 0.62] : [0.3]) def.pads.push({ f: Math.round((a + (b - a) * f) / L * 1e4) / 1e4, lat: [-5, 5, 0][(def.pads.length + i) % 3] }); });
  def.pads.sort((a, b) => a.f - b.f); t = makeTrack(def); tracks.push(def); planet.push({ id, km: Math.round(L / 100) / 10, difficile: hard, testo: text });
  const box = (v) => [Math.min(...v), Math.max(...v)], [x0, x1] = box(t.x), [z0, z1] = box(t.z), k = 100 / Math.max(x1 - x0, z1 - z0), n = 130; shapes[id] = Array.from({ length: n }, (_, i) => { const j = Math.floor(i * t.N / n); return [(t.x[j] - (x0 + x1) / 2) * k, (t.z[j] - (z0 + z1) / 2) * k].map((v) => Math.round(v * 10) / 10); }).flat();
  let sep = 1e9; const skip = (i) => def.bridges?.some((b) => i / t.N > b.from - 0.02 && i / t.N < b.to + 0.02); for (let i = 0; i < t.N; i += 3) if (!skip(i)) for (let j = i + 70; j < t.N; j += 3) if (t.N - j + i >= 70 && !skip(j)) sep = Math.min(sep, Math.hypot(t.x[i] - t.x[j], t.z[i] - t.z[j]));
  console.log(`${id.padEnd(12)} ${L.toFixed(0)} m, raggio ${(1 / Math.max(...t.curv.map(Math.abs))).toFixed(1)} (>${t.wall}), distanza ${sep.toFixed(0)} (>${t.wall * 2 + 2}), pendenza ${Math.max(...t.rise.map(Math.abs)).toFixed(3)}, turbo ${def.pads.length}`);
}
fs.writeFileSync(at('formula.json'), `[\n${tracks.map((t) => JSON.stringify(t)).join(',\n')}\n]\n`); fs.writeFileSync(at('tracciati.json'), JSON.stringify(shapes));
const file = at('pianeti.json'), all = JSON.parse(fs.readFileSync(file, 'utf8')).filter((p) => p.id !== 'formula'); all.push({ id: 'formula', nome: 'Formula', testo: 'Il pianeta delle monoposto: i 23 circuiti della stagione 2026. Mappe © OpenStreetMap.', monoposto: true, kart: ['monoposto'], mappe: planet });
fs.writeFileSync(file, `${JSON.stringify(all, null, 1).replace(/\{\n\s+"id": ("[^"]+"),\n\s+"km": ([^,]+),\n\s+"difficile": (\d),\n\s+"testo": ("[^\n]+")\n\s+\}/g, '{ "id": $1, "km": $2, "difficile": $3, "testo": $4 }')}\n`);
