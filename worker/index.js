import { DurableObject } from 'cloudflare:workers';
import { RATE, admit, limiter, onClose, onMessage, onOpen, parseConnect } from '../shared/room.js';

const TTL = 6 * 60 * 60 * 1000;

/** Una partita. Può andare in ibernazione: lo stato sta nelle connessioni e su disco. */
export class Room extends DurableObject {
  limits = new WeakMap();

  room = {
    info: (ws) => ws.deserializeAttachment(),
    list: (role, pid) => this.ctx.getWebSockets(pid ? `pad:${pid}` : role)
      .filter((ws) => ws.readyState === WebSocket.OPEN),
  };

  async fetch(request) {
    const conn = parseConnect(new URL(request.url));
    if (!conn) return new Response('Richiesta non valida', { status: 400 });
    const storedKey = await this.ctx.storage.get('key');
    const refused = admit(this.room, conn, storedKey);
    const { 0: client, 1: server } = new WebSocketPair();
    if (refused) {
      server.accept();
      server.close(refused, 'refused');
      return new Response(null, { status: 101, webSocket: client });
    }
    if (conn.role === 'host') {
      if (!storedKey) await this.ctx.storage.put('key', conn.key);
      await this.ctx.storage.setAlarm(Date.now() + TTL);
    }
    const info = conn.role === 'host' ? { role: 'host' } : { role: 'pad', pid: conn.pid };
    this.ctx.acceptWebSocket(server, conn.role === 'host' ? ['host'] : ['pad', `pad:${conn.pid}`]);
    server.serializeAttachment(info);
    onOpen(this.room, server, info);
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(ws, raw) {
    const info = ws.deserializeAttachment();
    let ok = this.limits.get(ws);
    if (!ok) this.limits.set(ws, (ok = limiter(RATE[info.role])));
    if (ok()) onMessage(this.room, ws, info, raw);
  }

  webSocketClose(ws, code) {
    onClose(this.room, ws, ws.deserializeAttachment());
    try {
      if (code >= 1000 && code < 5000 && ![1004, 1005, 1006, 1015].includes(code)) ws.close(code);
      else ws.close();
    } catch { /* già chiuso */ }
  }

  webSocketError(ws) {
    onClose(this.room, ws, ws.deserializeAttachment());
  }

  async alarm() {
    if (this.ctx.getWebSockets().length) await this.ctx.storage.setAlarm(Date.now() + TTL);
    else await this.ctx.storage.deleteAll();
  }
}

export default {
  async fetch(request, env, ctx) {
    const conn = parseConnect(new URL(request.url));
    if (!conn) return new Response('Pagina non trovata', { status: 404 });
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Serve un WebSocket', { status: 426 });
    return ctx.exports.Room.getByName(conn.code).fetch(request);
  },
};
