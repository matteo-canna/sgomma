import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import WebSocket from 'ws';
import { startServer } from '../server/local.js';
import { MAX_PADS } from '../shared/room.js';

// BASE=ws://host:porta fa girare gli stessi test contro il ponte Cloudflare.
let base = process.env.BASE, srv;
before(async () => { if (!base) { srv = await startServer({ root: '/nessuna', port: 0 }); base = `ws://127.0.0.1:${srv.port}`; } });
after(() => srv?.close());

const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code = () => Array.from({ length: 6 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join('');

function open(c, q) {
  const ws = new WebSocket(`${base}/ws/${c}?${q}`);
  const got = [], waiting = [];
  ws.on('message', (d) => { const m = JSON.parse(d); const w = waiting.shift(); w ? w(m) : got.push(m); });
  const closed = new Promise((r) => ws.on('close', r));
  ws.on('error', () => {});
  return {
    ws, closed,
    send: (o) => ws.send(JSON.stringify(o)),
    next: () => got.length ? Promise.resolve(got.shift()) : new Promise((r, x) => {
      const t = setTimeout(() => x(new Error('nessun messaggio')), 4000);
      waiting.push((m) => { clearTimeout(t); r(m); });
    }),
    quiet: async (ms = 200) => { await new Promise((r) => setTimeout(r, ms)); return got.length === 0; },
  };
}
const host = (c, k = 'chiave-host-1') => open(c, `role=host&key=${k}`);
const pad = (c, p) => open(c, `role=pad&pid=${p}`);

test('il telefono entra e i messaggi passano nei due versi, senza arrivare agli altri', async () => {
  const c = code(), h = host(c);
  assert.deepEqual(await h.next(), { t: 'open', pads: [] });
  const a = pad(c, 'telefono-a'), b = pad(c, 'telefono-b');
  assert.deepEqual(await a.next(), { t: 'host', on: true });
  assert.deepEqual(await b.next(), { t: 'host', on: true });
  assert.deepEqual(new Set([(await h.next()).pid, (await h.next()).pid]), new Set(['telefono-a', 'telefono-b']));
  a.send({ s: 0.5 });
  assert.deepEqual(await h.next(), { t: 'm', pid: 'telefono-a', d: { s: 0.5 } });
  h.send({ to: 'telefono-a', d: { hi: 1 } });
  assert.deepEqual(await a.next(), { t: 'm', d: { hi: 1 } });
  assert.ok(await b.quiet());
  h.send({ to: '*', d: 'via' });
  assert.equal((await a.next()).d, 'via');
  assert.equal((await b.next()).d, 'via');
  a.ws.close();
  assert.deepEqual(await h.next(), { t: 'leave', pid: 'telefono-a' });
  h.ws.close(); b.ws.close();
});

test('stanza inesistente e chiave sbagliata vengono rifiutate', async () => {
  const c = code();
  assert.equal(await pad(c, 'telefono-a').closed, 4004);
  const h = host(c); await h.next();
  assert.equal(await host(c, 'chiave-rubata').closed, 4003);
  h.ws.close();
});

test('chi rientra sostituisce la vecchia connessione e non risulta uscito', async () => {
  const c = code(), h = host(c); await h.next();
  const a1 = pad(c, 'telefono-a'); await a1.next(); await h.next();
  const a2 = pad(c, 'telefono-a'); await a2.next();
  assert.equal(await a1.closed, 4006);
  assert.deepEqual(await h.next(), { t: 'join', pid: 'telefono-a' });
  assert.ok(await h.quiet());
  h.ws.close();
  assert.deepEqual(await a2.next(), { t: 'host', on: false });
  const h2 = host(c);
  assert.deepEqual(await h2.next(), { t: 'open', pads: ['telefono-a'] });
  assert.deepEqual(await a2.next(), { t: 'host', on: true });
  h2.ws.close(); a2.ws.close();
});

test('il nono telefono trova la stanza piena', async () => {
  const c = code(), h = host(c); await h.next();
  const pads = [];
  for (let i = 0; i < MAX_PADS; i++) { const p = pad(c, `telefono-${i}`); await p.next(); pads.push(p); }
  assert.equal(await pad(c, 'telefono-99').closed, 4005);
  pads.forEach((p) => p.ws.close()); h.ws.close();
});
