import { DurableObject } from 'cloudflare:workers';
import { cleanLook } from '../src/garage.js';
import { charById } from '../src/game/characters.js';
import { PER, dayOf, isSpent, quotaOf } from '../src/limite.js';
import { RATE, admit, limiter, onClose, onMessage, onOpen, parseConnect } from '../shared/room.js';
import { isProfiles, makeProfiles } from '../shared/profili.js';
import { isGiri } from '../shared/giri.js';
import { trackById } from '../src/game/tracks.js';
import { BEAT } from '../src/net.js';
import { DAILY, strada } from './strada.js';

/** Ogni quanti messaggi una stanza aggiorna il conto del giorno: 2000 messaggi sono 100 richieste. */
const BATCH = 2000;
const TTL = 6 * 60 * 60 * 1000;

/** Una partita. Può andare in ibernazione: lo stato sta nelle connessioni e su disco. */
export class Room extends DurableObject {
  limits = new WeakMap();
  heard = 0;
  told = new WeakMap();

  constructor(ctx, env) {
    super(ctx, env);
    // Il battito (vedi BEAT in src/net.js): risponde Cloudflare da solo, senza svegliare la stanza. Serve a chi è su una rete mobile per accorgersi subito se la sua connessione è morta.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(BEAT.ask, BEAT.reply));
  }

  /** Somma al conto del giorno. Se non riesce pazienza: il conto serve solo agli avvisi, la partita va avanti. */
  count(n, now = false) {
    this.heard += n; if (!this.heard || (!now && this.heard < BATCH)) return;
    const sent = this.heard; this.heard = 0;
    this.ctx.waitUntil(this.ctx.exports.Meter.getByName('oggi').add(sent).catch(() => {}));
  }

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
      if (conn.mac) await this.ctx.storage.put('mac', conn.mac);
      await this.ctx.storage.setAlarm(Date.now() + TTL);
    } else this.ctx.waitUntil(this.played(conn.pid).catch(() => {}));
    const info = conn.role === 'host' ? { role: 'host' } : { role: 'pad', pid: conn.pid };
    this.ctx.acceptWebSocket(server, conn.role === 'host' ? ['host'] : ['pad', `pad:${conn.pid}`]);
    server.serializeAttachment(info);
    this.count(PER); // un collegamento vale una richiesta intera
    onOpen(this.room, server, info);
    this.ctx.waitUntil(this.faster(conn.role === 'host' ? null : server).catch(() => {}));
    return new Response(null, { status: 101, webSocket: client });
  }

  /** La strada veloce, se c'è: gli indirizzi arrivano solo in una stanza aperta da un computer, a `ws` o (null) a tutti. Se non riesce si gioca dal ponte. */
  async faster(ws) {
    if (!(await this.ctx.storage.get('key'))) return;
    const servers = await strada(this.env, { get: () => this.ctx.storage.get('strada'), put: (v) => this.ctx.storage.put('strada', v) }, () => this.ctx.exports.Meter.getByName('oggi').another());
    if (servers) for (const to of ws ? [ws] : this.ctx.getWebSockets()) try { to.send(JSON.stringify({ t: 'ice', l: servers })); } catch { /* già chiuso */ }
  }

  /** Dice ai profili su quale Mac sta giocando questo telefono. Se non riesce, si gioca lo stesso. */
  async played(pid) { const mac = await this.ctx.storage.get('mac'); if (mac) await this.ctx.exports.Profiles.getByName('tutti').played(pid, mac); }

  webSocketMessage(ws, raw) {
    this.count(1);
    const info = ws.deserializeAttachment();
    let ok = this.limits.get(ws);
    if (!ok) this.limits.set(ws, (ok = limiter(RATE[info.role])));
    if (!ok()) return;
    if (raw === BEAT.ask + BEAT.tell) { // i battiti passano senza svegliare la stanza, ma forse Cloudflare li conta: meglio avvisare un po' prima. Più in fretta di così non se ne possono fare.
      const now = Date.now(); if (now - (this.told.get(ws) ?? 0) > BEAT.tell * BEAT.every * 0.8) { this.told.set(ws, now); this.count(BEAT.tell); } return;
    }
    onMessage(this.room, ws, info, raw);
  }

  webSocketClose(ws, code) {
    this.count(1, true);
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

/** Il conto dei messaggi di oggi, per tutte le stanze insieme. */
export class Meter extends DurableObject {
  // Lettura e scrittura senza attese in mezzo: due stanze che scrivono insieme non si cancellano il conto.
  read(now = Date.now()) { const c = this.ctx.storage.kv.get('conto'); return c?.day === dayOf(now) ? c.n : 0; }
  /** Un permesso in più per la strada veloce: vero finché oggi non sono troppi. */
  another(now = Date.now()) { const c = this.ctx.storage.kv.get('strade'), n = c?.day === dayOf(now) ? c.n : 0; if (n >= DAILY) return false; this.ctx.storage.kv.put('strade', { day: dayOf(now), n: n + 1 }); return true; }
  add(n, now = Date.now()) { this.ctx.storage.kv.put('conto', { day: dayOf(now), n: this.read(now) + n }); }
}

/** I profili dei giocatori, in un archivio solo e separato dalle stanze. Le regole sono in shared/profili.js. */
export class Profiles extends DurableObject {
  answer = makeProfiles({
    get: (k) => this.ctx.storage.kv.get(k), put: (k, v) => this.ctx.storage.kv.put(k, v), delete: (k) => this.ctx.storage.kv.delete(k),
    list: (prefix) => [...this.ctx.storage.kv.list({ prefix })],
  }, { isChar: (id) => typeof id === 'string' && !!charById(id), cleanLook, isTrack: (id) => !!trackById(id.split('~')[0])?.pure });

  played(pid, mac) { return this.answer.played(pid, mac); }
  fetch(request) { return isGiri(new URL(request.url).pathname) ? this.answer.giri(request) : this.answer(request, request.headers.get('cf-connecting-ip') ?? ''); }
}

/** Quanto resta del gioco online di oggi. Se è Cloudflare a rifiutare il conto stesso, il limite è finito davvero. */
async function quota(ctx) {
  try { return quotaOf({ messages: await ctx.exports.Meter.getByName('oggi').read() }); }
  catch (e) { if (isSpent(e)) return quotaOf({ refused: true }); throw e; }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // L'app Mac chiede da un altro indirizzo: qui non c'è niente di privato.
    if (url.pathname === '/limite.json') return Response.json(await quota(ctx), { headers: { 'access-control-allow-origin': '*', 'cache-control': 'no-store' } });
    if (isProfiles(url.pathname) || isGiri(url.pathname)) {
      try { return await ctx.exports.Profiles.getByName('tutti').fetch(request); }
      catch (e) { if (isSpent(e)) return Response.json({ errore: 'limite' }, { status: 503 }); throw e; }
    }
    const conn = parseConnect(url);
    if (!conn) return new Response('Pagina non trovata', { status: 404 });
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Serve un WebSocket', { status: 426 });
    return ctx.exports.Room.getByName(conn.code).fetch(request);
  },
};
