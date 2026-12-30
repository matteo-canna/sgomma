// In fondo al mare e Il cuore della Terra, terza e quarta mappa di Pianeta Terra: percorsi e mondi disegnati in Blender (modelli/terra/).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import mondi from '../src/contenuti/mondi.json' with { type: 'json' };
import { CHARS } from '../src/game/characters.js';
import { danger, mapsOf, planetById, traits } from '../src/game/pianeti.js';
import { isWorld } from '../src/game/ricca/scarica.js';
import { makeRace, step } from '../src/game/sim.js';
import { makeTrack } from '../src/game/track.js';
import { MOVER_NAMES, trackById, variant } from '../src/game/tracks.js';

const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
const crew = (n) => CHARS.slice(0, n).map((c) => ({ char: c.id, name: c.name, human: false }));
const maps = mapsOf(planetById('foresta'));

for (const [id, name, crossings, tags] of [['abisso', 'In fondo al mare', 11, ['4,8 km', 'Media', '18 salti', 'Poca gravità', 'Scorciatoia']], ['cuore', 'Il cuore della Terra', 14, ['3,9 km', 'Difficile', '20 salti', 'Scorciatoia']]]) {
  const def = trackById(id), t = makeTrack(def);
  test(`${id}: la scheda dice com'è, e l'ostacolo che si muove ha un nome`, () => {
    const m = maps.find((q) => q.id === id); assert.equal(m.name, name); assert.match(danger(m), /^Attenti a .{20,60}$/); assert.deepEqual(traits(m), tags); assert.ok(MOVER_NAMES[def.mover], def.mover);
  });
  test(`${id}: larga, senza strappi, e dove passa sopra sé stessa c'è posto per chi sta sotto`, () => {
    assert.ok(Math.min(...t.halves) >= 11.9); assert.ok(Math.max(...t.rise.map(Math.abs)) < 0.19); for (let i = 0; i < t.N; i++) { assert.ok(Math.abs(t.halves[i] - t.halves[(i + 1) % t.N]) < 0.4, `${i}`); assert.ok(1 / Math.max(1e-9, Math.abs(t.curv[i])) > t.walls[i] * 1.3, `curva a ${i}`); }
    const spots = []; for (let i = 0; i < t.N; i++) for (let j = i + 80; j < t.N; j++) { if (t.N - j + i < 80) continue; const far = Math.hypot(t.x[i] - t.x[j], t.z[i] - t.z[j]); if (far > t.walls[i] + t.walls[j] + 2) continue; const gap = Math.abs(t.hy[i] - t.hy[j]); assert.ok(gap > 11, `${i} e ${j} si toccano: ${gap.toFixed(1)} m`); if (far < 1.5 && !spots.some(([a, b]) => Math.abs(a - i) < 15 && Math.abs(b - j) < 15)) spots.push([i, j]); }
    assert.equal(spots.length, crossings, JSON.stringify(spots));
  });
  for (const [twist, n] of [['', 16], ['~notte', 4]]) test(`${id}: ${n} kart del computer arrivano tutti, senza cadere né saltare di piano ${twist && '(di notte)'}`, () => {
    const race = makeRace(makeTrack(variant(def, twist)), crew(n), { rng: rng(7) }); let last = race.karts.map((k) => k.dist);
    while (!race.over && race.time < 400) { step(race, []); race.karts.forEach((k, i) => { assert.ok(Math.abs(k.dist - last[i]) < 9, `salto a ${Math.round(k.dist)}`); last[i] = k.dist; }); } assert.ok(race.over && race.karts.every((k) => k.done), `${race.time}`);
  });
  test(`${id}: il mondo è sul sito, intero, leggero e fatto per questa strada; la scena di Blender è nel progetto`, () => {
    const w = mondi[id], file = readFileSync(new URL(`../public/mondi/${w.file}`, import.meta.url)); assert.ok(isWorld(id)); assert.equal(file.length, w.size); assert.equal(createHash('sha256').update(file).digest('hex'), w.sha256); assert.ok(file.length < 16e6, `${file.length}`);
    const all = gunzipSync(file); assert.ok(all.length < 40e6, `${all.length}`); const n = all.readUInt32LE(0); let at = 4 + n, info; for (const [f, size] of JSON.parse(all.subarray(4, 4 + n))) { if (f === `${id}.json`) info = JSON.parse(all.subarray(at, at + size)); at += size; }
    assert.ok(info.vivi.length >= 8, 'animali e macchine che si muovono'); assert.ok(info.umori.length >= 6, "l'aria cambia da un posto all'altro"); assert.ok(info.strati.length <= 18, `${info.strati.length} materiali`);
    for (const f of [`../modelli/terra/${id}.py`, `../modelli/terra/${id}.blend`, '../modelli/terra/percorsi.blend']) assert.ok(existsSync(new URL(f, import.meta.url)), f);
  });
}
test('in fondo al mare: si entra in acqua dal molo e se ne esce al porto, una volta a giro', () => {
  const t = makeTrack(trackById('abisso')); assert.equal(t.mare, 0); assert.equal(t.falls.length, 2); assert.ok(t.at(10, 0).y !== undefined); const under = Array.from({ length: t.N }, (_, i) => t.hy[i] < 0); let edges = 0; under.forEach((u, i) => { if (u !== under.at(i - 1)) edges++; }); assert.equal(edges, 2); assert.ok(under.filter(Boolean).length > t.N * 0.7, 'quasi tutta la gara è sott’acqua');
  const race = makeRace(t, crew(2), { rng: rng(2) }), wet = [0, 0]; while (!race.over && race.time < 400) { step(race, []); for (const e of race.events.splice(0)) if (e.type === 'cascata') wet[e.slot]++; } assert.deepEqual(wet, [6, 6]);
});
