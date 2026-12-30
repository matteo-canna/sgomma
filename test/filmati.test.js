// Le anteprime video delle mappe: ogni mappa di ogni pianeta ha la sua, leggera, in un formato che telefoni e Mac aprono.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import list from '../src/contenuti/filmati.json' with { type: 'json' };
import { PLANETS } from '../src/game/pianeti.js';

const dir = new URL('../public/filmati/', import.meta.url), read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
test('filmati: uno per mappa, col nome che cambia se cambia il filmato, e nessuno in più', () => {
  assert.deepEqual(Object.keys(list).sort(), PLANETS.flatMap((p) => p.mappe.map((m) => m.id)).sort()); assert.deepEqual(readdirSync(dir).sort(), Object.values(list).sort());
  let all = 0; for (const [id, f] of Object.entries(list)) { const b = readFileSync(new URL(f, dir)); all += b.length; assert.equal(f, `${id}-${createHash('sha256').update(b).digest('hex').slice(0, 8)}.mp4`); assert.ok(b.length > 40e3 && b.length < 900e3, `${id}: ${b.length}`); assert.equal(b.subarray(4, 8).toString(), 'ftyp'); assert.ok(b.includes('avc1'), `${id}: non è H.264`); assert.ok(b.indexOf('moov') < b.indexOf('mdat'), `${id}: non parte subito`); }
  assert.ok(all < 16e6, `${all}`);
});
test('filmati: si vedono nell\'elenco delle mappe di telefono e schermo, e si prendono dal sito', () => {
  assert.match(read('src/partita.js'), /filmato\(/); assert.match(read('src/pad/partita.js'), /film\(/); // la TV ha i suoi (public/anteprime), i telefoni questi: gli iPhone non aprono gli altri
  assert.match(read('public/_headers'), /\/filmati\/\*\n {2}Access-Control-Allow-Origin: \*/); assert.match(read('scripts/pacchetto.mjs'), /filmati/);
});
