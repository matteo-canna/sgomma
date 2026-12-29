// Strade che passano sopra sé stesse e che cambiano larghezza: chi sta su un piano non tocca chi sta sull'altro.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHARS } from '../src/game/characters.js';
import { DT, makeRace, step, useItem } from '../src/game/sim.js';
import { makeTrack } from '../src/game/track.js';
import { TRACKS, variant } from '../src/game/tracks.js';

const base = { id: 'otto', name: 'Otto', theme: 'prato', half: 18, wall: 22, pace: 1, soft: 20, grip: 1, pads: [], ramps: [], movers: [], mover: null };
// Un otto: al centro (0,0) una strada passa sopra l'altra.
const otto = { ...base, points: [[-300, -120], [0, 0], [300, 120], [420, 0], [300, -120], [0, 0], [-300, 120], [-420, 0]], hills: [[0, 0], [0.125, 0], [0.375, 14], [0.625, 14], [0.875, 0]], widths: [[0, 18, 22], [0.3, 11, 12.5], [0.6, 24, 27], [0.9, 18, 22]], lands: [[0, 'terra'], [0.3, 'legno'], [0.6, 'foglie']] };
const track = makeTrack(otto), crew = (n) => CHARS.slice(0, n).map((c) => ({ char: c.id, name: c.name, human: false }));
/** Le due distanze a cui si passa per il centro. */
const cross = (() => { const near = []; for (let i = 0; i < track.N; i++) if (Math.hypot(track.x[i], track.z[i]) < 1.2) near.push(i); const a = near[0], b = near.find((i) => i - a > 50); return [a, b].map((i) => i * track.step); })();
const put = (k, d, v = 0) => { const p = track.at(d); Object.assign(k, { x: p.x, z: p.z, ox: p.x, oz: p.z, h: p.h, dir: p.h, idx: Math.round(d / track.step), base: Math.round(d / track.step), dist: d, lat: 0, v, spin: 0, safe: 0, item: null }); };
const rivals = (mode = 'gara', more = {}) => { const race = makeRace(track, crew(2), { rng: () => 0.5, mode, ...more }); race.time = 1; race.boxes = []; put(race.karts[0], cross[1]); put(race.karts[1], cross[0] + 150); return race; };

