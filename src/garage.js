// Il garage: carrozzeria, cappello e adesivo. Cambiano solo l'aspetto del kart.
import parts from './contenuti/garage.json' with { type: 'json' };
import { isColor, teamOf } from './colori.js';

export const GARAGE = { body: parts.carrozzerie, hat: parts.cappelli, sticker: parts.adesivi };
/** Tiene solo scelte che esistono davvero: arriva dal telefono. */
export const cleanLook = (l) => ({ ...Object.fromEntries(Object.entries(GARAGE).map(([k, list]) => [k, list.some((x) => x.id === l?.[k]) ? l[k] : null])), color: isColor(l?.color) || teamOf(l?.color) ? l.color : null });
/** Adesivo fustellato: ombra, bordo bianco lungo la sagoma, disegno. */
export function stickerSvg(id, size = 128) {
  const s = GARAGE.sticker.find((x) => x.id === id); if (!s) return '';
  const cut = (color, more) => `<g fill="${color}" stroke="${color}" stroke-width="7" stroke-linejoin="round" ${more}>${s.sagoma}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -3 70 72" width="${size}" height="${size}">${cut('#0c1024', 'opacity=".3" transform="translate(0 2)"')}${cut('#fff', '')}${s.disegno}</svg>`;
}
export const randomLook = (rng = Math.random) => Object.fromEntries(Object.entries(GARAGE).map(([k, list]) => [k, rng() < 0.45 ? list[Math.floor(rng() * list.length)].id : null]));
