// Motore audio del Mac (MK-Studio): effetti polifonici in stile Mario Kart, motore kart a 3 strati,
// motori F1/MotoGP con WaveShaper e panning Doppler, superfici dinamiche, UI intelligente e ducking musicale.
import { sounds } from '../contenuti/schermo.js';
import { buildBank } from './mkSounds.js';
import { makeTheme } from './sigla.js';
import { makeStudio } from './synth.js';

const from = (file) => [`/${file}`, ...(import.meta.env?.VITE_PUBLIC_URL ? [`${import.meta.env.VITE_PUBLIC_URL.replace(/\/$/, '')}/${file}`] : [])];
const theme = makeTheme(from('sigla.mp3'));
/** Le piste con una musica loro. In gara sta più bassa della sigla: motori, bombe e avvisi si devono sentire. */
const SONGS = { albero: makeTheme(from('albero.mp3')) }, UNDER = 0.55;

const studio = makeStudio({ phone: false, gain: 0.55 });
const SFX = buildBank(studio);

// Eventuale fallback per chiavi extra in suoni.json non presenti nel banco MK-Studio
for (const [name, list] of Object.entries(sounds)) {
  if (!SFX[name]) {
    SFX[name] = () => list.forEach((t) => {
      if (t.onda === 'fruscio' || t.onda === 'noise') studio.burst(t.durata, { from: Math.max(80, t.da), to: Math.max(80, t.a), vol: t.volume * 0.75, at: t.ritardo ?? 0 });
      else studio.note(t.da, t.durata, { type: t.onda, to: t.a, vol: t.volume, at: t.ritardo ?? 0 });
    });
  }
}

/** Suoni eroici che abbassano brevemente la musica di sottofondo per risaltare. */
const DUCK = { via: 750, ultimogiro: 950, traguardo: 1200, 'traguardo-primo': 1300, 'traguardo-podio': 1000, 'traguardo-fondo': 900, premio: 1100, record: 1000, gol: 1100, zap: 750 };

let engines = [], rubs = null, lastPlay = -1, lastHover = -1;
const lately = {};

export function unlock() {
  studio.wake();
  theme.wake();
  for (const s of Object.values(SONGS)) s.wake();
}

/** Il suono del gioco, da mettere nel video. */
export const tap = () => studio.tap();

/** Volume generale: 0 = muto, 1 = pieno. */
export function setVolume(v) {
  const level = v * 0.55;
  theme.volume(level);
  for (const s of Object.values(SONGS)) s.volume(level * UNDER);
  studio.setVolume(level);
}

/** Suona il primo dei nomi che esiste. */
export const play = (...names) => playAt(1, ...names);

/** Come `play`, ma più piano: 1 = pieno. Lo stesso suono non parte due volte nello stesso istante. */
export function playAt(level, ...names) {
  const n = names.find((x) => SFX[x]), now = performance.now();
  if (!n) return;
  lastPlay = now;
  if (now - (lately[n] ?? -99) < 42) return;
  lately[n] = now;
  if (DUCK[n] && level > 0.6) {
    theme.duck(0.35, DUCK[n]);
    for (const s of Object.values(SONGS)) s.duck(0.3, DUCK[n]);
  }
  studio.setScale(level);
  try { SFX[n](); } finally { studio.setScale(1); }
}

export const hasSound = (name) => name in SFX;

const BACK_RE = /\b(indietro|annulla|chiudi|esci|abbandona|azzera|ricomincia)\b/i;
/** Sceglie il suono UI più adatto a un pulsante se il suo handler non ne ha già suonato uno. */
function buttonCue(btn) {
  const id = btn.id ?? '', txt = (btn.textContent ?? '').trim(), cls = btn.classList;
  if (btn.disabled) return 'errore';
  if (cls.contains('shut') || cls.contains('back') || cls.contains('undo') || /Close$|^back$|^quit$|^reset$|^fresh$/.test(id) || BACK_RE.test(txt)) return 'annulla';
  if (cls.contains('go') || id === 'start') return 'conferma';
  if (btn.closest('.dial')) return 'scelta';
  return 'clic';
}

