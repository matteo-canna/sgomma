// Le piste del pianeta Moto: dai punti preparati da modelli/circuiti.py (modelli/moto-piste.json) a src/contenuti/moto.json, più i disegni in tracciati.json e la voce in pianeti.json.
// Uso: node scripts/moto.mjs
import fs from 'node:fs';
import path from 'node:path';
import { makeTrack } from '../src/game/track.js';

const root = path.resolve(import.meta.dirname, '..'), at = (f) => path.join(root, 'src/contenuti', f), raw = JSON.parse(fs.readFileSync(path.join(root, 'modelli/moto-piste.json'), 'utf8'));
// nome, difficoltà, quanto si esagerano le salite, quota più bassa del giro, frase. `quote`: le altezze vere ogni trentesimo di giro (Terrain Tiles), rispetto alla partenza.
const INFO = {
  mugello: { name: 'Mugello', hard: 2, k: 0.6, box: -1, bank: 13, text: 'Colline toscane e un rettilineo che non finisce più. Poi giù, su e ancora giù: Casanova, Savelli e le due Arrabbiate.', quote: [0, 6, 2, -9, 11, 17, 27, 28, 20, 22, 21, 14, -1, -11, -12, -5, 12, 14, 15, 15, 17, 14, 6, 5, 6, 5, 5, -6, -5, -2] },
  phillipisland: { name: 'Phillip Island', hard: 1, k: 0.75, box: 1, bank: 12, text: 'Un prato a picco sull’oceano. Curve velocissime, vento, gabbiani e qualche canguro che guarda.', quote: [0, -2, -4, -7, -12, -11, -9, -7, -9, -14, -17, -15, -14, -10, -12, -15, -12, -8, -6, -4, -2, 3, 8, 3, 7, 7, 6, 4, 5, 1] },
  portimao: { name: 'Portimão', hard: 3, k: 0.85, box: 1, bank: 14, text: 'L’ottovolante del Portogallo: in cima a ogni salita la strada sparisce e la ruota davanti si alza.', quote: [0, 0, -1, 5, 5, 5, 7, 12, 17, 9, 12, 19, 18, 14, 20, 18, 16, 25, 22, 13, 16, 20, 18, 14, 13, 5, -3, 0, 3, 5] },
};
const tracks = [], planet = [], shapes = JSON.parse(fs.readFileSync(at('tracciati.json'), 'utf8'));
for (const [id, { name, hard, k, box, bank, text, quote }] of Object.entries(INFO)) {
  // La partenza è in piano a quota zero. Sotto lo zero non si va: chi scende sotto la partenza resta a un passo da terra, così il mare e i prati restano più in basso della strada.
  // Un filo di liscio: fra due misure vicine il terreno vero non fa scalini.
  const smooth = quote.map((q, i) => (i === 0 ? 0 : q * 0.5 + (quote[i - 1] + (quote[i + 1] ?? 0)) * 0.25)), r = raw[id], low = Math.min(...smooth), lift = Math.max(0, -low * k - 0.5), hills = [[0, 0], [0.045, 0]]; smooth.forEach((q, i) => { const f = i / smooth.length; if (f > 0.055 && f < 0.93) hills.push([Math.round(f * 1e4) / 1e4, Math.round((q * k + lift * Math.min(1, (f - 0.045) / 0.09, (0.94 - f) / 0.09)) * 10) / 10]); }); hills.push([0.94, 0]);
  const def = { id, name, theme: id, half: r.half, wall: r.wall, pace: 1.3, bank, soft: 8, grip: 1, points: r.points, hills, pads: [], ramps: [], movers: [], pure: true, moto: true, north: r.north, box }, t = makeTrack(def), L = t.length;
  tracks.push(def); planet.push({ id, km: Math.round(L / 100) / 10, difficile: hard, testo: text });
  const ends = (v) => [Math.min(...v), Math.max(...v)], [x0, x1] = ends(t.x), [z0, z1] = ends(t.z), q = 100 / Math.max(x1 - x0, z1 - z0), n = 130; shapes[id] = Array.from({ length: n }, (_, i) => { const j = Math.floor(i * t.N / n); return [(t.x[j] - (x0 + x1) / 2) * q, (t.z[j] - (z0 + z1) / 2) * q].map((v) => Math.round(v * 10) / 10); }).flat();
  console.log(`${id.padEnd(14)} ${L.toFixed(0)} m, raggio ${(1 / Math.max(...t.curv.map(Math.abs))).toFixed(1)} (>${t.wall}), quote ${ends(t.hy).map((v) => v.toFixed(0))}, pendenza ${Math.max(...t.rise.map(Math.abs)).toFixed(3)}`);
}
fs.writeFileSync(at('moto.json'), `[\n${tracks.map((t) => JSON.stringify(t)).join(',\n')}\n]\n`); fs.writeFileSync(at('tracciati.json'), JSON.stringify(shapes));
const file = at('pianeti.json'), all = JSON.parse(fs.readFileSync(file, 'utf8')).filter((p) => p.id !== 'moto'); all.push({ id: 'moto', nome: 'Moto', vai: 'Tutti in sella!', motto: 'Tre piste, due ruote. Chi non piega resta indietro, chi piega troppo raccoglie margherite.', testo: 'Il pianeta delle due ruote: colline, oceano e un ottovolante. Mappe © OpenStreetMap.', monoposto: true, moto: true, kart: ['moto'], mappe: planet });
fs.writeFileSync(file, `${JSON.stringify(all, null, 1).replace(/\{\n\s+"id": ("[^"]+"),\n\s+"km": ([^,]+),\n\s+"difficile": (\d),\n\s+"testo": ("[^\n]+")\n\s+\}/g, '{ "id": $1, "km": $2, "difficile": $3, "testo": $4 }')}\n`);
