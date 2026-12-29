// Il Campionato: ciò che resta fra una serata e l'altra. Punti, vittorie, coppe, titoli e il miglior tempo su ogni pista.
import book from '../contenuti/campionato.json' with { type: 'json' };
import FORMULA from '../contenuti/formula.json' with { type: 'json' };
import { measure } from './awards.js';
import { PLANET_TRACKS, TRACKS } from './tracks.js';

export const TITLES = book.titoli, SEASON_RULE = book.regola;
/** Cambia quando le piste cambiano forma: i vecchi tempi non si possono più confrontare. Punti e titoli restano. */
const PISTE = 2;
/** Come sopra, ma solo per il pianeta Formula: cambia quando cambia il modo di guidare le monoposto. */
const GUIDA = 1;
/** Le singole piste che hanno cambiato percorso (`forma`): solo i loro tempi si azzerano. */
const FORME = Object.fromEntries([...TRACKS, ...PLANET_TRACKS].filter((t) => t.forma).map((t) => [t.id, t.forma]));
export const emptySeason = (now = Date.now()) => ({ v: 1, piste: PISTE, guida: GUIDA, forme: { ...FORME }, since: now, people: {}, records: {} });
/** Un salvataggio rovinato non blocca il gioco: si riparte da zero. */
export function loadSeason(text, now) { try { const s = JSON.parse(text); if (!(s?.v === 1 && s.people && s.records)) return emptySeason(now); if (s.piste !== PISTE) { s.records = Object.fromEntries(Object.entries(s.records).filter(([id]) => id === 'foresta')); s.piste = PISTE; } if (s.guida !== GUIDA) { for (const t of FORMULA) delete s.records[t.id]; s.guida = GUIDA; } for (const [id, n] of Object.entries(FORME)) if (s.forme?.[id] !== n) for (const k of Object.keys(s.records)) if (k.split('~')[0] === id) delete s.records[k]; s.forme = { ...FORME }; return s; } catch { return emptySeason(now); } }
const plain = (name) => name.trim().toLowerCase().replace(/\s+/g, ' ');
/** Ognuno si riconosce dal nome, così può cambiare telefono. Due con lo stesso nome nella stessa gara restano distinti. */
function whose(season, row, rows) {
  const key = plain(row.name), p = season.people[key];
  return p && p.pid !== row.pid && rows.some((r) => r !== row && r.pid === p.pid && plain(r.name) === key) ? `${key}~${row.pid.slice(0, 4)}` : key;
}
/** I giri migliori sul pianeta Formula: per pista (anche allo specchio) e per persona, { name, lap, sec: [3] }. Restano sul Mac con il Campionato. */
export const bestTimes = (season, track, name) => season.giri?.[track]?.[plain(name)] ?? null;
/** Tiene i tempi nuovi solo dove sono più bassi. Vero se è cambiato qualcosa. */
export function keepTimes(season, track, name, { lap, sec }) {
  const all = (season.giri ??= {})[track] ??= {}, was = all[plain(name)], less = (a, b) => (Number.isFinite(a) && (!Number.isFinite(b) || a < b) ? Math.round(a * 1000) / 1000 : b ?? null), now = { name, lap: less(lap, was?.lap), sec: [0, 1, 2].map((j) => less(sec[j], was?.sec?.[j])) };
  if (was && now.lap === was.lap && now.sec.every((t, j) => t === was.sec[j])) return false; all[plain(name)] = now; return true;
}
/** Il giro più veloce di sempre su una pista: { name, lap }, o null. */
export const fastestEver = (season, track) => Object.values(season.giri?.[track] ?? {}).filter((x) => Number.isFinite(x.lap)).sort((a, b) => a.lap - b.lap)[0] ?? null;
export const seasonTable = (season) => Object.entries(season.people).map(([key, p]) => ({ key, ...p })).sort((a, b) => b.pts - a.pts || b.wins - a.wins || a.name.localeCompare(b.name));
/** Quanto manca a un titolo: numero raggiunto, mai oltre il traguardo. */
export const titleProgress = (p, t) => Math.min(t.quanto, Math.floor(measure(p.stat, t.misura)));

/**
 * Aggiunge una gara. `rows`: solo persone, { pid, name, char, pts, won, stat, time }; `time` è il tempo valido per il record, o null.
 * Restituisce le novità: titoli appena vinti, record battuti, chi è passato in testa.
 */
export function addToSeason(season, rows, { track = null, cup = null, now = Date.now() } = {}) {
  const news = { titles: [], records: [], lead: null }, first = seasonTable(season)[0]?.key ?? null, day = new Date(now).toDateString(), keys = new Map(rows.map((r) => [r, whose(season, r, rows)]));
  for (const r of rows) {
    const p = season.people[keys.get(r)] ??= { pid: r.pid, name: r.name, char: r.char, pts: 0, wins: 0, races: 0, cups: 0, nights: 0, day: '', stat: {}, titles: [] };
    Object.assign(p, { pid: r.pid, name: r.name, char: r.char }); p.pts += r.pts; p.races++; if (r.won) p.wins++; if (cup === r.pid) p.cups++; if (p.day !== day) { p.day = day; p.nights++; }
    for (const [k, n] of Object.entries(r.stat)) if (Number.isFinite(n)) p.stat[k] = Math.round(((p.stat[k] ?? 0) + n) * 10) / 10;
    for (const t of TITLES) if (!p.titles.includes(t.id) && titleProgress(p, t) >= t.quanto) { p.titles.push(t.id); news.titles.push({ pid: r.pid, name: r.name, nome: t.nome }); }
    const best = track && season.records[track]; if (track && r.time !== null && (!best || r.time < best.t)) { season.records[track] = { t: r.time, name: r.name, char: r.char }; news.records = [{ pid: r.pid, name: r.name, t: r.time, old: news.records[0]?.old ?? best?.t ?? null }]; }
  }
  const top = seasonTable(season); if (top.length > 1 && top[0].key !== first && top[0].pts > top[1].pts) news.lead = top[0].name;
  return news;
}
/** Ciò che serve al telefono di `pid`. */
export function standingOf(season, pid) { const all = seasonTable(season), i = all.findIndex((p) => p.pid === pid); return i < 0 ? null : { pos: i + 1, of: all.length, pts: all[i].pts, wins: all[i].wins, titles: all[i].titles }; }
