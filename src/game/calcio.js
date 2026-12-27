// Kart-Calcio: campo chiuso, pallone gigante, due porte. Niente giri né strada, quindi qui c'è una fisica a parte; colpi, scudi e squadre restano quelli di sim.js.
// La squadra 0 (gialla) attacca verso +z, la 1 (blu) verso -z.
import { DT, HAND, IDLE, SLIDE, SPIN, blocked, emit, hit, lasts, mates, mirror, rulesFor } from './sim.js';
import { BALL, FIELD, PADS } from './campo.js';
export { BALL, FIELD, PADS };

const KART = 1.6, TOP = 25, GRAV = 15, GOLDEN = 60;
export const HOLD = { goal: 2.2, kick: 1.1 }; // festa dopo il gol, poi pallone al centro
export const FINALE = 30;           // ultimi secondi: scatole più veloci
const BOX = { at: [[-27, -20], [27, -20], [-27, 20], [27, 20]], gap: 3.4, back: [10, 8, 5], roll: 0.7 };
/** Solo oggetti che hanno senso senza un giro da fare. [chi vince, chi perde] */
const ITEMS = { turbo: [16, 24], soffio: [18, 20], molla: [16, 14], bomba: [14, 18], scudo: [18, 12], colla: [18, 12] };
export const MATCH_ITEMS = Object.keys(ITEMS);
/** Quanto sbaglia la mira il computer, per livello. */
const WOBBLE = [7, 4, 1.6];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const say = (race, type, k, extra) => race.events.push({ type, slot: k?.slot, ...extra });
/** Verso in cui attacca una squadra. */
export const ahead = (team) => (team === 0 ? 1 : -1);

/** Prepara la partita sopra una gara appena creata. */
export function setupMatch(race) {
  // Senza squadre scelte (prove, sala d'attesa) si gioca comunque due contro due.
  race.karts.forEach((k, i) => { k.team ??= i % 2; k.y = 0; });
  Object.assign(race, { goals: [0, 0], play: 'live', hold: 0, press: [0, 0], win: null, golden: false, ended: null, log: [], boxes: [], movers: [] });
  race.ball = { x: 0, y: BALL, z: 0, ox: 0, oy: BALL, oz: 0, vx: 0, vy: 0, vz: 0, last: [null, null], from: null, restX: 0, restZ: 0, rest: 0 };
  for (const [x, z] of BOX.at) for (const s of [-1, 1]) race.boxes.push({ x: x + (s * BOX.gap) / 2, z, d: 0, lat: 0, off: 0 });
  lineUp(race);
}
/** Dove si parte, dal più vicino al centro: metri di lato e di distanza. */
const SPOTS = [[-9, 17], [9, 27], [0, 40], [-21, 31], [21, 34], [0, 29], [-15, 42], [15, 42]];
/** Tutti ai propri posti, sfalsati, col muso verso il centro. */
function lineUp(race) {
  const n = [0, 0];
  for (const k of race.karts) {
    const i = n[k.team]++, a = ahead(k.team), [sx, sz] = SPOTS[i % SPOTS.length], x = sx * a, z = -a * sz, h = a > 0 ? 0 : Math.PI;
    Object.assign(k, { x, z, ox: x, oz: z, h, oh: h, dir: h, v: 0, px: 0, pz: 0, y: 0, oy: 0, vy: 0, leap: 0, drift: 0, charge: 0, spin: 0, boost: 0, glued: 0, steer: 0, still: 0, back: 0, off: false });
  }
}
function centre(race, y) { Object.assign(race.ball, { x: 0, y, z: 0, ox: 0, oy: y, oz: 0, vx: 0, vy: 0, vz: 0, last: [null, null], from: null, restX: 0, restZ: 0, rest: 0 }); }

/**
 * Tiene un cerchio di raggio `r` dentro il campo o dentro una porta. Sposta `o` e restituisce la direzione della sponda
 * toccata { x, z, post } rivolta verso il campo, o null.
 */
