import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEVELS, makeTuner, pixelRatio } from '../src/game/quality.js';
import { makeCaster } from '../src/game/comment.js';
import { makePlayer, pitch } from '../src/game/music.js';
import { commentary, songFor, songs, sounds } from '../src/contenuti/schermo.js';
import { MOVER_NAMES, TRACKS } from '../src/game/tracks.js';
import { FEEL, feel, makeLead, makeTilt } from '../src/pad/steer.js';

const play = (fpsAt, sec = 30) => { let q = LEVELS[0]; const log = [], t = makeTuner((v) => { q = v; log.push(v); }); for (let s = 0; s < sec;) { const dt = 1 / fpsAt(q); t.frame(dt); s += dt; } return { q, log }; };
test('fluidità: resta al massimo se va bene, cala solo quanto serve', () => {
  assert.deepEqual(play(() => 60).log, []);
  assert.equal(play((q) => (q > 1 ? 38 : 60)).q, 1);
});
test('fluidità: due o tre intoppi isolati non tolgono nitidezza', () => {
  const log = [], t = makeTuner((v) => log.push(v)); for (let i = 0; i < 1200; i++) t.frame(i % 100 === 40 ? 0.3 : 1 / 60); assert.deepEqual(log, []);
});
test('fluidità: a ogni gara si riprova un gradino più nitido', () => {
  let q = LEVELS[0], fps = 38; const t = makeTuner((v) => { q = v; }), run = (sec) => { for (let s = 0; s < sec;) { const dt = 1 / (q > 1 ? fps : 60); t.frame(dt); s += dt; } };
  run(10); assert.equal(q, 1); fps = 60; for (const next of [1.15, 1.3, 1.5]) { t.restart(); run(10); assert.equal(q, next); }
  fps = 38; t.restart(); run(10); assert.equal(q, 1);
});
test('fluidità: a Mac caldo cala prima degli scatti, e torna nitido quando si raffredda', () => {
  let q = LEVELS[0], heat = 0, lost = 0, air = 1, moves = 0; const t = makeTuner((v) => { q = v; moves++; }), seen = [];
  for (let i = 0; i < 60 * 240; i++) {
    if (i === 60 * 150) air = 3; // gara finita, finestra aperta
    const clock = 1 - 0.65 * heat, ms = (9 * q) / LEVELS[0] / clock; heat = Math.min(1, Math.max(0, heat + (ms / 16.7 * clock * 1.4 - 0.62 * air) / 1800)); if (ms > 16.7) lost++;
    t.frame(ms > 16.7 ? 1 / 30 : 1 / 60, ms); if (i % 1800 === 0) seen.push(q);
  }
  assert.equal(lost, 0); assert.ok(Math.min(...seen) < 1.5, 'doveva alleggerire'); assert.equal(q, 1.5); assert.ok(moves < 14, `troppi cambi: ${moves}`);
});
test('fluidità: se è il processore a perdere fotogrammi, si disegnano meno oggetti; se non serve si torna indietro', () => {
  const go = (fpsAt, sec = 40) => { let crowd = 1; const t = makeTuner((q, c) => { crowd = c; }); for (let s = 0; s < sec;) { const f = fpsAt(crowd); t.frame(1 / f, 5); s += 1 / f; } return { crowd, level: t.level }; };
  assert.equal(go((c) => (c < 1 ? 60 : 44)).crowd, 0.8); assert.equal(go((c) => (c < 0.7 ? 60 : c < 1 ? 50 : 42)).crowd, 0.62);
  assert.deepEqual(go(() => 30), { crowd: 1, level: 0 }); assert.equal(go(() => 60).crowd, 1);
});
test('fluidità: se calare non aiuta, torna nitido', () => { assert.equal(play(() => 30).q, LEVELS[0]); });

test('inclinazione: verso giusto nei due orientamenti, anche a telefono sdraiato', () => {
  const a = (deg, back = 0) => { const r = deg * Math.PI / 180, b = back * Math.PI / 180; return { x: 9.8 * Math.cos(r) * Math.cos(b), y: 9.8 * Math.sin(r), z: 9.8 * Math.cos(r) * Math.sin(b) }; };
  const flip = ({ x, y, z }) => ({ x: -x, y: -y, z }), ios = ({ x, y, z }) => ({ x: -x, y: -y, z: -z });
  // In senso orario il lato alto del telefono (y, a sinistra) sale: si gira a destra. Vale capovolto e su iPhone.
  for (const f of [(g) => g, flip, ios, (g) => ios(flip(g))]) {
    const tilt = makeTilt();
    assert.equal(tilt(f(a(0))), 0); assert.ok(tilt(f(a(20))) > 0.5); assert.ok(tilt(f(a(-20))) < -0.5);
    assert.equal(tilt(f(a(60))), 1); assert.ok(tilt(f(a(20, 85))) > 0.5);
  }
  assert.equal(makeTilt()({ x: 0, y: 0, z: 0 }), null); assert.equal(makeTilt()({ x: null, y: null, z: null }), null);
});

test('anticipo: con 80 ms di ritardo lo sterzo segue meglio la mano', () => {
  const hand = (t) => 0.8 * Math.sin(t * 5), lead = makeLead(), delay = 0.08; let raw = 0, fixed = 0, n = 0;
  for (let t = 0; t < 6; t += 0.025) { const s = lead(hand(t), t, delay); if (t > 0.5) { raw += Math.abs(hand(t) - hand(t + delay)); fixed += Math.abs(s - hand(t + delay)); n++; } }
  console.log(`errore medio ${(raw / n).toFixed(3)} -> ${(fixed / n).toFixed(3)}`); assert.ok(fixed < raw * 0.6);
  assert.equal(lead(0, 7, delay), 0);
});

