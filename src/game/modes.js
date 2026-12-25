// Le modalità: durata, punti e regole proprie. La fisica resta in sim.js, che chiama questi ganci solo se ci sono.
export const MODES = {
  gara: { name: 'Tutti contro tutti', brief: 'Tre giri, vince chi arriva primo.' },
  coppie: { name: 'Sfida a Coppie', brief: 'Due contro due: si sommano i punti della squadra.' },
  corona: { name: 'Acchiappa Corona', brief: 'Un punto al secondo a chi ha la corona. Tocca il kart per rubarla!', limit: 120, unit: 's di corona' },
  stelle: { name: 'Caccia alle Stelle', brief: 'Raccogli stelle per 90 secondi. Se ti colpiscono ne perdi due!', limit: 90, unit: 'punti' },
  pazza: { name: 'Gara Pazza', brief: 'Tre giri, e ogni 15 secondi una regola assurda per tutti.' },
};
export const MODE_IDS = Object.keys(MODES);
export const CHAOS = ['calmo', 'normale', 'scatenato'];

/** Valori normali di ciò che una mini-regola può cambiare. */
export const NORMAL = Object.freeze({ velocita: 1, sterzo: 1, aderenza: 1, gravita: 1, scala: 1, rimbalzo: 1, specchio: false, oggetto: null });
export const MINI = { first: 8, every: 15, warn: 3 };
export const LAST = 20;              // finale: nelle Stelle vale doppio
const CROWN_AT = 95, CROWN_LOCK = 1.6, STAR_BACK = 2.5, STAR_SWAP = 30, STAR_REACH = 6.8;

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const gap = (L, a, b) => ((((a - b) % L) + L * 1.5) % L) - L / 2;
const say = (race, type, k, extra) => race.events.push({ type, slot: k?.slot, ...extra });
const left = (race) => race.limit - race.time;
export const doubled = (race) => race.mode === 'stelle' && left(race) <= LAST;

function giveCrown(race, k, from = null) {
  const c = race.crown;
  Object.assign(c, { holder: k.slot, lock: CROWN_LOCK, free: 0 });
  k.stat.corona = (k.stat.corona ?? 0) + 1;
  if (from) say(race, 'crownlost', from);
  say(race, 'crown', k, { from: from?.slot ?? null });
}
function dropCrown(race, k) {
  const p = race.track.at(k.dist, clamp(k.lat, -7, 7));
  Object.assign(race.crown, { holder: null, lock: 0.9, x: p.x, z: p.z, d: k.dist, lat: clamp(k.lat, -7, 7) });
  say(race, 'crownlost', k);
}

const corona = {
  init(race) { const p = race.track.at(CROWN_AT); race.crown = { holder: null, lock: 0, x: p.x, z: p.z, d: CROWN_AT, lat: 0 }; },
  tick(race, dt) {
    const c = race.crown; c.lock = Math.max(0, c.lock - dt);
    if (c.holder !== null) { const k = race.karts[c.holder]; if (k.done === null) k.pts += dt; return; }
    if (c.lock > 0) return;
    // Nessuno la raccoglie e l'hanno superata tutti: torna davanti al gruppo, così la si rincorre ancora.
    c.free = (c.free ?? 0) + dt;
    const g = race.karts.map((k) => gap(race.track.length, c.d, k.dist));
    if (c.free > 2.5 && g.every((n) => n < -6 || n > 150)) { const front = race.karts.reduce((a, b) => (gap(race.track.length, b.dist, a.dist) > 0 ? b : a)), d = front.dist + 70, p = race.track.at(d, 0); Object.assign(c, { x: p.x, z: p.z, d, lat: 0, free: 0 }); say(race, 'crownback'); return; }
    for (const k of race.karts) if (k.done === null && k.spin <= 0 && k.y < 2.5 && (k.x - c.x) ** 2 + (k.z - c.z) ** 2 < 9) return giveCrown(race, k);
  },
  /** Chi porta la corona va piano, chi è rimasto indietro lo raggiunge in fretta. */
  speed(race, k) {
    const h = race.crown.holder, L = race.track.length;
    if (h === k.slot) return 0.9;
    const g = gap(L, h === null ? race.crown.d : race.karts[h].dist, k.dist);
    return g > 25 ? 1 + clamp((g - 25) / 260, 0, 0.32) : 1;
  },
  touch(race, a, b, guard) {
    const c = race.crown; if (c.lock > 0 || c.holder === null) return;
    const from = [a, b].find((k) => k.slot === c.holder), to = from === a ? b : a;
    if (!from || to.spin > 0 || to.done !== null) return;
    if (guard(from)) { c.lock = 0.8; return; } // lo scudo salva la corona una volta
    giveCrown(race, to, from);
  },
  struck(race, k, from) {
    if (race.crown.holder !== k.slot) return;
    if (from && from !== k && from.done === null) giveCrown(race, from, k); else dropCrown(race, k);
  },
  /** Computer: chi insegue punta la corona, chi è davanti la aspetta. */
  steer(race, k, lat) {
    const c = race.crown, L = race.track.length, h = c.holder === null ? null : race.karts[c.holder];
    k.ease = 1;
    if (h === k) return lat;
    const g = gap(L, h ? h.dist : c.d, k.dist);
    if (g < -4 && g > -120 && race.time > 3) k.ease = g > -18 ? 0.72 : 0.6;
    return g > -30 && g < 40 ? (h ? h.lat : c.lat) : lat;
  },
};

