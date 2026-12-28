// Suoni sintetizzati, più due musiche: la sigla d'apertura e quella delle piste che ne hanno una.
import { sounds } from '../contenuti/schermo.js';
import { makeTheme } from './sigla.js';

const from = (file) => [`/${file}`, ...(import.meta.env?.VITE_PUBLIC_URL ? [`${import.meta.env.VITE_PUBLIC_URL.replace(/\/$/, '')}/${file}`] : [])], theme = makeTheme(from('sigla.mp3'));
/** Le piste con una musica loro. In gara sta più bassa della sigla: motori, bombe e avvisi si devono sentire. */
const SONGS = { albero: makeTheme(from('albero.mp3')) }, UNDER = 0.55;
let ear = null, ctx, master, engines = [], noise, volume = 0.5, loud = 1, rubs = null, lastPlay = -1;
const lately = {};
export function unlock() {
  if (!ctx) { ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = volume; 
    // Con tanti suoni insieme il limitatore evita che l'audio gracchi.
    const guard = ctx.createDynamicsCompressor(); guard.threshold.value = -8; guard.ratio.value = 12; guard.attack.value = 0.002; guard.release.value = 0.15; master.connect(guard).connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  theme.wake(); for (const s of Object.values(SONGS)) s.wake();
}
function tone(freq, len, { type = 'square', to = freq, vol = 0.16, at = 0 } = {}) {
  if (ctx?.state !== 'running') return;
  const t = ctx.currentTime + at, g = ctx.createGain(), soft = type === 'fruscio', hiss = soft || type === 'noise', o = hiss ? ctx.createBufferSource() : ctx.createOscillator();
  if (hiss) o.buffer = noiseBuffer(); else { o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len); }
  vol *= loud; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  if (soft) { // fruscio: rumore filtrato che sale o scende da `freq` a `to`, per vento, gomme e scoppi
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + len); o.connect(f).connect(g); o.loop = true;
  } else o.connect(g);
  g.connect(master); o.start(t, soft ? Math.random() * 2 : 0); o.stop(t + len);
}
function noiseBuffer() {
  if (!noise) { noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  return noise;
}
/** Il suono del gioco, da mettere nel video. */
export function tap() { if (ctx?.state !== 'running') return null; ear ??= ctx.createMediaStreamDestination(); master.connect(ear); return ear.stream.clone(); }
/** Volume generale: 0 = muto, 1 = pieno. */
export function setVolume(v) { volume = v * 0.5; theme.volume(volume); for (const s of Object.values(SONGS)) s.volume(volume * UNDER); if (master) master.gain.setTargetAtTime(volume, ctx.currentTime, 0.03); }

const SFX = {
  count: () => tone(330, 0.22), go: () => tone(660, 0.6),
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
export const play = (...names) => playAt(1, ...names);
/** Come `play`, ma più piano: 1 = pieno. Lo stesso suono non parte due volte nello stesso istante. */
export function playAt(level, ...names) {
  const n = names.find((x) => SFX[x]), now = performance.now(); if (!n) return;
  lastPlay = now; if (now - (lately[n] ?? -99) < 45) return; lately[n] = now;
  loud = level; try { SFX[n](); } finally { loud = 1; }
}
export const hasSound = (name) => name in SFX;
/** Ogni pulsante fa almeno un clic, se toccandolo non è già partito un suono suo. */
export function clickAll(root) {
  let since = 0; root.addEventListener('click', () => { since = performance.now(); }, true);
  root.addEventListener('click', (e) => { if (e.target.closest?.('button') && lastPlay < since) play('clic'); });
}

/** La sigla d'apertura: accesa nella schermata iniziale, spenta quando si parte. */
export const opening = (on) => (on ? theme.on() : theme.off());
/** La musica di una pista, dal via all'arrivo; senza nome, o su una pista che non ne ha, silenzio. */
export const song = (id) => { for (const [k, s] of Object.entries(SONGS)) if (k === id) s.on(); else s.off(); };
export const hasSong = (id) => id in SONGS;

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

/** Suoni continui: gomme che stridono, freni, erba, aria. Livelli da 0 a 1; senza argomenti tacciono. */
const RUBS = { gomme: ['bandpass', 1500, 5, 0.16], freni: ['bandpass', 2300, 7, 0.14], erba: ['lowpass', 420, 0.7, 0.22], aria: ['bandpass', 700, 0.8, 0.1], pioggia: ['highpass', 2600, 0.4, 0.05] };
export function rub(levels = {}) {
  if (ctx?.state !== 'running') return;
  if (!rubs) {
    const o = ctx.createBufferSource(); o.buffer = noiseBuffer(); o.loop = true; rubs = {};
    for (const [name, [type, freq, q]] of Object.entries(RUBS)) { const f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; o.connect(f).connect(g).connect(master); rubs[name] = { f, g }; }
    o.start();
  }
  for (const [name, { f, g }] of Object.entries(rubs)) { const v = levels[name] ?? 0; g.gain.setTargetAtTime(v * RUBS[name][3], ctx.currentTime, 0.05); f.frequency.setTargetAtTime(RUBS[name][1] * (0.75 + 0.5 * v), ctx.currentTime, 0.08); }
}
