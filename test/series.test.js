import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addCupRace, addRace, addTeamRace, cupDone, formTeams, newCup, packSeries, pickTrack, ranking, teamPoints, turnover, unpackSeries } from '../src/game/series.js';

test('i punti si sommano solo per le persone, e chi non arriva non ne prende', () => {
  const s = new Map(), a = { pid: 'a', name: 'Anna', char: 'volpe', done: 90 }, b = { pid: 'b', name: 'Bea', char: 'orso', done: 95 }, cpu = { pid: null, name: 'Ugo', char: 'pinguino', done: 92 };
  addRace(s, [{ ...a }, { ...cpu }, { ...b }]);
  const rows = addRace(s, [{ ...b }, { ...cpu }, { ...a, done: null }]);
  assert.deepEqual(ranking(s).map((r) => [r.name, r.pts, r.wins, r.races]), [['Bea', 15, 1, 2], ['Anna', 10, 1, 2]]);
  assert.equal(rows[0].total, 15); assert.equal(rows[2].pts, 0);
});

test('voto: vince la maggioranza, pareggio a sorte, senza voti si cambia pista', () => {
  const ids = ['x', 'y', 'z'];
  assert.equal(pickTrack(ids, ['y', 'y', 'x'], ['x']), 'y');
  assert.equal(pickTrack(ids, ['x', 'z'], ['y'], () => 0), 'x'); assert.equal(pickTrack(ids, ['x', 'z'], ['y'], () => 0.9), 'z');
  assert.equal(pickTrack(ids, []), 'x'); for (let i = 0; i < 20; i++) assert.equal(pickTrack(ids, [], ['x', 'z', 'y']), 'x');
  assert.equal(pickTrack(ids, ['finta', undefined]), 'x');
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

test('coppie: vale la scelta finché c\'è posto, il resto si pareggia e il computer completa', () => {
  const f = (...sides) => { const r = formTeams(sides.map((side, i) => ({ id: i, side }))); return [[...r.teams].sort((a, b) => a[0] - b[0]).map((x) => x[1]).join(''), r.free.join('')]; };
  assert.deepEqual(f(null, null, null, null), ['0101', '']); assert.deepEqual(f(1, 1, 1, null), ['1100', '']);
  assert.deepEqual(f(null), ['0', '011'.slice(0, 3)]); assert.deepEqual(f(0, 0), ['00', '11']); assert.deepEqual(f(null, 0), ['10', '01']);
});
test('coppie: punti sommati, chi non arriva vale zero, parità al primo arrivato', () => {
  const row = (team, done = 1, human = true) => ({ team, done, human });
  assert.deepEqual(teamPoints([row(0), row(1), row(1), row(0)]), { pts: [13, 12], win: 0 });
  assert.deepEqual(teamPoints([row(1), row(0), row(0), row(1, null)], true), { pts: [12, 10], win: 0 });
  assert.deepEqual(teamPoints([row(1), row(0), row(0), row(1, null, false)], true).pts, [12, 13]);
  assert.equal(teamPoints([row(1, null), row(0, null), row(0, null), row(1, null)], true).win, 1);
});
test('torneo a coppie: si sommano le gare, a pari punti contano le vittorie e poi l\'ultima gara', () => {
  const cup = newCup(); addTeamRace(cup, { pts: [15, 10], win: 0 }); assert.equal(cup.teams.win, 0);
  addTeamRace(cup, { pts: [10, 15], win: 1 }); assert.deepEqual(cup.teams.pts, [25, 25]); assert.equal(cup.teams.win, 1);
});
test('squadre grandi: si dividono a metà e il computer riempie i buchi', () => {
  const ask = (n, total, side = () => null) => { const r = formTeams(Array.from({ length: n }, (_, i) => ({ id: i, side: side(i) })), total), c = [0, 0]; for (const t of [...r.teams.values(), ...r.free]) c[t]++; return [c, r.free.length]; };
  assert.deepEqual(ask(12, 12), [[6, 6], 0]); assert.deepEqual(ask(5, 6), [[3, 3], 1]); assert.deepEqual(ask(7, 12, () => 0), [[6, 6], 5]); assert.deepEqual(ask(1, 4), [[2, 2], 3]);
});
