// I colori dei kart. Ogni pilota ha il suo, ma si può scegliere: due persone non hanno mai lo stesso, tranne quando si gioca a squadre.
import { CHARS, charById } from './game/characters.js';

const NAMES = { volpe: 'Arancione', orso: 'Rosso', rana: 'Verde', pinguino: 'Blu', leone: 'Giallo', maiale: 'Rosa', gatto: 'Viola', coniglio: 'Turchese', elefante: 'Azzurro', panda: 'Argento', gufo: 'Bronzo', camaleonte: 'Lime', squalo: 'Melanzana', unicorno: 'Pesca', scimmia: 'Sabbia', mucca: 'Amaranto' };
/** Sedici sono quelli dei piloti (stesso id), gli altri in più. */
export const COLORS = [...CHARS.map((c) => ({ id: c.id, nome: NAMES[c.id], color: c.color, dark: c.dark })), { id: 'nero', nome: 'Nero', color: '#1c2231', dark: '#4a5470' }, { id: 'bianco', nome: 'Bianco', color: '#fbfaf0', dark: '#aaa694' }];
export const isColor = (id) => COLORS.some((c) => c.id === id);
/** Il colore da mostrare: quello scelto, o quello del pilota. */
export const hue = (char, id) => COLORS.find((c) => c.id === id) ?? COLORS.find((c) => c.id === char) ?? charById(char) ?? COLORS[0];

/**
 * Assegna un colore a testa. `list` = [{ char, want }] in ordine d'arrivo: chi c'era prima ha la precedenza.
 * Se il colore voluto è occupato si prende quello del pilota, poi il primo libero. A squadre (`free`) ognuno tiene il suo.
 */
export function assign(list, free = false, used = new Set()) {
  return list.map(({ char, want }) => {
    const id = [want, char, ...COLORS.map((c) => c.id)].find((c) => c && isColor(c) && (free || !used.has(c))) ?? char;
    used.add(id); return id;
  });
}
