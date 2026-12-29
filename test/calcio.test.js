import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BALL, FIELD, MATCH_ITEMS, contain } from '../src/game/calcio.js';
import { CHARS } from '../src/game/characters.js';
import { DT, bestow, makeRace, standings, step, useItem } from '../src/game/sim.js';
import { makeTrack } from '../src/game/track.js';
import { STADIUM } from '../src/game/tracks.js';

const track = makeTrack(STADIUM), rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const make = (seed = 5, { human = 0, level = 1, caos = 1 } = {}) => makeRace(track, CHARS.slice(seed % 8, (seed % 8) + 4).map((c, i) => ({ char: c.id, name: c.name, human: i < human, team: i % 2 })), { mode: 'calcio', rng: rng(seed), level, caos });
const run = (race, sec, input = () => []) => { const ev = []; for (let t = 0; t < sec && !race.over; t += DT) { step(race, input(race)); ev.push(...race.events.splice(0)); } return ev; };
/** Partita già iniziata, senza nessuno fra i piedi. */
const alone = (n = 1) => { const race = make(5, { human: 4 }); race.time = 1; race.boxes = []; race.karts.forEach((k, i) => { if (i >= n) Object.assign(k, { x: 30 - i, z: i % 2 ? 40 : -40 }); }); return race; };

