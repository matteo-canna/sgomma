// Per quale strada mandare i comandi, e quando. Il gioco tiene solo il più recente (numero `q`), quindi mandarne due copie non fa danni:
// vince la prima che arriva.

/** Ritardo di andata e ritorno di una strada: media morbida, che sale in fretta e scende piano. */
export function makeDelay() {
  let ms = 0;
  return { get ms() { return ms; }, add(v) { ms = ms ? ms + (v - ms) * (v > ms ? 0.4 : 0.2) : v; }, clear() { ms = 0; } };
}

export const PACE = { direct: 8, bridge: 20, still: 50, stillBridge: 200 };
/** Sotto questi millisecondi, e senza silenzi, la via diretta basta da sola: è lo stesso Wi-Fi. */
const NEAR = 40, QUIET = 350;

/**
 * `direct`: { alive(), silence(), send(o) }; `link`: { send(o), busy() }; `ms`: ritardo della via diretta.
 * `send(comando, urgente)` restituisce vero se è partito da qualche parte.
 */
export function makeRoute(direct, link, ms) {
  const sure = () => direct.alive() && direct.silence() < QUIET && ms() > 0 && ms() < NEAR;
  return {
    sure,
    /** Ogni quanti millisecondi può partire un comando, e ogni quanto si ripete quando non cambia nulla. */
    every: () => (direct.alive() ? PACE.direct : PACE.bridge),
    still: () => (direct.alive() ? PACE.still : PACE.stillBridge),
    last: 0,
    send(o, urgent, now) {
      const a = direct.alive() && direct.send(o); if (a && sure() && !urgent) return true;
      // La seconda copia non corre più del ponte; se il ponte è intasato, i comandi vecchi non devono fare la coda davanti ai nuovi.
      if (!urgent && (now - this.last < PACE.bridge - 2 || link.busy())) return a;
      const b = link.send(o); if (b) this.last = now; return a || b;
    },
  };
}
