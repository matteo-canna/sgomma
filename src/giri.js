// La classifica dei giri vista dal Mac: legge i tempi della pista, sceglie il fantasma da battere e manda i giri nuovi ai telefoni di chi li ha fatti.
import { makeTrail } from './game/record.js';

/** Chi battere adesso: quello scelto dal telefono, se c'è, altrimenti chi sta appena davanti al proprio tempo. `mio`: il giro migliore di chi guida, o null. Chi è già il più veloce non ha nessuno davanti. */
export function bersaglio(giri, { mio = null, io = null, scelto = null } = {}) {
  const altri = giri.filter((g) => g.id !== io); return altri.find((g) => g.id === scelto) ?? [...altri].reverse().find((g) => mio === null || g.t < mio) ?? null;
}
/** Il giro a pezzi, ognuno abbastanza corto da passare dalla stanza. */
export function aPezzi(k, t, data, id, most = 3000) { const n = Math.ceil(data.length / most); return Array.from({ length: n }, (_, i) => ({ t: 'giro', k, t0: Math.round(t * 1000) / 1000, id, i, n, b: data.slice(i * most, (i + 1) * most) })); }

/** `base()`: l'indirizzo del server. Un server vecchio, o senza rete, risponde male: allora la classifica non c'è e si gioca come prima. */
export function makeOnline(base, ask = (...a) => fetch(...a)) {
  const liste = new Map(), VALE = 90e3; const leggi = async (path) => { try { const r = await ask(`${base()}/giri/${path}`, { cache: 'no-store', signal: AbortSignal.timeout(6000) }); return r.ok && /json/.test(r.headers.get('content-type') ?? '') ? await r.json() : null; } catch { return null; } };
  return {
    giri: (k) => liste.get(k)?.giri ?? [],
    /** Aggiorna la classifica di una pista, se quella che c'è è vecchia. */
    async prendi(k, forza = false) { const c = liste.get(k); if (c && !forza && Date.now() - c.at < VALE) return c.giri; const a = await leggi(encodeURIComponent(k)); if (Array.isArray(a?.giri)) liste.set(k, { at: Date.now(), giri: a.giri.filter((g) => Number.isFinite(g?.t) && typeof g.name === 'string') }); return liste.get(k)?.giri ?? []; },
    /** Il fantasma di uno: { name, char, look, t, trail }, o null. */
    async fantasma(k, id) { const a = await leggi(`${encodeURIComponent(k)}/${id}`); if (!a || !Number.isFinite(a.t) || typeof a.data !== 'string' || a.data.length < 400) return null; try { return { id, name: String(a.name), char: a.char, look: a.look, t: a.t, trail: makeTrail(a.data) }; } catch { return null; } },
  };
}
