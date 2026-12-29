// Il pianeta Moto: le stesse gare della Formula, ma su due ruote. Qui sta tutto ciò che cambia: ci si piega, in curva si passa solo fino a una certa velocità
// e quindi si frena davvero, si cade e ci si rialza. Niente box né safety car: le gomme si scelgono al via e devono durare. La simulazione chiama questi pezzi quando `track.moto`.
import { raceLine } from './linea.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/**
 * `tiene`: spinta di lato che le gomme reggono (m/s²): in una curva di raggio R si passa a √(tiene·R). `freno`: frenata a moto dritta. `assistita`: quanto della frenata e della tenuta usa l'aiuto.
 * `piega`: quanto in fretta ci si piega (da dritti a tutta piega in 1/piega secondi); `giro`: quanto si gira da fermi; `gas`: prontezza in uscita e accelerazione massima, che è quella a cui la ruota davanti si alza.
 */
export const MOTO = { tiene: 40, freno: 31, assistita: { freno: 0.84, tiene: 0.875 }, piega: 4.6, giro: 1.9, gas: { rate: 1.25, max: 23 }, scia: { push: 0.2, far: 22 }, angolo: 1.06 };
/** Cadute: `muro` m/s contro la barriera, `erba` secondi piegati oltre `piega` sul prato sopra i `v` m/s; `giu` secondi per terra, `scivola` quanto frena l'asfalto, `via` m/s con cui si riparte. */
export const CADUTA = { muro: 13, erba: 0.42, piega: 0.56, v: 25, giu: 2.3, scivola: 1.5, via: 11, safe: 2.2 };
/** Le gomme durano quanto la gara: le morbide danno di più e nell'ultimo quarto cedono, le dure restano uguali fino in fondo. Quota di vita consumata in una gara intera. */
export const DURATA = { morbida: 1.02, dura: 0.5 };

const known = new WeakMap();
/** Quanto curva la strada, metro per metro: sulla traiettoria (`linea`) e a metà strada (`mezzo`), ogni `ds` metri. */
export function curve(track) {
  if (known.has(track)) return known.get(track); const l = raceLine(track), { n, ds } = l, w = (i) => ((i % n) + n) % n, soft = (a) => a.map((_, i) => (a[w(i - 1)] + 2 * a[i] + a[w(i + 1)]) / 4);
  const mezzo = Array.from({ length: n }, (_, i) => { let s = 0, c = 0; for (let q = -6; q <= 6; q += 2) { s += Math.abs(track.curv[(Math.round((i * ds + q) / track.step) + track.N) % track.N]); c++; } return s / c; });
  const out = { n, ds, linea: soft(l.bend), mezzo }; known.set(track, out); return out;
}
/** La velocità giusta adesso, guardando le curve che arrivano: si frena in tempo per ognuna. `quale`: 'linea' o 'mezzo', oppure una via di mezzo (0-1). */
export function andatura(track, dist, tiene, freno, quale = 'linea') {
  const c = curve(track), u = ((dist / c.ds) % c.n + c.n) % c.n, i0 = Math.floor(u), f = u - i0, mix = quale === 'linea' ? 0 : quale === 'mezzo' ? 1 : quale; let best = 99;
  for (let j = 0; j <= 15; j++) { const i = (i0 + j) % c.n, b = c.linea[i] * (1 - mix) + c.mezzo[i] * mix, v2 = tiene / Math.max(b, 0.004), d = Math.max(0, (j - f) * c.ds - 4); best = Math.min(best, Math.sqrt(v2 + 2 * freno * d)); }
  return best;
}
/** Quanto tiene la gomma di `k` adesso: `presa` arriva da gomme e pioggia. */
export const tenuta = (k, presa = k.presa ?? 1) => MOTO.tiene * presa * (k.auto ? 0.9 + 0.12 * clamp((k.skill - 0.84) / 0.16, 0, 1) : 1);

