import { CHARS } from './characters.js';

export const DT = 1 / 60;
export const LAPS = 3;
export const COUNTDOWN = 3.6;
const TOP = 33;             // velocità massima di base, m/s
const BOX_AT = [0.13, 0.38, 0.6, 0.84];
const BOX_LAT = [-6, -2, 2, 6];
const ROCKET_SPEED = 60;
const GRAVITY = 22;
export const RAMP = { len: 4.6, h: 1.4 };
export const BLAST = 7.5;        // raggio della bomba
export const GLUE = 4.5;         // raggio della colla
const GLUE_SPEED = 19, GLUE_TIME = 1.6, LEAP_SPEED = 38;
export const POINTS = [10, 7, 5, 3];
/** Probabilità relativa di ogni oggetto: [per chi è primo, per chi è ultimo]. */
const CHANCES = {
  olio: [22, 4], colla: [13, 2], molla: [6, 11], scudo: [26, 8], bomba: [16, 15], vernice: [14, 13], capogiro: [8, 13], razzo: [6, 18], turbo: [6, 20], fulmine: [0, 10],
};

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export const IDLE = Object.freeze({ s: 0, g: false, b: false });

/** entries: 4 voci { char, name, human, team, aid } in ordine di griglia. team 0/1 solo nella Sfida a Coppie; aid = aiuti { gas, steer }. */
export function makeRace(track, entries, { laps = LAPS, rng = Math.random } = {}) {
  const race = { track, laps, rng, time: -COUNTDOWN, karts: [], boxes: [], oils: [], glues: [], rockets: [], bombs: [], movers: [], zap: 0, events: [], over: false, firstDone: null, nextId: 1 };
  entries.forEach((e, i) => {
    const d = -(7 + i * 5.5), lat = i % 2 ? 3.6 : -3.6, p = track.at(d, lat);
    race.karts.push({
      slot: i, char: e.char, stats: CHARS.find((c) => c.id === e.char), name: e.name, human: e.human, auto: !e.human, team: e.team ?? null, aid: e.aid ?? null, push: 0,
      x: p.x, z: p.z, h: p.h, dir: p.h, v: 0, px: 0, pz: 0, ox: p.x, oz: p.z, oh: p.h,
      idx: track.locate(p.x, p.z, track.N - Math.round(-d / track.step)), dist: d, lat, lap: 1, place: i + 1,
      y: 0, oy: 0, vy: 0, air: 0, shield: 0, small: 0, paint: 0, dizzy: 0, pad: 0, glued: 0, leap: 0,
      boost: 0, drift: 0, charge: 0, spin: 0, safe: 0, item: null, roll: 0, off: false, wrong: 0, stuck: 0,
      done: null, steer: 0, aiLat: (rng() - 0.5) * 8, aiItem: 0, skill: 0.92 + rng() * 0.045,
    });
  });
  for (const f of BOX_AT) for (const lat of BOX_LAT) {
    const d = f * track.length, p = track.at(d, lat);
    race.boxes.push({ x: p.x, z: p.z, d, lat, off: 0 });
  }
  moveMovers(race);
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

/** Compagni di squadra: i loro oggetti non si fanno male a vicenda. */
export const mates = (a, b) => a !== b && a.team !== null && a.team === b.team;
const emit = (race, type, kart, extra) => race.events.push({ type, slot: kart?.slot, ...extra });

function giveItem(race, k) {
  const behind = (k.place - 1) / (race.karts.length - 1);
  const w = Object.entries(CHANCES).map(([id, [first, last]]) => [id, id === 'fulmine' && race.time < race.zap ? 0 : first + (last - first) * behind]);
  let r = race.rng() * w.reduce((a, [, n]) => a + n, 0);
  for (const [id, n] of w) if ((r -= n) < 0) return id;
  return 'turbo';
}

/** Lo scudo assorbe un solo colpo, di qualunque tipo. */
function blocked(race, k) {
  if (k.shield <= 0) return false;
  k.shield = 0; k.safe = Math.max(k.safe, 0.8); emit(race, 'block', k);
  return true;
}
function hit(race, k, by) {
  if (k.spin > 0 || k.safe > 0 || blocked(race, k)) return false;
  k.spin = 1.1; k.safe = 2.6; k.boost = 0; k.drift = 0; k.charge = 0;
  emit(race, 'hit', k, { by });
  return true;
}

export function useItem(race, k) {
  if (!k.item || k.roll > 0 || k.spin > 0 || race.time < 0 || k.done !== null) return;
  const item = k.item, rivals = race.karts.filter((o) => o !== k && o.done === null && !mates(k, o));
  k.item = null;
  emit(race, 'use', k, { item });
  if (item === 'turbo') k.boost = Math.max(k.boost, 1.7);
  if (item === 'scudo') k.shield = 9;
  if (item === 'olio') {
    race.oils.push({ id: race.nextId++, x: k.x - Math.sin(k.h) * 4.2, z: k.z - Math.cos(k.h) * 4.2, d: k.dist - 4.2, lat: k.lat, owner: k.slot, arm: 0.8, life: 45 });
    if (race.oils.length > 14) race.oils.shift();
  }
  if (item === 'molla') { k.leap = k.place === race.karts.length ? 2 : 1; k.vy = 15.4; k.air = 0; k.v = Math.max(k.v, LEAP_SPEED); k.drift = 0; k.charge = 0; k.glued = 0; }
  if (item === 'colla') {
    race.glues.push({ id: race.nextId++, x: k.x - Math.sin(k.h) * 4, z: k.z - Math.cos(k.h) * 4, d: k.dist - 4, lat: k.lat, owner: k.slot, arm: 1.5, life: 14 });
    if (k.place === race.karts.length) k.boost = Math.max(k.boost, 0.7);
  }
  if (item === 'razzo') race.rockets.push({ id: race.nextId++, d: k.dist + 3.5, lat: clamp(k.lat, -8, 8), owner: k.slot, life: 4.2, x: k.x, z: k.z, h: k.h });
  if (item === 'bomba') race.bombs.push({ id: race.nextId++, d: k.dist + 3, lat: clamp(k.lat, -11, 11), base: Math.max(0, k.v), v: 26, y: 1.6, vy: 9, owner: k.slot, life: 1.5, x: k.x, z: k.z });
  if (item === 'fulmine') {
    race.zap = race.time + 20; emit(race, 'zap', k);
    for (const o of rivals) if (!blocked(race, o)) { o.small = 4.5; o.drift = 0; o.charge = 0; emit(race, 'shrink', o); }
  }
  if (item === 'vernice') for (const o of rivals) if (!blocked(race, o)) { o.paint = 5; emit(race, 'paint', o); }
  if (item === 'capogiro') {
    // Colpisce chi ti sta appena davanti; se sei primo, chi ti insegue.
    const ahead = rivals.filter((o) => o.place < k.place).sort((a, b) => b.place - a.place)[0];
    const o = ahead ?? rivals.sort((a, b) => a.place - b.place)[0];
    if (o && !blocked(race, o)) { o.dizzy = 3.2; emit(race, 'dizzy', o); }
  }
}

/** In volo con la Molla, abbastanza in alto da scavalcare razzi e scoppi. */
const above = (k) => k.leap > 0 && k.y > 2;

/** Distanza con segno lungo la pista, ignorando i giri. */
const gap = (track, a, b) => { const L = track.length; return ((((a - b) % L) + L * 1.5) % L) - L / 2; };

function drive(race, k) {
  const { track } = race;
  const look = 9 + k.v * 0.42, bend = track.curv[(k.idx + Math.round(look)) % track.N];
  let lat = clamp(k.aiLat + bend * 110, -HALF_AI, HALF_AI);
  for (const o of race.oils) {
    if (mates(k, race.karts[o.owner])) continue;
    const g = gap(track, o.d, k.dist);
    if (g > 0 && g < 24 && Math.abs(o.lat - lat) < 3) lat = o.lat > 0 ? o.lat - 4.5 : o.lat + 4.5;
  }
  for (const o of race.glues) {
    if (mates(k, race.karts[o.owner])) continue;
    const g = gap(track, o.d, k.dist);
    if (g > -2 && g < 32 && Math.abs(o.lat - lat) < 6) lat = o.lat > 0 ? o.lat - 6.5 : o.lat + 6.5;
  }
  for (const m of race.movers) {
    const g = gap(track, m.d, k.dist);
    if (g > 0 && g < 34) { const at = moverLat(m, race.time + g / Math.max(8, k.v)); if (Math.abs(at - lat) < 3.6) lat = at > 0 ? at - 5 : at + 5; }
  }
  const p = track.at(k.dist + look, lat);
  const err = wrap(Math.atan2(p.x - k.x, p.z - k.z) - k.h);
  if (k.item && k.roll <= 0) {
    k.aiItem -= DT;
    if (k.aiItem <= 0) {
      const straight = Math.abs(bend) < 0.012;
      // Il salto va in linea retta: serve strada dritta fino all'atterraggio (o si è aspettato troppo).
      const clear = [12, 26, 40, 54].every((m) => Math.abs(track.curv[(k.idx + Math.round(m / track.step)) % track.N]) < 0.014);
      if (k.item === 'molla' ? (clear && straight) || k.aiItem < -7 : k.item !== 'turbo' || straight) { useItem(race, k); k.aiItem = 1 + race.rng() * 4; }
    }
  }
  // Con il capogiro il computer sbanda, senza finire per forza contro la barriera.
  const s = clamp(-err * 2.6, -1, 1);
  return { s: k.dizzy > 0 ? clamp(s * 0.6 + Math.sin(race.time * 6) * 0.5, -1, 1) : s, g: !(Math.abs(err) > 0.75 && k.v > 18), b: false };
}
const HALF_AI = 5.5;

/** Aiuti facoltativi: gas automatico e sterzo che segue la strada. Chi guida resta padrone della traiettoria. */
function aided(race, k, input) {
  if (!k.aid || (!k.aid.gas && !k.aid.steer)) return input;
  const out = { s: input.s, g: input.g || (!!k.aid.gas && !input.b), b: input.b };
  if (k.aid.steer && !k.drift && k.spin <= 0) {
    const { track } = race, p = track.at(k.dist + 9 + k.v * 0.42, clamp(k.lat, -6, 6));
    const road = clamp(-wrap(Math.atan2(p.x - k.x, p.z - k.z) - k.h) * 2.4, -1, 1) * (k.dizzy > 0 ? -1 : 1);
    // Mani ferme: guida la strada. Vicino al bordo l'aiuto cresce.
    const w = Math.abs(input.s) < 0.1 ? 0.85 : 0.3 + 0.45 * clamp((Math.abs(k.lat) - 5) / 4, 0, 1);
    out.s = input.s * (1 - w) + road * w;
  }
  return out;
}

/** Il razzo più vicino che punta a `k`: distanza in metri e lato da cui arriva (-1 sinistra, 0 dietro, 1 destra). */
export function threat(race, k) {
  let best = null;
  for (const r of race.rockets) if (r.target === k.slot) { const d = gap(race.track, k.dist, r.d); if (d > 0 && d < (best?.d ?? 90)) best = { d, side: Math.abs(r.lat - k.lat) < 1.5 ? 0 : Math.sign(r.lat - k.lat) }; }
  return best;
}

function moveKart(race, k, input) {
  const { track } = race, c = k.stats, racing = race.time >= 0;
  k.ox = k.x; k.oz = k.z; k.oh = k.h; k.oy = k.y;
  for (const t of ['boost', 'safe', 'roll', 'shield', 'small', 'paint', 'dizzy', 'pad', 'glued', 'push']) k[t] = Math.max(0, k[t] - DT);

  const flip = k.dizzy > 0 && !k.auto && k.done === null ? -1 : 1, flying = k.y > 0.05;
  const s = racing ? clamp(input.s, -1, 1) * flip : 0;
  k.steer += (clamp(input.s, -1, 1) * flip - k.steer) * 0.25;
  let max = TOP * c.speed * (k.auto ? k.pace ?? k.skill : 1);
  if (k.off && k.boost <= 0) max *= 0.52;
  if (k.boost > 0) max *= 1.36;
  if (k.small > 0) max *= 0.74;
  if (k.paint > 0 && k.auto) max *= 0.9;
  if (k.leap > 0) max = Math.max(max, LEAP_SPEED);
  if (k.glued > 0) max = Math.min(max, GLUE_SPEED);

  if (k.spin > 0) {
    k.spin = Math.max(0, k.spin - DT);
    k.v -= k.v * 2.6 * DT;
  } else if (racing) {
    // Derapata: tasto + sterzo a velocità sufficiente; lo sterzo scelto resta il lato.
    if (input.b && !k.drift && Math.abs(s) > 0.3 && k.v > TOP * 0.5) { k.drift = Math.sign(s); k.charge = 0; emit(race, 'drift', k); }
    if (k.drift && (!input.b || k.v < TOP * 0.35)) {
      if (k.charge > 0.75) { k.boost = Math.max(k.boost, k.charge > 1.7 ? 1.25 : 0.65); emit(race, 'boost', k); }
      k.drift = 0; k.charge = 0;
    }
    const gas = input.g || k.drift !== 0;
    if (gas && !(input.b && !k.drift)) {
      const rate = k.v > max ? (k.glued > 0 ? 5 : 1.9) : k.boost > 0 ? 4.5 : 0.95 * c.accel;
      k.v += (max - k.v) * rate * DT;
    } else if (input.b) k.v = Math.max(-9, k.v - 42 * DT);
    else k.v -= k.v * 0.9 * DT;

    const speed = Math.abs(k.v), grip = clamp(speed / 9, 0, 1) * (1 - 0.3 * clamp(speed / TOP, 0, 1));
    let turn = s * 1.95 * c.turn * grip * Math.sign(k.v || 1);
    if (k.drift) {
      const inward = s * k.drift;             // -1 allarga, +1 stringe
      turn = k.drift * (1.12 + 0.72 * inward) * c.turn;
      k.charge += DT * (0.75 + 0.45 * Math.max(0, inward));
    }
    k.h = wrap(k.h - turn * (flying ? 0.35 : 1) * DT);
  }
  k.dir = wrap(k.dir + wrap(k.h - k.dir) * Math.min(1, (k.spin > 0 || flying ? 0 : (k.drift ? 3.4 : 9) * (k.drift ? Math.sqrt(track.grip) : track.grip)) * DT));

  k.x += (Math.sin(k.dir) * k.v + k.px) * DT;
  k.z += (Math.cos(k.dir) * k.v + k.pz) * DT;
  k.px -= k.px * 5 * DT; k.pz -= k.pz * 5 * DT;
  place(race, k);

  if (Math.abs(k.lat) > track.wall - 1.2) {
    const side = Math.sign(k.lat), over = Math.abs(k.lat) - (track.wall - 1.2), i = k.idx;
    k.x += track.tz[i] * side * over; k.z -= track.tx[i] * side * over;
    const th = Math.atan2(track.tx[i], track.tz[i]), rel = wrap(k.dir - th);
    const into = -Math.sin(rel) * side * k.v; // velocità contro la barriera
    if (into > 0) {
      if (into > 9) emit(race, 'bump', k);
      k.v *= 1 - Math.min(0.5, into * 0.012);
      k.dir = wrap(th + (Math.abs(rel) > Math.PI / 2 ? Math.PI : 0));
      k.h = wrap(k.h + wrap(k.dir - k.h) * 0.12);
    }
    place(race, k);
  }
  jump(race, k);
  k.off = Math.abs(k.lat) > track.half + 0.4 && k.y <= 0;

  if (!racing) return;
  const facing = Math.cos(wrap(k.h - Math.atan2(track.tx[k.idx], track.tz[k.idx])));
  k.wrong = facing < -0.35 && k.v > 4 ? k.wrong + DT : 0;
  k.stuck = input.g && k.spin <= 0 && Math.abs(k.v) < 2.5 && race.time > 2 ? k.stuck + DT : 0;
  if (k.stuck > 2) {
    const p = track.at(k.dist, 0);
    Object.assign(k, { x: p.x, z: p.z, h: p.h, dir: p.h, ox: p.x, oz: p.z, oh: p.h, y: 0, oy: 0, vy: 0, leap: 0, v: 6, stuck: 0, safe: 1.5 });
    place(race, k);
  }
}

/** Rampe, volo e strisce turbo. */
function jump(race, k) {
  const { track } = race;
  let ground = 0;
  for (const r of track.ramps) {
    const g = gap(track, k.dist, r.d);
    if (g >= 0 && g <= RAMP.len && Math.abs(k.lat - r.lat) < r.w / 2 + 0.6) ground = (g / RAMP.len) * RAMP.h;
  }
  const rising = k.leap > 0 && k.vy > 0;
  if (ground > 0 && k.y <= ground + 0.05 && !rising) { k.y = ground; k.vy = clamp(k.v * 0.3, 0, 10.5); k.air = 0; k.leap = 0; }
  else if (k.y > 0 || k.vy > 0) {
    k.vy -= GRAVITY * DT; k.y += k.vy * DT; k.air += DT;
    if (k.y <= 0) {
      // Un salto vero regala una spinta all'atterraggio.
      if (k.air > 0.45 && k.spin <= 0) { k.boost = Math.max(k.boost, k.leap === 2 ? 1 : 0.55); emit(race, 'land', k); }
      k.y = 0; k.vy = 0; k.air = 0; k.leap = 0;
    }
  }
  if (k.y > 0.3 || race.time < 0 || k.pad > 0) return;
  for (const p of track.pads) if (Math.abs(gap(track, k.dist, p.d)) < 3 && Math.abs(k.lat - p.lat) < 2.8) { k.boost = Math.max(k.boost, 0.9); k.pad = 1; emit(race, 'boost', k); }
}

function place(race, k) {
  const { track } = race, old = k.idx, i = track.locate(k.x, k.z, old);
  const dx = k.x - track.x[i], dz = k.z - track.z[i];
  let di = i - old;
  if (di > track.N / 2) di -= track.N; else if (di < -track.N / 2) di += track.N;
  k.base = (k.base ?? Math.round(k.dist / track.step)) + di;
  k.idx = i;
  k.lat = dx * -track.tz[i] + dz * track.tx[i];
  k.dist = k.base * track.step + clamp(dx * track.tx[i] + dz * track.tz[i], -1, 1);
}

function collide(race) {
  const { track } = race, ks = race.karts;
  for (let a = 0; a < ks.length; a++) for (let b = a + 1; b < ks.length; b++) {
    const A = ks[a], B = ks[b], dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz) || 0.01;
    if (d >= 2.7 || Math.abs(A.y - B.y) > 1.3) continue;
    // Chi atterra con la Molla schiaccia chi sta sotto; contro uno scudo rimbalza di lato, senza romperlo.
    const [up, low] = A.leap ? [A, B] : [B, A];
    if (up.leap && up.vy < 0 && !low.leap) {
      if (mates(up, low)) continue;
      if (low.shield > 0) { const side = up.lat >= low.lat ? 1 : -1, i = up.idx; up.px = -track.tz[i] * side * 15; up.pz = track.tx[i] * side * 15; emit(race, 'bump', up, { other: low.slot }); }
      else hit(race, low, 'molla');
      continue;
    }
    // Chi è rimpicciolito viene travolto da chi non lo è.
    if ((A.small > 0) !== (B.small > 0) && !mates(A, B)) hit(race, A.small > 0 ? A : B);
    const nx = dx / d, nz = dz / d, m = A.stats.mass + B.stats.mass, wa = B.stats.mass / m, wb = A.stats.mass / m, over = 2.7 - d;
    A.x -= nx * over * wa; A.z -= nz * over * wa; B.x += nx * over * wb; B.z += nz * over * wb;
    const closing = (Math.sin(A.dir) * A.v - Math.sin(B.dir) * B.v) * nx + (Math.cos(A.dir) * A.v - Math.cos(B.dir) * B.v) * nz;
    if (mates(A, B)) {
      // Spinta amica: chi tampona da dietro il compagno lo lancia avanti.
      const [rear, front, f] = A.dist < B.dist ? [A, B, 1] : [B, A, -1], head = (Math.sin(rear.dir) * nx + Math.cos(rear.dir) * nz) * f;
      if (closing > 1.5 && head > 0.6 && front.push <= 0 && front.spin <= 0 && front.done === null) { front.boost = Math.max(front.boost, 0.9); front.push = 4; emit(race, 'push', front, { by: rear.slot }); }
      continue;
    }
    const kick = 2.5 + Math.max(0, closing) * 0.55;
    A.px -= nx * kick * wa; A.pz -= nz * kick * wa; B.px += nx * kick * wb; B.pz += nz * kick * wb;
    if (closing > 4) emit(race, 'bump', A, { other: B.slot });
  }
}