test('larghezza: segue i valori dati, passa morbida da uno all’altro, ed è la barriera vera', () => {
  const at = (f) => track.roomAt(f * track.length), near = (a, b, e = 0.6) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`);
  near(at(0.3).half, 11); near(at(0.3).wall, 12.5); near(at(0.6).half, 24); near(at(0.45).half, 17.5, 1); assert.equal(track.halves.length, track.N); assert.ok(track.walls.every((w, i) => w > track.halves[i]));
  for (let i = 1; i < track.N; i++) assert.ok(Math.abs(track.walls[i] - track.walls[i - 1]) < 0.25, `scalino a ${i}`);
  const race = rivals(), k = race.karts[1]; put(k, 0.3 * track.length, 30); k.h += 0.8; k.dir = k.h; k.auto = false; for (let i = 0; i < 90; i++) { step(race, [undefined, { s: 0, g: true, b: false }]); assert.ok(Math.abs(k.lat) <= track.roomAt(k.dist).wall + 0.6, `${k.lat}`); }
});
test('larghezza: allo specchio è la stessa, e le piste di sempre restano a larghezza fissa', () => {
  const m = makeTrack(variant(otto, '~specchio')); assert.deepEqual([...m.halves], [...track.halves]); assert.equal(m.landAt(0.4 * m.length), 'legno');
  for (const d of TRACKS) { const t = makeTrack(d); assert.ok(t.halves.every((h) => h === t.half) && t.walls.every((w) => w === t.wall), d.id); assert.equal(t.landAt(100), null); }
});
test('terreni: ogni punto del giro ha il suo', () => { for (const [f, id] of [[0.1, 'terra'], [0.31, 'legno'], [0.59, 'legno'], [0.7, 'foglie'], [0.99, 'foglie'], [1.1, 'terra'], [-0.05, 'foglie']]) assert.equal(track.landAt(f * track.length), id, `${f}`); });
test('piani: i due passaggi al centro sono staccati, due punti vicini no', () => { assert.ok(track.split(...cross)); assert.ok(!track.split(cross[0], cross[0] + 6)); assert.ok(track.split(cross[0] + track.length * 2, cross[1] + track.length)); });

const here = (d) => { const p = track.at(d); return { x: p.x, z: p.z, d, lat: 0, owner: 1, life: 9, arm: 0, id: 900 }; };
for (const [what, list, more] of [['buccia', 'peels'], ['colla', 'glues'], ['pacco finto', 'fakes'], ['bomba', 'bombs', { y: 0.7, vy: 0 }], ['scatola', 'boxes', { off: 0 }]]) test(`piani: ${what} di sotto non tocca chi passa di sopra, e sullo stesso piano sì`, () => {
  for (const same of [false, true]) { const race = rivals(), k = race.karts[0]; race[list] = [{ ...here(cross[same ? 1 : 0]), ...more }]; for (let i = 0; i < 3; i++) step(race, []); const hurt = k.spin > 0 || k.glued > 0 || k.roll > 0; assert.equal(hurt, same, `${what} ${same}`); }
});
test('piani: lo scoppio di una bomba resta sul suo piano', () => { const race = rivals(), k = race.karts[0]; race.bombs = [{ ...here(cross[0]), y: 0.7, vy: 0, life: DT / 2 }]; step(race, []); assert.equal(race.bombs.length, 0); assert.equal(k.spin, 0); });
test('piani: il razzo che passa di sotto non prende chi sta di sopra', () => { const race = rivals(), k = race.karts[0]; race.rockets = [{ id: 901, d: cross[0] - 4, lat: 0, owner: 1, life: 3, x: 0, z: 0, h: 0 }]; for (let i = 0; i < 12; i++) step(race, []); assert.equal(k.spin, 0); });
test('piani: il Soffio non sposta chi sta sull’altra strada, ma chi è vicino sulla stessa sì', () => {
  const blow = (near) => { const race = rivals(), [k, o] = race.karts; if (near) put(o, k.dist - 6); else put(o, cross[0]); o.item = 'soffio'; o.roll = 0; race.events = []; useItem(race, o); return race.events.some((e) => e.type === 'blown'); };
  assert.equal(blow(false), false); assert.equal(blow(true), true);
});
test('piani: stelle e corona si prendono solo dalla strada su cui stanno', () => {
  for (const same of [false, true]) {
    const s = rivals('stelle', { schemes: [[{ f: 0.02, lat: 0, punti: 1 }]] }), a = s.karts[0]; s.stars = [{ ...here(cross[same ? 1 : 0]), punti: 1, off: 0 }]; step(s, []); assert.equal(a.pts > 0, same, `stella ${same}`);
    const c = rivals('corona'), b = c.karts[0]; Object.assign(c.crown, { ...here(cross[same ? 1 : 0]), holder: null, lock: 0 }); step(c, []); assert.equal(c.crown.holder === b.slot, same, `corona ${same}`);
  }
});
test('strettoie: le file di scatole e le stelle stanno sempre sulla strada', () => {
  const race = makeRace(track, crew(2), { rng: () => 0.5, caos: 2 }); assert.ok(race.boxes.length > 10); for (const b of race.boxes) assert.ok(Math.abs(b.lat) <= track.roomAt(b.d).half - 2, `${b.d} ${b.lat}`);
  const s = makeRace(track, crew(2), { rng: () => 0.5, mode: 'stelle', schemes: [[0.05, 0.3, 0.35, 0.6].flatMap((f) => [-6, 6].map((lat) => ({ f, lat, punti: 1 })))] }); for (const b of s.stars) assert.ok(Math.abs(b.lat) <= track.roomAt(b.d).half - 1, `${b.d} ${b.lat}`);
});
