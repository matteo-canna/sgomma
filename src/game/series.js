// La serata: punti che si sommano di gara in gara e voto della prossima pista.
import { POINTS } from './sim.js';

/** Aggiunge una gara. `rows` in ordine d'arrivo: { pid, name, char, done }; senza pid = computer. */
export function addRace(series, rows) {
  rows.forEach((r, i) => {
    r.pts = r.done === null ? 0 : POINTS[i] ?? 0;
    if (!r.pid) return;
    const s = series.get(r.pid) ?? { pts: 0, wins: 0, races: 0 };
    series.set(r.pid, { name: r.name, char: r.char, pts: s.pts + r.pts, wins: s.wins + (i === 0 && !r.squalificato ? 1 : 0), races: s.races + 1 });
    r.total = s.pts + r.pts;
  });
  return rows;
}
/** Un punto in più a chi supera la sua sfida lampo. */
export const addBonus = (series, pid, n = 1) => { const s = series.get(pid); if (s) s.pts += n; };
export const ranking = (series) => [...series.entries()].map(([pid, s]) => ({ pid, ...s })).sort((a, b) => b.pts - a.pts || b.wins - a.wins || a.name.localeCompare(b.name));

/** Vince la pista più votata; a pari voti si sorteggia, senza voti si pesca tra quelle non fatte di recente. */
export function pickTrack(ids, votes, recent = [], rng = Math.random) {
  const n = ids.map((id) => votes.filter((v) => v === id).length), top = Math.max(...n);
  if (!top) { const late = new Set(recent.slice(-Math.floor(ids.length * 0.7))), pool = ids.filter((id) => !late.has(id)); return recent.length ? pool[Math.floor(rng() * pool.length)] : ids[0]; }
  const tied = ids.filter((_, i) => n[i] === top);
  return tied[Math.floor(rng() * tied.length)];
}

/**
 * Turni quando ci sono più di 4 amici: gli ultimi arrivati lasciano il posto a chi aspetta.
 * seated e waiting sono pid (waiting in ordine d'attesa), order l'ordine d'arrivo dell'ultima gara.
 */
export function turnover(seated, waiting, order) {
  const n = Math.min(waiting.length, order.length), ranked = seated.filter((p) => order.includes(p)).sort((a, b) => order.indexOf(b) - order.indexOf(a));
  const out = ranked.slice(0, n);
  return { out, in: waiting.slice(0, out.length) };
}

export const CUP_RACES = 4;
/** Torneo: punti separati dalla serata; corrono anche i kart del computer. */
export const newCup = (plan = null) => ({ race: 0, of: plan?.gare.length ?? CUP_RACES, scores: new Map(), plan });
export function addCupRace(cup, rows) {
  cup.race++;
  for (const [i, r] of rows.entries()) {
    const id = r.pid ?? `cpu:${r.char}`, s = cup.scores.get(id) ?? { pts: 0, wins: 0 };
    cup.scores.set(id, { name: r.name, char: r.char, pts: s.pts + (r.squalificato ? 0 : r.pid ? r.pts : POINTS[i] ?? 0), wins: s.wins + (i === 0 && !r.squalificato ? 1 : 0) });
  }
  return cup;
}
export const cupDone = (cup) => cup.race >= cup.of;

const KEEP = 12 * 3600e3;
/** La serata si riprende se il gioco è stato chiuso da meno di 12 ore. */
export const packSeries = (series, now = Date.now()) => JSON.stringify({ at: now, rows: [...series] });
export function unpackSeries(text, now = Date.now()) {
  try { const { at, rows } = JSON.parse(text); return new Map(now - at < KEEP ? rows : []); } catch { return new Map(); }
}

// ---- Sfida a Coppie
/**
 * Divide le persone in due squadre uguali, `total` kart in tutto. `people`: [{ id, side }] nell'ordine d'arrivo, side = 0, 1 o null se non ha scelto.
 * Chi ha scelto ha la precedenza finché c'è posto; gli altri vanno dove siete in meno. Il computer riempie i posti rimasti.
 */
