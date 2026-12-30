import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileStore } from '../server/local.js';
import { BASE, IN_GARA, PODIO, PREZZI, TETTO, accredita, ha, portafoglio, premio, prezzo, sblocca, vesti } from '../shared/monete.js';
import { HOURLY, makeProfiles } from '../shared/profili.js';
import { CHARS, charById } from '../src/game/characters.js';
import { conMonete } from '../src/game/monete.js';
import { DT, makeRace, step } from '../src/game/sim.js';
import { makeReplay } from '../src/game/replay.js';
import { PLANET_TRACKS, STADIUM, TRACKS, trackById } from '../src/game/tracks.js';
import { makeTrack } from '../src/game/track.js';
import { GARAGE, cleanLook } from '../src/garage.js';

const vuoto = portafoglio(null), rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
const gara = (id, o = {}, n = 1) => makeRace(makeTrack(trackById(id)), Array.from({ length: n }, (_, i) => ({ char: CHARS[i].id, name: `K${i}`, human: i === 0 })), { rng: rng(7), ...o });

// ---- Il portafoglio
test('monete: si sommano quelle prese in pista e il podio, mai oltre 999', () => {
  assert.equal(TETTO, 999); assert.deepEqual([1, 2, 3, 4].map((p) => premio(p, 8)), [...PODIO, 0]); let w = accredita(vuoto, { id: 'a', pista: 14, posto: 2, di: 8 }); assert.equal(w.monete, 14 + PODIO[1]);
  for (let i = 0; i < 40; i++) w = accredita(w, { id: `g${i}`, pista: IN_GARA, posto: 1, di: 2 }); assert.equal(w.monete, 999);
});
test('monete: il podio paga solo chi ha battuto almeno uno', () => {
  assert.equal(premio(1, 1), 0); assert.equal(premio(2, 2), 0); assert.equal(premio(3, 3), 0); assert.equal(premio(1, 2), PODIO[0]); for (const p of [null, undefined, 0, -1, 1.5, '1']) assert.equal(premio(p, 8), 0);
});
test('monete: la stessa gara vale una volta sola, e i numeri impossibili non pagano', () => {
  const e = { id: 'gara', pista: 10, posto: 3, di: 4 }, w = accredita(vuoto, e); assert.equal(accredita(w, e), w); assert.equal(accredita(vuoto, { ...e, pista: 5000 }).monete, IN_GARA + PODIO[2]);
  for (const pista of [-5, 3.5, NaN, '10', null]) assert.equal(accredita(vuoto, { ...e, pista, posto: null }).monete, 0); for (const id of [undefined, '', 'a b', 'x'.repeat(40), 7]) assert.equal(accredita(vuoto, { ...e, id }), vuoto);
  let m = vuoto; for (let i = 0; i < 50; i++) m = accredita(m, { id: `g${i}`, pista: 1 }); assert.equal(m.pagate.length, 32); assert.equal(m.monete, 50);
});
test('monete: un profilo rovinato o di prima delle monete parte da zero', () => { for (const p of [null, {}, { monete: -4, sbloccati: 'tutto', pagate: 3 }, { monete: 1.5 }]) assert.deepEqual(portafoglio(p), vuoto); assert.equal(portafoglio({ monete: 5000 }).monete, TETTO); });
test('monete: si ha solo la roba di base, e il resto non è ancora in vendita', () => {
  assert.deepEqual(CHARS.filter((c) => ha(vuoto, 'char', c.id)).map((c) => c.id), [BASE.char]); assert.ok(charById(BASE.char)); for (const k of ['body', 'hat', 'sticker']) { assert.ok(ha(vuoto, k, null)); for (const x of GARAGE[k]) assert.ok(!ha(vuoto, k, x.id), `${k} ${x.id}`); }
  assert.deepEqual(PREZZI, {}); for (const c of CHARS) assert.equal(prezzo('char', c.id), null); assert.deepEqual(sblocca({ ...vuoto, monete: 999 }, 'char', 'orso'), { errore: 'chiuso' });
});
test('monete: quando avrà un prezzo, si compra una volta e resta', () => {
  const listino = { 'char:orso': 200, 'hat:crown': 50 }, w = { ...vuoto, monete: 230 }; assert.deepEqual(sblocca({ ...w, monete: 199 }, 'char', 'orso', listino), { errore: 'poche' }); const { w: dopo } = sblocca(w, 'char', 'orso', listino); assert.equal(dopo.monete, 30); assert.deepEqual(dopo.sbloccati, ['char:orso']); assert.deepEqual(w.sbloccati, []);
  assert.ok(ha(dopo, 'char', 'orso')); assert.deepEqual(sblocca(dopo, 'char', 'orso', listino), { errore: 'gia' }); assert.deepEqual(sblocca(dopo, 'char', BASE.char, listino), { errore: 'gia' }); for (const [t, id] of [['__proto__', 'x'], ['toString', 'x'], ['char', '__proto__'], ['char', null], ['color', 'nero']]) assert.equal(sblocca(dopo, t, id, listino).errore, 'chiuso', t);
  assert.deepEqual(vesti(dopo, 'orso', { body: 'vasca', hat: 'crown', sticker: null, color: 'nero' }), { char: 'orso', look: { body: null, hat: null, sticker: null, color: 'nero' } });
});

