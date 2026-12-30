// I profili dei giocatori: registrazione, accesso, modifiche. Nessuna dipendenza: la usano sia il Durable Object sia il server locale.
//
// `store` è un adattatore senza attese: { get(k), put(k, v), delete(k), list(prefisso) -> [[k, v], …] }
//   p:<id> il profilo   n:<nome> chi ha quel nome   t:<impronta del token> chi è entrato   f:<id> i PIN sbagliati   d:<impronta del telefono> chi ci gioca
//   g:<nome> un gruppo di Mac   m:<impronta del Mac> il suo gruppo   r: e z: i giri migliori e i loro fantasmi (giri.js)
//
//   GET  /profili          la lista pubblica: id, nome, colore, personaggio
//   POST /profili          { name, pin, char, look }  registra (non fa entrare)
//   POST /profili/entra    { id, pin }                -> { token, profilo }
//   GET  /profili/io       col token                  -> { profilo }
//   PUT  /profili/io       col token, { char, look, name? }  -> { profilo }
//   PUT  /profili/io/monete   col token, { id, pista, posto, di }  paga una gara -> { monete, prese }
//   POST /profili/io/sblocca  col token, { tipo, id }  compra una cosa -> { monete, sbloccati }
//   POST /profili/esci     col token
//   POST /profili/mac      { mac }                    i giocatori a cui questo Mac può azzerare il PIN, e il suo gruppo
//   POST /profili/gruppo   { mac, nome, password, crea }  crea un gruppo di Mac, o ci entra
//   POST /profili/scollega { mac }                    questo Mac esce dal gruppo
//   POST /profili/azzera   { mac, id }                -> { codice, secondi }
// PIN dimenticato: lo azzera solo un Mac su cui quel giocatore ha già giocato dopo l'accesso. `mac` è il segreto del Mac; qui ne resta l'impronta.
// I Mac dello stesso gruppo vedono gli stessi giocatori: tutti quelli che hanno giocato su almeno uno di loro. Un gruppo ha un nome oltre alla password,
// così due famiglie che scelgono la stessa password non finiscono insieme.
// Il codice vale al posto del PIN per poco tempo, e solo per sceglierne uno nuovo: POST /profili/entra { id, pin: codice, nuovo }.
// Gli errori sono { errore: 'codice', … }: le parole per chi gioca stanno in src/pad/accesso.js.

import { aggiorna, carriera } from './formula.js';
import { makeGiri } from './giri.js';
import { accredita, portafoglio, sblocca, vesti } from './monete.js';

export const PATH = '/profili', MAX_NAME = 12;
const MAX_BODY = 2048, MAX_PROFILES = 500, MAX_TOKENS = 5, TOKEN_LIFE = 180 * 86400e3;
/** Un PIN ha poche combinazioni: a difenderlo è il limite ai tentativi, non quanto è lento il conto. Cloudflare accetta al massimo 100.000 giri e sul piano gratuito concede poco tempo. Il numero resta scritto nel profilo, così si può cambiare. */
const ROUNDS = 20000;
/** Dopo FREE errori di fila si aspetta, ogni volta di più. Dopo un giorno senza errori si riparte da zero. */
export const FREE = 5, WAITS = [60e3, 5 * 60e3, 15 * 60e3, 60 * 60e3];
const FORGET = 86400e3, RESET = 10 * 60e3, MAX_MACS = 10, MAX_GROUPS = 200, GROUP_MACS = 20;
/** In un'ora, dallo stesso indirizzo: PIN sbagliati su qualunque profilo, e registrazioni. Larghi, perché in salotto l'indirizzo è uno per tutti. `gare`: quante gare si pagano in un'ora allo stesso profilo. */
export const HOURLY = { wrong: 60, join: 40, gare: 40 };

