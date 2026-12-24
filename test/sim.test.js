import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHARS as ALL } from '../src/game/characters.js';
import { DT, IDLE, makeRace, step, useItem } from '../src/game/sim.js';
import { makeTrack } from '../src/game/track.js';
import { TRACKS } from '../src/game/tracks.js';

const CHARS = ALL.slice(0, 4), track = makeTrack(), ITEMS = ['turbo', 'olio', 'razzo', 'scudo', 'bomba', 'fulmine', 'vernice', 'capogiro'];
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const grid = (humans = 0) => CHARS.map((c, i) => ({ char: c.id, name: c.name, human: i < humans }));
const run = (race, sec, input = () => []) => { const ev = []; for (let t = 0; t < sec && !race.over; t += DT) { step(race, input(race)); ev.push(...race.events.splice(0)); } return ev; };
const go = (race) => run(race, 3.7);

for (const def of TRACKS) test(`pista ${def.id}: curve larghe, tratti separati, rampe sul dritto`, () => {
  const track = makeTrack(def);
  const r = 1 / Math.max(...track.curv.map(Math.abs));
  let sep = Infinity;
  for (let i = 0; i < track.N; i += 2) for (let j = i + 90; j < track.N; j += 2) {
    if (track.N - j + i < 90) continue;
    sep = Math.min(sep, Math.hypot(track.x[i] - track.x[j], track.z[i] - track.z[j]));
  }
  console.log(`lunghezza ${track.length.toFixed(0)} m, raggio minimo ${r.toFixed(1)}, distanza minima ${sep.toFixed(1)}`);
  assert.ok(r > track.wall, `raggio ${r}`);
  assert.ok(sep > track.wall * 2 + 2, `distanza ${sep}`);
  for (const o of track.ramps) for (let d = 0; d < 28; d++) assert.ok(Math.abs(track.curv[Math.round(o.d + d) % track.N]) < 0.013, `rampa ${o.f} in curva a +${d}`);
});

for (const def of TRACKS) test(`pista ${def.id}: quattro kart del computer finiscono 20 gare`, () => {
  const track = makeTrack(def), times = [], seen = {};
  for (let s = 1; s <= 20; s++) {
    const race = makeRace(track, grid(), { rng: rng(s) });
    for (const e of run(race, 240)) { const n = e.type === 'use' ? e.item : e.type; seen[n] = (seen[n] ?? 0) + 1; }
    assert.ok(race.over, `gara ${s} non finita`);
    assert.deepEqual(race.karts.map((k) => k.place).sort(), [1, 2, 3, 4]);
    for (const k of race.karts) { assert.ok(Number.isFinite(k.x + k.z + k.v)); times.push(k.done); }
  }
  console.log(`tempi gara ${Math.min(...times).toFixed(1)}–${Math.max(...times).toFixed(1)} s`, JSON.stringify(seen));
  for (const n of [...ITEMS, 'land', 'boost']) assert.ok(seen[n] > 0, `mai visto: ${n}`);
});

test('nessuno parte prima del via e il gas fa avanzare', () => {
  const race = makeRace(track, grid(1)), k = race.karts[0], d = k.dist, gas = () => [{ s: 0, g: true, b: false }];
  run(race, 3, gas); assert.ok(Math.abs(k.dist - d) < 0.5);
  run(race, 3, gas); assert.ok(k.dist > d + 20);
});

test('sterzare a destra porta a destra', () => {
  const race = makeRace(track, grid(1)), k = race.karts[0]; go(race);
  run(race, 1.2, () => [{ s: 0, g: true, b: false }]);
  const lat = k.lat; run(race, 0.8, () => [{ s: 0.6, g: true, b: false }]);
  assert.ok(k.lat > lat + 0.5, `${lat} -> ${k.lat}`);
});

test('derapata: caricata e rilasciata dà il turbo', () => {
  const race = makeRace(track, grid(1)), k = race.karts[0]; go(race);
  race.karts.slice(1).forEach((o) => { o.stats = { ...o.stats, speed: 0.01 }; });
  run(race, 1.7, () => [{ s: 0, g: true, b: false }]);
  run(race, 1.1, () => [{ s: 0.5, g: true, b: true }]);
  assert.equal(k.drift, 1);
  const ev = run(race, 0.05, () => [{ s: 0, g: true, b: false }]);
  assert.ok(ev.some((e) => e.type === 'boost' && e.slot === 0)); assert.ok(k.boost > 0);
});

test('contro la barriera si resta dentro la pista e si può ripartire', () => {
  const race = makeRace(track, grid(1)), k = race.karts[0]; go(race);
  for (let i = 0; i < 60 * 25; i++) { step(race, [{ s: Math.sin(i / 40) > -0.3 ? 1 : -1, g: true, b: i % 200 > 120 }]); assert.ok(Math.abs(k.lat) <= track.wall + 0.6, `lat ${k.lat}`); }
});

test('guidare al contrario non fa guadagnare giri', () => {
  const race = makeRace(track, grid(1)), k = race.karts[0]; go(race);
  const p = track.at(30); Object.assign(k, { h: p.h + Math.PI, dir: p.h + Math.PI });
  run(race, 12, () => { const q = track.at(k.dist - 14); const e = Math.atan2(q.x - k.x, q.z - k.z) - k.h; return [{ s: -Math.max(-1, Math.min(1, Math.atan2(Math.sin(e), Math.cos(e)) * 2.5)), g: true, b: false }]; });
  assert.ok(k.dist < -100, `dist ${k.dist}`); assert.equal(k.lap, 1); assert.ok(k.wrong > 0);
});