// ---- Nel profilo, sul server
function server(listino) {
  let t = 1e12; const store = fileStore(), answer = makeProfiles(store, { now: () => t, rounds: 10, isChar: (id) => !!charById(id), cleanLook, ...(listino && { listino }) });
  const call = async (method, path, body, token) => { const r = await answer(new Request(`http://x/profili${path}`, { method, headers: { ...(body && { 'content-type': 'application/json' }), ...(token && { authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body) }), 'casa'); return { status: r.status, ...(await r.json()) }; };
  return { store, call, wait: (ms) => { t += ms; }, entra: async (name) => { const { profilo } = await call('POST', '', { name, pin: '4821', char: 'volpe', look: {} }); return { id: profilo.id, ...(await call('POST', '/entra', { id: profilo.id, pin: '4821' })) }; } };
}
test('profili: ogni giocatore ha le sue monete, e una gara mandata due volte conta una volta', async () => {
  const s = server(), a = await s.entra('Anna'), b = await s.entra('Luca'), e = { id: 'gara1', pista: 12, posto: 1, di: 6 }; assert.equal((await s.call('PUT', '/io/monete', e)).status, 401);
  const r = await s.call('PUT', '/io/monete', e, a.token); assert.equal(r.status, 200); assert.equal(r.monete, 42); assert.equal(r.prese, 42); assert.equal((await s.call('PUT', '/io/monete', e, a.token)).prese, 0); assert.equal((await s.call('PUT', '/io/monete', { ...e, posto: 2 }, b.token)).monete, 32);
  assert.equal((await s.call('GET', '/io', null, a.token)).profilo.monete, 42); assert.equal((await s.call('PUT', '/io', { char: 'volpe', look: {}, name: 'Annina', monete: 999, sbloccati: ['char:orso'] }, a.token)).profilo.monete, 42); assert.deepEqual((await s.call('GET', '/io', null, a.token)).profilo.sbloccati, []);
  for (const p of (await s.call('GET', '')).profili) assert.deepEqual(Object.keys(p).sort(), ['char', 'color', 'id', 'name']);
});
test('profili: troppe gare in un\'ora non si pagano, poi si ricomincia', async () => {
  const s = server(), a = await s.entra('Anna'), una = (i) => s.call('PUT', '/io/monete', { id: `g${i}`, pista: 1 }, a.token); for (let i = 0; i < HOURLY.gare; i++) assert.equal((await una(i)).status, 200); assert.equal((await una('x')).status, 429); s.wait(3600e3 + 1); assert.equal((await una('x')).status, 200);
});
test('profili: con i negozi chiusi non si compra e non si indossa niente; con un prezzo sì', async () => {
  const chiusi = server(), a = await chiusi.entra('Anna'); await chiusi.call('PUT', '/io/monete', { id: 'g', pista: 99, posto: 1, di: 9 }, a.token); let r = await chiusi.call('POST', '/io/sblocca', { tipo: 'char', id: 'orso' }, a.token); assert.equal(r.status, 409); assert.equal(r.errore, 'chiuso');
  assert.deepEqual((({ char, look }) => ({ char, look }))((await chiusi.call('PUT', '/io', { char: 'orso', look: { body: 'vasca', hat: 'crown', color: 'nero' } }, a.token)).profilo), { char: 'volpe', look: { body: null, hat: null, sticker: null, color: 'nero' } });
  const aperti = server({ 'char:orso': 100 }), b = await aperti.entra('Bea'); assert.equal((await aperti.call('POST', '/io/sblocca', { tipo: 'char', id: 'orso' }, b.token)).errore, 'poche'); await aperti.call('PUT', '/io/monete', { id: 'g', pista: 99, posto: 1, di: 9 }, b.token);
  r = await aperti.call('POST', '/io/sblocca', { tipo: 'char', id: 'orso' }, b.token); assert.deepEqual([r.status, r.monete, r.sbloccati], [200, 29, ['char:orso']]); assert.equal((await aperti.call('PUT', '/io', { char: 'orso', look: {} }, b.token)).profilo.char, 'orso');
});
test('profili: chi si era vestito prima delle monete torna di base, senza perdere niente', async () => {
  const s = server(), a = await s.entra('Anna'); s.store.put(`p:${a.id}`, { ...s.store.get(`p:${a.id}`), char: 'orso', look: cleanLook({ body: GARAGE.body[0].id, hat: 'crown', color: 'nero' }) });
  const { profilo } = await s.call('GET', '/io', null, a.token); assert.equal(profilo.char, 'volpe'); assert.equal(profilo.look.hat, null); assert.equal(profilo.look.color, 'nero'); assert.equal((await s.call('GET', '')).profili[0].char, 'volpe'); assert.equal(s.store.get(`p:${a.id}`).char, 'orso');
});

// ---- In pista
const conStrada = [...TRACKS, ...PLANET_TRACKS].filter((d) => !d.pure && !makeTrack(d).pure);
test('monete: su ogni pista ce ne sono, sulla strada, lontane da cubi, salti e traguardo, sempre le stesse', () => {
  assert.ok(conStrada.length >= 18, `${conStrada.length}`); for (const d of conStrada) {
    const t = makeTrack(d), r = makeRace(t, [{ char: 'volpe', name: 'A', human: true }], { rng: rng(3) }), id = d.id; assert.ok(r.monete.length >= 18, `${id}: ${r.monete.length}`); assert.ok(r.monete.length <= 30, id);
    assert.deepEqual(makeRace(t, [{ char: 'orso', name: 'B', human: false }], { rng: rng(9) }).monete.filter((m) => m.cut === undefined).map((m) => [m.x, m.z]), r.monete.filter((m) => m.cut === undefined).map((m) => [m.x, m.z]), id);
    for (const m of r.monete.filter((x) => x.cut === undefined)) {
      assert.ok(Math.abs(m.lat) < t.roomAt(m.d).half - 2, `${id}: fuori strada a ${m.d}`); assert.ok(Math.min(m.d, t.length - m.d) > 40, `${id}: sul traguardo`); assert.equal(t.bump(m.d, m.lat), 0, `${id}: su un salto a ${m.d}`);
      for (const b of r.boxes) { const g = Math.abs(b.d - m.d); if (Math.min(g, t.length - g) < 60) assert.ok(Math.hypot(b.x - m.x, b.z - m.z) > 8, `${id}: moneta e cubo a ${Math.round(m.d)}`); }
    }
    for (const [i, c] of t.cuts.entries()) { const in_ = r.monete.filter((m) => m.cut === i); assert.equal(in_.length, 3, id); for (const m of in_) assert.ok(Math.abs(t.along(c, m.x, m.z)[1]) < c.half, `${id}: scorciatoia`); }
  }
});
test('monete: niente sul pianeta Formula, sulle moto, allo stadio e nella Caccia alle Stelle', () => {
  for (const d of PLANET_TRACKS.filter((x) => makeTrack(x).pure)) assert.equal(gara(d.id).monete.length, 0, d.id); assert.equal(makeRace(makeTrack(STADIUM), [{ char: 'volpe', name: 'A', human: true }], { mode: 'calcio' }).monete.length, 0);
  assert.ok(!conMonete({ ...gara('prato'), mode: 'stelle' })); assert.equal(gara('prato', { monete: false }).monete.length, 0); assert.ok(conMonete(gara('prato')));
});
/** Mette un kart sopra una moneta, fermo, e fa un passo di gara. */
const sopra = (r, k, m) => { r.time = Math.max(r.time, 5); Object.assign(k, { x: m.x, z: m.z, y: 0, v: 0, d: m.d }); r.events.length = 0; step(r, []); return r.events.filter((e) => e.type === 'moneta'); };
test('monete: chi ci passa la prende, sparisce per un po\' e poi torna', () => {
  const r = gara('prato'), [k] = r.karts, m = r.monete[0], e = sopra(r, k, m); assert.equal(e.length, 1); assert.equal(e[0].slot, k.slot); assert.equal(k.monete, 1); assert.ok(m.off > 0); assert.equal(sopra(r, k, m).length, 0); assert.equal(k.monete, 1);
  k.x += 400; let n = 0; while (m.off > 0 && n < 9 / DT) { step(r, []); n++; } assert.ok(n * DT > 3 && n * DT < 5, `${n * DT}`); assert.equal(sopra(r, k, m).length, 1); assert.equal(k.monete, 2);
});
test('monete: i computer, chi è uscito e chi è già arrivato non le prendono; più di 99 in una gara nemmeno', () => {
  const r = gara('prato', {}, 2), [io, cpu] = r.karts, m = r.monete[0]; io.x += 500; assert.equal(sopra(r, cpu, m).length, 0); assert.equal(m.off, 0); assert.equal(cpu.monete, 0);
  cpu.x += 500; io.auto = true; assert.equal(sopra(r, io, m).length, 0); io.auto = false; io.done = 60; assert.equal(sopra(r, io, m).length, 0); io.done = null; io.monete = IN_GARA; assert.equal(sopra(r, io, m).length, 0); io.monete = 0; assert.equal(sopra(r, io, m).length, 1);
});
test('monete: nel replay una moneta presa si rivede prima e dopo', () => {
  const r = gara('prato', { laps: 1 }), [k] = r.karts, m = r.monete[0], tape = makeReplay(r); while (r.time < 6) { step(r, []); tape.record(); } sopra(r, k, m); tape.record(); k.done = r.time; for (let i = 0; i < 60; i++) { step(r, []); tape.record(); }
  m.off = 0; const visti = new Set(), film = tape.start(); while (film.play(DT)) visti.add(m.off > 0); assert.deepEqual([...visti].sort(), [false, true]); assert.equal(m.off, 0);
});
test('monete: non cambiano la corsa dei computer', () => {
  const via = (monete) => { const r = makeRace(makeTrack(trackById('prato')), CHARS.slice(0, 6).map((c) => ({ char: c.id, name: c.name, human: false })), { rng: rng(4), monete }); for (let i = 0; i < 60 * 25; i++) step(r, []); return r.karts.map((k) => [k.x, k.z, k.v]); }; assert.deepEqual(via(true), via(false));
});
