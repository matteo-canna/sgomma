import { CHARS } from './characters.js';
import { LAST, MODES, NORMAL, RULES } from './modes.js';
import { layBoxes } from './cubi.js';
import { conMonete, layMonete, raccogli } from './monete.js';
import { erutta } from './salti.js';
import { CUT } from './track.js';
import { MATCH_ITEMS, matchTable, setupMatch, stepMatch, useInMatch } from './calcio.js';
import { ERS, charge, clockKart, setupPure, wantsBoost } from './guida.js';
import { incidente, controllo } from './direzione.js';
import { aiBox, chiedeBox, condizioni, corsia, dopo, riflessi, setupWeekend, spunto, versoBox, weekendTick } from './weekend.js';
import { EDGE, LEVELS, NATURE, greed, mood, patience, sees, wary } from './bot.js';
import { botta, tetto } from './sicura.js';
import { MOTO, corda, frenaAiuto, frenaAuto, frenata, motoDopo, muro, piega, setupMoto, tieni } from './moto.js';

export const DT = 1 / 60;
export const LAPS = 3;
export const SPIN = 1.1;          // secondi di capriola
export const COUNTDOWN = 3.6;
/**
 * Velocità massima di base, m/s. Sterzo, derapata, freno, razzi, muri e colpo d'occhio del computer sono tarati su 33:
 * `K` li fa crescere insieme, così cambiando solo TOP le curve si fanno con le stesse linee, soltanto più in fretta.
 */
export const TOP = 43;
export const K = TOP / 33;
/** Per ogni livello di caos: file di scatole, secondi prima che tornino, durata della sorpresa, attesa del computer. */
const CAOS = [
  { at: [0.13, 0.45, 0.78], back: 5, roll: 0.9, wait: 1.3, w: { fulmine: 0, capogiro: 0.3, vernice: 0.5, razzo: 0.6, bomba: 0.5 } },
  { at: [0.13, 0.38, 0.6, 0.84], back: 3.5, roll: 0.9, wait: 1, w: {} },
  { at: [0.07, 0.22, 0.38, 0.54, 0.7, 0.86], back: 1.6, roll: 0.45, wait: 0.5, w: { razzo: 1.5, bomba: 1.6, fulmine: 1.6, pacco: 1.4, soffio: 1.3, scudo: 0.8 } },
];
const BOX_LAT = [-6, -2, 2, 6];
const ROCKET_SPEED = 60 * K;     // (per lo slancio della pista) più di un kart in turbo, altrimenti non prende nessuno
const GRAVITY = 22;
export const RAMP = { len: 4.6, h: 1.4 };
export const BLAST = 7.5;        // raggio della bomba
export const GLUE = 4.5;         // raggio della colla
const GLUE_SPEED = 19 * K, GLUE_TIME = 1.6;
/** Bomba lasciata per terra: secondi prima che scoppi da sola, secondi in cui chi la posa è al sicuro, a che distanza scatta. */
export const FUSE = 4, SAFE = 1;
const TRIP = 3;
/** Derapata automatica: quanto vicino alla velocità massima, quanto sterzo e quanto deve curvare la strada. */
export const SLIDE = { speed: 0.86, steer: 0.28, bend: 0.0085, out: 0.004, small: 0.8, big: 2, huge: 3.3 };
/** Derapata a mano: da che frazione della velocità massima parte, quanto sterzo serve, saltello, secondi in cui il tasto aspetta lo sterzo prima di frenare. */
export const HAND = { speed: 0.5, steer: 0.18, hop: 3.2, wait: 0.3, least: 0.25, rubs: 3 }; // `least`: sotto questa frazione di TOP finisce; `rubs`: strisciate contro il muro che la fanno finire
/**
 * Quanto gira il kart mentre derapa a mano. `inward`: +1 stringe, 0 mani ferme, circa -0,7 tira dritto, -1 (volante tutto dall'altra parte) si apre verso l'esterno.
 * Il verso della derapata resta quello con cui è partita: sotto zero è solo la traiettoria che si allarga.
 */
export const carve = (inward) => 0.58 + (inward > 0 ? 0.72 : 0.84) * clamp(inward, -1, STEER_MAX);
/** Uscita dalla derapata a mano: secondi in cui il volante rimasto girato dall'altra parte non conta, secondi in cui torna a contare, secondi in cui le gomme riprendono presa. */
export const EXIT = { hold: 0.3, fade: 0.6, grip: 0.35 };
/** Derapata a mano lasciata: da qui il volante già girato dall'altra parte vale come dritto. `s` = sterzo di adesso. */
export function letGo(k, s) { k.after = 0; k.ghost = k.ghost0 = s * k.drift < 0 ? s : 0; }
/**
 * Lo sterzo che conta dopo una derapata. Chi allargava ha il volante contro la curva: senza questo il kart scatterebbe di là appena lascia il tasto.
 * Riportando il volante al centro si torna subito padroni; girandolo ancora, conta quel che si aggiunge; tenendolo fermo la sterzata arriva poco per volta.
 */
