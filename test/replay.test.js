import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHARS } from '../src/game/characters.js';
import { TAKE, makeReplay } from '../src/game/replay.js';
import { DT, makeRace, step } from '../src/game/sim.js';
import { makeTrack } from '../src/game/track.js';
import { trackById } from '../src/game/tracks.js';

const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const play = () => { const race = makeRace(makeTrack(), CHARS.slice(0, 4).map((c, i) => ({ char: c.id, name: c.name, human: i === 2 })), { rng: rng(4), laps: 1 }); race.karts[2].aid = { gas: true, steer: true }; const tape = makeReplay(race); while (!race.over) { step(race, [null, null, { s: 0, g: true, b: false }]); race.events.length = 0; tape.record(); } return { race, tape }; };
test('replay: rimette in scena gli ultimi secondi e poi lascia la gara com\'era', () => {
  const { race, tape } = play(), final = JSON.stringify(race.karts), order = race.karts.map((k) => k.done), film = tape.start(); let n = 0, from = null, to = null, jump = 0, was = null; assert.equal(tape.star, race.karts[2]);
  while (film.play(DT)) { n++; from ??= race.time; to = race.time; const k = tape.star; if (was) jump = Math.max(jump, Math.hypot(k.x - was[0], k.z - was[1])); was = [k.x, k.z]; }
  assert.ok(to - from > TAKE.before * 0.9 && to - from < TAKE.before + TAKE.after + 0.1, `${to - from}`); assert.ok(n * DT > 7 && n * DT < 14, `dura ${n * DT}`); assert.ok(jump < 0.6, `scatto di ${jump} m`);
  assert.equal(JSON.stringify(race.karts), final); assert.deepEqual(race.karts.map((k) => k.done), order);
});
test('replay: saltandolo a metà la classifica non cambia', () => { const { race, tape } = play(), final = JSON.stringify(race.karts), film = tape.start(); for (let i = 0; i < 100; i++) film.play(DT); assert.notEqual(JSON.stringify(race.karts), final); film.stop(); assert.equal(JSON.stringify(race.karts), final); });
test('replay: se nessuna persona è arrivata non c\'è niente da rivedere', () => { const race = makeRace(makeTrack(), CHARS.slice(0, 4).map((c) => ({ char: c.id, name: c.name, human: false })), { rng: rng(4) }), tape = makeReplay(race); for (let i = 0; i < 600; i++) { step(race, []); tape.record(); } assert.equal(tape.star, null); });
test('replay: dove la strada passa sopra sé stessa i kart rivisti stanno sul loro piano', () => {
  const T = makeTrack(trackById('cuore')), race = makeRace(T, CHARS.slice(0, 4).map((c, i) => ({ char: c.id, name: c.name, human: i === 0 })), { rng: rng(4), laps: 1 }); race.karts[0].aid = { gas: true, steer: true }; const tape = makeReplay(race);
  while (race.karts[0].done === null && race.time < 300) { step(race, [{ s: 0, g: true, b: false }]); tape.record(); } for (let i = 0; i < 60 * 20; i++) { step(race, []); tape.record(); } // dopo l'arrivo si va avanti: la gara è lontana da ciò che si rivede
  const film = tape.start(); let n = 0; while (film.play(DT)) for (const k of race.karts) { n++; const p = T.at(k.dist, k.lat); assert.ok(Math.hypot(k.x - p.x, k.z - p.z) < 40, `${Math.round(k.dist)} m: il kart è a ${Math.round(Math.hypot(k.x - p.x, k.z - p.z))} m da lì`); } assert.ok(n > 400);
});
