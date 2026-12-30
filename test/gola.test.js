// La gola, seconda mappa di Pianeta Terra: la strada passa sei volte sopra sé stessa e si stringe in alcuni punti.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import mondi from '../src/contenuti/mondi.json' with { type: 'json' };
import { CHARS } from '../src/game/characters.js';
import { danger, mapsOf, planetById, traits } from '../src/game/pianeti.js';
import { isWorld } from '../src/game/ricca/scarica.js';
import { makeRace, step } from '../src/game/sim.js';
import { makeTrack } from '../src/game/track.js';
import { trackById, variant } from '../src/game/tracks.js';

const def = trackById('gola'), track = makeTrack(def), rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
const crew = (n) => CHARS.slice(0, n).map((c) => ({ char: c.id, name: c.name, human: false }));
/** Dove la strada passa sopra sé stessa: [campione, campione], con il primo che viene prima nel giro. */
const crossings = (() => { const out = []; for (let i = 0; i < track.N; i++) for (let j = i + 80; j < track.N; j++) if (track.N - j + i >= 80 && Math.hypot(track.x[i] - track.x[j], track.z[i] - track.z[j]) < 1.5 && !out.some(([a, b]) => Math.abs(a - i) < 15 && Math.abs(b - j) < 15)) out.push([i, j]); return out; })();

test('gola: seconda mappa di Pianeta Terra, con i suoi salti e la sua scorciatoia', () => {
  const m = mapsOf(planetById('foresta'))[1]; assert.equal(m.name, 'La gola'); assert.equal(def.ramps.length + def.movers.length, 0); assert.equal(danger(m), 'Attenti a radici, gradini e fossati'); assert.deepEqual(traits(m), ['4 km', 'Difficile', '9 salti', 'Scorciatoia']);
});
test('gola: sei incroci, sempre con spazio per passare sotto, su almeno quattro piani', () => {
  assert.equal(crossings.length, 6); for (const [i, j] of crossings) assert.ok(Math.abs(track.hy[i] - track.hy[j]) > 11.5, `${i} ${j}`);
  assert.ok(Math.max(...track.hy) - Math.min(...track.hy) > 40); assert.ok(new Set(crossings.flat().map((i) => Math.round(track.hy[i] / 10))).size >= 4);
  for (let i = 0; i < track.N; i += 3) for (let j = i + 80; j < track.N; j += 3) if (track.N - j + i >= 80 && Math.hypot(track.x[i] - track.x[j], track.z[i] - track.z[j]) < track.walls[i] + track.walls[j] + 4) assert.ok(Math.abs(track.hy[i] - track.hy[j]) > 11, `${i} e ${j} si toccano`);
});
test('gola: larga quasi ovunque, più stretta in qualche punto, mai all\'improvviso', () => {
  const h = [...track.halves]; assert.ok(Math.min(...h) >= 11 && Math.min(...h) < 12); assert.ok(h.filter((v) => v >= 16.9).length > track.N * 0.45); let runs = 0; h.forEach((v, i) => { if (v < 15 && h.at(i - 1) >= 15) runs++; }); assert.equal(runs, 6);
  h.forEach((v, i) => { assert.ok(Math.abs(v - h.at(i - 1)) < 0.4, `campione ${i}`); assert.ok(track.walls[i] > v); }); assert.ok(Math.max(...track.rise.map(Math.abs)) < 0.13); assert.ok(1 / Math.max(...track.curv.map(Math.abs)) > 40);
  for (let i = 0; i < track.N; i += 40) assert.equal(track.roomAt(i * track.step).half, h[i]);
});
test('gola: chi sta sopra non prende le cose di chi sta sotto', () => {
  for (const [i, j] of crossings) for (const [here, there] of [[i, j], [j, i]]) for (const same of [false, true]) {
    const race = makeRace(track, crew(2), { rng: rng(1) }); while (race.time < 0.1) step(race, []); const k = race.karts[0], d = (same ? here : there) * track.step, p = track.at(here * track.step, 0);
    Object.assign(k, { x: p.x, z: p.z, h: p.h, idx: here, base: here, dist: here * track.step, lat: 0, v: 0, y: 0, safe: 0, spin: 0 }); Object.assign(race.karts[1], { x: 1e4, z: 1e4 }); race.peels = [{ id: 999, x: p.x, z: p.z, d, owner: 1, arm: 0, life: 9 }]; step(race, []);
    assert.equal(k.spin > 0, same, `incrocio ${i}/${j}, ${same ? 'stesso piano' : 'altro piano'}`);
  }
});
for (const [twist, n, seeds] of [['', 4, [1, 2, 3, 4, 5, 6]], ['~notte', 4, [8]], ['', 16, [9]]]) test(`gola: ${n} kart del computer arrivano tutti, senza cadere né saltare di piano (${twist || 'di giorno'})`, () => {
  const t = makeTrack(variant(def, twist)); for (const s of seeds) {
    const race = makeRace(t, crew(n), { rng: rng(s) }); let last = race.karts.map((k) => k.dist);
    while (!race.over && race.time < 330) { step(race, []); race.karts.forEach((k, i) => { assert.ok(Math.abs(k.dist - last[i]) < 6, `gara ${s}: salto a ${Math.round(k.dist)}`); last[i] = k.dist; }); }
    assert.ok(race.over && race.karts.every((k) => k.done), `gara ${s} non finita`);
  }
});
test('gola: il mondo è sul sito, intero, sotto il massimo di Cloudflare, e fatto per questa strada', () => {
  const w = mondi.gola, file = readFileSync(new URL(`../public/mondi/${w.file}`, import.meta.url)); assert.ok(isWorld('gola')); assert.equal(file.length, w.size); assert.equal(createHash('sha256').update(file).digest('hex'), w.sha256); assert.ok(file.length < 12e6); assert.ok(gunzipSync(file).length < 40e6);
});
