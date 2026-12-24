import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addRace, pickTrack, ranking } from '../src/game/series.js';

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
