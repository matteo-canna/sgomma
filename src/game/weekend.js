// Il fine settimana di gara sul pianeta Formula: qualifica, scatto al via, pioggia, tagli di pista, duelli, distacchi, gomme e box.
// Sono le regole che stanno sopra alla guida (guida.js). La simulazione chiama questi pezzi quando `track.pure`.
import { raceLine } from './linea.js';
import { skyAt } from './meteo.js';
import { sicuraTick } from './sicura.js';
import { consumo } from './moto.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const gap = (track, a, b) => { const L = track.length; return ((((a - b) % L) + L * 1.5) % L) - L / 2; };
/** Quanti giri si possono scegliere. */
export const GIRI = [3, 5, 8];

// ---------------------------------------------------------------- gomme
/** `giri`: quanto durano; `v` e `presa`: quanto danno in più da nuove. Morbide veloci ma brevi, dure lente ma durature. */
export const GOMME = { morbida: { nome: 'Morbide', giri: 2.8, v: 0.03, presa: 0.08 }, dura: { nome: 'Dure', giri: 3.5, v: 0, presa: 0 }, intermedia: { nome: 'Intermedie', giri: 3.1, v: -0.035, presa: -0.04 } };
/** Sotto questa vita la gomma comincia a cedere; a zero toglie `v` di velocità e `presa` di tenuta. */
const CEDE = { at: 0.25, v: 0.07, presa: 0.16 };
/** Che cosa dà adesso una gomma con vita da 1 a 0: { v, presa } da moltiplicare. */
export function resa({ k, vita }) {
  const g = GOMME[k], su = clamp((vita - CEDE.at) / (1 - CEDE.at), 0, 1), giu = clamp((CEDE.at - vita) / CEDE.at, 0, 1);
  return { v: 1 + g.v * su - CEDE.v * giu, presa: 1 + g.presa * su - CEDE.presa * giu };
}

// ---------------------------------------------------------------- box
/** Metri dal traguardo: da dove a dove si può entrare, da dove si va piano, dove finisce la corsia. `limit` m/s in corsia, `stop` secondi fermi. Le piazzole sono otto. */
export const BOX = { from: -190, to: -56, piano: -112, end: 64, limit: 27, stop: [2, 2.7], first: -46, step: 13, n: 8, used: 0.8 };
/** La corsia sta fra la riga bianca e il muretto, dalla parte dei garage: `via` dove si passa, `stop` dove ci si ferma. */
export const corsia = (track) => ({ side: track.box, via: track.box * (track.town ? track.half - 0.6 : track.half + 1.1), stop: track.box * (track.wall - (track.town ? 1.35 : 1.6)) });
export const piazzola = (j) => BOX.first + BOX.step * j;
/** Dove si è rispetto al traguardo più vicino: negativo prima, positivo dopo. */
const daLinea = (track, dist) => dist - Math.round(dist / track.length) * track.length;

