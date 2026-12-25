/** Livelli di dettaglio: pixel disegnati per punto dello schermo. */
export const LEVELS = [1.5, 1.15, 0.85, 0.65];

/**
 * Tetto ai pixel della grafica ricca: su schermi grandi o 4K, e con lo schermo diviso, il costo resta
 * quello di una finestra normale. `detail` è il livello qui sopra.
 */
export const pixelRatio = (detail, w, h, views, screen) => Math.min(screen, detail * Math.min(1, Math.sqrt((views > 2 ? 2.4e6 : 4.2e6) / (w * h * LEVELS[0] ** 2))));

/**
 * Cala il dettaglio quando il gioco scatta. Se calare non serve (es. Mac che limita
 * lo schermo a 30 per risparmiare batteria) torna al dettaglio di prima e smette.
 */
export function makeTuner(apply, { every = 2, low = 55 } = {}) {
  let level = 0, time = 0, frames = 0, before = null, settled = false;
  return {
    get level() { return level; },
    frame(dt) {
      if (settled || dt > 0.5) return;
      time += dt; frames++;
      if (time < every) return;
      const fps = frames / time; time = 0; frames = 0;
      if (fps < low && level < LEVELS.length - 1) { before ??= { fps, level }; level++; apply(LEVELS[level]); return; }
      // Arrivati in fondo senza guadagno: il freno non è la grafica, tanto vale vederci bene.
      if (before && fps < before.fps * 1.12) { level = before.level; apply(LEVELS[level]); settled = true; }
      before = null;
    },
    /** Nuova gara: si riprova, perché le condizioni possono essere cambiate. */
    restart() { time = frames = 0; before = null; settled = false; },
  };
}
