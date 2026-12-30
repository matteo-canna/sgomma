import assert from 'node:assert/strict';
import test from 'node:test';
import prizes from '../src/contenuti/modalita.json' with { type: 'json' };
import lists from '../src/contenuti/sfide.json' with { type: 'json' };
import lessons from '../src/contenuti/allenamento.json' with { type: 'json' };
import { MEASURES, PRIZE_IDS, addStats, awards, closeStats, forAlbum, measure } from '../src/game/awards.js';
import { checkDares, pickDares } from '../src/game/dares.js';
import { STEPS, makeSchool, schoolTick } from '../src/game/school.js';
import { DT, makeRace, step, useItem } from '../src/game/sim.js';
import { makeTrack } from '../src/game/track.js';
import { PLANET_TRACKS, TRACKS, trackById, twistFor, variant } from '../src/game/tracks.js';
import { CHARS } from '../src/game/characters.js';
import { CARDS, LICENCES, addToAlbum, licence, loadAlbum, progress } from '../src/pad/album.js';

const rng = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const track = makeTrack(trackById('prato'));
const four = CHARS.slice(0, 4).map((c) => ({ char: c.id, name: c.name, human: false }));

test('premi: ogni misura ha il suo testo, uno diverso a testa', () => {
  for (const id of PRIZE_IDS) assert.ok(prizes.premi[id], id);
  const race = makeRace(track, four, { rng: rng(5) }); while (!race.over) step(race, []);
  const night = addStats(new Map(), race.karts.map((k, i) => { closeStats(k, track.base); return { pid: `p${i}`, name: k.name, char: k.char, stat: k.stat }; }));
  const a = awards(night, prizes.premi, rng(3));
  assert.equal(a.length, 4); assert.equal(new Set(a.map((x) => x.id)).size, 4); assert.ok(a.every((x) => !/[{}]|undefined|NaN/.test(x.motivo + x.titolo)));
});
test('premi: chi spicca davvero vince il premio giusto', () => {
  const night = new Map([['a', { name: 'A', char: 'orso', stat: { races: 1, slide: 30, horn: 2 } }], ['b', { name: 'B', char: 'rana', stat: { races: 1, slide: 3, horn: 40 } }]]);
  const a = awards(night, prizes.premi); assert.equal(a.find((x) => x.pid === 'a').id, 'derapate'); assert.equal(a.find((x) => x.pid === 'b').id, 'clacson');
});

const deal = (o) => pickDares({ people: [{ pid: 'a', char: 'orso', level: 0 }, { pid: 'b', char: 'rana', level: 1 }], lists, night: new Map(), used: new Map(), track, rng: rng(9), ...o });
test('sfide: facili per chi è indietro, una diversa a testa, mai impossibili', () => {
  const used = new Map();
  for (let i = 0; i < 30; i++) { const d = deal({ used, rng: rng(i + 2) }); assert.equal(d.get('a').difficolta, 1); assert.ok(d.get('b').difficolta >= 2); assert.notEqual(d.get('a').id, d.get('b').id); for (const x of d.values()) assert.ok(x.dove === 'gara' || x.quanto === 1); }
  for (const l of [...lists.lampo, ...lists.coppia]) assert.ok(MEASURES.includes(l.misura), l.id);
  const flat = { ...track, ramps: [], movers: [] }; for (let i = 0; i < 60; i++) for (const x of deal({ track: flat, rng: rng(i + 2) }).values()) assert.ok(!['salti', 'volo', 'ostacoli'].includes(x.misura));
});
test('sfide: quella di coppia somma i due e riesce una volta sola', () => {
  const d = deal({ teams: [['a', 'b']] }), x = d.get('a'); assert.equal(d.get('b').id, x.id);
  const key = { derapate: 'slide', clacson: 'horn', oggetti: 'use', salti: 'land', sorpassi: 'overtake', volo: 'air' }[x.misura], ks = [{ pid: 'a', stat: { [key]: x.quanto - 1 } }, { pid: 'b', stat: {} }];
  assert.deepEqual(checkDares(d, ks, new Map()), []); ks[1].stat[key] = 1; assert.deepEqual(checkDares(d, ks, new Map()).sort(), ['a', 'b']); assert.deepEqual(checkDares(d, ks, new Map()), []);
});
test('sfide: vittoria e podio contano solo a gara finita', () => {
  const d = new Map([['a', { id: 'x', misura: 'vittorie', quanto: 1, dove: 'gara', pids: ['a'], done: false }]]), k = { pid: 'a', char: 'orso', stat: {}, done: 90, auto: false, place: 1, worst: 3 };
  assert.deepEqual(checkDares(d, [k], new Map()), []); closeStats(k, 'prato'); assert.deepEqual(checkDares(d, [k], new Map(), true), ['a']); assert.equal(measure(k.stat, 'rimonta'), 2);
});

