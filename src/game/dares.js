// Sfide lampo: un piccolo obiettivo a testa prima di ogni gara, che vale un punto in più per la serata.
import { measure } from './awards.js';

/** Si sanno solo a gara finita. */
const LATE = new Set(['rimonta', 'vittorie', 'podi', 'gare', 'piste', 'personaggi', 'veloce']);
/** Sfide di serata: si propongono solo quando manca l'ultimo passo, così possono riuscire in questa gara. */
const lastStep = (d, stat, track, char) => {
  const now = measure(stat, d.misura), more = { gare: 1, vittorie: 1, piste: stat[`p:${track.base}`] ? 0 : 1, personaggi: stat[`c:${char}`] ? 0 : 1 }[d.misura] ?? 0;
  return now < d.quanto && now + more >= d.quanto;
};
/** Allo stadio non ci sono sorpassi né curve: solo sfide che lì si possono vincere. */
const BALLS = ['gol', 'salvate'], PITCH = [...BALLS, 'oggetti', 'tamponi', 'clacson'];
/** Sul pianeta Formula non ci sono oggetti, salti né scorciatoie, e il prato non è un gioco. */
const DRIVING = ['sorpassi', 'testa', 'rimonta', 'vittorie', 'podi', 'gare', 'piste', 'personaggi'], FORMULA = ['viola', 'pulito', 'sosta', 'scatto', 'duello', 'veloce', 'pole'];
/** Chi corre con tanti giri si ferma ai box; con tre quasi mai: la sfida della sosta si propone solo quando serve fermarsi. */
const fits = (d, track, mode = 'gara', laps = 3) => (track.pure ? DRIVING.includes(d.misura) || (FORMULA.includes(d.misura) && !(d.misura === 'sosta' && (laps < 5 || track.moto))) : !FORMULA.includes(d.misura)) && (mode === 'calcio' ? PITCH.includes(d.misura) && d.dove === 'gara' : !BALLS.includes(d.misura)) && ['passaggi', 'scoppi'].includes(d.misura) === (mode === 'patata' && ['passaggi', 'scoppi'].includes(d.misura)) && !(d.misura === 'scorciatoie' && !track.cuts?.length) && d.misura !== 'voti' && !((d.misura === 'salti' || d.misura === 'volo') && !track.ramps.length) && !(d.misura === 'ostacoli' && !track.movers.length);

/**
 * people: [{ pid, char, level }] con level 0 (ultimo della serata) .. 1 (primo). used: pid -> Set di id già avuti stasera.
 * teams: coppie di pid che corrono insieme; a loro tocca una sfida da fare in due.
 */
export function pickDares({ people, teams = [], lists, night, used, track, mode, laps = 3, rng = Math.random }) {
  const out = new Map(), taken = new Set(), any = (l) => l[Math.floor(rng() * l.length)];
  const mine = (pid) => used.get(pid) ?? used.set(pid, new Set()).get(pid);
  const give = (pids, all) => {
    const open = all.filter((d) => !taken.has(d.id)), fresh = open.filter((d) => pids.every((p) => !mine(p).has(d.id))), d = any(fresh.length ? fresh : open);
    if (!d) return; taken.add(d.id); for (const p of pids) { mine(p).add(d.id); out.set(p, { ...d, pids, done: false, now: 0 }); }
  };
  for (const t of teams) give(t, lists.coppia.filter((d) => fits(d, track, mode, laps)));
  for (const p of people) if (!out.has(p.pid)) {
    // Chi è indietro riceve sfide facili, chi domina quelle toste.
    // Sul pianeta Formula due volte su tre la sfida parla proprio di monoposto.
    const stat = night.get(p.pid)?.stat ?? {}, solo = track.pure && rng() < 0.67, hard = p.level > 0.8 ? [2, 3] : p.level < 0.3 ? [1] : [1, 2];
    give([p.pid], lists.lampo.filter((d) => hard.includes(d.difficolta) && fits(d, track, mode, laps) && (!solo || FORMULA.includes(d.misura)) && (d.dove === 'gara' || lastStep(d, stat, track, p.char))));
  }
  return out;
}

/** Aggiorna i progressi. Restituisce i pid che ce l'hanno appena fatta. final = la gara è finita e i conti sono chiusi. */
export function checkDares(dares, karts, night, final = false) {
  const won = [];
  for (const [pid, d] of dares) {
    if (d.done) continue;
    const sum = d.pids.reduce((n, p) => n + (measure(karts.find((k) => k.pid === p)?.stat ?? {}, d.misura)), 0);
    // A fine gara i conti della serata comprendono già questa gara.
    d.now = Math.min(d.quanto, Math.floor(d.dove === 'serata' ? measure(night.get(pid)?.stat ?? {}, d.misura) : sum));
    if (LATE.has(d.misura) && !final) d.now = 0; else if (d.now >= d.quanto) { d.done = true; won.push(pid); }
  }
  return won;
}
