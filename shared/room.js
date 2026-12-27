// Logica di una stanza: inoltra i comandi dei telefoni al gioco e viceversa.
// Nessuna dipendenza: la usano sia il Durable Object sia il server locale.
//
// `room` è un adattatore: { list(role, pid?) -> socket[] }
// `info` descrive una connessione: { role: 'host' | 'pad', pid?: string }

export const MAX_PADS = 20; // sedici che giocano e qualcuno in tribuna
export const MAX_BYTES = 4096;
export const CLOSE = { BAD: 4000, KEY: 4003, NO_ROOM: 4004, FULL: 4005, REPLACED: 4006 };

const CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;
const ID_RE = /^[A-Za-z0-9_-]{8,64}$/;

/** Legge "/ws/CODICE?role=..." e restituisce null se qualcosa non torna. */
export function parseConnect(url) {
  const m = /^\/ws\/([^/]+)$/.exec(url.pathname);
  if (!m || !CODE_RE.test(m[1])) return null;
  const role = url.searchParams.get('role');
  const id = url.searchParams.get(role === 'host' ? 'key' : 'pid');
  if ((role !== 'host' && role !== 'pad') || !ID_RE.test(id ?? '')) return null;
  const mac = url.searchParams.get('mac'); // l'impronta del Mac che ospita: serve ai profili, vedi profili.js
  return role === 'host' ? { code: m[1], role, key: id, ...(/^[0-9a-f]{64}$/.test(mac ?? '') && { mac }) } : { code: m[1], role, pid: id };
}

/**
 * Decide se una connessione può entrare. `storedKey` è la chiave di chi ha
 * aperto la stanza. Restituisce 0 se va bene, altrimenti il codice di chiusura.
 */
export function admit(room, conn, storedKey) {
  if (conn.role === 'host') return storedKey && storedKey !== conn.key ? CLOSE.KEY : 0;
  if (!storedKey) return CLOSE.NO_ROOM;
  if (room.list('pad', conn.pid).length) return 0;
  return room.list('pad').length >= MAX_PADS ? CLOSE.FULL : 0;
}

function send(ws, obj) {
  try { ws.send(typeof obj === 'string' ? obj : JSON.stringify(obj)); } catch { /* già chiuso */ }
}

export function onOpen(room, ws, info) {
  // Chi rientra prende il posto della sua vecchia connessione.
  for (const old of room.list(info.role, info.pid)) {
    if (old !== ws) try { old.close(CLOSE.REPLACED, 'replaced'); } catch { /* già chiuso */ }
  }
  if (info.role === 'host') {
    const pids = new Set(room.list('pad').map((p) => room.info(p).pid));
    send(ws, { t: 'open', pads: [...pids] });
    for (const p of room.list('pad')) send(p, { t: 'host', on: true });
  } else {
    send(ws, { t: 'host', on: room.list('host').length > 0 });
    for (const h of room.list('host')) send(h, { t: 'join', pid: info.pid });
  }
}

export function onMessage(room, ws, info, raw) {
  if (typeof raw !== 'string' || raw.length > MAX_BYTES) return;
  let msg;
  try { msg = JSON.parse(raw); } catch { return; }
  if (!msg || typeof msg !== 'object') return;
  if (info.role === 'pad') {
    const out = JSON.stringify({ t: 'm', pid: info.pid, d: msg });
    for (const h of room.list('host')) send(h, out);
  } else {
    const out = JSON.stringify({ t: 'm', d: msg.d });
    for (const p of msg.to === '*' ? room.list('pad') : room.list('pad', String(msg.to))) send(p, out);
  }
}

export function onClose(room, ws, info) {
  // Se c'è già una connessione più nuova della stessa persona, non è un'uscita.
  if (room.list(info.role, info.pid).some((o) => o !== ws)) return;
  if (info.role === 'host') for (const p of room.list('pad')) send(p, { t: 'host', on: false });
  else for (const h of room.list('host')) send(h, { t: 'leave', pid: info.pid });
}

/** Limita i messaggi al secondo di una connessione. */
export function limiter(perSecond) {
  let tokens = perSecond, last = Date.now();
  return () => {
    const now = Date.now();
    tokens = Math.min(perSecond, tokens + ((now - last) / 1000) * perSecond);
    last = now;
    if (tokens < 1) return false;
    tokens -= 1;
    return true;
  };
}
export const RATE = { host: 1200, pad: 90 };
