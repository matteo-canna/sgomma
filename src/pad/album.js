// L'album delle figurine: resta su questo telefono, da una serata all'altra.
import book from '../contenuti/album.json' with { type: 'json' };

const KEY = 'sgomma.album', empty = () => ({ tot: {}, piste: [], personaggi: [], got: [], last: null });
export const CARDS = book.album, LICENCES = book.patenti;
export function loadAlbum(text) { try { const a = JSON.parse(text); return a?.tot ? { ...empty(), ...a } : empty(); } catch { return empty(); } }
export const KEEP_AS = KEY;
export const progress = (a, c) => Math.min(c.quanto, Math.floor(c.misura === 'piste' || c.misura === 'personaggi' ? a[c.misura].length : a.tot[c.misura] ?? 0));
/** Aggiunge una gara, una volta sola. Restituisce le figurine appena trovate, o null se la gara c'era già. */
export function addToAlbum(a, sum) {
  if (!sum || a.last === sum.id) return null;
  a.last = sum.id;
  for (const [k, n] of Object.entries(sum.c)) if (Number.isFinite(n)) a.tot[k] = Math.round(((a.tot[k] ?? 0) + n) * 10) / 10;
  if (sum.p && !a.piste.includes(sum.p)) a.piste.push(sum.p);
  if (sum.k && !a.personaggi.includes(sum.k)) a.personaggi.push(sum.k);
  const fresh = CARDS.filter((c) => !a.got.includes(c.id) && progress(a, c) >= c.quanto);
  a.got.push(...fresh.map((c) => c.id));
  return fresh;
}
/** La patente di adesso e la prossima. */
export function licence(a) {
  const n = a.tot.gare ?? 0, i = LICENCES.findLastIndex((l) => n >= l.gare), next = LICENCES[i + 1];
  return { nome: LICENCES[i].nome, next: next ? { nome: next.nome, left: next.gare - n } : null };
}
export const cardArt = (c) => `<svg viewBox="0 0 64 64" aria-hidden="true">${c.icona}</svg>`;
