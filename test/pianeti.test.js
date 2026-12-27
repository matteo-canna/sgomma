import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FAMILIES, PLANETS, danger, familyOf, leading, lengths, mapsOf, pickMaps, planetArt, planetById, toggleMap, traits } from '../src/game/pianeti.js';
import { MODE_IDS } from '../src/game/modes.js';
import { CHARS } from '../src/game/characters.js';
import { makeTrack } from '../src/game/track.js';
import { TRACKS } from '../src/game/tracks.js';

const base = planetById('base');
test('pianeti: Base ha tutte le mappe e tutti i piloti di oggi', () => { assert.deepEqual(base.mappe.map((m) => m.id), TRACKS.map((t) => t.id)); assert.equal(base.piloti.length, CHARS.length); assert.ok(base.kart.includes(null) && base.kart.length > 1); });
test('pianeti: ogni mappa esiste e la sua scheda dice il vero', () => {
  assert.equal(new Set(PLANETS.map((p) => p.id)).size, PLANETS.length);
  for (const p of PLANETS) { assert.match(planetArt(p), /^<svg/); for (const m of mapsOf(p)) { const t = makeTrack(TRACKS.find((x) => x.id === m.id)), tags = traits(m); assert.ok(Math.abs(t.length / 1000 - m.km) <= 0.051, `${m.id} ${t.length}`); assert.ok(m.testo.length > 20 && m.testo.length < 90, m.id); assert.ok([1, 2, 3].includes(m.difficile)); assert.equal(tags.includes('Scorciatoia'), t.cuts.length > 0, m.id); assert.ok(!danger(m).includes('undefined')); assert.ok(m.name); } }
});
test('pianeti: un GP non ripete le mappe e lascia per ultime quelle appena corse', () => {
  assert.deepEqual(lengths(base), [4, 8, 14]); const recent = ['prato', 'foresta', 'deserto', 'ghiaccio', 'spiaggia', 'notte', 'vulcano', 'ciliegi', 'giungla', 'sapone'];
  for (let i = 0; i < 40; i++) { const l = pickMaps(base, 4, recent); assert.equal(new Set(l).size, 4); assert.deepEqual([...l].sort(), ['autunno', 'circo', 'formaggio', 'merenda']); } assert.deepEqual(pickMaps(base, 14), TRACKS.map((t) => t.id)); assert.ok(new Set(Array.from({ length: 30 }, () => pickMaps(base, 4)[0])).size > 3);
});
test('pianeti: le mappe si aggiungono in fondo e si tolgono toccandole', () => { let l = []; for (const id of ['notte', 'prato', 'circo']) l = toggleMap(base, l, id); assert.deepEqual(l, ['notte', 'prato', 'circo']); l = toggleMap(base, l, 'notte'); assert.deepEqual(l, ['prato', 'circo']); assert.equal(toggleMap(base, l, 'inventata'), l); assert.deepEqual(toggleMap(base, ['prato'], 'prato'), []); });
test('pianeti: vince il più votato, a pari merito decide chi comanda', () => { const ids = ['a', 'b', 'c']; assert.equal(leading(['a', 'b', 'b', null], 'a', ids), 'b'); assert.equal(leading(['a', 'b'], 'b', ids), 'b'); assert.equal(leading(['a', 'b'], 'c', ids), 'a'); assert.equal(leading([null], null, ids), null); assert.equal(leading([], null, ['solo']), 'solo'); });
test('modalità: ognuna sta in una famiglia sola', () => { assert.deepEqual(Object.values(FAMILIES).flat().sort(), [...MODE_IDS].sort()); assert.equal(familyOf('calcio'), 'battaglia'); });