/** Suoni automatici intelligenti per tutta l'interfaccia: clic, conferma, annulla, errore e hover morbido. */
export function clickAll(root) {
  let since = 0;
  root.addEventListener('pointerdown', (e) => {
    const b = e.target.closest?.('button:disabled');
    if (b) { unlock(); play('errore'); }
  }, true);
  root.addEventListener('click', () => { since = performance.now(); }, true);
  root.addEventListener('click', (e) => {
    const b = e.target.closest?.('button');
    if (b && lastPlay < since) { unlock(); play(buttonCue(b)); }
  });
  root.addEventListener('pointerover', (e) => {
    const b = e.target.closest?.('button:not(:disabled)');
    if (!b || b.contains(e.relatedTarget)) return;
    const now = performance.now();
    if (now - lastHover < 65) return;
    lastHover = now;
    play('hover');
  });
  root.addEventListener('ff-rev', () => { unlock(); play('logo'); });
}

/** La sigla d'apertura: accesa nella schermata iniziale, spenta quando si parte. */
export const opening = (on) => (on ? theme.on() : theme.off());
/** La musica di una pista, dal via all'arrivo; senza nome, o su una pista che non ne ha, silenzio. */
export const song = (id) => { for (const [k, s] of Object.entries(SONGS)) if (k === id) s.on(); else s.off(); };
export const hasSong = (id) => id in SONGS;

/**
 * Motore kart a 3 strati per ogni giocatore:
 * 1) corpo 2-tempi con filtro passa-basso dinamico sui giri
 * 2) sub-armonica calda di scarico
 * 3) leggera armonica alta in accelerazione/turbo
 */
export function engine(speeds) {
  if (!studio.ready()) return;
  const ctx = studio.ctx;
  while (engines.length < speeds.length) {
    const body = ctx.createOscillator(), sub = ctx.createOscillator(), top = ctx.createOscillator();
    const flt = ctx.createBiquadFilter(), g = ctx.createGain(), subG = ctx.createGain(), topG = ctx.createGain();
    body.type = 'sawtooth'; sub.type = 'triangle'; top.type = 'triangle';
    flt.type = 'lowpass'; flt.frequency.value = 340; flt.Q.value = 1.6;
    subG.gain.value = 0.55; topG.gain.value = 0; g.gain.value = 0;
    body.connect(flt); sub.connect(subG).connect(flt); top.connect(topG).connect(flt);
    flt.connect(g).connect(studio.dry);
    body.start(); sub.start(); top.start();
    engines.push({ body, sub, top, flt, g, topG });
  }
  const now = ctx.currentTime, norm = Math.sqrt(Math.max(1, speeds.length));
  engines.forEach((e, i) => {
    const v = speeds[i];
    if (v === undefined) {
      e.g.gain.setTargetAtTime(0, now, 0.1);
      return;
    }
    const spd = Math.abs(v), k = Math.min(1.4, spd / 43);
    const gear = k > 0.62 ? 0.88 + (k - 0.62) * 0.68 : 0.65 + k * 0.68;
    const freq = 52 + gear * 112 + i * 2.5;
    e.g.gain.setTargetAtTime((0.036 + k * 0.022) / norm, now, 0.09);
    e.body.frequency.setTargetAtTime(freq, now, 0.055);
    e.sub.frequency.setTargetAtTime(freq * 0.5, now, 0.055);
    e.top.frequency.setTargetAtTime(freq * 2.01, now, 0.055);
    e.topG.gain.setTargetAtTime(Math.max(0, (k - 0.55) * 0.32), now, 0.08);
    e.flt.frequency.setTargetAtTime(270 + k * 760, now, 0.07);
  });
}

/**
 * Motori da monoposto e moto (motore.js): onde stratificate con WaveShaper, filtro dinamico sul gas,
 * panning stereo Doppler e sibilo del boost elettrico.
 */
