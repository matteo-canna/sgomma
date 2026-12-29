// Le modalità: durata, punti e regole proprie. La fisica resta in sim.js, che chiama questi ganci solo se ci sono.
export const MODES = {
  gara: { name: 'Tutti contro tutti', brief: 'Tre giri, vince chi arriva primo.' },
  coppie: { name: 'Sfida a Coppie', brief: 'Due squadre, da 2 a 8 kart: si sommano i punti di tutti.' },
  corona: { name: 'Acchiappa Corona', brief: 'Un punto al secondo a chi ha la corona. Tocca il kart per rubarla!', limit: 120, unit: 's di corona' },
  stelle: { name: 'Caccia alle Stelle', brief: 'Raccogli stelle per 90 secondi. Se ti colpiscono ne perdi due!', limit: 90, unit: 'punti' },
  pazza: { name: 'Gara Pazza', brief: 'Tre giri, e ogni 15 secondi una regola assurda per tutti.' },
  patata: { name: 'Patata Bollente', brief: 'Chi ha la patata tocca un altro kart per passarla, prima che scoppi!', limit: 120, unit: 'punti' },
  calcio: { name: 'Kart-Calcio', brief: 'Due squadre, da 2 a 8 kart: spingete il pallone gigante in porta. Tre minuti!', limit: 180, unit: 'gol', arena: true },
};
/** Si gioca a squadre: da due contro due a otto contro otto. */
export const TEAMS = new Set(['coppie', 'calcio']);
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
/** Dove cade qualcosa perché si possa riprendere: sempre sull'asfalto. */
const inside = (race, lat, d, edge = 2) => { const { half } = race.track.roomAt(d); return clamp(lat, edge - half, half - edge); };
export const doubled = (race) => race.mode === 'stelle' && left(race) <= LAST;