export function contain(o, r, high = false) {
  const { L, W, R, G, D, post } = FIELD, sx = Math.sign(o.x) || 1, sz = Math.sign(o.z) || 1, ax = Math.abs(o.x), az = Math.abs(o.z);
  if (ax < G + 1 && az > L - r - 1 && !high) {
    if (az <= L + 0.5) { // la bocca della porta: si toccano solo i pali
      const dx = ax - G, dz = az - L, d = Math.hypot(dx, dz), min = r + post;
      if (d >= min || d < 1e-6) { if (ax < G) return null; } else { const nx = dx / d, nz = dz / d; o.x = sx * (G + nx * min); o.z = sz * (L + nz * min); return { x: nx * sx, z: nz * sz, post: true }; }
    } else {
      let n = null; if (ax > G - r) { o.x = sx * (G - r); n = { x: -sx, z: 0 }; }
      if (az > L + D - r) { o.z = sz * (L + D - r); n = { x: 0, z: -sz }; }
      return n;
    }
  }
  const qx = ax - (W - R), qz = az - (L - R);
  if (qx > 0 && qz > 0) { const d = Math.hypot(qx, qz), max = R - r; if (d <= max) return null; const nx = qx / d, nz = qz / d; o.x = sx * (W - R + nx * max); o.z = sz * (L - R + nz * max); return { x: -nx * sx, z: -nz * sz }; }
  if (ax > W - r) { o.x = sx * (W - r); return { x: -sx, z: 0 }; }
  if (az > L - r) { o.z = sz * (L - r); return { x: 0, z: -sz }; }
  return null;
}

// ---------------------------------------------------------------- kart
function moveKart(race, k, input) {
  const c = k.stats, on = race.time >= 0 && race.play !== 'kick' && race.ended === null;
  k.ox = k.x; k.oz = k.z; k.oh = k.h; k.oy = k.y;
  for (const t of ['boost', 'safe', 'roll', 'shield', 'small', 'paint', 'dizzy', 'pad', 'glued', 'gust']) k[t] = Math.max(0, k[t] - DT);
  if (k.own && (k.ownFor -= DT) <= 0) k.own = null;
  const flip = mirror(race, k), fx = rulesFor(race, k), s = on ? clamp(input.s, -1.3, 1.3) * flip : 0, flying = k.y > 0.05;
  k.steer += (clamp(input.s, -1, 1) * flip - k.steer) * 0.42;
  const full = TOP * c.speed * (k.auto ? 0.5 + k.skill * 0.5 : 1) * fx.velocita;
  let max = full; if (k.boost > 0) max *= 1.38; if (k.leap > 0) max = Math.max(max, 27); if (k.glued > 0) max = Math.min(max, 11);
  // Con la derapata a mano lo stesso tasto fa derapare sterzando e frena andando dritto, come in pista.
  const hand = !!k.aid?.hand && !k.auto, slide = hand && input.b && Math.abs(s) > HAND.steer && k.v > 5, gas = input.g || slide, brake = input.b && !slide;
  if (k.spin > 0) { k.spin = Math.max(0, k.spin - DT); k.v -= k.v * 2.6 * DT; k.drift = 0; }
  else if (on) {
    if (gas && !brake) k.v += (max - k.v) * (k.boost > 0 ? 4.5 : k.v > max ? (k.glued > 0 ? 5 : 1.9) : 1.5 * c.accel) * DT;
    else if (brake) k.v = Math.max(-11, k.v - 46 * DT); else k.v -= k.v * 1.1 * DT;
    // Derapata: sterzo tutto girato e buona velocità. Raddrizzando dà la solita spinta.
    k.lean = hand ? (slide && !flying && k.v > full * 0.4 ? 1 : 0) : Math.abs(s) > 0.8 && k.v > full * 0.72 && input.g && !input.b && !flying ? (k.lean ?? 0) + DT : 0;
    if (!k.drift && (hand ? k.lean : k.lean > 0.22)) { k.drift = Math.sign(s); k.charge = 0; emit(race, 'drift', k); }
    if (k.drift) { k.charge += DT * 1.1; if (hand ? !input.b || k.v < 6 : s * k.drift < 0.35 || k.v < 9 || input.b) { if (k.charge > SLIDE.small) { k.boost = Math.max(k.boost, k.charge > SLIDE.big ? 1 : 0.55); emit(race, 'boost', k); } if (k.charge > SLIDE.big) emit(race, 'slide', k); k.drift = 0; k.charge = 0; } }
    const speed = Math.abs(k.v), grip = clamp(speed / 6, 0, 1) * (1 - 0.2 * clamp(speed / TOP, 0, 1));
    k.h = wrap(k.h - s * 2.5 * c.turn * fx.sterzo * grip * (k.drift ? 1.18 : 1) * Math.sign(k.v || 1) * (flying ? 0.5 : 1) * DT);
  } else k.v -= k.v * (race.time < 0 || race.play === 'kick' ? 12 : 1.6) * DT;
  k.dir = wrap(k.dir + wrap(k.h - k.dir) * Math.min(1, (k.spin > 0 ? 0 : k.drift ? 4.5 : 10) * DT));
  k.x += (Math.sin(k.dir) * k.v + k.px) * DT; k.z += (Math.cos(k.dir) * k.v + k.pz) * DT;
  k.px -= k.px * 5 * DT; k.pz -= k.pz * 5 * DT; k.nudge = (k.nudge ?? 0) * 0.9;
  const n = contain(k, KART);
  if (n) {
    const into = -(Math.sin(k.dir) * n.x + Math.cos(k.dir) * n.z) * k.v;
    if (into > 0) {
      if (into > 11) emit(race, 'bump', k);
      if (k.v > 0) { const t = Math.sin(k.dir) * n.z - Math.cos(k.dir) * n.x >= 0 ? 1 : -1; k.dir = Math.atan2(n.z * t, -n.x * t); k.h = wrap(k.h + wrap(k.dir - k.h) * 0.16); }
      k.v *= 1 - Math.min(0.5, into * 0.016);
    }
  }
  if (k.y > 0 || k.vy > 0) { k.vy -= 22 * DT; k.y += k.vy * DT; lasts(k, 'air'); if (k.y <= 0) { if (k.leap) { k.boost = Math.max(k.boost, 0.5); emit(race, 'land', k); } k.y = 0; k.vy = 0; k.leap = 0; } }
  if (on && k.y < 0.3 && k.pad <= 0) for (const [x, z] of PADS) if (Math.abs(k.x - x) < 2.8 && Math.abs(k.z - z) < 3.2) { k.boost = Math.max(k.boost, 0.9); k.pad = 1; emit(race, 'boost', k); }
}

