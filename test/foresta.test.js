// La pista Foresta: strada larga, saliscendi, ponte, terreno. E le novità che valgono dappertutto: derapata a mano e fino a otto kart.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeTerrain } from '../src/game/ricca/terreno.js';
import { DT, HAND, MAX_KARTS, POINTS, SLIDE, makeRace, step } from '../src/game/sim.js';
import { finishCam } from '../src/game/replay.js';
import { makeTrack } from '../src/game/track.js';
import { TRACKS, trackById, variant } from '../src/game/tracks.js';

const def = trackById('foresta'), track = makeTrack(def), seeded = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
const CHARS = ['volpe', 'orso', 'rana', 'pinguino', 'leone', 'maiale', 'gatto', 'coniglio', 'elefante', 'panda', 'gufo', 'camaleonte', 'squalo', 'unicorno', 'scimmia', 'mucca'];
const crew = (n, humans = 0, aid) => Array.from({ length: n }, (_, i) => ({ char: CHARS[i], name: CHARS[i], human: i < humans, aid: i < humans ? aid : undefined }));

for (const def of TRACKS) test(`${def.id}: strada larga, partenza in piano, salite dolci`, () => {
  const track = makeTrack(def); assert.equal(track.half, 16); assert.ok(!track.flat && track.length > 1250 && track.length < 1550, `${track.length}`);
  for (let d = -30; d < 100; d += 2) for (const lat of [-track.wall, 0, track.wall]) assert.ok(Math.abs(track.at(d, lat).y) < 0.02, `${d} ${lat} ${track.at(d, lat).y}`);
  assert.ok(Math.max(...track.hy) - Math.min(...track.hy) > 6); assert.ok(Math.max(...track.rise.map(Math.abs)) < 0.13); assert.ok(Math.max(...track.tilt.map(Math.abs)) <= 0.2 + 1e-9);
});
test('foresta: le curve si inclinano verso l\'interno e la quota non fa gradini', () => {
  for (let i = 0; i < track.N; i++) if (Math.abs(track.curv[i]) > 0.012) assert.ok(track.tilt[i] * track.curv[i] < 0, `campione ${i}`); // curva a destra: il lato destro sta più in basso
  for (const lat of [-15, 0, 15]) { let was = null; for (let d = 0; d < track.length; d += 0.4) { const p = track.at(d, lat), i = track.locate(p.x, p.z, Math.round(d / track.step) % track.N), y = track.over(i, p.x, p.z); assert.ok(Math.abs(y - p.y) < 0.04, `${d} ${lat}: ${y} ${p.y}`); if (was !== null) assert.ok(Math.abs(y - was) < 0.12, `gradino a ${d}`); was = y; } }
});
test('foresta: chi guarda avanti in salita ha il muso in su, e allo specchio le quote restano quelle', () => {
  const i = track.rise.indexOf(Math.max(...track.rise)), h = Math.atan2(track.tx[i], track.tz[i]); assert.ok(track.lean(i, h)[0] < 0); assert.ok(track.lean(i, h + Math.PI)[0] > 0);
  const m = makeTrack(variant(def, '~specchio')); for (let f = 0; f < 1; f += 0.01) { const a = track.at(f * track.length, 9), b = m.at(f * m.length, -9); assert.ok(Math.abs(a.y - b.y) < 1e-6 && Math.abs(a.x + b.x) < 1e-6); } assert.equal(m.bridges[0].lake[0], -track.bridges[0].lake[0]);
});
test('foresta: il terreno resta sempre sotto la strada, sotto il ponte c\'è la gola e il fiume non la tocca', () => {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < track.N; i++) { x0 = Math.min(x0, track.x[i]); x1 = Math.max(x1, track.x[i]); z0 = Math.min(z0, track.z[i]); z1 = Math.max(z1, track.z[i]); }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, span = Math.max(x1 - x0, z1 - z0) + 300, n = 200, at = (i) => (i / (n - 1) - 0.5) * span, d = new Float32Array(n * n), who = new Uint16Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let m = 1e9; for (let k = 0; k < track.N; k += 5) { const q = (cx + at(i) - track.x[k]) ** 2 + (cz + at(j) - track.z[k]) ** 2; if (q < m) { m = q; who[j * n + i] = k; } } d[j * n + i] = Math.sqrt(m); }
  const dist = (x, z) => d[Math.round(((z - cz) / span + 0.5) * (n - 1)) * n + Math.round(((x - cx) / span + 0.5) * (n - 1))], steps = makeTerrain(track, { n, at, d, who, dist }, () => 0.5, { cx, cz, span }); let r; do r = steps.next(); while (!r.done); const T = r.value, [b] = track.bridges;
  for (let s = 0; s < track.length; s += 3) for (const lat of [-track.wall, -8, 0, 8, track.wall]) { const p = track.at(s, lat); assert.ok(T.raw(p.x, p.z) < p.y - 0.1, `il terreno buca la strada a ${s} ${lat}: ${T.raw(p.x, p.z)} ${p.y}`); assert.ok(Math.abs(T.ground(p.x, p.z) - p.y) < 0.05); }
  const mid = track.at((b.d0 + b.d1) / 2); assert.ok(mid.y - T.raw(mid.x, mid.z) > 14); for (const e of [b.d0 - 4, b.d1 + 4]) { const p = track.at(e); assert.ok(p.y - T.raw(p.x, p.z) < 3, `il ponte finisce nel vuoto: ${p.y - T.raw(p.x, p.z)}`); }
});