test('oggetti: olio e razzo mandano in testacoda, il turbo accelera', () => {
  const race = makeRace(track, grid(2)), [a, b] = race.karts; go(race);
  race.karts.slice(2).forEach((o) => { o.stats = { ...o.stats, speed: 0.01 }; });
  const gas = { s: 0, g: true, b: false };
  a.item = 'razzo';
  // b davanti, a dietro
  const pa = track.at(60), pb = track.at(85); Object.assign(a, { ...pa, dir: pa.h, idx: 60, base: 60 }); Object.assign(b, { ...pb, dir: pb.h, idx: 85, base: 85 });
  run(race, 0.02, () => [gas, gas]); useItem(race, a);
  assert.ok(run(race, 2, () => [gas, gas]).some((e) => e.type === 'hit' && e.slot === 1));
  b.spin = b.safe = 0; b.item = 'olio'; useItem(race, b);
  const o = race.oils[0]; Object.assign(a, { x: o.x, z: o.z, idx: track.locate(o.x, o.z, b.idx), base: undefined, spin: 0, safe: 0 });
  assert.ok(run(race, 0.05, () => [IDLE, IDLE]).some((e) => e.type === 'hit' && e.slot === 0));
  a.spin = 0; a.v = 20; a.item = 'turbo'; useItem(race, a); run(race, 0.5, () => [gas, IDLE]); assert.ok(a.v > 30);
});

test('la gara termina 40 s dopo il primo umano anche se un altro è fermo', () => {
  const race = makeRace(track, grid(2), { laps: 1, rng: rng(3) }); race.karts[0].auto = true;
  run(race, 200, () => [IDLE, IDLE]);
  assert.ok(race.over); assert.equal(race.karts[1].done, null);
});

const pair = (use) => {
  const race = makeRace(track, grid(4)), [a, b] = race.karts; go(race);
  const put = (k, i) => { const p = track.at(i); Object.assign(k, { ...p, dir: p.h, idx: i, base: i, v: 0, spin: 0, safe: 0 }); };
  race.karts.forEach((k, i) => put(k, [60, 90, 20, 10][i])); run(race, 0.02);
  if (use) { a.item = use; useItem(race, a); }
  return { race, a, b, put };
};

test('scudo: ferma un colpo solo', () => {
  const { race, a, b } = pair('scudo'); assert.ok(a.shield > 0);
  b.item = 'fulmine'; useItem(race, b);
  assert.equal(a.small, 0); assert.equal(a.shield, 0); assert.ok(race.karts[2].small > 0); assert.equal(b.small, 0);
  b.item = 'fulmine'; useItem(race, b); assert.ok(a.small > 0);
});

test('bomba lanciata in corsa: cade davanti, non addosso a chi la tira', () => {
  const { race, a, b, put } = pair(); put(b, 300); a.v = 33; a.item = 'bomba'; useItem(race, a);
  const ev = run(race, 1.7, () => [{ s: 0, g: true, b: false }]), boom = ev.find((e) => e.type === 'boom');
  assert.ok(boom); assert.ok(!ev.some((e) => e.type === 'hit' && e.slot === 0));
});

test('bomba: vola avanti ed esplode su chi è vicino', () => {
  const { race, b, put } = pair(); put(b, 80); const a = race.karts[0]; a.item = 'bomba'; useItem(race, a);
  const ev = run(race, 2);
  const boom = ev.find((e) => e.type === 'boom'); assert.ok(boom?.big);
  assert.ok(ev.some((e) => e.type === 'hit' && e.slot === 1)); assert.equal(race.bombs.length, 0);
});

test('vernice colpisce tutti gli altri, capogiro solo chi sta davanti e inverte lo sterzo', () => {
  const v = pair('vernice'); assert.deepEqual(v.race.karts.map((k) => k.paint > 0), [false, true, true, true]);
  const { race, b, put } = pair('capogiro'); assert.deepEqual(race.karts.map((k) => k.dizzy > 0), [false, true, false, false]);
  put(b, 90); b.v = 15; const lat = b.lat; run(race, 0.8, () => [IDLE, { s: 1, g: true, b: false }]);
  assert.ok(b.lat < lat - 0.5, `${lat} -> ${b.lat}`);
});

test('rampa: si vola, si atterra e si riceve la spinta', () => {
  const { race, a, put } = pair(), r = track.ramps[0]; put(a, Math.round(r.d) - 12); a.v = 32;
  let top = 0; const ev = run(race, 2, () => { top = Math.max(top, a.y); return [{ s: 0, g: true, b: false }]; });
  assert.ok(top > 1.8, `altezza ${top}`); assert.equal(a.y, 0); assert.ok(ev.some((e) => e.type === 'land'));
});

test('chi è rimpicciolito va più piano e viene travolto', () => {
  const { race, a, b, put } = pair(); b.small = 4; put(a, 88);
  assert.ok(run(race, 0.1).some((e) => e.type === 'hit' && e.slot === 1));
});