const enc = new TextEncoder(), hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
const isPhone = (v) => typeof v === 'string' && /^[A-Za-z0-9_-]{8,64}$/.test(v), isMac = (v) => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v);
const random = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
export const digest = async (text) => hex(await crypto.subtle.digest('SHA-256', enc.encode(text)));
async function hashPin(pin, salt, rounds) {
  const key = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: rounds }, key, 256));
}
/** Confronto che dura sempre uguale, che la differenza sia all'inizio o alla fine. */
const same = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

/** Il nome in ordine, o null se non va bene: da 1 a 12 caratteri, almeno una lettera o un numero, niente segni invisibili o da HTML. */
export function cleanName(v) {
  if (typeof v !== 'string' || v.length > 100) return null;
  const s = v.normalize('NFC').trim().replace(/ +/g, ' ');
  return s.length <= MAX_NAME && /[\p{L}\p{N}]/u.test(s) && !/[\p{C}\p{Zl}\p{Zp}<>&"]/u.test(s) ? s : null;
}
/** Due nomi uguali a voce sono lo stesso nome: « Nicolò », « nicolo » e « NICOLÒ ». */
export const nameKey = (name) => name.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, '');
export const isPin = (v) => typeof v === 'string' && /^(?:[0-9]{4}|[0-9]{6})$/.test(v);

/** Regole di forma per personaggio e aspetto. Il server dell'app Mac usa queste: non conosce i personaggi arrivati dopo con gli aggiornamenti del gioco. Online si controlla che esistano davvero. */
const slug = (v) => typeof v === 'string' && /^[a-z0-9-]{1,24}$/.test(v);
export const SHAPE = { isChar: slug, cleanLook: (l) => Object.fromEntries(['body', 'hat', 'sticker', 'color'].map((k) => [k, slug(l?.[k]) ? l[k] : null])) };

class Refused extends Error { constructor(status, errore, more = {}) { super(errore); this.status = status; this.body = { errore, ...more }; } }
const no = (...a) => { throw new Refused(...a); };
const reply = (body, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

/** L'app Mac chiede da un altro indirizzo. Qui non si usano cookie: chi non ha il segreto del Mac non ottiene niente. */
const open = (r) => { for (const [k, v] of [['origin', '*'], ['headers', 'content-type'], ['methods', 'POST']]) r.headers.set(`access-control-allow-${k}`, v); return r; };
/** Legge il corpo senza fidarsi della lunghezza dichiarata. */
async function readBody(request, most = MAX_BODY) {
  if (!/^application\/json\b/i.test(request.headers.get('content-type') ?? '')) no(415, 'dati'); // così un altro sito non può mandare un modulo al posto tuo
  const parts = []; let size = 0;
  for await (const part of request.body ?? []) { size += part.length; if (size > most) no(413, 'dati'); parts.push(part); }
  const all = new Uint8Array(size); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; }
  let body; try { body = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(all)); } catch { no(400, 'dati'); }
  return body && typeof body === 'object' && !Array.isArray(body) ? body : no(400, 'dati');
}

