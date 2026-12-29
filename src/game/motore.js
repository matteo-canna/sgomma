// Il motore delle monoposto: che cosa si sente di chi gioca e di chi gli passa accanto. Qui si fanno solo i conti (giri, marcia, distanza, passaggio); a suonare pensa audio.js.
import { dash } from './guida.js';

/** Quanti motori insieme: quelli di chi gioca e quelli dei rivali più vicini. Oltre `far` metri un rivale non si sente. */
export const MOTORI = { miei: 4, altri: 3, far: 60 };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), SUONO = 170; // metri al secondo: più lento del vero, così il passaggio di un rivale si sente anche a queste velocità
/** Nota del motore a `rev` giri (0-1) in una marcia: sale con i giri, e un poco anche con le marce alte. */
export const nota = (rev, gear) => 88 + 178 * rev + (gear === 'N' ? 0 : gear * 7);
/** La nota di una moto: quattro cilindri a V, più alta e più secca. */
export const notaMoto = (rev, gear) => 112 + 246 * rev + (gear === 'N' ? 0 : gear * 8);
/** Prima del via i giri salgono con le luci, un colpo di gas alla volta. */
const attesa = (t, i) => (t < -3.6 ? 0.12 : clamp(0.32 + (t + 3.6) * 0.13, 0, 0.72) + Math.sin(t * 9 + i * 1.7) * 0.07);

export function makeMotori() {
  let was = new Map();
  const canta = (race, rev, gear) => (race.moto ? notaMoto : nota)(rev, gear), giri = (race, k) => { const d = dash(k.v); return race.time < 0 && !race.quali ? { rev: attesa(race.time, k.slot), gear: 1 } : { rev: d.rev || 0.12, gear: d.gear }; };
  return {
    reset() { was = new Map(); },
    /**
     * Un fotogramma: { voci: [{ id, f, vol, gas, pan, fischio }], colpi: [{ su, vol }] }. `f` nota, `gas` 0-1 (in rilascio il suono si chiude), `pan` da sinistra (-1) a destra (1),
     * `fischio` 0-1 = boost elettrico; `colpi` = cambi di marcia da far sentire adesso.
     */
    ascolta(race, dt) {
      const voci = [], colpi = [], people = race.karts.filter((k) => k.human).slice(0, MOTORI.miei), forte = 1 / Math.sqrt(Math.max(1, people.length)); if (dt <= 0) dt = 1 / 60;
      for (const k of people) {
        if (k.done !== null && race.time > k.done + 4) continue; const { rev, gear } = giri(race, k), p = was.get(k.slot) ?? { v: k.v, gear, gas: 1 }, spinge = race.time < 0 ? 1 : clamp(0.55 + ((k.v - p.v) / dt) * 0.12, 0.15, 1), gas = p.gas + (spinge - p.gas) * Math.min(1, dt * 9);
        if (race.time > 0 && gear !== p.gear && gear !== 'N' && p.gear !== 'N' && k.v > 6) colpi.push({ su: gear > p.gear, vol: forte });
        was.set(k.slot, { v: k.v, gear, gas }); voci.push({ id: `m${k.slot}`, moto: !!race.moto, f: canta(race, rev, gear) * (k.frena > 0.5 ? 1.06 : 1), vol: forte * (k.box?.fase === 'fermo' ? 0.5 : 1), gas, pan: 0, fischio: k.elec ? 1 : k.refill > 0.12 ? 0.25 : 0 });
      }
      // I rivali: ognuno lo sente la persona più vicina. Chi si avvicina suona più acuto, chi si allontana più grave.
      const vicini = []; for (const o of race.karts) {
        if (people.includes(o) || (o.done !== null && o.v < 3)) continue; let best = null; for (const k of people) { const dx = o.x - k.x, dz = o.z - k.z, d = Math.hypot(dx, dz); if (d < (best?.d ?? MOTORI.far)) best = { k, d, dx, dz }; }
        if (best) vicini.push({ o, ...best });
      }
      for (const { o, k, d, dx, dz } of vicini.sort((a, b) => a.d - b.d).slice(0, MOTORI.altri)) {
        const { rev, gear } = giri(race, o), corre = (q) => [Math.sin(q.dir) * q.v, Math.cos(q.dir) * q.v], [ax, az] = corre(o), [bx, bz] = corre(k), via = d > 0.5 ? ((ax - bx) * dx + (az - bz) * dz) / d : 0, lato = d > 0.5 ? (Math.sin(k.h) * dz - Math.cos(k.h) * dx) / d : 0;
        voci.push({ id: `r${o.slot}`, moto: !!race.moto, f: canta(race, rev, gear) * 0.97 * clamp(1 - via / SUONO, 0.72, 1.35), vol: 0.95 * forte * (1 - d / MOTORI.far) ** 1.6, gas: 0.8, pan: people.length > 1 ? 0 : clamp(lato, -1, 1) * 0.8, fischio: o.elec ? 0.5 : 0 });
      }
      return { voci, colpi };
    },
  };
}