const placeStars = (race, n) => {
  const { track } = race;
  race.scheme = n; race.stars = race.schemes[n].map((s) => ({ id: race.nextId++, d: s.f * track.length, lat: s.lat, punti: s.punti, off: 0, ...pos(track, s.f * track.length, s.lat) }));
};
const pos = (track, d, lat) => { const p = track.at(d, lat); return { x: p.x, z: p.z }; };
const stelle = {
  init(race) { race.loose = []; race.swapAt = STAR_SWAP; placeStars(race, Math.floor(race.rng() * race.schemes.length)); },
  tick(race, dt) {
    if (race.time >= race.swapAt && left(race) > 5) { race.swapAt += STAR_SWAP; placeStars(race, (race.scheme + 1 + Math.floor(race.rng() * (race.schemes.length - 1))) % race.schemes.length); }
    const twice = doubled(race) ? 2 : 1;
    const taker = (s) => race.karts.find((k) => k.done === null && k.spin <= 0 && k.y < 3.2 && (k.x - s.x) ** 2 + (k.z - s.z) ** 2 < STAR_REACH);
    const take = (k, s) => { k.pts += s.punti * twice; k.stat.stelle = (k.stat.stelle ?? 0) + 1; say(race, 'star', k, { punti: s.punti * twice, big: s.punti === 3 }); };
    for (const s of race.stars) { s.off = Math.max(0, s.off - dt); if (s.off > 0) continue; const k = taker(s); if (k) { s.off = STAR_BACK; take(k, s); } }
    race.loose = race.loose.filter((s) => { s.life -= dt; s.arm -= dt; if (s.life <= 0) return false; const k = s.arm <= 0 && taker(s); if (k) take(k, s); return !k; });
  },
  struck(race, k) {
    const n = Math.min(2, k.pts); if (!n) return;
    k.pts -= n; say(race, 'starlost', k, { n });
    for (let i = 0; i < n; i++) { const d = k.dist + 5 + i * 5, lat = clamp(k.lat + (i ? -3 : 3), -7, 7); race.loose.push({ id: race.nextId++, d, lat, punti: 1, life: 9, arm: 0.7, ...pos(race.track, d, lat) }); }
  },
  steer(race, k, lat) {
    // Il computer punta la stella più vicina, ma non le vede tutte: resta battibile.
    let best = null, bd = 46;
    for (const s of [...race.stars, ...race.loose]) { if (s.off > 0 || (s.id * 7 + k.slot * 3) % 10 < 4) continue; const g = gap(race.track.length, s.d, k.dist); if (g > 3 && g < bd) { bd = g; best = s; } }
    return best ? best.lat : lat;
  },
};

const pazza = {
  init(race) { race.mini = race.nextMini = null; race.miniAt = MINI.first; race.lastMini = null; },
  tick(race) {
    if (race.nextMini === null && race.time >= race.miniAt - MINI.warn) { race.nextMini = pickMini(race.minis, race.lastMini, race.avoid, race.used ??= new Set(), race.rng); say(race, 'miniwarn', null, { mini: race.nextMini }); }
    if (race.mini && race.time >= race.miniEnd) { race.mini = null; race.fx = NORMAL; say(race, 'miniend'); }
    if (race.nextMini && race.time >= race.miniAt) {
      const m = race.nextMini; race.mini = m; race.lastMini = m.id; race.nextMini = null; race.miniEnd = race.time + m.secondi; race.miniAt += MINI.every;
      race.fx = { ...NORMAL, ...m.effetti };
      if (race.fx.oggetto) for (const k of race.karts) if (k.done === null) { k.item = race.fx.oggetto; k.roll = 0.5; k.aiItem = 0.4 + race.rng() * 3; }
      say(race, 'mini', null, { mini: m });
    }
  },
};
/** Una mini-regola non ancora uscita in questa gara e che non stona dopo la precedente. */
export function pickMini(all, last, avoid, used, rng = Math.random) {
  const clash = (id) => avoid.some((p) => p.includes(id) && p.includes(last)), fine = all.filter((m) => m.id !== last && !clash(m.id));
  const fresh = fine.filter((m) => !used.has(m.id)), pool = fresh.length ? fresh : fine, m = pool[Math.floor(rng() * pool.length)];
  used.add(m.id); return m;
}

export const RULES = { corona, stelle, pazza };
