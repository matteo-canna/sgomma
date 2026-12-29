// Il pianeta Formula: qui conta solo come si guida. Niente scatole, rampe, strisce turbo e spinte da derapata; al loro posto il boost elettrico
// (cinque secondi da spendere a pezzi, che tornano in curva) e il cronometro, tre settori per giro. La simulazione chiama questi pezzi quando `track.pure`.
import { frenato, inDuello } from './weekend.js';

/** Boost elettrico: secondi a batteria piena, velocità in più, prontezza, quanto si ricarica in un giro, sotto quanta carica non riparte dopo averla finita. */
export const ERS = { full: 5, push: 1.27, rate: 3.4, lap: 7.5, least: 0.25 };
/** Quando una curva conta come curva: sotto `from` è un rettilineo, da `to` in su ricarica al massimo. */
const BEND = { from: 0.0035, to: 0.013 };
/** Il cruscotto: da metri al secondo ai numeri che si leggono in tv. Marcia da 1 a 8, `rev` = quante luci del cambio (0-1). */
const GEARS = [0, 68, 108, 146, 182, 216, 250, 284, 340];
export function dash(v) { const kmh = Math.round(Math.abs(v) * 4.4); let g = 1; while (g < 8 && kmh >= GEARS[g]) g++; return { kmh, gear: kmh < 3 ? 'N' : g, rev: kmh < 3 ? 0 : clamp(0.28 + 0.72 * (kmh - GEARS[g - 1]) / (GEARS[g] - GEARS[g - 1]), 0, 1) }; }
/** Le cinque luci del via: quante sono accese a `t` secondi dalla partenza (negativi prima). Allo spegnimento si va. */
export const lamps = (t) => (t >= 0 ? 0 : clamp(Math.floor((t + 3.5) / 0.62) + 1, 0, 5));
export const SECTORS = 3;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Quanto ricarica ogni metro di pista (0-1), quanto manca alla prossima curva vera, dove finiscono i settori. Si calcola una volta sola per pista. */
const known = new WeakMap();
export function study(track) {
  if (known.has(track)) return known.get(track);
  const { N, step, curv, length } = track, bend = new Float32Array(N), run = new Float32Array(N), W = Math.round(6 / step);
  let sum = 0; for (let i = -W; i <= W; i++) sum += Math.abs(curv[(i + N) % N]);
  for (let i = 0; i < N; i++) { bend[i] = clamp((sum / (2 * W + 1) - BEND.from) / (BEND.to - BEND.from), 0, 1); sum += Math.abs(curv[(i + W + 1) % N]) - Math.abs(curv[(i - W + N) % N]); }
  let left = 0; for (let k = 2 * N - 1; k >= 0; k--) { const i = k % N; left = bend[i] > 0.45 ? 0 : left + step; run[i] = left; }
  const flow = bend.reduce((a, b) => a + b, 0) * step;
  // Un settore finisce dove la strada è dritta: si parte da un terzo e da due terzi di giro e ci si sposta di poco.
  const line = (f) => { let best = f * length, score = Infinity; for (let q = -0.07; q <= 0.07; q += 0.002) { const d = (f + q) * length; let m = 0; for (let a = -8; a <= 8; a += 2) m = Math.max(m, bend[Math.round((d + a) / step) % N]); const s = m * 10 + Math.abs(q) * 20; if (s < score) { score = s; best = d; } } return best; };
  const out = { bend, run, gain: ERS.lap / Math.max(60, flow), lines: [line(1 / 3), line(2 / 3), length] };
  known.set(track, out); return out;
}

/** Prepara una gara di sola guida. */
export function setupPure(race) {
  race.best = { lap: null, sec: Array(SECTORS).fill(null) };
  for (const k of race.karts) { k.ers = ERS.full; k.tm = { from: 0, mark: 0, n: 0, dirty: false, tones: Array(SECTORS).fill(null), was: null, last: null, best: { lap: null, sec: Array(SECTORS).fill(null) }, pb: null }; }
}
/** Batteria di `k` per un passo. `want`: tiene premuto il tasto. Finita la carica bisogna lasciare il tasto e averne rimessa un poco. */
export function charge(race, k, want, dt) {
  if (!want) k.empty = false;
  const s = study(race.track), can = race.time >= 0 && k.done === null && k.spin <= 0 && !k.off && !k.box && !race.sicura && k.v > 2 && !frenato(race, k), on = want && can && !k.empty && k.ers > (k.elec ? 0 : ERS.least);
  if (on && !k.elec) race.events.push({ type: 'elec', slot: k.slot }); else if (!on && k.elec) race.events.push({ type: 'elecoff', slot: k.slot, empty: k.ers <= 0 });
  k.elec = on; k.refill = 0;
  if (on) { k.ers = Math.max(0, k.ers - dt); if (!k.ers) { k.empty = true; k.elec = false; race.events.push({ type: 'elecoff', slot: k.slot, empty: true }); } return; }
  if (can) { const f = inDuello(race, k, dt); if (f && k.ers < ERS.full) k.ers = Math.min(ERS.full, k.ers + f); } else k.duello = false; // chi sta incollato a un rivale ricarica un po' anche in rettilineo
  // Si ricarica a metro di curva fatto sull'asfalto: chi va piano non ci guadagna, chi finisce sull'erba o sul muro perde quei metri.
  if (can && k.bounced <= 0 && k.ers < ERS.full) { const f = s.bend[k.idx] * Math.max(0, k.v) * dt; if (f > 0) { k.refill = s.bend[k.idx]; k.ers = Math.min(ERS.full, k.ers + f * s.gain); if (k.ers === ERS.full) race.events.push({ type: 'elecfull', slot: k.slot }); } }
}
/** Il computer spende la batteria nei rettilinei, prima se ha qualcuno a tiro o alle spalle. I più bravi non la sprecano a fine rettilineo. */
export function wantsBoost(race, k, near) {
  const { run } = study(race.track), left = run[k.idx], sharp = race.lv.wit ?? 0.5;
  if (k.elec) return left > 14 + 26 * sharp && k.ers > 0.02;
  return left > (near ? 55 : 80 + 40 * sharp) && k.ers > (near ? 0.7 : 1.6 - 0.5 * sharp) && race.time > 0.3 + k.slot * 0.05;
}

