import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CHARS as ALL } from '../src/game/characters.js';
import { addDuels, hottest, rivalOf } from '../src/game/rivali.js';
import { DT, bestow, makeRace, standings, step } from '../src/game/sim.js';
import { makeTrack } from '../src/game/track.js';
import { TRACKS } from '../src/game/tracks.js';
import { STAND, makeStand, target } from '../src/game/tribuna.js';

const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const make = (o = {}, humans = 0, t = makeTrack()) => makeRace(t, ALL.slice(0, 4).map((c, i) => ({ char: c.id, name: c.name, human: i < humans })), { rng: rng(5), ...o });
const run = (race, sec, input = () => []) => { const ev = []; for (let t = 0; t < sec && !race.over; t += DT) { step(race, input(race)); ev.push(...race.events.splice(0)); } return ev; };
const put = (race, k, d, lat = 0) => { const p = race.track.at(d, lat); Object.assign(k, { x: p.x, z: p.z, h: p.h, dir: p.h, v: 0, dist: d, lat, base: Math.round(d / race.track.step), idx: Math.round(d / race.track.step) % race.track.N }); };
const calm = (race) => { race.boxes = []; race.movers = []; race.time = 1; };
const list = JSON.parse(readFileSync(new URL('../src/contenuti/tribuna.json', import.meta.url)));

test('tribuna: tre proposte ogni venti secondi, vince la più votata, senza voti non succede nulla', () => {
  const race = make({}, 2), done = [], stand = makeStand(list, (r, k, ev) => done.push([r.time, k, ev]), rng(3)); let opened = 0, was = null;
  for (let i = 0; i < 60 * 70; i++) { step(race, []); race.events.length = 0; stand.tick(race, 3); if (stand.open && stand.open !== was) { was = stand.open; opened++; assert.equal(was.cards.length, STAND.shown); assert.equal(new Set(was.cards.map((c) => c.ev.id)).size, 3); if (opened > 1) { stand.vote('a', 1); stand.vote('b', 1); stand.vote('c', 0); was.want = was.cards[1].ev; } } if (done.length && done.at(-1).length === 3) { assert.equal(done.at(-1)[2], was.want); done.at(-1).push('ok'); } }
  assert.ok(opened >= 3 && opened <= 4, opened); assert.equal(done.length, opened - 1); assert.ok(done.every((d) => d.length === 4));
});
test('tribuna: senza pubblico non si vota, e un voto fuori posto non conta', () => {
  const race = make({}, 1), stand = makeStand(list, () => assert.fail('nessuno ha votato')); assert.equal(stand.vote('a', 0), false);
  for (let i = 0; i < 60 * 40; i++) { step(race, []); stand.tick(race, 0); assert.equal(stand.open, null); }
});
test('tribuna: regali mai al primo, dispetti mai all\'ultimo', () => {
  const race = make({}, 4); run(race, 8); const line = standings(race), r = rng(9);
  for (const ev of list) for (let i = 0; i < 40; i++) { const k = target(race, ev, r); if (ev.bersaglio === 'tutti') assert.equal(k, null); else { if (ev.tipo === 'regalo') assert.notEqual(k, line[0], ev.id); if (ev.tipo === 'dispetto') assert.notEqual(k, line.at(-1), ev.id); } }
});
test('tribuna: contenuti a posto', () => {
  const LIM = { velocita: [0.7, 1.4], sterzo: [0.6, 1.5], aderenza: [0.4, 1], gravita: [0.4, 1.5], scala: [0.5, 1.6], rimbalzo: [0.5, 3] };
  assert.equal(list.length, 20); assert.equal(new Set(list.map((e) => e.id)).size, 20); assert.deepEqual(['regalo', 'dispetto', 'tutti'].map((t) => list.filter((e) => e.tipo === t).length), [8, 8, 4]);
  for (const e of list) { assert.ok(e.nome.length <= 20 && e.avviso.length <= 28 && e.secondi >= 4 && e.secondi <= 10, e.id); assert.equal(e.tipo === 'tutti', e.bersaglio === 'tutti'); assert.ok(!(e.tipo === 'regalo' && e.bersaglio === 'primo') && !(e.tipo === 'dispetto' && e.bersaglio === 'ultimo')); for (const [k, v] of Object.entries(e.effetti)) if (LIM[k]) assert.ok(v >= LIM[k][0] && v <= LIM[k][1], `${e.id} ${k}`); }
});
test('regalo a un solo kart: va più forte, poi torna normale; gli altri non cambiano', () => {
  const race = make({}, 4), [a, b] = race.karts; calm(race); race.karts.forEach((k, i) => put(race, k, 5 + (i > 1 ? 300 : 0), i % 2 ? 5 : -5));
  bestow(race, a, { effetti: { velocita: 1.3 }, secondi: 3 }); const gas = () => race.karts.map(() => ({ s: 0, g: true, b: false }));
  run(race, 2.8, gas); assert.ok(a.v > b.v * 1.15, `${a.v} ${b.v}`); run(race, 0.5, gas); assert.equal(a.own, null);
});
test('dispetto allo specchio: sterzo invertito solo a lui, e due specchi si annullano', () => {
  const turn = (own, fx) => { const race = make({}, 4), k = race.karts[0]; calm(race); race.karts.forEach((o, i) => put(race, o, 30 + i * 80)); if (own) bestow(race, k, { effetti: { specchio: true }, secondi: 9 }); if (fx) race.fx = { ...race.fx, specchio: true }; run(race, 1.6, () => [{ s: 0.5, g: true, b: false }]); return Math.sign(k.lat); };
  assert.equal(turn(true, false), -turn(false, false)); assert.equal(turn(true, true), turn(false, false));
});