export function exitSteer(k, s) {
  if (k.after === null) return s;
  if (k.drift || k.spin > 0 || k.auto || (k.after += DT) >= EXIT.hold + EXIT.fade) { k.after = null; k.ghost = 0; return s; }
  const left = Math.abs(k.ghost0) * clamp(1 - (k.after - EXIT.hold) / EXIT.fade, 0, 1);
  k.ghost = s * k.ghost > 0 ? Math.sign(s) * Math.min(Math.abs(k.ghost), Math.abs(s), left) : 0;
  return s - k.ghost;
}
/** Quanto le gomme sono ancora in scivolata: 1 derapando, poi scende a 0. Così la strada percorsa raggiunge il muso senza strappi. */
export const sliding = (k) => (k.drift ? 1 : k.after === null ? 0 : clamp(1 - k.after / EXIT.grip, 0, 1));
/** Chi guida con le mani e resta fermo in un fazzoletto: metri, secondi. E quanto il muro lo rimette dritto. */
const FREE = { within: 5, wait: 2.5, aim: 0.14, pull: 0.22 };
/** Rimbalzo sulla barriera: sotto `graze` m/s la si striscia e basta; `keep` quanto dell'angolo d'arrivo resta in uscita. */
const WALLS = { graze: 5, least: 2.5, gain: 0.75, most: 15, keep: 0.35, cost: 0.009, dear: 0.35, again: 0.7 };
/** Scia: distanza utile dietro a un altro kart, scarto laterale, spinta in più, secondi per prenderla. */
export const WAKE = { near: 3, far: 17, wide: 1.9, push: 0.15, time: 0.7 };
/** Lo sterzo può superare 1: è la sensibilità scelta sul telefono. */
export const STEER_MAX = 1.3;
/** Rimonta: chi gioca e resta indietro va un po' più forte. Da quanti secondi di distacco dal primo comincia, a quanti è piena, quanto spinge (meno dove conta solo la guida), in quanti secondi arriva. */
export const RIMONTA = { from: 1, full: 7, push: 0.14, pure: 0.07, ease: 1.5 };
export const POINTS = [10, 7, 5, 3, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
/** Quanti kart al massimo in una gara, fra persone e computer. */
export const MAX_KARTS = 16;
/** Probabilità relativa di ogni oggetto: [per chi è primo, per chi è ultimo]. */
const CHANCES = {
  banana: [20, 3], colla: [13, 2], soffio: [11, 6], pacco: [13, 4], scudo: [25, 7], bomba: [18, 5], vernice: [12, 11], capogiro: [8, 11], razzo: [6, 21], turbo: [6, 24], calamita: [0, 13], fulmine: [0, 9],
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, f) => a + (b - a) * f;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export const IDLE = Object.freeze({ s: 0, g: false, b: false, e: false });

/** entries: da 1 a 12 voci { char, name, human, team, aid } in ordine di griglia. team 0/1 solo nella Sfida a Coppie; aid = come guida { gas, steer, hand }: i due aiuti e la derapata a mano. */
/**
 * mode: una delle MODES; caos 0-2; intro = secondi in più prima del via, per leggere le regole.
 * `monete`: ci sono le monete da prendere (monete.js).
 * Contenuti: schemes per le Stelle, minis e avoid (coppie vietate) per la Gara Pazza. Pianeta Formula: quali = giro di qualifica, sky = il cielo della gara, entries[i].gomma.
 */
export function makeRace(track, entries, { laps = LAPS, rng = Math.random, mode = 'gara', caos = 1, intro = 0, schemes = [], minis = [], avoid = [], spudRules = null, level = 1, quali = false, sky = null, monete = true } = {}) {
  const limit = MODES[mode].limit ?? null;
  const lv = LEVELS[level] ?? LEVELS[1], race = { lv, rubs: new Map(), mode, caos, limit, rule: RULES[mode] ?? {}, fx: NORMAL, schemes, minis, avoid, spudRules, track, laps: limit ? Infinity : laps, rng, time: -COUNTDOWN - intro, karts: [], boxes: [], monete: [], peels: [], glues: [], rockets: [], bombs: [], fakes: [], movers: [], zap: 0, pure: !!track.pure, events: [], over: false, firstDone: null, nextId: 1, moto: !!track.moto };
  entries.forEach((e, i) => {
    // Sulle strade larghe si parte in quattro per fila; sulle altre in due, più stretti se siete in tanti.
    const row = track.moto ? [-5.2, 0, 5.2] : track.wide > 1.4 ? [-3.2, 3.2, -9.6, 9.6] : [-3.6, 3.6], d = -(7 + i * (track.moto ? 3.2 : row.length > 2 ? 2.8 : entries.length > 4 ? 4.3 : 5.5)), lat = row[i % row.length], p = track.at(d, lat);
    race.karts.push({
      slot: i, char: e.char, stats: CHARS.find((c) => c.id === e.char), name: e.name, human: e.human, auto: !e.human, team: e.team ?? null, aid: e.aid ?? null, push: 0,
      x: p.x, z: p.z, h: p.h, dir: p.h, v: 0, px: 0, pz: 0, ox: p.x, oz: p.z, oh: p.h,
      idx: track.locate(p.x, p.z, track.N - Math.round(-d / track.step)), dist: d, lat, lap: 1, place: i + 1,
      y: 0, oy: 0, vy: 0, air: 0, su: 0, osu: 0, pend: 0, rinc: 0, shield: 0, small: 0, paint: 0, dizzy: 0, pad: 0, glued: 0, tow: 0, towed: false, wake: null, let: 0, held: 0, after: null, ghost: 0, ghost0: 0, bounced: 0,
      boost: 0, drift: 0, charge: 0, spin: 0, safe: 0, pull: 0, prey: null, gust: 0, pts: 0, ease: 1, own: null, ownFor: 0, cut: null, want: null, tried: -1, worst: 0, stat: {}, item: null, roll: 0, off: false, wrong: 0, stuck: 0, monete: 0,
      done: null, steer: 0, aiLat: (rng() - 0.5) * 8 * track.wide, aiItem: 0, skill: ((track.pure ? lv.passo : lv.skill)[0] + rng() * (track.pure ? lv.passo : lv.skill)[1]) * (EDGE[NATURE[e.char]] ?? 1),
    });
  });
  // Una scatola ogni quattro metri: più la strada è larga, più ce n'è.
  const across = (d) => { const n = Math.floor((track.roomAt(d).half - 3) / 4); return track.wide > 1.2 ? Array.from({ length: 2 * n + 1 }, (_, i) => (i - n) * 4) : BOX_LAT; };
  if (track.cubi && !race.pure) race.boxes.push(...layBoxes(track, track.cubi));
  else if (!race.pure) for (const f of CAOS[caos].at) for (const lat of across(f * track.length)) {
    const d = f * track.length, p = track.at(d, lat);
    race.boxes.push({ x: p.x, z: p.z, d, lat, off: 0 });
  }
  if (monete && conMonete(race)) race.monete = layMonete(track, race.boxes);
  if (race.pure) { setupPure(race); setupWeekend(race, entries, { quali, sky }); if (race.moto) setupMoto(race); }
  race.hurt = (k, by) => hit(race, k, by);
  if (MODES[mode].arena) { setupMatch(race); return race; }
  moveMovers(race);
  race.rule.init?.(race);
  return race;
}

/** Dove sarà un ostacolo mobile al tempo `t`: va avanti e indietro attraverso la pista. */
const moverLat = (m, t) => m.lat0 + Math.sin(t * m.speed + m.phase) * m.amp;
function moveMovers(race) {
  const { track } = race;
  if (!race.movers.length) race.movers = track.movers.map((m, i) => ({ d: m.d, amp: m.amp, speed: m.speed, lat0: m.lat ?? 0, phase: i * 2.1, h: 0, lat: 0, x: 0, z: 0 }));
  for (const m of race.movers) {
    const lat = moverLat(m, race.time), p = track.at(m.d, lat);
    Object.assign(m, { x: p.x, z: p.z, dir: Math.sign(lat - m.lat) || 1, lat, h: p.h });
  }
}

/** Vero se il kart e la cosa stanno su due piani diversi: una strada passa sopra l'altra. */
export const apart = (race, k, o) => race.track.split(k.dist, o.d ?? o.dist);
/** Compagni di squadra: i loro oggetti non si fanno male a vicenda. */
export const mates = (a, b) => a !== b && a.team !== null && a.team === b.team;
/** Ogni fatto diventa un evento per lo schermo e un conteggio per i premi della serata. */
export const emit = (race, type, kart, extra) => {
  race.events.push({ type, slot: kart?.slot, ...extra });
  if (type === 'bump' && extra?.force) incidente(race, kart, extra.force);
  if (kart && kart.done === null) { const n = type === 'hit' && extra?.by === 'mover' ? 'mover' : type === 'bump' && extra?.other === undefined ? 'wall' : type; kart.stat[n] = (kart.stat[n] ?? 0) + 1; }
};
export const lasts = (k, what) => { if (k.done === null) k.stat[what] = (k.stat[what] ?? 0) + DT; };

function giveItem(race, k) {
  if (race.fx.oggetto) return race.fx.oggetto;
  const fit = CAOS[race.caos].w;
  const behind = (k.place - 1) / Math.max(1, race.karts.length - 1);
  const w = Object.entries(CHANCES).map(([id, [first, last]]) => [id, id === 'fulmine' && race.time < race.zap ? 0 : (first + (last - first) * behind) * (fit[id] ?? 1)]);
  let r = race.rng() * w.reduce((a, [, n]) => a + n, 0);
  for (const [id, n] of w) if ((r -= n) < 0) return id;
  return 'turbo';
}

/** Lo scudo assorbe un solo colpo, di qualunque tipo. */
export function blocked(race, k) {
  if (k.shield <= 0) return false;
  k.shield = 0; k.safe = Math.max(k.safe, 0.8); emit(race, 'block', k);
  return true;
}
/** `by` = causa speciale (ostacolo, pacco finto), `from` = il kart di chi ha colpito. */
export function hit(race, k, by, from = null) {
  if (k.spin > 0 || k.safe > 0 || blocked(race, k)) return false;
  k.spin = SPIN; k.safe = 2.6; k.boost = 0; k.drift = 0; k.after = null; k.charge = 0; k.tow = 0;
  emit(race, 'hit', k, { by });
  race.rule.struck?.(race, k, from);
  return true;
}

/** Allenamento: un colpo finto che scoppia sullo scudo. */
export function shieldTest(race, k) { hit(race, k); race.events.push({ type: 'boom', slot: k.slot, x: k.x, z: k.z, d: k.dist }); }

/** Dove cade ciò che si lascia per terra: appena dietro al kart, lungo la strada che sta facendo e non dove punta il muso (in derapata sono diverse). */
export const drop = (k, m = 4.2) => ({ x: k.x - Math.sin(k.dir) * m, z: k.z - Math.cos(k.dir) * m, d: k.dist - m, lat: k.lat, owner: k.slot });
/** Bomba posata: resta lì, non vola. */
export const plant = (race, k) => race.bombs.push({ id: race.nextId++, ...drop(k), y: k.y + 0.7, vy: 0, arm: SAFE, life: FUSE });
/** Il Pacco Finto sembra una scatola: chi ci casca gira, e chi l'ha posato riceve una spinta. */
export function wrapGift(race, k) { race.fakes.push({ id: race.nextId++, ...drop(k), life: 40 }); if (race.fakes.length > 10) race.fakes.shift(); }
export function openGifts(race) {
  race.fakes = race.fakes.filter((o) => {
    o.life -= DT; if (o.life <= 0) return false; const from = race.karts[o.owner];
    for (const k of race.karts) {
      if (k === from || mates(k, from) || k.y >= 2 || k.done !== null || k.safe > 0 || k.spin > 0 || (k.x - o.x) ** 2 + (k.z - o.z) ** 2 >= 5.3 || apart(race, k, o)) continue;
      if (hit(race, k, 'pacco', from)) { if (from.done === null && from.spin <= 0) from.boost = Math.max(from.boost, 1); emit(race, 'prank', from, { to: k.slot }); }
      race.events.push({ type: 'boom', slot: k.slot, x: o.x, z: o.z, d: o.d }); return false;
    }
    return true;
  });
}

export function useItem(race, k) {
  if (race.ball) return useInMatch(race, k);
  if (!k.item || k.roll > 0 || k.spin > 0 || race.time < 0 || k.done !== null) return;
  const item = k.item, rivals = race.karts.filter((o) => o !== k && o.done === null && !mates(k, o));
  k.item = null;
  const tail = k.place > 1 && k.place === race.karts.length;
  emit(race, 'use', k, { item });
  if (item === 'turbo') k.boost = Math.max(k.boost, 1.7);
  if (item === 'scudo') k.shield = 9;
  if (item === 'banana') {
    race.peels.push({ id: race.nextId++, ...drop(k), arm: 0.8, life: 45 });
    if (race.peels.length > 14) race.peels.shift();
  }
  if (item === 'pacco') wrapGift(race, k);
  if (item === 'colla') {
    race.glues.push({ id: race.nextId++, ...drop(k), arm: 1.5, life: 14 });
    if (k.place === race.karts.length) k.boost = Math.max(k.boost, 0.7);
  }
  if (item === 'razzo') race.rockets.push({ id: race.nextId++, d: k.dist + 3.5, lat: clamp(k.lat, 1 - race.track.halves[k.idx], race.track.halves[k.idx] - 1), owner: k.slot, life: 4.2, x: k.x, z: k.z, h: k.h });
  if (item === 'bomba') plant(race, k);
  if (item === 'fulmine') {
    race.zap = race.time + (race.track.cubi ? 45 : 20); emit(race, 'zap', k);
    for (const o of rivals) if (!blocked(race, o)) { o.small = 4.5; o.drift = 0; o.charge = 0; emit(race, 'shrink', o); }
  }
  if (item === 'vernice') for (const o of rivals) if (!blocked(race, o)) { o.paint = 5; emit(race, 'paint', o); }
  if (item === 'calamita') {
    const prey = preyOf(race, k);
    if (prey) { k.pull = 3.5; k.prey = prey.slot; } else k.boost = Math.max(k.boost, 1);
  }
  if (item === 'soffio') {
    const R = tail ? 11 : 9; let n = 0; k.gust = 0.8; emit(race, 'gust', k);
    for (const o of rivals) {
      if ((o.x - k.x) ** 2 + (o.z - k.z) ** 2 > R * R || apart(race, k, o) || blocked(race, o)) continue;
      const side = o.lat >= k.lat ? 1 : -1, i = o.idx, f = o.y > 0 ? 33 : 27;
      o.px -= race.track.tz[i] * side * f; o.pz += race.track.tx[i] * side * f; n++; emit(race, 'blown', o);
    }
    // Razzi e bombe vicini cambiano padrone: proseguono verso qualcun altro.
    for (const r of race.rockets) if (r.owner !== k.slot && Math.abs(gap(race.track, r.d, k.dist)) < 16) { r.owner = k.slot; r.life = Math.max(r.life, 2); r.d = Math.max(r.d, k.dist + 4); emit(race, 'block', k); }
    for (const b of race.bombs) if (b.owner !== k.slot && (b.x - k.x) ** 2 + (b.z - k.z) ** 2 < 196 && !apart(race, k, b)) { const { wall } = race.track.roomAt(b.d); b.owner = k.slot; b.arm = SAFE; b.roll = clamp(b.lat + (b.lat >= k.lat ? 9 : -9), 2 - wall, wall - 2); b.life = Math.min(b.life, 0.6); emit(race, 'block', k); }
    if (tail && n) k.boost = Math.max(k.boost, 0.8);
  }
  if (item === 'capogiro') {
    // Colpisce chi ti sta appena davanti; se sei primo, chi ti insegue.
    const ahead = rivals.filter((o) => o.place < k.place).sort((a, b) => b.place - a.place)[0];
    const o = ahead ?? rivals.sort((a, b) => a.place - b.place)[0];
    if (o && !blocked(race, o)) { o.dizzy = 3.2; emit(race, 'dizzy', o); }
  }
}

/** Il rivale davanti che la Calamita può agganciare. */
function preyOf(race, k) {
  const R = k.place === race.karts.length ? 50 : 35; let best = null, bd = R;
  for (const o of race.karts) if (o !== k && o.done === null && !mates(k, o)) { const g = gap(race.track, o.dist, k.dist); if (g > 1 && g < bd) { bd = g; best = o; } }
  return best;
}
/** Traino: avvicina a chi è davanti e, a contatto, gli porta via l'oggetto (o la corona). */
function pulling(race, k) {
  const o = race.karts[k.prey];
  if (k.pull <= 0 || k.spin > 0 || o.done !== null || gap(race.track, o.dist, k.dist) < -3) { k.pull = 0; k.prey = null; return; }
  const i = k.idx, s = clamp(o.lat - k.lat, -1, 1) * 4 * DT;
  k.x -= race.track.tz[i] * s; k.z += race.track.tx[i] * s;
  if ((o.x - k.x) ** 2 + (o.z - k.z) ** 2 > 30 || apart(race, k, o)) return;
  k.pull = 0; k.prey = null;
  if (blocked(race, o)) return;
  if (o.item && !k.item) { k.item = o.item; k.roll = 0; k.aiItem = 1; o.item = null; o.roll = 0; emit(race, 'robbed', o); }
  emit(race, 'steal', k, { from: o.slot, item: k.item });
  if (race.crown?.holder === o.slot) race.rule.struck(race, o, k);
}

/** Distanza con segno lungo la pista, ignorando i giri. */
export const gap = (track, a, b) => { const L = track.length; return ((((a - b) % L) + L * 1.5) % L) - L / 2; };

function drive(race, k) {
  const { track } = race, look = 9 + k.v * 0.42 / K / track.slancio, tight = !track.varied ? 1 : Math.min(track.halves[k.idx], track.roomAt(k.dist + look).half, track.roomAt(k.dist + look + 22).half) / track.half, HALF_AI = AI_LAT * track.wide * tight; // dove la strada si stringe ci si stringe anche noi, un po' prima
  const bend = track.curv[(k.idx + Math.round(look)) % track.N];
  let lat = clamp((k.aiLat + bend * 110 * track.wide) * tight, -HALF_AI, HALF_AI);
  if (race.moto) lat = corda(race, k, look);
  if (race.rule.steer) lat = race.rule.steer(race, k, lat);
  else if (k.done === null) lat = clamp(mood(race, k, lat, race.karts.filter((o) => o !== k && o.done === null && o.spin <= 0 && !mates(k, o)).map((o) => ({ o, g: gap(track, o.dist, k.dist), side: o.lat - k.lat })).filter((x) => Math.abs(x.g) < 14)), -HALF_AI - 1, HALF_AI + 1);
  for (const o of race.peels) {
    if (mates(k, race.karts[o.owner])) continue;
    const g = gap(track, o.d, k.dist);
    if (g > 0 && g < 24 && Math.abs(o.lat - lat) < 3 && sees(k, o.id)) lat = o.lat > 0 ? o.lat - 4.5 : o.lat + 4.5;
  }
  for (const o of race.glues) {
    if (mates(k, race.karts[o.owner])) continue;
    const g = gap(track, o.d, k.dist);
    if (g > -2 && g < 32 && Math.abs(o.lat - lat) < 6 && sees(k, o.id)) lat = o.lat > 0 ? o.lat - 6.5 : o.lat + 6.5;
  }
  for (const o of [...race.bombs, ...(wary(k) ? race.fakes : [])]) {
    if (o.owner === k.slot || mates(k, race.karts[o.owner])) continue; const g = gap(track, o.d, k.dist);
    if (g > 0 && g < 30 && Math.abs(o.lat - lat) < 5 && sees(k, o.id)) lat = o.lat > 0 ? o.lat - 6 : o.lat + 6;
  }
  for (const m of race.movers) {
    const g = gap(track, m.d, k.dist);
    if (g > 0 && g < 34) { const at = moverLat(m, race.time + g / Math.max(8, k.v)); if (Math.abs(at - lat) < 3.6) lat = at > 0 ? at - 5 : at + 5; }
  }
  if (race.pure) {
    for (const [i, o] of race.pozze.entries()) { const g = gap(track, o.d, k.dist); if (g > -2 && g < 40 && Math.abs(o.lat - lat) < o.wide / 2 + 1.5 && sees(k, i)) lat = o.lat > 0 ? o.lat - o.wide / 2 - 1.9 : o.lat + o.wide / 2 + 1.9; }
    lat = versoBox(race, k) ?? lat;
  }
  if (track.varied) { const edge = track.half * tight - 1.8; lat = clamp(lat, -edge, edge); }
  const way = shortcut(race, k, look), p = way ?? track.at(k.dist + look, lat);
  const err = wrap(Math.atan2(p.x - k.x, p.z - k.z) - k.h);
  if (k.item && k.roll <= 0) {
    k.aiItem -= DT;
    if (k.aiItem <= 0) {
      const straight = Math.abs(bend) < 0.012;
      const near = race.karts.some((o) => o !== k && !mates(k, o) && (o.x - k.x) ** 2 + (o.z - k.z) ** 2 < 70 && !apart(race, k, o)) || (threat(race, k)?.d ?? 99) < 14;
      const ok = { turbo: straight, calamita: !!preyOf(race, k) || k.aiItem < -8, soffio: near || k.aiItem < -12 }[k.item] ?? patience(race, k, threat(race, k)?.d ?? 99) ?? true;
      if (ok) { useItem(race, k); k.aiItem = (1 + race.rng() * 4) * CAOS[race.caos].wait * race.lv.wait; }
    }
  }
  // Con il capogiro il computer sbanda, senza finire per forza contro la barriera.
  const s = clamp(-err * 2.6, -1, 1), e = race.pure && wantsBoost(race, k, race.karts.some((o) => { if (o === k || o.done !== null) return false; const g = gap(track, o.dist, k.dist); return g > -14 && g < 26; }));
  return { e, s: k.dizzy > 0 ? clamp(s * 0.6 + Math.sin(race.time * 6) * 0.5, -1, 1) : s, g: !(Math.abs(err) > 0.75 && k.v > 18 * K), b: race.moto && race.time > 0 && frenaAuto(race, k) };
}
const AI_LAT = 5.5; // quanto si allarga il computer su una strada di larghezza normale
/** Il computer prova la scorciatoia ogni tanto, più spesso se è indietro. Restituisce il punto da seguire, o null. */
function shortcut(race, k, look) {
  const { track } = race; if (!track.cuts.length || k.done !== null) return null;
  const ahead = (c, m) => c.at(m);
  if (k.cut !== null) { const c = track.cuts[k.cut]; return ahead(c, track.along(c, k.x, k.z)[0] + Math.min(look, c.pts ? 20 : 14)); }
  for (const [i, c] of track.cuts.entries()) {
    const g = gap(track, c.d0, k.dist); if (g > 70 || g < -14) { if (k.want === i) k.want = null; continue; }
    if (k.want === null && k.tried !== k.lap && g > 40) { k.tried = k.lap; if (!race.limit && race.rng() < [0.06, 0.14, 0.24, 0.4][Math.round(((k.place - 1) / Math.max(1, race.karts.length - 1)) * 3)] * race.lv.cut * greed(k)) k.want = i; }
    if (k.want === i) { const m = track.along(c, k.x, k.z)[0]; if (c.pts) return m < -6 ? track.at(k.dist + look, c.side * (track.roomAt(k.dist + look).half - 3)) : ahead(c, m + 16); return m < -46 ? track.at(k.dist + look, -c.side * 4) : ahead(c, m + 13); } // da lontano ci si allarga, poi si segue la sua linea
  }
  return null;
}

/** Regalo o dispetto della Tribuna a un solo kart (`k` null = a tutti): vale `secondi`, sopra alle regole della gara. */
export function bestow(race, k, { effetti, secondi }) {
  for (const o of k ? [k] : race.karts) {
    if (o.done !== null) continue; const { oggetto: gift = null, ...own } = effetti, oggetto = gift && race.ball && !MATCH_ITEMS.includes(gift) ? 'turbo' : gift;
    if (oggetto) { o.item = oggetto; o.roll = 0.5; o.aiItem = 0.6 + race.rng() * 2; }
    if (Object.keys(own).length) { o.own = own; o.ownFor = secondi; }
  }
}
/** Le regole che valgono adesso per questo kart. */
export const rulesFor = (race, k) => {
  if (!k.own) return race.fx; const out = { ...race.fx };
  for (const [what, v] of Object.entries(k.own)) out[what] = what === 'specchio' ? out.specchio !== v : out[what] * v;
  return out;
};
/** Sterzo al contrario: capogiro o regola. Due insieme si annullano. */
export const mirror = (race, k) => (k.auto || k.done !== null ? 1 : (k.dizzy > 0 ? -1 : 1) * (rulesFor(race, k).specchio ? -1 : 1));

/** Aiuti facoltativi: gas automatico e sterzo che segue la strada. Chi guida resta padrone della traiettoria. */
function aided(race, k, input) {
  if (!k.aid || (!k.aid.gas && !k.aid.steer)) return input;
  const out = { s: input.s, g: input.g || (!!k.aid.gas && !input.b), b: input.b, e: input.e, mano: input.s }; // `mano`: che cosa ha chiesto davvero chi guida
  if (k.aid.steer && k.spin <= 0) {
    const { track } = race, c = k.cut === null ? null : track.cuts[k.cut], m = c && track.along(c, k.x, k.z)[0] + (c.pts ? 18 : 12), pit = race.pure && chiedeBox(race, k, input.s * mirror(race, k)), p = pit ? track.at(k.dist + 24, corsia(track).stop) : c ? c.at(m) : track.at(k.dist + 9 + k.v * 0.42 / K / track.slancio, race.moto ? tieni(race, k, 9 + k.v * 0.42 / K, input.s) : clamp(k.lat, -track.halves[k.idx] / 1.5, track.halves[k.idx] / 1.5));
    const road = clamp(-wrap(Math.atan2(p.x - k.x, p.z - k.z) - k.h) * (race.moto ? 3 : 2.4), -1, 1) * mirror(race, k);
    // Mani ferme: guida la strada. Vicino al bordo l'aiuto cresce.
    const w = Math.abs(input.s) < 0.1 ? (race.moto ? 1 : 0.85) : 0.3 + 0.45 * (c ? 0.3 : clamp((Math.abs(k.lat) - track.halves[k.idx] + 4) / 4, 0, 1));
    out.s = input.s * (1 - w) + road * w;
    // Chi derapa e allarga lo ha deciso lui: più gira dall'altra parte, meno l'aiuto lo riporta dentro la curva.
    if (k.aid.hand && k.drift && input.s * mirror(race, k) * k.drift < 0) out.s += (input.s - out.s) * Math.min(1, Math.abs(input.s));
    out.calm = Math.abs(input.s) < 0.2; // a mani ferme non si derapa
  }
  return out;
}

/** Il razzo più vicino che punta a `k`: distanza in metri e lato da cui arriva (-1 sinistra, 0 dietro, 1 destra). */
export function threat(race, k) {
  let best = null;
  for (const r of race.rockets) if (r.target === k.slot) { const d = gap(race.track, k.dist, r.d); if (d > 0 && d < (best?.d ?? 90)) best = { d, side: Math.abs(r.lat - k.lat) < 1.5 ? 0 : Math.sign(r.lat - k.lat) }; }
  return best;
}

/** Chi sta nella scia di un altro kart lanciato, dritto dietro di lui, prende velocità. */
function slipstream(race, k) {
  let lead = null, near = race.moto ? MOTO.scia.far : WAKE.far;
  if (race.time > 0 && !race.quali && !race.sicura && !k.box && k.v > TOP * 0.55 && k.spin <= 0 && !k.off && k.done === null) for (const o of race.karts) {
    if (o === k || o.v < TOP * 0.55 || o.spin > 0 || Math.abs(o.y - k.y) > 1.5 || Math.abs(o.lat - k.lat) > WAKE.wide) continue;
    const g = gap(race.track, o.dist, k.dist); if (g > WAKE.near && g < near) { near = g; lead = o.slot; }
  }
  if (lead !== null) k.wake = lead;
  k.tow = clamp(k.tow + (lead === null ? -DT / 0.45 : DT / WAKE.time), 0, 1);
  if (k.tow === 1 && !k.towed) { k.towed = true; emit(race, 'tow', k, { from: lead }); }
  if (k.tow === 0) { k.towed = false; k.wake = null; }
}
/** Quanto aiuto riceve adesso chi gioca ed è indietro rispetto al primo: cresce col distacco e arriva piano, così non si sente lo strappo. Mai per i kart del computer, che hanno già il loro passo. */
function rincorsa(race, k) {
  if (k.auto || k.done !== null || race.quali || race.ball || race.limit || race.time < 4 || k.box) return k.rinc = Math.max(0, k.rinc - DT / RIMONTA.ease);
  const first = Math.max(...race.karts.map((o) => o.dist)), late = (Math.min(first, race.laps * race.track.length) - k.dist) / (TOP * race.track.pace), want = clamp((late - RIMONTA.from) / (RIMONTA.full - RIMONTA.from), 0, 1);
  return k.rinc += clamp(want - k.rinc, -DT / RIMONTA.ease, DT / RIMONTA.ease);
}
/** Un ostacolo mobile poco più avanti: il computer resta dritto per schivarlo. */
const blockedAhead = (race, k) => race.movers.some((m) => { const g = gap(race.track, m.d, k.dist); return g > 0 && g < 45; });
/** Fine della derapata: più è durata, più spinge. Gli stessi metri a ogni TOP, altrimenti si arriva lunghi alla curva dopo. */
function release(race, k) {
  if (race.pure) { k.drift = 0; k.charge = 0; k.let = 0; return; } // sul pianeta Formula derapare serve a girare, non regala spinte
  if (k.charge > SLIDE.small) { k.boost = Math.max(k.boost, (k.charge > SLIDE.huge ? 1.7 : k.charge > SLIDE.big ? 1.1 : 0.6) / K); emit(race, 'boost', k); }
  if (k.charge > SLIDE.big) emit(race, 'slide', k);
  k.drift = 0; k.charge = 0; k.let = 0;
}
/** La barriera respinge: ci si rimbalza contro, con un po' di velocità in meno. Nessuno gira su sé stesso. `th` = verso della strada, `side` = da che lato sta il muro. */
function rebound(race, k, th, side, into) {
  const back = Math.abs(wrap(k.dir - th)) > Math.PI / 2 ? Math.PI : 0, base = wrap(th + back), W = WALLS, f = Math.min(W.most, W.least + into * W.gain) * race.fx.rimbalzo;
  k.px += Math.cos(th) * side * f; k.pz -= Math.sin(th) * side * f; k.v *= 1 - Math.min(W.dear, into * W.cost);
  k.dir = wrap(base + wrap(base - k.dir) * W.keep); k.h = wrap(k.h + wrap(k.dir - k.h) * (k.bounced > 0 ? 0.12 : 0.45));
  // Il kart accelera da solo: il muro deve rimettere il muso verso la strada, altrimenti continua a spingerci contro.
  if (!k.auto) { const out = wrap(base + side * (back ? -1 : 1) * FREE.aim); k.h = wrap(k.h + wrap(out - k.h) * FREE.pull); k.spent = true; }
  k.after = null; if (into <= W.graze) { rub(k); return; } k.drift = 0; k.charge = 0; k.let = 0; k.nudge = -side;
  if (k.bounced <= 0) { emit(race, 'bump', k, { wall: side, force: Math.min(1, into / 20) }); if (race.pure) botta(race, k, Math.min(1, into / 20)); } k.bounced = W.again; // chi resta appoggiato non fa botti a ripetizione
}

/** Una strisciata leggera non rompe la derapata a mano; restare appoggiati al muro sì, altrimenti ci si resta attaccati. */
export function rub(k) { if (k.auto || !k.drift || !k.aid?.hand || ++k.let < HAND.rubs) return; k.drift = 0; k.charge = 0; k.let = 0; }

function moveKart(race, k, input) {
  const { track } = race, c = k.stats, racing = race.time >= 0 || race.quali;
  if (race.pure) riflessi(race, k, input); const box = race.pure ? aiBox(race, k, DT, (input.mano ?? input.s) * mirror(race, k), !!input.e) : null, come = race.pure ? condizioni(race, k) : null, cap = box ? box.cap : race.sicura ? tetto(race, k) : null; if (box) input = { s: box.s, g: true, b: false, e: false };
  k.ox = k.x; k.oz = k.z; k.oh = k.h; k.oy = k.y; k.osu = k.su; const prima = k.v;
  for (const t of ['boost', 'safe', 'roll', 'shield', 'small', 'paint', 'dizzy', 'pad', 'glued', 'push', 'pull', 'gust', 'bounced']) k[t] = Math.max(0, k[t] - DT);

  if (k.own && (k.ownFor -= DT) <= 0) k.own = null;
  const flip = mirror(race, k), fx = rulesFor(race, k), grab = Math.min(track.grip, fx.aderenza) * (come?.presa ?? 1), KK = K * track.slancio, flying = k.y > 0.05;
  const s = racing ? clamp(input.s, -STEER_MAX, STEER_MAX) * flip : 0;
  k.steer += (clamp(input.s, -1, 1) * flip - k.steer) * 0.42; // ruote e testa: si vedono girare appena giri tu
  if (k.prey !== null) pulling(race, k);
  let max = TOP * track.pace * c.speed * (k.auto ? (k.pace ?? k.skill) * k.ease : 1) * fx.velocita * (race.rule.speed?.(race, k) ?? 1);
  if (come) max *= come.v * (come.prudente ? 1 - come.prudente * clamp(Math.abs(track.curv[(k.idx + Math.round((6 + k.v * 0.3) / track.step)) % track.N]) * 4, 0, 0.07) : 1);
  max *= 1 + rincorsa(race, k) * (race.pure ? RIMONTA.pure : RIMONTA.push);
  const full = max; slipstream(race, k); if (race.pure) { charge(race, k, !!input.e, DT); if (k.elec) max *= ERS.push; }
  if (k.off && k.boost <= 0 && !box) max *= 0.52;
  if (k.boost > 0) max *= 1.36;
  max *= 1 + (race.moto ? MOTO.scia.push : WAKE.push) * k.tow;
  if (!track.flat) max *= clamp(1 - track.rise[k.idx] * Math.cos(k.h - Math.atan2(track.tx[k.idx], track.tz[k.idx])) * 0.8, 0.86, 1.14); // in salita si fatica, in discesa si vola
  if (k.small > 0) max *= 0.74;
  if ((k.paint > 0 || fx.specchio) && k.auto) max *= 0.9;
  if (k.pull > 0) max = Math.max(max, 39 * K * track.pace);
  if (k.glued > 0) max = Math.min(max, GLUE_SPEED);
  if (cap !== null && !box) max = Math.min(max, cap); // dietro la safety car

  if (k.spin > 0) {
    k.spin = Math.max(0, k.spin - DT);
    k.v -= k.v * (k.caduta ? 1.5 : 2.6) * DT;
  } else if (racing && race.moto) inSella(race, k, input, s, max, cap, come);
  else if (racing) {
    // Derapata a mano: tenendo il tasto mentre si sterza. Finché si tiene si carica, lasciandolo parte la spinta. Senza sterzo lo stesso tasto frena.
    const hand = !!k.aid?.hand && !k.auto && k.done === null, quick = k.v > full * HAND.speed && !flying && k.glued <= 0; k.held = input.b ? k.held + DT : 0;
    if (hand) {
      if (!input.b) k.spent = k.slid = false; // dopo una botta contro il muro bisogna rilasciare, prima di derapare ancora
      if (!k.drift && !k.spent && !k.slid && input.b && quick && !k.off && Math.abs(s) > HAND.steer) { k.drift = Math.sign(s); k.slid = true; k.charge = 0; k.let = 0; if (!race.pure) { k.vy = HAND.hop * K; k.air = 0; } emit(race, 'drift', k); }
      else if (k.drift && (!input.b || k.v < TOP * HAND.least)) { letGo(k, s); release(race, k); } // il verso resta quello finché si tiene il tasto: il volante corregge soltanto
    }
    // Derapata automatica: parte da sola entrando in curva a tutta velocità. Finisce raddrizzando, frenando o quando la curva è finita.
    const bend = k.cut !== null ? 0 : track.curv[(k.idx + Math.round((4 + k.v * 0.2 / KK) / track.step)) % track.N], side = Math.sign(s);
    if (!hand && !k.drift && !flying && !k.off && k.glued <= 0 && !input.b && input.g && !input.calm && Math.abs(s) > SLIDE.steer && bend * side > SLIDE.bend && k.v > full * SLIDE.speed && !(k.auto && blockedAhead(race, k))) { k.drift = side; k.charge = 0; k.let = 0; emit(race, 'drift', k); }
    if (k.drift && !hand) {
      k.let = s * k.drift < 0.1 || (bend * k.drift < SLIDE.out && track.curv[k.idx] * k.drift < SLIDE.out) ? k.let + DT : 0;
      if (input.b || k.let > 0.14 || k.v < TOP * 0.45) release(race, k);
    }
    const slide = hand && (k.drift !== 0 || k.spent || k.slid || (input.b && Math.abs(s) > HAND.steer && k.v > 0)), gas = input.g || slide, brake = input.b && !slide; // chi tiene Derapa e sterza va piano? intanto accelera
    if (hand && brake && quick && k.held < HAND.wait) { /* il dito è appena sceso: si aspetta di vedere se sterza */ }
    else if (gas && !brake) {
      const rate = k.v > max ? (k.glued > 0 ? 5 : 1.9) : k.boost > 0 || k.pull > 0 ? 4.5 : k.elec ? ERS.rate : (k.tow > 0.3 ? 2.2 : 0.95 * c.accel) * (come ? spunto(race, k) : 1);
      k.v += (max - k.v) * rate * DT;
    } else if (brake) k.v = Math.max(-9, k.v - 42 * KK * (come?.freno ?? 1) * DT);
    else k.v -= k.v * 0.9 * DT;
    if (race.pro && !k.auto && !k.scatto && race.time < 1.8) k.v = 0;
    if (k.limite != null && !box) k.v = Math.min(k.v, k.limite);
    if (cap !== null && k.v > cap) k.v = Math.max(cap, k.v - (box ? 46 : 26) * K * DT);

    const speed = Math.abs(k.v), rush = clamp(speed / TOP, 0, 1), grip = clamp(speed / 9, 0, 1) * (1 + (0.7 * KK - 1) * rush); // da lanciati si gira meno, ma lo stesso raggio a ogni TOP
    let turn = exitSteer(k, s) * 1.95 * c.turn * fx.sterzo * grip * Math.sign(k.v || 1);
    if (k.drift) {
      const inward = s * k.drift;             // -1 allarga, +1 stringe
      turn = k.drift * (hand ? carve(inward) : 0.12 + 1.5 * inward) * KK * c.turn * Math.min(1.15, fx.sterzo);
      if (!race.pure) k.charge += DT * K * (0.75 + 0.45 * Math.max(0, inward));
    }
    if (!track.flat) turn *= 1 + clamp(-track.tilt[k.idx] * Math.sign(turn) * 1.2, 0, 0.25); // la curva inclinata tiene il kart
    k.h = wrap(k.h - turn * (flying ? 0.35 : 1) * DT);
  }
  k.dir = wrap(k.dir + wrap(k.h - k.dir) * Math.min(1, (k.spin > 0 ? 0 : flying ? (fx.gravita * track.gravity < 1 ? 1.6 : 0) : race.moto ? 14 : mix(9 * grab, 3.4 * Math.sqrt(grab), sliding(k)) * KK) * DT));

  k.x += (Math.sin(k.dir) * k.v + k.px) * DT;
  k.z += (Math.cos(k.dir) * k.v + k.pz) * DT;
  k.px -= k.px * 5 * DT; k.pz -= k.pz * 5 * DT; k.nudge = (k.nudge ?? 0) * 0.9;
  place(race, k); enterCut(race, k);

  if (k.cut !== null) follow(race, k);
  else if (Math.abs(k.lat) > track.walls[k.idx] - 1.2) {
    const side = Math.sign(k.lat), over = Math.abs(k.lat) - (track.walls[k.idx] - 1.2), i = k.idx;
    k.x += track.tz[i] * side * over; k.z -= track.tx[i] * side * over;
    const th = Math.atan2(track.tx[i], track.tz[i]), rel = wrap(k.dir - th);
    const into = -Math.sin(rel) * side * k.v / K; // velocità contro la barriera
    if (into > 0) {
      const lost = track.cuts.some((c) => { const [m] = track.along(c, k.x, k.z); return side === c.side && m > -12 && m < 26; }); if (lost && into > 7 && k.missed !== k.lap) { k.missed = k.lap; k.want = null; emit(race, 'cutmiss', k); }
      if (!box && !(race.moto && k.spin <= 0 && muro(race, k, into))) rebound(race, k, th, side, into);
    }
    place(race, k);
  }
  jump(race, k);
  if (race.moto) motoDopo(race, k, prima, DT);
  k.off = !k.box && k.y <= 0 && (k.pit || (k.cut !== null ? k.rough : Math.abs(k.lat) > track.halves[k.idx] + 0.4));
  if (k.off && racing) lasts(k, 'grass');

  if (!racing) return;
  const facing = Math.cos(wrap(k.h - (k.cut !== null ? track.cuts[k.cut].at(track.along(track.cuts[k.cut], k.x, k.z)[0]).h : Math.atan2(track.tx[k.idx], track.tz[k.idx]))));
  k.wrong = facing < -0.35 && k.v > 4 ? k.wrong + DT : 0;
  k.stuck = input.g && !box && k.spin <= 0 && Math.abs(k.v) < 2.5 && race.time > 2 ? k.stuck + DT : 0;
  if (!k.auto && k.done === null && !race.ball && !box && k.spin <= 0 && k.glued <= 0 && race.time > 2) { if (k.ax === undefined || Math.hypot(k.x - k.ax, k.z - k.az) > FREE.within) { k.ax = k.x; k.az = k.z; k.still = 0; } else if ((k.still += DT) > FREE.wait && k.aid?.gas) { k.still = 0; k.stuck = 9; } }
  if (k.stuck > 2) {
    k.cut = k.want = null; const p = track.at(k.dist, 0);
    Object.assign(k, { x: p.x, z: p.z, h: p.h, dir: p.h, ox: p.x, oz: p.z, oh: p.h, y: 0, oy: 0, vy: 0, su: 0, osu: 0, pend: 0, v: 6, stuck: 0, safe: 1.5 });
    place(race, k); race.events.push({ type: 'respawn', slot: k.slot });
  }
}

/** Un passo in sella a una moto: ci si piega, si frena davvero, e in curva si passa solo fino a dove tengono le gomme (moto.js). */
function inSella(race, k, input, s, max, cap, come) {
  k.presa = come.presa; k.fondo = come.fondo; k.frenano = come.freno; const aiuto = !input.b && !k.auto && k.done === null && k.aid?.brake !== false && frenaAiuto(race, k, input), brake = input.b || aiuto, speed = Math.abs(k.v); k.held = input.b ? k.held + DT : 0; k.aiutato = aiuto;
  if (brake) k.v = Math.max(aiuto || k.auto ? 0 : -4, k.v - frenata(k, come.freno, aiuto) * DT);
  else if (input.g) { const G = MOTO.gas, rate = (k.v > max ? 1.5 : k.elec ? ERS.rate * 0.7 : (k.tow > 0.3 ? 1.9 : G.rate * k.stats.accel) * spunto(race, k)); k.v += Math.min((max - k.v) * rate, (k.elec ? 1.35 : 1) * G.max) * DT; }
  else k.v -= k.v * 0.7 * DT;
  if (cap !== null && k.v > cap) k.v = Math.max(cap, k.v - 30 * DT);
  k.frena += ((brake && speed > 4 ? 1 : 0) - k.frena) * Math.min(1, DT * 9);
  let turn = piega(k, s, DT) * (0.94 + 0.06 * k.stats.turn); if (!race.track.flat) turn *= 1 + clamp(-race.track.tilt[k.idx] * Math.sign(turn) * 1.2, 0, 0.25); // la curva inclinata tiene la moto
  k.h = wrap(k.h - turn * DT);
}

/**
 * Salti modellati nella strada (salti.js): `k.y` resta l'altezza da terra e `k.su` è quanto la terra lì sta sopra la strada. Sul ciglio si stacca, giù da un gradino si cade, per il resto le ruote seguono il suolo.
 */
function leap(race, k) {
  const { track } = race, L = track.length, c = k.cut === null ? null : track.along(track.cuts[k.cut], k.x, k.z), d = c ? c[0] : k.dist, lat = c ? c[1] : k.lat, was = k.su, went = k.onCut === k.cut ? d - k.wasAt : 0; let up = 0, pend = 0, fly = null, hole = null; const dip = k.pit;
  for (const l of track.leaps) {
    if (l.cut !== k.cut) continue; const s = (c ? d - l.d : (((d - l.d) % L) + L + 40) % L - 40) - l.skew * (lat - l.lat); if (s > l.len + 6 || s < 0 || (l.w && Math.abs(lat - l.lat) > l.w / 2)) continue;
    const x = lat - l.lat, h = l.at(s, x); if (h > up) { up = h; pend = (l.at(s + 0.4, x) - h) / 0.4; } if (l.pit && s > l.pit[0] && s < l.pit[1]) hole = l;
    if (k.y <= 0.02 && went > 0 && went < 6) for (const at of l.lips) if (s >= at && s - went < at) { const top = l.at(at - 0.01, x); if (top > 0.2) { const on = !l.ritmo || erutta(l, race.time); fly = { top, vy: on ? Math.min(l.most, k.v * l.kick) : Math.min(2, k.v * 0.05), getto: on && l.most > 12 }; } }
  }
  k.wasAt = d; k.onCut = k.cut; k.su = up; k.pend = Math.max(-0.6, Math.min(0.6, pend));
  k.pit = !!hole && !fly && k.y <= 0.05 && was - up <= 0.35; if (k.pit && !dip && hole.acqua) emit(race, 'pozza', k, { x: k.x, z: k.z }); // chi stacca adesso il fondo non lo tocca
  if (fly) { k.y = Math.max(0, fly.top - up); k.vy = fly.vy; k.air = 0; if (k.y > 0 || k.vy > 0) emit(race, 'stacco', k, fly.getto ? { getto: true } : undefined); }
  else if (k.y > 0.02) k.y = Math.max(0.001, k.y + was - up);
  else if (was - up > 0.35) { k.y = was - up; k.vy = 0; k.air = 0; }
}
/** Rampe, volo e strisce turbo. */
function jump(race, k) {
  const { track } = race; if (track.leaps.length) leap(race, k);
  let ground = 0;
  for (const r of track.ramps) {
    const g = gap(track, k.dist, r.d);
    if (g >= 0 && g <= RAMP.len && Math.abs(k.lat - r.lat) < r.w / 2 + 0.6) ground = (g / RAMP.len) * RAMP.h;
  }
  if (ground > 0 && k.y <= ground + 0.05) { k.y = ground; k.vy = clamp(k.v * 0.3, 0, 10.5 * K); k.air = 0; } // con la gravità di sotto: a ogni TOP si vola alti e lontani uguale, così si atterra prima della curva
  else if (k.y > 0 || k.vy > 0) {
    k.vy -= GRAVITY * K * K * track.gravity * rulesFor(race, k).gravita * DT; k.y += k.vy * DT; k.air += DT; lasts(k, 'air');
    if (k.y <= 0) {
      // Un salto vero regala una spinta all'atterraggio.
      if (k.air > 0.45 / K && k.spin <= 0) { k.boost = Math.max(k.boost, 0.55); emit(race, 'land', k); }
      k.y = 0; k.vy = 0; k.air = 0;
    }
  }
  // Correnti: finché ci si sta dentro spingono.
  if (track.correnti.length && race.time > 0) { let dentro = false; if (k.cut === null && k.y < 4) for (const c of track.correnti) { const d = ((k.dist % track.length) + track.length) % track.length; if (d > c.d0 && d < c.d1 && Math.abs(k.lat - c.lat) < c.w) dentro = true; } if (dentro) { if (!k.corrente) emit(race, 'boost', k, { pad: true }); k.boost = Math.max(k.boost, 0.25); } k.corrente = dentro; }
  if (k.y > 0.3 || race.time < 0 || k.pad > 0) return;
  if (k.cut === null) for (const p of track.pads) if (Math.abs(gap(track, k.dist, p.d)) < 3 && Math.abs(k.lat - p.lat) < 2.8) { k.boost = Math.max(k.boost, 0.9); k.pad = 1; emit(race, 'boost', k, { pad: true }); }
}

/** Mezza larghezza a `s` metri dall'inizio: l'ingresso è a imbuto, così basta puntarla bene. */
const mouth = (s, c) => c.half + 2.6 * clamp((14 - s) / 14, 0, 1);
/** Si imbocca uscendo dalla strada nel punto giusto, con il muso nella direzione giusta. */
function enterCut(race, k) {
  if (k.cut !== null || k.spin > 0) return; const { track } = race;
  for (const [i, c] of track.cuts.entries()) {
    if (k.lat * c.side < track.halves[k.idx] - 1 || k.v < 6) continue; const [s, n] = track.along(c, k.x, k.z), turn = Math.abs(wrap(k.dir - c.h));
    // Dove il sentiero si stacca piano dalla strada basta essere fuori dall'asfalto davanti all'imbocco: non serve puntarlo.
    const mild = c.pts && s > -14 && s < 20 && Math.abs(n) < mouth(s, c) + 2 && turn < 0.8 && k.lat * c.side > track.halves[k.idx] + 0.3;
    if (mild || s > -3 && s < 22 && Math.abs(n) < mouth(s, c) + 0.4 && turn < 0.7 && turn < Math.abs(wrap(k.dir - Math.atan2(track.tx[k.idx], track.tz[k.idx])))) { k.cut = i; k.cutAt = race.time; k.scrapes = 0; if (k.auto || !k.aid?.hand) { k.drift = 0; k.charge = 0; } return; }
  }
}
/** Dentro la scorciatoia: la distanza percorsa scorre più in fretta di quella sull'asfalto. Fuori dalla fascia centrale si rallenta come sull'erba. */
function follow(race, k) {
  const { track } = race, c = track.cuts[k.cut]; let [s, n] = track.along(c, k.x, k.z);
  const edge = mouth(s, c) - 0.9;
  const here = c.at(clamp(s, 0, c.len)), room = track.halves[k.idx];
  if (Math.abs(n) > edge && Math.abs(k.lat) > room + 1.5) {
    const side = Math.sign(n), over = Math.abs(n) - edge; k.x -= -here.fz * side * over; k.z -= here.fx * side * over; n -= side * over;
    const rel = wrap(k.dir - here.h), into = -Math.sin(rel) * side * k.v / K;
    if (into > 0) { if (into > 7) { emit(race, 'bump', k); k.scrapes++; } k.v *= 1 - Math.min(0.4, into * 0.02); k.dir = wrap(here.h + (Math.abs(rel) > Math.PI / 2 ? Math.PI : 0)); k.h = wrap(k.h + wrap(k.dir - k.h) * (k.auto ? 0.15 : FREE.pull)); if (!k.auto) { k.spent = true; if (into > WALLS.graze) { k.drift = 0; k.charge = 0; } else rub(k); } }
  }
  k.rough = Math.abs(n) > c.clean && Math.abs(k.lat) > room + 0.4;
  if (c.pads.some((f) => Math.abs(s - c.len * f) < 3) && Math.abs(n) < c.padWide && k.pad <= 0 && k.y < 0.3) { k.boost = Math.max(k.boost, 1.1); k.pad = 1; emit(race, 'boost', k, { pad: true }); }
  const at = clamp(s / c.len, 0, 1) * (c.d1 - c.d0) + c.d0, i = Math.round(at / track.step) % track.N; let di = i - k.idx; if (di > track.N / 2) di -= track.N; else if (di < -track.N / 2) di += track.N;
  k.base += di; k.idx = i; k.dist = k.base * track.step; k.lat = (k.x - track.x[i]) * -track.tz[i] + (k.z - track.z[i]) * track.tx[i];
  if (s > c.len - 1) { k.cut = k.want = null; place(race, k); const sec = race.time - k.cutAt; if (k.scrapes < 3 && sec < c.len / (15 * K)) emit(race, 'cut', k, { sec }); } // chi l'ha fatta tutta strisciando non l'ha centrata
  else if (s < -6) { k.cut = k.want = null; place(race, k); }
}

function place(race, k) {
  if (k.cut !== null) return;
  const { track } = race, old = k.idx, i = track.locate(k.x, k.z, old);
  const dx = k.x - track.x[i], dz = k.z - track.z[i], before = k.dist;
  let di = i - old;
  if (di > track.N / 2) di -= track.N; else if (di < -track.N / 2) di += track.N;
  k.base = (k.base ?? Math.round(k.dist / track.step)) + di;
  k.idx = i;
  k.lat = dx * -track.tz[i] + dz * track.tx[i];
  k.dist = k.base * track.step + clamp(dx * track.tx[i] + dz * track.tz[i], -1, 1);
  for (const f of track.falls) if (k.done === null && Math.floor((k.dist - f) / track.length) > Math.floor((before - f) / track.length)) emit(race, 'cascata', k, { x: k.x, z: k.z, d: k.dist });
}

function collide(race) {
  const { track } = race, ks = race.karts, reach = (race.moto ? 2 : 2.7) * (1 + (race.fx.scala - 1) * 0.8);
  for (let a = 0; a < ks.length; a++) for (let b = a + 1; b < ks.length; b++) {
    const A = ks[a], B = ks[b], dx = B.x - A.x, dz = B.z - A.z, far = track.long > 1 ? (dx * track.tx[A.idx] + dz * track.tz[A.idx]) * (1 - 1 / track.long) : 0, d = Math.hypot(dx - far * track.tx[A.idx], dz - far * track.tz[A.idx]) || 0.01; // le monoposto sono lunghe: nel verso della strada si toccano prima
    if (A.protettoFino > race.time || B.protettoFino > race.time || A.box || B.box) continue; // in corsia box non ci si tocca
    if (d >= reach || Math.abs(A.y - B.y) > 1.3 || Math.abs(track.hy[A.idx] - track.hy[B.idx]) > 5) continue; // più di cinque metri: uno passa sopra il ponte, l'altro sotto
    // Chi è rimpicciolito viene travolto da chi non lo è.
    if ((A.small > 0) !== (B.small > 0) && !mates(A, B)) hit(race, A.small > 0 ? A : B, 'travolto', A.small > 0 ? B : A);
    // Sportellata: ci si allarga di lato, il più leggero di più. Nessuno gira su sé stesso e nessuno perde velocità; chi viene tamponato prende una spintina.
    const nx = (dx - far * track.tx[A.idx]) / d, nz = (dz - far * track.tz[A.idx]) / d, m = A.stats.mass + B.stats.mass, wa = B.stats.mass / m, wb = A.stats.mass / m, over = reach - d, tx = track.tx[A.idx], tz = track.tz[A.idx];
    const across = nx * -tz + nz * tx, along = nx * tx + nz * tz, side = Math.abs(across) > 0.12 ? Math.sign(across) : -Math.sign(A.lat + B.lat) || 1, wide = Math.max(Math.abs(across), 0.55) * side;
    const closing = (Math.sin(A.dir) * A.v - Math.sin(B.dir) * B.v) * nx + (Math.cos(A.dir) * A.v - Math.cos(B.dir) * B.v) * nz;
    const slip = (k, n) => { k.x += -tz * n; k.z += tx * n; }, [front, fw] = along > 0 ? [B, 1] : [A, -1]; // `fw`: verso in cui sta chi è davanti
    slip(A, -wide * over * wa); slip(B, wide * over * wb); const ahead = over * Math.abs(along) * 0.5; if (front.v > -1) { front.x += tx * ahead; front.z += tz * ahead; }
    if (mates(A, B)) {
      // Spinta amica: chi tampona da dietro il compagno lo lancia avanti.
      const [rear, first, f] = A.dist < B.dist ? [A, B, 1] : [B, A, -1], head = (Math.sin(rear.dir) * nx + Math.cos(rear.dir) * nz) * f;
      if (closing > 1.5 && head > 0.6 && first.push <= 0 && first.spin <= 0 && first.done === null) { first.boost = Math.max(first.boost, 0.9); first.push = 4; emit(race, 'push', first, { by: rear.slot }); }
      continue;
    }
    race.rule.touch?.(race, A, B, (k) => blocked(race, k));
    const kick = (3 + clamp(closing, 0, 14) * 0.3) * race.fx.rimbalzo * Math.max(A.own?.rimbalzo ?? 1, B.own?.rimbalzo ?? 1);
    /** Porta la spinta di lato di `k` almeno a `want`, senza sommarla a ogni passo del contatto. */
    const shove = (k, dir, want) => { const has = (k.px * -tz + k.pz * tx) * dir, add = Math.max(0, want - has) * dir; k.px += -tz * add; k.pz += tx * add; k.nudge = dir; };
    shove(A, -side, kick * 2 * wa); shove(B, side, kick * 2 * wb);
    if (closing > 2 && Math.abs(along) > 0.6) { const has = front.px * tx + front.pz * tz, add = Math.max(0, Math.min(closing, 10) * 0.35 - has); front.px += tx * add; front.pz += tz * add; }
    // Il botto si sente e si conta una volta per contatto, a chi è andato addosso.
    const pair = a * 16 + b, last = race.rubs.get(pair) ?? -9; race.rubs.set(pair, race.time);
    if (closing > 2.5 && race.time - last > 0.4) { const at = (k, f) => (Math.sin(k.dir) * nx + Math.cos(k.dir) * nz) * k.v * f, [who, other] = at(A, 1) > at(B, -1) ? [A, B] : [B, A]; emit(race, 'bump', who, { other: other.slot, force: Math.min(1, closing / 14) }); if (race.pure) botta(race, who, Math.min(1, closing / 14)); }
  }
}

/** Avanza di un passo. `inputs[slot]` = { s, g, b, e } per chi guida davvero; `e` = boost elettrico, solo sul pianeta Formula. */
export function step(race, inputs) {
  if (race.ball) return stepMatch(race, inputs);
  const { track } = race;
  const before = race.time;
  if (race.rossa > 0) { race.rossa -= DT; if (race.rossa <= 0) race.verde = race.time + 3; return; }
  race.time += DT;
  if (before < 0 && race.time >= 0) emit(race, 'go');

  if (race.pure) weekendTick(race);
  if (race.pro) controllo(race);
  const was = race.pure ? race.karts.map((k) => k.dist) : null, lead = Math.max(...race.karts.filter((k) => k.human && !k.auto).map((k) => k.dist), -Infinity);
  for (const k of race.karts) {
    const auto = k.auto || k.done !== null;
    if (auto && lead > -Infinity && !race.pure) k.pace = k.skill * clamp(1 + (lead - k.dist) * 0.002, ...race.lv.leash);
    moveKart(race, k, auto || (race.quali && race.time < 0) ? drive(race, k) : aided(race, k, inputs[k.slot] ?? IDLE));
  }
  if (race.time > 0 && !race.quali) collide(race);
  moveMovers(race);
  if (race.time > 0) for (const m of race.movers) for (const k of race.karts) {
    if (k.y < 1.2 && (k.x - m.x) ** 2 + (k.z - m.z) ** 2 < 5.8 && !apart(race, k, m)) hit(race, k, 'mover');
  }

  if (race.time > 0 && !(race.limit && race.time >= race.limit)) race.rule.tick?.(race, DT);
  if (race.limit) {
    if (before < race.limit - LAST && race.time >= race.limit - LAST) emit(race, 'lastcall');
    if (before < race.limit && race.time >= race.limit) { emit(race, 'timeup'); for (const k of race.karts) { k.done = race.limit; k.item = null; } }
  }
  for (const b of race.boxes) {
    b.off = Math.max(0, b.off - DT);
    if (b.off > 0) continue;
    for (const k of race.karts) if ((b.y ? Math.abs(k.su + k.y + 0.6 - b.y) < 2 : k.y < 2) && (k.x - b.x) ** 2 + (k.z - b.z) ** 2 < 5.3 && !apart(race, k, b)) {
      b.off = CAOS[race.caos].back;
      if (!k.item && k.done === null) { k.item = giveItem(race, k); k.roll = CAOS[race.caos].roll; k.aiItem = (1.2 + race.rng() * 3) * CAOS[race.caos].wait; emit(race, 'pickup', k); }
      else race.events.push({ type: 'boxpop', slot: k.slot }); // aveva già un oggetto: la scatola si rompe e basta
      break;
    }
  }
  raccogli(race, DT, apart);
  race.peels = race.peels.filter((o) => {
    o.life -= DT; o.arm -= DT;
    if (o.life <= 0) return false;
    for (const k of race.karts) if (!(k.slot === o.owner && o.arm > 0) && !mates(k, race.karts[o.owner]) && k.y < 0.5 && (k.x - o.x) ** 2 + (k.z - o.z) ** 2 < 4.4 && !apart(race, k, o) && hit(race, k, 'banana', race.karts[o.owner])) return false;
    return true;
  });
  race.glues = race.glues.filter((o) => {
    o.life -= DT; o.arm -= DT;
    if (o.life <= 0) return false;
    for (const k of race.karts) {
      if ((k.slot === o.owner && o.arm > 0) || mates(k, race.karts[o.owner]) || k.y >= 0.5 || k.safe > 0 || (k.x - o.x) ** 2 + (k.z - o.z) ** 2 > GLUE ** 2 || apart(race, k, o)) continue;
      if (blocked(race, k)) return false; // lo scudo si consuma e ripulisce la macchia
      if (k.glued <= 0) emit(race, 'glue', k);
      k.glued = GLUE_TIME; k.drift = 0; k.charge = 0;
    }
    return true;
  });
  openGifts(race);
  race.bombs = race.bombs.filter((b) => {
    b.life -= DT; b.arm -= DT; b.vy -= GRAVITY * DT; b.y += b.vy * DT; if (b.y < 0.7) { b.y = 0.7; b.vy = Math.abs(b.vy) * 0.3; }
    if (b.roll !== undefined) { b.lat += (b.roll - b.lat) * Math.min(1, 7 * DT); const p = track.at(b.d, b.lat); b.x = p.x; b.z = p.z; } // spazzata dal Soffio
    const near = race.karts.some((k) => k.slot !== b.owner && !mates(k, race.karts[b.owner]) && (k.x - b.x) ** 2 + (k.z - b.z) ** 2 < TRIP ** 2 && Math.abs(k.y - b.y) < 1.8 && !apart(race, k, b));
    if (!near && b.life > 0) return true;
    // Chi la posa e resta lì vicino, passato il primo secondo, salta anche lui.
    for (const k of race.karts) if (!(k.slot === b.owner && b.arm > 0) && !mates(k, race.karts[b.owner]) && (k.x - b.x) ** 2 + (k.z - b.z) ** 2 < BLAST ** 2 && !apart(race, k, b)) hit(race, k, undefined, race.karts[b.owner]);
    emit(race, 'boom', race.karts[b.owner], { x: b.x, z: b.z, d: b.d, big: true });
    return false;
  });
  race.rockets = race.rockets.filter((r) => {
    r.life -= DT; r.d += ROCKET_SPEED * race.track.slancio * DT;
    let target = null, tg = 90;
    for (const k of race.karts) {
      if (k.slot === r.owner || mates(k, race.karts[r.owner])) continue;
      const g = gap(track, k.dist, r.d);
      if (g > -2 && g < tg) { tg = g; target = k; }
    }
    r.target = target?.slot ?? null;
    if (target) r.lat += clamp(target.lat - r.lat, -16 * K * DT, 16 * K * DT);
    if (track.varied) { const { half } = track.roomAt(r.d); r.lat = clamp(r.lat, 1 - half, half - 1); }
    const p = track.at(r.d, r.lat);
    r.x = p.x; r.z = p.z; r.h = p.h;
    if (target && (target.x - r.x) ** 2 + (target.z - r.z) ** 2 < 6.5 && !apart(race, target, r)) { hit(race, target, undefined, race.karts[r.owner]); emit(race, 'boom', target, { x: r.x, z: r.z, d: r.d }); return false; }
    return r.life > 0;
  });

  for (const k of race.karts) {
    const lap = clamp(Math.floor(k.dist / track.length) + 1, 1, race.laps);
    const end = was ? clockKart(race, k, was[k.slot], DT) : null; if (was) dopo(race, k, was[k.slot], DT);
    if (lap > k.lap) { k.lap = lap; emit(race, 'lap', k, { lap }); }
    if (k.done === null && k.dist >= race.laps * track.length) {
      if (race.obbligo && !k.soste) { k.pen += 20; emit(race, 'penalita', k, {sec:20}); }
      k.done = (end ?? race.time) + (k.pen ?? 0); k.item = null; if (race.quali) k.giro = k.tm.last;
      if (k.human && race.firstDone === null) race.firstDone = race.time;
      emit(race, 'finish', k);
    }
  }
  const order = standings(race);
  order.forEach((k, i) => {
    if (race.time > 5 && i + 1 < k.place && k.done === null && !race.quali) emit(race, i ? 'overtake' : 'lead', k);
    k.place = i + 1;
    if (race.time > 5 && k.done === null) { k.worst = Math.max(k.worst, k.place); if (!i) lasts(k, 'first'); if (i === order.length - 1) lasts(k, 'last'); }
  });

  const humans = race.karts.filter((k) => k.human), waiting = (humans.length ? humans : race.karts).filter((k) => k.done === null);
  if (!race.over && ((!waiting.length && race.time > Math.max(...race.karts.map((k) => k.done ?? 0)) + 2.5)
    || (race.firstDone !== null && race.time > race.firstDone + (race.quali ? 25 : 40)))) race.over = true;
}

export function standings(race) {
  if (race.ball) return matchTable(race);
  // A tempo contano i punti; a pari punti chi ha fatto più strada.
  if (race.limit) return [...race.karts].sort((a, b) => Math.floor(b.pts) - Math.floor(a.pts) || b.dist - a.dist);
  if (race.quali) return [...race.karts].sort((a, b) => (a.giro ?? Infinity) - (b.giro ?? Infinity) || b.dist - a.dist);
  return [...race.karts].sort((a, b) => Number(!!a.squalificato) - Number(!!b.squalificato) || (a.done ?? Infinity) - (b.done ?? Infinity) || b.dist - a.dist);
}
