import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cleanCode, isCode, readQr } from '../src/pad/stanza.js';
import { randomCode } from '../src/net.js';

const HERE = 'sgomma.esempio.dev';
test('codice: ogni codice creato dal Mac si può scrivere, anche minuscolo e con spazi', () => { for (let i = 0; i < 500; i++) { const c = randomCode(); assert.ok(isCode(c)); assert.equal(cleanCode(` ${c.slice(0, 3).toLowerCase()} -${c.slice(3)}x`), c); } });
test('codice: le lettere che si confondono non passano', () => { assert.equal(cleanCode('O0I1ab'), 'AB'); assert.equal(isCode('ABCDE'), false); });
test('QR: vale solo quello di Sgomma', () => {
  assert.deepEqual(readQr(`https://${HERE}/pad?r=ABC234`, HERE), { code: 'ABC234' });
  assert.deepEqual(readQr('http://192.168.1.20:4747/pad?r=ABC234', HERE), { code: 'ABC234', go: 'http://192.168.1.20:4747/pad?r=ABC234' });
  assert.deepEqual(readQr('ABC234', HERE), { code: 'ABC234' });
  for (const bad of ['https://altro.sito/pad?r=ABC234', 'http://altro.sito/pad?r=ABC234', `https://${HERE}/pad?r=ABC`, `https://${HERE}/altro?r=ABC234`, `javascript:alert(1)//${HERE}/pad?r=ABC234`, 'ciao', 'http://192.168.1.20.cattivo.it/pad?r=ABC234', 'http://8.8.8.8/pad?r=ABC234']) assert.equal(readQr(bad, HERE), null, bad);
});
