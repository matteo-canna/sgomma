// Il portafoglio di un giocatore: le monete, e i kart, i personaggi e gli accessori che ha sbloccato. Sta nel suo profilo (profili.js).
//
//   monete      da 0 a TETTO
//   sbloccati   ['char:leone', 'body:vasca', …]: solo ciò che si è comprato; le cose di base ce le hanno tutti e non si scrivono
//   pagate      le ultime gare già pagate: la stessa gara, mandata due volte, conta una volta sola
//
// Le monete si prendono in pista e sul podio. Le conta lo schermo e le manda il telefono di chi le ha vinte, come i giri: chi vuole barare può, qui si controlla solo che i numeri siano possibili.

export const TETTO = 999;
/** Al massimo quante ne valgono quelle prese in pista in una gara, e quanto paga il podio: primo, secondo, terzo. */
export const IN_GARA = 99, PODIO = [30, 20, 10];
/** Che cosa ha chi è appena entrato: un personaggio, il kart di serie, niente cappello e niente adesivo. I colori sono di tutti. */
export const BASE = { char: 'volpe', body: null, hat: null, sticker: null };
/**
 * Quanto costa sbloccare: { 'char:leone': 200, 'hat:mago': 40, … }.
 * Ciò che non è di base e non ha un prezzo si vede in grigio: « non ancora disponibile ». Per metterlo in vendita basta scriverlo qui.
 */
export const PREZZI = {};

const intero = (v, max) => (Number.isInteger(v) && v > 0 ? Math.min(v, max) : 0), codice = (v) => typeof v === 'string' && /^[a-z0-9_-]{1,28}$/i.test(v);
/** Monete per il posto d'arrivo. Il podio paga solo chi ha battuto almeno uno. */
export const premio = (posto, di) => (Number.isInteger(posto) && posto >= 1 && Number.isInteger(di) && posto < di ? PODIO[posto - 1] ?? 0 : 0);
export const portafoglio = (p) => ({ monete: intero(p?.monete, TETTO), sbloccati: Array.isArray(p?.sbloccati) ? p.sbloccati : [], pagate: Array.isArray(p?.pagate) ? p.pagate : [] });
/** Paga una gara: `e` = { id, pista: prese in pista, posto, di: quanti correvano }. Restituisce lo stesso portafoglio se non c'è niente da pagare. */
export function accredita(w, e) {
  if (!codice(e?.id) || w.pagate.includes(e.id)) return w; const n = intero(e.pista, IN_GARA) + premio(e.posto, e.di);
  return n ? { ...w, monete: Math.min(TETTO, w.monete + n), pagate: [e.id, ...w.pagate].slice(0, 32) } : w;
}
/** Ce l'ha? `tipo` = char, body, hat, sticker. */
export const ha = (w, tipo, id) => (id ?? null) === BASE[tipo] || (w?.sbloccati ?? []).includes(`${tipo}:${id}`);
/** Il prezzo, o null se non è ancora in vendita. */
export const prezzo = (tipo, id, listino = PREZZI) => (Object.hasOwn(listino, `${tipo}:${id}`) ? listino[`${tipo}:${id}`] : null);
/** Compra una cosa: { w } il portafoglio nuovo, oppure { errore: 'chiuso' | 'gia' | 'poche' }. */
export function sblocca(w, tipo, id, listino = PREZZI) {
  if (!Object.hasOwn(BASE, tipo) || !codice(id)) return { errore: 'chiuso' }; if (ha(w, tipo, id)) return { errore: 'gia' };
  const n = prezzo(tipo, id, listino); if (n === null) return { errore: 'chiuso' }; if (w.monete < n) return { errore: 'poche' };
  return { w: { ...w, monete: w.monete - n, sbloccati: [...w.sbloccati, `${tipo}:${id}`] } };
}
/** Personaggio e aspetto con solo ciò che si ha: al posto del resto, le cose di base. Il colore resta quello scelto. */
export const vesti = (w, char, look) => ({ char: ha(w, 'char', char) ? char : BASE.char, look: { ...look, ...Object.fromEntries(['body', 'hat', 'sticker'].map((k) => [k, ha(w, k, look?.[k]) ? look?.[k] ?? null : BASE[k]])) } });
