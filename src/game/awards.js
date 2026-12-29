// I premi buffi della serata: si contano i fatti di ogni gara e si dà a ognuno il premio in cui spicca di più.

/** Per ogni premio: da quale conteggio viene e quanto è normale in una gara. */
const PRIZES = {
  ostacoli: [(s) => s.mover, 1], colpito: [(s) => s.hit, 2.5], colla: [(s) => s.glue, 1], salti: [(s) => s.land, 6], derapate: [(s) => s.slide, 6],
  sorpassi: [(s) => (s.overtake ?? 0) + (s.lead ?? 0), 4], barriere: [(s) => s.wall, 4], erba: [(s) => s.grass, 7], oggetti: [(s) => s.use, 6], rimonta: [(s) => s.rimonta, 1.5],
  testa: [(s) => s.first, 38], coda: [(s) => s.last, 38], parate: [(s) => s.block, 1.2], tamponi: [(s) => s.bump, 3], volo: [(s) => s.air, 9], clacson: [(s) => s.horn, 8],
  gol: [(s) => s.gol, 2], autogol: [(s) => s.autogol, 0.6], salvate: [(s) => s.salvate, 1],
  passaggi: [(s) => s.passaggi, 4], scoppi: [(s) => s.scoppi, 2.5], scorciatoie: [(s) => s.cut, 2], voti: [(s) => s.voti, 3],
  viola: [(s) => s.viola, 2], pulito: [(s) => s.pulito, 2], sosta: [(s) => s.sosta, 1], scatto: [(s) => s.scatto, 1], duello: [(s) => s.duello, 20], // pianeta Formula
};
export const PRIZE_IDS = Object.keys(PRIZES);
const kinds = (s, head) => Object.keys(s).filter((k) => k.startsWith(head)).length;
const EXTRA = { vittorie: (s) => s.vittorie, gare: (s) => s.gare, podi: (s) => s.podi, piste: (s) => kinds(s, 'p:'), personaggi: (s) => kinds(s, 'c:'), pole: (s) => s.pole, veloce: (s) => s.veloce };
/** Le misure con cui parlano premi, sfide e figurine. */
export const MEASURES = [...PRIZE_IDS, ...Object.keys(EXTRA)];
export const measure = (stat, what) => (EXTRA[what] ?? PRIZES[what][0])(stat) || 0;
/** A gara finita aggiunge ai conteggi del kart ciò che si sa solo alla fine. */
export function closeStats(k, pista, won = k.place === 1, podium = k.place <= 3) {
  const s = k.stat, ok = k.done !== null && !k.auto;
  s.rimonta = Math.max(0, k.worst - k.place); if (pista) s[`p:${pista}`] = 1; s[`c:${k.char}`] = 1;
  if (ok) { s.gare = 1; if (won) s.vittorie = 1; if (podium) s.podi = 1; }
  return s;
}
/** Ciò che il telefono somma nel suo album: numeri tondi, più pista e personaggio usati. */
export const forAlbum = (stat) => Object.fromEntries(MEASURES.filter((m) => m !== 'piste' && m !== 'personaggi').map((m) => [m, Math.round(measure(stat, m) * 10) / 10]).filter(([, n]) => n > 0));

/** Somma i conteggi di una gara a quelli della serata. rows: { pid, name, char, stat } solo persone. */
export function addStats(night, rows) {
  for (const { pid, name, char, stat } of rows) {
    const s = night.get(pid)?.stat ?? {}, sum = { ...s, races: (s.races ?? 0) + 1 };
    for (const [k, n] of Object.entries(stat)) sum[k] = (sum[k] ?? 0) + n;
    night.set(pid, { name, char, stat: sum });
  }
  return night;
}

/** I voti dati dalla tribuna contano per la serata anche se in quella gara non si è corso. */
export function addVotes(night, pid, name, char, n) {
  const p = night.get(pid) ?? { name, char, stat: { races: 1 } }; night.set(pid, { ...p, name, stat: { ...p.stat, voti: (p.stat.voti ?? 0) + n } }); return night;
}

/** Il momento più buffo della serata: il conteggio che esce di più dal normale. `lines` = frasi per tipo, con {nome} e {n}. */
const ODD = { hit: 2.5, mover: 1, wall: 4, glue: 1, horn: 8, scoppi: 2.5, bump: 3, grass: 7 };
export function funniest(night, lines) {
  let best = null; for (const p of night.values()) for (const [what, usual] of Object.entries(ODD)) { const n = Math.floor(p.stat[what] ?? 0), score = n / p.stat.races / usual; if (n >= 3 && lines[what] && score > (best?.score ?? 0)) best = { score, text: lines[what].replaceAll('{nome}', p.name).replaceAll('{n}', n) }; }
  return best?.text ?? null;
}

/** Un premio diverso a testa, prima gli abbinamenti più netti. Restituisce [{ pid, name, char, id, titolo, motivo }]. */
export function awards(night, texts, rng = Math.random) {
  const people = [...night], all = [];
  for (const [pid, p] of people) for (const [id, [read, typical]] of Object.entries(PRIZES)) {
    const n = Math.floor(read(p.stat) ?? 0); if (n < 2 || !texts[id]) continue;
    const rate = (q) => (read(q.stat) ?? 0) / q.stat.races, best = people.every(([o, q]) => o === pid || rate(q) <= rate(p));
    all.push({ pid, id, n, score: (rate(p) / typical) * (best ? 1 : 0.3) });
  }
  const out = [], used = new Set(), done = new Set();
  for (const a of all.sort((x, y) => y.score - x.score)) {
    if (used.has(a.id) || done.has(a.pid)) continue;
    used.add(a.id); done.add(a.pid);
    const { name, char } = night.get(a.pid), t = texts[a.id], line = t.motivi[Math.floor(rng() * t.motivi.length)];
    out.push({ pid: a.pid, name, char, id: a.id, titolo: t.titolo, motivo: line.replaceAll('{nome}', name).replaceAll('{n}', a.n) });
  }
  return out;
}
