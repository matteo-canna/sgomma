import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DAILY, PER, dayOf, howLong, isSpent, quotaOf, untilReset, warning, watchQuota } from '../src/limite.js';

const at = (h, m = 0, s = 0) => Date.UTC(2026, 11, 27, h, m, s), used = (p) => DAILY * PER * p;
test('limite: riparte a mezzanotte UTC, non a quella italiana', () => { assert.equal(untilReset(at(23, 30)), 30 * 60000); assert.equal(untilReset(at(0)), 24 * 3600e3); assert.equal(dayOf(at(23, 59)), '2026-12-27'); });
test('limite: il tempo si legge bene ed è arrotondato per eccesso', () => { for (const [ms, t] of [[0, '1 minuto'], [60000, '1 minuto'], [61000, '2 minuti'], [3600e3, '1 ora'], [3661e3, '1 ora e 2 minuti'], [2 * 3600e3 + 60000, '2 ore e 1 minuto'], [59.5 * 60000, '1 ora']]) assert.equal(howLong(ms), t); });
test('limite: avvisa a 80 e 95 per cento; finito solo se è Cloudflare a rifiutare', () => {
  const s = (p, refused) => quotaOf({ messages: used(p), refused, now: at(20) }).stato; assert.deepEqual([s(0.043), s(0.79), s(0.8), s(0.95), s(1.2), s(0.5, true)], ['ok', 'ok', 'vicino', 'quasi', 'quasi', 'finito']);
  assert.equal(warning(quotaOf({ messages: used(0.04) }), 'app'), null); assert.match(warning(quotaOf({ messages: used(0.82), now: at(23) }), 'app').title, /l'82%/); assert.match(warning(quotaOf({ messages: used(0.91) }), 'app').title, /il 91%/);
  const w = warning(quotaOf({ refused: true, now: at(23, 13) }), 'app'); assert.match(w.text, /^Tra 47 minuti potrete tornare a giocare online\. .*Wi-Fi/);
});
test('limite: riconosce il rifiuto di Cloudflare e non lo confonde con altri guasti', () => { for (const t of ['Exceeded allowed volume of requests in Durable Objects free tier.', 'Exceeded allowed duration in Durable Objects free tier.', 'Daily limit exceeded: exceeded request limit']) assert.ok(isSpent(new Error(t)), t); for (const t of ['Network connection lost.', 'Durable Object reset because its code was updated.', 'internal error', undefined]) assert.ok(!isSpent(t && new Error(t)), String(t)); });
test('limite: chi guarda conta il tempo da sé, non tempesta il ponte e a mezzanotte richiede', async () => {
  let t = 0, n = 0, reply = { stato: 'finito', parte: 1, manca: 120e3 }; const seen = [], w = watchQuota(() => 'x', (q) => seen.push(q), { now: () => t, get: async () => { n++; return { ok: true, json: async () => reply }; } });
  await w.check(); assert.equal(n, 1); await w.check(true); assert.equal(n, 1); t = 60e3; w.tick(); assert.equal(n, 1); assert.equal(seen.at(-1).manca, 60e3); reply = { stato: 'ok', parte: 0, manca: 86400e3 }; t = 121e3; w.tick(); await new Promise((r) => setTimeout(r, 5)); assert.equal(n, 2); assert.equal(seen.at(-1).stato, 'ok');
  const deaf = watchQuota(() => 'x', () => {}, { get: async () => { throw new Error('rete'); } }); await deaf.check(); assert.equal(deaf.current(), null);
});
