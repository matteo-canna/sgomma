// Le nove novità del pianeta Formula: motore, linea di guida, podio, safety car, compagno, sfide, classifica dei giri, radio, riassunto.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import FORMULA from '../src/contenuti/formula.json' with { type: 'json' };
import FRASI from '../src/contenuti/radio.json' with { type: 'json' };
import album from '../src/contenuti/album.json' with { type: 'json' };
import { MEASURES } from '../src/game/awards.js';
import { CHARS } from '../src/game/characters.js';
import { makeMotori, MOTORI, nota } from '../src/game/motore.js';
import { aVoce, makeRadio, PESO } from '../src/game/radio.js';
import { raceLine } from '../src/game/linea.js';
import { makeRecorder, makeTrail } from '../src/game/record.js';
import { SICURA, botta, esci, possibile } from '../src/game/sicura.js';
import { DT, makeRace, standings, step } from '../src/game/sim.js';
import { makeTrack } from '../src/game/track.js';
import { variant } from '../src/game/tracks.js';
import { COPPIA, SOSTE, compagno, corsia } from '../src/game/weekend.js';
import { aPezzi, bersaglio, makeOnline } from '../src/giri.js';
import { scegli } from '../src/parla.js';
import { buono } from '../shared/giri.js';
import { makeProfiles } from '../shared/profili.js';
import { MAX_BYTES } from '../shared/room.js';