/** Il tempo migliore di sempre di chi guida, prima di questa gara: { lap, sec }. */
export const knowBest = (k, pb) => { if (k.tm) k.tm.pb = pb ? { lap: pb.lap ?? null, sec: [...(pb.sec ?? [])].concat(Array(SECTORS).fill(null)).slice(0, SECTORS) } : null; };
const segna = (k, what) => { k.stat[what] = (k.stat[what] ?? 0) + 1; };
const least = (a, b) => (a === null || a === undefined ? b ?? null : b === null || b === undefined ? a : Math.min(a, b));
/** Il migliore di `k`: di sempre e di questa gara. `j` = settore, o niente per il giro. */
export const mineBest = (k, j) => (j === undefined ? least(k.tm.pb?.lap, k.tm.best.lap) : least(k.tm.pb?.sec[j], k.tm.best.sec[j]));
/**
 * Cronometro: chiamato a ogni passo dopo che `k` si è mosso; `was` = dov'era. Il momento del passaggio si calcola fra un passo e l'altro.
 * viola = il migliore di tutti in questa gara, verde = il migliore di chi guida (di sempre), giallo = nessuno dei due.
 */
export function clockKart(race, k, was, dt) {
  const tm = k.tm, { lines } = study(race.track), L = race.track.length; if (k.done !== null || race.time < 0) return null;
  if (race.quali && !tm.on) { if (k.dist < 0) return null; tm.on = true; tm.from = tm.mark = race.time - dt * clamp(k.dist / Math.max(1e-6, k.dist - was), 0, 1); } // in qualifica il tempo parte sul traguardo
  if (k.human && k.auto) tm.dirty = true; // guida il computer al posto suo: non è un suo record
  let end = null;
  while (tm.n < race.laps * SECTORS) {
    const j = tm.n % SECTORS, lap = Math.floor(tm.n / SECTORS), at = lap * L + lines[j]; if (k.dist < at) break;
    const now = race.time - dt * clamp((k.dist - at) / Math.max(1e-6, k.dist - was), 0, 1);
    const rate = (t, mine, all) => { const record = !tm.dirty && (mine === null || t < mine), top = !all || t < all.t; return { t, tone: top ? 'viola' : record ? 'verde' : 'giallo', top, first: !all, record: record && mine !== null, delta: mine === null ? (all ? t - all.t : null) : t - mine }; };
    const sec = rate(now - tm.mark, mineBest(k, j), race.best.sec[j]); if (j === 0) { tm.was = tm.tones; tm.tones = Array(SECTORS).fill(null); }
    tm.tones[j] = sec.tone; if (sec.top) race.best.sec[j] = { t: sec.t, slot: k.slot }; if (!tm.dirty) tm.best.sec[j] = least(tm.best.sec[j], sec.t);
    if (sec.top && !sec.first) segna(k, 'viola'); (k.somme ??= [0, 0, 0])[j] += sec.t;
    tm.mark = now; tm.n++; race.events.push({ type: 'sector', slot: k.slot, j, lap: lap + 1, ...sec });
    if (j === SECTORS - 1) {
      const full = rate(now - tm.from, mineBest(k), race.best.lap); if (full.top) race.best.lap = { t: full.t, slot: k.slot, lap: lap + 1 }; if (!tm.dirty) tm.best.lap = least(tm.best.lap, full.t);
      tm.last = full.t; tm.from = now; race.events.push({ type: 'laptime', slot: k.slot, lap: lap + 1, dirty: tm.dirty, ...full }); if (!k.sporco && !tm.dirty && !race.quali) segna(k, 'pulito'); k.sporco = false; tm.dirty = false; end = now; (race.storia[lap] ??= []).push(k.slot); // in che ordine è passato il gruppo a ogni giro
    }
  }
  return end;
}
