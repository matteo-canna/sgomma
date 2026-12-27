// Il Grande albero, prima mappa del pianeta Foresta: lunga il doppio delle altre, modellata in Blender e scaricata a parte.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import mondi from '../src/contenuti/mondi.json' with { type: 'json' };
import { CHARS } from '../src/game/characters.js';
import { allMaps, danger, howMany, mapsOf, planetById, traits } from '../src/game/pianeti.js';
import { bring, openWorld } from '../src/game/ricca/scarica.js';
import { unpack } from '../src/game/ricca/stretto.js';
import { makeRace, step } from '../src/game/sim.js';
import { makeTrack } from '../src/game/track.js';
import { PLANET_TRACKS, TRACKS, trackById, variant } from '../src/game/tracks.js';

const def = trackById('albero'), track = makeTrack(def), rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
const crew = (n) => CHARS.slice(0, n).map((c) => ({ char: c.id, name: c.name, human: false }));
const finish = (t, n, seed) => { const race = makeRace(t, crew(n), { rng: rng(seed) }); while (!race.over && race.time < 330) step(race, []); return race; };

test('albero: sta solo nel pianeta Foresta, senza rampe né ostacoli, e la scheda lo dice', () => {
  assert.ok(PLANET_TRACKS.includes(def) && !TRACKS.includes(def)); const p = planetById('foresta'), [m] = mapsOf(p);
  assert.deepEqual(allMaps(p), ['albero']); assert.equal(howMany(p), '1 mappa'); assert.equal(m.name, 'Grande albero');
  assert.equal(def.ramps.length + def.movers.length, 0); assert.equal(def.pads.length, 12); assert.equal(danger(m), 'Nessun ostacolo: solo turbo'); assert.deepEqual(traits(m), ['3 km', 'Media']);
});
test('albero: strada larga, partenza in piano, salite dolci, curve larghe, tratti separati', () => {
  assert.equal(track.half, 20); assert.ok(track.length > 2900 && track.length < 3100, `${track.length}`);
  for (let d = -30; d <= 60; d += 2) /* poi comincia a salire, come nel disegno */ for (const lat of [-track.wall, 0, track.wall]) assert.ok(Math.abs(track.at(d, lat).y) < 0.02, `${d} ${lat} ${track.at(d, lat).y}`);
  assert.ok(Math.max(...track.rise.map(Math.abs)) < 0.13); assert.ok(Math.max(...track.tilt.map(Math.abs)) <= 0.2 + 1e-9); assert.ok(1 / Math.max(...track.curv.map(Math.abs)) > track.wall);
  let sep = Infinity; for (let i = 0; i < track.N; i += 2) for (let j = i + 90; j < track.N; j += 2) if (track.N - j + i >= 90) sep = Math.min(sep, Math.hypot(track.x[i] - track.x[j], track.z[i] - track.z[j])); assert.ok(sep > track.wall * 2 + 2, `distanza ${sep}`);
});
test('albero: quattro kart del computer finiscono 20 gare', () => { for (let s = 1; s <= 20; s++) { const r = finish(track, 4, s); assert.ok(r.over && r.karts.every((k) => k.done), `gara ${s} non finita`); assert.deepEqual(r.karts.map((k) => k.place).sort(), [1, 2, 3, 4]); } });
test('albero: allo specchio, di notte e in sedici si arriva tutti', () => {
  for (const [t, n] of [[makeTrack(variant(def, '~specchio')), 4], [makeTrack(variant(def, '~notte')), 4], [track, 16]]) { const r = finish(t, n, 8); assert.ok(r.over && r.karts.every((k) => k.done), `${t.id} ${n}`); }
});

const w = mondi.albero, file = readFileSync(new URL(`../public/mondi/${w.file}`, import.meta.url));
test('mondi: il file sul sito è quello che il gioco si aspetta, intero e sotto il massimo di Cloudflare', () => {
  assert.equal(file.length, w.size); assert.equal(createHash('sha256').update(file).digest('hex'), w.sha256); assert.ok(file.length < 25 * 1024 * 1024); assert.ok(w.file.includes(w.sha256.slice(0, 8))); assert.ok(gunzipSync(file).length < 40e6);
});
test('mondi: senza rete lo dice, un file rovinato si rifiuta, e poi riprovando arriva', async (t) => {
  let asked = 0; const parts = [], reply = (body) => async () => { asked++; if (!body) throw new TypeError('senza rete'); return new Response(body); };
  t.mock.method(globalThis, 'fetch', reply(null)); await assert.rejects(bring('albero'));
  const bad = Buffer.from(file); bad[5000] ^= 1; globalThis.fetch.mock.mockImplementation(reply(bad)); await assert.rejects(bring('albero'), /rovinato/);
  globalThis.fetch.mock.mockImplementation(reply(Buffer.from('<!doctype html>'))); await assert.rejects(bring('albero'), /incompleto/);
  globalThis.fetch.mock.mockImplementation(reply(file)); asked = 0; const [a, b] = await Promise.all([bring('albero', (n) => parts.push(n)), bring('albero')]); assert.equal(asked, 1); assert.equal(a, b); assert.equal(parts.at(-1), 1);
  const all = await openWorld('albero'), info = JSON.parse(new TextDecoder().decode(all['albero.json'])); assert.equal(Object.keys(all).filter((n) => n.startsWith('strato')).length, info.strati.length); assert.ok(all['albero.bin'].byteLength > 1e6); for (const f of info.foto) if (f.f !== 'cascata') assert.ok(all[f.f], f.f);
});
test('kart di serie: il file sul sito è intero e contiene i pezzi che il gioco monta', async (t) => {
  const c = mondi.classico, data = readFileSync(new URL(`../public/mondi/${c.file}`, import.meta.url)); assert.equal(data.length, c.size); assert.equal(createHash('sha256').update(data).digest('hex'), c.sha256); assert.ok(data.length < 2e6);
  t.mock.method(globalThis, 'fetch', async () => new Response(data)); const all = await openWorld('classico'); for (const k of ['colore', 'materia', 'rilievo']) assert.ok(all[`classico-${k}.webp`].byteLength > 1e4, k);
  const parts = unpack(gunzipSync(new Uint8Array(all['classico.gz.json']))); assert.deepEqual(Object.keys(parts).sort(), ['Motore', 'Ruota', 'Scocca', 'Volante']); for (const [k, p] of Object.entries(parts)) assert.ok(p.l > 0 && p.l < p.i.length, `${k}: manca la versione da lontano`);
});
