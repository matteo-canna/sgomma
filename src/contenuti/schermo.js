// Contenuti che servono solo allo schermo grande: il telefono non li scarica.
import musica from './musica.json' with { type: 'json' };
import suoni from './suoni.json' with { type: 'json' };
import modalita from './modalita.json' with { type: 'json' };
import tribuna from './tribuna.json' with { type: 'json' };
import testi from './testi.json' with { type: 'json' };

export { musica as songs, suoni as sounds };
/** Una pista senza un brano proprio prende quello più adatto tra gli altri. */
const LIKE = { foresta: 'giungla', albero: 'autunno' };
export const songFor = (track) => (musica[track] ? track : LIKE[track] ?? 'prato');
/** Frasi di riserva, sostituite da quelle consegnate. */
export const commentary = {
  partenza: ['E sono partiti!'], sorpasso: ['{nome} passa avanti!'], colpito: ['Che botta per {nome}!'],
  pecora: ['{nome} saluta la pecora!'], ostacolo: ['{nome} centra {cosa}!'], pacco: ['{nome} ha aperto il pacco sbagliato!'], colla: ['{nome} resta sulla colla!'], spinta: ['Che spinta per {nome}!', 'Gioco di squadra: vola {nome}!'], ultimogiro: ['Ultimo giro per {nome}!'], vittoria: ['{nome} vince la gara!'], corona: ['{nome} prende la corona!'], coronapersa: ['{nome} perde la corona!'], stella: ['Tre punti per {nome}!'], ultimo: ['Forza {nome}!'], fotofinish: ['{nome} vince per un soffio!'],
  ...testi.telecronaca,
};
/** Contenuti delle modalità, nella forma che vuole makeRace, e testi dei premi. */
export const modeData = { schemes: modalita.stelle, minis: modalita.pazza, avoid: modalita.maiDiSeguito, spudRules: modalita.patata };
export { tribuna as standEvents };
export const prizeTexts = modalita.premi;
/** Coppie di nomi per le squadre: prima la gialla, poi la blu. */
export const teamNames = testi.squadre;
