// I disegni di In fondo al mare e Il cuore della Terra (scheda, pagina 12, mappamondo), presi dal percorso vero del gioco: node modelli/terra/disegni.mjs. Quello del Grande albero lo rifà modelli/albero/pista.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { makeTrack } from '../../src/game/track.js';
import { PLANET_TRACKS, TRACKS, trackById } from '../../src/game/tracks.js';
const file = new URL('../../src/contenuti/tracciati.json', import.meta.url), shapes = JSON.parse(readFileSync(file, 'utf8')), n = 140;
for (const id of ['abisso', 'cuore']) {
  const t = makeTrack(trackById(id)), box = (v) => [Math.min(...v), Math.max(...v)], [x0, x1] = box(t.x), [z0, z1] = box(t.z), k = 100 / Math.max(x1 - x0, z1 - z0);
  shapes[id] = Array.from({ length: n }, (_, i) => { const j = Math.floor(i * t.N / n); return [(t.x[j] - (x0 + x1) / 2) * k, (t.z[j] - (z0 + z1) / 2) * k].map((v) => Math.round(v * 10) / 10); }).flat();
}
writeFileSync(file, JSON.stringify(Object.fromEntries([...TRACKS, ...PLANET_TRACKS].map((t) => [t.id, shapes[t.id]])))); // nell'ordine delle piste
