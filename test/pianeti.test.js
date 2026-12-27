import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { FAMILIES, PLANETS, about, allMaps, danger, familyOf, homeOf, isSoon, leading, mapsOf, toggleMap, traits } from '../src/game/pianeti.js';
import { MODE_IDS } from '../src/game/modes.js';
import { CHARS } from '../src/game/characters.js';
import { outline } from '../src/tracciati.js';
import SHAPES from '../src/contenuti/tracciati.json' with { type: 'json' };
import { makeTrack } from '../src/game/track.js';
import { PLANET_TRACKS, TRACKS, trackById } from '../src/game/tracks.js';

const all14 = { mappe: TRACKS.map((t) => ({ id: t.id })) }; // un pianeta finto con tante mappe
test('pianeti: c\'è solo Foresta, con tutti i piloti e i kart; le piste classiche non stanno su nessun pianeta', () => { assert.deepEqual(PLANETS.map((p) => p.id), ['foresta']); const [p] = PLANETS; assert.equal(p.piloti.length, CHARS.length); assert.ok(p.kart.includes(null) && p.kart.length > 1); for (const t of TRACKS) assert.equal(homeOf(t.id), undefined, t.id); });
test('piste classiche: lunghezza e difficoltà dicono il vero', () => { for (const t of TRACKS) { const m = about(t.id); assert.ok(Math.abs(makeTrack(t).length / 1000 - m.km) <= 0.051, t.id); assert.ok([1, 2, 3].includes(m.difficile), t.id); } assert.equal(about('albero').km, 3); });
test('pianeti: ogni mappa esiste e la sua scheda dice il vero', () => {
  assert.equal(new Set(PLANETS.map((p) => p.id)).size, PLANETS.length);
  for (const p of PLANETS) { for (const m of mapsOf(p)) { const t = makeTrack(trackById(m.id)), tags = traits(m); assert.ok(Math.abs(t.length / 1000 - m.km) <= 0.051, `${m.id} ${t.length}`); assert.ok(m.testo.length > 20 && m.testo.length < 90, m.id); assert.ok([1, 2, 3].includes(m.difficile)); assert.equal(tags.includes('Scorciatoia'), t.cuts.length > 0, m.id); assert.ok(!danger(m).includes('undefined')); assert.equal(danger(m).startsWith('Attenti'), t.movers.length > 0, m.id); assert.equal(tags.some((x) => x.includes('ramp')), t.ramps.length > 0, m.id); assert.ok(m.name); } }
});
test('pianeti: un GP corre tutte le mappe in ordine; si tolgono e si rimettono al loro posto', () => {
  let l = allMaps(all14); assert.deepEqual(l, TRACKS.map((t) => t.id)); l = toggleMap(all14, l, 'foresta'); assert.deepEqual(l.slice(0, 3), ['prato', 'deserto', 'ghiaccio']); assert.equal(l.length, 13); assert.deepEqual(toggleMap(all14, l, 'foresta'), allMaps(all14));
  l = []; for (const id of ['notte', 'prato', 'circo']) l = toggleMap(all14, l, id); assert.deepEqual(l, ['prato', 'notte', 'circo']);
});
test('pianeti: vince il più votato, a pari merito decide chi comanda', () => { const ids = ['a', 'b', 'c']; assert.equal(leading(['a', 'b', 'b', null], 'a', ids), 'b'); assert.equal(leading(['a', 'b'], 'b', ids), 'b'); assert.equal(leading(['a', 'b'], 'c', ids), 'a'); assert.equal(leading([null], null, ids), null); assert.equal(leading([], null, ['solo']), 'solo'); });
test('modalità: ognuna sta in una famiglia sola', () => { assert.deepEqual(Object.values(FAMILIES).flat().sort(), [...MODE_IDS].sort()); assert.equal(familyOf('calcio'), 'battaglia'); });
test('pianeti: ognuno ha il suo aspetto in 3D, con un posto per ogni sua pista', async () => {
  const text = await readFile(new URL('../src/pianeta3d.js', import.meta.url), 'utf8'), PLACES = new Function(`return ${text.match(/export const PLACES = (\{[^]*?\} \});/)[1]}`)();
  assert.deepEqual(Object.keys(PLACES), PLANETS.map((p) => p.id)); for (const p of PLANETS) for (const m of p.mappe) assert.equal(PLACES[p.id][m.id]?.length, 3, m.id);
});
test('tracciati: ogni disegno combacia con la pista vera', () => {
  const all = [...TRACKS, ...PLANET_TRACKS]; assert.deepEqual(Object.keys(SHAPES), all.map((t) => t.id));
  for (const d of all) {
    const t = makeTrack(d), p = SHAPES[d.id], box = (v) => [Math.min(...v), Math.max(...v)], [x0, x1] = box(t.x), [z0, z1] = box(t.z), k = 100 / Math.max(x1 - x0, z1 - z0); assert.match(outline(d.id), /^M.*Z$/);
    for (let i = 0; i < p.length; i += 2) { const j = Math.floor(i / 2 * t.N / (p.length / 2)); assert.ok(Math.hypot((t.x[j] - (x0 + x1) / 2) * k - p[i], (t.z[j] - (z0 + z1) / 2) * k - p[i + 1]) < 0.2, `${d.id}, punto ${i / 2}: il disegno va rifatto`); }
  }
});
test('coming soon: battaglie, tornei e allenamento sono spenti; gara, coppie e pazza no', () => { for (const k of ['battaglia', 'cups', 'school', ...FAMILIES.battaglia]) assert.ok(isSoon(k), k); for (const k of ['gp', 'singola', 'altre', 'gara', 'coppie', 'pazza']) assert.ok(!isSoon(k), k); });
