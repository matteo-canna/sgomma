import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PACE, makeChooser, makeDelay, makeRoute } from '../src/pad/invio.js';
import { retry } from '../src/direct.js';

const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
/**
 * Trenta secondi di guida su una rete finta, un millesimo alla volta. Il dito si muove di continuo, un tasto ogni 700 ms.
 * Restituisce quanto è vecchio, in media e nel 5% dei casi peggiori, il comando che il gioco sta usando, e il ritardo dei tasti.
 */
function drive(net, mode) {
  const r = rng(7), air = [], out = { q: 0, at: 0 }, ages = [], taps = []; let t = 0, q = 0, sentAt = -99, lastBeat = 0, keys = 0, seenKeys = 0, tapAt = 0, bridgeFree = 0, heard = 0, pending = null;
  const dead = () => net.stall && t % net.stall[0] > net.stall[0] - net.stall[1], jam = () => net.jam && (t + 900) % net.jam[0] > net.jam[0] - net.jam[1];
  const via = { d: (m) => { if (!net.direct) return false; if (!dead() && r() > net.loss) air.push({ ...m, due: t + net.direct + r() * net.shake }); return true; },
    b: (m) => { let due = t + net.bridge + r() * net.shake; if (jam()) due += net.jam[0] - ((t + 900) % net.jam[0]); bridgeFree = Math.max(bridgeFree, due); air.push({ ...m, due: bridgeFree }); return true; } }; // il ponte consegna in ordine: uno fermo ferma tutti
  const delay = makeDelay(); if (net.direct) delay.add(net.direct * 2);
  const direct = { alive: () => !!net.direct && t - heard < (mode === 'old' ? 1200 : 900), silence: () => t - heard, send: via.d }, route = makeRoute(direct, { send: via.b, busy: () => !!jam() }, () => delay.ms);
  const go = (urgent) => { const m = { q: ++q, at: t, keys }; sentAt = t; if (mode === 'old') { if (!(direct.alive() && direct.send(m))) via.b(m); } else route.send(m, urgent, t); };
  for (t = 1; t < 30000; t++) {
    if (net.direct && !dead() && t % (mode === 'old' ? 400 : 200) === 0) heard = t;
    const tap = t % 700 === 0; if (tap) { keys++; tapAt = t; }
    if (mode === 'old') { if (t % 8 === 0 || tap) pending = true; if (pending && t - sentAt >= 25) { pending = false; go(); } } else if (tap) go(true); else if (t % 8 === 0 && t - sentAt >= route.every()) go(false);
    for (let i = air.length; i--;) if (air[i].due <= t) { const [m] = air.splice(i, 1); if (m.q > out.q) Object.assign(out, m); }
    if (out.keys > seenKeys) { seenKeys = out.keys; taps.push(t - tapAt); } if (t > 1000) ages.push(t - out.at);
  }
  ages.sort((a, b) => a - b); return { media: ages.reduce((a, b) => a + b) / ages.length, peggio: ages[Math.floor(ages.length * 0.95)], tasti: taps.reduce((a, b) => a + b) / taps.length };
}
const NETS = {
  'stesso Wi-Fi': { direct: 4, bridge: 30, shake: 4, loss: 0.02 },
  'Wi-Fi che ogni tanto si incanta': { direct: 6, bridge: 30, shake: 10, loss: 0.05, stall: [5000, 900] },
  '5G diretto': { direct: 35, bridge: 40, shake: 25, loss: 0.03, stall: [6000, 500], jam: [4000, 250] },
  '5G dal ponte': { direct: 0, bridge: 40, shake: 25, loss: 0, jam: [4000, 250] },
};
for (const [name, net] of Object.entries(NETS)) test(`comandi più freschi: ${name}`, () => {
  const a = drive(net, 'old'), b = drive(net, 'new'), f = (o) => Object.values(o).map((v) => v.toFixed(0)).join('/'); console.log(name, 'media/peggio/tasti  prima', f(a), ' ora', f(b));
  assert.ok(b.media < a.media, `${b.media} ${a.media}`); assert.ok(b.peggio <= a.peggio); assert.ok(b.tasti < a.tasti);
});
const fake = (o = {}) => { const got = []; return { got, direct: { alive: () => o.alive ?? true, silence: () => o.silence ?? 50, send: (m) => { got.push(['d', m]); return true; } }, link: { busy: () => !!o.busy, send: (m) => { got.push(['b', m]); return true; } } }; };
test('stesso Wi-Fi: lo sterzo va solo per la via diretta, i tasti per tutte e due', () => {
  const f = fake(), r = makeRoute(f.direct, f.link, () => 8); r.send(1, false, 1000); assert.deepEqual(f.got, [['d', 1]]); r.send(2, true, 1008); assert.deepEqual(f.got.slice(1), [['d', 2], ['b', 2]]);
});
// Lontana ma in salute: sul ponte basta una copia di riserva ogni tanto.
test('via diretta muta o lenta: parte anche la copia dal ponte, ma mai oltre il suo passo', () => {
  for (const [o, ms, least, most] of [[{ silence: 400 }, 8, 30, 56], [{ silence: 400 }, 80, 30, 56], [{}, 80, 1, 2]]) { const f = fake(o), r = makeRoute(f.direct, f.link, () => ms); for (let t = 1000; t < 2000; t += PACE.direct) r.send(t, false, t); const n = f.got.filter(([w]) => w === 'b').length; assert.ok(n >= least && n <= most, `${n}`); }
});
test('ponte intasato: lo sterzo vecchio non si accoda, i tasti sì', () => {
  const f = fake({ alive: false, busy: true }), r = makeRoute(f.direct, f.link, () => 0); assert.equal(r.send(1, false, 1000), false); assert.equal(r.send(2, true, 1010), true); assert.deepEqual(f.got, [['b', 2]]);
});
test('il limite di messaggi del ponte non si supera mai', async () => { const { RATE } = await import('../shared/room.js'); assert.ok(1000 / PACE.bridge + 20 < RATE.pad); });
test('canale diretto: si riprova presto, poi sempre più di rado', () => assert.deepEqual([0, 1, 2, 3, 9].map(retry), [5000, 10000, 20000, 30000, 30000]));