function giveCrown(race, k, from = null) {
  const c = race.crown;
  Object.assign(c, { holder: k.slot, lock: CROWN_LOCK, free: 0 });
  k.stat.corona = (k.stat.corona ?? 0) + 1;
  if (from) say(race, 'crownlost', from);
  say(race, 'crown', k, { from: from?.slot ?? null });
}
function dropCrown(race, k) {
  const lat = inside(race, k.lat, k.dist), p = race.track.at(k.dist, lat);
  Object.assign(race.crown, { holder: null, lock: 0.9, x: p.x, z: p.z, d: k.dist, lat });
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
    for (const k of race.karts) if (k.done === null && k.spin <= 0 && k.y < 2.5 && (k.x - c.x) ** 2 + (k.z - c.z) ** 2 < 9 && !race.track.split(k.dist, c.d)) return giveCrown(race, k);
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
  race.scheme = n;
  // Sulle strade larghe ogni stella piccola ne ha una seconda dall'altra parte, poco più avanti.
  const twin = track.wide > 1.3 ? race.schemes[n].filter((s) => s.punti === 1).map((s) => ({ ...s, f: (s.f + 0.018) % 1, lat: s.lat > 0 ? s.lat - 6 : s.lat + 6 })) : [];
  race.stars = [...race.schemes[n], ...twin].map((s) => ({ id: race.nextId++, d: s.f * track.length, lat: s.lat * wide(track, s), punti: s.punti, off: 0, ...pos(track, s.f * track.length, s.lat * wide(track, s)) }));
};
/** Quanto è larga la strada lì, rispetto a una normale: ciò che sta di lato si allarga e si stringe con lei. */
const wide = (track, s) => track.wide * track.roomAt(s.f * track.length).half / track.half;
const pos = (track, d, lat) => { const p = track.at(d, lat); return { x: p.x, z: p.z }; };
const stelle = {
  init(race) { race.loose = []; race.swapAt = STAR_SWAP; placeStars(race, Math.floor(race.rng() * race.schemes.length)); },
  tick(race, dt) {
    if (race.time >= race.swapAt && left(race) > 5) { race.swapAt += STAR_SWAP; placeStars(race, (race.scheme + 1 + Math.floor(race.rng() * (race.schemes.length - 1))) % race.schemes.length); }
    const twice = doubled(race) ? 2 : 1;
    const taker = (s) => race.karts.find((k) => k.done === null && k.spin <= 0 && k.y < 3.2 && (k.x - s.x) ** 2 + (k.z - s.z) ** 2 < STAR_REACH && !race.track.split(k.dist, s.d));
    const take = (k, s) => { k.pts += s.punti * twice; k.stat.stelle = (k.stat.stelle ?? 0) + 1; say(race, 'star', k, { punti: s.punti * twice, big: s.punti === 3 }); };
    for (const s of race.stars) { s.off = Math.max(0, s.off - dt); if (s.off > 0) continue; const k = taker(s); if (k) { s.off = STAR_BACK; take(k, s); } }
    race.loose = race.loose.filter((s) => { s.life -= dt; s.arm -= dt; if (s.life <= 0) return false; const k = s.arm <= 0 && taker(s); if (k) take(k, s); return !k; });
  },
  struck(race, k) {
    const n = Math.min(2, k.pts); if (!n) return;
    k.pts -= n; say(race, 'starlost', k, { n });
    for (let i = 0; i < n; i++) { const d = k.dist + 5 + i * 5, lat = inside(race, k.lat + (i ? -3 : 3), d); race.loose.push({ id: race.nextId++, d, lat, punti: 1, life: 9, arm: 0.7, ...pos(race.track, d, lat) }); }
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

// ---- Patata Bollente: chi ce l'ha insegue, gli altri scappano e fanno punti.
/** Per ogni caos: secondi di miccia, punti persi allo scoppio, punti al secondo per chi scappa, velocità di chi ce l'ha, tregua dopo un passaggio, quante patate. */
const SPUDS = [
  { miccia: [15, 21], perde: 3, guadagno: 0.4, velocita: 1.09, tregua: 1.6, quante: 1 },
  { miccia: [11, 17], perde: 4, guadagno: 0.5, velocita: 1.11, tregua: 1.3, quante: 1 },
  { miccia: [8, 13], perde: 4, guadagno: 0.6, velocita: 1.14, tregua: 1, quante: 2 },
];
const holds = (race, k) => race.spuds.some((s) => s.holder === k.slot);
/** La patata nuova va a chi ha più punti, così chi è in testa non dorme mai. */
function serve(race, s) {
  const free = race.karts.filter((k) => k.done === null && !holds(race, k)); if (!free.length) return;
  const best = Math.max(...free.map((k) => Math.floor(k.pts))), top = free.filter((k) => Math.floor(k.pts) === best), k = top[Math.floor(race.rng() * top.length)], [a, b] = race.spud.miccia;
  Object.assign(s, { holder: k.slot, fuse: a + race.rng() * (b - a), lock: 2, wait: 0 }); say(race, 'spud', k, { from: null });
}
function pass(race, s, to, from) {
  s.holder = to.slot; s.lock = race.spud.tregua; from.stat.passaggi = (from.stat.passaggi ?? 0) + 1; from.safe = Math.max(from.safe, 0.5);
  say(race, 'spudpass', from, { to: to.slot }); say(race, 'spud', to, { from: from.slot });
}
const patata = {
  init(race) { race.spud = race.spudRules?.[race.caos] ?? SPUDS[race.caos]; race.spuds = Array.from({ length: race.spud.quante + Math.floor(race.karts.length / 5) }, /* in tanti ne girano di più */ (_, i) => ({ id: i, holder: null, fuse: 0, lock: 0, wait: 3 + i * 4 })); },
  tick(race, dt) {
    for (const s of race.spuds) {
      if (s.holder === null) { s.wait -= dt; if (s.wait <= 0 && left(race) > 6) serve(race, s); continue; }
      s.lock = Math.max(0, s.lock - dt); s.fuse -= dt; const k = race.karts[s.holder];
      if (s.fuse > 0) continue;
      const n = Math.min(race.spud.perde, Math.floor(k.pts)); k.pts -= n; k.stat.scoppi = (k.stat.scoppi ?? 0) + 1; k.safe = 0; k.shield = 0;
      Object.assign(s, { holder: null, wait: 2.6 }); say(race, 'spudboom', k, { n }); race.events.push({ type: 'boom', slot: k.slot, x: k.x, z: k.z, d: k.dist, big: true }); race.hurt(k, 'patata');
    }
    for (const k of race.karts) if (k.done === null && !holds(race, k)) k.pts += dt * race.spud.guadagno;
  },
  /** Chi ha la patata corre un po' di più; chi è lontanissimo davanti rallenta, chi è rimasto dietro recupera. */
  speed(race, k) {
    const L = race.track.length; if (holds(race, k)) { const near = Math.min(...race.karts.filter((o) => o !== k && !holds(race, o)).map((o) => { const g = gap(L, o.dist, k.dist); return g < -4 ? 400 : Math.abs(g); })); return race.spud.velocita * (1 + clamp((near - 25) / 200, 0, 0.3)); }
    const s = race.spuds.find((x) => x.holder !== null); if (!s) return 1;
    const g = gap(L, race.karts[s.holder].dist, k.dist); return g < -45 ? 0.88 : g > 25 ? 1 + clamp((g - 25) / 260, 0, 0.3) : 1;
  },
  touch(race, a, b, guard) {
    for (const s of race.spuds) {
      if (s.holder === null || s.lock > 0) continue;
      const from = [a, b].find((k) => k.slot === s.holder), to = from === a ? b : a;
      if (!from || to.done !== null || to.spin > 0 || holds(race, to)) continue;
      if (guard(to)) { s.lock = 0.8; continue; } // lo scudo la respinge una volta
      pass(race, s, to, from);
    }
  },
  /** Colpire qualcuno con un oggetto gli spedisce la patata. */
  struck(race, k, from) { const s = from && race.spuds.find((x) => x.holder === from.slot); if (s && k !== from && k.done === null && !holds(race, k)) pass(race, s, k, from); },
  /** Computer: chi ha la patata punta il kart più vicino, gli altri si spostano. */
  steer(race, k, lat) {
    const L = race.track.length; k.ease = 1;
    if (holds(race, k)) {
      let best = null, bd = 60; for (const o of race.karts) if (o !== k && o.done === null && !holds(race, o)) { const g = gap(L, o.dist, k.dist), d = g < 0 ? -g * 1.6 : g; if (d < bd) { bd = d; best = o; } }
      if (!best) return lat; if (gap(L, best.dist, k.dist) < -3) k.ease = 0.7; return best.lat;
    }
    for (const s of race.spuds) { if (s.holder === null) continue; const h = race.karts[s.holder], g = gap(L, h.dist, k.dist); if (Math.abs(g) < 13 && Math.abs(h.lat - k.lat) < 4.5) return inside(race, k.lat + (k.lat >= h.lat ? 4 : -4), k.dist, 2.5); }
    return lat;
  },
};

export const RULES = { corona, stelle, pazza, patata };
