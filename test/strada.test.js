// La strada veloce via internet: i permessi li chiede il ponte, la chiave non esce mai.
import assert from 'node:assert/strict';
import test from 'node:test';
import { DAILY, FRESH, TTL, few, strada } from '../worker/strada.js';
import { useServers, wayOf } from '../src/direct.js';

const REPLY = { iceServers: [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.cloudflare.com:53'] }, { urls: ['turn:turn.cloudflare.com:3478?transport=udp', 'turn:turn.cloudflare.com:3478?transport=tcp', 'turns:turn.cloudflare.com:5349?transport=tcp', 'turn:turn.cloudflare.com:80?transport=tcp', 'turns:turn.cloudflare.com:443?transport=tcp'], username: 'u', credential: 'c' }] };
const env = { TURN_KEY_ID: 'id', TURN_KEY_API_TOKEN: 'segretissimo' }, memory = () => { let v; return { get: async () => v, put: async (x) => { v = x; } }; };
const cloud = (status = 201) => { const asked = []; return { asked, ask: async (url, o) => { asked.push({ url, ...o }); return { ok: status < 300, status, json: async () => REPLY }; } }; };

test('senza chiave non si chiede niente e si gioca dal ponte', async () => { const c = cloud(); assert.equal(await strada({}, memory(), () => true, c), null); assert.equal(await strada({ TURN_KEY_ID: 'id' }, memory(), () => true, c), null); assert.equal(c.asked.length, 0); });
test('un permesso per stanza, rinnovato prima che scada', async () => {
  const c = cloud(), store = memory(); let t = 1000; const now = () => t, first = await strada(env, store, () => true, { ...c, now }); assert.equal(c.asked.length, 1); assert.match(c.asked[0].headers.authorization, /^Bearer segretissimo$/); assert.equal(JSON.parse(c.asked[0].body).ttl, TTL);
  t += FRESH - 5000; assert.deepEqual(await strada(env, store, () => true, { ...c, now }), first); assert.equal(c.asked.length, 1); t += 10000; await strada(env, store, () => true, { ...c, now }); assert.equal(c.asked.length, 2); assert.ok(TTL * 1000 - FRESH >= 4 * 3600e3);
});
test('la chiave non finisce in quello che si manda ai telefoni', async () => { const s = JSON.stringify(await strada(env, memory(), () => true, cloud())); assert.ok(!s.includes('segretissimo')); assert.ok(s.includes('turn:turn.cloudflare.com:3478?transport=udp')); });
test('pochi indirizzi, e solo quelli che un browser usa', () => { const l = few(REPLY.iceServers).flatMap((s) => s.urls); assert.deepEqual(l, ['stun:stun.cloudflare.com:3478', 'turn:turn.cloudflare.com:3478?transport=udp', 'turns:turn.cloudflare.com:443?transport=tcp']); assert.deepEqual(few(null), []); });
test('se Cloudflare rifiuta, o per oggi sono troppi, si resta sul ponte', async () => { const warn = console.warn; console.warn = () => {}; try { assert.equal(await strada(env, memory(), () => true, cloud(403)), null); } finally { console.warn = warn; } const c = cloud(); assert.equal(await strada(env, memory(), () => false, c), null); assert.equal(c.asked.length, 0); assert.ok(DAILY >= 100 && DAILY <= 1000); });
test('si accettano solo indirizzi di quel tipo', () => { assert.ok(!useServers(null)); assert.ok(!useServers([])); assert.ok(!useServers([{ urls: 'https://altro.example' }])); assert.ok(useServers([{ urls: ['stun:stun.cloudflare.com:3478'] }])); });
test('si riconosce da dove passano i comandi', async () => {
  const pc = (l, r) => ({ getStats: async () => new Map([['t', { id: 't', type: 'transport', selectedCandidatePairId: 'p' }], ['p', { id: 'p', type: 'candidate-pair', localCandidateId: 'l', remoteCandidateId: 'r' }], ['l', { id: 'l', candidateType: l }], ['r', { id: 'r', candidateType: r }]]) });
  assert.equal(await wayOf(pc('host', 'host')), 'casa'); assert.equal(await wayOf(pc('prflx', 'host')), 'casa'); assert.equal(await wayOf(pc('relay', 'host')), 'internet'); assert.equal(await wayOf(pc('host', 'relay')), 'internet'); assert.equal(await wayOf(pc('srflx', 'srflx')), 'internet'); assert.equal(await wayOf({ getStats: async () => new Map() }), null);
});
