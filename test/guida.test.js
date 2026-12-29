// Il pianeta Formula: solo guida, boost elettrico, tre settori, giro veloce e record personali.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import FORMULA from '../src/contenuti/formula.json' with { type: 'json' };
import { sounds } from '../src/contenuti/schermo.js';
import { bestTimes, emptySeason, fastestEver, keepTimes, loadSeason } from '../src/game/campionato.js';
import { CHARS } from '../src/game/characters.js';
import { pickDares } from '../src/game/dares.js';
import { ERS, dash, knowBest, lamps, mineBest, study } from '../src/game/guida.js';
import { danger, mapsOf, planetById } from '../src/game/pianeti.js';
import { DT, makeRace, step } from '../src/game/sim.js';
import { makeTrack } from '../src/game/track.js';
import { TRACKS, variant } from '../src/game/tracks.js';
import lists from '../src/contenuti/sfide.json' with { type: 'json' };

const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }, def = (id) => FORMULA.find((t) => t.id === id);
const crew = (n, human = 0) => CHARS.slice(0, n).map((c, i) => ({ char: c.id, name: c.name, human: i < human, aid: { gas: true, steer: true, hand: true } }));
const put = (r, k, d, v = 50) => { const t = r.track, p = t.at(d, 0); Object.assign(k, { x: p.x, z: p.z, ox: p.x, oz: p.z, h: p.h, dir: p.h, v, idx: Math.round(d / t.step) % t.N, base: Math.round(d / t.step), dist: d, lat: 0, px: 0, pz: 0 }); };

/** L'inizio del rettilineo più lungo, dove la strada è già dritta davvero. */
const dry = (t) => { const { run, bend } = study(t); let i = run.indexOf(Math.max(...run)); while (bend[i % t.N] > 0) i++; return (i % t.N) * t.step; };