/** Sportellate: ci si allarga lungo la linea fra i due kart; nessuno gira su sé stesso. */
function collide(race) {
  const ks = race.karts;
  for (let a = 0; a < ks.length; a++) for (let b = a + 1; b < ks.length; b++) {
    const A = ks[a], B = ks[b], dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz) || 0.01; if (d >= 2.8 || Math.abs(A.y - B.y) > 1.3) continue;
    const [up, low] = A.leap ? [A, B] : [B, A]; if (up.leap && up.vy < 0 && !low.leap && !mates(up, low)) { hit(race, low, 'molla', up); up.vy = 7; continue; }
    const nx = dx / d, nz = dz / d, m = A.stats.mass + B.stats.mass, wa = B.stats.mass / m, wb = A.stats.mass / m, over = 2.8 - d;
    A.x -= nx * over * wa; A.z -= nz * over * wa; B.x += nx * over * wb; B.z += nz * over * wb; contain(A, KART); contain(B, KART);
    const speed = (k, f) => (Math.sin(k.dir) * nx + Math.cos(k.dir) * nz) * k.v * f, closing = speed(A, 1) + speed(B, -1); if (closing < 1 || race.ended !== null) continue;
    const kick = (3 + Math.min(closing, 24) * 0.42) * (mates(A, B) ? 0.5 : 1) * race.fx.rimbalzo, shove = (k, f) => { const has = (k.px * nx + k.pz * nz) * f, add = Math.max(0, kick - has) * f; k.px += nx * add; k.pz += nz * add; };
    shove(A, -wa * 2); shove(B, wb * 2);
    const pair = a * 16 + b, last = race.rubs.get(pair) ?? -9; race.rubs.set(pair, race.time); if (mates(A, B) || closing < 4 || race.time - last < 0.5) continue;
    const [who, other] = speed(A, 1) > speed(B, -1) ? [A, B] : [B, A]; emit(race, 'bump', who, { other: other.slot, force: Math.min(1, closing / 22) });
  }
}

