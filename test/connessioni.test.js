// La finestra « Rete · QR » del Mac: le misure mandate dai telefoni e la parola che le riassume.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

registerHooks({ load: (url, context, next) => (url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, context)) });
const { aggiornaRete, statoRete } = await import('../src/connessioni.js');

test('si tengono solo misure sensate', () => {
  const p = {}; for (const d of [{}, { ms: 'x', jitter: 1 }, { ms: 10 }, { ms: NaN, jitter: 2 }]) aggiornaRete(p, d); assert.equal(p.rete, undefined);
  aggiornaRete(p, { ms: 99999, jitter: -4, diretta: 'si' }); assert.equal(p.rete.ms, 9999); assert.equal(p.rete.jitter, 0); assert.equal(p.rete.diretta, false);
});
test('una parola per ogni telefono', () => {
  const now = 1e6, p = (ms, jitter, more) => ({ on: true, rete: { ms, jitter, at: now - 1000 }, ...more });
  assert.deepEqual([p(20, 3), p(60, 5), p(20, 20), p(150, 3), p(30, 50)].map((x) => statoRete(x, now)), ['Ottima', 'Buona', 'Buona', 'Instabile', 'Instabile']);
  assert.equal(statoRete(p(20, 3, { on: false }), now), 'Scollegato'); assert.equal(statoRete(p(20, 3, { cover: true }), now), 'Guida il computer'); assert.equal(statoRete({ on: true }, now), 'In attesa'); assert.equal(statoRete({ on: true, rete: { ms: 9, jitter: 1, at: now - 20000 } }, now), 'In attesa');
});
