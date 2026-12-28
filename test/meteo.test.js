// Il cielo delle gare sul pianeta Formula: cambia piano, è diverso di gara in gara, e tocca la guida solo quando piove.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import FORMULA from '../src/contenuti/formula.json' with { type: 'json' };
import { CHARS } from '../src/game/characters.js';
import { SKIES, pickSky, skiesFor, skyAt } from '../src/game/meteo.js';
import { recipeOf } from '../src/game/ricca/ricette.js';
import { makeRace, step } from '../src/game/sim.js';
import { makeTrack } from '../src/game/track.js';

const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
test('meteo: ogni cielo resta fra 0 e 1 e non fa salti', () => {
  for (const name of Object.keys(SKIES)) { let was = skyAt(name, 0); for (let p = 0; p <= 1.001; p += 0.01) { const now = skyAt(name, p); for (const [k, v] of Object.entries(now)) { assert.ok(v >= 0 && v <= 1, `${name} ${k} ${v}`); assert.ok(Math.abs(v - was[k]) < 0.14, `${name} ${k} a ${p.toFixed(2)}`); } if (now.rain > 0.05) assert.ok(now.grey > 0.4, `${name}: piove col sole`); was = now; } }
  assert.deepEqual(skyAt('boh', 0.5), skyAt('sereno', 0.5)); assert.equal(skyAt('temporale', 0.1).rain, 0); assert.ok(skyAt('temporale', 0.7).wet > 0.95); assert.ok(skyAt('schiarita', 1).rain === 0 && skyAt('schiarita', 1).grey === 0); assert.ok(skyAt('tramonto', 0).gold === 0 && skyAt('tramonto', 1).gold === 1);
});
test('meteo: nel deserto non piove, di notte niente tramonto, e due gare di fila non hanno lo stesso maltempo', () => {
  for (const id of ['lusail', 'yasmarina']) assert.ok(!Object.keys(skiesFor(id)).some((k) => ['pioggia', 'temporale', 'schiarita'].includes(k))); assert.ok(!('tramonto' in skiesFor('singapore', { night: true })) && !('nuvole' in skiesFor('singapore', { night: true }))); assert.equal(skiesFor('yasmarina', { late: true }).tramonto, 0);
  const r = rng(9), seen = {}; let last = null, wet = 0; for (let i = 0; i < 4000; i++) { const s = pickSky('spa', {}, last, r); assert.ok(SKIES[s]); if (s !== 'sereno') assert.notEqual(s, last); seen[s] = (seen[s] ?? 0) + 1; if (skyAt(s, 0.4).rain > 0.2 || skyAt(s, 0.1).rain > 0.2) wet++; last = s; } assert.equal(Object.keys(seen).length, 6); assert.ok(wet / 4000 > 0.2 && wet / 4000 < 0.5, `${wet / 4000}`);
});
test('tinta: ogni circuito ha la sua, tutte diverse e mai forti', () => {
  const seen = new Set(); for (const t of FORMULA) { const { tinta } = recipeOf(makeTrack(t)); assert.equal(tinta.length, 4, t.id); for (const v of [...tinta[0], ...tinta[1]]) assert.ok(v > 0.88 && v < 1.16, t.id); assert.ok(tinta[2] > 0.9 && tinta[2] < 1.2 && tinta[3] >= 0 && tinta[3] < 0.25); seen.add(JSON.stringify(tinta)); } assert.equal(seen.size, FORMULA.length);
});
test('finché non piove il cielo non tocca la guida; con la pioggia si va più piano', () => {
  const t = makeTrack(FORMULA.find((x) => x.id === 'spielberg')), run = (sky) => { const r = makeRace(t, CHARS.slice(0, 4).map((c) => ({ char: c.id, name: c.name, human: false })), { rng: rng(4), laps: 1, sky }); while (r.karts.some((k) => k.done === null) && r.time < 120) step(r, []); return r.karts.map((k) => k.done); }; assert.deepEqual(run('sereno'), run('tramonto')); assert.deepEqual(run('sereno'), run('nuvole')); const [a, b] = [run('sereno'), run('pioggia')]; assert.ok(b.every((x, i) => x > a[i]), `${a} / ${b}`);
});
test('effetti: gli interruttori sono spenti fuori dal pianeta Formula', () => { const src = readFileSync(new URL('../src/game/ricca/atmosfera.js', import.meta.url), 'utf8'); assert.match(src, /on = \(name\) => live && !muted && FX\[name\]/); assert.match(src, /live = !!W\.f1/); });