test('anticipo: anche sullo stesso Wi-Fi (20 ms) lo sterzo arriva più vicino alla mano', () => {
  const hand = (t) => 0.8 * Math.sin(t * 5), lead = makeLead(), delay = 0.028; let raw = 0, fixed = 0;
  for (let t = 0; t < 6; t += 0.0083) { const s = lead(hand(t), t, delay); if (t > 0.5) { raw += Math.abs(hand(t) - hand(t + delay)); fixed += Math.abs(s - hand(t + delay)); } }
  console.log(`errore ${raw.toFixed(1)} -> ${fixed.toFixed(1)}`); assert.ok(fixed < raw * 0.5);
});
test('musica: ogni nota una volta per giro, a tempo, più svelta all\'ultimo giro', () => {
  assert.equal(Math.round(pitch('A4')), 440); assert.equal(Math.round(pitch('C5')), 523); assert.equal(Math.round(pitch('Bb3')), 233);
  const T = (n) => ({ onda: 'square', volume: 0.1, note: n }), list = { gara: { bpm: 120, battute: 1, tracce: [T([[0, 'A4', 1], [2.5, 'C5', 1]])], ultimoGiro: { bpm: 240, traccia: T([[1, 'E5', 1]]) } }, fine: { bpm: 120, battute: 1, tracce: [T([[0, 'G4', 1]])], ultimoGiro: null } };
  let now = 0; const log = [], p = makePlayer((f, l, o) => log.push([Math.round(f), +(now + o.at).toFixed(3)]), () => now, list);
  const run = (sec) => { for (const end = now + sec; now < end; now += 1 / 60) p.tick(); };
  p.set('gara'); run(3.8);
  assert.deepEqual(log, [[440, 0], [523, 1.25], [440, 2], [523, 3.25]]);
  log.length = 0; p.hurry(); run(2); assert.ok(log.filter(([f]) => f === 659).length >= 1); assert.ok(log.length >= 5);
  log.length = 0; p.set('fine', 'gara'); run(3); assert.equal(log.filter(([f]) => f === 392).length, 1); assert.ok(log.some(([f]) => f === 440));
  p.set('manca'); p.tick(); p.set('manca', 'gara'); log.length = 0; run(0.5); assert.ok(log.length);
});

test('telecronaca: non si accavalla e dà la precedenza ai momenti forti', () => {
  const said = [], say = makeCaster((t) => said.push(t), { lines: { sorpasso: ['{nome} 1', '{nome} 2'], vittoria: ['Vince {nome}'] }, rng: () => 0 });
  assert.ok(say('sorpasso', 'Anna', 0)); assert.ok(!say('sorpasso', 'Luca', 2)); assert.ok(say('vittoria', 'Luca', 3)); assert.ok(!say('sorpasso', 'Anna', 4)); assert.ok(say('sorpasso', 'Anna', 9)); assert.ok(!say('manca', 'Anna', 99));
  assert.deepEqual(said, ['Anna 1', 'Vince Luca', 'Anna 2']);
});

test('contenuti: ogni pista ha musica, verso e nome per il suo ostacolo', () => {
  for (const t of TRACKS) { assert.ok(songs[songFor(t.id)], t.id); assert.ok(sounds[{ palla: 'neve' }[t.mover] ?? t.mover], t.mover); assert.ok(MOVER_NAMES[t.mover], t.mover); }
  for (const id of ['attesa', 'arrivo']) assert.ok(songs[id]);
  for (const id of ['conto1', 'conto2', 'conto3', 'via']) assert.ok(sounds[id].every((n) => !n.ritardo), id);
});
test('telecronaca: nessun segnaposto o nome vuoto resta sullo schermo', () => {
  for (const [kind, list] of Object.entries(commentary)) for (const line of list) {
    let shown = ''; makeCaster((t) => { shown = t; }, { lines: { [kind]: [line] } })(kind, 'Maria Chiara', 0, kind === 'rivalita' ? '3' : 'una palla di neve', 'Massimiliano');
    assert.ok(shown.includes('Maria Chiara') && !/[{}]| ,/.test(shown) && shown.length <= 62, shown);
  }
});
test('fluidità: i pixel hanno un tetto, su qualsiasi schermo', () => {
  for (const views of [1, 2, 3, 4]) for (const [w, h] of [[1440, 900], [1792, 1120], [3840, 2160]]) { const q = pixelRatio(LEVELS[0], w, h, views, 2); assert.ok(w * h * q * q <= (views > 2 ? 2.41e6 : 4.21e6), `${w}x${h} con ${views}`); }
  assert.equal(pixelRatio(LEVELS[0], 1280, 800, 1, 1), 1); assert.ok(pixelRatio(LEVELS[1], 1792, 1120, 4, 2) < pixelRatio(LEVELS[0], 1792, 1120, 4, 2));
});

test('sensibilità del telefono: meno gradi, più sterzo; valori salvati sempre validi', () => {
  const g = (deg) => ({ x: 9.8 * Math.cos((deg * Math.PI) / 180), y: 9.8 * Math.sin((deg * Math.PI) / 180), z: 0 });
  assert.ok(Math.abs(makeTilt()(g(15), 30) - 0.5) < 0.01); assert.ok(makeTilt()(g(15), 15) > 0.99); assert.ok(Math.abs(makeTilt()(g(15), 60) - 0.25) < 0.01); assert.ok(makeTilt()(g(-15), 30) < 0);
  for (const k of ['lean', 'turn']) { for (const v of [null, '', 'x', undefined]) assert.equal(feel(k, v), FEEL[k].first); assert.equal(feel(k, 999), FEEL[k].max); assert.equal(feel(k, '-4'), FEEL[k].min); }
  assert.equal(feel('lean', '33'), 35);
});
