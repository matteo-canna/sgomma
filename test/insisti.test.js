import assert from 'node:assert/strict';
import test from 'node:test';
import { insist } from '../src/game/ricca/insisti.js';

test('una richiesta persa si rifà, e si smette appena riesce', async () => {
  let asked = 0; const got = await insist(async () => { if (++asked < 3) throw new Error('rete'); return 'mondo'; }, 5, 0);
  assert.equal(got, 'mondo'); assert.equal(asked, 3);
});
test('se la rete non torna, dopo i tentativi previsti si arrende con il vero errore', async () => {
  let asked = 0; await assert.rejects(insist(async () => { asked++; throw new Error('rete giù'); }, 4, 0), /rete giù/); assert.equal(asked, 4);
});
