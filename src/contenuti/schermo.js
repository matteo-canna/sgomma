// Contenuti che servono solo allo schermo grande: il telefono non li scarica.
import musica from './musica.json' with { type: 'json' };
import suoni from './suoni.json' with { type: 'json' };
import testi from './testi.json' with { type: 'json' };

export { musica as songs, suoni as sounds };
/** Le piste senza un brano proprio usano quello più vicino per atmosfera. */
export const songFor = (track) => (musica[track] ? track : { spiaggia: 'prato', notte: 'ghiaccio', vulcano: 'deserto' }[track] ?? 'prato');
/** Frasi di riserva, sostituite da quelle consegnate. */
export const commentary = {
  partenza: ['E sono partiti!'], sorpasso: ['{nome} passa avanti!'], colpito: ['Che botta per {nome}!'],
  pecora: ['{nome} saluta la pecora!'], ostacolo: ['{nome} centra {cosa}!'], molla: ['Pioggia di kart su {nome}!'], colla: ['{nome} resta sulla colla!'], spinta: ['Che spinta per {nome}!', 'Gioco di squadra: vola {nome}!'], ultimogiro: ['Ultimo giro per {nome}!'], vittoria: ['{nome} vince la gara!'],
  ...testi.telecronaca,
};
/** Nomi delle squadre: provvisori finché non arriva testi-serata.json. */
export const teamNames = [['Marmitte', 'Freni a mano'], ['Peperoni', 'Mirtilli'], ['Ciabatte', 'Pantofole'], ['Turbine', 'Tartarughe'], ['Gomme lisce', 'Gomme matte'], ['Fulmini', 'Lumache'], ['Polpette', 'Crocchette'], ['Sgommate', 'Frenate']];
