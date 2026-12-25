import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CHARS as ALL } from '../src/game/characters.js';
import { MODES, NORMAL, pickMini } from '../src/game/modes.js';
import { DT, makeRace, standings, step, useItem } from '../src/game/sim.js';
import { makeTrack } from '../src/game/track.js';
import { TRACKS } from '../src/game/tracks.js';

const data = JSON.parse(readFileSync(new URL('../src/contenuti/modalita.json', import.meta.url)));
const extra = { schemes: data.stelle, minis: data.pazza, avoid: data.maiDiSeguito };
const CHARS = ALL.slice(0, 4), track = makeTrack();
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const grid = (humans = 0) => CHARS.map((c, i) => ({ char: c.id, name: c.name, human: i < humans }));
const make = (mode, o = {}, humans = 0, t = track) => makeRace(t, grid(humans), { mode, rng: rng(5), ...extra, ...o });
const run = (race, sec, input = () => []) => { const ev = []; for (let t = 0; t < sec && !race.over; t += DT) { step(race, input(race)); ev.push(...race.events.splice(0)); } return ev; };
const count = (ev) => ev.reduce((o, e) => { o[e.type] = (o[e.type] ?? 0) + 1; return o; }, {});

for (const mode of ['corona', 'stelle', 'pazza']) for (const def of TRACKS) test(`${mode} su ${def.id}: 6 partite del computer finiscono, con movimento vero`, () => {
  const t = makeTrack(def), sum = {}, pts = [];
  for (let s = 1; s <= 6; s++) {
    const race = make(mode, { rng: rng(s * 31), caos: s % 3 }, 0, t), ev = run(race, 260), n = count(ev);
    assert.ok(race.over, `partita ${s} non finita`);
    for (const k of race.karts) assert.ok(Number.isFinite(k.x + k.z + k.v + k.pts) && k.done !== null);
    if (MODES[mode].limit) { assert.ok(Math.abs(race.time - MODES[mode].limit - 2.5) < 0.1); assert.equal(n.timeup, 1); assert.equal(n.lastcall, 1); }
    if (mode === 'pazza') assert.equal(race.fx === NORMAL || !!race.mini, true);
    for (const k of Object.keys(n)) sum[k] = (sum[k] ?? 0) + n[k];
    pts.push(standings(race).map((k) => Math.floor(k.pts)).join('/'));
  }
  console.log(mode, def.id, pts.join(' '), JSON.stringify(Object.fromEntries(['crown', 'crownlost', 'star', 'starlost', 'mini', 'hit', 'steal', 'robbed', 'blown'].filter((k) => sum[k]).map((k) => [k, Math.round(sum[k] / 6)]))));
  if (mode === 'corona') assert.ok(sum.crown / 6 > 5, `corona troppo ferma: ${sum.crown / 6}`);
  if (mode === 'stelle') assert.ok(sum.star / 6 > 40, `poche stelle prese: ${sum.star / 6}`);
  if (mode === 'pazza') assert.ok(sum.mini / 6 > 4);
});

const calm = (race) => { race.boxes = []; race.movers = []; };
const put = (race, k, d, lat = 0) => { const p = race.track.at(d, lat); Object.assign(k, { x: p.x, z: p.z, h: p.h, dir: p.h, v: 0, dist: d, lat, base: Math.round(d / race.track.step), idx: Math.round(d / race.track.step) % race.track.N }); };

