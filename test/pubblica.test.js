import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fingerprint, nextVersion } from '../scripts/impronta.mjs';

test('versione: sale da sola se il gioco è cambiato, resta ferma se è uguale, rispetta un numero scelto a mano', () => {
  assert.equal(nextVersion('2.2.1', { version: '2.2.1', fonte: 'a' }, 'b'), '2.2.2'); assert.equal(nextVersion('2.2.1', { version: '2.2.9', fonte: 'a' }, 'b'), '2.2.10');
  assert.equal(nextVersion('2.2.1', { version: '2.2.9', fonte: 'b' }, 'b'), null); assert.equal(nextVersion('2.3.0', { version: '2.2.9', fonte: 'b' }, 'b'), '2.3.0'); assert.equal(nextVersion('2.2.1', { version: '2.2.1' }, 'b'), '2.2.2');
});
test('versione: contano gioco e dipendenze, non documenti, prove, numero o pacchetti già fatti', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'impronta-')), put = (n, t) => { fs.mkdirSync(path.dirname(path.join(d, n)), { recursive: true }); fs.writeFileSync(path.join(d, n), t); }, lock = (version, three) => put('package-lock.json', JSON.stringify({ version, packages: { '': { version, dependencies: { three } }, 'node_modules/three': { version: three } } }));
  put('src/main.js', '1'); put('index.html', 'x'); lock('1.0.0', '1'); const base = fingerprint(d);
  put('README.md', 'ciao'); put('test/a.test.js', '1'); put('public/aggiornamento/versione.json', '{}'); put('src/.DS_Store', '?'); lock('1.0.1', '1'); assert.equal(fingerprint(d), base);
  put('src/main.js', '2'); const next = fingerprint(d); assert.notEqual(next, base); put('src/nuovo.js', ''); assert.notEqual(fingerprint(d), next); const more = fingerprint(d); lock('1.0.1', '2'); assert.notEqual(fingerprint(d), more); fs.rmSync(d, { recursive: true });
});
