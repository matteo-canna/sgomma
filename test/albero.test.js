// Il Grande albero, prima mappa di Pianeta Terra: strada su più piani, larghezza che cambia, sei terreni; il mondo si scarica a parte.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import { NEAR, pour } from '../scripts/lontani.mjs';
import pieces from '../src/contenuti/lontani.json' with { type: 'json' };
import mondi from '../src/contenuti/mondi.json' with { type: 'json' };
import { atlasesOf } from '../src/game/ricca/ricette.js';
import { CHARS } from '../src/game/characters.js';
import { allMaps, danger, howMany, mapsOf, planetById, traits } from '../src/game/pianeti.js';
import { bring, isWorld, openWorld } from '../src/game/ricca/scarica.js';
import { unpack } from '../src/game/ricca/stretto.js';
import { makeRace, step } from '../src/game/sim.js';
import { makeTrack } from '../src/game/track.js';
import { PLANET_TRACKS, TRACKS, trackById, variant } from '../src/game/tracks.js';

const def = trackById('albero'), track = makeTrack(def), rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
const crew = (n) => CHARS.slice(0, n).map((c) => ({ char: c.id, name: c.name, human: false }));
const finish = (t, n, seed) => { const race = makeRace(t, crew(n), { rng: rng(seed) }); while (!race.over && race.time < 330) step(race, []); return race; };

