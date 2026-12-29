// I colori dei kart. Ogni pilota ha il suo, ma si può scegliere: due persone non hanno mai lo stesso, tranne quando si gioca a squadre.
import { CHARS, charById } from './game/characters.js';
import SCUDERIE from './contenuti/scuderie.json' with { type: 'json' };
import SQUADRE from './contenuti/squadre.json' with { type: 'json' };

const NAMES = { volpe: 'Arancione', orso: 'Rosso', rana: 'Verde', pinguino: 'Blu', leone: 'Giallo', maiale: 'Rosa', gatto: 'Viola', coniglio: 'Turchese', elefante: 'Azzurro', panda: 'Argento', gufo: 'Bronzo', camaleonte: 'Lime', squalo: 'Melanzana', unicorno: 'Pesca', scimmia: 'Sabbia', mucca: 'Amaranto' };
/** Sedici sono quelli dei piloti (stesso id), gli altri in più. */
export const COLORS = [...CHARS.map((c) => ({ id: c.id, nome: NAMES[c.id], color: c.color, dark: c.dark })), { id: 'nero', nome: 'Nero', color: '#1c2231', dark: '#4a5470' }, { id: 'bianco', nome: 'Bianco', color: '#fbfaf0', dark: '#aaa694' }];
export const isColor = (id) => COLORS.some((c) => c.id === id);
/**
 * Le livree del pianeta Formula. `c`: i colori delle nove zone della monoposto (muso, fiancate, cofano, ala davanti, ala dietro, filetti, fondo, cerchi, specchi).
 * Ogni scuderia ha due macchine: « f1-rossa-1 » e « f1-rossa-2 ». Nel gioco viaggiano come un colore qualsiasi.
 */
export const TEAMS = SCUDERIE.map((t) => ({ ...t, hud: t.hud ?? t.c[0] })), SEATS = 2;
/** Le squadre del pianeta Moto, con le stesse nove zone: cupolino, fianchi, serbatoio, codone, puntale e ali, filetti, struttura, cerchi, tuta. Due moto ciascuna: « mt-vulcano-1 ». */
export const CREWS = SQUADRE.map((t) => ({ ...t, hud: t.hud ?? t.c[0], moto: true }));
/** Le livree di un pianeta: quelle delle moto o quelle delle monoposto. */
export const teamsOf = (planet) => (planet?.moto ? CREWS : TEAMS);
export const teamOf = (id) => (typeof id !== 'string' ? null : id.startsWith('f1-') ? TEAMS.find((t) => t.id === id.slice(3, -2)) ?? null : id.startsWith('mt-') ? CREWS.find((t) => t.id === id.slice(3, -2)) ?? null : null);
/** Dà una macchina a testa. `list` = [{ char, want }] in ordine d'arrivo; chi non sceglie, o arriva terzo nella stessa scuderia, prende la prima con più posto. */
export function assignTeams(list, planet = null) {
  const TEAMS = teamsOf(planet), kind = planet?.moto ? 'mt' : 'f1', n = Object.fromEntries(TEAMS.map((t) => [t.id, 0])), take = (id) => `${kind}-${id}-${++n[id]}`, out = list.map(({ want }) => (n[want] < SEATS ? take(want) : null));
  return out.map((id) => id ?? take(TEAMS.reduce((a, b) => (n[b.id] < n[a.id] ? b : a)).id));
}
/** Il colore da mostrare: quello della scuderia, quello scelto, o quello del pilota. */
export const hue = (char, id) => { const t = teamOf(id); return t ? { id, nome: t.nome, color: t.hud, dark: t.c[6] } : plain(char, id); };
const plain = (char, id) => COLORS.find((c) => c.id === id) ?? COLORS.find((c) => c.id === char) ?? charById(char) ?? COLORS[0];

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
