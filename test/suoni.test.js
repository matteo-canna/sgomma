import assert from 'node:assert/strict';
import fs from 'node:fs';
import { test } from 'node:test';
import telefono from '../src/contenuti/telefono.json' with { type: 'json' };
import { sounds } from '../src/contenuti/schermo.js';
import { ITEMS } from '../src/art.js';
import { SOUNDS, makeEar, nearness, voiceOf } from '../src/game/ascolto.js';
import { hasSong, hasSound } from '../src/game/audio.js';
import { CHARS } from '../src/game/characters.js';
import { DT, makeRace, step, useItem } from '../src/game/sim.js';
import { makeTheme } from '../src/game/sigla.js';
import { makeTrack } from '../src/game/track.js';
import { heard } from '../src/pad/voce.js';

const read = (f) => fs.readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), track = makeTrack();
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const duo = (opts = {}) => { const r = makeRace(track, CHARS.slice(0, 2).map((c, i) => ({ char: c.id, name: c.name, human: i === 0 })), { rng: rng(3), ...opts }); r.time = 1; r.boxes = []; r.movers = []; r.events = []; return r; };
/** Fa correre la gara per `sec` secondi e raccoglie ciò che si sente. */
const listen = (race, sec, ear = makeEar()) => { const cues = [], flows = []; for (let t = 0; t < sec; t += DT) { step(race, [{ s: 0, g: true, b: false }]); race.events = []; const h = ear.hear(race, DT); cues.push(...h.cues.map((c) => c.name)); flows.push(h.flow); } return { cues, flows }; };