/** Quello su cui si può contare più avanti: la tenuta senza la pozzanghera di adesso, e la frenata che il bagnato permette. */
const prevista = (k) => tenuta(k, k.fondo ?? 1), frenabile = (k) => MOTO.freno * (k.frenano ?? 1);
/** Prepara una gara di moto: chi è in sella è dritto e in piedi. */
export function setupMoto(race) {
  race.senzaSicura = true;
  for (const k of race.karts) Object.assign(k, { piega: 0, frena: 0, apre: 0, sale: 0, caduta: null, cadute: 0, erba: 0, presa: 1, fondo: 1, frenano: 1, aiLat: k.auto ? (k.slot % 3 - 1) * 1.7 : k.aiLat });
}
/** Dove passa il computer: sulla traiettoria, un poco di lato per non stare tutti in fila sullo stesso filo. */
export function corda(race, k, look) {
  const { track } = race, L = track.length, l = raceLine(track), lim = track.half - 1.4; let via = 0, piano = 0;
  // Chi trova qualcuno davanti si sposta dalla parte dove c'è più posto, e se lo ha già addosso molla un attimo; chi è affiancato tiene la sua fetta di strada.
  if (race.time > 0 && k.done === null) for (const o of race.karts) {
    if (o === k || (o.done !== null && o.v > 20)) continue; const g = ((((o.dist - k.dist) % L) + L * 1.5) % L) - L / 2, lato = o.lat - k.lat, chiude = k.v - o.v; if (g < -3.4 || g > 5 + Math.max(0, chiude) * 0.9 || Math.abs(lato) > 2.7) continue;
    const verso = Math.abs(lato) > 0.35 ? -Math.sign(lato) : o.lat > 0 ? -1 : 1, forza = g < 3.4 ? 1.9 : 2.8; if (Math.abs(forza) > Math.abs(via)) via = verso * forza; if (g > 2 && g < 7.5 && Math.abs(lato) < 1.5 && chiude > 0.5) piano = Math.max(piano, chiude);
  }
  k.scarta = (k.scarta ?? 0) + clamp(via - (k.scarta ?? 0), -0.12, 0.12); k.piano = piano; return clamp(l.at(k.dist + look) + k.aiLat * 0.75 + k.scarta, -lim, lim);
}
/** Lo sterzo assistito: a mani ferme ci si lascia portare sulla traiettoria, girando si resta padroni del proprio posto in strada. */
export function tieni(race, k, look, s) { const l = raceLine(race.track).at(k.dist + look), lim = race.track.half - 2, w = Math.abs(s) < 0.1 ? 0.75 : 0.25; return clamp(k.lat + (l - k.lat) * w, -lim, lim); }
/** Quanto si è piegati davvero, da -1 a 1: da fermi lo sterzo non piega la moto. E in gradi, per lo schermo. */
export const inclinata = (k) => (k.piega ?? 0) * clamp((Math.abs(k.v) * MOTO.giro) / (MOTO.tiene * (k.presa ?? 1)), 0, 1) * clamp(Math.abs(k.v) / 14, 0, 1);
export const gradi = (k) => Math.round(Math.min(1, Math.abs(inclinata(k))) * MOTO.angolo * 57.3);
/** Il computer frena quando serve, come fa chi guida. */
export function frenaAuto(race, k) { const v = andatura(race.track, k.dist, prevista(k) * (0.93 - 0.05 * (k.umido ?? 0)), frenabile(k) * 0.8); return k.v > v + 0.6 || k.piano > 1.5; }
/** L'aiuto per chi guida: tocca il freno al posto suo se sta arrivando troppo forte. Un po' prudente: chi frena da sé fa meglio. */
export function frenaAiuto(race, k, input) {
  if (input.b || race.time < 0) return false; const A = MOTO.assistita, v = andatura(race.track, k.dist, prevista(k) * (A.tiene - 0.05 * (k.umido ?? 0)), frenabile(k) * A.freno * 0.85, k.aid?.steer ? 0.6 : 0.4); return k.v > v + 0.8;
}
/** Un passo di piega: `s` è lo sterzo chiesto (da -1 a 1). Restituisce quanto gira la moto, in radianti al secondo. Frenando ci si può piegare meno. */
export function piega(k, s, dt) {
  const vuole = clamp(s, -1.15, 1.15) * (1 - 0.22 * k.frena), passo = MOTO.piega * dt * (Math.sign(vuole) !== Math.sign(k.piega) && k.piega ? 1.35 : 1); k.piega += clamp(vuole - k.piega, -passo, passo);
  const v = Math.max(3, Math.abs(k.v)); return k.piega * Math.min(MOTO.giro * clamp(v / 8, 0.25, 1), tenuta(k) / v) * Math.sign(k.v || 1);
}
/** Frenare: metri al secondo tolti in un secondo. Piegati si frena meno. */
export const frenata = (k, freno, aiuto) => MOTO.freno * freno * (aiuto ? MOTO.assistita.freno : 1) * (1 - 0.35 * Math.min(1, Math.abs(k.piega)));

