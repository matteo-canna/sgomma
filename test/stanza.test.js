import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AIM, cleanCode, cropFor, isCode, lensFor, readQr } from '../src/pad/stanza.js';
import { randomCode } from '../src/net.js';

const HERE = 'sgomma.esempio.dev';
test('codice: ogni codice creato dal Mac si può scrivere, anche minuscolo e con spazi', () => { for (let i = 0; i < 500; i++) { const c = randomCode(); assert.ok(isCode(c)); assert.equal(cleanCode(` ${c.slice(0, 3).toLowerCase()} -${c.slice(3)}x`), c); } });
test('codice: le lettere che si confondono non passano', () => { assert.equal(cleanCode('O0I1ab'), 'AB'); assert.equal(isCode('ABCDE'), false); });
test('QR: vale solo quello di Formula Folle', () => {
  assert.deepEqual(readQr(`https://${HERE}/pad?r=ABC234`, HERE), { code: 'ABC234' });
  assert.deepEqual(readQr('http://192.168.1.20:4747/pad?r=ABC234', HERE), { code: 'ABC234', go: 'http://192.168.1.20:4747/pad?r=ABC234' });
  assert.deepEqual(readQr('ABC234', HERE), { code: 'ABC234' });
  for (const bad of ['https://altro.sito/pad?r=ABC234', 'http://altro.sito/pad?r=ABC234', `https://${HERE}/pad?r=ABC`, `https://${HERE}/altro?r=ABC234`, `javascript:alert(1)//${HERE}/pad?r=ABC234`, 'ciao', 'http://192.168.1.20.cattivo.it/pad?r=ABC234', 'http://8.8.8.8/pad?r=ABC234']) assert.equal(readQr(bad, HERE), null, bad);
});
test('zoom: la fotocamera arriva fin dove può, dal suo punto di partenza', () => { const caps = { min: 1, max: 3 }; assert.equal(lensFor(2, 1, caps), 2); assert.equal(lensFor(6, 1, caps), 3); assert.equal(lensFor(1, 2, { min: 1, max: 10 }), 2); assert.equal(lensFor(4, 1, null), 1); });
test('zoom: il QR si cerca nella parte che si vede, sempre dentro il video e attorno al riquadro', () => {
  assert.deepEqual(cropFor(1920, 1080, 390, 844, 1), [0, 0, 1920, 1080]);
  for (const [w, h, W, H] of [[1920, 1080, 390, 844], [1080, 1920, 390, 844], [1920, 1080, 844, 390]]) for (const z of [1.5, 3, 6]) {
    const [x, y, cw, ch] = cropFor(w, h, W, H, z), s = Math.max(W / w, H / h); assert.ok(x >= 0 && y >= 0 && x + cw <= w + 1e-6 && y + ch <= h + 1e-6); assert.ok(Math.abs(cw - W / s / z) < 1e-6);
    assert.ok(Math.abs(x + cw * AIM.x - ((w - W / s) / 2 + (W / s) * AIM.x)) < 1e-6 && Math.abs(y + ch * AIM.y - ((h - H / s) / 2 + (H / s) * AIM.y)) < 1e-6);
  }
});
