import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHARS as ALL } from '../src/game/characters.js';
import { DT, IDLE, K, TOP, makeRace, step, threat, useItem } from '../src/game/sim.js';
import { makeTrack } from '../src/game/track.js';
import { TRACKS } from '../src/game/tracks.js';

const CHARS = ALL.slice(0, 4), track = makeTrack(), ITEMS = ['turbo', 'banana', 'razzo', 'scudo', 'bomba', 'fulmine', 'vernice', 'capogiro', 'pacco', 'colla'];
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

/** Un kart lanciato a tutta velocità all'ingresso della prima curva; gli altri tre lontani e lenti. */
const bendAt = (from = 0) => { let i = from; while (Math.abs(track.curv[i % track.N]) < 0.012) i++; return i; };
const fast = (n = 1, back = 14) => {
  const race = makeRace(track, grid(n)), at = bendAt(100), side = Math.sign(track.curv[at]); go(race);
  race.karts.forEach((k, i) => { const j = i < n ? at - back - i * 9 : 20 + i * 12, p = track.at(j * track.step); Object.assign(k, { x: p.x, z: p.z, h: p.h, dir: p.h, idx: j, base: j, dist: j * track.step, lat: 0, v: i < n ? TOP * k.stats.speed : 0, spin: 0, safe: 0, boost: 0 }); if (i >= n) k.stats = { ...k.stats, speed: 0.01 }; });
  return { race, k: race.karts[0], side };
};
test('derapata: parte da sola in curva a tutta velocità e alla fine spinge', () => {
  const { race, k, side } = fast(), ev = run(race, 1.6 / K, () => [{ s: 0.45 * side, g: true, b: false }]);
  assert.ok(ev.some((e) => e.type === 'drift' && e.slot === 0)); assert.equal(k.drift, side); assert.ok(!ev.some((e) => e.type === 'boost' && e.slot === 0));
  const end = run(race, 0.3, () => [{ s: 0, g: true, b: false }]); assert.equal(k.drift, 0); assert.ok(end.some((e) => e.type === 'boost' && e.slot === 0));
});
test('derapata: non parte sul dritto, piano, sterzando dalla parte sbagliata o frenando', () => {
  const none = (race, input) => assert.ok(!run(race, 0.7, () => [input]).some((e) => e.type === 'drift' && e.slot === 0));
  { const { race, k, side } = fast(); k.v = 18; none(race, { s: 0.45 * side, g: false, b: false }); }
  { const { race, side } = fast(); none(race, { s: -0.45 * side, g: true, b: false }); }
  { const { race, side } = fast(); none(race, { s: 0.45 * side, g: true, b: true }); }
  const race = makeRace(track, grid(1)), k = race.karts[0]; go(race); k.v = TOP; none(race, { s: 0.4, g: true, b: false });
});
test('freno: frena e basta', () => { const { race, k, side } = fast(); const v = k.v; run(race, 0.4, () => [{ s: 0.5 * side, g: true, b: true }]); assert.ok(k.v < v - 12); assert.equal(k.drift, 0); });
test('contro la barriera si rimbalza e basta: mai una capriola, nemmeno derapando', () => {
  for (const drift of [1, 0]) {
    const { race, k, side } = fast(), i = k.idx, d = track.wall - 1.4; Object.assign(k, { x: k.x + track.tz[i] * side * d, z: k.z - track.tx[i] * side * d, h: k.h + side * 0.5, dir: k.dir + side * 0.5, drift: drift * side, charge: 1 });
    const v = k.v, ev = run(race, 0.4, () => [{ s: 0, g: true, b: false }]); assert.ok(!ev.some((e) => e.type === 'hit')); assert.equal(k.spin, 0);
    assert.equal(ev.filter((e) => e.type === 'bump' && e.wall === -side).length, 1); assert.equal(k.drift, 0); assert.ok(k.v > v * 0.6, `${v} -> ${k.v}`); assert.ok(Math.abs(k.lat) < track.wall - 2, `lat ${k.lat}`);
  }
});
/** Due kart sul rettilineo: `gap` metri fra loro lungo la pista, `lat` di lato; le velocità; quanto dura la prova. */
function clash({ gap = 0, lat = 0, va = 30, vb = 30, aim = 0, drift = 0, sec = 0.6 }) {
  const race = makeRace(track, grid(2)), [a, b] = race.karts; go(race); race.boxes = []; race.movers = []; race.karts.slice(2).forEach((o) => { const p = track.at(400 + o.slot * 20); Object.assign(o, { x: p.x, z: p.z }); }); b.stats = a.stats = { ...a.stats };
  const put = (k, d, l, v, turn = 0) => { const p = track.at(d, l); Object.assign(k, { x: p.x, z: p.z, h: p.h - turn, dir: p.h - turn, idx: Math.round(d / track.step), base: Math.round(d / track.step), dist: d, lat: l, v, boost: 0, spin: 0 }); }; put(a, 30, 0, va, aim); put(b, 30 + gap, lat, vb); a.drift = drift;
  const alone = makeRace(track, grid(1)), c = alone.karts[0]; go(alone); alone.boxes = []; alone.movers = []; alone.karts.slice(1).forEach((o) => { const p = track.at(400 + o.slot * 20); Object.assign(o, { x: p.x, z: p.z }); }); c.stats = a.stats; put(c, 30, 0, va, aim); c.drift = drift;
  const gas = { s: 0, g: true, b: false }, ev = run(race, sec, () => [gas, gas]); run(alone, sec, () => [gas]); return { a, b, c, ev };
}
test('sportellata di lato: ci si allarga tutti e due, nessuno gira e nessuno rallenta', () => {
  const { a, b, c, ev } = clash({ lat: 2.2, aim: 0.2 }); assert.ok(b.lat > 3, `${b.lat}`); assert.ok(ev.some((e) => e.type === 'bump' && e.slot === 0 && e.other === 1)); assert.ok(!ev.some((e) => e.type === 'hit')); assert.ok(a.v > c.v - 0.3, `${a.v} ${c.v}`); assert.equal(a.spin + b.spin, 0);
});
test('sportellata derapando: niente capriola, si continua', () => { const { a, b, c, ev } = clash({ lat: 2.3, va: 34, vb: 24, gap: 1.5, aim: 0.3, drift: 1 }); assert.ok(!ev.some((e) => e.type === 'hit')); assert.equal(a.spin + b.spin, 0); assert.ok(a.v > c.v - 0.3); });
test('tamponamento: chi sta dietro non rallenta e scivola di fianco, chi sta davanti prende una spintina', () => {
  const { a, b, c, ev } = clash({ gap: 3.4, va: 34, vb: 24, lat: 0.1, sec: 1 }); assert.ok(!ev.some((e) => e.type === 'hit')); assert.ok(a.v > c.v - 0.3, `${a.v} ${c.v}`); assert.ok(c.dist - a.dist < 0.6, `perde ${c.dist - a.dist} m`); assert.ok(Math.abs(b.lat - a.lat) > 1.5, `${b.lat - a.lat}`); assert.ok(a.dist > b.dist);
});
test('sportellata leggera: lo spostamento resta piccolo, e chi pesa meno si sposta di più', () => {
  const race = makeRace(track, grid(2)), [a, b] = race.karts; go(race); race.movers = []; race.karts.slice(2).forEach((o) => { const p = track.at(400 + o.slot * 20); Object.assign(o, { x: p.x, z: p.z }); }); for (const [k, l, mass] of [[a, 0, 1.6], [b, 2.3, 0.8]]) { const p = track.at(30, l); Object.assign(k, { x: p.x, z: p.z, h: p.h, dir: p.h, idx: Math.round(30 / track.step), base: Math.round(30 / track.step), v: 30, stats: { ...k.stats, mass } }); }
  run(race, 0.8, () => [{ s: 0, g: true, b: false }, { s: 0, g: true, b: false }]); const da = -a.lat, db = b.lat - 2.3; assert.ok(db > da * 1.5 && db < 2.5 && da > 0.1, `${da} ${db}`);
});
test('scia: chi sta dietro va più forte, chi è di lato o troppo lontano no', () => {
  const top = (gap, lat) => { const race = makeRace(track, grid(2)), [a, b] = race.karts; go(race); race.karts.slice(2).forEach((o) => { o.stats = { ...o.stats, speed: 0.01 }; }); b.stats = a.stats;
    const put = (k, d, l) => { const p = track.at(d, l); Object.assign(k, { x: p.x, z: p.z, h: p.h, dir: p.h, idx: Math.round(d), base: Math.round(d), dist: d, lat: l, v: 32 * a.stats.speed, boost: 0 }); }; put(a, 20 + gap, 0); put(b, 20, lat);
    const ev = run(race, 1.2, () => [{ s: 0, g: true, b: false }, { s: 0, g: true, b: false }]); return { extra: b.v - a.v, tow: ev.some((e) => e.type === 'tow' && e.slot === 1), first: a.tow }; };
  const near = top(10, 0); assert.ok(near.tow && near.extra > 1.5, `+${near.extra}`); assert.equal(near.first, 0);
  for (const [g, l] of [[10, 4], [30, 0]]) { const o = top(g, l); assert.ok(!o.tow && Math.abs(o.extra) < 0.3, `${g} ${l} +${o.extra}`); }
});
test('sensibilità: sterzo oltre 1 stringe di più, ma non oltre il limite', () => {
  const turn = (s) => { const race = makeRace(track, grid(1)), k = race.karts[0]; go(race); k.v = 12; const h = k.h; run(race, 0.5, () => [{ s, g: true, b: false }]); return Math.abs(Math.atan2(Math.sin(k.h - h), Math.cos(k.h - h))); };
  assert.ok(turn(0.6) < turn(1) && turn(1) < turn(1.3)); assert.equal(turn(1.3), turn(9));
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

test('oggetti: banana e razzo mandano in testacoda, il turbo accelera', () => {
  const race = makeRace(track, grid(2)), [a, b] = race.karts; go(race);
  race.karts.slice(2).forEach((o) => { o.stats = { ...o.stats, speed: 0.01 }; });
  const gas = { s: 0, g: true, b: false };
  a.item = 'razzo';
  // b davanti, a dietro
  const pa = track.at(60), pb = track.at(85); Object.assign(a, { ...pa, dir: pa.h, idx: 60, base: 60 }); Object.assign(b, { ...pb, dir: pb.h, idx: 85, base: 85 });
  run(race, 0.02, () => [gas, gas]); useItem(race, a);
  assert.ok(run(race, 2, () => [gas, gas]).some((e) => e.type === 'hit' && e.slot === 1));
  b.spin = b.safe = 0; b.item = 'banana'; useItem(race, b);
  const o = race.peels[0]; Object.assign(a, { x: o.x, z: o.z, idx: track.locate(o.x, o.z, b.idx), base: undefined, spin: 0, safe: 0 });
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

test('bomba: resta dove la si lascia, dietro al kart, e non fa male a chi se ne va', () => {
  const { race, a, b, put } = pair(); put(b, 300); put(race.karts[2], 200); put(race.karts[3], 220); a.v = 33; const from = a.dist; a.item = 'bomba'; useItem(race, a); const o = race.bombs[0], at = { x: o.x, z: o.z }; assert.ok(o.d < from);
  const early = run(race, 3.5, () => [{ s: 0, g: true, b: false }]); assert.ok(!early.some((e) => e.type === 'boom')); assert.ok(Math.hypot(o.x - at.x, o.z - at.z) < 0.01 && o.y < 1.2);
  const ev = run(race, 1, () => [{ s: 0, g: true, b: false }]); assert.ok(ev.some((e) => e.type === 'boom' && e.big)); assert.ok(!ev.some((e) => e.type === 'hit')); assert.equal(race.bombs.length, 0);
});
test('bomba: scoppia su chi insegue, prima del tempo', () => {
  const { race, a, b, put } = pair(); put(race.karts[2], 200); put(race.karts[3], 220); put(b, 35); b.v = 30; a.v = 33; a.item = 'bomba'; useItem(race, a);
  const ev = run(race, 1.6, () => [{ s: 0, g: true, b: false }, { s: 0, g: true, b: false }]); assert.ok(ev.some((e) => e.type === 'hit' && e.slot === 1)); assert.ok(!ev.some((e) => e.type === 'hit' && e.slot === 0));
});
test('bomba: chi la posa e resta fermo lì salta anche lui', () => { const { race, a, b, put } = pair(); put(b, 300); a.item = 'bomba'; useItem(race, a); assert.ok(run(race, 4.3).some((e) => e.type === 'hit' && e.slot === 0)); });
test('banana e bomba cadono sulla strada percorsa, anche in derapata col muso di traverso', () => {
  for (const item of ['banana', 'bomba', 'colla', 'pacco']) { const { race, a } = pair(); a.h = a.dir + 0.9; a.item = item; useItem(race, a); const o = [...race.peels, ...race.bombs, ...race.glues, ...race.fakes][0]; assert.ok(Math.abs(Math.hypot(o.x - a.x, o.z - a.z) - 4.2) < 0.01, item); const side = (o.x - a.x) * Math.cos(a.dir) - (o.z - a.z) * Math.sin(a.dir); assert.ok(Math.abs(side) < 0.01, `${item} ${side}`); }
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

/** Due kart fermi sul dritto, l'altro a `ahead` metri; gli altri due lontani. */
const duel = (ahead, v = 30) => {
  const race = makeRace(track, grid(4)); go(race); race.movers.forEach((m) => { m.amp = 0; m.lat0 = 99; }); race.boxes = [];
  const put = (k, d, lat, v) => { const p = track.at(d, lat); Object.assign(k, { x: p.x, z: p.z, ox: p.x, oz: p.z, h: p.h, dir: p.h, v, idx: (Math.round(d / track.step) + track.N) % track.N, dist: d, base: Math.round(d / track.step), lat, y: 0, vy: 0, safe: 0 }); };
  put(race.karts[0], 20, 0, v); put(race.karts[1], 20 + ahead, 0, 0); put(race.karts[2], -60, -5, 0); put(race.karts[3], -70, 5, 0);
  return { race, a: race.karts[0], b: race.karts[1], put };
};
const use = (race, k, item) => { k.item = item; k.roll = 0; useItem(race, k); };

test('pacco finto: chi lo prende gira, chi l\'ha posato riceve la spinta e non ci casca mai', () => {
  const { race, a, b, put } = duel(300); use(race, a, 'pacco'); const o = race.fakes[0]; put(a, o.d, 0, 0); run(race, 2, () => []); assert.equal(race.fakes.length, 1); put(a, 200, 0, 20);
  put(b, o.d, 0, 0); const ev = run(race, DT * 2); assert.ok(ev.some((e) => e.type === 'hit' && e.slot === 1 && e.by === 'pacco')); assert.ok(ev.some((e) => e.type === 'prank' && e.slot === 0 && e.to === 1)); assert.ok(a.boost > 0.9); assert.equal(race.fakes.length, 0); assert.equal(b.item, null);
});
test('pacco finto: lo scudo lo apre senza danni e lo scherzo non riesce', () => { const { race, a, b, put } = duel(300); use(race, a, 'pacco'); put(b, race.fakes[0].d, 0, 0); b.shield = 9; const ev = run(race, DT * 2); assert.ok(!ev.some((e) => e.type === 'hit' || e.type === 'prank')); assert.equal(b.shield, 0); assert.equal(race.fakes.length, 0); });
test('colla: rallenta senza testacoda, non chi la posa, sparisce da sola e lo scudo la pulisce', () => {
  const { race, a, b, put } = duel(300); use(race, a, 'colla'); assert.equal(race.glues.length, 1);
  run(race, 1, () => [{ s: 0, g: true, b: false }]); assert.equal(a.glued, 0);
  put(b, race.glues[0].d - 12, 0, TOP); const ev = run(race, 0.9 / K, () => [{}, { s: 0, g: true, b: false }].map((x) => ({ s: 0, g: false, b: false, ...x })));
  assert.equal(ev.filter((e) => e.type === 'glue').length, 1); assert.ok(b.v < 24 * K && b.spin === 0, `velocità ${b.v}`);
  run(race, 3, () => [IDLE, { s: 0, g: true, b: false }]); assert.equal(b.glued, 0); assert.ok(b.v > 26, `ripresa ${b.v}`);
  put(b, race.glues[0].d, 0, 20); b.shield = 9; run(race, DT * 2); assert.equal(race.glues.length, 0); assert.ok(b.shield === 0 && b.glued === 0);
  const again = duel(300); use(again.race, again.a, 'colla'); run(again.race, 14.2, () => [{ s: 0, g: true, b: false }]); assert.equal(again.race.glues.length, 0);
});

/** Come `duel`, ma i primi due sono compagni di squadra. */
const allies = (ahead, v) => { const d = duel(ahead, v); d.race.karts.forEach((k, i) => { k.team = i < 2 ? 0 : 1; }); return d; };
const GAS = { s: 0, g: true, b: false };
test('coppie: nessun oggetto fa male al compagno, ma agli avversari sì', () => {
  for (const item of ['fulmine', 'vernice', 'capogiro']) {
    const { race, a, b } = allies(20); a.place = 2; b.place = 1; race.karts[2].place = 3; race.karts[3].place = 4; use(race, a, item);
    assert.ok(!b.small && !b.paint && !b.dizzy, item); assert.ok(race.karts.slice(2).some((k) => k.small || k.paint || k.dizzy), item);
  }
  for (const item of ['razzo', 'bomba']) for (const team of [0, 1]) {
    const { race, a, b, put } = allies(30, 0); b.team = team; use(race, a, item); if (item === 'bomba') { put(a, 200, 0, 0); put(b, race.bombs[0].d, 0, 0); }
    assert.equal(run(race, 2).some((e) => e.type === 'hit' && e.slot === 1), team === 1, `${item} squadra ${team}`);
  }
  for (const item of ['banana', 'colla', 'pacco']) for (const team of [0, 1]) {
    const { race, a, b, put } = allies(300, 0); b.team = team; use(race, a, item); const o = race.peels[0] ?? race.glues[0] ?? race.fakes[0]; put(b, o.d, 0, 0);
    assert.equal(run(race, 0.1).some((e) => ['hit', 'glue'].includes(e.type) && e.slot === 1), team === 1, `${item} squadra ${team}`);
  }
});
test('coppie: tamponare il compagno lo lancia avanti, una volta ogni 4 secondi', () => {
  const { race, a, b } = allies(4, 30); b.v = 15; const ev = run(race, 0.6, () => [GAS, GAS]);
  assert.deepEqual(ev.filter((e) => e.type === 'push').map((e) => [e.slot, e.by]), [[1, 0]]); assert.ok(b.boost > 0 && b.v > 17, `velocità ${b.v}`); assert.equal(b.spin, 0);
  const foe = allies(4, 30); foe.b.team = 1; foe.b.v = 15; assert.ok(!run(foe.race, 0.6, () => [GAS, GAS]).some((e) => e.type === 'push'));
});
test('avviso razzo: lo riceve solo chi è nel mirino', () => {
  const { race, a, b } = duel(60, 0); use(race, a, 'razzo'); run(race, 0.1);
  assert.ok(threat(race, b)?.d > 20); assert.equal(threat(race, a), null); assert.equal(threat(race, race.karts[2]), null);
});
for (const def of TRACKS) test(`aiuti, pista ${def.id}: senza toccare nulla si finisce la gara, quasi sempre sulla strada`, () => {
  const race = makeRace(makeTrack(def), grid(1), { laps: 1, rng: rng(5) }), k = race.karts[0]; k.aid = { gas: true, steer: true }; let off = 0, n = 0;
  run(race, 120, () => { n++; off += k.off; return [IDLE]; });
  assert.ok(k.done !== null, 'non arrivato'); assert.ok(off / n < 0.08, `fuori pista ${(100 * off / n).toFixed(0)}%`); console.log(`giro assistito ${k.done.toFixed(1)} s`);
});
test('aiuti: lo sterzo resta di chi guida, e senza gas automatico non si parte', () => {
  const { race, a } = duel(300, 25); a.aid = { gas: true, steer: true }; const lat = a.lat; run(race, 0.7, () => [{ s: 1, g: false, b: false }]); assert.ok(a.lat > lat + 1.5, `${a.lat}`);
  const still = duel(300, 0); still.a.aid = { steer: true }; run(still.race, 1); assert.ok(Math.abs(still.a.v) < 1);
});

const thumb = { gas: true, steer: false, hand: true }; // il telefono di oggi: gas automatico, un tasto solo
for (const side of [1, -1]) test(`derapata a ${side > 0 ? 'destra' : 'sinistra'}: il verso resta quello finché si tiene il tasto, il volante corregge`, () => {
  const turned = (s) => { const race = makeRace(track, grid(1)), k = race.karts[0]; race.movers = []; race.boxes = []; go(race); k.aid = thumb; k.v = 26; run(race, 0.2, () => [{ s: side, g: false, b: true }]); assert.equal(k.drift, side); let sum = 0, h = k.h, ev = []; for (let i = 0; i < 40; i++) { step(race, [{ s, g: false, b: true }]); ev.push(...race.events.splice(0)); const d = Math.atan2(Math.sin(k.h - h), Math.cos(k.h - h)); h = k.h; sum -= d * side; assert.equal(k.drift, side); } assert.ok(!ev.some((e) => e.type === 'drift')); return { race, k, sum }; };
  const against = turned(-side), still = turned(0), into = turned(side); assert.ok(against.sum < -0.1 && against.sum > -still.sum && still.sum < into.sum * 0.75, `${against.sum} ${still.sum} ${into.sum}`); assert.ok(Math.abs(turned(-0.7 * side).sum) < 0.03, 'in mezzo si tira dritto');
  const end = run(against.race, 0.05, () => [{ s: -side, g: false, b: false }]); assert.equal(against.k.drift, 0); assert.ok(end.some((e) => e.type === 'boost'), 'lasciando il tasto parte la spinta');
  run(against.race, 0.15, () => [{ s: -side, g: false, b: true }]); assert.equal(against.k.drift, -side, 'ripremendo si sceglie un verso nuovo');
});
/** Derapa per 1,4 secondi (l'ultimo col volante a `s`), lascia il tasto e prosegue con `after(t)`. Gradi al secondo della strada percorsa, positivi verso l'interno della derapata. */
const leave = (side, s, after, aid = thumb) => {
  const t = makeTrack(TRACKS[0]); t.walls.fill(900); t.halves.fill(900); t.cuts.length = t.movers.length = 0; const race = makeRace(t, grid(1).slice(0, 1)), k = race.karts[0]; race.boxes = []; race.time = 5; k.aid = aid; k.v = TOP; const out = [];
  const go = (sec, f, b, keep) => { for (let i = 0; i < Math.round(sec / DT); i++) { const d = k.dir; step(race, [{ s: f(i * DT) * side, g: true, b }]); if (keep) out.push(-Math.atan2(Math.sin(k.dir - d), Math.cos(k.dir - d)) * side / DT * 180 / Math.PI); } };
  go(0.4, () => 1, true); go(1, () => s, true); assert.equal(k.drift, side); go(1.2, after, false, true); assert.equal(k.drift, 0); return out;
};
for (const side of [1, -1]) test(`fine della derapata a ${side > 0 ? 'destra' : 'sinistra'}: il kart non scatta dove punta il volante`, () => {
  for (const s of [-1, -0.7, -0.4]) {
    const held = leave(side, s, () => s), early = held.slice(0, 18); assert.ok(Math.min(...early) > -25, `volante ${s}: ${Math.min(...early).toFixed(0)} gradi/s`);
    for (let i = 1; i < held.length; i++) assert.ok(Math.abs(held[i] - held[i - 1]) < 9, `volante ${s}: strappo al passo ${i}`);
    assert.ok(held.at(-1) < 100 * s * 0.8, 'tenendolo girato, poi si sterza davvero');
    const back = leave(side, s, (t) => Math.min(0, s + t * 4)); assert.ok(Math.min(...back) > -25, `riportandolo al centro si va dritti: ${Math.min(...back).toFixed(0)}`);
  }
  assert.ok(leave(side, -0.5, () => 0.8)[20] > 45, 'verso l\'interno risponde subito'); assert.ok(leave(side, -0.3, (t) => (t < 0.05 ? -0.3 : -1))[20] < -40, 'girando di più dall\'altra parte risponde subito');
  const inside = leave(side, 0.6, () => 0.6); assert.ok(Math.max(...inside) < 110, `niente colpo verso l'interno: ${Math.max(...inside).toFixed(0)}`);
});
test('aiuto allo sterzo: chi derapa può allargare lo stesso', () => {
  const race = makeRace(track, grid(1)), k = race.karts[0]; race.movers = []; race.boxes = []; go(race); k.aid = { gas: true, steer: true, hand: true }; k.v = 26; run(race, 0.2, () => [{ s: 1, g: false, b: true }]); assert.equal(k.drift, 1); const h = k.h; run(race, 0.6, () => [{ s: -1, g: false, b: true }]); assert.equal(k.drift, 1); assert.ok(Math.atan2(Math.sin(k.h - h), Math.cos(k.h - h)) > 0.05);
});
test('derapando contro il muro la derapata finisce, e non riparte finché non si lascia il tasto', () => {
  const race = makeRace(track, grid(1)), k = race.karts[0]; race.movers = []; race.boxes = []; go(race); k.aid = thumb; k.v = 30; const ev = run(race, 4, () => [{ s: 1, g: false, b: true }]);
  assert.ok(ev.some((e) => e.type === 'bump')); assert.equal(k.drift, 0); assert.equal(ev.filter((e) => e.type === 'drift').length, 1); assert.ok(k.v > 0);
});
for (const def of TRACKS) test(`pista ${def.id}: col gas automatico non ci si incastra contro le barriere`, () => {
  const track = makeTrack(def), aim = (k) => { const p = track.at(k.dist + 12, 0), e = (k.cut !== null ? track.cuts[k.cut].h : Math.atan2(p.x - k.x, p.z - k.z)) - k.h; // chi finisce in una scorciatoia la percorre
    return Math.max(-1, Math.min(1, -Math.atan2(Math.sin(e), Math.cos(e)) * 2)); };
  for (const b of [false, true]) for (const f of [0.1, 0.35, 0.6, 0.85]) for (const side of [-1, 1]) for (const ang of [0.3, 0.8, 1.3]) {
    const race = makeRace(track, grid(1).slice(0, 1), { rng: rng(3), laps: 9 }), k = race.karts[0], d = f * track.length, p = track.at(d, side * (track.wall - 3)); race.time = 5; k.aid = thumb;
    Object.assign(k, { x: p.x, z: p.z, ox: p.x, oz: p.z, h: p.h - side * ang, dir: p.h - side * ang, v: 24, dist: d, idx: Math.round(d / track.step) % track.N }); let near = 0, bumps = 0; const from = k.dist;
    for (let t = 0; t < 5; t += DT) { step(race, [{ s: aim(k), g: false, b: b && k.cut === null }]); bumps += race.events.splice(0).filter((e) => e.type === 'bump').length; if (k.cut === null && Math.abs(k.lat) > track.wall - 1.5) near += DT; }
    assert.ok(near < 1.2 && bumps <= 4, `a ${f}, lato ${side}, angolo ${ang}, tasto ${b}: ${near.toFixed(1)} s contro il muro, ${bumps} botte`); assert.ok(k.dist - from > 45, `a ${f}, lato ${side}, angolo ${ang}, tasto ${b}: solo ${(k.dist - from).toFixed(0)} m`);
  }
});
test('tasto tenuto da una curva all\'altra: passando dal centro non si frena', () => {
  const race = makeRace(track, grid(1)), k = race.karts[0]; go(race); k.aid = thumb; k.v = 26 * K; run(race, 0.5 / K, () => [{ s: 1, g: false, b: true }]); run(race, 0.4 / K, () => [{ s: -1, g: false, b: true }]); const v = k.v; run(race, 0.6 / K, () => [{ s: 0, g: false, b: true }]); assert.ok(k.v > v - 2, `${v} -> ${k.v}`);
  run(race, 0.1, () => [{ s: 0, g: false, b: false }]); const out = k.v; run(race, 0.9, () => [{ s: 0, g: false, b: true }]); assert.ok(k.v < out - 10, 'premuto da dritti frena ancora');
});
test('fermi contro il muro col gas automatico: dopo un attimo si torna in pista', () => {
  const race = makeRace(track, grid(1)), k = race.karts[0]; go(race); k.aid = thumb; const x = k.x, z = k.z;
  let back = false; for (let t = 0; t < 6; t += DT) { if (!back) Object.assign(k, { x: x + Math.sin(t * 9), z, v: 8 }); step(race, [{ s: 1, g: false, b: false }]); if (k.safe > 1 && Math.abs(k.lat) < 1) { back = true; break; } } assert.ok(back);
});

// Quanto si va forte sta in un numero solo (TOP): queste prove tengono d'occhio ciò che si romperebbe cambiandolo.
test('velocità: si viaggia ad almeno il 30% in più dei 33 m/s di una volta', () => {
  const race = makeRace(track, grid(1)), k = race.karts[0]; go(race); race.movers = []; race.boxes = []; k.aid = { gas: true, steer: true }; let top = 0; for (let t = 0; t < 12; t += DT) { step(race, [IDLE]); if (k.boost <= 0) top = Math.max(top, k.v); }
  assert.ok(top > 33 * 1.3 * 0.98 * k.stats.speed, `${top}`); assert.ok(TOP >= 33 * 1.3);
});
test('velocità: il razzo raggiunge anche un kart in turbo, su una pista larga', () => {
  const t = makeTrack(TRACKS.find((d) => d.id === 'foresta')); t.movers = []; const race = makeRace(t, grid(2), { rng: rng(4) }), [a, b] = race.karts; go(race); race.boxes = []; const full = TOP * t.pace * 1.36;
  race.karts.forEach((k, i) => { const d = [30, 60, 700, 720][i], p = t.at(d); Object.assign(k, { x: p.x, z: p.z, h: p.h, dir: p.h, idx: Math.round(d / t.step), base: Math.round(d / t.step), dist: d, lat: 0, v: i < 2 ? full : 0, spin: 0, safe: 0 }); });
  a.item = 'razzo'; a.roll = 0; useItem(race, a); let struck = false; b.aid = { gas: true, steer: true }; for (let s = 0; s < 4 && !struck; s += DT) { b.boost = 1; step(race, [IDLE, IDLE]); struck = race.events.splice(0).some((e) => e.type === 'hit' && e.slot === 1); } assert.ok(struck);
});
for (const def of TRACKS.filter((d) => d.ramps.length)) test(`velocità: su ${def.id} dalle rampe non si vola oltre il tratto dritto`, () => {
  const t = makeTrack(def); t.movers = []; for (const r of t.ramps) {
    const race = makeRace(t, grid(1), { rng: rng(6) }), k = race.karts[0]; go(race); race.boxes = []; const d = r.d - 6, p = t.at(d, r.lat); Object.assign(k, { x: p.x, z: p.z, h: p.h, dir: p.h, idx: Math.round(d / t.step), base: Math.round(d / t.step), dist: d, lat: r.lat, v: TOP * t.pace, y: 0, vy: 0, boost: 0, spin: 0 });
    let up = null, far = 0; for (let s = 0; s < 3; s += DT) { step(race, [{ s: 0, g: true, b: false }]); if (up === null && k.y > 0.3) up = k.dist; if (up !== null && k.y <= 0) { far = k.dist - up; break; } } assert.ok(far > 15 && far < 50 / t.gravity, `rampa a ${r.f}: ${far} m`);
  }
});
