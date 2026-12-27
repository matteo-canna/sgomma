// I profili dei giocatori: registrazione, accesso, modifiche. Nessuna dipendenza: la usano sia il Durable Object sia il server locale.
//
// `store` è un adattatore senza attese: { get(k), put(k, v), delete(k), list(prefisso) -> [[k, v], …] }
//   p:<id> il profilo   n:<nome> chi ha quel nome   t:<impronta del token> chi è entrato   f:<id> i PIN sbagliati
//
//   GET  /profili          la lista pubblica: id, nome, colore, personaggio
//   POST /profili          { name, pin, char, look }  registra (non fa entrare)
//   POST /profili/entra    { id, pin }                -> { token, profilo }
//   GET  /profili/io       col token                  -> { profilo }
//   PUT  /profili/io       col token, { char, look }  -> { profilo }
//   POST /profili/esci     col token
// Gli errori sono { errore: 'codice', … }: le parole per chi gioca stanno in src/pad/accesso.js.

export const PATH = '/profili', MAX_NAME = 12;
const MAX_BODY = 2048, MAX_PROFILES = 500, MAX_TOKENS = 5, TOKEN_LIFE = 180 * 86400e3;
/** Un PIN ha poche combinazioni: a difenderlo è il limite ai tentativi, non quanto è lento il conto. Cloudflare accetta al massimo 100.000 giri e sul piano gratuito concede poco tempo. Il numero resta scritto nel profilo, così si può cambiare. */
const ROUNDS = 20000;
/** Dopo FREE errori di fila si aspetta, ogni volta di più. Dopo un giorno senza errori si riparte da zero. */
export const FREE = 5, WAITS = [60e3, 5 * 60e3, 15 * 60e3, 60 * 60e3];
const FORGET = 86400e3;
/** In un'ora, dallo stesso indirizzo: PIN sbagliati su qualunque profilo, e registrazioni. Larghi, perché in salotto l'indirizzo è uno per tutti. */
export const HOURLY = { wrong: 60, join: 40 };

const enc = new TextEncoder(), hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
const random = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const digest = async (text) => hex(await crypto.subtle.digest('SHA-256', enc.encode(text)));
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

/** Legge il corpo senza fidarsi della lunghezza dichiarata. */
async function readBody(request) {
  if (!/^application\/json\b/i.test(request.headers.get('content-type') ?? '')) no(415, 'dati'); // così un altro sito non può mandare un modulo al posto tuo
  const parts = []; let size = 0;
  for await (const part of request.body ?? []) { size += part.length; if (size > MAX_BODY) no(413, 'dati'); parts.push(part); }
  const all = new Uint8Array(size); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; }
  let body; try { body = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(all)); } catch { no(400, 'dati'); }
  return body && typeof body === 'object' && !Array.isArray(body) ? body : no(400, 'dati');
}

export function makeProfiles(store, { isChar = SHAPE.isChar, cleanLook = SHAPE.cleanLook, now = Date.now, rounds = ROUNDS } = {}) {
  const seen = new Map(); // indirizzo -> quanti in quest'ora; solo in memoria, non si salva chi si collega
  const full = ({ id, name, char, look }) => ({ id, name, char, look }), card = ({ id, name, char, look }) => ({ id, name, color: look.color ?? char, char });
  function hourly(kind, who) {
    const t = now(); for (const [k, v] of seen) if (t - v.at > 3600e3) seen.delete(k);
    const key = `${kind} ${who}`, v = seen.get(key) ?? { n: 0, at: t }; if (v.n >= HOURLY[kind]) no(429, 'attesa', { secondi: Math.ceil((v.at + 3600e3 - t) / 1000) });
    v.n++; seen.set(key, v); return () => { v.n--; };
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
    const p = { id, name, char: body.char, look: cleanLook(body.look), salt, hash, rounds }; store.put(`p:${id}`, p); store.put(key, id);
    return reply({ profilo: full(p) }, 201);
  }

  async function enter({ id, pin }, who) {
    const p = typeof id === 'string' && /^[0-9a-f]{16}$/.test(id) ? store.get(`p:${id}`) : null; if (!p) no(404, 'assente'); if (!isPin(pin)) no(400, 'pin');
    const t = now(), key = `f:${id}`; let f = store.get(key); if (!f || t - f.at > FORGET) f = { n: 0, until: 0 };
    if (t < f.until) no(429, 'attesa', { secondi: Math.ceil((f.until - t) / 1000) });
    // Il tentativo si conta prima di controllarlo: mandarne cento insieme non serve a nulla.
    const undo = hourly('wrong', who), n = f.n + 1, wait = n < FREE ? 0 : WAITS[Math.min(n - FREE, WAITS.length - 1)]; store.put(key, { n, until: t + wait, at: t });
    if (!same(await hashPin(pin, p.salt, p.rounds), p.hash)) no(wait ? 429 : 401, wait ? 'attesa' : 'pinErrato', wait ? { secondi: wait / 1000 } : { restano: FREE - n });
    store.delete(key); undo();
    const token = random(32), print = await digest(token), mine = store.list('t:').filter(([, x]) => x.id === id).sort((a, b) => a[1].at - b[1].at);
    for (const [k] of mine.slice(0, Math.max(0, mine.length - MAX_TOKENS + 1))) store.delete(k);
    store.put(`t:${print}`, { id, at: t }); return reply({ token, profilo: full(p) });
  }

  async function change(request) {
    const { p: { id } } = await owner(request), body = await readBody(request); if (!isChar(body.char)) no(400, 'pilota');
    const p = { ...store.get(`p:${id}`), char: body.char, look: cleanLook(body.look) }; store.put(`p:${id}`, p); return reply({ profilo: full(p) });
  }

  /** Risponde a una richiesta sotto /profili. `who` = indirizzo di chi chiede. */
  return async function handle(request, who = '') {
    const what = `${request.method} ${new URL(request.url).pathname.slice(PATH.length).replace(/\/$/, '')}`;
    try {
      if (what === 'GET ') return reply({ profili: store.list('p:').map(([, p]) => card(p)).sort((a, b) => a.name.localeCompare(b.name, 'it')) });
      if (what === 'POST ') return await register(await readBody(request), who);
      if (what === 'POST /entra') return await enter(await readBody(request), who);
      if (what === 'GET /io') return reply({ profilo: full((await owner(request)).p) });
      if (what === 'PUT /io') return await change(request);
      if (what === 'POST /esci') { store.delete((await owner(request)).key); return reply({}); }
      return reply({ errore: 'assente' }, 404);
    } catch (e) { if (e instanceof Refused) return reply(e.body, e.status); throw e; }
  };
}
export const isProfiles = (pathname) => pathname === PATH || pathname.startsWith(`${PATH}/`);
