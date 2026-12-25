// Il garage: carrozzeria, cappello e adesivo. Cambiano solo l'aspetto del kart.
import parts from './contenuti/garage.json' with { type: 'json' };

export const GARAGE = { body: parts.carrozzerie, hat: parts.cappelli, sticker: parts.adesivi };
/** Tiene solo scelte che esistono davvero: arriva dal telefono. */
export const cleanLook = (l) => Object.fromEntries(Object.entries(GARAGE).map(([k, list]) => [k, list.some((x) => x.id === l?.[k]) ? l[k] : null]));
export const stickerSvg = (id) => { const s = GARAGE.sticker.find((x) => x.id === id); return s ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="128" height="128">${s.disegno}</svg>` : ''; };
export const randomLook = (rng = Math.random) => Object.fromEntries(Object.entries(GARAGE).map(([k, list]) => [k, rng() < 0.45 ? list[Math.floor(rng() * list.length)].id : null]));