/** Un kart in curva a tutta velocità, che guida una persona con la derapata a mano. */
function fast(hand = true) {
  const t = makeTrack(trackById('prato')), race = makeRace(t, crew(1, 1, { hand }), { rng: seeded(5) }); race.boxes = []; race.movers = []; t.movers = []; race.time = 1; let i = 0; while (Math.abs(t.curv[i]) < 0.02) i++; i -= 12;
  const k = race.karts[0], p = t.at(i * t.step), side = Math.sign(t.curv[i + 14]); Object.assign(k, { x: p.x, z: p.z, ox: p.x, oz: p.z, h: p.h, oh: p.h, dir: p.h, idx: i, base: i, dist: i * t.step, lat: 0, v: 32 }); return { race, k, side };
}
const run = (race, sec, input) => { const ev = []; for (let i = 0; i < sec / DT; i++) { step(race, [input]); ev.push(...race.events.splice(0)); } return ev; };
test('derapata a mano: parte col tasto e lo sterzo, fa un saltello, tiene finché si tiene, e lasciandola spinge', () => {
  const { race, k, side } = fast(); assert.ok(!run(race, 0.25, { s: 0.5 * side, g: true, b: false }).some((e) => e.type === 'drift'), 'da sola non parte');
  const ev = run(race, 0.1, { s: 0.5 * side, g: false, b: true }); assert.equal(ev.filter((e) => e.type === 'drift').length, 1); assert.equal(k.drift, side); assert.ok(k.y > 0, 'saltello');
  const v = k.v; run(race, 1, { s: 0.3 * side, g: false, b: true }); assert.equal(k.drift, side); assert.ok(k.v > v * 0.85, 'il tasto da solo tiene anche il gas'); assert.ok(k.charge > SLIDE.small);
  const end = run(race, 0.05, { s: 0, g: true, b: false }); assert.equal(k.drift, 0); assert.ok(end.some((e) => e.type === 'boost')); assert.ok(k.boost > 0);
});
test('derapata a mano: tre spinte, più lunga la tieni più dura', () => {
  const push = [SLIDE.small + 0.05, SLIDE.big + 0.05, SLIDE.huge + 0.05].map((charge) => { const { race, k, side } = fast(); run(race, 0.1, { s: 0.5 * side, g: true, b: true }); k.charge = charge; run(race, DT, { s: 0, g: true, b: false }); return k.boost; }); assert.ok(push[0] > 0.4 && push[1] > push[0] + 0.3 && push[2] > push[1] + 0.3, `${push}`);
});
test('derapata a mano: dritto lo stesso tasto frena, e da piano non fa derapare', () => {
  const { race, k } = fast(); const v = k.v; const ev = run(race, 0.6 + HAND.wait - 0.16, { s: 0, g: true, b: true }); assert.ok(!ev.some((e) => e.type === 'drift')); assert.ok(k.v < v - 14, `${k.v}`);
  const slow = fast(); slow.k.v = 30 * HAND.speed * 0.6; assert.ok(!run(slow.race, 0.1, { s: 0.6 * slow.side, g: true, b: true }).some((e) => e.type === 'drift'));
});

