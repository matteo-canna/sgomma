// Suoni e musica sintetizzati: niente file da scaricare.
import { sounds } from '../contenuti/schermo.js';
import { makePlayer } from './music.js';

let ear = null, ctx, master, engines = [], noise, volume = 0.5;
export function unlock() {
  if (!ctx) { ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = volume; master.connect(ctx.destination); }
  if (ctx.state === 'suspended') ctx.resume();
}
function tone(freq, len, { type = 'square', to = freq, vol = 0.16, at = 0 } = {}) {
  if (ctx?.state !== 'running') return;
  const t = ctx.currentTime + at, g = ctx.createGain(), hiss = type === 'noise', o = hiss ? ctx.createBufferSource() : ctx.createOscillator();
  if (hiss) o.buffer = noiseBuffer(); else { o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len); }
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(master); o.start(t); o.stop(t + len);
}
function noiseBuffer() {
  if (!noise) { noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  return noise;
}
/** Il suono del gioco, da mettere nel video. */
export function tap() { if (ctx?.state !== 'running') return null; ear ??= ctx.createMediaStreamDestination(); master.connect(ear); return ear.stream.clone(); }
/** Volume generale: 0 = muto, 1 = pieno. */
export function setVolume(v) { volume = v * 0.5; if (master) master.gain.setTargetAtTime(volume, ctx.currentTime, 0.03); }

const SFX = {
  count: () => tone(330, 0.22), go: () => tone(660, 0.6),
  pickup: () => [660, 880, 1175].forEach((f, i) => tone(f, 0.09, { at: i * 0.06, vol: 0.1 })),
  boost: () => tone(180, 0.5, { type: 'sawtooth', to: 900, vol: 0.12 }),
  use: () => tone(520, 0.16, { to: 260, vol: 0.12 }),
  tow: () => tone(1, 0.55, { type: 'noise', vol: 0.07 }),
  hit: () => tone(700, 0.7, { type: 'sawtooth', to: 90 }), boom: () => tone(120, 0.4, { type: 'sawtooth', to: 35, vol: 0.3 }),
  bump: () => tone(110, 0.1, { type: 'triangle', to: 60, vol: 0.3 }),
  land: () => { tone(90, 0.16, { type: 'triangle', to: 50, vol: 0.35 }); tone(300, 0.35, { type: 'sawtooth', to: 800, vol: 0.09, at: 0.05 }); },
  zap: () => { tone(1500, 0.5, { type: 'sawtooth', to: 60, vol: 0.2 }); tone(90, 0.7, { to: 40, vol: 0.2, at: 0.08 }); },
  shrink: () => tone(900, 0.5, { to: 180, vol: 0.12 }), paint: () => tone(260, 0.25, { type: 'triangle', to: 90, vol: 0.3 }),
  dizzy: () => [500, 380, 500, 380].forEach((f, i) => tone(f, 0.12, { at: i * 0.11, to: f * 1.3, vol: 0.1 })),
  block: () => [1200, 1600].forEach((f, i) => tone(f, 0.14, { type: 'sine', at: i * 0.05, vol: 0.25 })),
  spinta: () => [392, 523, 784].forEach((f, i) => tone(f, 0.16, { type: 'triangle', at: i * 0.06, to: f * 1.2, vol: 0.2 })),
  avviso: () => [0, 0.14].forEach((at) => tone(1320, 0.09, { at, vol: 0.09 })),
  lap: () => [784, 1047].forEach((f, i) => tone(f, 0.15, { at: i * 0.12, vol: 0.12 })),
  finish: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.26, { at: i * 0.13 })),
};
for (const [name, list] of Object.entries(sounds)) SFX[name] = () => list.forEach((t) => tone(t.da, t.durata, { type: t.onda, to: t.a, vol: t.volume, at: t.ritardo ?? 0 }));
/** Clacson: due note, diverse per ogni posto al tavolo. */
[[330, 415], [220, 277], [523, 392], [440, 659]].forEach((two, i) => { SFX[`clacson${i}`] = () => two.forEach((f) => { tone(f, 0.28, { type: 'square', vol: 0.09 }); }); });
/** Suona il primo dei nomi che esiste. */
export const play = (...names) => { const n = names.find((x) => SFX[x]); if (n) SFX[n](); };

const player = makePlayer(tone, () => (ctx?.state === 'running' ? ctx.currentTime : null));
export const music = player.set, hurry = player.hurry, musicTick = player.tick;

/** Motori di chi gioca, molto bassi per non stancare. */
export function engine(speeds) {
  if (ctx?.state !== 'running') return;
  while (engines.length < speeds.length) {
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0; o.connect(f).connect(g).connect(master); o.start(); engines.push({ o, g });
  }
  engines.forEach((e, i) => {
    const v = speeds[i];
    e.g.gain.setTargetAtTime(v === undefined ? 0 : 0.05 / Math.sqrt(speeds.length), ctx.currentTime, 0.1);
    if (v !== undefined) e.o.frequency.setTargetAtTime(48 + Math.abs(v) * 3.4 + i * 3, ctx.currentTime, 0.06);
  });
}
