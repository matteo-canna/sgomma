import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { gzipSync } from 'node:zlib';
import { SHELL, installed, newer, reject, update } from '../electron/aggiorna.js';

const b64 = (s) => Buffer.from(s).toString('base64');
const pack = (version, extra = {}) => gzipSync(JSON.stringify({ 'index.html': b64('<h1>nuovo</h1>'), 'assets/a.js': b64('1'), 'versione.json': b64(JSON.stringify({ version })), ...extra }));
let site, http, reply, hits, tmp, bundled, store;
/** Mette online una versione; `o` cambia la descrizione, `body` il file servito. */
const publish = (version, { data = pack(version), body = data, ...o } = {}) => { reply = { info: { version, shell: 1, file: `sgomma-${version}.pacchetto`, size: data.length, sha256: createHash('sha256').update(data).digest('hex'), ...o }, body }; };
before(async () => {
  http = createServer((q, r) => { hits.push(q.url); if (!reply) { r.writeHead(500); return r.end(); } if (q.url.includes('versione.json')) return r.end(typeof reply.info === 'string' ? reply.info : JSON.stringify(reply.info)); if (reply.stall) { r.write(reply.body.subarray(0, 20)); return; } r.end(reply.body); });
  await new Promise((ok) => http.listen(0, ok)); site = `http://localhost:${http.address().port}`;
});
after(() => { http.closeAllConnections(); http.close(); });
const setup = () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sgomma-')); bundled = path.join(tmp, 'app'); store = path.join(tmp, 'giochi'); hits = []; reply = null;
  fs.mkdirSync(bundled); fs.writeFileSync(path.join(bundled, 'versione.json'), '{"version":"0.3.0"}');
  return (o) => update({ site, current: '0.3.0', store, ...o });
};

test('versioni: confronto per numero, non per testo', () => {
  assert.ok(newer('0.10.0', '0.9.9')); assert.ok(newer('1.0.0', '0.99.0')); assert.ok(!newer('0.3.0', '0.3.0')); assert.ok(!newer('0.2.9', '0.3.0'));
});
test('stessa versione o più vecchia: non scarica nulla', async () => {
  const go = setup(); for (const v of ['0.3.0', '0.2.0']) { publish(v); assert.equal((await go()).state, 'uguale'); } assert.equal(hits.length, 2);
});
test('versione nuova: scarica, installa e al prossimo avvio usa quella', async () => {
  const go = setup(), said = []; publish('0.4.0');
  const r = await go({ tell: (s, v) => said.push([s, v]) }); assert.equal(r.state, 'aggiornato');
  assert.equal(fs.readFileSync(path.join(r.root, 'index.html'), 'utf8'), '<h1>nuovo</h1>');
  assert.deepEqual(await installed(bundled, store), { root: r.root, version: '0.4.0', downloaded: true });
  assert.deepEqual([said[0][0], said.at(-2)[1], said.at(-1)[0]], ['controllo', 1, 'installo']);
  // si tiene la penultima, che serve se la nuova non si apre; le più vecchie si cancellano
  publish('0.5.0'); await go({ current: '0.4.0' }); assert.deepEqual(fs.readdirSync(store).sort(), ['0.4.0', '0.5.0']);
  await reject(store, '0.5.0'); assert.equal((await installed(bundled, store)).version, '0.4.0');
  publish('0.6.0'); await go({ current: '0.4.0' }); publish('0.7.0'); await go({ current: '0.6.0' }); assert.deepEqual(fs.readdirSync(store).filter((n) => n !== 'difettose.json').sort(), ['0.6.0', '0.7.0']);
});
test('app reinstallata più nuova dello scaricato: vince quella dentro l\'app', async () => {
  const go = setup(); publish('0.4.0'); await go(); fs.writeFileSync(path.join(bundled, 'versione.json'), '{"version":"0.5.0"}');
  assert.equal((await installed(bundled, store)).downloaded, false);
});
test('file rovinato, incompleto o con percorsi strani: resta tutto com\'era', async () => {
  const go = setup(), good = pack('0.4.0');
  publish('0.4.0', { data: good, body: good.subarray(0, 60) }); assert.equal((await go()).state, 'errore');
  publish('0.4.0', { data: pack('0.3.9') }); assert.equal((await go()).state, 'errore');
  for (const name of ['../fuori.js', '/tmp/x.js', 'a/../../x.js', 'x.sh', '.nascosto.js']) { publish('0.4.0', { data: pack('0.4.0', { [name]: b64('x') }) }); assert.match((await go()).error, /inatteso/, name); }
  assert.ok(!fs.existsSync(path.join(tmp, 'fuori.js'))); assert.deepEqual(await installed(bundled, store), { root: bundled, version: '0.3.0', downloaded: false });
  assert.ok(!fs.readdirSync(store).length);
});
test('senza rete, sito rotto o lentissimo: il gioco parte lo stesso', async () => {
  const go = setup(); assert.equal((await go()).state, 'senza-rete');
  assert.equal((await go({ site: 'http://localhost:1' })).state, 'senza-rete');
  reply = { info: '<!doctype html>' }; assert.equal((await go()).state, 'senza-rete');
  publish('0.4.0', { file: '../x.pacchetto' }); assert.equal((await go()).state, 'senza-rete');
  publish('0.4.0'); reply.stall = true; assert.equal((await go({ stallMs: 150 })).state, 'errore');
});
test('serve un\'app nuova: lo dice e non scarica', async () => { const go = setup(); publish('0.4.0', { shell: SHELL + 1 }); assert.equal((await go()).state, 'app-nuova'); assert.equal(hits.length, 1); });
test('una versione che non si apre viene scartata e non riprovata', async () => {
  const go = setup(); publish('0.4.0'); await go(); await reject(store, '0.4.0');
  assert.equal((await installed(bundled, store)).version, '0.3.0'); assert.equal((await go()).state, 'uguale'); publish('0.4.1'); assert.equal((await go()).state, 'aggiornato');
});
