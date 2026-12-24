// Contenuti che servono solo allo schermo grande: il telefono non li scarica.
import musica from './musica.json' with { type: 'json' };
import suoni from './suoni.json' with { type: 'json' };
import testi from './testi.json' with { type: 'json' };

export { musica as songs, suoni as sounds };
/** Frasi di riserva, sostituite da quelle consegnate. */
export const commentary = {
  partenza: ['E sono partiti!'], sorpasso: ['{nome} passa avanti!'], colpito: ['Che botta per {nome}!'],
  pecora: ['{nome} e un ostacolo di troppo!'], ultimogiro: ['Ultimo giro per {nome}!'], vittoria: ['{nome} vince la gara!'],
  ...testi.telecronaca,
};
