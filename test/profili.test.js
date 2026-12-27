import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileStore, startServer } from '../server/local.js';
import { FREE, HOURLY, WAITS, cleanName, isPin, makeProfiles, nameKey } from '../shared/profili.js';
import { cleanLook } from '../src/garage.js';
import { charById } from '../src/game/characters.js';

const LOOK = { body: null, hat: null, sticker: null, color: 'nero' }, ANNA = { name: 'Anna', pin: '4821', char: 'volpe', look: LOOK };
/** C'è questo segreto fra i valori? Si confrontano interi: quattro cifre dentro un'impronta possono capitare per caso. */
const holds = (v, secret) => (v && typeof v === 'object' ? Object.entries(v).some(([k, x]) => holds(k, secret) || holds(x, secret)) : String(v).replace(/^[a-z]:/, '') === secret);
/** Un archivio in memoria con l'orologio in mano, e le stesse regole di quello online. */
function setup() {
  let t = 1e12; const store = fileStore(), answer = makeProfiles(store, { now: () => t, rounds: 10, isChar: (id) => !!charById(id), cleanLook });
  const call = async (method, path = '', body, { token, who = 'casa', type = 'application/json', raw } = {}) => {
    const r = await answer(new Request(`http://x/profili${path}`, { method, headers: { ...((body || raw) && { 'content-type': type }), ...(token && { authorization: `Bearer ${token}` }) }, ...((body || raw) && { body: raw ?? JSON.stringify(body) }) }), who); return { status: r.status, text: JSON.stringify(await r.clone().json()), ...(await r.json()) };
  };
  return { store, call, wait: (ms) => { t += ms; }, join: async (o = {}, more) => (await call('POST', '', { ...ANNA, ...o }, more)).profilo, login: (id, pin, more) => call('POST', '/entra', { id, pin }, more) };
}
const dump = (store) => JSON.stringify(store.list(''));

test('profili: ci si registra, non si è ancora dentro, poi si entra col PIN', async () => {
  const s = setup(), r = await s.call('POST', '', ANNA); assert.equal(r.status, 201); assert.deepEqual(Object.keys(r.profilo).sort(), ['char', 'id', 'look', 'name']); assert.deepEqual(r.profilo.look, LOOK); assert.equal(r.token, undefined);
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
  const s = setup(), a = await s.join(), b = await s.join({ name: 'Luca' }), { token } = await s.login(a.id, '4821'), next = { char: 'mucca', look: { ...LOOK, color: 'bianco' } };
  for (const t of [undefined, 'x', 'f'.repeat(64), a.id]) { const r = await s.call('PUT', '/io', next, { token: t }); assert.equal(r.status, 401); assert.equal(r.errore, 'permesso'); }
  const r = await s.call('PUT', '/io', { ...next, id: b.id, name: 'Ladro', hash: 'x', salt: 'x' }, { token }); assert.equal(r.status, 200); assert.deepEqual(r.profilo, { id: a.id, name: 'Anna', ...next });
  assert.equal((await s.login(b.id, '4821')).profilo.char, 'volpe'); assert.equal((await s.login(a.id, '4821')).profilo.char, 'mucca');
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
test('profili: col server locale le stesse API, e restano dopo la chiusura', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'sgomma-')), file = join(dir, 'dati', 'profili.json'); try {
    const on = () => startServer({ root: dir, port: 0, profiles: file }), go = (s, method, path, body, token) => fetch(`http://127.0.0.1:${s.port}/profili${path}`, { method, headers: { ...(body && { 'content-type': 'application/json' }), ...(token && { authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) });
    let s = await on(); const r = await go(s, 'POST', '', ANNA), { profilo } = await r.json(); assert.equal(r.status, 201); assert.equal((await go(s, 'POST', '', ANNA)).status, 409); const { token } = await (await go(s, 'POST', '/entra', { id: profilo.id, pin: '4821' })).json(); s.close();
    assert.ok(!holds(JSON.parse(await readFile(file, 'utf8')), '4821')); s = await on(); assert.equal((await go(s, 'PUT', '/io', { char: 'orso', look: LOOK })).status, 401); assert.equal((await (await go(s, 'PUT', '/io', { char: 'orso', look: LOOK }, token)).json()).profilo.char, 'orso'); assert.equal((await go(s, 'POST', '', { ...ANNA, name: 'x'.repeat(5000) })).status, 413); s.close();
    await writeFile(file, '{rotto'); s = await on(); assert.deepEqual(await (await go(s, 'GET', '')).json(), { profili: [] }); s.close(); assert.ok((await readdir(join(dir, 'dati'))).includes('profili.json.rovinato'));
  } finally { await rm(dir, { recursive: true, force: true }); }
});
