// La safety car del pianeta Formula: dopo un incidente grosso entra davanti a tutti, il gruppo si ricompatta in fila e poi si riparte.
// Nessuno guida al posto di nessuno: qui si decide solo quanto si può andare forte, uno per uno, così in fila non ci si può sorpassare.
import { raceLine } from './linea.js';

/**
 * `speed` m/s della macchina; `first` e `step`: metri fra lei e il primo, e fra uno e l'altro; `least` e `most`: secondi in pista; `warn`: secondi di preavviso prima della ripartenza;
 * `from`: secondi dal via prima dei quali non esce; `left`: giri che devono restare a chi è primo; `botto`: quanta botta serve in `window` secondi; `luck`: in quante gare su una può uscire; `spread`: metri fra il primo e l'ultimo sotto i quali non serve.
 */
export const SICURA = { speed: 25, first: 15, step: 9.5, least: 8, most: 18, warn: 3, from: 30, left: 1.2, botto: 1.5, window: 3, luck: 0.5, rest: 20, ahead: 90, spread: 90 };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), giro = (L, d) => ((d % L) + L) % L;

/** Quante volte può uscire: una nelle gare corte, due in quelle lunghe. */
const volte = (race) => (race.laps >= 6 ? 2 : 1);
const primo = (race) => race.karts.filter((k) => k.done === null).reduce((a, b) => (!a || b.dist > a.dist ? b : a), null);
/** Può uscire adesso? Mai in qualifica, in partenza, a gara quasi finita o quando qualcuno è già arrivato. */
export function possibile(race) {
  if (race.senzaSicura || race.quali || race.laps < 3 || race.laps > 1e3 || race.sicura || (race.uscite ?? 0) >= volte(race) || race.time < SICURA.from || race.karts.length < 3 || race.karts.some((k) => k.done !== null)) return false;
  if ((race.destino ??= race.rng()) > SICURA.luck) return false; // si decide una volta sola: metà delle gare corre via liscia, qualunque cosa succeda
  const p = primo(race); return !!p && p.dist - Math.min(...race.karts.map((k) => k.dist)) > SICURA.spread && race.laps * race.track.length - p.dist > SICURA.left * race.track.length;
}
/** Una botta di `k`: `force` 0-1. Più botte vicine nel tempo fanno un incidente. */
export function botta(race, k, force) {
  if (!possibile(race) || force < 0.5) return; const t = race.time, b = race.botte ??= { sum: 0, at: -9, until: 0 }; if (t < b.until) return;
  b.sum = (t - b.at > SICURA.window ? 0 : b.sum) + force; b.at = t; if (b.sum < SICURA.botto) return;
  b.sum = 0; b.until = t + SICURA.rest; esci(race, k);
}
/** Fa entrare la safety car. */
export function esci(race, k = null) {
  const p = primo(race), { track } = race; race.uscite = (race.uscite ?? 0) + 1;
  race.sicura = { fase: 'fuori', t: 0, dist: p.dist + SICURA.ahead, lat: track.box * (track.half + 1.5), v: SICURA.speed, x: 0, z: 0, h: 0, ox: 0, oz: 0, oh: 0 }; metti(race); Object.assign(race.sicura, { ox: race.sicura.x, oz: race.sicura.z, oh: race.sicura.h });
  race.sicura.ordine = race.karts.filter((k) => k.done === null && !k.box).sort((a, b) => dietro(race, a) - dietro(race, b)).map((k) => k.slot);
  (race.gialle ??= []).push({ da: p.lap, a: p.lap }); race.events.push({ type: 'sicura', slot: k?.slot ?? p.slot });
}
function metti(race) { const s = race.sicura, p = race.track.at(s.dist, s.lat); Object.assign(s, { ox: s.x, oz: s.z, oh: s.h, x: p.x, z: p.z, h: p.h }); }
/** Metri fra `k` e la safety car che ha davanti; negativi per chi l'ha appena superata e deve ridarle strada. */
const dietro = (race, k) => { const L = race.track.length, g = giro(L, race.sicura.dist - k.dist); return g > L - 80 ? g - L : g; };
/** La fila dietro la safety car, nell'ordine in cui si era quando è uscita: niente sorpassi. Chi è ai box non c'è, e rientra dove capita. */
function fila(race) {
  const s = race.sicura, vivi = race.karts.filter((k) => k.done === null && !k.box); s.ordine = s.ordine.filter((i) => vivi.some((k) => k.slot === i));
  for (const k of vivi) if (!s.ordine.includes(k.slot)) { const at = s.ordine.findIndex((i) => dietro(race, race.karts[i]) > dietro(race, k)); s.ordine.splice(at < 0 ? s.ordine.length : at, 0, k.slot); }
  return s.ordine.map((i) => race.karts[i]);
}

/** A ogni passo, prima che i kart si muovano. */
export function sicuraTick(race, dt) {
  const s = race.sicura; if (!s) return; const { track } = race; s.t += dt; s.fila = fila(race); const L = track.length, back = s.fase === 'rientra';
  // Si allarga in curva come tutti, e per tornare ai box si sposta di lato e se ne va.
  const lat = back ? track.box * (track.half + 1.5) : raceLine(track).at(s.dist) * 0.6; s.lat += clamp(lat - s.lat, -7 * dt, 7 * dt); s.v += ((back ? 62 : SICURA.speed) - s.v) * Math.min(1, dt * 1.6); s.dist += s.v * dt; metti(race);
  race.gialle.at(-1).a = primo(race)?.lap ?? race.laps;
  if (s.fase === 'fuori') {
    const vicini = s.fila.filter((k) => dietro(race, k) < L / 2), compatti = vicini.every((k, i) => dietro(race, k) < posto(i) + 14);
    if (s.t > SICURA.most || (s.t > SICURA.least && compatti)) { s.fase = 'rientra'; s.t = 0; race.events.push({ type: 'sicurafine', slot: s.fila[0]?.slot ?? 0 }); }
  } else if (s.t > SICURA.warn) { const via = s.fila[0]?.slot ?? 0; race.sicura = null; for (const k of race.karts) if (k.done === null) { k.ers = Math.max(k.ers, 2.5); k.empty = false; } race.events.push({ type: 'verde', slot: via }); }
}
const posto = (i) => SICURA.first + i * SICURA.step;
/** La velocità massima di `k` adesso, o null se è libero. In fila si tiene la distanza; chi è lontano può recuperare. */
export function tetto(race, k) {
  const s = race.sicura; if (!s || k.done !== null || k.box) return null; const i = (s.fila ??= fila(race)).filter((o) => dietro(race, o) < race.track.length / 2).indexOf(k), g = dietro(race, k); if (i < 0) return null; // chi è doppiato e le sta davanti corre libero finché non la raggiunge
  const v = s.fase === 'rientra' ? SICURA.speed : s.v, over = g - posto(i); // quando la safety car se ne va, la fila resta al passo di prima
  return over > 60 ? null : clamp(v + over * 0.55, 12, 99);
}