test('sedici kart: ognuno ha il suo posto in griglia e i suoi punti', () => {
  assert.equal(MAX_KARTS, 16); assert.equal(CHARS.length, 16); assert.ok(POINTS.length >= MAX_KARTS); for (let i = 1; i < POINTS.length; i++) assert.ok(POINTS[i] <= POINTS[i - 1] && POINTS[i] > 0);
  for (const t of TRACKS) { const race = makeRace(makeTrack(t), crew(16), { rng: seeded(3) }); race.karts.forEach((a, i) => race.karts.forEach((b, j) => { if (j > i) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 3, `${t.id}: ${i} e ${j} si toccano`); })); assert.ok(race.karts.every((k) => Math.abs(k.lat) < race.track.half - 1)); }
});
for (const id of ['foresta', 'prato', 'vulcano']) test(`sedici computer su ${id}: finiscono tutti, senza restare fermi e senza capriole sul muro`, () => {
  for (const seed of [11, 47]) { const race = makeRace(makeTrack(trackById(id)), crew(16), { rng: seeded(seed) }); let n = 0; while (!race.over && race.time < 260) { step(race, []); for (const e of race.events.splice(0)) assert.notEqual(e.by, 'schianto'); n++; } assert.ok(race.over && race.karts.every((k) => k.done !== null), `${id} ${seed}`); assert.deepEqual(race.karts.map((k) => k.place).sort((a, b) => a - b), Array.from({ length: 16 }, (_, i) => i + 1)); }
});
test('da soli, senza computer: la gara si corre lo stesso', () => { const race = makeRace(track, crew(1, 1, { gas: true, steer: true, hand: true }), { rng: seeded(8), laps: 1 }); while (!race.over && race.time < 120) { step(race, [{ s: 0, g: true, b: false }]); race.events.length = 0; } assert.ok(race.karts[0].done !== null); assert.equal(race.karts[0].place, 1); });
test('foresta: la telecamera dell\'arrivo sta oltre il bordo della strada e guarda il kart alla quota giusta', () => {
  for (const id of ['foresta', 'prato']) { const t = makeTrack(trackById(id)); for (const d of [-60, -20, 0, 30]) { const p = t.at(d, 4), star = { x: p.x, z: p.z, y: 0, lat: 4 }, seen = {}, cam = { position: { set: (x, y, z) => Object.assign(seen, { x, y, z }) }, lookAt: (x, y, z) => Object.assign(seen, { ly: y }), updateProjectionMatrix() {} }; finishCam(t, star)(cam, 0, 1280, 720); assert.ok(Math.abs(seen.ly - 1.15 - p.y) < 0.05, `${id} ${d}`); const [, lat] = [0, Math.abs((seen.x - t.x[t.find(seen.x, seen.z)]) * -t.tz[t.find(seen.x, seen.z)] + (seen.z - t.z[t.find(seen.x, seen.z)]) * t.tx[t.find(seen.x, seen.z)])]; assert.ok(lat > t.half && lat < t.wall + 1, `${id}: ${lat}`); } }
});
