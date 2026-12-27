/** Livelli di dettaglio: pixel disegnati per punto dello schermo. */
export const LEVELS = [1.5, 1.3, 1.15, 1, 0.85, 0.65];

/**
 * Tetto ai pixel della grafica ricca: su schermi grandi o 4K, e con lo schermo diviso, il costo resta
 * quello di una finestra normale. `detail` è il livello qui sopra.
 */
export const pixelRatio = (detail, w, h, views, screen) => Math.min(screen, detail * Math.min(1, Math.sqrt((views > 12 ? 1.9e6 : views > 6 ? 2.1e6 : views > 2 ? 2.4e6 : 4.2e6) / (w * h * LEVELS[0] ** 2))));

/** Millisecondi di scheda grafica per fotogramma: oltre `BUSY` si alleggerisce, sotto `EASY` si prova a tornare su. */
const BUSY = 10.5, EASY = 8.8;
/** Quanti oggetti lontani si disegnano, quando il processore non ce la fa. */
export const CROWDS = [1, 0.8, 0.62];
const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1];

/**
 * Tiene i 60 fotogrammi anche a Mac caldo, quando la scheda grafica rallenta fino a un terzo. Se si conosce il suo
 * tempo (`gpu`) si interviene prima che si veda uno scatto, e si risale quando si raffredda.
 * Senza quel dato si guardano i fotogrammi persi. Se calare non cambia proprio nulla (Mac che limita lo schermo
 * a 30 per risparmiare batteria) torna al dettaglio di prima e smette.
 * I tre fotogrammi peggiori non contano: un intoppo isolato non dipende dal dettaglio.
 */
export function makeTuner(apply, { every = 2, low = 55 } = {}) {
  let crowd = 0, slow = 0, smooth = 0, tried = null, stuck = false; // quanti oggetti disegnare: serve quando a perdere fotogrammi è il processore
  let level = 0, time = 0, frames = 0, worst = [0, 0, 0], took = [], before = null, settled = false, rest = 0, wait = 10, blind = true;
  const clear = () => { time = frames = 0; worst = [0, 0, 0]; took = []; }, go = (to, c = crowd) => { level = to; crowd = c; apply(LEVELS[level], CROWDS[crowd]); };
  /** Quanto costerebbe un altro livello: circa in proporzione ai pixel per riga. */
  const cost = (ms, to) => (ms * LEVELS[to]) / LEVELS[level];
  function byClock(ms) {
    if (ms > BUSY && level < LEVELS.length - 1) {
      go(Math.min(LEVELS.length - 1, level + (cost(ms, level + 1) > BUSY ? 2 : 1))); rest = wait; wait = Math.min(90, wait * 1.6); // dopo ogni discesa si aspetta un po' di più prima di riprovare
    } else if (level && rest <= 0 && ms < EASY) { go(level - 1); rest = 6; } // una scheda poco impegnata va piano apposta: il margine si scopre solo provando
  }
  /** La scheda grafica è libera ma i fotogrammi si perdono lo stesso: si disegnano meno oggetti lontani. Se non cambia nulla si torna indietro. */
  function byLoss(fps, ms) {
    if (ms > BUSY || stuck) return;
    if (tried !== null) { if (fps < tried * 1.05 && fps < low) { stuck = true; go(level, crowd - 1); } tried = null; slow = 0; return; }
    slow = fps < low ? slow + 1 : 0; smooth = fps > 58.5 ? smooth + 1 : 0;
    if (slow >= 3 && crowd < CROWDS.length - 1) { tried = fps; slow = smooth = 0; go(level, crowd + 1); } else if (crowd && smooth > 25) { smooth = 0; go(level, crowd - 1); }
  }
  function byEye(fps) {
    if (fps < low && level < LEVELS.length - 1) { before ??= { fps, level }; go(level + 1); return; }
    if (before && Math.abs(fps - before.fps) < before.fps * 0.06) { go(before.level); settled = true; }
    before = null;
  }
  return {
    get level() { return level; }, get crowd() { return crowd; },
    /** `gpu`: millisecondi misurati dalla scheda grafica, se disponibili. */
    frame(dt, gpu = null) {
      if (settled || dt > 0.5) return;
      time += dt; frames++; if (gpu !== null) { took.push(gpu); blind = false; } if (dt > worst[0]) { worst[0] = dt; worst.sort((a, b) => a - b); }
      if (time < (took.length > 30 ? 1 : every)) return;
      rest -= time; const fps = (frames - 3) / (time - worst[0] - worst[1] - worst[2]), ms = took.length > 15 ? middle(took) : null; clear();
      if (ms === null) byEye(fps); else { byClock(ms); byLoss(fps, ms); }
    },
    /** Nuova gara: chi va a occhio riprova un gradino più su, perché le condizioni possono essere cambiate. */
    restart() { clear(); before = tried = null; settled = stuck = false; slow = smooth = 0; if (level && blind) go(level - 1); },
  };
}

/** Cronometro della scheda grafica, dove il browser lo offre: `read` dà l'ultima misura pronta, o null. */
export function makeStopwatch(gl) {
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'), open = []; let now = null;
  if (!ext) return { start() {}, stop() {}, read: () => null };
  return {
    start() { if (open.length < 5) gl.beginQuery(ext.TIME_ELAPSED_EXT, now = gl.createQuery()); },
    stop() { if (now) { gl.endQuery(ext.TIME_ELAPSED_EXT); open.push(now); now = null; } },
    read() {
      let ms = null; const broken = gl.getParameter(ext.GPU_DISJOINT_EXT);
      while (open.length && gl.getQueryParameter(open[0], gl.QUERY_RESULT_AVAILABLE)) { const q = open.shift(); if (!broken) ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(q); }
      return ms;
    },
  };
}
