import { spawn } from 'node:child_process';
// Server locale: pagine + stanze, con la stessa logica di Cloudflare.
import { createSocket } from 'node:dgram';
import { randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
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
export function lanAddress() { return lanInterfaces()[0]?.ip ?? null; }
export function lanInterfaces() {
  const all = Object.entries(networkInterfaces())
    .flatMap(([name, list]) => list.map((a) => ({ name, ...a })))
    .filter((a) => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.'));
  const score = (a) => (a.name.startsWith('en') ? 0 : a.name.startsWith('bridge') ? 1 : 2);
  return all.sort((a,b)=>score(a)-score(b)).map(a=>({name:a.name,ip:a.address}));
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

/** `profiles` = il file in cui tenere i profili dei giocatori. */
export async function startServer({ root, port = 4747, profiles = process.env.SGOMMA_PROFILI }) {
  const rooms = new Map(), answer = makeProfiles(fileStore(profiles));

  const http = createServer(async (req, res) => {
    const { pathname } = new URL(req.url, 'http://x');
    if (pathname === '/lan.json') {
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ ip: lanAddress(), interfaces: ['127.0.0.1','::ffff:127.0.0.1','::1'].includes(req.socket.remoteAddress) ? lanInterfaces() : undefined, port: http.address().port }));
    }
    if (isProfiles(pathname) || isGiri(pathname)) {
      try { const r = await (isGiri(pathname) ? answer.giri(toRequest(req)) : answer(toRequest(req), req.socket.remoteAddress)); res.writeHead(r.status, Object.fromEntries(r.headers)); return res.end(await r.text()); }
      catch { if (!res.headersSent) res.writeHead(500, { 'content-type': 'application/json' }); return res.end('{"errore":"guasto"}'); }
    }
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
  });

  // Una chiave effimera per connessione. UDP accetta solo comandi di guida,
  // dallo stesso indirizzo del WebSocket che ha chiesto il canale.
  const sessions=new Map();
  let udp;
  const ip4=ip=>ip?.replace(/^::ffff:/,'');
  function activate(ws,ip,deliver) {
    if(!udp) {
      const sock=udp=createSocket('udp4');
      sock.on('error',()=>{ if (udp===sock) udp=null; try {sock.close();} catch {} });
      sock.on('message',(buf,peer)=>{
        if(buf.length>350 || buf.length<34 || buf[32]!==32) return;
        const s=sessions.get(buf.toString('utf8',0,32));
        if(!s || s.ip!==peer.address || !s.ok()) return;
        let d;
        try {d=JSON.parse(buf.toString('utf8',33));} catch {return;}
        if(d?.t!=='in' || !Number.isSafeInteger(d.q) || d.q<=s.last) return;
        s.last=d.q;
        s.deliver(JSON.stringify(d));
        if(Date.now()-s.ack>=100) {
          s.ack=Date.now();
          sock.send(String(d.q),peer.port,peer.address,()=>{});
        }
      });
      sock.bind(0);
    }
    const token=randomBytes(16).toString('hex'), key=token;
    sessions.set(key,{ip:ip4(ip),deliver,ok:limiter(80),ack:0,last:0});
    ws.once('close',()=>sessions.delete(key));
    const notify=()=>{if(udp && ws.readyState===1) ws.send(JSON.stringify({t:'udp',token,port:udp.address().port}));};
    try {udp.address();notify();} catch {udp.once('listening',notify);}
  }
  // Pubblica la porta solo mentre il Mac ospita una stanza. Il codice resta sullo schermo.
  let service;
  const hosts=new Set();
  function advertise(ws) {
    hosts.add(ws);
    if(!service) {
      service=spawn('/usr/bin/dns-sd',['-R','Formula Folle','_formulapad._tcp','local.',String(http.address().port)],{stdio:'ignore'});
      const child=service;
      const reset=()=>{if(service===child) service=null;};
      child.once('error',reset);child.once('exit',reset);
    }
    ws.once('close',()=>{hosts.delete(ws);if(!hosts.size){service?.kill();service=null;}});
  }
  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_BYTES * 4 });
  http.on('upgrade', (req, socket, head) => {
    const conn = parseConnect(new URL(req.url, 'http://x'));
    if (!conn) return socket.destroy();
    wss.handleUpgrade(req, socket, head, (ws) => {
      let state = rooms.get(conn.code);
      const view = state ?? { key: null, socks: new Map() };
      const room = {
        info: (s) => view.socks.get(s),
        list: (role, pid) => [...view.socks].filter(([s, i]) => s.readyState === 1 && i.role === role && (!pid || i.pid === pid)).map(([s]) => s),
      };
      const refused = admit(room, conn, view.key);
      if (refused) return ws.close(refused, 'refused');
      if (!state) rooms.set(conn.code, (state = view));
      if (conn.role === 'host') { state.key = conn.key; state.mac = conn.mac ?? state.mac; } else if (state.mac) answer.played(conn.pid, state.mac).catch(() => {});
      const info = conn.role === 'host' ? { role: 'host' } : { role: 'pad', pid: conn.pid };
      state.socks.set(ws, info);
      req.socket.setNoDelay(true);
      const ok = limiter(RATE[info.role]);
      ws.on('message', (data, binary) => { if (!binary && ok()) onMessage(room, ws, info, data.toString()); });
      ws.on('close', () => { state.socks.delete(ws); onClose(room, ws, info); });
      ws.on('error', () => {});
      onOpen(room, ws, info);
      if(process.platform==='darwin' && info.role==='host' && ['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) advertise(ws);
      if(info.role==='pad' && new URL(req.url,'http://x').searchParams.get('udp')==='1')
        activate(ws,req.socket.remoteAddress,raw=>onMessage(room,ws,info,raw));
    });
  });

  const listen = (p) => new Promise((ok, ko) => {
    http.once('error', ko);
    http.listen(p, () => { http.off('error', ko); ok(); });
  });
  await listen(port).catch((e) => { if (e.code !== 'EADDRINUSE') throw e; return listen(0); });
  return { port: http.address().port, close: () => { wss.clients.forEach((c) => c.terminate()); udp?.close(); http.close(); } };
}
