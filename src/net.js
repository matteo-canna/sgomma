// Connessione a una stanza, con riconnessione automatica.
// Codici che non hanno senso ritentare: vedi CLOSE in shared/room.js.
const FINAL = new Set([4000, 4003, 4004, 4005, 4006]);

/** `Socket`: chi fa il collegamento, se non è il WebSocket del browser. */
export function connect(url, { onmessage, onstate, Socket = null, maxFirstMs = 0, slowMs = 6000, patient = 4000 }) {
  let ws, tries = 0, stopped = false, everOpen = false, timer;
  const giveUp = (code) => { stopped = true; clearTimeout(timer); clearInterval(pulse); onstate({ on: false, final: true, code }); };
  // Si conta solo il tempo in cui la pagina era viva: mentre costruisce il mondo le risposte restano in coda, e non è colpa della rete.
  let alive = 0, seen = Date.now(), asked = 0;
  const pulse = setInterval(() => {
    const now = Date.now(); alive += Math.min(now - seen, slowMs / 6); seen = now;
    if (ws?.readyState === 0 && alive - asked > slowMs) ws.close();
  }, slowMs / 24);

  function open() {
    if (stopped) return;
    const sock = ws = new (Socket ?? WebSocket)(url);
    asked = alive;
    sock.onopen = () => { tries = 0; everOpen = true; onstate({ on: true }); };
    sock.onmessage = (e) => { if (sock === ws) onmessage(JSON.parse(e.data)); };
    sock.onclose = (e) => {
      if (stopped || sock !== ws) return;
      if (FINAL.has(e.code)) return giveUp(e.code);
      if (!everOpen && maxFirstMs && alive > maxFirstMs) return giveUp(0);
      onstate({ on: false });
      timer = setTimeout(open, Math.min(tries < 12 ? patient : 4000, 250 * 2 ** tries++) * (0.7 + Math.random() * 0.6));
    };
  }
  // Al ritorno dal blocco schermo la vecchia connessione può essere morta senza dirlo.
  const wake = () => {
    if (document.visibilityState !== 'visible' || stopped) return;
    if (!ws || ws.readyState > 1) { clearTimeout(timer); tries = 0; open(); }
  };
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('online', wake);
  open();
  return {
    send: (o) => { if (ws?.readyState === 1) { ws.send(JSON.stringify(o)); return true; } return false; },
    /** C'è roba ancora da spedire: la rete non sta dietro. */
    busy: () => (ws?.bufferedAmount ?? 0) > 400,
    /** Butta la connessione attuale e ne apre una nuova. */
    reset: () => { const old = ws; ws = null; old?.close(); clearTimeout(timer); open(); },
    close: () => { stopped = true; clearTimeout(timer); clearInterval(pulse); ws?.close(); },
  };
}

// Senza lettere che a voce o da lontano si confondono: I, O, Q, Z e le cifre 0, 1, 2.
const ABC = 'ABCDEFGHJKLMNPRSTUVWXY3456789';
export const randomCode = (n = 6) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => ABC[b % ABC.length]).join('');