registerHooks({ load: (url, ctx, next) => (url.endsWith('/src/img.js') ? { format: 'module', source: 'export const img = () => "";', shortCircuit: true } : next(url, ctx)) });
const { confronto, grafico, perso, storia } = await import('../src/riassunto.js');
const rng = (s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const fatte = new Map(), pista = (id) => fatte.get(id) ?? fatte.set(id, makeTrack(variant(FORMULA.find((t) => t.id === id), ''))).get(id);
const gara = (track, n, people = 1, o = {}, scuderie = []) => makeRace(track, Array.from({ length: n }, (_, i) => ({ char: CHARS[i].id, name: `K${i}`, human: i >= n - people, scuderia: scuderie[i], aid: { gas: true, steer: true, hand: true } })), { rng: rng(5), ...o });
const metti = (r, k, d, lat, v = 40) => { const p = r.track.at(d, lat); Object.assign(k, { x: p.x, z: p.z, h: p.h, dir: p.h, ox: p.x, oz: p.z, oh: p.h, v, dist: d, lat, idx: ((Math.round(d / r.track.step) % r.track.N) + r.track.N) % r.track.N, base: undefined }); };
const corri = (r, sec, mani = () => [], ogni = () => {}) => { const ev = []; for (let i = 0; i < sec / DT; i++) { step(r, mani(r)); ogni(r); ev.push(...r.events.splice(0)); } return ev; };

test('motore: la nota sale coi giri, ricade alla cambiata, e i rivali si sentono solo da vicino', () => {
  assert.ok(nota(1, 3) > nota(0.4, 3) + 50); const t = pista('monza'), r = gara(t, 6, 1), io = r.karts[5], m = makeMotori(); corri(r, 6); r.time = 10;
  let su = 0, prima = 0, cade = false; for (let v = 6; v < 60; v += 0.25) { io.v = v; const { voci, colpi } = m.ascolta(r, DT), f = voci.find((x) => x.id === 'm5').f; if (colpi.some((c) => c.su)) { su++; if (f < prima) cade = true; } prima = f; } assert.ok(su >= 4 && su <= 7, `${su} cambiate`); assert.ok(cade);
  metti(r, io, 500, 0, 50); r.karts.slice(0, 5).forEach((k, i) => metti(r, k, 500 + (i + 1) * 14, 3, 50)); const vicini = m.ascolta(r, DT).voci.filter((x) => x.id[0] === 'r'); assert.equal(vicini.length, MOTORI.altri); assert.ok(vicini[0].vol > vicini.at(-1).vol);
  r.karts.slice(0, 5).forEach((k) => metti(r, k, 900, 0, 50)); assert.equal(m.ascolta(r, DT).voci.length, 1, 'lontani: silenzio');
  metti(r, r.karts[0], 520, 0, 20); const arriva = m.ascolta(r, DT).voci.find((x) => x.id === 'r0').f; metti(r, r.karts[0], 480, 0, 20); const passato = m.ascolta(r, DT).voci.find((x) => x.id === 'r0').f; assert.ok(arriva > passato * 1.15, 'chi si avvicina è più acuto');
  for (const f of [arriva, passato]) assert.ok(Number.isFinite(f) && f > 30 && f < 400);
});
test('linea di guida: dove è verde si passa a tavoletta, dove è rossa col boost si esce di traiettoria', async () => {
  const { readFileSync } = await import('node:fs'), src = readFileSync(new URL('../src/game/ricca/pista.js', import.meta.url), 'utf8'), GIRA = Number(/GIRA = ([\d.]+)/.exec(src)[1]), [verde, giallo] = /verde: ([\d.]+), giallo: ([\d.]+)/.exec(src).slice(1).map(Number); let rossi = 0;
  for (const id of ['silverstone', 'barcellona', 'suzuka', 'monza']) {
    const t = pista(id), l = raceLine(t), n = l.n, sm = l.bend.map((_, i) => (l.bend[(i + n - 1) % n] + l.bend[i] + l.bend[(i + 1) % n]) / 3), r = gara(t, 1, 1, { laps: 1 }), k = r.karts[0]; k.aid.steer = false; let peggio = { v: 0, r: 0 };
    // si segue la linea con il volante, sempre a tavoletta e col boost sempre carico
    corri(r, 45, () => { k.ers = 5; k.empty = false; const d = k.dist + 5 + k.v * 0.24, p = t.at(d, l.at(d)), e = wrap(Math.atan2(p.x - k.x, p.z - k.z) - k.h); return [{ s: clamp(-e * 4, -1, 1), g: true, b: false, e: r.time > 0.5 }]; }, () => { if (k.done !== null || r.time < 4) return; const i = Math.round(k.dist / l.ds) % n, q = (sm[(i + n) % n] * k.v) / GIRA, off = Math.abs(k.lat - l.at(k.dist)); if (q < verde) peggio.v = Math.max(peggio.v, 0); if (q > giallo) { rossi++; peggio.r = Math.max(peggio.r, off); } });
    if (Math.max(...sm) * 70 / GIRA > 1.3) assert.ok(peggio.r > 1.6, `${id}: nel rosso ci si allarga (${peggio.r.toFixed(1)} m)`); const quota = sm.filter((b) => (b * 55) / GIRA < verde).length / n; assert.ok(quota > 0.6 && quota < 0.99, `${id}: verde ${quota}`);
  }
  assert.ok(rossi > 100);
});
test('safety car: esce solo quando può, compatta il gruppo senza sorpassi, poi lascia tutti liberi', () => {
  const t = pista('monza'), r = gara(t, 8, 1); corri(r, 20); assert.ok(!possibile(r), 'troppo presto'); r.destino = 0; corri(r, 20); const tutti = [...r.karts].sort((a, b) => b.dist - a.dist); assert.equal(possibile(r), tutti[0].dist - tutti.at(-1).dist > SICURA.spread); r.senzaSicura = true; assert.ok(!possibile(r), 'si può spegnere'); r.senzaSicura = false;
  r.karts.forEach((k, i) => metti(r, k, 2000 + i * 42, i % 2 ? 2 : -2, 52)); assert.ok(possibile(r)); botta(r, r.karts[2], 0.9); assert.equal(r.sicura, null, 'una botta sola non basta'); botta(r, r.karts[2], 0.9); assert.ok(r.sicura); assert.ok(r.events.some((e) => e.type === 'sicura'));
  const ordine = () => [...r.karts].sort((a, b) => b.dist - a.dist).map((k) => k.slot).join(), prima = ordine(); let boost = false, scia = false, dopo = null; const ev = corri(r, SICURA.most + SICURA.warn + 1, () => Array(8).fill({ s: 0, g: true, b: false, e: true }), () => { if (!r.sicura) dopo ??= ordine(); if (r.sicura) { boost ||= r.karts.some((k) => k.elec); scia ||= r.sicura.t > 1 && r.karts.some((k) => k.tow > 0.3); assert.ok(r.karts.every((k) => k.box || k.dist < r.sicura.dist + 1), 'nessuno supera la safety car'); if (r.sicura.fase === 'rientra' && r.sicura.t < DT * 1.5) { const d = r.karts.filter((k) => !k.box).map((k) => k.dist); assert.ok(Math.max(...d) - Math.min(...d) < 130, 'il gruppo è compatto'); } } });
  assert.deepEqual(ev.map((e) => e.type).filter((x) => ['sicura', 'sicurafine', 'verde'].includes(x)), ['sicura', 'sicurafine', 'verde']); assert.equal(dopo, prima, 'niente sorpassi'); assert.ok(!boost && !scia); assert.equal(r.sicura, null); corri(r, 3); assert.ok(Math.max(...r.karts.map((k) => k.v)) > 48, 'si riparte'); assert.ok(!possibile(r), 'una volta sola nelle gare corte');
  for (const o of [{ quali: true, laps: 1 }, { laps: 1 }]) { const q = gara(t, 8, 1, o); q.destino = 0; q.time = 99; assert.ok(!possibile(q)); }
});
test('una gara con la safety car finisce comunque, su piste diverse', () => {
  for (const id of ['singapore', 'spa']) { const t = pista(id), r = gara(t, 10, 0, { laps: 3 }); let fuori = false; for (let i = 0; i < 400 / DT && !r.karts.every((k) => k.done !== null); i++) { step(r, []); r.events.length = 0; if (!fuori && r.time > 70) { fuori = true; esci(r); } } assert.ok(fuori && r.karts.every((k) => k.done !== null), id); assert.equal(r.gialle.length, 1); }
});
test('ai box: chi preme al verde riparte prima, chi preme in anticipo dopo', () => {
  const t = pista('monza'), prova = (tasto) => { const r = gara(t, 2, 1, { laps: 5 }), k = r.karts[1]; k.aid.steer = false; corri(r, 13); k.gomma.vita = 0.2; metti(r, k, t.length - 175, 0, 50); const c = corsia(t); let fermo = 0, come = null; for (let i = 0; i < 14 / DT; i++) { const b = k.box; if (['fermo', 'via'].includes(b?.fase)) fermo += DT; const p = t.at(k.dist + 24, b || k.soste ? 0 : c.stop), a = wrap(Math.atan2(p.x - k.x, p.z - k.z) - k.h); step(r, [, { s: clamp(-a * 2, -1, 1), g: true, b: false, e: !!b && tasto(b) }]); const e = r.events.splice(0).find((x) => x.type === 'boxvia' && x.slot === 1); if (e) { come = e.come; break; } } return { come, fermo: fermo - k.box.di, stat: k.stat.sosta ?? 0 }; };
  const top = prova((b) => b.fase === 'via' && b.t > 0.12), tardi = prova((b) => b.fase === 'via' && b.t > SOSTE.top + 0.06), niente = prova(() => false), presto = prova(() => true); assert.deepEqual([top.come, tardi.come, niente.come, presto.come], ['perfetta', 'buona', 'normale', 'presto']); assert.ok(top.fermo < tardi.fermo && tardi.fermo < niente.fermo && niente.fermo < presto.fermo); assert.equal(top.stat, 1); assert.equal(niente.stat, 0);
});
test('compagno di scuderia: da vicino chi ha più boost ne passa, ma non resta mai a secco', () => {
  const t = pista('monza'), r = gara(t, 4, 2, {}, ['a', 'b', 'c', 'c']), [, , x, y] = r.karts; corri(r, 6); assert.equal(compagno(r, x), y); assert.equal(compagno(r, r.karts[0]), null); r.karts.slice(0, 2).forEach((k, i) => metti(r, k, 2500 + i * 60, 0));
  const vai = (g) => { x.ers = 5; y.ers = 0.5; const ev = []; for (let i = 0; i < 4 / DT; i++) { metti(r, x, 700 + i * 0.4, 2, 24); metti(r, y, 700 - g + i * 0.4, -2, 24); step(r, []); ev.push(...r.events.splice(0)); } return ev; };
  const lontani = vai(COPPIA.far + 20); assert.ok(!lontani.some((e) => e.type === 'passaboost')); const solo = y.ers, ev = vai(18); assert.ok(ev.some((e) => e.type === 'passaboost' && e.slot === y.slot && e.by === x.slot)); assert.ok(y.ers > solo + 0.8, `${y.ers} ${solo}`); assert.ok(x.ers >= COPPIA.keep - 0.01);
});
test('radio: frasi per tutti i messaggi, il più importante passa, mai due insieme, solo a chi guida', () => {
  for (const [k, l] of Object.entries(FRASI)) { assert.ok(PESO[k], k); assert.ok(l.length >= 2 && l.every((x) => x.length < 60), k); } for (const k of Object.keys(PESO)) assert.ok(FRASI[k], k); assert.deepEqual([0.2, 0.5, 1, 1.5, 3.2].map(aVoce), ['pochissimo', 'mezzo secondo', 'un secondo', 'un secondo e mezzo', '3 secondi']);
  const r = gara(pista('monza'), 4, 1), io = r.karts[3], radio = makeRadio({ rng: rng(2) }); r.time = 30; const a = radio.fatto(r, { type: 'passaboost', slot: 3, by: 0 }); assert.equal(a.length, 1); assert.match(a[0].testo, /K0/); assert.equal(radio.fatto(r, { type: 'passaboost', slot: 3, by: 0 }).length, 0, 'uno alla volta'); assert.equal(radio.fatto(r, { type: 'penalita', slot: 3 }).length, 1, 'il più importante passa'); assert.equal(radio.fatto(r, { type: 'gomme', slot: 0 }).length, 0, 'al computer non si parla');
  r.time = 60; assert.equal(radio.fatto(r, { type: 'sicura', slot: 0 }).length, 1); io.done = 100; io.place = 3; r.time = 100; const fine = radio.guarda(r, standings(r)); assert.equal(fine[0].che, 'podio'); assert.match(fine[0].testo, /Terzo/); assert.equal(radio.guarda(r, standings(r)).length, 0);
});
test('voce: solo italiane e solo quelle installate', () => {
  const v = (name, lang, localService, voiceURI = name) => ({ name, lang, localService, voiceURI }); assert.equal(scegli([v('Google italiano', 'it-IT', false), v('Samantha', 'en-US', true)]), null); assert.equal(scegli([v('Rocko', 'it-IT', true), v('Alice', 'it-IT', true), v('Google italiano', 'it-IT', false)]).name, 'Alice'); assert.equal(scegli([v('Alice', 'it-IT', true), v('Federica (Enhanced)', 'it-IT', true)]).name, 'Federica (Enhanced)');
});
test('riassunto: posizioni, soste e tempo perso tornano con la gara', () => {
  const r = gara(pista('melbourne'), 6, 0, { laps: 5 }); for (let i = 0; i < 420 / DT && !r.karts.every((k) => k.done !== null); i++) { step(r, []); r.events.length = 0; } const line = standings(r), s = storia(r, line); assert.equal(s.giri, 5);
  for (const l of s.linee) { assert.equal(l.posti.length, 6); assert.equal(l.posti[0], l.slot + 1); assert.equal(l.posti[5], l.fine); assert.equal(l.soste.length, r.karts[l.slot].soste); } for (let g = 0; g <= 5; g++) assert.equal(new Set(s.linee.map((l) => l.posti[g])).size, 6, `giro ${g}`);
  const [a, b] = [line[4], line[0]]; assert.equal(confronto(r, line, a), b); assert.equal(confronto(r, line, b), line[1]); const sum = perso(a, b).reduce((n, x) => n + x.t, 0); assert.ok(Math.abs(sum - (a.done - b.done)) < 0.45, `${sum} ${a.done - b.done}`); const svg = grafico(s, () => ({ color: '#fff' })); assert.equal(svg.match(/class="filo"/g).length, 6); assert.ok(!svg.includes('bianco'), 'solo le persone hanno il filo bianco'); assert.ok(!/NaN|undefined|null/.test(svg));
});
test('figurine e sfide della Formula: misure che esistono, giri puliti contati davvero', () => {
  const f = album.album.filter((c) => c.id.startsWith('f1')); assert.equal(f.length, 9); assert.equal(new Set(album.album.map((c) => c.id)).size, album.album.length); for (const c of f) { assert.ok(MEASURES.includes(c.misura)); assert.match(c.icona, /<(path|circle|rect)/); }
  const r = gara(pista('monza'), 1, 1, { laps: 2 }), k = r.karts[0]; corri(r, 125); assert.equal(k.stat.pulito, 2, 'con lo sterzo assistito i giri sono puliti'); const s = gara(pista('monza'), 1, 1, { laps: 2 }), q = s.karts[0]; corri(s, 20); q.sporco = true; corri(s, 105); assert.equal(q.stat.pulito, 1);
});

// ---- la classifica dei giri
const archivio = () => { const all = new Map(); return { get: (k) => all.get(k), put: (k, v) => all.set(k, v), delete: (k) => all.delete(k), list: (p) => [...all].filter(([k]) => k.startsWith(p)) }; };
const chiedi = (path, method = 'GET', body, token) => new Request(`http://x${path}`, { method, headers: { ...(body && { 'content-type': 'application/json' }), ...(token && { authorization: `Bearer ${token}` }) }, ...(body && { body: JSON.stringify(body) }) });
/** Un giro vero, registrato in qualifica. */
function giroVero(id = 'monza', char = 0) { const t = pista(id), r = makeRace(t, [{ char: CHARS[char].id, name: 'A', human: false }], { quali: true, laps: 1, rng: rng(3 + char) }), k = r.karts[0], rec = makeRecorder(k); let e = null; for (let i = 0; i < 120 / DT && !e; i++) { step(r, []); if (k.tm.on) rec.step(r.time - k.tm.from); e = r.events.splice(0).find((x) => x.type === 'laptime'); } return { t: e.t, data: rec.pack() }; }
test('classifica dei giri: si entra solo col proprio token, vale il giro migliore, si vede chi si è superato', async () => {
  const store = archivio(); let ora = 1e6; const p = makeProfiles(store, { rounds: 1, now: () => ++ora, isTrack: (k) => k === 'monza' }), entra = async (name, char) => { const { profilo } = await (await p(chiedi('/profili', 'POST', { name, pin: '1234', char }))).json(); return { ...profilo, token: (await (await p(chiedi('/profili/entra', 'POST', { id: profilo.id, pin: '1234' }))).json()).token }; };
  const anna = await entra('Anna', 'gatto'), leo = await entra('Leo', 'orso'), g = giroVero(), put = async (b, tok, k = 'monza') => { const r = await p.giri(chiedi(`/giri/${k}`, 'PUT', b, tok)); return { s: r.status, ...(await r.json()) }; }, lista = async () => (await (await p.giri(chiedi('/giri/monza'))).json()).giri;
  assert.ok(buono(g.t, g.data)); assert.deepEqual(await lista(), []); assert.equal((await put(g)).s, 401); assert.equal((await put(g, 'f'.repeat(64))).s, 401); assert.deepEqual(await put(g, anna.token), { s: 200, posto: 1, di: 1, mio: Math.round(g.t * 1000) / 1000, battuto: null });
  const due = giroVero('monza', 4), veloce = due.t < g.t; const l = await put(due, leo.token); assert.equal(l.posto, veloce ? 1 : 2); assert.equal(l.battuto, veloce ? 'Anna' : null); const all = await lista(); assert.equal(all.length, 2); assert.ok(all[0].t <= all[1].t); assert.deepEqual(Object.keys(all[0]).sort(), ['char', 'color', 'id', 'name', 't'], 'in pubblico solo questo');
  assert.equal((await put({ ...g, t: g.t + 0.3 }, anna.token)).mio, Math.round(g.t * 1000) / 1000, 'un giro più lento non cambia niente'); assert.equal((await lista()).find((x) => x.id === anna.id).t, Math.round(g.t * 1000) / 1000);
  const f = await (await p.giri(chiedi(`/giri/monza/${anna.id}`))).json(); assert.equal(f.data, g.data); assert.equal(f.name, 'Anna'); assert.ok(makeTrail(f.data)(1)); assert.ok(!JSON.stringify([all, f]).match(/salt|hash|token|macs/));
  assert.equal((await put(g, anna.token, 'luna')).s, 404); assert.equal((await p.giri(chiedi('/giri/monza/0123456789abcdef'))).status, 404); assert.equal((await p.giri(chiedi('/giri/monza', 'POST', g, anna.token))).status, 404);
});
test('classifica dei giri: i giri impossibili o rovinati non entrano', () => {
  const g = giroVero(), raw = Buffer.from(g.data, 'base64'), n = raw.length / 8; assert.ok(!buono(5, g.data)); assert.ok(!buono(g.t - 3, g.data), 'tempo che non torna col percorso'); assert.ok(!buono(g.t, `${g.data}<`)); assert.ok(!buono(g.t, 42)); assert.ok(!buono(NaN, g.data)); assert.ok(!buono(g.t, 'A'.repeat(40000)));
  const salto = Buffer.from(raw); salto.writeInt16LE(salto.readInt16LE((n >> 1) * 8) + 4000, (n >> 1) * 8); assert.ok(!buono(g.t, salto.toString('base64')), 'teletrasporto'); assert.ok(!buono(g.t, Buffer.alloc(raw.length).toString('base64')), 'fermo'); const mezzo = raw.subarray(0, (n >> 1) * 8); assert.ok(!buono((n >> 1) / 10, mezzo.toString('base64')), 'non torna al via');
});
test('fantasma da battere: quello scelto, se no chi sta appena davanti; il giro passa a pezzi dalla stanza', async () => {
  const l = [{ id: 'a', t: 48 }, { id: 'b', t: 50 }, { id: 'c', t: 52 }]; assert.equal(bersaglio(l, { mio: 51, io: 'x' }).id, 'b'); assert.equal(bersaglio(l, { mio: 48, io: 'a' }), null, 'il più veloce non ha nessuno davanti'); assert.equal(bersaglio(l, { mio: 48, io: 'a', scelto: 'c' }).id, 'c'); assert.equal(bersaglio(l, {}).id, 'c', 'chi comincia parte dal più vicino'); assert.equal(bersaglio([], {}), null);
  const g = giroVero(), pezzi = aPezzi('monza', g.t, g.data, 'ABCDEFGH'); assert.equal(pezzi.map((x) => x.b).join(''), g.data); for (const d of pezzi) assert.ok(JSON.stringify({ to: 'x'.repeat(64), d }).length < MAX_BYTES);
  const vecchio = makeOnline(() => 'http://x', async () => new Response('<html>', { headers: { 'content-type': 'text/html' } })); assert.deepEqual(await vecchio.prendi('monza'), []); assert.equal(await vecchio.fantasma('monza', 'a'), null); const rotto = makeOnline(() => 'http://x', async () => { throw new Error('rete'); }); assert.deepEqual(await rotto.prendi('monza'), []);
  let n = 0; const ok = makeOnline(() => 'http://x', async () => { n++; return Response.json({ giri: l.map((x) => ({ ...x, name: x.id })) }); }); assert.equal((await ok.prendi('monza')).length, 3); await ok.prendi('monza'); assert.equal(n, 1, 'per un po\' non si richiede');
});
