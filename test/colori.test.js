import assert from 'node:assert/strict';
import { test } from 'node:test';
import { COLORS, assign, hue, isColor } from '../src/colori.js';
import { CHARS } from '../src/game/characters.js';
import { cleanLook } from '../src/garage.js';

test('colori: tutti diversi, e ogni pilota ha il suo', () => { assert.equal(new Set(COLORS.map((c) => c.color)).size, COLORS.length); assert.equal(new Set(COLORS.map((c) => c.nome)).size, COLORS.length); for (const c of CHARS) assert.equal(hue(c.id).color, c.color); });
test('colori: mai due uguali, chi c\'era prima tiene il suo', () => {
  assert.deepEqual(assign([{ char: 'orso', want: 'volpe' }, { char: 'volpe' }]).slice(0, 1), ['volpe']); const [, second] = assign([{ char: 'orso', want: 'volpe' }, { char: 'volpe' }]); assert.notEqual(second, 'volpe');
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let n = 0; n < 300; n++) { const chars = [...CHARS].sort(() => r() - 0.5), list = chars.map((c, i) => ({ char: c.id, want: i < 8 && r() < 0.8 ? COLORS[Math.floor(r() * COLORS.length)].id : undefined })), ids = assign(list); assert.equal(new Set(ids).size, list.length); assert.ok(ids.every(isColor)); }
});
test('colori: a squadre si può avere lo stesso', () => assert.deepEqual(assign([{ char: 'orso', want: 'rana' }, { char: 'volpe', want: 'rana' }, { char: 'rana' }], true), ['rana', 'rana', 'rana']));
test('colori: dal telefono passano solo quelli che esistono', () => { assert.equal(cleanLook({ color: 'nero' }).color, 'nero'); assert.equal(cleanLook({ color: '<b>' }).color, null); assert.equal(cleanLook(null).color, null); });
