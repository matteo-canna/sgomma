// La radio dal box: poche frasi, una alla volta, solo quando servono a chi guida. Qui si decide che cosa dire e a chi; a scriverla pensa main.js, a leggerla ad alta voce parla.js.
import FRASI from '../contenuti/radio.json' with { type: 'json' };
import { tendenza } from './weekend.js';

/** Quanto conta ogni messaggio: con due insieme passa il più importante. */
export const PESO = { luci: 1, dietro: 2, davanti: 2, primo: 3, asciutto: 2, compagno: 2, pioggia: 5, taglio: 4, giroveloce: 5, fuoribox: 4, sostaperfetta: 5, gomme: 6, ultimogiro: 6, penalita: 7, sicura: 8, sicurabox: 8, sicurafine: 8, arrivo: 9, podio: 9, vittoria: 9 };
/** Secondi: fra un messaggio e l'altro, fra due distacchi, e quanto resta scritto. */
export const RADIO = { gap: 5, distacchi: 22, show: 3.4 };
const POSTI = ['', 'Primo', 'Secondo', 'Terzo', 'Quarto', 'Quinto', 'Sesto', 'Settimo', 'Ottavo', 'Nono', 'Decimo', 'Undicesimo', 'Dodicesimo', 'Tredicesimo', 'Quattordicesimo', 'Quindicesimo', 'Sedicesimo'];
/** Un distacco come lo direbbe una persona. */
export const aVoce = (t) => (t < 0.35 ? 'pochissimo' : t < 0.75 ? 'mezzo secondo' : t < 1.3 ? 'un secondo' : t < 1.75 ? 'un secondo e mezzo' : `${Math.round(t)} secondi`);

export function makeRadio({ rng = Math.random, frasi = FRASI } = {}) {
  let chi = new Map(); const stato = (k) => chi.get(k.slot) ?? chi.set(k.slot, { until: -9, peso: 0, gapAt: 12, last: {}, place: k.place, wet: false }).get(k.slot);
  /** Prova a dire `che` a `k`. Restituisce { slot, che, testo, peso } o null se non è il momento. */
  function di(race, k, che, dati = {}) {
    if (!k?.human || (k.auto && k.done === null)) return null; const s = stato(k), t = race.time, peso = PESO[che]; if (t < s.until && peso <= s.peso) return null;
    const all = frasi[che].filter((x, _, l) => l.length < 2 || x !== s.last[che]), x = all[Math.floor(rng() * all.length)]; s.last[che] = x; s.until = t + RADIO.gap; s.peso = peso;
    return { slot: k.slot, che, peso, testo: x.replace(/\{(\w+)\}/g, (_, q) => dati[q] ?? '') };
  }
  return {
    reset() { chi = new Map(); },
    /** Un fatto della gara: la lista dei messaggi che ne nascono. */
    fatto(race, e) {
      const k = race.karts[e.slot], tutti = (f) => race.karts.map(f).filter(Boolean); if (race.quali) return [];
      switch (e.type) {
        case 'gomme': return [di(race, k, 'gomme')].filter(Boolean);
        case 'boxvia': return [di(race, k, e.come === 'perfetta' ? 'sostaperfetta' : 'fuoribox')].filter(Boolean);
        case 'taglio': return e.n > 1 ? [di(race, k, 'taglio')].filter(Boolean) : [];
        case 'penalita': return [di(race, k, 'penalita')].filter(Boolean);
        case 'passaboost': return [di(race, k, 'compagno', { nome: race.karts[e.by].name })].filter(Boolean);
        case 'laptime': return e.top && !e.first ? [di(race, k, 'giroveloce')].filter(Boolean) : [];
        case 'lap': return k.lap === race.laps && race.laps > 1 ? [di(race, k, 'ultimogiro')].filter(Boolean) : [];
        case 'sicura': return tutti((o) => (o.done === null ? di(race, o, o.gomma.vita < 0.5 && o.lap < race.laps ? 'sicurabox' : 'sicura') : null));
        case 'sicurafine': return tutti((o) => (o.done === null ? di(race, o, 'sicurafine') : null));
        default: return [];
      }
    },
    /** Quello che si vede guardando la gara: distacchi, prima posizione, pioggia. */
    guarda(race, line) {
      if (race.quali || race.time < 0 || race.laps > 1e3) return []; const out = [];
      for (const k of race.karts) {
        if (!k.human || k.auto) continue; const s = stato(k), t = race.time;
        if (k.done !== null) { if (!s.fine) { s.fine = true; s.until = -9; const m = di(race, k, k.place === 1 ? 'vittoria' : k.place <= 3 ? 'podio' : 'arrivo', { posto: POSTI[k.place] ?? `${k.place}º` }); if (m) out.push(m); } continue; }
        const wet = race.rain > 0.25 ? true : race.wet < 0.3 ? false : s.wet; if (wet !== s.wet) { s.wet = wet; const m = t > 4 && di(race, k, wet ? 'pioggia' : 'asciutto'); if (m) { out.push(m); continue; } }
        if (t > 15 && k.place === 1 && s.place > 1 && !race.sicura) { const m = di(race, k, 'primo'); if (m) out.push(m); } s.place = k.place;
        if (t < s.gapAt || t < s.until || race.sicura || k.box) continue;
        const i = line.indexOf(k), giu = line[i + 1], su = line[i - 1], d = giu && giu.done === null && !giu.box ? tendenza(k, giu) : null, a = su && su.done === null && !su.box ? tendenza(su, k) : null;
        const m = d && d.t < 1.3 && d.d < -0.04 ? di(race, k, 'dietro', { nome: giu.name, tempo: aVoce(d.t) }) : a && a.t < 2.6 && a.d < -0.12 ? di(race, k, 'davanti', { nome: su.name, tempo: aVoce(a.t) }) : null;
        if (m) { s.gapAt = t + RADIO.distacchi; out.push(m); }
      }
      return out;
    },
  };
}