// ---------------------------------------------------------------- pozzanghere
const known = new WeakMap();
/** Le pozzanghere di una pista, sempre negli stessi posti: { d, lat, len, wide } in metri. Mai in piena curva e mai in griglia. */
export function pozze(track) {
  if (known.has(track)) return known.get(track); const line = raceLine(track), L = track.length, list = []; let seed = [...(track.base ?? 'x')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
  for (let d = 150; d < L - 150; d += 105 + rnd() * 70) {
    let best = null; for (let q = -45; q <= 45; q += 9) { let m = 0; for (let a = -14; a <= 22; a += 4) m = Math.max(m, Math.abs(track.curv[(Math.round((d + q + a) / track.step) + track.N) % track.N])); if (m < 0.011 && (best === null || Math.abs(q) < Math.abs(best))) best = q; }
    const len = 7 + rnd() * 6, wide = 3.4 + rnd() * 1.8, side = rnd() < 0.5 ? -1 : 1, off = rnd() * 3.4; if (best === null) continue;
    list.push({ d: d + best, lat: clamp(line.at(d + best) + side * off, 2.6 - track.half, track.half - 2.6), len, wide });
  }
  known.set(track, list); return list;
}
/** Quanta gara è passata, da 0 a 1: lo stesso conto per il cielo che si vede e per la pista che si bagna. In qualifica il tempo sta fermo. */
export const avanti = (race) => (race.quali || !(race.laps < 1e3) ? 0 : clamp(Math.max(...race.karts.map((k) => k.dist)) / (race.laps * race.track.length), 0, 1));
/** Quanto è bagnato sotto `k`: dove passano le gomme si asciuga prima, appena smette di piovere. */
export function bagnato(race, k) {
  if (!race.wet) return 0; const off = k.lat - raceLine(race.track).at(k.dist);
  return clamp(race.wet * 1.1 - Math.exp(-(off * off) / 9) * 0.6 * (1 - race.rain), 0, 1);
}
const WET = { presa: 0.3, v: 0.04, freno: 0.34 };

// ---------------------------------------------------------------- partenza
/** Secondi di riflessi: sotto `top` scatto perfetto, sotto `good` buono, oltre `late` non conta più. `rate`: quanto si accelera meglio, per `time` secondi. */
export const SCATTO = { top: 0.28, good: 0.42, late: 0.8, rate: { perfetto: 1.5, buono: 1.26, normale: 1.1, anticipo: 0.5 }, time: 1.8, wait: 1.1 };

/** Tagli di pista: secondi fuori all'interno di una curva, avvisi prima della penalità, secondi di penalità. */
export const TAGLI = { time: 0.55, out: 1.1, bend: 0.006, avvisi: 2, pen: 5, moto: 3 };
const pen = (race) => (race.moto ? TAGLI.moto : TAGLI.pen);
/** Duello: metri dietro a un rivale entro cui il boost si ricarica da solo, e quanto in un secondo. */
export const DUELLO = { near: 3, far: 17, rate: 0.2 };
const OGNI = 20; // metri fra un cronometraggio e l'altro, per i distacchi

/** Prepara il fine settimana. `entries[i].gomma`: quella scelta per il via. */
export function setupWeekend(race, entries, { quali = false, sky = null } = {}) {
  Object.assign(race, { quali, sky, wet: 0, rain: 0, pozze: [], sicura: null, storia: [], gialle: [] });
  race.karts.forEach((k, i) => {
    const scelta = GOMME[entries[i]?.gomma] ? entries[i].gomma : k.human ? adatta(race.laps) : race.rng() < (race.laps <= 3 ? 0.5 : 0.35) ? 'morbida' : 'dura';
    Object.assign(k, { gomma: { k: quali ? 'morbida' : scelta, vita: 1 }, box: null, soste: 0, vuole: false, fuori: 0, visto: false, tagli: 0, pen: 0, scatto: null, duello: false, segni: [], acqua: 0, giro: null, scuderia: entries[i]?.scuderia ?? null, sporco: false, fermate: [], persi: { box: 0, erba: 0, sett: [0, 0, 0] } });
    k.estro = race.rng(); // quanto anticipa o ritarda la sosta, e che riflessi ha
  });
  if (quali) lancia(race);
}
/** Qualifica: tutti già in corsa, in fila, così al via passano sul traguardo lanciati. */
function lancia(race) {
  const { track } = race; race.karts.forEach((k, i) => { const d = -(-race.time * 52 + 24 + i * 15), p = track.at(d, 0); Object.assign(k, { dist: d, lat: 0, x: p.x, z: p.z, h: p.h, dir: p.h, ox: p.x, oz: p.z, oh: p.h, v: 50, idx: track.locate(p.x, p.z, ((Math.round(d / track.step) % track.N) + track.N) % track.N), base: undefined }); });
}

/** A ogni passo, prima che i kart si muovano: il cielo. */
export function weekendTick(race) {
  sicuraTick(race, 1 / 60); if (!race.sky) return; const { wet, rain } = skyAt(race.sky, avanti(race)); race.wet = wet; race.rain = rain; race.pozze = wet > 0.3 ? pozze(race.track) : [];
}

/** Riflessi al via: si preme Boost quando le luci si spengono. Tenerlo premuto prima fa partire piano. */
export function riflessi(race, k, input) {
  const t = race.time; if (race.quali || race.laps > 1e3 || k.scatto || t > (race.pro ? SCATTO.time : SCATTO.late)) return; const on = !!input.e;
  const dai = (come, at = null) => { k.scatto = { come, at }; if (come === 'perfetto') k.stat.scatto = 1; race.events.push({ type: 'scatto', slot: k.slot, come, at }); };
  if (k.auto) { if (t >= 0) { const wit = race.lv.wit ?? 0.5, at = 0.24 + (1 - wit) * 0.22 + k.estro * 0.3; k.scatto = { come: at <= SCATTO.top ? 'perfetto' : at <= SCATTO.good ? 'buono' : 'normale', at }; } return; }
  if (t < 0) { k.teso = on; return; }
  if (k.teso) return dai('anticipo'); if (on) dai(t <= SCATTO.top ? 'perfetto' : t <= SCATTO.good ? 'buono' : 'normale', t);
}
/** Chi ha anticipato resta senza boost per un attimo. */
export const frenato = (race, k) => k.scatto?.come === 'anticipo' && race.time < SCATTO.wait;
/** Quanto accelera meglio (o peggio) nei primi secondi. */
export const spunto = (race, k) => (!k.scatto || race.time > (k.scatto.come === 'anticipo' ? SCATTO.wait : SCATTO.time) ? 1 : SCATTO.rate[k.scatto.come]);

/** Che cosa cambia adesso per `k`: velocità, tenuta e freno, da moltiplicare. */
export function condizioni(race, k) {
  const g = race.quali ? { v: 1 + GOMME.morbida.v, presa: 1 + GOMME.morbida.presa } : resa(k.gomma), w = k.umido = bagnato(race, k);
  k.acqua = Math.max(0, k.acqua - 1 / 60);
  if (race.pozze.length && !k.box && k.spin <= 0) for (const p of race.pozze) { const g2 = gap(race.track, k.dist, p.d); if (Math.abs(g2) < p.len / 2 && Math.abs(k.lat - p.lat) < p.wide / 2) { if (k.acqua <= 0 && k.v > 18) race.events.push({ type: 'pozza', slot: k.slot, x: k.x, z: k.z }); k.acqua = 0.38; } }
  const inter = !race.quali && k.gomma.k === 'intermedia';
  if (inter) { g.presa += w*.26; g.v += w*.06; }
  if (k.assetto === 'carico') { g.presa *= 1.085; g.v *= .977; }
  if (k.assetto === 'scarico') { g.presa *= .92; g.v *= 1.018; }
  const slitta = k.acqua > 0 && !inter;
  return { v: g.v * (1 - WET.v * w) * (slitta ? 0.93 : 1), presa: g.presa * (1 - WET.presa * w) * (slitta ? (race.moto ? 0.74 : 0.42) : 1), /* `fondo`: come sopra, senza la pozzanghera di adesso */ fondo: g.presa * (1 - WET.presa * w), freno: 1 - WET.freno * w * (inter ? .5 : 1), prudente: k.auto && w > 0 ? w : 0 };
}

/** Dopo che `k` si è mosso: gomme che si consumano, tagli, duello, distacchi. */
export function dopo(race, k, was, dt) {
  if (race.time < 0) return; const { track } = race;
  { const a = Math.floor(was / OGNI), b = Math.floor(k.dist / OGNI); if (b > a && b >= 0) for (let n = Math.max(0, a + 1); n <= b; n++) k.segni[n] ??= race.time - dt * clamp((k.dist - n * OGNI) / Math.max(1e-6, k.dist - was), 0, 1); }
  if (k.done !== null || race.quali || race.laps > 1e3) return;
  lento(race, k, dt); insieme(race, k, dt);
  const g = k.gomma, prima = g.vita; g.vita = race.moto ? Math.max(0, prima - consumo(race, k, Math.max(0, k.dist - was) / track.length)) : Math.max(0, prima - (Math.max(0, k.dist - was) / track.length / GOMME[g.k].giri) * (1 + (k.drift ? 0.5 : 0) + (k.off ? 0.6 : 0)) * (1 - 0.35 * race.wet));
  if (prima >= 0.3 && g.vita < 0.3 && k.lap < race.laps) race.events.push({ type: 'gomme', slot: k.slot });
  taglio(race, k, dt);
}
/** I secondi lasciati ai box e sull'erba, settore per settore: li racconta il riassunto a fine gara. Un giro con le ruote fuori o contro il muro non è un giro pulito. */
function lento(race, k, dt) {
  if (k.off || k.bounced > 0) k.sporco = true; if (!k.box && !k.off) return;
  const s = dt * clamp(1 - k.v / (44 * race.track.pace), 0, 1), j = k.tm.n % 3; k.persi[k.box ? 'box' : 'erba'] += s; k.persi.sett[j] += s;
}
/** Due macchine della stessa scuderia: entro `far` metri si caricano a vicenda. Dà chi ne ha di più, e mai sotto `keep` secondi; `rate`: quanto al secondo, `own`: quanto ne riceve in più chi viaggia in coppia. */
export const COPPIA = { far: 32, keep: 2.2, rate: 0.7, own: 0.1, full: 5 };
export const compagno = (race, k) => (k.scuderia ? race.karts.find((o) => o !== k && o.scuderia === k.scuderia) ?? null : null);
function insieme(race, k, dt) {
  const o = compagno(race, k), vicini = !!o && !race.moto && race.time > 5 && !race.sicura && o.done === null && !k.box && !o.box && !k.off && Math.abs(gap(race.track, o.dist, k.dist)) < COPPIA.far; k.coppia = vicini ? o.slot : null; if (!vicini) return;
  if (!k.elec) k.ers = Math.min(COPPIA.full, k.ers + COPPIA.own * dt);
  if (k.elec || k.ers <= COPPIA.keep || k.ers < o.ers + 0.5) return; const n = Math.min(COPPIA.rate * dt, k.ers - COPPIA.keep, COPPIA.full - o.ers); if (n <= 0) return;
  k.ers -= n; o.ers += n; o.dono = (o.dono ?? 0) + n; if (o.dono > 0.35 && race.time > (o.donoAt ?? -99) + 14) { o.donoAt = race.time; race.events.push({ type: 'passaboost', slot: o.slot, by: k.slot }); } if (o.dono > 0.35) o.dono = 0;
}
/** Fuori con tutte le ruote all'interno di una curva: due avvisi, al terzo cinque secondi. Chi ci finisce per una botta non ha colpa. */
function taglio(race, k, dt) {
  const { track } = race, bend = track.curv[k.idx], dentro = !k.box && Math.abs(k.lat) > track.half + TAGLI.out && k.lat * bend > 0 && Math.abs(bend) > TAGLI.bend;
  k.urto = Math.max(0, (k.urto ?? 0) - dt); if (k.bounced > 0 || k.nudge > 0.2 || k.spin > 0 || k.wrong > 0) k.urto = 1.2;
  if (!dentro) { if (Math.abs(k.lat) < track.half) { k.fuori = 0; k.visto = false; } return; }
  if (k.urto > 0 || k.v < 12 || k.visto || (k.fuori += dt) < TAGLI.time) return; k.visto = true; k.tagli++; k.sporco = true;
  if (k.tagli > TAGLI.avvisi) { k.tagli = 0; k.pen += pen(race); race.events.push({ type: 'penalita', slot: k.slot, sec: pen(race) }); } else race.events.push({ type: 'taglio', slot: k.slot, n: k.tagli });
}
/** Chi sta incollato a chi lo precede ricarica il boost: quanto in questo passo. */
export function inDuello(race, k, dt) {
  const was = k.duello; k.duello = !race.quali && !race.sicura && race.time > 5 && !k.off && !k.box && k.v > 15 && race.karts.some((o) => { if (o === k || o.done !== null || o.box) return false; const g = gap(race.track, o.dist, k.dist); return g > DUELLO.near && g < DUELLO.far; });
  if (k.duello && !was) race.events.push({ type: 'duello', slot: k.slot }); if (k.duello) k.stat.duello = (k.stat.duello ?? 0) + dt; return k.duello ? DUELLO.rate * dt : 0;
}

/** Secondi fra chi sta davanti e chi sta dietro, misurati nello stesso punto della pista; `ago`: com'era qualche centinaio di metri prima. */
export function distacco(front, back, ago = 0) {
  const n = Math.floor(back.dist / OGNI) - ago, a = front.segni?.[n], b = back.segni?.[n]; return n < 0 || a === undefined || b === undefined ? null : Math.max(0, b - a);
}
/** Il distacco e come cambia (negativo = si accorcia), su circa un sesto di giro. */
export function tendenza(front, back) { const now = distacco(front, back); if (now === null) return null; const then = distacco(front, back, 16); return { t: now, d: then === null ? 0 : now - then }; }

// ---------------------------------------------------------------- la sosta
/** Secondi persi in un giro da `T` secondi con una gomma che parte da `vita`. */
const persi = (tipo, vita, T) => { let sum = 0; for (let i = 0; i < 4; i++) { const { v, presa } = resa({ k: tipo, vita: Math.max(0, vita - (i + 0.5) / 4 / GOMME[tipo].giri) }); sum += 1 - v + (1 - presa) * 0.03; } return (sum / 4) * T; };
/** Il piano migliore da qui alla fine: secondi persi in tutto e se conviene fermarsi adesso. */
export function piano(tipo, vita, left, T, costo = SOSTA) {
  if (left <= 0) return { s: 0, ora: false }; const g = GOMME[tipo].giri, resta = persi(tipo, vita, T) + piano(tipo, vita - 1 / g, left - 1, T, costo).s; if (vita >= 1) return { s: resta, ora: false };
  const cambia = costo + Math.min(...['morbida','dura'].map((k) => piano(k, 1, left, T, costo).s)); return cambia < resta ? { s: cambia, ora: true } : { s: resta, ora: false };
}
/** La ripartenza dai box: secondi di riflessi sotto cui è perfetta, dopo quanti si riparte da soli, quanto costa aver premuto prima, quanto è più corto il cambio gomme di chi deve premere, secondi di boost in regalo. */
export const SOSTE = { top: 0.34, late: 0.55, presto: 0.35, meno: 0.38, gift: 0.8 };
/** Quanti secondi costa in tutto una sosta. */
export const SOSTA = 7.5;
/** La gomma migliore per cominciare `n` giri. */
export const adatta = (n, T = 48) => { const c = Math.max(1, Math.round(n)); return piano('morbida', 1, c, T).s <= piano('dura', 1, c, T).s ? 'morbida' : 'dura'; };
/** Conviene fermarsi in questo passaggio? Lo decide chi guida per il computer, poco prima del rettilineo. */
function conviene(race, k) { if (!race.moto && k.danno >= 2) return true; const left = race.laps - k.lap; if (left > 0 && ((race.obbligo && !k.soste && left <= 2) || (!race.moto && race.wet > .55 && k.gomma.k !== "intermedia") || (race.wet < .2 && k.gomma.k === "intermedia"))) return true; return left >= 1 && piano(k.gomma.k, k.gomma.vita, left, race.track.length / 58, SOSTA - 1 + k.estro * 3).ora; }
/** Dove deve mettersi il computer che vuole entrare ai box, o null. */
export function versoBox(race, k) {
  if (race.moto || race.quali || k.box || k.done !== null || race.laps > 1e3) return null; const q = daLinea(race.track, k.dist);
  if (q < -320 || q > BOX.to) { k.vuole = false; k.pensato = false; return null; }
  if (!k.pensato) { k.pensato = true; k.vuole = k.auto && conviene(race, k); }
  return k.vuole && q > -170 ? race.track.box * (q > -128 ? race.track.half + 2.2 : race.track.half - 2.4) : null;
}
/** Serve una sosta a chi guida? Per il cartello prima del rettilineo. */
export const boxAperti = (race, k) => !race.moto && !race.quali && race.laps < 1e3 && k.done === null && !k.box && k.lap < race.laps && k.gomma.vita < BOX.used && race.time > 12;
/** Con lo sterzo assistito: chi gira verso i box nel tratto giusto ci viene accompagnato, invece di essere riportato in strada. */
export function chiedeBox(race, k, s) { const q = daLinea(race.track, k.dist), gira = s * race.track.box; if (q < BOX.from - 25 || q > BOX.to || !boxAperti(race, k)) return false; if (gira > 0.12) k.volta = race.time; return gira > 0.12 || (gira > -0.1 && k.lat * race.track.box > race.track.half - 3 && (race.time - (k.volta ?? -9) < 0.6 || k.gomma.vita < 0.3)); }
/** Si entra uscendo di strada dalla parte dei box, nel tratto segnato, e girando da quella parte: chi ci finisce perché ha allargato una curva resta in pista. */
function entra(race, k, dt, s) {
  const gira = s * race.track.box; if (gira > 0.08) k.volta = race.time; const vuole = k.auto ? k.vuole : race.time - (k.volta ?? -9) < 0.9 || (k.gomma.vita < 0.3 && gira > -0.6);
  const { track } = race, q = daLinea(track, k.dist); if (!boxAperti(race, k) || q < BOX.from || q > BOX.to || !vuole || k.lat * track.box < track.half + 0.4 || k.spin > 0 || k.wrong > 0) { k.soglia = 0; return; }
  if ((k.soglia = (k.soglia ?? 0) + dt) < 0.1) return;
  const presi = new Set(race.karts.filter((o) => o.box && o.box.fase !== 'esce').map((o) => o.box.j)), liberi = Array.from({ length: BOX.n }, (_, j) => j).filter((j) => piazzola(j) > q + 38), libero = liberi.filter((j) => !presi.has(j));
  k.box = { j: (libero.length ? libero : liberi)[0] ?? BOX.n - 1, fase: 'entra', t: 0 }; k.drift = 0; k.charge = 0; k.elec = false; race.events.push({ type: 'box', slot: k.slot });
}
/**
 * Dalla riga d'ingresso a quella d'uscita guida la corsia: si rallenta, ci si ferma alla piazzola, si riparte con le gomme nuove.
 * Restituisce { s, cap } = sterzo e velocità massima, o null se `k` è in pista.
 */
export function aiBox(race, k, dt, sterzo = 0, premuto = false) {
  if (!k.box) entra(race, k, dt, sterzo); const b = k.box; if (!b) return null; const { track } = race, q = daLinea(track, k.dist), c = corsia(track), spot = piazzola(b.j), left = spot - q;
  let lat = c.via, cap = BOX.limit;
  if (b.fase === 'entra') { if (left < 24) lat = c.stop; cap = Math.min(q < BOX.piano ? Infinity : BOX.limit, Math.sqrt(Math.max(0, left - 0.4) * 2 * 24) + 0.6); if (left < 0.7) { b.fase = 'fermo'; b.di = b.t = BOX.stop[0] + race.rng() * (BOX.stop[1] - BOX.stop[0]) - (k.auto ? 0 : SOSTE.meno); race.events.push({ type: 'boxfermo', slot: k.slot }); } }
  if (b.fase === 'fermo') { cap = 0; lat = c.stop; if ((b.t -= dt) <= 0) { b.fase = 'via'; b.t = 0; k.danno = 0; k.gomma = { k: !race.moto && race.wet > .4 ? 'intermedia' : adatta(race.laps - k.dist / track.length), vita: 1 }; k.soste++; k.fermate.push(k.lap); if (!k.auto) race.events.push({ type: 'boxverde', slot: k.slot }); } else b.presto = premuto && b.t < 0.5; }
  // Gomme montate, luce verde: chi preme Boost subito riparte subito. Tenerlo premuto prima fa perdere un attimo; senza premere si riparte lo stesso.
  if (b.fase === 'via') {
    cap = 0; lat = c.stop; b.t += dt; if (!premuto) b.libero = true; const scatta = premuto && (b.libero || !b.presto), come = k.auto ? 'computer' : scatta && b.t <= SOSTE.top ? 'perfetta' : scatta ? 'buona' : b.t >= SOSTE.late + (b.presto ? SOSTE.presto : 0) ? (b.presto ? 'presto' : 'normale') : null;
    if (come) { b.fase = 'esce'; if (come === 'perfetta') { k.stat.sosta = (k.stat.sosta ?? 0) + 1; k.ers = Math.min(5, k.ers + SOSTE.gift); } race.events.push({ type: 'boxvia', slot: k.slot, gomma: k.gomma.k, come, at: b.t }); }
  }
  if (b.fase === 'esce') { lat = q > BOX.end - 12 ? c.side * (track.half - 3) : left > -14 ? c.stop + (c.via - c.stop) * clamp(-left / 14, 0, 1) : c.via; if (q > BOX.end) cap = Infinity; if (q > BOX.end && (Math.abs(k.lat) < track.half - 0.6 || q > BOX.end + 60)) { k.box = null; k.safe = Math.max(k.safe, 0.8); race.events.push({ type: 'boxfuori', slot: k.slot }); return null; } }
  const p = track.at(k.dist + 6 + k.v * 0.32, lat); return { s: clamp(-wrap(Math.atan2(p.x - k.x, p.z - k.z) - k.h) * 2.6, -1, 1), cap };
}

// ---------------------------------------------------------------- qualifica
/** Il tempo di qualifica di `k`: quello fatto, o quello che farebbe chi non ha ancora finito. */
export function tempoQuali(race, k) {
  if (k.giro !== null) return k.giro; const L = race.track.length, fatto = clamp(k.dist / L, 0.02, 1); return Math.max(race.time - (k.tm?.from ?? 0), 1) / fatto + (k.human ? 1e3 : 0);
}
/** La griglia che esce dalla qualifica: i kart dal più veloce. Una persona che non finisce il giro parte dietro, senza tempo; al computer rimasto a metà giro si dà il tempo che stava facendo. */
export const griglia = (race) => [...race.karts].sort((a, b) => tempoQuali(race, a) - tempoQuali(race, b)).map((k) => ({ slot: k.slot, pid: k.pid ?? null, char: k.char, name: k.name, human: k.human, t: k.giro ?? (k.human ? null : tempoQuali(race, k)) }));
