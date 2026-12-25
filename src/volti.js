// I volti dei piloti, fotografati dai modelli del gioco.
import { CHARS } from './game/characters.js';
import { img } from './img.js';

export const FACES = Object.fromEntries(CHARS.map(({ id }) => [id, `<img class="volto" src="${img(`volto-${id}`)}" alt="" draggable="false">`]));
