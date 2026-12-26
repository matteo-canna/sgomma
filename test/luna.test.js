import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHARS } from '../src/game/characters.js';
import { DT, makeRace, step } from '../src/game/sim.js';
import { makeTrack } from '../src/game/track.js';
import { TRACKS } from '../src/game/tracks.js';

/** Quanto resta in aria un kart che prende la prima rampa della Luna, con la gravità indicata. */
function hang(gravity) {
  const t = makeTrack({ ...TRACKS.find((d) => d.id === 'formaggio'), gravity }); t.movers = [];
  const race = makeRace(t, CHARS.slice(0, 1).map((c) => ({ char: c.id, name: c.name, human: false })), { rng: () => 0.5 }), k = race.karts[0], r = t.at(0.115 * t.length - 12, -3);
  race.boxes = []; race.time = 1; Object.assign(k, { x: r.x, z: r.z, h: r.h, dir: r.h, v: 28, vx: Math.sin(r.h) * 28, vz: Math.cos(r.h) * 28, dist: 0.115 * t.length - 12, lat: -3, idx: Math.round((0.115 * t.length - 12) / t.step), base: Math.round((0.115 * t.length - 12) / t.step) });
  let air = 0; for (let i = 0; i < 3 / DT; i++) { step(race, []); if (k.y > 0.05) air += DT; } return air;
}
test('sulla Luna di Formaggio si vola più a lungo che altrove', () => { const moon = hang(0.6), earth = hang(1); assert.ok(earth > 0.2, `${earth}`); assert.ok(moon > earth * 1.25, `${moon} ${earth}`); });
test('solo la Luna ha la gravità ridotta', () => assert.deepEqual(TRACKS.filter((d) => makeTrack(d).gravity !== 1).map((d) => d.id), ['formaggio']));
