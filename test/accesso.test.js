import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { tmpdir } from 'node:os';
import { test } from 'node:test';
import { startServer } from '../server/local.js';

// Il modulo del telefono, senza schermo: stile e immagini li mette Vite, qui si saltano.
registerHooks({ load: (url, ctx, next) => (url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : url.endsWith('/src/img.js') ? { format: 'module', source: 'export const img = () => "";', shortCircuit: true } : next(url, ctx)) });
const accesso = await import('../src/pad/accesso.js'), { current, logout, save } = accesso;

const KEY = 'sgomma.profilo', memory = new Map(); globalThis.localStorage = { getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v), removeItem: (k) => memory.delete(k) };
const real = globalThis.fetch, server = await startServer({ root: tmpdir(), port: 0, profiles: '' }), online = (path, o) => real(`http://127.0.0.1:${server.port}${path}`, o); globalThis.fetch = online;
const post = async (path, body) => (await online(`/profili${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json();
test.after(() => server.close());

test('accesso: esporta quello che l\'ingresso si aspetta', () => { assert.deepEqual(Object.keys(accesso).sort(), ['compra', 'current', 'logout', 'openLogin', 'openRegister', 'salvaFormula', 'salvaMonete', 'save']); });
test('accesso: chi è entrato resta, si modifica, esce', async () => {
  assert.equal(await current(), null); await assert.rejects(save({ char: 'orso', look: null }), /accedere di nuovo/);
  const { profilo } = await post('', { name: 'Anna', pin: '4821', char: 'volpe', look: {} }), inside = await post('/entra', { id: profilo.id, pin: '4821' }); memory.set(KEY, JSON.stringify(inside)); assert.deepEqual(await current(), profilo);
  const look = { body: null, hat: null, sticker: null, color: 'nero' }, next = await save({ char: 'mucca', look: { ...look, hat: 'crown' } }); assert.deepEqual(next, { id: profilo.id, name: 'Anna', char: 'volpe', look, monete: 0, sbloccati: [] }); // la mucca e la corona non sono ancora sue assert.deepEqual(await current(), next);
  globalThis.fetch = async () => { throw new Error('rete'); }; assert.deepEqual(await current(), next); await assert.rejects(save({ char: 'orso', look }), /Controlla la rete/);
  globalThis.fetch = async () => new Response('Pagina non trovata', { status: 404 }); await assert.rejects(save({ char: 'orso', look }), /da aggiornare/); assert.deepEqual(await current(), next); globalThis.fetch = online;
  await logout(); assert.equal(await current(), null); assert.equal(memory.size, 0); assert.equal((await online('/profili/io', { headers: { authorization: `Bearer ${inside.token}` } })).status, 401);
});
test('accesso: un token che non vale più fa uscire', async () => { memory.set(KEY, JSON.stringify({ token: 'f'.repeat(64), profilo: { id: 'x', name: 'Anna', char: 'volpe', look: {} } })); assert.equal(await current(), null); assert.equal(memory.size, 0); });
test('accesso: un pilota che questa versione non conosce non rompe niente', async () => { const { id } = (await post('', { name: 'Futuro', pin: '1234', char: 'drago', look: { hat: 'laser' } })).profilo; memory.set(KEY, JSON.stringify(await post('/entra', { id, pin: '1234' }))); const p = await current(); assert.equal(p.char, 'volpe'); assert.equal(p.look.hat, null); await logout(); });
test('Formula: una gara si sincronizza una volta sola e rimane privata', async () => {
  const {profilo}=await post('',{name:'Irene',pin:'4713',char:'volpe',look:{}});
  const inside=await post('/entra',{id:profilo.id,pin:'4713'});
  memory.set(KEY,JSON.stringify(inside));
  const evento={tipo:'gara',id:'GranPremio12',pos:1};
  await assert.rejects(accesso.salvaFormula('altro',evento));
  await accesso.salvaFormula(profilo.id,evento);
  await accesso.salvaFormula(profilo.id,evento);
  assert.equal((await current()).formula.vittorie,1);
  assert.equal((await (await online('/profili')).json()).profili.find(o=>o.id===profilo.id).formula,undefined);
  await logout();
});
