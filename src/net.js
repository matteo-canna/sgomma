// Connessione a una stanza, con riconnessione automatica.
// Codici che non hanno senso ritentare: vedi CLOSE in shared/room.js.
const FINAL = new Set([4000, 4003, 4004, 4005, 4006]), REPLACED = 4006;
/** Il battito col ponte: una lettera va, una torna. Risponde il ponte da solo, senza disturbare chi sta dall'altra parte: così si sa se a tacere è la propria rete.
 * Ogni messaggio pesa sul limite gratuito del giorno: se dal ponte arriva già altro non serve chiedere (`heard`), e quando va tutto bene si chiede di rado (`calm`). Ogni `tell` domande si dice al ponte quante sono, perché lui non le vede. */
export const BEAT = { ask: '?', reply: '!', every: 500, heard: 250, calm: 3000, tell: 50 };
/** Dopo quanto silenzio la rete si considera ferma (`slow`), e quando si apre una connessione di scorta (`dead`). Millisecondi di pagina viva. */
export const QUIET = { slow: 700, dead: 1500, most: 12000 };

export function connect(url, { onmessage, onstate, maxFirstMs = 0, slowMs = 6000, patient = 4000, calm = () => false }) {
  let ws, spare = null, spareAt = 0, tries = 0, stopped = false, everOpen = false, timer;
  const giveUp = (code) => { stopped = true; clearTimeout(timer); clearInterval(pulse); clearInterval(heart); spare?.close(); onstate({ on: false, final: true, code }); };
  // Si conta solo il tempo in cui la pagina era viva: mentre costruisce il mondo le risposte restano in coda, e non è colpa della rete.
  let alive = 0, seen = Date.now(), asked = 0, quiet = 0, beats = false, wait = QUIET.dead, swapped = -Infinity, hang = 0, pending = false, count = 0;
  /** Da quanto la rete non risponde: il silenzio conta solo da quando si è chiesto qualcosa. */
  const mute = () => Math.min(quiet, pending ? hang + BEAT.every : 0), clear = () => { quiet = hang = 0; pending = false; };
  const pulse = setInterval(() => {
    const now = Date.now(), gone = Math.min(now - seen, slowMs / 6); alive += gone; quiet += Math.min(now - seen, 400); if (pending) hang += Math.min(now - seen, 400); seen = now;
    if (ws?.readyState === 0 && alive - asked > slowMs) ws.close();
    if (spare && alive - spareAt > slowMs) { const old = spare; spare = null; old.close(); if (!ws || ws.readyState > 1) again(); }
    // La connessione tace anche se risulta aperta: su una rete mobile succede quando il telefono cambia antenna. Se ne apre un'altra senza chiudere questa.
    if (beats && mute() > wait && ws?.readyState === 1 && !hidden()) renew();
  }, Math.min(250, slowMs / 24));
  const hidden = () => document.visibilityState === 'hidden';
  const heart = setInterval(() => {
    if (ws?.readyState !== 1 || hidden() || (beats && quiet < (calm() ? BEAT.calm : BEAT.heard))) return;
    ws.send(BEAT.ask); pending = true; if (beats && ++count >= BEAT.tell) { ws.send(BEAT.ask + count); count = 0; }
  }, BEAT.every); heart.unref?.();

  function listen(sock) {
    sock.onmessage = (e) => {
      if (sock !== ws) return; clear(); if (e.data === BEAT.reply) { beats = true; wait = QUIET.dead; return; } onmessage(JSON.parse(e.data));
    };
    sock.onclose = (e) => {
      if (sock === spare) { spare = null; if (!stopped && (!ws || ws.readyState > 1)) again(); return; }
      if (stopped || sock !== ws) return;
      // Il ponte chiude la vecchia appena entra la nuova: se la nuova è nostra non è un'altra scheda.
      if (e.code === REPLACED && (spare || Date.now() - swapped < 10000)) { if (!spare) again(); return; }
      if (FINAL.has(e.code)) return giveUp(e.code);
      if (!everOpen && maxFirstMs && alive > maxFirstMs) return giveUp(0);
      onstate({ on: false });
      if (!spare) again();
    };
  }
  function again() { clearTimeout(timer); timer = setTimeout(open, Math.min(tries < 12 ? patient : 4000, 250 * 2 ** tries++) * (0.7 + Math.random() * 0.6)); }
  function open() {
    if (stopped) return;
    const sock = ws = new WebSocket(url);
    asked = alive;
    sock.onopen = () => { tries = 0; clear(); everOpen = true; onstate({ on: true }); }; listen(sock);
  }
  /** Una connessione nuova accanto a quella che c'è: si passa di là solo quando è pronta, così nel frattempo non si perde niente. */
  function renew() {
    if (stopped || spare) return; if (!ws || ws.readyState > 1) { clearTimeout(timer); tries = 0; return open(); }
    if (ws.readyState === 0) return;
    const sock = spare = new WebSocket(url); spareAt = alive; swapped = Date.now(); wait = Math.min(QUIET.most, wait * 2); clear();
    sock.onopen = () => { if (sock !== spare) return sock.close(); const old = ws; ws = sock; spare = null; tries = 0; clear(); swapped = Date.now(); try { old?.close(); } catch { /* già chiusa */ } if (!stopped) onstate({ on: true }); };
    listen(sock);
  }
  // Al ritorno dal blocco schermo la vecchia connessione può essere morta senza dirlo.
  const wake = () => {
    if (document.visibilityState !== 'visible' || stopped) return;
    if (!ws || ws.readyState > 1) { clearTimeout(timer); tries = 0; open(); }
  };
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('online', () => { wake(); renew(); });
  open();
  return {
    send: (o) => { if (ws?.readyState === 1) { ws.send(JSON.stringify(o)); return true; } return false; },
    /** C'è roba ancora da spedire, o la rete non risponde: meglio non mettere altri comandi in coda. */
    busy: () => (ws?.bufferedAmount ?? 0) > 400 || (beats && mute() > QUIET.slow),
    /** Il ponte risponde? Vero anche con un ponte vecchio, che al battito non sa rispondere. */
    fine: () => ws?.readyState === 1 && (!beats || mute() < QUIET.dead), beats: () => beats,
    renew,
    /** Butta la connessione attuale e ne apre una nuova. */
    reset: () => { const old = ws; ws = null; old?.close(); clearTimeout(timer); open(); },
    close: () => { stopped = true; clearTimeout(timer); clearInterval(pulse); clearInterval(heart); spare?.close(); ws?.close(); },
  };
}

// Senza lettere che a voce o da lontano si confondono: I, O, Q, Z e le cifre 0, 1, 2.
const ABC = 'ABCDEFGHJKLMNPRSTUVWXY3456789';
export const randomCode = (n = 6) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => ABC[b % ABC.length]).join('');
