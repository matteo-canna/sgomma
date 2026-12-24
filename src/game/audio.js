// Suoni sintetizzati: niente file da scaricare.
let ctx, master, engines = [];
export function unlock() {
  if (!ctx) { ctx = new AudioContext(); master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination); }
  if (ctx.state === 'suspended') ctx.resume();
}
function tone(freq, len, { type = 'square', to = freq, vol = 0.16, at = 0 } = {}) {
  if (ctx?.state !== 'running') return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(master); o.start(t); o.stop(t + len);
}
const SFX = {
  count: () => tone(330, 0.22), go: () => tone(660, 0.6),
  pickup: () => [660, 880, 1175].forEach((f, i) => tone(f, 0.09, { at: i * 0.06, vol: 0.1 })),
  boost: () => tone(180, 0.5, { type: 'sawtooth', to: 900, vol: 0.12 }),
  use: () => tone(520, 0.16, { to: 260, vol: 0.12 }),
  hit: () => tone(700, 0.7, { type: 'sawtooth', to: 90 }), boom: () => tone(120, 0.4, { type: 'sawtooth', to: 35, vol: 0.3 }),
  bump: () => tone(110, 0.1, { type: 'triangle', to: 60, vol: 0.3 }),
  land: () => { tone(90, 0.16, { type: 'triangle', to: 50, vol: 0.35 }); tone(300, 0.35, { type: 'sawtooth', to: 800, vol: 0.09, at: 0.05 }); },
  zap: () => { tone(1500, 0.5, { type: 'sawtooth', to: 60, vol: 0.2 }); tone(90, 0.7, { to: 40, vol: 0.2, at: 0.08 }); },
  shrink: () => tone(900, 0.5, { to: 180, vol: 0.12 }), paint: () => tone(260, 0.25, { type: 'triangle', to: 90, vol: 0.3 }),
  dizzy: () => [500, 380, 500, 380].forEach((f, i) => tone(f, 0.12, { at: i * 0.11, to: f * 1.3, vol: 0.1 })),
  block: () => [1200, 1600].forEach((f, i) => tone(f, 0.14, { type: 'sine', at: i * 0.05, vol: 0.25 })),
  lap: () => [784, 1047].forEach((f, i) => tone(f, 0.15, { at: i * 0.12, vol: 0.12 })),
  finish: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.26, { at: i * 0.13 })),
};
export const play = (name) => SFX[name]?.();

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
