// La strada veloce via internet: un punto d'incontro di Cloudflare (TURN) dove telefono e computer si scambiano i comandi senza fare la coda, anche se sono su reti mobili diverse.
// Serve una chiave, che sta solo su Cloudflare (Worker, Variables and Secrets): TURN_KEY_ID e TURN_KEY_API_TOKEN. Senza, tutto funziona come prima, dal ponte.
// La chiave non esce mai di qui: a chi è in una stanza arriva un permesso che scade.
const API = 'https://rtc.live.cloudflare.com/v1/turn/keys';
/** Quanto vale un permesso, e dopo quanto se ne chiede uno nuovo: chi entra ha sempre davanti almeno quattro ore. */
export const TTL = 8 * 3600, FRESH = 4 * 3600e3;
/** Permessi al giorno, per tutte le stanze insieme: molto più di quanto serva, abbastanza poco da non far danni se qualcuno ne abusa. */
export const DAILY = 300;

/** Bastano tre indirizzi: con troppi il telefono ci mette di più a trovare la strada. */
export const few = (servers) => (Array.isArray(servers) ? servers : []).map((s) => ({ ...s, urls: [s.urls].flat().filter((u) => typeof u === 'string' && (/^stun:.*:3478$/.test(u) || /^turn:.*:3478\?transport=udp$/.test(u) || /^turns:.*:443\?transport=tcp$/.test(u))) })).filter((s) => s.urls.length);

/**
 * Gli indirizzi da dare a chi entra in una stanza, o null se la strada veloce non c'è. `store`: { get(), put(v) } = l'ultimo permesso di questa stanza;
 * `allow()` = si può chiederne un altro oggi?
 */
export async function strada(env, store, allow, { now = Date.now, ask = fetch } = {}) {
  const id = env?.TURN_KEY_ID, token = env?.TURN_KEY_API_TOKEN; if (!id || !token) return null;
  const kept = await store.get(); if (kept?.until > now()) return kept.servers;
  if (!(await allow())) return null;
  const r = await ask(`${API}/${encodeURIComponent(id)}/credentials/generate-ice-servers`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ ttl: TTL }), signal: AbortSignal.timeout(5000) });
  if (!r.ok) { console.warn('Strada veloce non disponibile:', r.status); return null; }
  const servers = few((await r.json()).iceServers); if (!servers.length) return null;
  await store.put({ servers, until: now() + FRESH }); return servers;
}
