// Uscire dalla partita: il pulsante c'è su telefono e su schermo, e prima di uscire si dice sempre che cosa succede.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { IN_GARA, domanda } from '../src/game/uscita.js';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
test('uscita: la domanda dice che cosa si perde, in ogni caso', () => {
  const all = [{ capo: true }, { capo: true, gp: true, gare: 3 }, { capo: true, torneo: true }, { capo: true, scuola: true }, { capo: false }, { capo: false, gp: true }].map(domanda);
  for (const q of all) { assert.equal(q.titolo, 'Esci dalla partita?'); assert.ok(q.perche.length > 15 && q.perche.length < 130, q.perche); assert.ok(q.resta && q.esce && q.resta !== q.esce); }
  assert.match(all.at(-2).perche, /computer/); assert.notEqual(all[0].perche, all.at(-2).perche); assert.ok(new Set(all.map((q) => q.perche)).size >= 5);
});
test('uscita: dal conto alla rovescia al replay il pulsante c\'è, su telefono e su schermo', () => {
  assert.deepEqual([...IN_GARA].sort(), ['count', 'griglia', 'race', 'replay']);
  for (const f of ['index.html', 'pad.html']) { const t = read(f); assert.match(t, /<button [^>]*id="quit"[^>]*aria-label|<button [^>]*id="quit"[^>]*>Esci/, f); assert.match(t, /id="uscita"[^>]*role="alertdialog"/, f); }
  assert.ok(!read('index.html').split('id="tools"')[1].split('</div>')[0].includes('id="quit"'), 'il pulsante sparirebbe con gli attrezzi');
});