test('album: ogni gara conta una volta, figurine e patente avanzano', () => {
  const a = loadAlbum(null), sum = { id: 'r1', c: forAlbum({ gare: 1, vittorie: 1, podi: 1, slide: 20 }), p: 'prato', k: 'orso' }, got = addToAlbum(a, sum);
  assert.ok(got.some((c) => c.id === 'primagara') && got.some((c) => c.id === 'primavittoria') && got.some((c) => c.id === 'scivolone'));
  assert.equal(addToAlbum(a, sum), null); assert.equal(a.tot.gare, 1); assert.equal(licence(a).nome, LICENCES[1].nome);
  assert.deepEqual(loadAlbum(JSON.stringify(a)), a); assert.deepEqual(loadAlbum('rotto').got, []);
  for (const c of CARDS) { assert.ok(MEASURES.includes(c.misura), c.id); assert.ok(progress(a, c) <= c.quanto); }
  for (let i = 0; i < 80; i++) addToAlbum(a, { ...sum, id: `s${i}` }); assert.equal(licence(a).next, null);
});

test('allenamento: si finisce in circa un minuto e mezzo, un passo alla volta', () => {
  assert.deepEqual(Object.keys(lessons), STEPS);
  for (const n of [1, 3]) {
    const race = makeRace(track, four.slice(0, n).map((e) => ({ ...e, human: true })), { laps: Infinity, rng: rng(4) }), pupils = makeSchool(race), seen = [];
    race.karts.forEach((k) => { k.auto = false; });
    while (!race.over && race.time < 200) {
      const inputs = race.karts.map((k) => {
        const at = STEPS[pupils[k.slot].at], lat = at === 'striscia' ? [...track.pads].sort((a, b) => ((a.d - k.dist + 9e5 * track.length) % track.length) - ((b.d - k.dist + 9e5 * track.length) % track.length))[0].lat : at === 'oggetto' ? 2 : 0;
        const p = track.at(k.dist + 9 + k.v * 0.42, lat), e = Math.atan2(p.x - k.x, p.z - k.z) - k.h, s = Math.max(-1, Math.min(1, -Math.atan2(Math.sin(e), Math.cos(e)) * 2.6));
        if (k.item && !k.roll && (at === 'oggetto' || at === 'scudo')) useItem(race, k);
        
        if (at === 'sterzo') return { s: Math.sin(race.time * 3) * 0.7, g: true, b: false }; // fa quello che chiede il passo: di qua e di là
        return { s, g: true, b: false };
      });
      step(race, inputs); seen.push(...schoolTick(race, pupils, inputs, DT));
      for (const k of race.karts) assert.ok(Number.isFinite(k.x + k.z + k.v));
    }
    assert.ok(race.over, `fermo al passo ${pupils.map((p) => STEPS[p.at])}`); assert.equal(seen.length, STEPS.length * n); console.log('allenamento', n, Math.round(race.time));
  }
});

test('varianti: nel GP la pista è sempre quella normale; fuori dal GP chi torna subito la trova di notte', () => {
  const piste = ['monza', 'prato', 'monza', 'gola', 'monza']; for (const id of ['monza', 'gola', 'albero', 'prato']) assert.equal(twistFor(id, piste, true), '');
  assert.deepEqual([[], ['prato'], ['prato', 'prato'], ['prato', 'prato', 'prato']].map((p) => twistFor('prato', p)), ['', '~notte', '', '~notte']);
});
test('varianti: nessuna pista è mai allo specchio, e di notte la strada è la stessa', () => {
  for (const def of [...TRACKS, ...PLANET_TRACKS]) { assert.equal(variant(def, '~specchio'), def, def.id); const a = makeTrack(def), b = makeTrack(variant(def, '~notte')); for (let i = 0; i < a.N; i += 40) assert.ok(a.x[i] === b.x[i] && a.z[i] === b.z[i], def.id); }
});
test('varianti: di notte ogni pista resta percorribile', () => {
  for (const def of TRACKS.filter((d) => variant(d, '~notte') !== d)) {
    const v = variant(def, '~notte'), t = makeTrack(v), race = makeRace(t, four, { rng: rng(8) }); assert.equal(t.base, def.id); assert.notEqual(t.name, def.name);
    while (!race.over && race.time < 220) step(race, []); assert.ok(race.over && race.karts.every((k) => k.done), t.id);
  }
});
