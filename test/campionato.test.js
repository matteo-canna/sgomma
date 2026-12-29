import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TITLES, addToSeason, emptySeason, loadSeason, seasonTable, standingOf, titleProgress } from '../src/game/campionato.js';
import { makeFetch } from '../src/pad/filmato.js';
import { PIECE, kindOf, piece, pieces } from '../src/video.js';
import { MEASURES } from '../src/game/awards.js';
import { MAX_BYTES } from '../shared/room.js';

const row = (name, pts, o = {}) => ({ pid: `pid-${name}-0001`, name, char: 'volpe', pts, won: pts === 10, stat: { gare: 1, vittorie: pts === 10 ? 1 : 0, 'p:prato': 1, 'c:volpe': 1 }, time: null, ...o });
const day = (n) => Date.UTC(2026, 11, n, 20);

test('campionato: i punti si sommano fra una serata e l\'altra, anche dopo aver chiuso il gioco', () => {
  let s = emptySeason(day(1)); addToSeason(s, [row('Anna', 10), row('Luca', 7)], { now: day(1) }); s = loadSeason(JSON.stringify(s)); addToSeason(s, [row('Luca', 10), row('Anna', 3)], { now: day(9) });
  const [a, b] = seasonTable(s); assert.deepEqual([a.name, a.pts, a.wins, a.races, a.nights], ['Luca', 17, 1, 2, 2]); assert.equal(b.pts, 13); assert.deepEqual(standingOf(s, 'pid-Anna-0001').pos, 2); assert.equal(standingOf(s, 'nessuno'), null);
});
test('campionato: con un telefono nuovo si resta la stessa persona; due omonimi in gara no', () => {
  const s = emptySeason(); addToSeason(s, [row('Anna', 10)]); addToSeason(s, [row(' anna ', 5, { pid: 'altro-telefono' })]); assert.equal(seasonTable(s).length, 1); assert.equal(seasonTable(s)[0].pts, 15);
  addToSeason(s, [row('Anna', 10, { pid: 'altro-telefono' }), row('Anna', 3, { pid: 'terzo-telefono' })]); assert.equal(seasonTable(s).length, 2);
});
test('campionato: record per pista, sorpasso in testa e coppe', () => {
  const s = emptySeason(); let n = addToSeason(s, [row('Anna', 10, { time: 60 }), row('Luca', 7, { time: 62 })], { track: 'prato' }); assert.deepEqual(s.records.prato, { t: 60, name: 'Anna', char: 'volpe' }); assert.equal(n.lead, 'Anna'); assert.equal(n.records[0].old, null);
  n = addToSeason(s, [row('Luca', 10, { time: 58 }), row('Anna', 3, { time: 61 })], { track: 'prato', cup: 'pid-Luca-0001' }); assert.equal(s.records.prato.name, 'Luca'); assert.equal(n.records[0].old, 60); assert.equal(n.lead, 'Luca'); assert.equal(seasonTable(s)[0].cups, 1);
});
test('campionato: ogni titolo si può vincere, una volta sola, e un salvataggio rovinato non blocca nulla', () => {
  assert.equal(TITLES.length, 12); for (const t of TITLES) assert.ok(MEASURES.includes(t.misura), t.nome);
  const s = emptySeason(), won = []; for (let i = 0; i < 10; i++) won.push(...addToSeason(s, [row('Anna', 10)]).titles.map((t) => t.nome)); assert.deepEqual(won, ['Vetta di Stagione']); assert.equal(titleProgress(seasonTable(s)[0], TITLES.find((t) => t.misura === 'gare')), 10);
  for (const bad of [null, '', '{', '[]', '{"v":9}']) assert.deepEqual(loadSeason(bad, 1), emptySeason(1));
});
test('video: arriva intero anche se la rete perde un pezzo su tre, e ogni pezzo passa dal ponte', async () => {
  const bytes = Uint8Array.from({ length: PIECE * 60 + 77 }, (_, i) => (i * 31) % 256), n = pieces(bytes); let r = 7, most = 0; const lost = () => (r = (r * 1103515245 + 12345) % 2147483648) % 3 === 0;
  const f = makeFetch({ id: 'x', n, type: 'video/mp4' }, (list) => { for (const i of list) if (!lost()) setTimeout(() => f.take(i, piece(bytes, i)), 1); }, (p) => { most = p; }, { every: 4, late: 15 });
  const blob = await f.done; assert.deepEqual(new Uint8Array(await blob.arrayBuffer()), bytes); assert.equal(most, 1);
  assert.ok(JSON.stringify({ to: 'a'.repeat(64), d: { t: 'clip', id: 'ABCDEFGH', i: 99999, b: piece(bytes, 0) } }).length < MAX_BYTES);
  assert.equal(kindOf((k) => k === 'video/webm'), 'video/webm'); assert.match(kindOf(() => true), /mp4/);
});
test('campionato: se una pista sola cambia percorso si azzerano solo i suoi tempi, anche allo specchio', () => {
  const old = { ...emptySeason(1), records: { albero: { t: 60 }, 'albero~specchio': { t: 61 }, prato: { t: 70 } } }; delete old.forme; const s = loadSeason(JSON.stringify(old)); assert.deepEqual(Object.keys(s.records), ['prato']);
  s.records.albero = { t: 80 }; assert.ok(loadSeason(JSON.stringify(s)).records.albero);
});
test('campionato: con le piste cambiate i vecchi tempi si azzerano, punti e titoli no', () => {
  const old = JSON.stringify({ v: 1, since: 1, people: { anna: { name: 'Anna', pts: 40, stat: {}, titles: ['gare'] } }, records: { prato: { t: 60, name: 'Anna' }, foresta: { t: 110, name: 'Anna' } } }), s = loadSeason(old); assert.deepEqual(Object.keys(s.records), ['foresta']); assert.equal(s.people.anna.pts, 40); s.records.prato = { t: 99, name: 'Anna' }; assert.ok(loadSeason(JSON.stringify(s)).records.prato);
});