// ---------------------------------------------------------------- pallone
/** Un kart tocca il pallone: piano lo accompagna, forte lo lancia. Il tiro va un po' dove punta il muso, così si mira. */
function touch(race, k) {
  const b = race.ball, reach = KART + BALL, dx = b.x - k.x, dy = b.y - (k.y + 1), dz = b.z - k.z, d = Math.hypot(dx, dy, dz) || 0.01; if (d >= reach + 0.25) return;
  const flat = Math.hypot(dx, dz) || 0.01, hx = Math.sin(k.dir), hz = Math.cos(k.dir), fwd = k.v >= 0 ? 1 : -1; let nx = dx / flat, nz = dz / flat;
  if ((nx * hx + nz * hz) * fwd > 0.3) { nx = nx * 0.6 + hx * fwd * 0.4; nz = nz * 0.6 + hz * fwd * 0.4; const l = Math.hypot(nx, nz); nx /= l; nz /= l; }
  const over = reach - d; if (over > 0) { b.x += (dx / flat) * over; b.z += (dz / flat) * over; if (b.y > k.y + 2.4) b.y += over * 0.5; }
  const kv = (Math.sin(k.dir) * k.v + k.px) * nx + (Math.cos(k.dir) * k.v + k.pz) * nz, bv = b.vx * nx + b.vz * nz, closing = kv - bv; if (closing <= 0.2) return;
  const a = ahead(k.team), danger = b.vz * -a, line = FIELD.L - Math.abs(b.z), inbound = danger > 8 && b.z * -a > 0 && line < 30 && Math.abs(b.x + b.vx * (line / danger)) < FIELD.G + 1;
  const hot = k.boost > 0 || k.leap > 0, want = closing < 5 ? kv * 1.04 + 0.6 : kv * (hot ? 1.5 : 1.28) + 3, add = Math.max(0, want - bv);
  b.vx += nx * add; b.vz += nz * add; if (closing >= 5) b.vy = Math.max(b.vy, Math.min(13, closing * (hot ? 0.3 : 0.2))); else if (dy > 1.4 && k.vy > 1) b.vy = Math.max(b.vy, k.vy);
  k.v *= closing >= 5 ? 0.93 : 0.995; b.last[k.team] = { slot: k.slot, t: race.time }; b.from = k.slot;
  if (closing > 6 && race.time - (k.kicked ?? -9) > 0.35) { k.kicked = race.time; say(race, 'kick', k, { force: Math.min(1, closing / 26), hot }); }
  if (inbound && b.vz * -a < 2 && race.time - (k.savedAt ?? -9) > 3) { k.savedAt = race.time; k.stat.salvate = (k.stat.salvate ?? 0) + 1; say(race, 'save', k); }
}
function moveBall(race) {
  const b = race.ball, { L, G, H } = FIELD; b.ox = b.x; b.oy = b.y; b.oz = b.z;
  b.vy -= GRAV * DT; b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT;
  if (b.y < BALL) { b.y = BALL; b.vy = b.vy < -2.2 ? -b.vy * 0.62 : 0; }
  const drag = b.y > BALL + 0.05 ? 0.12 : 0.42; b.vx -= b.vx * drag * DT; b.vz -= b.vz * drag * DT;
  const v = Math.hypot(b.vx, b.vz); if (v > 50) { b.vx *= 50 / v; b.vz *= 50 / v; }
  // Sopra la traversa c'è la sponda anche davanti alla porta; dentro la porta fa da soffitto.
  const inside = Math.abs(b.z) > L + 0.5, high = !inside && b.y + BALL > H + 0.4; if (inside && b.y > H - BALL) { b.y = H - BALL; b.vy = Math.min(0, b.vy); }
  const n = contain(b, BALL, high); if (!n) return;
  const into = -(b.vx * n.x + b.vz * n.z); if (into <= 0) return; const back = inside ? 0.15 : 0.78; b.vx += n.x * into * (1 + back); b.vz += n.z * into * (1 + back);
  if (into > 6 && (n.post || (high && Math.abs(b.x) < G && n.z))) say(race, 'post', null, { x: b.x, z: b.z }); else if (into > 9 && !inside) say(race, 'thud', null, { force: Math.min(1, into / 35) });
}
/** Pallone schiacciato fra i kart: uno sbuffo lo rimanda verso il centro e allontana tutti. */
function unstick(race) {
  const b = race.ball; if (Math.hypot(b.x - b.restX, b.z - b.restZ) > 1.2) { b.restX = b.x; b.restZ = b.z; b.rest = 0; return; }
  const near = race.karts.filter((k) => Math.hypot(k.x - b.x, k.z - b.z) < 6); b.rest = near.length ? b.rest + DT : 0; if (b.rest < 2.5) return;
  const d = Math.hypot(b.x, b.z) || 1; b.rest = 0; b.vx = (-b.x / d) * 17; b.vz = (-b.z / d) * 17; b.vy = 10;
  for (const k of near) { const e = Math.hypot(k.x - b.x, k.z - b.z) || 1; k.px += ((k.x - b.x) / e) * 16; k.pz += ((k.z - b.z) / e) * 16; } say(race, 'puff', null, { x: b.x, z: b.z });
}
/** Gol: va all'ultimo della squadra che l'ha toccata; se nessuno l'ha toccata da poco, è autogol di chi difendeva. */
function score(race) {
  const b = race.ball, team = b.z > 0 ? 0 : 1, mine = b.last[team], theirs = b.last[1 - team], own = !!theirs && (!mine || (theirs.t > mine.t && race.time - mine.t > 5)), who = own ? theirs : mine, k = who ? race.karts[who.slot] : null;
  race.goals[team]++; if (k) { if (own) k.stat.autogol = (k.stat.autogol ?? 0) + 1; else { k.pts++; k.stat.gol = (k.stat.gol ?? 0) + 1; } }
  race.log.push({ t: race.time, team, slot: k?.slot ?? null, own }); say(race, 'goal', k, { team, own, x: b.x, z: b.z }); race.play = 'goal'; race.hold = HOLD.goal;
}

