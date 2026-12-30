// Le monete di chi gioca, sul telefono. Lo schermo dice quante ne ha guadagnate in ogni gara; qui si mandano al suo profilo (shared/monete.js).
// Una coda per profilo: se manca la rete, o il Mac ha un'app che non le conosce ancora, restano sul telefono e partono alla prossima occasione. Una gara vale una volta sola, qui e sul server.
import { accredita, portafoglio } from '../../shared/monete.js';

export function borsa(store, account) {
  let id = null, base = 0, coda = [], viste = [], busy = false; const chiave = () => `sgomma.monete.${id}`, salva = () => store(chiave(), JSON.stringify({ coda, viste }));
  const saldo = () => coda.reduce((w, e) => accredita(w, e), portafoglio({ monete: base })).monete;
  async function invia() {
    if (busy || !id || !coda.length || !account()?.salvaMonete) return; busy = true; const di = id;
    try { while (di === id && coda.length) { const n = await account().salvaMonete(id, coda[0]); if (di !== id) break; base = n; coda.shift(); salva(); } } catch { /* alla prossima gara, o quando torna la rete */ } finally { busy = false; if (di !== id) invia(); }
  }
  addEventListener('online', invia);
  return {
    /** Il profilo entrato: `p.monete` è quanto ha sul server. */
    apri(p) { let s = null; id = p.id; try { s = JSON.parse(store(chiave())); } catch { /* si riparte da vuoto */ } base = p.monete ?? 0; coda = Array.isArray(s?.coda) ? s.coda : []; viste = Array.isArray(s?.viste) ? s.viste : []; invia(); },
    /** Una gara finita, `e` = { id, pista, posto, di }. Lo schermo la ripete finché resta sui risultati: conta la prima volta. */
    gara(e) { if (!id || !e?.id || viste.includes(e.id)) return; viste = [e.id, ...viste].slice(0, 32); if (accredita(portafoglio(null), e).monete) coda = [...coda, e].slice(-60); salva(); invia(); },
    /** Dopo un acquisto: quanto resta sul server. */
    resta(n) { base = n; },
    invia, get saldo() { return saldo(); },
  };
}