export function makeProfiles(store, { isChar = SHAPE.isChar, cleanLook = SHAPE.cleanLook, isTrack, listino, now = Date.now, rounds = ROUNDS } = {}) {
  const seen = new Map(); // indirizzo -> quanti in quest'ora; solo in memoria, non si salva chi si collega
  // Si vede solo ciò che uno ha: la scelta di prima resta scritta nel profilo finché non se ne salva un'altra.
  const full = (p) => { const { monete, sbloccati } = portafoglio(p); return { id: p.id, name: p.name, ...vesti(p, p.char, p.look), monete, sbloccati, ...(p.formula && { formula: p.formula }) }; }, card = (p) => { const { char, look } = vesti(p, p.char, p.look); return { id: p.id, name: p.name, color: look.color ?? char, char }; };
  function hourly(kind, who) {
    const t = now(); for (const [k, v] of seen) if (t - v.at > 3600e3) seen.delete(k);
    const key = `${kind} ${who}`, v = seen.get(key) ?? { n: 0, at: t }; if (v.n >= HOURLY[kind]) no(429, 'attesa', { secondi: Math.ceil((v.at + 3600e3 - t) / 1000) });
    v.n++; seen.set(key, v); return () => { v.n--; };
  }
  /** Un tentativo di indovinare un PIN o una password. Si conta prima di controllarlo: mandarne cento insieme non serve a nulla. */
  function attempt(key, who) {
    const t = now(); let f = store.get(key); if (!f || t - f.at > FORGET) f = { n: 0, until: 0 };
    if (t < f.until) no(429, 'attesa', { secondi: Math.ceil((f.until - t) / 1000) });
    const undo = hourly('wrong', who), n = f.n + 1, wait = n < FREE ? 0 : WAITS[Math.min(n - FREE, WAITS.length - 1)]; store.put(key, { n, until: t + wait, at: t });
    return { right() { store.delete(key); undo(); }, wrong: (code) => no(wait ? 429 : 401, wait ? 'attesa' : code, wait ? { secondi: wait / 1000 } : { restano: FREE - n }) };
  }
  /** Chi è entrato con questo token. Sul server resta solo la sua impronta. */
  async function owner(request) {
    const token = /^Bearer ([0-9a-f]{64})$/.exec(request.headers.get('authorization') ?? '')?.[1]; if (!token) no(401, 'permesso');
    const key = `t:${await digest(token)}`, t = store.get(key), p = t && store.get(`p:${t.id}`);
    if (!p || now() - t.at > TOKEN_LIFE) { if (t) store.delete(key); no(401, 'permesso'); }
    return { key, p };
  }

  async function register(body, who) {
    const name = cleanName(body.name) ?? no(400, 'nome'); if (!isPin(body.pin)) no(400, 'pin'); if (!isChar(body.char)) no(400, 'pilota');
    const key = `n:${nameKey(name)}`, free = () => { if (store.get(key)) no(409, 'nomeDoppio'); if (store.list('p:').length >= MAX_PROFILES) no(507, 'pieno'); };
    free(); hourly('join', who);
    const id = random(8), salt = random(16), hash = await hashPin(body.pin, salt, rounds);
    free(); // durante il conto qualcun altro può aver preso lo stesso nome
    const p = { id, name, ...vesti(null, body.char, cleanLook(body.look)), salt, hash, rounds }; store.put(`p:${id}`, p); store.put(key, id);
    return reply({ profilo: full(p) }, 201);
  }

  /** Ricorda quale telefono è di chi: così, quando entra in una stanza, si sa su quale Mac gioca. */
  async function phone(request, id) { const v = request.headers.get('x-telefono'); if (!isPhone(v)) return; const key = `d:${await digest(v)}`; if (id === null) store.delete(key); else if (store.get(key) !== id) store.put(key, id); }
  /** Un telefono è entrato nella stanza di questo Mac. */
  async function played(pid, mac) {
    if (!isPhone(pid) || !isMac(mac)) return; const id = store.get(`d:${await digest(pid)}`), p = id && store.get(`p:${id}`);
    if (p && !p.macs?.includes(mac)) store.put(`p:${id}`, { ...p, macs: [...(p.macs ?? []), mac].slice(-MAX_MACS) });
  }
  const printOf = async ({ mac }) => (isMac(mac) ? digest(mac) : no(400, 'dati')), groupOf = (print) => { const k = store.get(`m:${print}`), g = k && store.get(`g:${k}`); return g?.macs.includes(print) ? g : null; };
  const knownTo = async (body) => { const print = await printOf(body), macs = new Set([print, ...(groupOf(print)?.macs ?? [])]); return store.list('p:').map(([, p]) => p).filter((p) => p.macs?.some((m) => macs.has(m))); };
  const about = (g) => (g ? { nome: g.name, mac: g.macs.length } : null);
  function leave(print) { const k = store.get(`m:${print}`), g = k && store.get(`g:${k}`); if (g) store.put(`g:${k}`, { ...g, macs: g.macs.filter((m) => m !== print) }); if (k) store.delete(`m:${print}`); }
  /** Crea un gruppo di Mac, o fa entrare questo Mac in uno che c'è già. */
  async function group(body, who) {
    const print = await printOf(body), name = cleanName(body.nome) ?? no(400, 'nome'), k = nameKey(name), { password } = body; if (typeof password !== 'string' || password.length < 8 || password.length > 64) no(400, 'password');
    if (body.crea === true) {
      const free = () => { if (store.get(`g:${k}`)) no(409, 'gruppoDoppio'); if (store.list('g:').length >= MAX_GROUPS) no(507, 'pieno'); };
      free(); hourly('join', who); const salt = random(16), hash = await hashPin(password, salt, rounds); free(); store.put(`g:${k}`, { name, salt, hash, rounds, macs: [] });
    } else {
      const g = store.get(`g:${k}`) ?? no(404, 'gruppoAssente'), ok = attempt(`f:g:${k}`, who); if (!same(await hashPin(password, g.salt, g.rounds), g.hash)) ok.wrong('passwordErrata'); ok.right();
    }
    if (store.get(`g:${k}`).macs.filter((m) => m !== print).length >= GROUP_MACS) no(507, 'pieno');
    leave(print); const g = store.get(`g:${k}`), next = { ...g, macs: [...g.macs, print] }; store.put(`g:${k}`, next); store.put(`m:${print}`, k); return reply({ gruppo: about(next) }, body.crea === true ? 201 : 200);
  }
  async function resetPin(body) {
    const p = (await knownTo(body)).find((x) => x.id === body.id); if (!p) no(403, 'macNuovo');
    const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, '0'), salt = random(16), hash = await hashPin(code, salt, rounds);
    store.put(`p:${p.id}`, { ...store.get(`p:${p.id}`), reset: { salt, hash, rounds, until: now() + RESET } }); store.delete(`f:${p.id}`); return reply({ codice: code, secondi: RESET / 1000 });
  }

  async function enter(request, { id, pin, nuovo }, who) {
    const p = typeof id === 'string' && /^[0-9a-f]{16}$/.test(id) ? store.get(`p:${id}`) : null; if (!p) no(404, 'assente'); if (!isPin(pin)) no(400, 'pin');
    const t = now(), ok = attempt(`f:${id}`, who);
    const r = p.reset?.until > t ? p.reset : null, right = same(await hashPin(pin, p.salt, p.rounds), p.hash), code = !right && !!r && same(await hashPin(pin, r.salt, r.rounds), r.hash);
    if (!right && !code) ok.wrong('pinErrato');
    ok.right();
    if (code) { // il codice del Mac non fa entrare: serve solo a scegliere un PIN nuovo, e chi era dentro altrove esce
      if (nuovo === undefined) no(409, 'nuovoPin'); if (!isPin(nuovo)) no(400, 'pin');
      const salt = random(16), hash = await hashPin(nuovo, salt, rounds), last = store.get(`p:${id}`); if (last.reset?.hash !== r.hash) no(401, 'pinErrato', { restano: FREE - 1 }); // un codice vale una volta
      store.put(`p:${id}`, { ...last, salt, hash, rounds, reset: undefined }); for (const [k, x] of store.list('t:')) if (x.id === id) store.delete(k);
    } else if (p.reset) store.put(`p:${id}`, { ...store.get(`p:${id}`), reset: undefined });
    await phone(request, id);
    const token = random(32), print = await digest(token), mine = store.list('t:').filter(([, x]) => x.id === id).sort((a, b) => a[1].at - b[1].at);
    for (const [k] of mine.slice(0, Math.max(0, mine.length - MAX_TOKENS + 1))) store.delete(k);
    store.put(`t:${print}`, { id, at: t }); return reply({ token, profilo: full(p) });
  }

  async function change(request) {
    const { p: { id } } = await owner(request), body = await readBody(request); if (!isChar(body.char)) no(400, 'pilota');
    const old = store.get(`p:${id}`), name = body.name === undefined ? old.name : cleanName(body.name) ?? no(400, 'nome'), was = nameKey(old.name), key = nameKey(name);
    if (key !== was) { if (store.get(`n:${key}`)) no(409, 'nomeDoppio'); store.delete(`n:${was}`); store.put(`n:${key}`, id); }
    const p = { ...old, name, ...vesti(old, body.char, cleanLook(body.look)) }; store.put(`p:${id}`, p); return reply({ profilo: full(p) });
  }

  /** Paga una gara. Una già pagata, o senza monete, non cambia niente e risponde lo stesso: il telefono la può togliere dalla coda. */
  async function pay(request) {
    const { p: { id } } = await owner(request), body = await readBody(request), old = store.get(`p:${id}`), w = portafoglio(old), next = accredita(w, body); if (next === w) return reply({ monete: w.monete, prese: 0 });
    hourly('gare', id); store.put(`p:${id}`, { ...old, ...next }); return reply({ monete: next.monete, prese: next.monete - w.monete });
  }
  async function unlock(request) {
    const { p: { id } } = await owner(request), body = await readBody(request), old = store.get(`p:${id}`), { w, errore } = sblocca(portafoglio(old), body.tipo, body.id, listino); if (errore) no(409, errore);
    store.put(`p:${id}`, { ...old, ...w }); return reply({ monete: w.monete, sbloccati: w.sbloccati });
  }

  /** Risponde a una richiesta sotto /profili. `who` = indirizzo di chi chiede. */
  async function handle(request, who = '') {
    const what = `${request.method} ${new URL(request.url).pathname.slice(PATH.length).replace(/\/$/, '')}`;
    try {
      if (what === 'GET ') return reply({ profili: store.list('p:').map(([, p]) => card(p)).sort((a, b) => a.name.localeCompare(b.name, 'it')) });
      if (what === 'POST ') return await register(await readBody(request), who);
      if (what === 'POST /entra') return await enter(request, await readBody(request), who);
      if (what === 'GET /io') { const { p } = await owner(request); await phone(request, p.id); return reply({ profilo: full(p) }); }
      if (what === 'PUT /io/formula') {
        const { p:{id} } = await owner(request), evento = await readBody(request);
        const old = store.get('p:'+id), formula = aggiorna(old.formula ?? carriera(), evento);
        if (formula !== old.formula) store.put('p:'+id, {...old,formula});
        return reply({formula});
      }
      if (what === 'PUT /io/monete') return await pay(request);
      if (what === 'POST /io/sblocca') return await unlock(request);
      if (what === 'PUT /io') return await change(request);
      if (what === 'POST /esci') { store.delete((await owner(request)).key); await phone(request, null); return reply({}); }
      if (what === 'POST /mac') { const body = await readBody(request), all = await knownTo(body); return open(reply({ profili: all.map(card).sort((a, b) => a.name.localeCompare(b.name, 'it')), gruppo: about(groupOf(await printOf(body))) })); }
      if (what === 'POST /gruppo') return open(await group(await readBody(request), who));
      if (what === 'POST /scollega') { leave(await printOf(await readBody(request))); return open(reply({ gruppo: null })); }
      if (what === 'POST /azzera') return open(await resetPin(await readBody(request)));
      if (/^OPTIONS \/(mac|azzera|gruppo|scollega)$/.test(what)) return open(new Response(null, { status: 204 }));
      return reply({ errore: 'assente' }, 404);
    } catch (e) { if (e instanceof Refused) return /\/(mac|azzera|gruppo|scollega)$/.test(what) ? open(reply(e.body, e.status)) : reply(e.body, e.status); throw e; }
  }
  // La classifica dei giri vive nello stesso archivio: vuole gli stessi profili e gli stessi token.
  const laps = makeGiri(store, { owner, readBody, isTrack, now, card }), giri = async (request) => { try { return await laps(request); } catch (e) { if (e instanceof Refused) return reply(e.body, e.status); throw e; } };
  return Object.assign(handle, { played, giri });
}
export const isProfiles = (pathname) => pathname === PATH || pathname.startsWith(`${PATH}/`);