// ---------------------------------------------------------------- oggetti
function give(race, k) {
  const lost = race.goals[1 - k.team] - race.goals[k.team], f = clamp(0.5 + lost * 0.25, 0, 1), w = Object.entries(ITEMS).map(([id, [a, b]]) => [id, a + (b - a) * f]);
  let r = race.rng() * w.reduce((n, [, v]) => n + v, 0); for (const [id, v] of w) if ((r -= v) < 0) return id; return 'turbo';
}
export function useInMatch(race, k) {
  if (!k.item || k.roll > 0 || k.spin > 0 || race.time < 0 || race.play === 'kick' || k.done !== null) return;
  const item = k.item, b = race.ball, foes = race.karts.filter((o) => o.team !== k.team); k.item = null; emit(race, 'use', k, { item });
  if (item === 'turbo') k.boost = Math.max(k.boost, 1.5);
  if (item === 'scudo') k.shield = 9;
  if (item === 'molla') { k.leap = 1; k.vy = 13.5; k.v = Math.max(k.v, 24); k.drift = 0; k.charge = 0; k.glued = 0; }
  if (item === 'colla') race.glues.push({ id: race.nextId++, x: k.x - Math.sin(k.h) * 4, z: k.z - Math.cos(k.h) * 4, d: 0, lat: 0, owner: k.slot, arm: 1.5, life: 14 });
  if (item === 'bomba') race.bombs.push({ id: race.nextId++, x: k.x + Math.sin(k.h) * 3, z: k.z + Math.cos(k.h) * 3, y: 2, vx: Math.sin(k.h) * (Math.max(0, k.v) + 20), vz: Math.cos(k.h) * (Math.max(0, k.v) + 20), vy: 8, owner: k.slot, life: 1.3 });
  if (item === 'soffio') {
    k.gust = 0.8; emit(race, 'gust', k); const push = (o, R, f) => { const x = o.x - k.x, z = o.z - k.z, d = Math.hypot(x, z) || 1; return d < R ? [(x / d) * f, (z / d) * f] : null; };
    for (const o of foes) { const p = push(o, 11, 27); if (p && !blocked(race, o)) { o.px += p[0]; o.pz += p[1]; emit(race, 'blown', o); } }
    const p = race.play === 'live' && push(b, 14, 32); if (p) { b.vx = p[0]; b.vz = p[1]; b.vy = 8; b.last[k.team] = { slot: k.slot, t: race.time }; b.from = k.slot; say(race, 'kick', k, { force: 1, hot: true }); }
  }
}
function things(race) {
  const hurry = race.golden || race.limit - race.time < FINALE, b = race.ball;
  for (const o of race.boxes) { o.off = Math.max(0, o.off - DT); if (o.off > 0) continue; for (const k of race.karts) if (k.y < 2 && k.done === null && (k.x - o.x) ** 2 + (k.z - o.z) ** 2 < 5.3) { o.off = BOX.back[race.caos] / (hurry ? 2 : 1); if (!k.item) { k.item = give(race, k); k.roll = BOX.roll; k.aiItem = 0.8 + race.rng() * 2; emit(race, 'pickup', k); } break; } }
  race.glues = race.glues.filter((o) => { o.life -= DT; o.arm -= DT; if (o.life <= 0) return false; for (const k of race.karts) { if ((k.slot === o.owner && o.arm > 0) || mates(k, race.karts[o.owner]) || k.y >= 0.5 || k.safe > 0 || (k.x - o.x) ** 2 + (k.z - o.z) ** 2 > 18) continue; if (blocked(race, k)) return false; if (k.glued <= 0) emit(race, 'glue', k); k.glued = 1.2; } return true; });
  race.bombs = race.bombs.filter((o) => {
    o.life -= DT; o.vy -= 22 * DT; o.x += o.vx * DT; o.z += o.vz * DT; o.y += o.vy * DT; if (o.y < 0.7) { o.y = 0.7; o.vy = Math.abs(o.vy) * 0.4; o.vx *= 0.8; o.vz *= 0.8; } const n = contain(o, 0.8); if (n) { const f = o.vx * n.x + o.vz * n.z; if (f < 0) { o.vx -= 1.7 * f * n.x; o.vz -= 1.7 * f * n.z; } }
    const team = race.karts[o.owner].team, near = race.karts.some((k) => k.team !== team && Math.hypot(k.x - o.x, k.z - o.z) < 2.4 && Math.abs(k.y - o.y) < 2) || Math.hypot(b.x - o.x, b.y - o.y, b.z - o.z) < BALL + 0.8; if (!near && o.life > 0) return true;
    for (const k of race.karts) if (k.team !== team && !(k.leap && k.y > 2) && Math.hypot(k.x - o.x, k.z - o.z) < 7) hit(race, k, undefined, race.karts[o.owner]);
    const dx = b.x - o.x, dz = b.z - o.z, d = Math.hypot(dx, dz) || 1; if (d < 11 && race.play === 'live') { const f = 30 * (1 - d / 16); b.vx += (dx / d) * f; b.vz += (dz / d) * f; b.vy = Math.max(b.vy, 10); b.last[team] = { slot: o.owner, t: race.time }; b.from = o.owner; }
    emit(race, 'boom', race.karts[o.owner], { x: o.x, z: o.z, big: true }); return false;
  });
}

