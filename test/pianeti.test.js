import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { test } from 'node:test';
import { FAMILIES, PLANETS, about, allMaps, danger, familyOf, homeOf, isSoon, leading, mapsOf, toggleMap, traits } from '../src/game/pianeti.js';
import { MODE_IDS } from '../src/game/modes.js';
import { CHARS } from '../src/game/characters.js';
import { outline } from '../src/tracciati.js';
import SHAPES from '../src/contenuti/tracciati.json' with { type: 'json' };
import { makeTrack } from '../src/game/track.js';
import { PLANET_TRACKS, TRACKS, trackById } from '../src/game/tracks.js';

const all14 = { mappe: TRACKS.map((t) => ({ id: t.id })) }; // un pianeta finto con tante mappe
test('pianeti: Pianeta Terra con tutti i piloti e i kart, Formula con le sue monoposto, Moto con le sue tre piste; le piste classiche non stanno su nessun pianeta', () => { assert.deepEqual(PLANETS.map((p) => p.id), ['foresta', 'formula', 'moto']); const [p, f, m] = PLANETS; assert.deepEqual([m.monoposto, m.moto, m.kart, m.mappe.length], [true, true, ['moto'], 3]); assert.equal(p.piloti.length, CHARS.length); assert.ok(p.kart.includes(null) && p.kart.length > 1); assert.deepEqual([f.monoposto, f.kart, f.mappe.length], [true, ['monoposto'], 23]); for (const t of TRACKS) assert.equal(homeOf(t.id), undefined, t.id); });
test('piste classiche: lunghezza e difficoltà dicono il vero', () => { for (const t of TRACKS) { const m = about(t.id); assert.ok(Math.abs(makeTrack(t).length / 1000 - m.km) <= 0.051, t.id); assert.ok([1, 2, 3].includes(m.difficile), t.id); } assert.equal(about('albero').km, 3.8); });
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
test('pianeti modellati: file completi, leggeri e di un tipo che le app installate accettano', async () => {
  const root = new URL('../src/pianeti/', import.meta.url), ok = (await readFile(new URL('../electron/aggiorna.js', import.meta.url), 'utf8')).match(/const FILE = (\/.*\/);/)[1], FILE = new Function(`return ${ok}`)(); const ids = await readdir(root); assert.ok(ids.includes('foresta'));
  for (const id of ids) {
    assert.ok(PLANETS.some((p) => p.id === id), id); const files = (await readdir(new URL(`${id}/`, root))).sort(); const zone = JSON.parse(await readFile(new URL(`${id}/pianeta.json`, root), 'utf8')).altre ?? []; assert.deepEqual(files, ['mappa.webp', 'pianeta.json', 'rilievo-mappa.webp', 'rilievo.webp', 'terra.webp', ...zone.flatMap((_, i) => [`mappa-${i + 2}.webp`, `rilievo-${i + 2}.webp`])].sort()); let sum = 0; for (const f of files) { assert.match(`assets/${f}`, FILE); sum += (await stat(new URL(`${id}/${f}`, root))).size; } assert.ok(sum < 800 * 1024, `${id}: ${sum} byte`);
    const d = JSON.parse(await readFile(new URL(`${id}/pianeta.json`, root), 'utf8')), short = (x) => { const b = Buffer.from(x, 'base64'); return new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
    for (const [k, m] of [...Object.entries(d.modelli), ['fissi', d.fissi], ['cascate', d.cascate]]) { const n = short(m.v).length / 3; let i = 0, top = 0; for (const x of short(m.i)) { i += x; assert.ok(i >= 0, k); top = Math.max(top, i); } assert.equal(top, n - 1, `${k}: triangoli e punti non tornano`); }
    for (const [k, r] of Object.entries(d.posti)) { assert.ok(d.modelli[k], k); assert.equal(short(r).length % 9, 0, k); }
  }
});
test('Pianeta Terra: ogni sua mappa è modellata nel punto dove il pianeta si gira a mostrarla', async () => {
  const text = await readFile(new URL('../src/pianeta3d.js', import.meta.url), 'utf8'), PLACES = new Function(`return ${text.match(/export const PLACES = (\{[^]*?\} \});/)[1]}`)(), d = JSON.parse(await readFile(new URL('../src/pianeti/foresta/pianeta.json', import.meta.url), 'utf8'));
  assert.deepEqual([d.mappa, ...d.altre].map(([lat, lon]) => [+lat.toFixed(2), +lon.toFixed(2)]), PLANETS.find((p) => p.id === 'foresta').mappe.map((m) => PLACES.foresta[m.id].slice(0, 2)));
});
test('schede: ogni pista dei pianeti ha la sua foto', async () => { const photos = await readdir(new URL('../src/img/', import.meta.url)); for (const t of PLANET_TRACKS) assert.ok(photos.includes(`${t.id}.webp`), t.id); });
test('tracciati: ogni disegno combacia con la pista vera', () => {
  const all = [...TRACKS, ...PLANET_TRACKS]; assert.deepEqual(Object.keys(SHAPES), all.map((t) => t.id));
  for (const d of all) {
    const t = makeTrack(d), p = SHAPES[d.id], box = (v) => [Math.min(...v), Math.max(...v)], [x0, x1] = box(t.x), [z0, z1] = box(t.z), k = 100 / Math.max(x1 - x0, z1 - z0); assert.match(outline(d.id), /^M.*Z$/);
    for (let i = 0; i < p.length; i += 2) { const j = Math.floor(i / 2 * t.N / (p.length / 2)); assert.ok(Math.hypot((t.x[j] - (x0 + x1) / 2) * k - p[i], (t.z[j] - (z0 + z1) / 2) * k - p[i + 1]) < 0.2, `${d.id}, punto ${i / 2}: il disegno va rifatto`); }
  }
});
test('coming soon: battaglie, tornei e allenamento sono spenti; gara, coppie e pazza no', () => { for (const k of ['battaglia', 'cups', 'school', ...FAMILIES.battaglia]) assert.ok(isSoon(k), k); for (const k of ['gp', 'singola', 'altre', 'gara', 'coppie', 'pazza']) assert.ok(!isSoon(k), k); });
