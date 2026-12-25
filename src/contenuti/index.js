// Unico punto d'ingresso dei contenuti consegnati in gemini/risposte.
// Si copiano qui solo dopo `node gemini/controlla.mjs`; vuoti = il gioco usa solo i suoi.
import personaggi from './personaggi.json' with { type: 'json' };
import piste from './piste.json' with { type: 'json' };

export const newTracks = piste.map((e) => ({ ...e.pista }));
export const newThemes = Object.fromEntries(piste.map((e) => [e.pista.theme, e.colori]));
export const newMovers = Object.fromEntries(piste.map((e) => [e.ostacolo.id, e.ostacolo.forme]));
/** Come la telecronaca chiama gli ostacoli consegnati con le piste. */
export const newMoverNames = Object.fromEntries(piste.map((e) => [e.ostacolo.id, e.ostacolo.nome]).filter(([, n]) => n));
export const newChars = personaggi.personaggi.map(({ viso, testa, ...c }) => c);
export const newFaces = Object.fromEntries(personaggi.personaggi.map((c) => [c.id, c.viso]));
export const newHeads = Object.fromEntries(personaggi.personaggi.map((c) => [c.id, c.testa]));
export const lines = personaggi.battute;
