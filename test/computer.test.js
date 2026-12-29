import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LEVELS, NATURE } from '../src/game/bot.js';
import { CHARS } from '../src/game/characters.js';
import { DT, makeRace, step } from '../src/game/sim.js';
import { makeTrack } from '../src/game/track.js';
import { TRACKS } from '../src/game/tracks.js';
import { makeVoice } from '../src/pad/voce.js';

const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const T = Object.fromEntries(['prato', 'vulcano', 'spiaggia'].map((id) => [id, makeTrack(TRACKS.find((t) => t.id === id))]));
/** Una gara con questi piloti: tempo del primo, eventi per posto. */
function race(chars, { track = 'prato', level = 1, seed = 3, laps = 2 } = {}) {
  const r = makeRace(T[track], chars.map((c) => ({ char: c, name: c, human: false })), { rng: rng(seed), level, laps }), ev = []; let first = null;
  while (!r.over && r.time < 200) { step(r, []); for (const e of r.events.splice(0)) ev.push(e); first ??= r.karts.some((k) => k.done !== null) ? r.time : null; } return { first, ev, r };
}
const avg = (f, n = 8) => { let s = 0; for (let i = 0; i < n; i++) s += f(i * 97 + 5); return s / n; };

test('computer: ogni pilota ha un carattere, quattro per tipo', () => { assert.deepEqual(Object.keys(NATURE).sort(), CHARS.map((c) => c.id).sort()); for (const t of ['furbo', 'grintoso', 'prudente', 'pasticcione']) assert.equal(Object.values(NATURE).filter((x) => x === t).length, 4); });
test('computer: facile è più lento di normale, tosto è più svelto', () => {
  const t = LEVELS.map((_, level) => avg((seed) => race(['volpe', 'orso', 'rana', 'pinguino'], { level, seed }).first)); console.log('tempi', t.map((x) => x.toFixed(1)).join(' / ')); assert.ok(t[0] > t[1] + 2.5, `${t}`); assert.ok(t[2] < t[1] - 1, `${t}`);
});
test('computer: i grintosi danno più sportellate dei prudenti', () => {
  const n = (chars) => avg((seed) => race(chars, { seed }).ev.filter((e) => e.type === 'bump' && e.other !== undefined).length); const by = (t) => Object.keys(NATURE).filter((c) => NATURE[c] === t), hot = n([...by('grintoso'), 'gatto']), calm = n([...by('prudente'), 'gatto']); console.log('sportellate', hot, calm); assert.ok(hot > calm * 1.4, `${hot} ${calm}`);
});
test('computer: i furbi prendono più scorciatoie dei prudenti', () => {
  const n = (chars) => avg((seed) => race(chars, { seed, track: 'vulcano', laps: 3 }).ev.filter((e) => e.type === 'cut').length); const by = (t) => Object.keys(NATURE).filter((c) => NATURE[c] === t), sly = n([...by('furbo'), 'orso']), calm = n([...by('prudente'), 'orso']); console.log('scorciatoie', sly, calm); assert.ok(sly > calm * 1.3, `${sly} ${calm}`);
});
test('computer: con chi è rimasto indietro il facile aspetta, il tosto poco', () => {
  const gap = (level) => { const r = makeRace(T.prato, ['volpe', 'orso', 'rana', 'pinguino'].map((c, i) => ({ char: c, name: c, human: i === 0 })), { rng: rng(9), level, laps: 9 }); for (let i = 0; i < 40 / DT; i++) { step(r, [{ s: 0, g: false, b: false }]); r.events.length = 0; } return Math.max(...r.karts.map((k) => k.dist)); }; const [a, , c] = LEVELS.map((_, i) => gap(i)); assert.ok(a < c * 0.9, `${a} ${c}`);
});
test('telefono: ogni suono previsto esiste e suona', async () => {
  // un audio finto: conta le note che partono davvero, così un nome senza suono si scopre anche se cambia il sintetizzatore
  let notes = 0; const node = () => new Proxy(() => {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : k === 'start' ? () => { notes++; } : k === 'getChannelData' ? () => new Float32Array(8) : node(), set: () => true, apply: () => node() });
  const was = globalThis.AudioContext; let now = 1; globalThis.AudioContext = class { constructor() { return new Proxy({}, { get: (_, k) => k === 'state' ? 'running' : k === 'currentTime' ? now : k === 'sampleRate' ? 100 : node(), set: () => true }); } };
  try { const voice = makeVoice(true); voice.wake(); for (const k of ['hit', 'bump', 'boost', 'ready', 'up', 'use', 'horn', 'n3', 'via', 'star']) { now += 1; notes = 0; assert.equal(voice.play(k), true, k); assert.ok(notes > 0, `${k}: muto`); } assert.equal(voice.play('inventato'), false); } finally { globalThis.AudioContext = was; }
  const { default: S } = await import('../src/contenuti/telefono.json', { with: { type: 'json' } }); for (const l of Object.values(S)) for (const t of l) assert.ok(t.da >= 200 && t.da <= 3000 && t.durata <= 0.4 && t.volume <= 0.35); });
