import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addCupRace, addRace, cupDone, newCup, packSeries, pickTrack, ranking, turnover, unpackSeries } from '../src/game/series.js';

test('i punti si sommano solo per le persone, e chi non arriva non ne prende', () => {
  const s = new Map(), a = { pid: 'a', name: 'Anna', char: 'volpe', done: 90 }, b = { pid: 'b', name: 'Bea', char: 'orso', done: 95 }, cpu = { pid: null, name: 'Ugo', char: 'pinguino', done: 92 };
  addRace(s, [{ ...a }, { ...cpu }, { ...b }]);
  const rows = addRace(s, [{ ...b }, { ...cpu }, { ...a, done: null }]);
  assert.deepEqual(ranking(s).map((r) => [r.name, r.pts, r.wins, r.races]), [['Bea', 15, 1, 2], ['Anna', 10, 1, 2]]);
  assert.equal(rows[0].total, 15); assert.equal(rows[2].pts, 0);
});

test('voto: vince la maggioranza, pareggio a sorte, senza voti si cambia pista', () => {
  const ids = ['x', 'y', 'z'];
  assert.equal(pickTrack(ids, ['y', 'y', 'x'], 'x'), 'y');
  assert.equal(pickTrack(ids, ['x', 'z'], 'y', () => 0), 'x'); assert.equal(pickTrack(ids, ['x', 'z'], 'y', () => 0.9), 'z');
  assert.equal(pickTrack(ids, [], 'z'), 'x'); assert.equal(pickTrack(ids, [], null), 'x');
  assert.equal(pickTrack(ids, ['finta', undefined], 'x'), 'y');
});

test('turni: con 6 amici tutti corrono, e chi vince resta', () => {
  let seated = ['a', 'b', 'c', 'd'], waiting = ['e', 'f']; const runs = {};
  for (let g = 0; g < 6; g++) {
    for (const p of seated) runs[p] = (runs[p] ?? 0) + 1;
    const order = [...seated].sort(), t = turnover(seated, waiting, order);
    assert.equal(t.out.length, 2); assert.ok(!t.out.includes(order[0]));
    seated = seated.filter((p) => !t.out.includes(p)).concat(t.in); waiting = waiting.filter((p) => !t.in.includes(p)).concat(t.out);
  }
  assert.equal(Object.keys(runs).length, 6); for (const n of Object.values(runs)) assert.ok(n >= 2, JSON.stringify(runs));
  assert.deepEqual(turnover(['a', 'b'], [], ['a', 'b']), { out: [], in: [] });
  assert.deepEqual(turnover(['a', 'z'], ['q'], ['a']), { out: ['a'], in: ['q'] });
});

test('torneo: 4 gare, punti anche al computer', () => {
  const cup = newCup(), rows = () => addRace(new Map(), [{ pid: 'a', name: 'Anna', char: 'volpe', done: 1 }, { pid: null, name: 'Ugo', char: 'pinguino', done: 2 }]);
  for (let i = 0; i < 4; i++) { assert.equal(cupDone(cup), false); addCupRace(cup, rows()); }
  assert.ok(cupDone(cup)); assert.deepEqual(ranking(cup.scores).map((r) => [r.name, r.pts]), [['Anna', 40], ['Ugo', 28]]);
});

test('serata salvata: si riprende entro 12 ore, dati rotti ignorati', () => {
  const s = new Map([['a', { name: 'Anna', pts: 10 }]]), t = packSeries(s, 1000);
  assert.equal(unpackSeries(t, 1000 + 3600e3).get('a').pts, 10); assert.equal(unpackSeries(t, 1000 + 13 * 3600e3).size, 0);
  assert.equal(unpackSeries('{rotto').size, 0); assert.equal(unpackSeries(null).size, 0);
});