test('albero: sta solo su Pianeta Terra, con i suoi salti e la sua scorciatoia, e la scheda lo dice', () => {
  assert.ok(PLANET_TRACKS.includes(def) && !TRACKS.includes(def)); const p = planetById('foresta'), [m] = mapsOf(p);
  assert.deepEqual(allMaps(p), ['albero', 'gola', 'abisso', 'cuore']); assert.equal(howMany(p), '4 mappe'); assert.equal(m.name, 'Grande albero');
  assert.equal(def.ramps.length + def.movers.length, 0); assert.equal(def.pads.length, 12); assert.equal(danger(m), 'Attenti a radici, gradini e fossati'); assert.deepEqual(traits(m), ['3,8 km', 'Media', '11 salti', 'Scorciatoia']);
});
test('albero: partenza in piano, salite dolci, curve più larghe della strada', () => {
  assert.ok(track.length > 3700 && track.length < 3850, `${track.length}`);
  for (let d = -30; d <= 60; d += 2) for (const lat of [-track.roomAt(d).wall, 0, track.roomAt(d).wall]) assert.ok(Math.abs(track.at(d, lat).y) < 0.02, `${d} ${lat} ${track.at(d, lat).y}`);
  assert.ok(Math.max(...track.rise.map(Math.abs)) < 0.13); assert.ok(Math.max(...track.tilt.map(Math.abs)) <= 0.2 + 1e-9); for (let i = 0; i < track.N; i++) assert.ok(1 / Math.max(1e-9, Math.abs(track.curv[i])) > track.walls[i] * 1.5, `${i}`);
});
test('albero: la strada si stringe e si allarga, su sei terreni che cambiano solo aspetto', () => {
  const { halves, walls } = track; assert.ok(Math.min(...halves) >= 12.4 && Math.min(...halves) < 13.5, 'mai meno di 25 metri'); assert.ok(Math.max(...halves) > 23); for (let i = 0; i < track.N; i++) { assert.ok(walls[i] > halves[i] + 1); assert.ok(Math.abs(halves[i] - halves[(i + 1) % track.N]) < 0.2, `${i}: gradino`); }
  assert.deepEqual([...new Set(track.lands.map((l) => l[1]))].sort(), ['corteccia', 'foglie', 'funghi', 'legno', 'pietra', 'terra']); assert.equal(track.landAt(0), 'terra'); assert.equal(track.landAt(700), 'pietra'); assert.equal(track.landAt(1300), 'legno'); assert.equal(track.landAt(1900), 'foglie'); assert.equal(track.landAt(2600 + track.length), 'funghi');
  const run = (d) => { const r = makeRace(makeTrack(d), crew(4), { rng: rng(3) }); while (r.time < 60) step(r, []); return r.karts.map((k) => [k.x, k.z, k.v]); }; assert.deepEqual(run(def), run({ ...def, lands: undefined }));
});
test('albero: la strada passa sopra sé stessa quattro volte, sempre con spazio per chi sta sotto', () => {
  const spots = []; for (let i = 0; i < track.N; i += 3) for (let j = i + 60; j < track.N; j += 3) { if (track.N - j + i < 60 || Math.hypot(track.x[i] - track.x[j], track.z[i] - track.z[j]) > track.walls[i] + track.walls[j] + 2) continue; const gap = Math.abs(track.hy[i] - track.hy[j]); assert.ok(gap > 14, `${i} ${j}: ${gap}`); assert.ok(track.split(i * track.step, j * track.step)); if (!spots.some(([a, b]) => Math.abs(a - i) < 200 && Math.abs(b - j) < 200)) spots.push([i, j]); }
  assert.equal(spots.length, 4, JSON.stringify(spots));
});
test('albero: chi passa sotto la cascata lo fa sentire, una volta a giro', () => {
  assert.equal(track.falls.length, 1); assert.equal(track.landAt(track.falls[0]), 'pietra'); const race = makeRace(track, crew(2), { rng: rng(2) }), wet = [0, 0]; while (race.time < 150) { step(race, []); for (const e of race.events.splice(0)) if (e.type === 'cascata') { wet[e.slot]++; assert.ok(Math.abs((e.d % track.length) - track.falls[0]) < 3); } } assert.deepEqual(wet, [3, 3]);
});
test('albero: quattro kart del computer finiscono 20 gare', () => { for (let s = 1; s <= 20; s++) { const r = finish(track, 4, s); assert.ok(r.over && r.karts.every((k) => k.done), `gara ${s} non finita`); assert.deepEqual(r.karts.map((k) => k.place).sort(), [1, 2, 3, 4]); } });
test('albero: di notte e in sedici si arriva tutti', () => {
  for (const [t, n] of [[makeTrack(variant(def, '~notte')), 4], [track, 16]]) { const r = finish(t, n, 8); assert.ok(r.over && r.karts.every((k) => k.done), `${t.id} ${n}`); }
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
  const all = await openWorld('albero'), info = JSON.parse(new TextDecoder().decode(all['albero.json'])); assert.equal(Object.keys(all).filter((n) => n.startsWith('strato')).length, 1 + Math.max(...info.strati.map((k) => k[7]))); assert.ok(all['albero.bin'].byteLength > 1e6); for (const f of info.foto) if (f.f.endsWith('.webp')) assert.ok(all[f.f], f.f);
  info.pista.forEach(([x, y, z, wall], i) => { const k = i * 90; assert.ok(Math.hypot(track.x[k] - x, track.hy[k] - y, track.z[k] - z, track.walls[k] - wall) < 0.05, `mondo fatto per un altro percorso: rifallo con modelli/albero (${k})`); });
});
test('file da scaricare: elenco aggiornato, interi, e per ogni pilota, mappa, kart e pianeta', async () => {
  const kept = JSON.stringify(pieces), now = pour(); assert.equal(JSON.stringify(now), kept, 'lancia `npm test` e carica anche src/contenuti/lontani.json');
  for (const [id, p] of Object.entries(pieces)) { const data = readFileSync(new URL(`../public/mondi/${p.file}`, import.meta.url)); assert.equal(data.length, p.size, id); assert.equal(createHash('sha256').update(data).digest('hex'), p.sha256, id); assert.ok(data.length < 4e6, id); }
  for (const c of CHARS) assert.ok(pieces[c.id], c.id); for (const t of TRACKS) for (const a of atlasesOf(makeTrack(t))) assert.ok(pieces[a] || NEAR.includes(a), `${t.id}: ${a}`); for (const id of ['classico', 'vasca', 'cappelli', 'pianeta-foresta']) assert.ok(pieces[id], id);
  assert.ok(isWorld('albero')); for (const t of TRACKS) assert.ok(!isWorld(t.id), `${t.id}: senza rete si deve poter correre lo stesso`);
  const code = readFileSync(new URL('../src/game/ricca/modelli.js', import.meta.url), 'utf8'); assert.ok(code.includes(`{${NEAR.join(',')}}`), 'NEAR e modelli.js non dicono gli stessi nomi');
});
test('kart di serie: ci sono i pezzi che il gioco monta', async (t) => {
  const data = readFileSync(new URL(`../public/mondi/${pieces.classico.file}`, import.meta.url)); t.mock.method(globalThis, 'fetch', async () => new Response(data)); const all = await openWorld('classico'); for (const k of ['colore', 'materia', 'rilievo']) assert.ok(all[`classico-${k}.webp`].byteLength > 1e4, k);
  const parts = unpack(gunzipSync(new Uint8Array(all['classico.gz.json']))); assert.deepEqual(Object.keys(parts).sort(), ['Motore', 'Ruota', 'Scocca', 'Volante']); for (const [k, p] of Object.entries(parts)) assert.ok(p.l > 0 && p.l < p.i.length, `${k}: manca la versione da lontano`);
});
test('mondi: le due mappe di Pianeta Terra hanno pelli, rilievo e modelli completi', () => {
  for (const id of ['albero', 'gola']) {
    const data = gunzipSync(readFileSync(new URL(`../public/mondi/${mondi[id].file}`, import.meta.url))), size = data.readUInt32LE(0), files = new Map(JSON.parse(data.subarray(4, 4 + size).toString())); let at = 4 + size, info; for (const [n, l] of files) { if (n === `${id}.json`) info = JSON.parse(data.subarray(at, at + l).toString()); at += l; }
    const count = info.strati.length, pics = 1 + Math.max(...info.strati.map((k) => k[7])); for (let i = 0; i < pics; i++) for (const n of ['strato', 'rilievo']) assert.ok(files.get(`${n}${String(i).padStart(2, '0')}.webp`) > 1000, `${id}: ${n} ${i}`);
    assert.equal(info.ruoli.grana.length, count); for (const k of [info.ruoli.fronda, info.ruoli.ghiaia, ...info.ruoli.terra]) assert.ok(k < count, id); assert.ok(info.strati.every((k) => k[0] > 0 && k[1] > 0 && k[6] >= 1), id);
    // ogni albero ha i modelli vicini e quelli lontani, negli stessi posti e con lo scambio alla stessa distanza: mai doppio, mai assente
    const near = info.tipi.filter((d) => d.nome.startsWith('Albero') && !d.da); assert.equal(near.length, 8, id); for (const d of near) { const far = info.tipi.find((o) => o.nome === `${d.nome} lontano`); assert.deepEqual(far.l, d.l, d.nome); assert.equal(far.da, d.fino); assert.ok(d.cut && far.cut); assert.ok(d.l.every((a) => /^#[0-9a-f]{6}$/.test(a[6])), d.nome); }
  }
});