/** Giù: la moto scivola da sola, chi guida rotola e poi ci risale. */
export function cade(race, k, come) {
  if (k.caduta || k.safe > 0 || k.done !== null || race.time < 1) return false;
  k.caduta = { t: 0, come, lato: Math.sign(k.piega) || Math.sign(k.lat) || 1, v: k.v }; k.spin = CADUTA.giu; k.cadute++; k.drift = 0; k.elec = false; k.boost = 0; k.sporco = true; k.erba = 0;
  race.events.push({ type: 'caduta', slot: k.slot, come, x: k.x, z: k.z }); k.stat.caduta = (k.stat.caduta ?? 0) + 1; return true;
}
/** Dopo che `k` si è mosso: cadute sull'erba, risalita, e quanto è alta la ruota davanti (o quella dietro). */
export function motoDopo(race, k, prima, dt) {
  const c = k.caduta;
  if (c) {
    c.t += dt; if (k.spin > 0) return; const { track } = race, lat = clamp(k.lat, -track.half + 1.6, track.half - 1.6), p = track.at(k.dist, lat); // si riparte dal bordo della pista, già girati dalla parte giusta
    Object.assign(k, { x: p.x, z: p.z, h: p.h, dir: p.h, ox: p.x, oz: p.z, oh: p.h, v: CADUTA.via, px: 0, pz: 0, piega: 0, caduta: null, safe: CADUTA.safe, off: false }); race.events.push({ type: 'risale', slot: k.slot }); return;
  }
  const a = (k.v - prima) / dt; k.erba = k.off && Math.abs(k.piega) > CADUTA.piega && k.v > CADUTA.v && !k.auto ? k.erba + dt : 0; if (k.erba > CADUTA.erba) { cade(race, k, 'erba'); return; }
  const vuole = race.time < 0 || k.off ? 0 : clamp((a - 9) / 14, 0, 1) * (1 - Math.min(1, Math.abs(k.piega) * 1.4)) * clamp(1.25 - k.v / 60, 0.15, 1) + dosso(race.track, k); k.sale += (clamp(vuole, 0, 1) - k.sale) * Math.min(1, dt * (vuole > k.sale ? 5 : 3.4));
  if (k.frena > 0.3) { let c = 0; for (let d = 12; d < 70; d += 8) c += track_(race, k, d); k.verso = Math.sign(c) || 1; } // da che parte si sta per girare
  k.apre += (clamp(a / 18, 0, 1) - k.apre) * Math.min(1, dt * 8);
}
const track_ = (race, k, d) => { const { track } = race; return track.curv[(k.idx + Math.round(d / track.step)) % track.N]; };
/** In cima a una salita la strada scappa via da sotto e la ruota davanti si alza. */
function dosso(track, k) { if (track.flat || k.v < 30) return 0; const n = Math.round(9 / track.step), q = track.rise[k.idx] - track.rise[(k.idx + n) % track.N]; return clamp((q / 9) * k.v * k.v / 9 - 0.12, 0, 0.8); }
/** Contro la barriera: piano si striscia, forte si finisce per terra. */
export const muro = (race, k, into) => into > CADUTA.muro && cade(race, k, 'muro');
/** Quanto si consuma la gomma in un tratto lungo `f` giri: chi striscia in piega e frena forte la finisce prima. */
export const consumo = (race, k, f) => (f / Math.max(1, race.laps)) * DURATA[k.gomma.k] * (0.9 + 0.12 * Math.abs(k.piega) + 0.1 * k.frena + (k.off ? 0.6 : 0));

/** La lavagna dal muretto: quello che si legge passando sul traguardo. `line` = classifica, dal primo. */
export function lavagna(race, k, line, distacco) {
  if (race.quali || race.laps > 1e3 || k.done !== null) return null; const i = line.indexOf(k), su = line[i - 1], giu = line[i + 1], t = (a, b) => { const d = distacco(a, b); return d === null ? null : Math.round(d * 10) / 10; };
  return { p: i + 1, mancano: Math.max(0, race.laps - k.lap + 1), su: su && su.done === null ? { nome: su.name, t: t(su, k) } : null, giu: giu && giu.done === null ? { nome: giu.name, t: t(k, giu) } : null };
}
