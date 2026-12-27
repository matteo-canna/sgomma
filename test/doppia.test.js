import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { test } from 'node:test';
import WebSocket, { WebSocketServer } from 'ws';
import { twinRoom, twoRooms } from '../src/doppia.js';
import { randomCode } from '../src/net.js';
import { admit, onClose, onMessage, onOpen, parseConnect } from '../shared/room.js';

test('stanza gemella: codice valido, diverso, sempre lo stesso', () => { for (let i = 0; i < 300; i++) { const c = randomCode(), t = twinRoom(c); assert.match(t, /^[A-HJ-NP-Z2-9]{6}$/); assert.notEqual(t, c); assert.equal(twinRoom(c), t); } });
/** Il ponte delle app già installate: otto telefoni per stanza. */
async function oldApp() {
  const rooms = new Map(), http = createServer(), wss = new WebSocketServer({ noServer: true });
  http.on('upgrade', (q, s, h) => wss.handleUpgrade(q, s, h, (ws) => { const conn = parseConnect(new URL(q.url, 'http://x')), v = rooms.get(conn.code) ?? { key: null, socks: new Map() }, room = { info: (x) => v.socks.get(x), list: (role, pid) => [...v.socks].filter(([x, i]) => x.readyState === 1 && i.role === role && (!pid || i.pid === pid)).map(([x]) => x) }; const no = admit(room, conn, v.key) || (conn.role === 'pad' && !room.list('pad', conn.pid).length && room.list('pad').length >= 8 ? 4005 : 0); if (no) return ws.close(no); rooms.set(conn.code, v); if (conn.role === 'host') v.key = conn.key; const info = { role: conn.role, pid: conn.pid }; v.socks.set(ws, info); ws.on('message', (d) => onMessage(room, ws, info, d.toString())); ws.on('close', () => { v.socks.delete(ws); onClose(room, ws, info); }); onOpen(room, ws, info); }));
  await new Promise((ok) => http.listen(0, ok)); return { base: `ws://127.0.0.1:${http.address().port}/ws`, close: () => { wss.clients.forEach((c) => c.terminate()); http.close(); } };
}
const until = async (ok) => { for (let i = 0; i < 200 && !ok(); i++) await new Promise((r) => setTimeout(r, 10)); assert.ok(ok()); };
test('sedici telefoni entrano in un\'app vecchia che ne accetta otto, e ognuno riceve solo i suoi messaggi', async () => {
  const app = await oldApp(), code = randomCode(), here = new Set(), said = []; let ready = 0;
  const link = twoRooms((n, { onmessage }) => { const ws = new WebSocket(`${app.base}/${n ? twinRoom(code) : code}?role=host&key=chiave-prova-1`); ws.on('open', () => ready++); ws.on('message', (d) => onmessage(JSON.parse(d))); return { send: (o) => ws.send(JSON.stringify(o)), close: () => ws.close() }; }, (m) => { if (m.t === 'open') { here.clear(); m.pads.forEach((p) => here.add(p)); } else if (m.t === 'join') here.add(m.pid); else if (m.t === 'leave') here.delete(m.pid); else said.push(m.pid); });
  await until(() => ready === 2); const pads = [];
  const enter = (i, twin = false) => new Promise((ok) => { const p = { got: [], twin }, ws = p.ws = new WebSocket(`${app.base}/${twin ? twinRoom(code) : code}?role=pad&pid=telefono-${i}`); ws.on('message', (d) => { const m = JSON.parse(d); if (m.t === 'host') { pads[i] = p; ok(); } else p.got.push(m.d); }); ws.on('close', (c) => { if (c === 4005 && !twin) enter(i, true).then(ok); }); });
  for (let i = 0; i < 16; i++) await enter(i); await until(() => here.size === 16); assert.equal(pads.filter((p) => p.twin).length, 8);
  for (let i = 0; i < 16; i++) link.send({ to: `telefono-${i}`, d: i }); await until(() => pads.every((p) => p.got.length === 1)); pads.forEach((p, i) => assert.deepEqual(p.got, [i]));
  pads.forEach((p) => p.ws.send('{"t":"in"}')); await until(() => new Set(said).size === 16);
  // Uno della seconda rientra e trova posto nella prima: la chiusura vecchia non lo butta fuori.
  pads[0].ws.close(); await until(() => here.size === 15); const old = pads[15]; await enter(15); assert.ok(!pads[15].twin); await until(() => here.has('telefono-15')); old.ws.close(); await new Promise((r) => setTimeout(r, 80)); assert.ok(here.has('telefono-15')); link.send({ to: 'telefono-15', d: 'ciao' }); await until(() => pads[15].got.includes('ciao'));
  link.close(); app.close();
});