// ---------------------------------------------------------------- computer
/** Uno va sul pallone, l'altro copre la porta. Chi attacca si mette dietro al pallone, mai fra il pallone e la propria porta. */
function think(race, k) {
  const b = race.ball, a = ahead(k.team), { L, W } = FIELD, t = clamp(Math.hypot(b.x - k.x, b.z - k.z) / 27, 0, 1.1) * 0.8, bx = clamp(b.x + b.vx * t, -W + 3, W - 3), bz = clamp(b.z + b.vz * t, -L, L), level = race.lv.wait > 1.2 ? 0 : race.lv.wait < 0.8 ? 2 : 1;
  const cost = (o) => Math.hypot(bx - o.x, bz - o.z) + ((bz - o.z) * a < -1 ? 16 : 0) + (o.spin > 0 ? 20 : 0), crew = race.karts.filter((o) => mates(o, k));
  const lead = crew.every((m) => cost(k) < cost(m) + (k.first ? 4 : -4) || (m.human && !m.auto && Math.hypot(bx - m.x, bz - m.z) > 30)); k.first = lead;
  const wing = lead ? 0 : crew.filter((m) => m.auto && !m.first && m.slot < k.slot).length; // 0 = sta in porta, gli altri si allargano sulle fasce e aspettano il pallone
  let x, z, calm = false; const gx = clamp(bx * 0.35, -6, 6) + Math.sin(race.time * 0.9 + k.slot * 2.3) * WOBBLE[level], len = Math.hypot(gx - bx, a * (L + 3) - bz) || 1, ax = (gx - bx) / len, az = (a * (L + 3) - bz) / len, rx = k.x - bx, rz = k.z - bz, along = rx * ax + rz * az, side = rx * -az + rz * ax, dist = Math.hypot(rx, rz);
  const near = dist < 17 && bz * a < 6 && along < -1;
  if (lead || near) {
    if (along < -1) { const back = Math.min(10, Math.abs(side) * 1.15); x = bx - ax * back; z = bz - az * back; } // dietro al pallone: ci si allinea e si spinge
    else { const s = Math.sign(side) || 1; x = bx - ax * 10 - az * s * 7.5; z = bz - az * 10 + ax * s * 7.5; } // davanti: gli si gira attorno
  } else if (wing) { const s = wing % 2 ? 1 : -1; x = s * (wing > 4 ? 28 : wing > 2 ? 12 : 23); z = clamp(bz - a * (wing > 4 ? 34 : wing > 2 ? 24 : 9), -L + 8, L - 8); if (Math.hypot(x - k.x, z - k.z) < 5) { calm = true; x = bx; z = bz; } }
  else { x = bx * 0.42; z = -a * L * 0.86 + (bz + a * L) * 0.36; if (Math.hypot(x - k.x, z - k.z) < 6) { calm = true; x = bx; z = bz; } }
  x = clamp(x, -W + 2.5, W - 2.5); z = clamp(z, -L + 2.5, L + 4);
  for (const g of race.glues) if (race.karts[g.owner].team !== k.team && Math.hypot(g.x - k.x, g.z - k.z) < 13 && !lead) x += g.x > k.x ? -5 : 5;
  const err = wrap(Math.atan2(x - k.x, z - k.z) - k.h);
  // Contro una sponda: un attimo di retromarcia girando.
  k.still = Math.abs(k.v) < 3 && !calm && race.play === 'live' && k.spin <= 0 ? (k.still ?? 0) + DT : 0; if (k.still > 0.7) { k.back = 0.75; k.still = 0; }
  if (k.back > 0) { k.back -= DT; return { s: clamp(err * 2, -1, 1), g: false, b: true }; }
  if (k.item && k.roll <= 0 && (k.aiItem -= DT) <= 0) {
    const late = k.aiItem < -9, aim = Math.abs(err) < 0.3, foe = race.karts.some((o) => { if (o.team === k.team) return false; const fx = o.x - k.x, fz = o.z - k.z, f = Math.hypot(fx, fz); return f > 8 && f < 26 && (fx * Math.sin(k.h) + fz * Math.cos(k.h)) / f > 0.95; });
    const good = { turbo: aim && along < -1 && dist > 7 && dist < 32, soffio: Math.hypot(b.x - k.x, b.z - k.z) < 10 && (b.z - k.z) * a > 0, molla: aim && dist < 13 && b.y > 3.2, bomba: foe, scudo: true, colla: (b.z - k.z) * a < 0 || k.z * a < -25 }[k.item];
    if (good || late) { useInMatch(race, k); k.aiItem = (1 + race.rng() * 2.5) * race.lv.wait; }
  }
  const s = clamp(-err * 2.4, -1, 1);
  return { s: k.dizzy > 0 ? s * 0.6 + Math.sin(race.time * 6) * 0.5 : s, g: calm ? Math.abs(err) > 0.5 && k.v < 6 : Math.abs(err) < 1.5 || k.v < 9, b: Math.abs(err) > 2 && k.v > 12 };
}
/** Aiuti: gas automatico, e lo sterzo assistito qui tira verso il pallone. */
function aided(race, k, input) {
  if (!k.aid?.gas && !k.aid?.steer) return input; const out = { s: input.s, g: input.g || (!!k.aid.gas && !input.b), b: input.b };
  if (k.aid.steer && k.spin <= 0) { const b = race.ball, a = ahead(k.team), wrong = (b.z - k.z) * a < -2, x = b.x + (wrong ? (k.x > b.x ? 8 : -8) : 0), z = b.z - (wrong ? a * 9 : 0), to = clamp(-wrap(Math.atan2(x - k.x, z - k.z) - k.h) * 2, -1, 1) * mirror(race, k), w = Math.abs(input.s) < 0.1 ? 0.8 : 0.3; out.s = input.s * (1 - w) + to * w; }
  return out;
}