for (const d of FORMULA) test(`${d.id}: niente bonus, salti, scorciatoie né ostacoli, nemmeno allo specchio`, () => {
  for (const t of [makeTrack(d), makeTrack(variant(d, '~specchio'))]) { assert.ok(t.pure); assert.equal(t.pads.length + t.ramps.length + t.movers.length + t.cuts.length, 0); }
  const t = makeTrack(d), r = makeRace(t, crew(6), { rng: rng(5), laps: 1 }), seen = {}; assert.equal(r.boxes.length, 0);
  while (!r.over && r.time < 120) { step(r, []); for (const e of r.events.splice(0)) seen[e.type] = (seen[e.type] ?? 0) + 1; for (const k of r.karts) assert.ok(k.y === 0 && k.boost === 0 && !k.item); }
  for (const w of ['pickup', 'use', 'boost', 'land', 'cut', 'boxpop']) assert.ok(!seen[w], w); assert.equal(seen.sector, 18); assert.equal(seen.laptime, 6); assert.ok(seen.elec > 5);
  const { lines, bend } = study(t); assert.ok(lines[0] > t.length * 0.25 && lines[0] < t.length * 0.42 && lines[1] > t.length * 0.58 && lines[1] < t.length * 0.75); for (const x of lines) assert.ok(bend[Math.round(x / t.step) % t.N] < 0.5, 'un settore finisce in curva');
});
test('gli altri pianeti restano come sono', () => { for (const d of TRACKS) { const t = makeTrack(d), r = makeRace(t, crew(2)); assert.ok(!t.pure && !r.pure); assert.ok(r.boxes.length > 0); assert.equal(r.karts[0].ers, undefined); } });
test('boost: cinque secondi in tutto, anche a pezzi, e finito si riparte solo rilasciando', () => {
  const t = makeTrack(def('monza')), from = dry(t), r = makeRace(t, crew(1, 1)), k = r.karts[0]; r.time = 1; put(r, k, from);
  const go = (sec, e) => { let on = 0; for (let s = 0; s < sec - 1e-9; s += DT) { put(r, k, from, k.v); step(r, [{ s: 0, g: true, b: false, e }]); on += k.elec ? DT : 0; } return on; };
  assert.equal(k.ers, ERS.full); let used = go(1, true); used += go(0.5, false); used += go(1.5, true); used += go(0.4, false); assert.ok(Math.abs(used - 2.5) < 0.05, `${used}`); assert.ok(Math.abs(k.ers - 2.5) < 0.05); used += go(4, true); assert.ok(Math.abs(used - 5) < 0.06, `${used}`); assert.equal(k.ers, 0); assert.ok(!k.elec);
  const before = r.events.filter((e) => e.type === 'elecoff' && e.empty).length; assert.equal(before, 1); k.ers = 2; assert.equal(go(0.5, true), 0); go(0.05, false); assert.ok(go(0.5, true) > 0.45);
});
test('boost: si corre più forte, solo sull\'asfalto e solo dopo il via', () => {
  const t = makeTrack(def('monza')), from = dry(t), top = (e) => { const r = makeRace(t, crew(1, 1)), k = r.karts[0]; r.time = 1; put(r, k, from); for (let i = 0; i < 180; i++) step(r, [{ s: 0, g: true, b: false, e }]); return k.v; };
  const a = top(false), b = top(true); assert.ok(b > a * 1.15 && b < a * 1.35, `${a} ${b}`);
  const r = makeRace(t, crew(1, 1)), k = r.karts[0]; for (let i = 0; i < 60; i++) step(r, [{ s: 0, g: true, b: false, e: true }]); assert.equal(k.ers, ERS.full); r.time = 1; put(r, k, from); k.x += 0; Object.assign(k, { ...(() => { const p = t.at(from, t.half + 3); return { x: p.x, z: p.z, lat: t.half + 3 }; })() }); step(r, [{ s: 0, g: true, b: false, e: true }]); step(r, [{ s: 0, g: true, b: false, e: true }]); assert.ok(k.off && !k.elec);
});
for (const d of FORMULA) test(`${d.id}: la batteria si ricarica in curva, non sul dritto né sull'erba, e un giro ne rende quanto deve`, () => {
  const t = makeTrack(d), { bend, gain } = study(t), r = makeRace(t, crew(1, 1)), k = r.karts[0]; r.time = 1; const tight = bend.indexOf(1), flat = Math.round(dry(t) / t.step), try1 = (i, lat = 0) => { put(r, k, i * t.step); if (lat) { const p = t.at(i * t.step, lat); Object.assign(k, { x: p.x, z: p.z, lat }); step(r, [{ s: 0, g: true, b: false, e: false }]); } k.ers = 1; step(r, [{ s: 0, g: true, b: false, e: false }]); return k.ers - 1; };
  assert.ok(tight >= 0 && try1(tight) > 0.002); assert.equal(try1(flat), 0); assert.equal(try1(tight, t.half + 2.5), 0); assert.ok(Math.abs(bend.reduce((a, b) => a + b, 0) * t.step * gain - ERS.lap) < 0.1);
});
test('derapata: sul pianeta Formula gira ma non salta e non regala spinte', () => {
  const t = makeTrack(def('silverstone')), i = study(t).bend.indexOf(1), r = makeRace(t, crew(1, 1)), k = r.karts[0], side = Math.sign(t.curv[i]); k.aid = { gas: true, steer: false, hand: true }; r.time = 1; put(r, k, i * t.step); let slid = false;
  for (let n = 0; n < 90; n++) { step(r, [{ s: side * 0.7, g: true, b: true }]); slid ||= k.drift === side; assert.equal(k.y, 0); assert.equal(k.charge, 0); } assert.ok(slid); step(r, [{ s: 0, g: true, b: false }]); assert.equal(k.boost, 0); assert.ok(!r.events.some((e) => e.type === 'boost'));
});
test('tempi: tre settori fanno un giro, viola è il migliore di tutti, verde il migliore di chi guida', () => {
  const t = makeTrack(def('spielberg')), r = makeRace(t, crew(4), { rng: rng(11) }), ev = []; r.karts[2].human = true; r.karts[2].auto = false; knowBest(r.karts[2], { lap: 1, sec: [1, 99, 1] });
  while (!r.over && r.time < 260) { step(r, r.karts.map((k) => { if (!k.human) return undefined; const p = t.at(k.dist + 26, 0), a = Math.atan2(p.x - k.x, p.z - k.z) - k.h; return { s: Math.max(-1, Math.min(1, -Math.atan2(Math.sin(a), Math.cos(a)) * 2.6)), g: true, b: false }; })); ev.push(...r.events.splice(0)); }
  for (const k of r.karts) { const s = ev.filter((e) => e.type === 'sector' && e.slot === k.slot), l = ev.filter((e) => e.type === 'laptime' && e.slot === k.slot); assert.equal(s.length, 9); assert.equal(l.length, 3); l.forEach((x, i) => assert.ok(Math.abs(x.t - s.slice(i * 3, i * 3 + 3).reduce((a, b) => a + b.t, 0)) < 1e-6)); assert.ok(Math.abs(l.reduce((a, b) => a + b.t, 0) - k.done) < 1e-6); }
  const laps = ev.filter((e) => e.type === 'laptime'), top = Math.min(...laps.map((e) => e.t)); assert.equal(r.best.lap.t, top); let low = Infinity; for (const e of laps) { assert.equal(e.top, e.t < low); if (e.top) assert.equal(e.tone, 'viola'); low = Math.min(low, e.t); }
  const mine = ev.filter((e) => e.slot === 2 && e.type === 'sector'); assert.ok(mine.filter((e) => e.j !== 1).every((e) => !e.record)); assert.ok(mine.find((e) => e.j === 1).record); assert.equal(mineBest(r.karts[2]), 1); assert.ok(mineBest(r.karts[2], 1) < 30); assert.ok(!laps.some((e) => e.slot === 2 && e.record));
});
test('tempi: se per un pezzo di giro ha guidato il computer, quel giro non è un record personale', () => {
  const t = makeTrack(def('spielberg')), r = makeRace(t, crew(1, 1), { rng: rng(2) }), k = r.karts[0]; k.auto = true; const ev = []; while (k.tm.n < 3) { step(r, []); ev.push(...r.events.splice(0)); } assert.equal(k.tm.best.lap, null); assert.ok(!ev.some((e) => e.record || e.tone === 'verde'));
});
test('campionato: i giri migliori restano, per pista e per persona; i vecchi tempi di gara del pianeta Formula no', () => {
  const s = emptySeason(1); assert.equal(bestTimes(s, 'monza', 'Leo'), null); assert.ok(keepTimes(s, 'monza', 'Leo', { lap: 50.12345, sec: [16, null, 17] })); assert.ok(!keepTimes(s, 'monza', ' leo ', { lap: 51, sec: [16.5, null, 18] })); assert.ok(keepTimes(s, 'monza', 'leo', { lap: null, sec: [null, 15, null] })); assert.deepEqual(bestTimes(s, 'monza', 'LEO'), { name: 'leo', lap: 50.123, sec: [16, 15, 17] }); keepTimes(s, 'monza', 'Anna', { lap: 49, sec: [null, null, null] }); assert.equal(fastestEver(s, 'monza').name, 'Anna'); assert.equal(fastestEver(s, 'spa'), null);
  const old = { ...emptySeason(1), records: { foresta: { t: 90 }, monza: { t: 120 } } }; delete old.guida; const back = loadSeason(JSON.stringify(old)); assert.deepEqual(Object.keys(back.records), ['foresta']); back.records.monza = { t: 140 }; assert.ok(loadSeason(JSON.stringify(back)).records.monza);
});
test('testi e sfide parlano di guida', () => {
  for (const m of mapsOf(planetById('formula'))) { assert.match(danger(m), /guida/); assert.doesNotMatch(m.testo, /turbo/i); }
  for (const w of ['settore', 'verde', 'viola', 'elettrico', 'elettricofine', 'scarica', 'piena', 'corrente']) assert.ok(sounds[w], w);
  const t = makeTrack(def('monza')); for (let n = 0; n < 60; n++) for (const d of pickDares({ people: [{ pid: 'a', char: 'orso', level: n % 3 / 2 }], lists, night: new Map(), used: new Map(), track: t, mode: 'gara', rng: rng(n) }).values()) assert.ok(['sorpassi', 'testa', 'rimonta', 'vittorie', 'podi', 'gare', 'piste', 'personaggi', 'viola', 'pulito', 'scatto', 'duello', 'veloce'].includes(d.misura), d.misura); // con tre giri niente sosta: non serve fermarsi
});
test('ali mobili: aprendosi si sdraiano tutte e due, davanti abbassando il bordo dietro e dietro alzando quello davanti', async () => {
  const { readFileSync } = await import('node:fs'), src = readFileSync(new URL('../src/game/ricca/kart.js', import.meta.url), 'utf8'), at = (n) => new RegExp(`${n}: \\[([\\d.-]+), ([\\d.-]+), ([\\d.-]+)`).exec(src).slice(1).map(Number);
  // Il bordo libero di ogni ala nel modello (modelli/monoposto.py): altezza e avanti, da chiusa.
  for (const [name, y, z, from, to] of [['AlaDavanti', 0.493, 2.516, 0.2, 0.13], ['AlaDietro', 1.13, -2.62, 0.2, 0.05]]) { const [py, pz, turn] = at(name), dy = y - py, dz = z - pz, now = dy * Math.cos(turn) - dz * Math.sin(turn); assert.ok(Math.abs(dy) > from && Math.abs(now) < to, `${name}: ${dy} -> ${now}`); }
});
test('cruscotto: la marcia sale con la velocità, da fermi è in folle; il semaforo ne accende una alla volta e si spegne al via', () => {
  assert.deepEqual(dash(0), { kmh: 0, gear: 'N', rev: 0 }); let was = 0; for (let v = 1; v < 85; v += 0.5) { const d = dash(v); assert.ok(d.gear >= was && d.gear <= 8 && d.rev >= 0 && d.rev <= 1, `${v}`); was = d.gear; } assert.equal(was, 8); assert.equal(dash(-10).kmh, 44);
  let n = 0; const seen = []; for (let t = -6; t < 1; t += 1 / 60) { const l = lamps(t); if (l !== n) { seen.push(l); n = l; } } assert.deepEqual(seen, [1, 2, 3, 4, 5, 0]); assert.equal(lamps(-0.01), 5); assert.equal(lamps(0), 0);
});
test('pianeta Formula: cinque autodromi ben distanti, e ogni pista ha un disegno da metterci', async () => {
  const { readFileSync } = await import('node:fs'), src = readFileSync(new URL('../src/pianeta-formula.js', import.meta.url), 'utf8'), spots = JSON.parse(/SPOTS = (\[\[.*?\]\])/.exec(src)[1]), first = /FIRST = \[(.*?)\]/.exec(src)[1].match(/\w+/g), shapes = JSON.parse(readFileSync(new URL('../src/contenuti/tracciati.json', import.meta.url), 'utf8')), size = Number(/SIZE = ([\d.]+)/.exec(src)[1]), R = Math.PI / 180;
  assert.equal(spots.length, first.length); for (const id of first) assert.ok(def(id), id); for (const t of FORMULA) { const s = shapes[t.id]; assert.ok(s?.length > 100, t.id); assert.ok(Math.max(...s.map(Math.abs)) * size < 32, t.id); }
  const v = spots.map(([a, o]) => [Math.cos(a * R) * Math.sin(o * R), Math.sin(a * R), Math.cos(a * R) * Math.cos(o * R)]); for (let i = 0; i < v.length; i++) for (let j = 0; j < i; j++) assert.ok(Math.acos(v[i].reduce((s, x, k) => s + x * v[j][k], 0)) / R > 66);
});
