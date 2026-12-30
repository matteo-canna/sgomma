import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import WebSocket from 'ws';
import { fileStore, startServer } from '../server/local.js';
import { FREE, HOURLY, WAITS, cleanName, digest, isPin, makeProfiles, nameKey } from '../shared/profili.js';
import { cleanLook } from '../src/garage.js';
import { charById } from '../src/game/characters.js';

const LOOK = { body: null, hat: null, sticker: null, color: 'nero' }, ANNA = { name: 'Anna', pin: '4821', char: 'volpe', look: LOOK };
/** C'è questo segreto fra i valori? Si confrontano interi: quattro cifre dentro un'impronta possono capitare per caso. */
const holds = (v, secret) => (v && typeof v === 'object' ? Object.entries(v).some(([k, x]) => holds(k, secret) || holds(x, secret)) : String(v).replace(/^[a-z]:/, '') === secret);
/** Un archivio in memoria con l'orologio in mano, e le stesse regole di quello online. */
function setup() {
  let t = 1e12; const store = fileStore(), answer = makeProfiles(store, { now: () => t, rounds: 10, isChar: (id) => !!charById(id), cleanLook });
  const call = async (method, path = '', body, { token, phone, who = 'casa', type = 'application/json', raw } = {}) => {
    const r = await answer(new Request(`http://x/profili${path}`, { method, headers: { ...((body || raw) && { 'content-type': type }), ...(token && { authorization: `Bearer ${token}` }), ...(phone && { 'x-telefono': phone }) }, ...((body || raw) && { body: raw ?? JSON.stringify(body) }) }), who); return { status: r.status, text: JSON.stringify(await r.clone().json()), ...(await r.json()) };
  };
  return { store, call, played: answer.played, wait: (ms) => { t += ms; }, join: async (o = {}, more) => (await call('POST', '', { ...ANNA, ...o }, more)).profilo, login: (id, pin, more) => call('POST', '/entra', { id, pin }, more) };
}
const dump = (store) => JSON.stringify(store.list(''));