// ---------------------------------------------------------------- partita
/** Classifica: prima la squadra che vince, poi chi ha segnato di più. */
export function matchTable(race) {
  const [p, q] = race.goals, top = race.win ?? (p === q ? null : p > q ? 0 : 1), first = (k) => (top === null ? 0 : k.team === top ? 0 : 1);
  return [...race.karts].sort((a, b) => first(a) - first(b) || b.pts - a.pts || (b.stat.salvate ?? 0) - (a.stat.salvate ?? 0) || a.slot - b.slot);
}
const rank = (race) => matchTable(race).forEach((k, i) => { k.place = k.worst = i + 1; });
/** Fischio finale. Se è ancora pari dopo il tempo del gol d'oro vince chi ha tenuto di più il pallone nella metà avversaria. */
function finish(race) {
  const [p, q] = race.goals; race.win = p === q ? (race.press[0] >= race.press[1] ? 0 : 1) : p > q ? 0 : 1; race.byPress = p === q;
  race.ended = race.time; say(race, 'timeup'); rank(race); for (const k of race.karts) { k.done = race.time; k.item = null; k.boost = 0; k.drift = 0; }
}
export function stepMatch(race, inputs) {
  const before = race.time, b = race.ball; race.time += DT; if (before < 0 && race.time >= 0) { say(race, 'go'); say(race, 'whistle'); }
  for (const k of race.karts) moveKart(race, k, race.ended !== null ? IDLE : k.auto ? think(race, k) : aided(race, k, inputs[k.slot] ?? IDLE));
  if (race.time > 0) collide(race);
  if (race.ended !== null) { moveBall(race); if (race.time > race.ended + 2.5) race.over = true; return; }
  if (race.time < 0) return;
  if (race.play === 'live') {
    for (const k of race.karts) if (k.spin <= 0) touch(race, k);
    moveBall(race); unstick(race); if (Math.abs(b.z) > 4) race.press[b.z > 0 ? 0 : 1] += DT;
    if (Math.abs(b.z) > FIELD.L + BALL) { score(race); rank(race); if (race.golden) return finish(race); }
  } else {
    race.limit += DT; race.hold -= DT; moveBall(race); // a gioco fermo si ferma anche l'orologio
    if (race.hold <= 0) { if (race.play === 'goal') { race.play = 'kick'; race.hold = HOLD.kick; lineUp(race); centre(race, 11); race.glues = []; race.bombs = []; say(race, 'reset'); } else { race.play = 'live'; say(race, 'whistle'); } }
  }
  things(race);
  if (race.play === 'live') {
    const left = race.limit - race.time; if (left <= FINALE && !race.called) { race.called = true; say(race, 'lastcall'); }
    if (left <= 0) { if (race.goals[0] === race.goals[1] && !race.golden) { race.golden = true; race.limit += GOLDEN; say(race, 'golden'); } else finish(race); }
  }
  rank(race);
}