export function formTeams(people, total = 4) {
  const per = total / 2, n = [0, 0], out = new Map(), put = (id, t) => { out.set(id, t); n[t]++; };
  for (const p of people) if ((p.side === 0 || p.side === 1) && n[p.side] < per) put(p.id, p.side);
  for (const p of people) if (!out.has(p.id)) put(p.id, n[1] < n[0] ? 1 : 0);
  return { teams: out, free: [0, 1].flatMap((t) => Array(Math.max(0, per - n[t])).fill(t)) };
}
/** Punti delle due squadre secondo l'ordine dato: `rows` = [{ team, human, done }]. Durante la gara `done` non conta. */
export function teamPoints(rows, final = false) {
  const pts = [0, 0];
  rows.forEach((r, i) => { if (!(final && r.human && r.done === null)) pts[r.team] += POINTS[i] ?? 0; });
  // A pari punti vince la squadra di chi è arrivato primo.
  return { pts, win: pts[0] === pts[1] ? rows[0].team : pts[0] > pts[1] ? 0 : 1 };
}
/** Somma una gara al torneo a coppie; a pari punti contano le gare vinte, poi l'ultima gara. */
export function addTeamRace(cup, res) {
  cup.teams ??= { pts: [0, 0], wins: [0, 0] };
  const t = cup.teams; t.pts = t.pts.map((p, i) => p + res.pts[i]); t.wins[res.win]++;
  t.win = t.pts[0] !== t.pts[1] ? Number(t.pts[1] > t.pts[0]) : t.wins[0] !== t.wins[1] ? Number(t.wins[1] > t.wins[0]) : res.win;
  return t;
}

// ---- Campionato delle scuderie e GP a puntate (pianeta Formula)
/** Somma i punti di una gara alle scuderie. `rows` in ordine d'arrivo: { team, done, human }; chi non arriva non porta punti. */
export function addScuderie(cup, rows) {
  cup.scuderie ??= new Map(); rows.forEach((r, i) => { if (!r.team) return; const s = cup.scuderie.get(r.team) ?? { pts: 0, wins: 0 }; cup.scuderie.set(r.team, { pts: s.pts + (r.human && r.done === null ? 0 : POINTS[i] ?? 0), wins: s.wins + (i === 0 && !r.squalificato ? 1 : 0) }); }); return cup;
}
/** Le scuderie dalla prima all'ultima: { id, pts, wins }. */
export const classificaScuderie = (cup) => [...(cup.scuderie ?? new Map()).entries()].map(([id, s]) => ({ id, ...s })).sort((a, b) => b.pts - a.pts || b.wins - a.wins || a.id.localeCompare(b.id));
/** Le gare di un mini mondiale. */
export const MINI = 5;
/** Pesca le piste di un mini mondiale, sparse su tutto il calendario e diverse da `prima` quando si può. L'ordine resta quello del calendario. */
export function miniMondiale(ids, prima = [], rng = Math.random, n = MINI) {
  if (ids.length <= n) return [...ids]; const out = [];
  for (let i = 0; i < n; i++) { const a = Math.round((i * ids.length) / n), fetta = ids.slice(a, Math.round(((i + 1) * ids.length) / n)), nuove = fetta.filter((id) => !prima.includes(id)), da = nuove.length ? nuove : fetta; out.push(da[Math.floor(rng() * da.length)]); } return out;
}
/** Quanti GP interrotti si tengono da parte, e per quanto tempo. */
const SALVATI = 3, SCADE = 120 * 24 * 3600e3;
/** I GP interrotti, dal più recente. Un salvataggio rovinato non blocca il gioco. */
export function readCups(text, now = Date.now()) {
  try { return JSON.parse(text).filter((c) => c?.id && Number.isInteger(c.race) && c.race > 0 && c.race < c.of && c.plan?.gp && c.plan.gare?.length === c.of && Array.isArray(c.scores) && now - c.at < SCADE).slice(0, SALVATI); } catch { return []; }
}
/** Mette da parte il GP com'è adesso; se è finito lo toglie. Restituisce il nuovo elenco. */
export function keepCup(list, cup, now = Date.now()) {
  const others = list.filter((c) => c.id !== cup.id); if (cupDone(cup) || !cup.race) return others;
  return [{ at: now, id: cup.id, race: cup.race, of: cup.of, plan: cup.plan, giri: cup.giri, pro: cup.pro, quali: cup.quali, scores: [...cup.scores], scuderie: [...(cup.scuderie ?? [])] }, ...others].slice(0, SALVATI);
}
/** Riprende un GP messo da parte. */
export const wakeCup = (c) => ({ ...c, scores: new Map(c.scores), scuderie: new Map(c.scuderie) });
