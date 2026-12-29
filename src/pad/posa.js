// Mette in una schermata il ritratto di un pilota sul suo kart. Il 3D si scarica soltanto se la foto non c'è ancora, e mai con il risparmio dati acceso: allora resta la foto di serie.
import { img } from '../img.js';

const seen = new Map(), thrifty = () => navigator.connection?.saveData === true;
/** `el`: l'immagine. Compare quando la foto è pronta; se intanto ne è stata chiesta un'altra, vince l'ultima. Una foto già vista c'è subito, senza rientrare. */
export async function pose(el, char, look) {
  const key = JSON.stringify([char, look]); if (el.dataset.chi === key) return; el.dataset.chi = key; if (seen.has(key)) { el.src = seen.get(key); el.classList.remove('serie'); el.classList.add('qui', 'gia'); return; }
  let url = null; try { const { kept, portrait } = await import('../game/ricca/ritratto.js'); url = await (thrifty() ? kept(char, look) : portrait(char, look)); } catch (e) { console.warn('Ritratto non disponibile:', e.message); }
  if (url) seen.set(key, url); if (el.dataset.chi !== key) return; el.classList.remove('qui', 'gia'); el.classList.toggle('serie', !url); el.src = url ?? img(`pilota-${char}`);
  await el.decode?.().catch(() => {}); if (el.dataset.chi === key) { void el.offsetWidth; el.classList.add('qui'); }
}
