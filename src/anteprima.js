// Il video di ogni mappa: quattro secondi di volo sulla pista, girati con scripts/filma.cjs. Piccolo nelle cartoline, grande mentre si carica la gara. Finché non arriva, o senza rete, resta la foto.
import { img } from './img.js';

const SITE = (import.meta.env?.VITE_PUBLIC_URL ?? '').replace(/\/$/, ''), calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
/** Dove cercarlo: qui, e poi sul sito. L'app non se lo porta dietro, per restare leggera. */
export const sources = (id, { small = false, site = SITE } = {}) => [...new Set(['', site])].map((s) => `${s}/anteprime/${small ? 'mini/' : ''}${id}.webm`);
export const filmato = (id, o) => `<video class="film" data-film="${id}" muted loop playsinline${calm?.matches ? '' : ' autoplay'} preload="auto" tabindex="-1" aria-hidden="true" poster="${img(id)}">${sources(id, o).map((s) => `<source src="${s}" type="video/webm">`).join('')}</video>`;
/** Riscrive un riquadro senza far ripartire i video che c'erano già. */
export function redraw(box, html) {
  const old = new Map([...box.querySelectorAll('video.film')].map((v) => [v.dataset.film, v])); box.innerHTML = html;
  for (const fresh of box.querySelectorAll('video.film')) { const v = old.get(fresh.dataset.film) ?? fresh; if (v !== fresh) fresh.replaceWith(v); v.muted = true; if (!calm?.matches) v.play?.().catch(() => {}); }
}
