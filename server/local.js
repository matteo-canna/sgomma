// Server locale: pagine + stanze, con la stessa logica di Cloudflare.
import { createServer } from 'node:http';
import { createServer as createSecure } from 'node:https';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { Readable } from 'node:stream';
import { WebSocketServer } from 'ws';
import { MAX_BYTES, RATE, admit, limiter, onClose, onMessage, onOpen, parseConnect } from '../shared/room.js';
import { isProfiles, makeProfiles } from '../shared/profili.js';
import { isGiri } from '../shared/giri.js';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg',
};

/** Indirizzo del Mac sulla rete locale (o null se non è collegato). */
export function lanAddress() {
  const all = Object.entries(networkInterfaces())
    .flatMap(([name, list]) => list.map((a) => ({ name, ...a })))
    .filter((a) => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.'));
  const score = (a) => (a.name.startsWith('en') ? 0 : a.name.startsWith('bridge') ? 1 : 2);
  return all.sort((a, b) => score(a) - score(b))[0]?.address ?? null;
}

/** L'archivio dei profili su questo Mac: un file, riscritto intero a ogni modifica. Senza `file` resta in memoria e sparisce alla chiusura. */
export function fileStore(file) {
  let all = new Map();
  if (file) try { all = new Map(Object.entries(JSON.parse(readFileSync(file, 'utf8')))); }
  catch (e) { if (e.code !== 'ENOENT') try { renameSync(file, `${file}.rovinato`); } catch { /* si riparte da vuoto */ } }
  const save = () => {
    if (!file) return; const temp = `${file}.nuovo`;
    mkdirSync(dirname(file), { recursive: true }); writeFileSync(temp, JSON.stringify(Object.fromEntries(all)), { mode: 0o600 }); renameSync(temp, file); // prima tutto a parte: se si spegne a metà resta il vecchio
  };
  return { get: (k) => all.get(k), put(k, v) { all.set(k, v); save(); }, delete(k) { if (all.delete(k)) save(); }, list: (prefix) => [...all].filter(([k]) => k.startsWith(prefix)) };
}

/** Una richiesta di Node nella forma che usano anche i Worker. */
const toRequest = (req) => new Request(new URL(req.url, 'http://x'), { method: req.method, headers: Object.entries(req.headers).filter(([, v]) => typeof v === 'string'), ...(['GET', 'HEAD'].includes(req.method) ? {} : { body: Readable.toWeb(req), duplex: 'half' }) });

const FILO = /^\/filo\//, BODY = 64 * 1024;
/** `profiles` = il file in cui tenere i profili dei giocatori. `secure` = { key, cert }: apre anche la porta https, per l'inclinazione dei telefoni. */
export async function startServer({ root, port = 4747, profiles = process.env.SGOMMA_PROFILI, secure = null }) {
  const rooms = new Map(), answer = makeProfiles(fileStore(profiles));

  const onRequest = async (req, res) => {
    const { pathname } = new URL(req.url, 'http://x');
    if (pathname === '/lan.json') {
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ ip: lanAddress(), port: http.address().port, ...(https && { sicura: https.address().port }) }));
    }
    if (isProfiles(pathname) || isGiri(pathname)) {
      try { const r = await (isGiri(pathname) ? answer.giri(toRequest(req)) : answer(toRequest(req), req.socket.remoteAddress)); res.writeHead(r.status, Object.fromEntries(r.headers)); return res.end(await r.text()); }
      catch { if (!res.headersSent) res.writeHead(500, { 'content-type': 'application/json' }); return res.end('{"errore":"guasto"}'); }
    }
    if (FILO.test(pathname)) return filo(req, res);
    let rel;
    try { rel = normalize(decodeURIComponent(pathname)); } catch { rel = '/'; }
    if (rel === '/') rel = '/index.html';
    if (!extname(rel)) rel += '.html';
    const file = join(root, rel);
    try {
      if (!file.startsWith(root + sep)) throw new Error('fuori cartella');
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
      res.end(body);
    } catch {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Pagina non trovata');
    }
  };
  const http = createServer(onRequest); let https = null;

  /** Mette un collegamento nella sua stanza. `ws`: { readyState, send, close }. Restituisce { message, gone }, o null se è stato rifiutato. */
  function enter(ws, conn) {
    let state = rooms.get(conn.code);
    const view = state ?? { key: null, socks: new Map() };
    const room = {
      info: (s) => view.socks.get(s),
      list: (role, pid) => [...view.socks].filter(([s, i]) => s.readyState === 1 && i.role === role && (!pid || i.pid === pid)).map(([s]) => s),
    };
    const refused = admit(room, conn, view.key);
    if (refused) { ws.close(refused, 'refused'); return null; }
    if (!state) rooms.set(conn.code, (state = view));
    if (conn.role === 'host') { state.key = conn.key; state.mac = conn.mac ?? state.mac; } else if (state.mac) answer.played(conn.pid, state.mac).catch(() => {});
    const info = conn.role === 'host' ? { role: 'host' } : { role: 'pad', pid: conn.pid };
    state.socks.set(ws, info);
    const ok = limiter(RATE[info.role]);
    return { open: () => onOpen(room, ws, info), message: (raw) => { if (ok()) onMessage(room, ws, info, raw); }, gone: () => { if (state.socks.delete(ws)) onClose(room, ws, info); } };
  }

  /** Lo stesso collegamento senza WebSocket (vedi src/filo.js): GET resta aperta e porta i messaggi al telefono, POST porta i comandi, uno per riga. */
  const lines = new Map();
  async function filo(req, res) {
    const url = new URL(req.url, 'http://x'); url.pathname = url.pathname.replace('/filo/', '/ws/');
    const conn = parseConnect(url), no = (status) => { res.writeHead(status); res.end(); };
    if (conn?.role !== 'pad') return no(400);
    const id = `${conn.code} ${conn.pid}`;
    if (req.method === 'POST') {
      let raw = ''; req.setEncoding('utf8');
      try { for await (const part of req) if ((raw += part).length > BODY) return no(413); } catch { return; }
      const line = lines.get(id); if (!line) return no(410);
      for (const text of raw.split('\n')) if (text) line.message(text);
      return no(204);
    }
    if (req.method !== 'GET') return no(405);
    res.writeHead(200, { 'content-type': 'application/x-ndjson', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
    req.socket.setNoDelay(true);
    let line = null;
    const ws = {
      readyState: 1,
      send: (text) => res.write(`${text}\n`),
      close(code) { if (ws.readyState !== 1) return; ws.readyState = 3; res.end(`chiuso ${code}\n`); if (line && lines.get(id) === line) lines.delete(id); line?.gone(); },
    };
    line = enter(ws, conn); if (!line) return;
    lines.set(id, line);
    res.on('close', () => { ws.readyState = 3; if (lines.get(id) === line) lines.delete(id); line.gone(); });
    res.write(`${'\n'.repeat(1024)}aperto\n`); line.open(); // le righe vuote: Safari tiene da parte i primi byte
  }

  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_BYTES * 4 });
  const onUpgrade = (req, socket, head) => {
    const conn = parseConnect(new URL(req.url, 'http://x'));
    if (!conn) return socket.destroy();
    wss.handleUpgrade(req, socket, head, (ws) => {
      const line = enter(ws, conn); if (!line) return;
      req.socket.setNoDelay(true);
      ws.on('message', (data, binary) => { if (!binary) line.message(data.toString()); });
      ws.on('close', line.gone);
      ws.on('error', () => {});
      line.open();
    });
  };
  http.on('upgrade', onUpgrade);

  const listen = (server, p) => {
    const once = (n) => new Promise((ok, ko) => { server.once('error', ko); server.listen(n, () => { server.off('error', ko); ok(); }); });
    return once(p).catch((e) => { if (e.code !== 'EADDRINUSE') throw e; return once(0); });
  };
  await listen(http, port);
  if (secure) try { const s = createSecure(secure, onRequest); s.on('upgrade', onUpgrade); await listen(s, port && port + 1); https = s; } catch (e) { console.log(`porta sicura chiusa: ${e.message}`); }
  return { port: http.address().port, sicura: https?.address().port ?? null, close: () => { wss.clients.forEach((c) => c.terminate()); http.close(); https?.close(); https?.closeAllConnections(); } };
}
