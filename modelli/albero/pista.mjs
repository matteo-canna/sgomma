// Il percorso del Grande albero come lo vede il gioco, un campione al metro: node modelli/albero/pista.mjs > pista.json
// Rifà anche il disegno della scheda, in src/contenuti/tracciati.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { makeTrack } from '../../src/game/track.js';
import { trackById } from '../../src/game/tracks.js';
const t = makeTrack(trackById('albero')), r = (a) => [...a].map((v) => Math.round(v * 1e5) / 1e5);
process.stdout.write(JSON.stringify({ N: t.N, step: t.step, length: t.length, x: r(t.x), z: r(t.z), tx: r(t.tx), tz: r(t.tz), y: r(t.hy), tilt: r(t.tilt), curv: r(t.curv), half: r(t.halves), wall: r(t.walls), land: Array.from({ length: t.N }, (_, i) => t.landAt(i * t.step)), pads: t.pads.map((p) => [p.d, p.lat]) }));
const file = new URL('../../src/contenuti/tracciati.json', import.meta.url), shapes = JSON.parse(readFileSync(file, 'utf8')), box = (v) => [Math.min(...v), Math.max(...v)], [x0, x1] = box(t.x), [z0, z1] = box(t.z), k = 100 / Math.max(x1 - x0, z1 - z0), n = 140;
shapes.albero = Array.from({ length: n }, (_, i) => { const j = Math.floor(i * t.N / n); return [(t.x[j] - (x0 + x1) / 2) * k, (t.z[j] - (z0 + z1) / 2) * k].map((v) => Math.round(v * 10) / 10); }).flat(); writeFileSync(file, JSON.stringify(shapes));