for (const level of [0, 1, 2]) test(`calcio: 10 partite del computer (livello ${level}) finiscono con un vincitore e gol veri`, () => {
  let goals = 0, own = 0, saves = 0, posts = 0, golden = 0, press = 0, puffs = 0; const list = [];
  for (let s = 1; s <= 10; s++) {
    const race = make(s * 37, { level, caos: s % 3 }), ev = run(race, 420), n = (t) => ev.filter((e) => e.type === t).length;
    assert.ok(race.over, 'non finita'); assert.ok(race.win === 0 || race.win === 1); assert.equal(n('timeup'), 1);
    assert.equal(race.goals[0] + race.goals[1], n('goal')); assert.equal(race.karts[standings(race)[0].slot].team, race.win);
    for (const k of race.karts) assert.ok(Number.isFinite(k.x + k.z + k.v) && Math.abs(k.x) <= FIELD.W && Math.abs(k.z) <= FIELD.L + FIELD.D);
    goals += n('goal'); own += ev.filter((e) => e.own).length; saves += n('save'); posts += n('post'); golden += n('golden'); press += race.byPress ? 1 : 0; puffs += n('puff'); list.push(race.goals.join('-'));
  }
  console.log('livello', level, list.join(' '), { goals, own, saves, posts, golden, press, puffs });
  assert.ok(goals / 10 >= 2 && goals / 10 <= 12, `gol a partita: ${goals / 10}`); assert.ok(own <= goals * 0.35, `troppi autogol: ${own}`); assert.ok(press <= 3);
});
test('calcio: il pallone non esce mai dal campo, nemmeno a cannonate', () => {
  const r = rng(9), race = alone(0); for (let i = 0; i < 400; i++) { const a = r() * 6.28; race.play = 'live'; Object.assign(race.ball, { x: (r() - 0.5) * 60, z: (r() - 0.5) * 90, y: BALL + r() * 9, vx: Math.cos(a) * 50, vz: Math.sin(a) * 50, vy: r() * 12 }); race.limit = race.time + 99; for (let t = 0; t < 90; t++) { step(race, []); const b = race.ball; assert.ok(Math.abs(b.x) <= FIELD.W && Math.abs(b.z) <= FIELD.L + FIELD.D && b.y >= BALL - 1e-6, JSON.stringify(b)); } race.goals = [0, 0]; }
});
test('calcio: chi va dritto sul pallone segna, il gol è suo e si riparte dal centro', () => {
  const race = alone(), k = race.karts[0]; Object.assign(k, { x: 0, z: 14, h: 0, dir: 0 }); Object.assign(race.ball, { x: 0, z: 30 });
  const ev = run(race, 6, () => [{ s: 0, g: true, b: false }]), g = ev.find((e) => e.type === 'goal'); assert.ok(g); assert.equal(g.team, 0); assert.equal(g.slot, 0); assert.equal(g.own, false); assert.deepEqual(race.goals, [1, 0]); assert.equal(k.pts, 1); assert.equal(k.stat.gol, 1);
  assert.ok(ev.some((e) => e.type === 'reset') && ev.some((e) => e.type === 'whistle')); assert.ok(race.limit > 182, 'l\'orologio si ferma durante la festa');
});
test('calcio: nella propria porta è autogol, e il punto va agli altri', () => {
  const race = alone(), k = race.karts[0]; Object.assign(k, { x: 0, z: -14, h: Math.PI, dir: Math.PI }); Object.assign(race.ball, { x: 0, z: -30 });
  const g = run(race, 5, () => [{ s: 0, g: true, b: false }]).find((e) => e.type === 'goal'); assert.ok(g.own); assert.equal(g.team, 1); assert.deepEqual(race.goals, [0, 1]); assert.equal(k.pts, 0); assert.equal(k.stat.autogol, 1);
});
test('calcio: respingere un tiro diretto in porta è una parata', () => {
  const race = alone(), k = race.karts[0]; Object.assign(k, { x: 0, z: -50, h: 0, dir: 0, v: 20 }); Object.assign(race.ball, { x: 0, z: -38, vz: -20 }); const ev = run(race, 1, () => [{ s: 0, g: true, b: false }]); assert.ok(ev.some((e) => e.type === 'save' && e.slot === 0)); assert.ok(race.ball.vz > 0);
});
test('calcio: in parità si va al gol d\'oro, e il primo gol chiude', () => {
  const race = alone(0); race.time = race.limit - 0.05; Object.assign(race.ball, { x: -30, z: 0 }); let ev = run(race, 0.5); assert.ok(ev.some((e) => e.type === 'golden')); assert.equal(race.ended, null);
  Object.assign(race.ball, { x: 0, z: 50, vz: 30, last: [{ slot: 0, t: race.time }, null] }); ev = run(race, 4); assert.ok(ev.some((e) => e.type === 'goal') && race.over); assert.equal(race.win, 0);
});
test('calcio: il pallone incastrato si libera da solo verso il centro', () => {
  const race = alone(2), ev = []; for (let i = 0; i < 200 && !ev.some((e) => e.type === 'puff'); i++) { Object.assign(race.ball, { x: 20, z: 20, y: BALL, vx: 0, vy: 0, vz: 0 }); race.karts.slice(0, 2).forEach((k, n) => Object.assign(k, { x: 20 + (n ? 4 : -4), z: 20, v: 0 })); step(race, []); ev.push(...race.events.splice(0)); }
  assert.ok(ev.some((e) => e.type === 'puff')); assert.ok(race.ball.vx < -5 && race.ball.vz < -5 && race.karts[0].px < -5);
});
test('calcio: ogni oggetto funziona, il soffio spazza il pallone e il compagno non si fa male', () => {
  for (const item of MATCH_ITEMS) { const race = alone(); race.karts[0].item = item; useItem(race, race.karts[0]); assert.equal(race.karts[0].item, null); run(race, 2); }
  const race = alone(), k = race.karts[0]; Object.assign(k, { x: 0, z: -8, item: 'soffio' }); useItem(race, k); step(race, []); assert.ok(race.ball.vz > 25);
  const two = alone(3), [a, foe, mate] = two.karts; Object.assign(a, { x: 0, z: -20, h: 0, item: 'bomba' }); Object.assign(foe, { x: 1.5, z: -25 }); Object.assign(mate, { x: -2, z: -25 }); useItem(two, a); run(two, 0.6); assert.ok((foe.stat.hit ?? 0) === 1 && !mate.stat.hit);
});
test('calcio: la Tribuna non regala oggetti che in campo non servono', () => { const race = alone(); bestow(race, race.karts[0], { effetti: { oggetto: 'razzo' }, secondi: 1 }); assert.ok(MATCH_ITEMS.includes(race.karts[0].item)); });
test('calcio: contro la sponda il kart scivola via, non resta piantato', () => { const race = alone(), k = race.karts[0]; Object.assign(k, { x: 34, z: 5, h: Math.PI / 2, dir: Math.PI / 2 }); run(race, 2.5, () => [{ s: 0, g: true, b: false }]); assert.ok(Math.hypot(k.x - 34, k.z - 5) > 8); const o = { x: 60, z: 70 }; contain(o, 2); assert.ok(Math.abs(o.x) < FIELD.W && Math.abs(o.z) < FIELD.L); });
test('calcio: otto contro otto finisce, nessuno parte addosso a un altro e i gol arrivano', () => {
  for (let s = 1; s <= 3; s++) { const race = makeRace(track, CHARS.map((c, i) => ({ char: c.id, name: c.name, human: false, team: i % 2 })), { mode: 'calcio', rng: rng(s * 71) }); assert.equal(race.karts.length, 16); race.karts.forEach((a, i) => race.karts.forEach((b, j) => { if (j > i) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 4, `${i} ${j}`); })); const ev = run(race, 420), n = ev.filter((e) => e.type === 'goal').length; console.log('otto contro otto', race.goals.join('-')); assert.ok(race.over && n >= 1 && n <= 25); }
});
test('calcio: il tasto Derapa allo stadio fa derapare sterzando, frena andando dritto', () => {
  const race = alone(), k = race.karts[0]; k.aid = { hand: true }; Object.assign(k, { x: 0, z: -40, h: 0, dir: 0, v: 20 }); race.ball.x = 30; run(race, 0.6, () => [{ s: 0.6, g: false, b: true }]); assert.equal(k.drift, 1); const h = k.h; run(race, 0.3, () => [{ s: -1, g: false, b: true }]); assert.equal(k.drift, 1, 'il verso resta'); assert.ok(k.h > h && k.h < h + 0.25, `e si allarga appena: ${k.h - h}`); assert.ok(k.v > 14, `${k.v}`); const ev = run(race, 0.6, () => [{ s: 0, g: true, b: false }]); assert.equal(k.drift, 0); assert.ok(ev.some((e) => e.type === 'boost') || k.boost >= 0);
  const v = k.v; run(race, 0.3, () => [{ s: 0, g: true, b: true }]); assert.ok(k.v < v - 8);
});