test('misure del ping e della sua variazione si azzerano cambiando rete', () => {
  const d = makeDelay();
  d.add(10); d.add(30);
  assert.ok(d.ms>10 && d.ms<30);
  assert.ok(d.jitter>0 && d.fresh);
  d.clear();
  assert.equal(d.jitter,0);
  assert.equal(d.fresh,false);
});

test('in LAN passa al socket più stabile e conserva la via diretta se il socket si blocca', () => {
  const sent=[];
  let busy=false, socket=true;
  const r=makeRoute({ alive:()=>true, silence:()=>10, send:()=>!!sent.push('rtc') },
    {busy:()=>busy,send:()=>!!sent.push('lan')},()=>15,true,()=>socket);
  assert.equal(r.every(),1000/60);
  r.send({},false,60);
  busy=true; r.send({},false,100);
  busy=false; socket=false; r.send({},false,150);
  assert.deepEqual(sent,['lan','rtc','rtc']);
});

test('online non si passa mai al ponte per preferenza: i messaggi pesano sul limite del giorno', () => {
  const near = { ms: 95, jitter: 4, fresh: true }, far = { ms: 60, jitter: 4, fresh: true }; assert.equal(makeChooser(near, far, false, () => true).socket(), false);
  const casa = makeChooser(near, far, true, () => true); assert.equal(casa.socket(), true); near.ms = 66; assert.equal(casa.socket(), true, 'non si cambia idea per poco'); near.ms = 61; assert.equal(casa.socket(), false); near.ms = 95; assert.equal(casa.socket(), true); casa.clear(); near.ms = 66; assert.equal(casa.socket(), false);
  far.fresh = false; near.ms = 95; assert.equal(casa.socket(), false); far.fresh = true; assert.equal(makeChooser(near, far, true, () => false).socket(), false);
});
