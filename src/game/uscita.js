/** Uscire dalla partita: la stessa domanda sul telefono e sullo schermo, in ogni mappa e modalità.
 *  Chi comanda (o lo schermo) ferma la gara a tutti; gli altri lasciano il kart al computer e rientrano dalla prossima. */
export const IN_GARA = new Set(['count', 'race', 'griglia', 'replay']);
export function domanda({ capo = true, gp = false, gare = 0, torneo = false, scuola = false } = {}) {
  const perche = !capo ? 'Il tuo kart lo guida il computer. Rientri dalla prossima gara.'
    : gp && gare ? 'La gara si ferma per tutti. Il Gran Premio resta salvato: lo riprendi quando vuoi.'
    : torneo ? 'La gara si ferma per tutti e il torneo finisce qui.'
    : scuola ? 'L\'allenamento si ferma per tutti e si torna all\'inizio.'
    : 'La gara si ferma per tutti e si torna all\'inizio.';
  return { titolo: 'Esci dalla partita?', perche, resta: 'Continua', esce: 'Esci' };
}
