// Pianeta Terra mosso: salti, scorciatoie, cubi, slancio. E la rimonta, che vale su ogni pista. Le posizioni stanno in src/game/terra.js.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import mondi from '../src/contenuti/mondi.json' with { type: 'json' };
import { CHARS } from '../src/game/characters.js';
import { firma } from '../src/game/salti.js';
import { DT, RIMONTA, makeRace, step } from '../src/game/sim.js';
import { makeTrack } from '../src/game/track.js';
import { PLANET_TRACKS, TRACKS, trackById } from '../src/game/tracks.js';

const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
const crew = (n, human = 0) => CHARS.slice(0, n).map((c, i) => ({ char: c.id, name: c.name, human: i < human }));
const run = (t, n, seed, see = () => {}) => { const r = makeRace(t, crew(n), { rng: rng(seed) }); while (!r.over && r.time < 480) { step(r, []); see(r, r.events.splice(0)); } return r; };
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;

for (const id of ['albero', 'gola', 'abisso', 'cuore']) {
  const def = trackById(id), t = makeTrack(def);
  test(`${id}: il mondo modellato ha gli stessi salti e la stessa scorciatoia della gara`, () => {
    const all = gunzipSync(readFileSync(new URL(`../public/mondi/${mondi[id].file}`, import.meta.url))), n = all.readUInt32LE(0); let at = 4 + n, info; for (const [name, size] of JSON.parse(all.subarray(4, 4 + n))) { if (name === `${id}.json`) info = JSON.parse(all.subarray(at, at + size)); at += size; } assert.equal(info.salti, firma(t));
  });
  test(`${id}: gradini, fossati, radici, pedane e una scorciatoia`, () => {
    const road = t.leaps.filter((l) => l.cut == null), kinds = new Set(road.map((l) => l.kind)); for (const k of ['gradini', 'fossato', 'pedana', ...({ abisso: ['conchiglia', 'getto', 'tentacolo'], cuore: ['radice', 'vertebra', 'geyser', 'fungo'] }[id] ?? ['radice'])]) assert.ok(kinds.has(k), k); assert.ok(road.length >= 9);
    assert.equal(t.cuts.length, 1); const [c] = t.cuts; assert.ok(c.d1 - c.d0 - c.len > 40, `accorcia di ${c.d1 - c.d0 - c.len} m`); for (const l of road) assert.ok(l.d > 60 && l.d + l.len < t.length - 60, `${l.kind} a ${l.d}: troppo vicino al via`);
  });
  test(`${id}: il computer salta, prende la scorciatoia, non tocca mai un muro e non viene mai rimesso in pista`, () => {
    let flights = 0, cuts = 0; for (const s of [1, 2]) { const r = run(t, 8, s, (_, ev) => { for (const e of ev) { if (e.type === 'stacco') flights++; if (e.type === 'cut') cuts++; assert.ok(!(e.type === 'bump' && e.wall), `muro a ${Math.round(e.d ?? 0)}`); assert.notEqual(e.type, 'respawn'); assert.notEqual(e.type, 'cutmiss'); } }); assert.ok(r.over && r.karts.every((k) => k.done)); }
    assert.ok(flights > 8 * 2 * 3 * 5, `${flights} voli`); assert.ok(cuts > 5, `${cuts} scorciatoie`);
  });
  test(`${id}: si va almeno il 20% più forte di prima`, () => {
    const before = makeTrack({ ...def, slancio: 1, leaps: [], cuts: [], cubi: null }), time = (q) => mean([1, 2, 3].flatMap((s) => run(q, 6, s).karts.map((k) => k.done))), a = time(before), b = time(t); assert.ok(a > 60 && b > 60, 'qualcuno non è arrivato'); assert.ok(a / b >= 1.2, `${a.toFixed(1)} s prima, ${b.toFixed(1)} s adesso`);
  });
  test(`${id}: tanti cubi, tutti in strada e mai uno sull'altro`, () => {
    const l = makeRace(t, crew(2), { rng: rng(1) }).boxes; assert.ok(l.length >= 250, `${l.length} cubi`); assert.ok(new Set(l.map((b) => b.lat.toFixed(0))).size > 12, 'sempre allo stesso posto');
    l.forEach((a, i) => { for (const b of l.slice(i + 1)) if (Math.abs(a.d - b.d) < 30) assert.ok(Math.hypot(a.x - b.x, a.z - b.z, a.y - b.y) > 2, `due cubi a ${Math.round(a.d)} m`); });
  });
}
test('fossato: chi arriva forte lo salta, chi va piano ci finisce dentro e perde tempo, ma ne esce', () => {
  const t = makeTrack(trackById('albero')), l = t.leaps.find((q) => q.acqua);
  const go = (v) => { // da pochi metri prima del salto, alla velocità data
    const r = makeRace(t, crew(1), { rng: () => 0.5 }), k = r.karts[0]; while (r.time < 0.1) step(r, []); const d = l.d + l.pit[0] - 6, p = t.at(d, 0); Object.assign(k, { x: p.x, z: p.z, h: p.h, dir: p.h, idx: Math.round(d / t.step) % t.N, base: d, dist: d, lat: 0, v, y: 0, vy: 0 });
    const ev = []; let n = 0; for (; n < 60 * 8 && k.dist < l.d + l.len + 2; n++) { k.item = null; step(r, []); ev.push(...r.events.splice(0).map((e) => e.type)); } assert.ok(k.dist > l.d + l.len, `fermo a ${k.dist - l.d}`); return [ev, n / 60];
  };
  const [fast, quick] = go(42), [slow, late] = go(8); assert.ok(fast.includes('stacco') && !fast.includes('pozza'), `${fast}`); assert.ok(slow.includes('pozza'), `${slow}`); assert.ok(late > quick * 1.3, `${quick} ${late}`);
});
test('slancio, salti e cubi nuovi stanno solo su Pianeta Terra: le altre piste restano come sono', () => {
  for (const d of [...TRACKS, ...PLANET_TRACKS]) if (!['albero', 'gola', 'abisso', 'cuore'].includes(d.id)) { const t = makeTrack(d); assert.equal(t.slancio, 1, d.id); assert.equal(t.leaps.length, 0, d.id); }
});
test('rimonta: su ogni pista chi gioca ed è molto indietro riceve aiuto, che cresce piano; chi è primo e il computer mai', () => {
  for (const d of [...TRACKS, ...PLANET_TRACKS]) {
    const t = makeTrack(d), r = makeRace(t, crew(3, 2), { rng: rng(4) }), [a, b, c] = r.karts, drive = (k) => { const p = t.at(k.dist + 24, 0), h = Math.atan2(p.x - k.x, p.z - k.z) - k.h; return { s: Math.max(-1, Math.min(1, -Math.atan2(Math.sin(h), Math.cos(h)) * 2)), g: true, b: false }; };
    let was = 0; while (r.time < 14) { b.v = Math.min(b.v, 6); step(r, [drive(a), { s: 0, g: false, b: false }]); assert.ok(b.rinc - was <= DT / RIMONTA.ease + 1e-9, d.id); was = b.rinc; assert.equal(c.rinc, 0, `${d.id}: il computer`); } // b resta quasi fermo
    assert.ok(b.rinc > 0.9, `${d.id}: ${b.rinc}`); assert.ok(a.rinc < 0.35, `${d.id}: chi va bene ${a.rinc}`);
  }
});