const box = new Map(), spare = []; let curve = null;
function makeMotorVoice() {
  const ctx = studio.ctx, t = ctx.currentTime, mix = ctx.createGain(), bite = ctx.createWaveShaper(), f = ctx.createBiquadFilter(), g = ctx.createGain(), pan = ctx.createStereoPanner(), whine = ctx.createOscillator(), wg = ctx.createGain();
  curve ??= Float32Array.from({ length: 257 }, (_, i) => Math.tanh((i / 128 - 1) * 2.4));
  const oscs = [[1, 'sawtooth', 0.5], [1.502, 'sawtooth', 0.24], [0.5, 'triangle', 0.26], [3.01, 'sawtooth', 0.12]].map(([k, type, vol]) => { const o = ctx.createOscillator(), v = ctx.createGain(); o.type = type; v.gain.value = vol; o.connect(v).connect(mix); o.start(t); return { o, k }; });
  bite.curve = curve; f.type = 'lowpass'; f.Q.value = 1.6; g.gain.value = wg.gain.value = 0; whine.type = 'triangle'; whine.start(t);
  mix.connect(bite).connect(f).connect(g).connect(pan); whine.connect(wg).connect(pan); pan.connect(studio.dry);
  return { oscs, f, g, pan, whine, wg };
}
const VI = [1, 0.5, 0.752, 2.51];
export function motori({ voci = [], colpi = [] } = {}) {
  if (!studio.ready() || (!voci.length && !box.size)) return;
  const t = studio.ctx.currentTime, here = new Set(voci.map((v) => v.id));
  for (const [id, e] of box) if (!here.has(id)) { e.g.gain.setTargetAtTime(0, t, 0.06); e.wg.gain.setTargetAtTime(0, t, 0.06); box.delete(id); spare.push(e); }
  for (const { id, f, vol, gas, pan, fischio, moto } of voci) {
    let e = box.get(id); if (!e) box.set(id, (e = spare.shift() ?? makeMotorVoice()));
    for (const [i, { o, k }] of e.oscs.entries()) o.frequency.setTargetAtTime(f * (moto ? VI[i] : k), t, 0.028);
    e.f.frequency.setTargetAtTime(420 + f * (2 + 8 * gas), t, 0.05); e.g.gain.setTargetAtTime(vol * (0.036 + 0.05 * gas), t, 0.05); e.pan.pan.setTargetAtTime(pan, t, 0.05);
    e.whine.frequency.setTargetAtTime(1150 + f * 7, t, 0.12); e.wg.gain.setTargetAtTime(fischio * vol * 0.017, t, fischio ? 0.09 : 0.16);
  }
  for (const c of colpi) playAt(c.vol, c.su ? 'marciasu' : 'marciagiu');
}

/** Suoni continui: gomme che stridono, freni, erba, aria, pioggia e terreni. Livelli da 0 a 1; senza argomenti tacciono. */
const RUBS = {
  gomme: ['bandpass', 1320, 4.2, 0.14], freni: ['bandpass', 2150, 5.5, 0.12], erba: ['lowpass', 380, 0.9, 0.2], aria: ['bandpass', 760, 0.9, 0.11], pioggia: ['highpass', 2600, 0.4, 0.05],
  terra: ['lowpass', 520, 0.6, 0.12], legno: ['bandpass', 210, 1.8, 0.34], pietra: ['bandpass', 980, 1.1, 0.09], corteccia: ['bandpass', 330, 1.4, 0.24], foglie: ['bandpass', 3400, 0.8, 0.1], funghi: ['lowpass', 230, 0.8, 0.16],
  sabbia: ['bandpass', 1750, 0.6, 0.1], marmo: ['bandpass', 1240, 2.2, 0.08], roccia: ['bandpass', 640, 0.9, 0.12], corallo: ['bandpass', 1450, 1.3, 0.11], osso: ['bandpass', 420, 2.6, 0.22], basalto: ['bandpass', 560, 1.6, 0.14], cristallo: ['bandpass', 2700, 3.4, 0.1], muschio: ['lowpass', 260, 0.7, 0.17], prato: ['lowpass', 420, 0.7, 0.14], ferro: ['bandpass', 880, 4.5, 0.2], fondale: ['lowpass', 150, 1.1, 0.5],
};
export function rub(levels = {}) {
  if (!studio.ready()) return;
  const ctx = studio.ctx;
  if (!rubs) {
    const o = ctx.createBufferSource(); o.buffer = studio.noise; o.loop = true; rubs = {};
    for (const [name, [type, freq, q]] of Object.entries(RUBS)) {
      const f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
      o.connect(f).connect(g).connect(studio.dry);
      rubs[name] = { f, g };
    }
    o.start();
  }
  const now = ctx.currentTime;
  for (const [name, { f, g }] of Object.entries(rubs)) {
    const v = levels[name] ?? 0;
    g.gain.setTargetAtTime(v * RUBS[name][3], now, 0.05);
    f.frequency.setTargetAtTime(RUBS[name][1] * (0.78 + 0.48 * v), now, 0.07);
  }
}