test('corona: si prende passando, dà un punto al secondo, passa di mano al contatto e non torna subito', () => {
  const race = make('corona', {}, 4), [a, b] = race.karts; calm(race); race.time = 1;
  race.karts.forEach((k, i) => put(race, k, 200 + i * 40)); put(race, a, 95);
  run(race, 0.05); assert.equal(race.crown.holder, a.slot);
  run(race, 2); assert.ok(Math.abs(a.pts - 2) < 0.1, a.pts);
  put(race, b, 95, 1.5); run(race, 0.05); assert.equal(race.crown.holder, b.slot);
  put(race, a, 95, 0); put(race, b, 95, 1.5); run(race, 0.5); assert.equal(race.crown.holder, b.slot);
});
test('corona: un colpo la passa a chi ha colpito, un ostacolo la fa cadere, lo scudo la salva', () => {
  const race = make('corona', {}, 4), [a, b, c] = race.karts; calm(race); race.time = 1;
  race.karts.forEach((k, i) => put(race, k, 200 + i * 60)); race.crown.holder = a.slot;
  race.peels.push({ id: 9, x: a.x, z: a.z, d: a.dist, lat: 0, owner: c.slot, arm: 0, life: 9 }); run(race, 0.05);
  assert.equal(race.crown.holder, c.slot);
  race.crown.lock = 0; c.shield = 5; put(race, b, c.dist, 1.5); run(race, 0.05); assert.equal(race.crown.holder, c.slot); assert.equal(c.shield, 0);
});
test('stelle: 1 e 3 punti, chi è colpito ne perde due che restano a terra, alla fine valgono doppio', () => {
  const race = make('stelle', {}, 4), [a, , c] = race.karts; calm(race); race.time = 1; race.swapAt = 999;
  race.karts.forEach((k, i) => put(race, k, 300 + i * 50)); race.stars.forEach((s) => { s.off = 99; });
  const s = race.stars.find((x) => x.punti === 3); s.off = 0; put(race, a, s.d, s.lat); run(race, 0.05);
  assert.equal(a.pts, 3); assert.ok(s.off > 0);
  put(race, a, 200); race.peels.push({ id: 9, x: a.x, z: a.z, d: 200, lat: 0, owner: c.slot, arm: 0, life: 9 }); run(race, 0.05);
  assert.equal(a.pts, 1); assert.equal(race.loose.length, 2);
  race.time = 80; s.off = 0; put(race, c, s.d, s.lat); run(race, 0.05); assert.equal(c.pts, 6);
});
test('pazza: avviso tre secondi prima, effetto a tempo, mai due regole che stonano', () => {
  const race = make('pazza', {}, 1), ev = []; for (let i = 0; i < 60 * 60; i++) { step(race, []); for (const e of race.events.splice(0)) if (e.type.startsWith('mini')) ev.push([e.type, race.time, e.mini?.id]); }
  const end = ev.find((e) => e[0] === 'miniend'); assert.deepEqual(ev.slice(0, 2).map((e) => e[0]), ['miniwarn', 'mini']);
  assert.ok(Math.abs(ev[1][1] - ev[0][1] - 3) < 0.05); assert.ok(Math.abs(ev[1][1] - 8) < 0.05);
  assert.ok(Math.abs(end[1] - ev[1][1] - data.pazza.find((m) => m.id === ev[1][2]).secondi) < 0.05);
  const used = new Set(); let last = null;
  for (let i = 0; i < 400; i++) { const m = pickMini(data.pazza, last, data.maiDiSeguito, used); assert.ok(m.id !== last && !data.maiDiSeguito.some((p) => p.includes(m.id) && p.includes(last))); last = m.id; if (i % 6 === 5) { used.clear(); last = null; } }
});
test('pazza: sterzo invertito per tutti e oggetto uguale per tutti', () => {
  const race = make('pazza', {}, 4), k = race.karts[0]; calm(race); race.miniAt = 999; race.time = 1; race.karts.forEach((o, i) => put(race, o, 40 + i * 60));
  race.fx = { ...NORMAL, specchio: true }; run(race, 1.2, () => [{ s: 0, g: true, b: false }]); const lat = k.lat; run(race, 0.7, () => [{ s: 0.6, g: true, b: false }]);
  assert.ok(k.lat < lat - 0.4);
  race.miniAt = race.time; race.nextMini = data.pazza.find((m) => m.effetti.oggetto === 'bomba'); run(race, 0.05); assert.ok(race.karts.every((o) => o.item === 'bomba'));
});

test('calamita: traina verso chi è davanti e gli ruba l\'oggetto; lo scudo lo salva', () => {
  for (const shield of [0, 9]) {
    const race = make('gara', {}, 4), [a, b] = race.karts; calm(race); race.time = 1; race.karts.forEach((k, i) => put(race, k, 10 + i * 80)); put(race, b, 40, 2);
    a.v = b.v = 25; a.item = 'calamita'; b.item = 'razzo'; b.shield = shield; useItem(race, a); const ev = run(race, 3.4, () => [{ s: 0, g: true, b: false }, { s: 0, g: true, b: false }]);
    if (shield) { assert.equal(b.item, 'razzo'); assert.ok(ev.some((e) => e.type === 'block')); } else { assert.equal(a.item, 'razzo'); assert.equal(b.item, null); }
  }
});
test('soffio: sposta i vicini senza testacoda e rimanda il razzo', () => {
  const race = make('gara', {}, 4), [a, b, c] = race.karts; calm(race); race.time = 1; race.karts.forEach((k, i) => put(race, k, 20 + i * 80)); put(race, b, 22, 4);
  race.rockets.push({ id: 5, d: 10, lat: 0, owner: c.slot, life: 3, x: 0, z: 0, h: 0 }); a.item = 'soffio'; useItem(race, a);
  assert.equal(race.rockets[0].owner, a.slot); run(race, 0.8); assert.ok(b.lat > 7.5, b.lat); assert.equal(b.spin, 0);
});
test('caos: più oggetti in giro e più colpi quando è scatenato', () => {
  const sum = [0, 1, 2].map((caos) => { const n = { use: 0, hit: 0 }; for (let s = 1; s <= 10; s++) { const c = count(run(make('gara', { caos, rng: rng(s * 7) }), 240)); n.use += c.use; n.hit += c.hit ?? 0; } return [n.use / 10, n.hit / 10]; });
  console.log('oggetti e colpi per gara', JSON.stringify(sum)); assert.ok(sum[0][0] < sum[1][0] && sum[1][0] < sum[2][0] && sum[0][1] < sum[2][1]);
});

test('corona: se la superano tutti torna davanti al gruppo', () => {
  const race = make('corona', { rng: rng(3) }); while (race.time < 8) step(race, []);
  const L = race.track.length, back = Math.min(...race.karts.map((k) => k.dist)) - 60, p = race.track.at(back);
  Object.assign(race.crown, { holder: null, lock: 0, d: back, x: p.x, z: p.z, lat: 0, free: 0 });
  let seen = false; for (let i = 0; i < 240 && !seen; i++) { race.events.length = 0; step(race, []); seen = race.events.some((e) => e.type === 'crownback'); }
  if (!seen) return assert.notEqual(race.crown.holder, null); // il computer è tornato a prenderla prima
  for (const k of race.karts) assert.ok(((((race.crown.d - k.dist) % L) + L * 1.5) % L) - L / 2 > 0);
});
