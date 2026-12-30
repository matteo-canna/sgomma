// Le anteprime video delle mappe sul telefono (la TV ha le sue, in anteprima.js): qualche secondo di gara vera, muto, che si ripete. Sotto resta la foto, finché il filmato non parte (o se non può partire).
// I filmati li gira modelli/filmati.mjs e stanno in public/filmati: come i mondi grandi, l'app li prende dal sito.
import list from './contenuti/filmati.json' with { type: 'json' };

const SITE = (import.meta.env?.VITE_PUBLIC_URL ?? '').replace(/\/$/, ''), here = new Map(), reels = new Map();
/** Si scarica intero e si guarda dalla memoria: il sito non sa mandare un file a pezzi, e senza pezzi gli iPhone non aprono un video. */
function bring(id) {
  if (!here.has(id)) here.set(id, (async () => {
    for (const from of [...new Set(['', SITE])]) try { const r = await fetch(`${from}/filmati/${list[id]}`); if (r.ok && !/html/.test(r.headers.get('content-type') ?? '')) return URL.createObjectURL(new Blob([await r.arrayBuffer()], { type: 'video/mp4' })); } catch { /* si prova dal sito */ }
    here.delete(id); return null;
  })());
  return here.get(id);
}
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches || navigator.connection?.saveData;
async function roll(v) { if (!v.src) { const url = await bring(v.dataset.id); if (!url) return; v.src ||= url; } if (v.isConnected && v.dataset.vista) v.play().catch(() => {}); }
/** Girano solo i filmati in vista: gli altri stanno fermi e non si scaricano nemmeno. */
const eye = globalThis.IntersectionObserver && new IntersectionObserver((seen) => { for (const { target: v, isIntersecting } of seen) { v.dataset.vista = isIntersecting ? '1' : ''; if (isIntersecting) roll(v); else v.pause(); } }, { threshold: 0.2 });
/** Mette il filmato della mappa `id` dentro la sua cartolina. Il video è sempre lo stesso anche se la pagina si ridisegna: non riparte da capo. */
export function film(card, id) {
  if (!list[id] || !eye || calm()) return; let v = reels.get(id);
  if (!v) { v = document.createElement('video'); Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'none', className: 'film' }); v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.dataset.id = id; v.addEventListener('playing', () => v.classList.add('va')); reels.set(id, v); eye.observe(v); }
  card.prepend(v); if (v.dataset.vista && v.src) v.play().catch(() => {});
}
