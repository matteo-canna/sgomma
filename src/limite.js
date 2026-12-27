// Il limite gratuito di Cloudflare: 100.000 richieste al giorno per le stanze, e 20 messaggi ne valgono una. Riparte a mezzanotte UTC.
// Lo usano il ponte online, lo schermo e il telefono.
export const DAILY = 100000, PER = 20, NEAR = 0.8, ALMOST = 0.95;
const DAY = 86400e3;
export const dayOf = (now) => new Date(now).toISOString().slice(0, 10);
/** Millisecondi che mancano al nuovo giorno UTC. */
export const untilReset = (now) => DAY - (now % DAY);
/** Cloudflare rifiuta perché la quota gratuita del giorno è finita? Il testo esatto non è documentato: ci si affida alle parole chiave. */
export const isSpent = (e) => /free tier|exceeded allowed|exceeded.*(limit|quota)/i.test(`${e?.message ?? e ?? ''}`);
/** `messages` = messaggi di oggi; `refused` = Cloudflare sta già rifiutando. */
export function quotaOf({ messages = 0, refused = false, now = Date.now() }) {
  const part = messages / PER / DAILY;
  return { stato: refused ? 'finito' : part >= ALMOST ? 'quasi' : part >= NEAR ? 'vicino' : 'ok', parte: Math.min(1, Math.round(part * 1000) / 1000), manca: untilReset(now) };
}
/** « 3 ore e 12 minuti », « 1 minuto ». Per eccesso: chi torna quando diciamo noi deve trovare aperto. */
export function howLong(ms) {
  const m = Math.max(1, Math.ceil(ms / 60000)), h = Math.floor(m / 60), r = m % 60, mins = `${r} ${r === 1 ? 'minuto' : 'minuti'}`, hours = `${h} ${h === 1 ? 'ora' : 'ore'}`;
  return !h ? mins : r ? `${hours} e ${mins}` : hours;
}
/** Che cosa scrivere: { kind, title, text }, o null se non c'è niente da dire. `where`: 'app', 'web' o 'telefono'. */
export function warning(q, where) {
  if (!q || q.stato === 'ok') return null; const when = howLong(q.manca), pct = Math.floor(q.parte * 100);
  if (q.stato === 'finito') return { kind: 'finito', title: 'Limite online di oggi raggiunto', text: `Tra ${when} potrete tornare a giocare online.${{ app: ' Intanto si gioca con i telefoni sullo stesso Wi-Fi del Mac.', web: ' Intanto, con l\'app Mac, si gioca sullo stesso Wi-Fi.', telefono: '' }[where]}` };
  if (q.stato === 'quasi') return { kind: 'quasi', title: `Limite online quasi finito: ${pct}%`, text: `Il gioco online può fermarsi da un momento all'altro. Si riparte da zero tra ${when}.` };
  return { kind: 'vicino', title: `Usato l'${pct}% del gioco online di oggi`.replace(/l'(9)/, 'il $1'), text: `Si riparte da zero tra ${when}.` };
}
/** Tiene d'occhio il limite. `where()` = indirizzo del ponte; `tell(q)` a ogni notizia. Il tempo che manca si conta qui, senza fidarsi dell'orologio di chi gioca. */
export function watchQuota(where, tell, { every = 300e3, rest = 15e3, get = (u) => fetch(u, { cache: 'no-store' }), now = () => performance.now() } = {}) {
  let last = null, asked = -1e9, at = 0, busy = false;
  const current = () => (last ? { ...last, manca: Math.max(0, last.manca - (now() - at)) } : null);
  async function check(force = false) {
    if (busy || now() - asked < (force ? rest : every)) return; asked = now(); busy = true;
    try { const r = await get(`${where()}/limite.json`); if (r.ok) { const q = await r.json(); if (['ok', 'vicino', 'quasi', 'finito'].includes(q.stato) && q.manca >= 0) { last = q; at = now(); } } } catch { /* senza rete non si sa: resta l'ultima notizia */ }
    busy = false; tell(current());
  }
  return { check, current, /** Da chiamare ogni tanto. A mezzanotte UTC si richiede subito. */ tick() { const q = current(); if (q && q.manca === 0) { check(true); return; } check(); if (q) tell(q); } };
}
