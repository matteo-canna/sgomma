// Per quale strada mandare i comandi, e quando. Il gioco tiene solo il più recente (numero `q`), quindi mandarne due copie non fa danni:
// vince la prima che arriva.

/** Ritardo di andata e ritorno di una strada: media morbida, che sale in fretta e scende piano. */
export function makeDelay() {
  let ms = 0, jitter = 0, previous = null, at = 0;
  return { get ms() { return ms; }, get jitter() { return jitter; }, get fresh() { return ms > 0 && performance.now()-at < 5500; },
    add(v) {
      if (!Number.isFinite(v) || v < 0 || v > 10000) return;
      at = performance.now();
      if (previous !== null) jitter += (Math.abs(v-previous)-jitter)*.2;
      previous = v;
      ms = ms ? ms + (v - ms) * (v > ms ? 0.4 : 0.2) : v; }, clear() { ms = jitter = at = 0; previous = null; } };
}

/**
 * Sulla rete di casa a volte il ponte dentro il Mac è più svelto della via diretta: si passa di là solo se il vantaggio è netto, e si torna indietro quando sparisce.
 * Online mai: ogni messaggio dal ponte pesa sul limite gratuito del giorno, e la via diretta in salute basta. `fine()` = il ponte risponde.
 */
export function makeChooser(near, far, local, fine) {
  let socket = false;
  return { clear() { socket = false; }, socket() {
    if (!local || !far.fresh || !near.fresh || !fine()) return false;
    const gain = near.ms + near.jitter * 0.5 - far.ms - far.jitter * 0.5; if (gain > 12) socket = true; else if (gain < 3) socket = false; return socket;
  } };
}

/** `far`: la via diretta passa da internet, più rada per non riempire la rete mobile; `spare`: la copia di riserva sul ponte, quando la via diretta va bene. */
export const PACE = { direct: 8, far: 16, bridge: 20, still: 25, stillFar: 50, stillBridge: 200, spare: 1000 };
/** Sotto questi millisecondi, e senza silenzi, la via diretta basta da sola: è lo stesso Wi-Fi. */
const NEAR = 40, QUIET = 350;

/**
 * `direct`: { alive(), silence(), send(o) }; `link`: { send(o), busy() }; `ms`: ritardo della via diretta.
 * `send(comando, urgente)` restituisce vero se è partito da qualche parte.
 */
export function makeRoute(direct, link, ms, local = false, preferSocket = () => false) {
  const interval = local ? 1000 / 60 : PACE.bridge;
  const fast = () => direct.alive() && !preferSocket();
  const steady = () => fast() && direct.silence() < QUIET && ms() > 0, sure = () => steady() && ms() < NEAR;
  return {
    sure, steady,
    /** Ogni quanti millisecondi può partire un comando, e ogni quanto si ripete quando non cambia nulla. */
    every: () => (fast() ? (sure() || !ms() ? PACE.direct : PACE.far) : interval),
    still: () => (fast() ? (sure() || !ms() ? PACE.still : PACE.stillFar) : local ? 50 : PACE.stillBridge),
    last: 0,
    send(o, urgent, now) {
      const a = (urgent || fast() || link.busy()) && direct.alive() && direct.send(o); if (a && sure() && !urgent) return true;
      // La seconda copia non corre più del ponte; se il ponte è intasato, i comandi vecchi non devono fare la coda davanti ai nuovi.
      if (!urgent && (now - this.last < (a && steady() ? PACE.spare : interval) - 2 || link.busy())) return a;
      const b = link.send(o); if (b) this.last = now; return a || b;
    },
  };
}

// In congestione riduci solo i campioni di sterzo, mai i cambi di pulsante.
export function passo(base, path) {
  if (!path.fresh) return base;
  if (path.jitter>30 || path.ms>120) return Math.max(base,1000/30);
  if (path.jitter>12 || path.ms>50) return Math.max(base,1000/45);
  return base;
}
