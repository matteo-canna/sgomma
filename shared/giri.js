// La classifica dei giri del pianeta Formula: il giro migliore di ogni profilo su ogni pista, col suo fantasma. La tengono il Durable Object dei profili e il server locale.
//
//   GET  /giri/<pista>        i giri migliori: [{ id, name, char, color, t }] dal più veloce. Pubblica.
//   GET  /giri/<pista>/<id>   il giro di uno: { id, name, char, look, t, data }. Pubblica.
//   PUT  /giri/<pista>        col token del profilo, { t, data } -> { posto, di, mio, battuto }
//
// Nell'archivio: r:<pista>:<id> = { t, at } e z:<pista>:<id> = { data, look }, il fantasma, a parte: la classifica si legge senza toccare i fantasmi.
// Il tempo lo misura il Mac e lo manda il telefono di chi l'ha fatto: chi vuole barare può, come in ogni gioco che gira a casa di chi gioca. Qui si controlla che il giro sia possibile
// e che il fantasma racconti lo stesso giro: durata giusta, punti vicini fra loro, partenza e arrivo nello stesso posto.
import { SHAPE } from './profili.js';

export const GIRI_PATH = '/giri', MOST = 100, MAX_LAP = 32768;
/** Secondi fra cui un giro è credibile, punti al secondo del fantasma, metri al secondo oltre i quali nessuno va, giri in un'ora per profilo. */
const TEMPO = [18, 180], OGNI = 0.1, VELOCE = 110, ORA = 40;
const pista = (v) => typeof v === 'string' && /^[a-z0-9-]{2,24}(~specchio|~notte)?$/.test(v);
const reply = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store', 'access-control-allow-origin': '*' } });

/** Il fantasma è fatto bene? `data`: quattro numeri da due byte per punto (x, z a cinque centimetri, verso, quota), in base 64, uno ogni decimo. */
export function buono(t, data) {
  if (!Number.isFinite(t) || t < TEMPO[0] || t > TEMPO[1] || typeof data !== 'string' || data.length > MAX_LAP || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) return false;
  let raw; try { raw = atob(data); } catch { return false; } if (raw.length % 8) return false; const n = raw.length / 8; if (Math.abs(n * OGNI - t) > 0.6) return false;
  const v = new DataView(Uint8Array.from(raw, (c) => c.charCodeAt(0)).buffer), at = (i) => [v.getInt16(i * 8, true) / 20, v.getInt16(i * 8 + 2, true) / 20]; let lungo = 0;
  for (let i = 1; i < n; i++) { const [a, b] = at(i - 1), [x, z] = at(i), d = Math.hypot(x - a, z - b); if (d > VELOCE * OGNI) return false; lungo += d; }
  const [a, b] = at(0), [x, z] = at(n - 1); return lungo > 900 && Math.hypot(x - a, z - b) < 40;
}

/** `profili`: { owner(request) -> { p } , store }. `isTrack`: online si controlla che la pista esista davvero. */
export function makeGiri(store, { owner, readBody, isTrack = pista, now = Date.now }) {
  const seen = new Map(), chiave = (k, id = '') => `r:${k}:${id}`;
  const card = (id, r) => { const p = store.get(`p:${id}`); return p ? { id, name: p.name, char: p.char, color: p.look.color ?? p.char, t: r.t } : null; };
  /** Dal più veloce; a pari tempo chi l'ha fatto prima. Chi non ha più il profilo non c'è. */
  const lista = (k) => store.list(chiave(k)).map(([key, r]) => ({ id: key.slice(chiave(k).length), r })).sort((a, b) => a.r.t - b.r.t || a.r.at - b.r.at);
  function piano(id) { const t = now(); for (const [k, v] of seen) if (t - v.at > 3600e3) seen.delete(k); const v = seen.get(id) ?? { n: 0, at: t }; v.n++; seen.set(id, v); return v.n > ORA; }
  return async function giri(request) {
    const [k, id, more] = decodeURIComponent(new URL(request.url).pathname.slice(GIRI_PATH.length + 1)).split('/'); if (request.method === 'OPTIONS') return reply({});
    if (!pista(k) || !isTrack(k) || more !== undefined) return reply({ errore: 'assente' }, 404);
    if (request.method === 'GET' && id === undefined) return reply({ giri: lista(k).map(({ id: who, r }) => card(who, r)).filter(Boolean).slice(0, MOST) });
    if (request.method === 'GET') { const r = /^[0-9a-f]{16}$/.test(id) && store.get(chiave(k, id)), z = r && store.get(`z:${k}:${id}`), c = z && card(id, r); return c ? reply({ ...c, look: SHAPE.cleanLook(z.look), data: z.data }) : reply({ errore: 'assente' }, 404); }
    if (request.method !== 'PUT' || id !== undefined) return reply({ errore: 'assente' }, 404);
    const { p } = await owner(request), body = await readBody(request, MAX_LAP + 512), t = Math.round(Number(body.t) * 1000) / 1000; if (!buono(t, body.data)) return reply({ errore: 'dati' }, 400);
    const old = store.get(chiave(k, p.id)), prima = lista(k), meglio = !old || t < old.t; if (meglio && piano(p.id)) return reply({ errore: 'attesa' }, 429);
    if (meglio) { store.put(chiave(k, p.id), { t, at: now() }); store.put(`z:${k}:${p.id}`, { data: body.data, look: p.look }); }
    const dopo = lista(k), posto = dopo.findIndex((x) => x.id === p.id) + 1, era = old ? prima.findIndex((x) => x.id === p.id) + 1 : null, sotto = meglio && (era === null || posto < era) ? dopo[posto] : null;
    // Si tengono i migliori cento: oltre, il più lento lascia il posto.
    for (const x of dopo.slice(MOST)) { store.delete(chiave(k, x.id)); store.delete(`z:${k}:${x.id}`); }
    return reply({ posto, di: dopo.length, mio: Math.min(t, old?.t ?? Infinity), battuto: sotto ? card(sotto.id, sotto.r)?.name ?? null : null });
  };
}
export const isGiri = (pathname) => pathname.startsWith(`${GIRI_PATH}/`);
