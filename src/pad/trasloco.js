// Dalla pagina semplice del Mac a quella sicura, dove il telefono concede l'inclinazione. Per il browser sono due siti diversi:
// il profilo e le preferenze viaggiano nella parte dell'indirizzo dopo «#», che non viene spedita a nessuno.
import { fromMac } from '../filo.js';

const ALWAYS = ['sgomma.pid', 'sgomma.profilo', 'sgomma.name', 'sgomma.char', 'sgomma.garage'], OK = /^sgomma\.[a-z]+$/;
/** L'indirizzo della pagina sicura, con dentro quello che questo telefono si ricorda. */
export function moving(port, code, box = localStorage, host = location.hostname) {
  const all = Object.fromEntries(Object.keys(box).filter((k) => OK.test(k)).map((k) => [k, box.getItem(k)])); all['sgomma.tilt'] = '1';
  return `https://${host}:${port}/pad?r=${code}#porta=${encodeURIComponent(JSON.stringify(all))}`;
}
/** Mette al loro posto le cose arrivate. Le preferenze già cambiate qui restano: valgono solo quelle che mancano. */
export function unpack(hash, box) {
  if (!hash.startsWith('#porta=')) return false;
  try { for (const [k, v] of Object.entries(JSON.parse(decodeURIComponent(hash.slice(7))))) if (OK.test(k) && typeof v === 'string' && (ALWAYS.includes(k) || k === 'sgomma.tilt' || box.getItem(k) === null)) box.setItem(k, v); } catch { /* si ricomincia da vuoto */ }
  return true;
}
// Solo sulla pagina del Mac: sul sito un indirizzo preparato da altri non deve poter cambiare profilo a nessuno.
if (globalThis.location && fromMac() && location.hash.startsWith('#porta=')) { unpack(location.hash, localStorage); history.replaceState(null, '', location.pathname + location.search); }