test('profili: ci si registra, non si è ancora dentro, poi si entra col PIN', async () => {
  const s = setup(), r = await s.call('POST', '', ANNA); assert.equal(r.status, 201); assert.deepEqual(Object.keys(r.profilo).sort(), ['char', 'id', 'look', 'monete', 'name', 'sbloccati']); assert.equal(r.profilo.monete, 0); assert.deepEqual(r.profilo.sbloccati, []); assert.deepEqual(r.profilo.look, LOOK); assert.equal(r.token, undefined);
  const e = await s.login(r.profilo.id, '4821'); assert.equal(e.status, 200); assert.match(e.token, /^[0-9a-f]{64}$/); assert.deepEqual(e.profilo, r.profilo);
  assert.deepEqual((await s.call('GET', '/io', null, { token: e.token })).profilo, r.profilo);
});
test('profili: la lista pubblica dice solo id, nome, colore e personaggio', async () => {
  const s = setup(); await s.join({ name: 'Zeno', look: null }); await s.join(); const r = await s.call('GET');
  assert.deepEqual(r.profili.map((p) => Object.keys(p).sort()), [['char', 'color', 'id', 'name'], ['char', 'color', 'id', 'name']]); assert.deepEqual(r.profili.map((p) => [p.name, p.color]), [['Anna', 'nero'], ['Zeno', 'volpe']]);
});
test('profili: PIN e token non restano mai in chiaro, e lo stesso PIN dà impronte diverse', async () => {
  const s = setup(), logs = [], old = {}; for (const k of ['log', 'info', 'warn', 'error', 'debug']) { old[k] = console[k]; console[k] = (...a) => logs.push(a.join(' ')); }
  let a, b, e, bad; try { a = await s.join({ pin: '739154' }); b = await s.join({ name: 'Luca', pin: '739154' }); bad = await s.login(a.id, '739155'); e = await s.login(a.id, '739154'); } finally { Object.assign(console, old); }
  assert.deepEqual(logs, []); assert.ok(holds({ a: [{ pin: '739154' }] }, '739154')); for (const secret of ['739154', '739155', e.token]) assert.ok(!holds(s.store.list(''), secret)); assert.notEqual(s.store.get(`p:${a.id}`).hash, s.store.get(`p:${b.id}`).hash);
  for (const r of [bad, e, await s.call('GET')]) { assert.ok(!/salt|hash|rounds/.test(r.text), r.text); assert.ok(!holds(JSON.parse(r.text), '739154')); }
});
test('profili: un nome vale una volta sola, anche con maiuscole, accenti e spazi diversi', async () => {
  const s = setup(); await s.join({ name: 'Nicolò' }); for (const name of ['Nicolò', 'nicolo', ' NICOLÒ ', 'Nico lo', 'Ｎicolò']) { const r = await s.call('POST', '', { ...ANNA, name }); assert.equal(r.status, 409, name); assert.equal(r.errore, 'nomeDoppio'); }
  const both = await Promise.all([1, 2, 3].map(() => s.call('POST', '', { ...ANNA, name: 'Insieme' }))); assert.deepEqual(both.map((r) => r.status).sort(), [201, 409, 409]); assert.equal((await s.call('GET')).profili.length, 2);
});
test('profili: PIN sbagliato, poi giusto: si entra e il conto degli errori riparte', async () => {
  const s = setup(), { id } = await s.join(); for (let i = 1; i < FREE; i++) { const r = await s.login(id, '0000'); assert.equal(r.status, 401); assert.equal(r.errore, 'pinErrato'); assert.equal(r.restano, FREE - i); assert.equal(r.token, undefined); }
  assert.equal((await s.login(id, '4821')).status, 200); assert.equal((await s.login(id, '0000')).restano, FREE - 1);
});
test('profili: dopo cinque errori si aspetta, ogni volta di più, e nemmeno il PIN giusto passa', async () => {
  const s = setup(), { id } = await s.join(); for (let i = 1; i < FREE; i++) await s.login(id, '0000');
  for (const ms of [...WAITS, WAITS.at(-1)]) {
    const r = await s.login(id, '0000'); assert.equal(r.status, 429); assert.equal(r.errore, 'attesa'); assert.equal(r.secondi, ms / 1000);
    s.wait(ms - 1000); const early = await s.login(id, '4821'); assert.equal(early.status, 429); assert.equal(early.secondi, 1); s.wait(1000);
  }
  assert.equal((await s.login(id, '4821')).status, 200);
});
test('profili: cento tentativi insieme contano come cento tentativi', async () => {
  const s = setup(), { id } = await s.join({ pin: '0077' }), all = await Promise.all(Array.from({ length: 100 }, (_, i) => s.login(id, String(i).padStart(4, '0'), { who: `casa ${i}` })));
  assert.equal(all.filter((r) => r.status === 200).length, 0); assert.equal(all.filter((r) => r.errore === 'pinErrato').length, FREE - 1);
});
test('profili: chi prova lo stesso PIN su tutti viene fermato, chi gioca da un\'altra casa no', async () => {
  const s = setup(), ids = []; for (let i = 0; i < 20; i++) ids.push((await s.join({ name: `Gioca ${i}` }, { who: 'altri' })).id);
  let n = 0; for (let k = 0; k < 4; k++) for (const id of ids) if ((await s.login(id, '1111', { who: 'ladro' })).errore === 'pinErrato') n++; assert.equal(n, HOURLY.wrong);
  assert.equal((await s.login(ids[0], '4821', { who: 'ladro' })).status, 429); assert.equal((await s.login(ids[0], '4821')).status, 200); s.wait(3600e3 + 1); assert.equal((await s.login(ids[0], '4821', { who: 'ladro' })).status, 200);
});
test('profili: si modifica solo col proprio token', async () => {
  const s = setup(), a = await s.join(), b = await s.join({ name: 'Luca' }), { token } = await s.login(a.id, '4821'), next = { char: 'volpe', look: { ...LOOK, color: 'bianco' } };
  for (const t of [undefined, 'x', 'f'.repeat(64), a.id]) { const r = await s.call('PUT', '/io', next, { token: t }); assert.equal(r.status, 401); assert.equal(r.errore, 'permesso'); }
  const r = await s.call('PUT', '/io', { ...next, id: b.id, hash: 'x', salt: 'x' }, { token }); assert.equal(r.status, 200); assert.deepEqual(r.profilo, { id: a.id, name: 'Anna', ...next, monete: 0, sbloccati: [] });
  assert.equal((await s.login(b.id, '4821')).profilo.look.color, 'nero'); assert.equal((await s.login(a.id, '4821')).profilo.look.color, 'bianco');
});
test('profili: il nome si cambia, ma non con quello di un altro, e quello vecchio torna libero', async () => {
  const s = setup(), a = await s.join(); await s.join({ name: 'Luca' }); const { token } = await s.login(a.id, '4821'), put = (name) => s.call('PUT', '/io', { char: 'volpe', look: LOOK, name }, { token });
  assert.equal((await put('LUCA')).errore, 'nomeDoppio'); assert.equal((await put('<b>')).errore, 'nome'); assert.equal((await put('ANNA')).profilo.name, 'ANNA'); assert.equal((await put('Nina')).profilo.name, 'Nina'); assert.equal((await s.login(a.id, '4821')).profilo.name, 'Nina');
  assert.equal((await s.call('POST', '', { ...ANNA, name: 'Nina' })).errore, 'nomeDoppio'); assert.ok(await s.join()); assert.equal((await put(undefined)).profilo.name, 'Nina');
});
test('profili: chi esce non modifica più; i token scadono e ne restano cinque', async () => {
  const s = setup(), { id } = await s.join(), t = []; for (let i = 0; i < 6; i++) { t.push((await s.login(id, '4821')).token); s.wait(1000); }
  const me = async (token) => (await s.call('GET', '/io', null, { token })).status; assert.deepEqual(await Promise.all(t.map(me)), [401, 200, 200, 200, 200, 200]);
  assert.equal((await s.call('POST', '/esci', null, { token: t[5] })).status, 200); assert.equal(await me(t[5]), 401); s.wait(181 * 86400e3); assert.equal(await me(t[4]), 401);
});
test('profili: il server controlla tutto ciò che riceve', async () => {
  const s = setup(), code = async (o, more) => { const r = await s.call('POST', '', { ...ANNA, ...o }, more); return `${r.status} ${r.errore}`; };
  for (const name of ['', '   ', 'Tredicilettere', '<b>Anna</b>', 'An\u202ena', 'A\nB', '...', 7, null, { a: 1 }]) assert.equal(await code({ name }), '400 nome', JSON.stringify(name));
  for (const pin of ['', '123', '12345', '1234567', '12a4', ' 1234', '１２３４', 1234, null, ['1234']]) assert.equal(await code({ pin }), '400 pin', JSON.stringify(pin));
  for (const char of ['drago', '__proto__', null, 3]) assert.equal(await code({ char }), '400 pilota');
  assert.equal((await s.call('POST', '', null, { raw: '{' })).status, 400); assert.equal((await s.call('POST', '', null, { raw: '[]' })).status, 400); assert.equal((await s.call('POST', '', null, { raw: JSON.stringify({ ...ANNA, x: 'x'.repeat(3000) }) })).status, 413); assert.equal((await s.call('POST', '', ANNA, { type: 'text/plain' })).status, 415);
  assert.equal((await s.call('DELETE', '')).status, 404); assert.equal((await s.call('GET', '/p:1')).status, 404); for (const id of ['x', '__proto__', null, 'a'.repeat(16)]) assert.equal((await s.login(id, '1234')).status, 404);
  assert.equal(dump(s.store), '[]'); assert.deepEqual((await s.join({ look: { color: 'nero', hat: '<b>', altro: 1 } })).look, LOOK);
});
test('profili: nomi e PIN', () => { assert.equal(cleanName('  Anna   Bi '), 'Anna Bi'); assert.equal(cleanName('Dodici lette'), 'Dodici lette'); assert.equal(nameKey('Nicolò'), nameKey('NICOLO')); assert.ok(isPin('0000') && isPin('123456') && !isPin('12345')); });
const MAC = 'a'.repeat(64), OTHER = 'b'.repeat(64);
test('PIN dimenticato: lo azzera solo un Mac su cui si è giocato dopo l\'accesso', async () => {
  const s = setup(), a = await s.join(), b = await s.join({ name: 'Luca' }), phone = 'telefono-di-anna', print = await digest(MAC), list = async (mac) => (await s.call('POST', '/mac', { mac })).profili.map((p) => p.name);
  await s.played(phone, print); assert.deepEqual(await list(MAC), []); // quel telefono non è ancora di nessuno
  const { token } = await s.login(a.id, '4821', { phone }); await s.played(phone, print); assert.deepEqual(await list(MAC), ['Anna']); assert.deepEqual(await list(OTHER), []); assert.equal((await s.call('POST', '/mac', { mac: print })).profili.length, 0); // l'impronta non è il segreto
  for (const [mac, id] of [[OTHER, a.id], [MAC, b.id], [MAC, 'x']]) { const r = await s.call('POST', '/azzera', { mac, id }); assert.equal(r.status, 403); assert.equal(r.codice, undefined); } assert.equal((await s.call('POST', '/azzera', { mac: 'corto', id: a.id })).status, 400);
  const c = (await s.call('POST', '/azzera', { mac: MAC, id: a.id })).codice; assert.match(c, /^\d{6}$/); assert.ok(!holds(s.store.list(''), c)); assert.ok(!holds(s.store.list(''), MAC));
  let r = await s.login(a.id, c); assert.equal(r.errore, 'nuovoPin'); assert.equal(r.token, undefined); assert.equal((await s.call('POST', '/entra', { id: a.id, pin: c, nuovo: '12' })).errore, 'pin'); assert.equal((await s.call('GET', '/io', null, { token })).status, 200);
  r = await s.call('POST', '/entra', { id: a.id, pin: c, nuovo: '9090' }); assert.equal(r.status, 200); assert.deepEqual(r.profilo, a); assert.equal((await s.call('GET', '/io', null, { token })).status, 401); assert.equal((await s.call('GET', '/io', null, { token: r.token })).status, 200);
  assert.equal((await s.login(a.id, c)).errore, 'pinErrato'); assert.equal((await s.login(a.id, '4821')).errore, 'pinErrato'); assert.equal((await s.login(a.id, '9090')).status, 200);
});
test('PIN dimenticato: il codice scade, sblocca chi aspettava, e il PIN vecchio lo annulla', async () => {
  const s = setup(), { id } = await s.join(), phone = 'telefono-1'; await s.login(id, '4821', { phone }); await s.played(phone, await digest(MAC)); const make = async () => (await s.call('POST', '/azzera', { mac: MAC, id })).codice;
  let c = await make(); s.wait(10 * 60e3 + 1); assert.equal((await s.login(id, c)).errore, 'pinErrato'); for (let i = 0; i < 4; i++) await s.login(id, '0000'); assert.equal((await s.login(id, '4821')).errore, 'attesa');
  c = await make(); assert.equal((await s.login(id, c)).errore, 'nuovoPin'); assert.equal((await s.login(id, '4821')).status, 200); assert.equal((await s.login(id, c)).errore, 'pinErrato');
  c = await make(); for (let i = 0; i < FREE; i++) await s.login(id, '0000'); assert.equal((await s.login(id, c)).errore, 'attesa'); // anche il codice ha i tentativi contati
});
test('gruppo: i Mac con la stessa password vedono e azzerano gli stessi giocatori', async () => {
  const s = setup(), NEW = 'c'.repeat(64), G = { nome: 'Casa', password: 'pizza e kart' }, list = async (mac) => (await s.call('POST', '/mac', { mac })).profili.map((p) => p.name), go = (mac, o = {}) => s.call('POST', '/gruppo', { mac, ...G, ...o });
  for (const [name, mac, phone] of [['Anna', MAC, 'telefono-1'], ['Luca', OTHER, 'telefono-2']]) { const p = await s.join({ name }); await s.login(p.id, '4821', { phone }); await s.played(phone, await digest(mac)); }
  assert.equal((await go(MAC)).errore, 'gruppoAssente'); assert.equal((await go(MAC, { crea: true })).status, 201); assert.deepEqual(await list(MAC), ['Anna']); assert.deepEqual(await list(OTHER), ['Luca']);
  assert.equal((await go(OTHER, { crea: true, nome: 'CASA' })).errore, 'gruppoDoppio'); const bad = await go(OTHER, { password: 'pizza e cart' }); assert.equal(bad.status, 401); assert.equal(bad.errore, 'passwordErrata'); assert.equal(bad.restano, FREE - 1); assert.deepEqual(await list(OTHER), ['Luca']);
  assert.deepEqual((await go(OTHER, { nome: ' casa ' })).gruppo, { nome: 'Casa', mac: 2 }); for (const mac of [MAC, OTHER]) assert.deepEqual(await list(mac), ['Anna', 'Luca']);
  assert.deepEqual(await list(NEW), []); await go(NEW); assert.deepEqual(await list(NEW), ['Anna', 'Luca']); const luca = (await s.call('GET')).profili.find((p) => p.name === 'Luca'); assert.match((await s.call('POST', '/azzera', { mac: NEW, id: luca.id })).codice, /^\d{6}$/); // un Mac appena preso
  await go(NEW); assert.equal((await s.call('POST', '/mac', { mac: NEW })).gruppo.mac, 3); await s.call('POST', '/scollega', { mac: NEW }); assert.deepEqual(await list(NEW), []); assert.equal((await s.call('POST', '/azzera', { mac: NEW, id: luca.id })).status, 403); assert.deepEqual(await list(MAC), ['Anna', 'Luca']);
  assert.ok(!holds(s.store.list(''), G.password)); assert.ok(!holds(s.store.list(''), NEW));
});
test('gruppo: la password ha i tentativi contati e i dati si controllano', async () => {
  const s = setup(), go = (o) => s.call('POST', '/gruppo', { mac: MAC, nome: 'Casa', password: 'pizza e kart', ...o }); await go({ crea: true });
  for (const password of ['corta', '', null, 12345678, 'x'.repeat(65)]) assert.equal((await go({ password })).errore, 'password'); assert.equal((await go({ nome: '<b>' })).errore, 'nome'); assert.equal((await go({ mac: 'x' })).errore, 'dati');
  for (let i = 1; i < FREE; i++) assert.equal((await go({ mac: OTHER, password: 'sbagliata' })).restano, FREE - i); assert.equal((await go({ mac: OTHER, password: 'sbagliata' })).errore, 'attesa'); assert.equal((await go({ mac: OTHER })).errore, 'attesa'); s.wait(WAITS[0]); assert.equal((await go({ mac: OTHER })).status, 200);
});
test('PIN dimenticato: chi esce dal telefono non lo lega più a sé', async () => { const s = setup(), { id } = await s.join(), phone = 'telefono-1', { token } = await s.login(id, '4821', { phone }); await s.call('POST', '/esci', null, { token, phone }); await s.played(phone, await digest(MAC)); assert.deepEqual((await s.call('POST', '/mac', { mac: MAC })).profili, []); });
test('PIN dimenticato: l\'app Mac può chiederlo da un altro indirizzo, il resto no', async () => {
  const answer = makeProfiles(fileStore(), { rounds: 10 }), go = (method, path, body) => answer(new Request(`http://x/profili${path}`, { method, headers: { 'content-type': 'application/json' }, body })), cors = (r) => r.headers.get('access-control-allow-origin');
  for (const p of ['/mac', '/azzera', '/gruppo', '/scollega']) { assert.equal((await go('OPTIONS', p)).status, 204); assert.equal(cors(await go('OPTIONS', p)), '*'); assert.equal(cors(await go('POST', p, JSON.stringify({ mac: MAC }))), '*'); } assert.equal(cors(await go('GET', '')), null); assert.equal(cors(await go('POST', '/entra', '{}')), null); assert.equal((await go('OPTIONS', '/entra')).status, 404);
});
test('profili: col server locale le stesse API, e restano dopo la chiusura', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'sgomma-')), file = join(dir, 'dati', 'profili.json'); try {
    const on = () => startServer({ root: dir, port: 0, profiles: file }), go = (s, method, path, body, token) => fetch(`http://127.0.0.1:${s.port}/profili${path}`, { method, headers: { ...(body && { 'content-type': 'application/json' }), ...(token && { authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
    let s = await on(); const r = await go(s, 'POST', '', ANNA), { profilo } = await r.json(); assert.equal(r.status, 201); assert.equal((await go(s, 'POST', '', ANNA)).status, 409); const { token } = await (await go(s, 'POST', '/entra', { id: profilo.id, pin: '4821' })).json(); s.close();
    assert.ok(!holds(JSON.parse(await readFile(file, 'utf8')), '4821')); s = await on(); const blu = { char: 'volpe', look: { ...LOOK, color: 'blu' } }; assert.equal((await go(s, 'PUT', '/io', blu)).status, 401); assert.equal((await (await go(s, 'PUT', '/io', blu, token)).json()).profilo.look.color, 'blu'); assert.equal((await (await go(s, 'PUT', '/io/monete', { id: 'gara-1', pista: 5, posto: 1, di: 4 }, token)).json()).monete, 35); s.close(); s = await on(); assert.equal((await (await go(s, 'GET', '/io', undefined, token)).json()).profilo.monete, 35); assert.equal((await go(s, 'POST', '', { ...ANNA, name: 'x'.repeat(5000) })).status, 413); s.close();
    await writeFile(file, '{rotto'); s = await on(); assert.deepEqual(await (await go(s, 'GET', '')).json(), { profili: [] }); s.close(); assert.ok((await readdir(join(dir, 'dati'))).includes('profili.json.rovinato'));
  } finally { await rm(dir, { recursive: true, force: true }); }
});
test('PIN dimenticato: col server locale il Mac si riconosce dalla stanza in cui si gioca', async () => {
  const s = await startServer({ root: tmpdir(), port: 0, profiles: '' }), url = `127.0.0.1:${s.port}`, post = async (path, body, h) => (await fetch(`http://${url}/profili${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(body) })).json(), join_ = (q) => new Promise((ok) => { const w = new WebSocket(`ws://${url}/ws/ABCDEF?${q}`); w.on('message', () => ok(w)); });
  const { profilo } = await post('', ANNA); await post('/entra', { id: profilo.id, pin: '4821' }, { 'x-telefono': 'telefono-1' }); await join_(`role=host&key=chiave-prova-1&mac=${await digest(MAC)}`); await join_('role=pad&pid=telefono-1');
  let all = []; for (let i = 0; i < 50 && !all.length; i++) { await new Promise((ok) => setTimeout(ok, 10)); all = (await post('/mac', { mac: MAC })).profili; } assert.deepEqual(all.map((p) => p.name), ['Anna']); s.close();
});
