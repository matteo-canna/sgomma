import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHARS } from '../src/game/characters.js';
import { DT, K, makeRace, step } from '../src/game/sim.js';
import { CUT, makeTrack } from '../src/game/track.js';
import { TRACKS, variant } from '../src/game/tracks.js';

const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const WITH = TRACKS.filter((t) => t.cuts), make = (t, humans = 0, seed = 5, o = {}) => makeRace(t, CHARS.slice(0, 4).map((c, i) => ({ char: c.id, name: c.name, human: i < humans })), { rng: rng(seed), ...o });
const put = (race, k, d, lat = 0) => { const p = race.track.at(d, lat); Object.assign(k, { x: p.x, z: p.z, h: p.h, dir: p.h, dist: d, lat, base: Math.round(d / race.track.step), idx: Math.round(d / race.track.step) % race.track.N }); };
test('scorciatoie su sei piste', () => assert.deepEqual(WITH.map((t) => t.id).sort(), ['circo', 'deserto', 'giungla', 'prato', 'spiaggia', 'vulcano']));
for (const def of WITH) for (const twist of ['', '~specchio']) test(`scorciatoia di ${def.id}${twist}: più corta di almeno 12 metri, larga il giusto, lontana dal resto della pista`, () => {
  const t = makeTrack(variant(def, twist)); for (const c of t.cuts) {
    assert.ok(c.d1 - c.d0 - c.len >= 12, `${c.d1 - c.d0 - c.len}`); assert.ok(CUT.half * 2 >= 6 && CUT.half * 2 <= 8);
    for (let s = 0; s <= c.len; s += 3) { const x = c.x + c.fx * s, z = c.z + c.fz * s; for (let i = 0; i < t.N; i += 2) { const d = i * t.step; if (d > c.d0 - 60 && d < c.d1 + 60) continue; assert.ok(Math.hypot(t.x[i] - x, t.z[i] - z) > 22, `troppo vicina a ${d | 0} m`); } }
  }
});
/** Una persona che segue la strada da lontano, con o senza taglio; `off` = quanto sbaglia la mira. */
function lap(def, cut, off = 0) {
  const t = makeTrack(def); t.movers = []; const race = make(t, 1), [k] = race.karts, c = t.cuts[0]; race.boxes = []; race.karts.slice(1).forEach((o, i) => put(race, o, t.length * 0.5 + i * 9 + 200)); race.karts.slice(1).forEach((o) => { o.done = 1; }); race.time = 1; put(race, k, c.d0 - 95); k.v = 30 * K; let ev = [], T = 0; const goal = c.d1 + 40;
  while (k.dist < goal && T < 30) { T += DT; const [s] = t.along(c, k.x, k.z), look = 9 + k.v * 0.42 / K, a = cut && s > -46 && s < c.len - 6 ? { x: c.x + c.fx * (s + 13) - c.fz * off, z: c.z + c.fz * (s + 13) + c.fx * off } : t.at(k.dist + look, cut && k.dist < c.d0 ? -c.side * 4 : c.side * 5), e = Math.atan2(Math.sin(Math.atan2(a.x - k.x, a.z - k.z) - k.h), Math.cos(Math.atan2(a.x - k.x, a.z - k.z) - k.h)); step(race, [{ s: Math.max(-1, Math.min(1, -e * 2.6)), g: true, b: false }]); ev.push(...race.events.splice(0)); }
  return { T, ok: ev.some((e) => e.type === 'cut'), miss: ev.some((e) => e.type === 'cutmiss'), ev };
}
for (const def of WITH) test(`${def.id}: conviene a chi la centra, non a chi la sbaglia`, () => {
  const road = lap(def, false), good = lap(def, true), bad = lap(def, true, 9); console.log(def.id, 'strada', road.T.toFixed(2), 'scorciatoia', good.T.toFixed(2), 'sbagliata', bad.T.toFixed(2)); assert.ok(good.ok); assert.ok(good.T < road.T - 0.15 / K, `${good.T} ${road.T}`); assert.ok(!bad.ok && bad.T > road.T, `${bad.T} ${road.T}`);
});
for (const def of WITH) test(`${def.id}: il computer ci prova ogni tanto, non si perde e i giri tornano`, () => {
  let cut = 0, miss = 0; for (let s = 1; s <= 10; s++) { const race = make(makeTrack(def), 0, s * 41); let was = race.karts.map((k) => k.dist); while (!race.over && race.time < 260) { step(race, []); for (const e of race.events.splice(0)) { if (e.type === 'cut') cut++; if (e.type === 'cutmiss') miss++; } race.karts.forEach((k, i) => { assert.ok(Math.abs(k.dist - was[i]) < 6, `salto di ${k.dist - was[i]} m`); was[i] = k.dist; }); } assert.ok(race.over && race.karts.every((k) => k.done !== null)); }
  console.log(def.id, 'riuscite', cut / 10, 'sbagliate', miss / 10, 'per gara'); assert.ok(cut >= 5 && cut <= 50, `${cut}`); assert.ok(miss < cut);
});
