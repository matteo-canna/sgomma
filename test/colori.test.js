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
/** Distanza fra due colori come li vede l'occhio; `blind` = chi confonde rosso e verde. */
function apart(a, b, blind) {
  const D = blind ? [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]] : [[1, 0, 0], [0, 1, 0], [0, 0, 1]], M = [[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]], mul = (m, v) => m.map((r) => r.reduce((s, x, i) => s + x * v[i], 0));
  const lab = (h) => { const l = [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16); return c > 10 ? ((c / 255 + 0.055) / 1.055) ** 2.4 : c / 255 / 12.92; }), [x, y, z] = mul(M, mul(D, l).map((v) => Math.min(1, Math.max(0, v)))).map((v, i) => v / [0.9505, 1, 1.089][i]).map((v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116)); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
  const p = lab(a), q = lab(b); return Math.hypot(...p.map((v, i) => v - q[i]));
}
test('colori: si distinguono dal divano, anche per chi confonde rosso e verde', () => {
  for (const [blind, min] of [[false, 34], [true, 15]]) { let worst = [1e9]; for (const a of COLORS) for (const b of COLORS) if (a.id < b.id) { const d = apart(a.color, b.color, blind); if (d < worst[0]) worst = [d, a.nome, b.nome]; } console.log(blind ? 'rosso-verde' : 'normale', worst); assert.ok(worst[0] > min, `${worst}`); }
});