test('suoni: ogni fatto che il gioco può produrre ha un suono che esiste', () => {
  const types = new Set(['sim.js', 'modes.js', 'calcio.js', 'guida.js', 'weekend.js', 'sicura.js'].flatMap((f) => [...read(`game/${f}`).matchAll(/(?:emit|say)\(race, (?:i \? )?'(\w+)'(?: : '(\w+)')?|events\.push\(\{ type: '(\w+)'/g)].flatMap((m) => m.slice(1).filter(Boolean))));
  assert.ok(types.size > 40, `${types.size}`); for (const t of types) assert.ok(SOUNDS[t], `fatto muto: ${t}`);
  const k = { lap: 3 }, race = { laps: 3 };
  for (const [type, what] of Object.entries(SOUNDS)) for (const e of [{}, { item: 'razzo', by: 'mover', big: true, force: 1, other: 1, pad: true }, { item: 'turbo', by: 'banana', force: 0, other: 1 }, { item: 'scudo', by: 'pacco' }, { item: 'colla', by: 'travolto' }]) {
    if (type === 'use' && !e.item) continue; for (const n of typeof what === 'function' ? what(e, { k, race, mover: 'pecora' }) : what) assert.ok(hasSound(n), `${type}: manca ${n}`);
  }
});
test('suoni: ogni oggetto ha il suo, diverso dagli altri, sul Mac e sul telefono', () => {
  for (const all of [sounds, telefono]) { const list = Object.keys(ITEMS).map((id) => { assert.ok(all[`usa-${id}`], id); return JSON.stringify(all[`usa-${id}`]); }); assert.equal(new Set(list).size, list.length); }
  for (const id of Object.keys(ITEMS)) assert.equal(heard(`use-${id}`), `usa-${id}`); assert.equal(heard('use-undefined'), 'usa');
  for (const w of ['pickup', 'land', 'tow', 'mini', 'empty', 'tap']) assert.ok(telefono[heard(w)], w);
  for (const w of ['confirm', 'cancel', 'error', 'on', 'off', 'open', 'close', 'pick', 'stepUp', 'stepDown', 'dice', 'color', 'kart', 'part', 'login', 'logo', 'backspace', 'digit0', 'digit5', 'horn-volpe', 'elettrico', 'scarica', 'verde', 'viola']) assert.ok(hasSound(heard(w)), `telefono UI: ${w}`);
  for (const n of ['hover', 'clic', 'conferma', 'annulla', 'errore', 'on', 'off', 'apri', 'chiudi', 'sceltaSu', 'sceltaGiu', 'dado', 'logo', 'entra', 'entra-capo', 'esce', 'pronto', 'tutti-pronti', 'pianeta', 'traguardo-primo', 'traguardo-podio', 'traguardo-fondo', 'marciasu', 'marciagiu', 'pistola', 'radio', 'sicura', 'verde', 'viola', 'settore', 'elettrico', 'elettricofine', 'scarica', 'piena', 'corrente']) assert.ok(hasSound(n), `Mac MK: ${n}`);
});
test('suoni: ogni nome scritto nel codice esiste e i valori sono suonabili', () => {
  for (const [, n] of read('game/ascolto.js').matchAll(/(?:say\(|live, `[^`]+`, )'([\w-]+)'/g)) assert.ok(hasSound(n), n);
  for (const i of [1, 2, 3]) assert.ok(hasSound(`carica${i}`));
  for (const f of ['main.js', 'sala.js', 'game/audio.js']) for (const [, n] of read(f).matchAll(/\bplay\('([\w-]+)'/g)) assert.ok(hasSound(n), `${f}: ${n}`);
  for (const [id, l] of Object.entries(sounds)) for (const t of l) assert.ok(t.da >= 20 && t.a >= 20 && t.durata >= 0.02 && t.durata <= 1 && t.volume > 0 && t.volume <= 0.4, id);
});
test('suoni: la scatola fa girare la roulette, poi avvisa che l\'oggetto è pronto', () => {
  const race = duo(), k = race.karts[0], ear = makeEar(); listen(race, 0.1, ear); Object.assign(k, { item: 'razzo', roll: 0.9 });
  const { cues } = listen(race, 1.2, ear), spins = cues.filter((c) => c === 'giostra').length; assert.ok(spins >= 8 && spins <= 12, `${spins}`); assert.equal(cues.filter((c) => c === 'pronto-oggetto').length, 1); assert.ok(cues.lastIndexOf('giostra') < cues.indexOf('pronto-oggetto'));
});
test('suoni: un computer si sente solo da vicino, una persona sempre', () => {
  const race = duo(), [me, cpu] = race.karts, use = (k) => { race.events = []; k.item = 'turbo'; k.roll = 0; useItem(race, k); return voiceOf(race, race.events.find((e) => e.type === 'use')); };
  assert.deepEqual(use(me), { names: ['usa-turbo'], loud: 1 });
  cpu.x = me.x + 5; cpu.z = me.z; const near = use(cpu); assert.ok(near.loud > 0.4 && near.loud < 0.7);
  cpu.x = me.x + 200; assert.equal(use(cpu), null); assert.equal(nearness(race, cpu), 0);
  assert.equal(voiceOf(race, { type: 'bump', slot: 1, other: 0, force: 1 }).loud, 1); // tamponati: si sente
});
test('suoni: la miccia della bomba accelera, l\'erba si sente solo sull\'erba', () => {
  const race = duo(), k = race.karts[0], ear = makeEar(); listen(race, 0.1, ear); race.karts[1].dist = 0;
  const at = []; for (let life = 4; life > 0; life -= DT) { race.bombs = [{ id: 1, x: k.x, z: k.z, life }]; if (ear.hear(race, DT).cues.some((c) => c.name === 'miccia')) at.push(life); }
  assert.ok(at.length > 10); assert.ok(at[0] - at[1] > (at.at(-2) - at.at(-1)) * 2);
  race.bombs = []; Object.assign(k, { v: 20, y: 0, off: false }); assert.equal(ear.hear(race, DT).flow.erba, 0); k.off = true; assert.ok(ear.hear(race, DT).flow.erba > 0.3);
});
test('musica: ce l\'ha solo Grande albero, non la vecchia pista Foresta', () => { assert.ok(hasSong('albero')); for (const id of ['foresta', 'prato', 'campo', null]) assert.ok(!hasSong(id)); });
test('sigla: parte all\'apertura, si ripete, sfuma alla partenza e torna da capo; senza file prova il sito', async () => {
  const log = [], on = {}, el = { paused: true, volume: 1, addEventListener: (k, f) => { on[k] = f; }, load: () => log.push('da capo'), pause() { this.paused = true; log.push('ferma'); }, play() { this.paused = false; log.push(`suona ${this.src}`); return Promise.resolve(); } };
  const t = makeTheme(['/a', 'sito/a'], () => el); t.volume(0.4); t.on(); t.on(); assert.deepEqual(log, ['suona /a']); assert.equal(el.volume, 0.4);
  on.error(); assert.equal(log.at(-1), 'suona sito/a'); on.ended(); assert.deepEqual(log.slice(-2), ['da capo', 'suona sito/a']);
  t.off(); await new Promise((ok) => setTimeout(ok, 300)); assert.ok(el.volume > 0 && el.volume < 0.4); await new Promise((ok) => setTimeout(ok, 900)); assert.ok(el.paused); assert.equal(el.volume, 0);
  log.length = 0; on.ended(); t.wake(); assert.deepEqual(log, []); t.on(); assert.equal(el.volume, 0.4); assert.deepEqual(log, ['ferma', 'da capo', 'suona sito/a']);
  t.off(); t.on(); await new Promise((ok) => setTimeout(ok, 1000)); assert.ok(!el.paused); on.error(); const n = log.length; t.wake(); assert.equal(log.length, n); // nessun posto rimasto: silenzio, senza insistere
});
