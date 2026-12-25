// Contenuti che servono solo allo schermo grande: il telefono non li scarica.
import musica from './musica.json' with { type: 'json' };
import suoni from './suoni.json' with { type: 'json' };
import testi from './testi.json' with { type: 'json' };

export { musica as songs, suoni as sounds };
/** Una pista senza un brano proprio usa quello del prato. */
export const songFor = (track) => (musica[track] ? track : 'prato');
/** Frasi di riserva, sostituite da quelle consegnate. */
export const commentary = {
  partenza: ['E sono partiti!'], sorpasso: ['{nome} passa avanti!'], colpito: ['Che botta per {nome}!'],
  pecora: ['{nome} saluta la pecora!'], ostacolo: ['{nome} centra {cosa}!'], molla: ['Pioggia di kart su {nome}!'], colla: ['{nome} resta sulla colla!'], spinta: ['Che spinta per {nome}!', 'Gioco di squadra: vola {nome}!'], ultimogiro: ['Ultimo giro per {nome}!'], vittoria: ['{nome} vince la gara!'],
  ...testi.telecronaca,
};
/** Coppie di nomi per le squadre: prima la gialla, poi la blu. */
export const teamNames = testi.squadre;