for (const def of TRACKS) test(`patata su ${def.id}: passa di mano, scoppia, e nessuno resta fuori`, () => {
  const sum = { spudpass: 0, spudboom: 0 }, wins = new Set(), t = makeTrack(def); let low = 1e9;
  for (let s = 1; s <= 6; s++) { const race = make({ mode: 'patata', rng: rng(s * 37), caos: s % 3 }, 0, t), ev = run(race, 200); assert.ok(race.over); for (const e of ev) if (e.type in sum) sum[e.type]++; const line = standings(race); wins.add(line[0].slot); low = Math.min(low, line.at(-1).pts); assert.ok(race.karts.every((k) => Number.isFinite(k.pts) && k.pts >= 0 && k.done !== null)); }
  console.log('patata', def.id, 'passaggi', (sum.spudpass / 6).toFixed(1), 'scoppi', (sum.spudboom / 6).toFixed(1), 'vincitori diversi', wins.size); assert.ok(sum.spudpass / 6 > 6, `pochi passaggi: ${sum.spudpass / 6}`); assert.ok(sum.spudboom / 6 > 3); assert.ok(wins.size > 1);
});
test('patata: si passa toccando, con una tregua; lo scudo la respinge; allo scoppio si perdono punti', () => {
  const race = make({ mode: 'patata' }, 4), [a, b, c] = race.karts; calm(race); race.karts.forEach((k, i) => put(race, k, 200 + i * 60)); const s = race.spuds[0];
  Object.assign(s, { holder: a.slot, fuse: 50, lock: 0 }); put(race, b, a.dist, 1.5); run(race, 0.05); assert.equal(s.holder, b.slot); assert.equal(a.stat.passaggi, 1);
  put(race, a, b.dist, 0); run(race, 0.3); assert.equal(s.holder, b.slot, 'tregua');
  s.lock = 0; c.shield = 9; put(race, a, 20); put(race, c, b.dist, 1.5); run(race, 0.05); assert.equal(s.holder, b.slot); assert.equal(c.shield, 0);
  b.pts = 10; s.fuse = 0.01; put(race, c, 400); const ev = run(race, 0.05); assert.ok(b.pts < 7.1 && b.spin > 0, `${b.pts} ${b.spin}`); assert.ok(ev.some((e) => e.type === 'spudboom')); assert.equal(s.holder, null); assert.equal(b.stat.scoppi, 1);
});
test('patata: un razzo di chi ce l\'ha la spedisce a chi viene colpito', () => {
  const race = make({ mode: 'patata' }, 4), [a, b] = race.karts; calm(race); race.karts.forEach((k, i) => put(race, k, 100 + i * 60)); const s = race.spuds[0]; Object.assign(s, { holder: a.slot, fuse: 50, lock: 0 });
  race.peels.push({ id: 9, x: b.x, z: b.z, d: b.dist, lat: 0, owner: a.slot, arm: 0, life: 9 }); run(race, 0.05); assert.equal(s.holder, b.slot);
});

test('rivalità: conta le sconfitte di fila e si azzera con la rivincita', () => {
  const d = new Map(); addDuels(d, ['anna', 'luca', 'ugo']); assert.equal(hottest(d, ['anna', 'luca', 'ugo']), null);
  addDuels(d, ['anna', 'ugo', 'luca']); addDuels(d, ['anna', 'luca']); assert.deepEqual(hottest(d, ['anna', 'luca', 'ugo']), { from: 'luca', to: 'anna', n: 3 }); assert.equal(rivalOf(d, 'luca', ['anna', 'ugo']), 'anna');
  assert.equal(hottest(d, ['luca', 'ugo']), null, 'solo chi corre'); addDuels(d, ['luca', 'anna']); assert.equal(rivalOf(d, 'luca', ['anna']), null);
});
