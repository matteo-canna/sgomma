// La porta sicura del Mac: serve all'inclinazione quando si gioca senza internet.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mkdtemp, stat } from 'node:fs/promises';
import { get } from 'node:https';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import WebSocket from 'ws';
import { certificate } from '../electron/certificato.js';
import { startServer } from '../server/local.js';
import { Filo, fromMac } from '../src/filo.js';
import { moving, unpack } from '../src/pad/trasloco.js';

let srv; before(async () => { srv = await startServer({ root: '/nessuna', port: 0 }); }); after(() => srv.close());
const until = async (ok) => { for (let i = 0; i < 300 && !ok(); i++) await new Promise((r) => setTimeout(r, 10)); assert.ok(ok()); };
const host = async (code) => { const ws = new WebSocket(`ws://127.0.0.1:${srv.port}/ws/${code}?role=host&key=chiave-host-1`), got = []; ws.on('message', (d) => got.push(JSON.parse(d))); await new Promise((r) => ws.on('open', r)); return { ws, got }; };
const pad = (code, pid) => { const f = new Filo(`ws://127.0.0.1:${srv.port}/ws/${code}?role=pad&pid=${pid}`), got = []; let shut = null; f.onmessage = (e) => got.push(JSON.parse(e.data)); f.onclose = (e) => { shut = e.code; }; return { f, got, get shut() { return shut; } }; };

test('senza WebSocket i messaggi passano nei due versi, in ordine, e chi esce si sa', async () => {
  const h = await host('ABCDEF'), a = pad('ABCDEF', 'telefono-a'), b = pad('ABCDEF', 'telefono-b'); await until(() => a.f.readyState === 1 && b.f.readyState === 1);
  for (let i = 0; i < 40; i++) a.f.send(JSON.stringify({ t: 'in', q: i })); await until(() => h.got.filter((m) => m.t === 'm').length === 40);
  assert.deepEqual(h.got.filter((m) => m.t === 'm').map((m) => m.d.q), Array.from({ length: 40 }, (_, i) => i)); assert.equal(a.f.bufferedAmount, 0);
  h.ws.send(JSON.stringify({ to: 'telefono-a', d: { t: 'st' } })); await until(() => a.got.some((m) => m.d?.t === 'st')); assert.ok(!b.got.some((m) => m.t === 'm'));
  a.f.close(); await until(() => h.got.some((m) => m.t === 'leave' && m.pid === 'telefono-a')); b.f.close(); h.ws.close();
});
test('stanza che non c\'è, e chi rientra prende il posto della sua vecchia connessione', async () => {
  const lost = pad('GHJKLM', 'telefono-a'); await until(() => lost.shut !== null); assert.equal(lost.shut, 4004);
  const h = await host('NPRSTU'), one = pad('NPRSTU', 'telefono-a'); await until(() => one.f.readyState === 1); const two = pad('NPRSTU', 'telefono-a'); await until(() => one.shut !== null && two.f.readyState === 1);
  assert.equal(one.shut, 4006); assert.ok(!h.got.some((m) => m.t === 'leave')); two.f.send('{"t":"ciao"}'); await until(() => h.got.some((m) => m.d?.t === 'ciao')); two.f.close(); h.ws.close();
});
test('il certificato si fa una volta sola, la chiave la legge solo chi gioca, e la porta sicura risponde', async () => {
  const dir = join(await mkdtemp(join(tmpdir(), 'porta-')), 'sicura'), c = await certificate(dir, { openssl: 'openssl' }); assert.ok(c); assert.equal((await stat(join(dir, 'chiave.pem'))).mode & 0o777, 0o600);
  assert.deepEqual(await certificate(dir, { openssl: '/non/esiste' }), c); assert.notDeepEqual(await certificate(dir, { openssl: 'openssl', now: Date.now() + 395 * 864e5 }), c);
  const s = await startServer({ root: '/nessuna', port: 0, secure: c });
  const lan = await new Promise((ok, ko) => get(`https://127.0.0.1:${s.sicura}/lan.json`, { ca: c.cert, checkServerIdentity: () => undefined }, (r) => { let t = ''; r.on('data', (d) => { t += d; }).on('end', () => ok(JSON.parse(t))); }).on('error', ko));
  assert.equal(lan.sicura, s.sicura); s.close();
  assert.equal(await certificate(join(dir, 'altra'), { openssl: '/non/esiste' }), null);
});
test('profilo e preferenze passano alla pagina sicura, ma quelle già cambiate lì restano', () => {
  const box = (o) => Object.defineProperties({ ...o }, { getItem: { value(k) { return this[k] ?? null; } }, setItem: { value(k, v) { this[k] = v; } } });
  const from = box({ 'sgomma.pid': 'nuovo', 'sgomma.gradi': '30', 'sgomma.lato': '1', altro: 'x' }), to = box({ 'sgomma.pid': 'vecchio', 'sgomma.gradi': '45' }), url = new URL(moving(4748, 'ABCDEF', from, '192.168.2.1'));
  assert.equal(url.origin, 'https://192.168.2.1:4748'); assert.equal(url.searchParams.get('r'), 'ABCDEF'); assert.ok(unpack(url.hash, to));
  assert.deepEqual({ ...to }, { 'sgomma.pid': 'nuovo', 'sgomma.gradi': '45', 'sgomma.lato': '1', 'sgomma.tilt': '1' }); assert.equal(unpack('#altro', to), false);
  assert.ok(fromMac({ protocol: 'https:', hostname: '192.168.2.1' })); assert.ok(!fromMac({ protocol: 'https:', hostname: 'sgomma.matteo-parkfinder.workers.dev' })); assert.ok(!fromMac({ protocol: 'http:', hostname: '192.168.2.1' }));
});
test('il tasto della porta sicura non viene scambiato per una scelta dello sterzo', () => {
  const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8'), pad = read('src/pad/main.js');
  assert.match(read('pad.html'), /id="steer">.*id="tiltOn"/); assert.match(pad, /\$\('steer'\)\.querySelectorAll\('\.seg button'\)\) b\.onclick/); assert.match(pad, /^import \{ moving \} from '\.\/trasloco\.js'/);
});