/** Avanza di un passo. `inputs[slot]` = { s, g, b } per chi guida davvero. */
export function step(race, inputs) {
  const { track } = race;
  const before = race.time;
  race.time += DT;
  if (before < 0 && race.time >= 0) emit(race, 'go');

  const lead = Math.max(...race.karts.filter((k) => k.human && !k.auto).map((k) => k.dist), -Infinity);
  for (const k of race.karts) {
    const auto = k.auto || k.done !== null;
    if (auto && lead > -Infinity) k.pace = k.skill * clamp(1 + (lead - k.dist) * 0.002, 0.84, 1.05);
    moveKart(race, k, auto ? drive(race, k) : aided(race, k, inputs[k.slot] ?? IDLE));
  }
  if (race.time > 0) collide(race);
  moveMovers(race);
  if (race.time > 0) for (const m of race.movers) for (const k of race.karts) {
    if (k.y < 1.2 && (k.x - m.x) ** 2 + (k.z - m.z) ** 2 < 5.8) hit(race, k, 'mover');
  }

  for (const b of race.boxes) {
    b.off = Math.max(0, b.off - DT);
    if (b.off > 0) continue;
    for (const k of race.karts) if (k.y < 2 && (k.x - b.x) ** 2 + (k.z - b.z) ** 2 < 5.3) {
      b.off = 3.5;
      if (!k.item && k.done === null) { k.item = giveItem(race, k); k.roll = 0.9; k.aiItem = 1.2 + race.rng() * 3; emit(race, 'pickup', k); }
      break;
    }
  }
  race.oils = race.oils.filter((o) => {
    o.life -= DT; o.arm -= DT;
    if (o.life <= 0) return false;
    for (const k of race.karts) if (!(k.slot === o.owner && o.arm > 0) && !mates(k, race.karts[o.owner]) && k.y < 0.5 && (k.x - o.x) ** 2 + (k.z - o.z) ** 2 < 4.4 && hit(race, k)) return false;
    return true;
  });
  race.glues = race.glues.filter((o) => {
    o.life -= DT; o.arm -= DT;
    if (o.life <= 0) return false;
    for (const k of race.karts) {
      if ((k.slot === o.owner && o.arm > 0) || mates(k, race.karts[o.owner]) || k.y >= 0.5 || k.safe > 0 || (k.x - o.x) ** 2 + (k.z - o.z) ** 2 > GLUE ** 2) continue;
      if (blocked(race, k)) return false; // lo scudo si consuma e ripulisce la macchia
      if (k.glued <= 0) emit(race, 'glue', k);
      k.glued = GLUE_TIME; k.drift = 0; k.charge = 0;
    }
    return true;
  });
  race.bombs = race.bombs.filter((b) => {
    b.life -= DT; b.v *= 1 - 1.1 * DT; b.d += (b.base + b.v) * DT; b.vy -= GRAVITY * DT; b.y += b.vy * DT;
    if (b.y < 0.7) { b.y = 0.7; b.vy = Math.abs(b.vy) * 0.45; b.v *= 0.8; }
    const p = track.at(b.d, b.lat); b.x = p.x; b.z = p.z;
    const near = race.karts.some((k) => k.slot !== b.owner && !mates(k, race.karts[b.owner]) && (k.x - b.x) ** 2 + (k.z - b.z) ** 2 < 5 && Math.abs(k.y - b.y) < 1.8);
    if (!near && b.life > 0) return true;
    // Chi la lancia non è al sicuro: troppo vicino, salta anche lui.
    for (const k of race.karts) if (!above(k) && !mates(k, race.karts[b.owner]) && (k.x - b.x) ** 2 + (k.z - b.z) ** 2 < BLAST ** 2) hit(race, k);
    emit(race, 'boom', race.karts[b.owner], { x: b.x, z: b.z, big: true });
    return false;
  });
  race.rockets = race.rockets.filter((r) => {
    r.life -= DT; r.d += ROCKET_SPEED * DT;
    let target = null, tg = 90;
    for (const k of race.karts) {
      if (k.slot === r.owner || mates(k, race.karts[r.owner])) continue;
      const g = gap(track, k.dist, r.d);
      if (g > -2 && g < tg) { tg = g; target = k; }
    }
    r.target = target?.slot ?? null;
    if (target) r.lat += clamp(target.lat - r.lat, -16 * DT, 16 * DT);
    const p = track.at(r.d, r.lat);
    r.x = p.x; r.z = p.z; r.h = p.h;
    if (target && !above(target) && (target.x - r.x) ** 2 + (target.z - r.z) ** 2 < 6.5) { hit(race, target); emit(race, 'boom', target, { x: r.x, z: r.z }); return false; }
    return r.life > 0;
  });

  for (const k of race.karts) {
    const lap = clamp(Math.floor(k.dist / track.length) + 1, 1, race.laps);
    if (lap > k.lap) { k.lap = lap; emit(race, 'lap', k, { lap }); }
    if (k.done === null && k.dist >= race.laps * track.length) {
      k.done = race.time; k.item = null;
      if (k.human && race.firstDone === null) race.firstDone = race.time;
      emit(race, 'finish', k);
    }
  }
  const order = standings(race);
  order.forEach((k, i) => {
    if (race.time > 5 && i + 1 < k.place && k.done === null) emit(race, i ? 'overtake' : 'lead', k);
    k.place = i + 1;
  });

  const humans = race.karts.filter((k) => k.human), waiting = (humans.length ? humans : race.karts).filter((k) => k.done === null);
  if (!race.over && ((!waiting.length && race.time > Math.max(...race.karts.map((k) => k.done ?? 0)) + 2.5)
    || (race.firstDone !== null && race.time > race.firstDone + 40))) race.over = true;
}

export function standings(race) {
  return [...race.karts].sort((a, b) => (a.done ?? Infinity) - (b.done ?? Infinity) || b.dist - a.dist);
}
