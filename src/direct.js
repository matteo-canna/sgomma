// Canale diretto telefono <-> gioco (WebRTC). Il ponte fa solo da centralino;
// se il canale non si apre o si interrompe, chi lo usa torna al ponte.
// Gli indirizzi si cercano prima ancora di chiedere: il canale si apre prima.
const CONFIG = { iceServers: [{ urls: 'stun:stun.cloudflare.com:3478' }], bundlePolicy: 'max-bundle', iceCandidatePoolSize: 1 };
/** Prove a vuoto prima di diradare: 5, 10, 20, poi ogni 30 secondi. */
export const retry = (n) => Math.min(30000, 5000 * 2 ** n);

function peer(signal) {
  const pc = new RTCPeerConnection(CONFIG), early = [];
  pc.onicecandidate = (e) => { if (e.candidate) signal({ ice: e.candidate.toJSON() }); };
  return {
    pc,
    async ice(c) { if (pc.remoteDescription) await pc.addIceCandidate(c).catch(() => {}); else early.push(c); },
    async remote(sdp) { await pc.setRemoteDescription(sdp); for (const c of early.splice(0)) await pc.addIceCandidate(c).catch(() => {}); },
  };
}

/** Lato telefono: propone il canale, lo sorveglia e lo rifà se muore. */
export function directPad(signal, onmessage) {
  let p = null, dc = null, id = 0, bornAt = 0, heard = -Infinity, misses = 0;
  const now = () => performance.now();
  async function open() {
    p?.pc.close(); bornAt = now(); heard = -Infinity;
    const mine = ++id, me = p = peer((m) => signal({ ...m, id: mine }));
    const ch = dc = me.pc.createDataChannel('comandi', { ordered: false, maxRetransmits: 0 });
    ch.onopen = () => { if (ch === dc) { heard = now(); misses = 0; } };
    ch.onmessage = (e) => { if (ch === dc) { heard = now(); onmessage(JSON.parse(e.data)); } };
    await me.pc.setLocalDescription(); signal({ sdp: me.pc.localDescription.toJSON(), id: mine });
  }
  const start = () => { misses = 0; again(); }, again = () => { if (globalThis.RTCPeerConnection) open().catch(() => {}); };
  return {
    start,
    /** Chiude il canale: chi esce dalla partita non deve sembrare ancora lì. */
    stop() { id++; p?.pc.close(); p = dc = null; heard = -Infinity; },
    signal(m) { if (m.id !== id || !p) return; (m.sdp ? p.remote(m.sdp) : p.ice(m.ice)).catch(() => {}); },
    alive: () => dc?.readyState === 'open' && now() - heard < 900,
    /** Da quanti millisecondi non si sente il gioco per la via diretta. */
    silence: () => now() - heard,
    send(o) { if (dc?.readyState !== 'open') return false; try { dc.send(JSON.stringify(o)); return true; } catch { return false; } },
    /** Da chiamare ogni tanto: riprova se è muto da un po'. */
    check() { if (now() - Math.max(heard, bornAt) > retry(misses)) { misses++; again(); } },
  };
}

/** Lato gioco: risponde alla proposta di un telefono. */
export function directHost(signal, onmessage) {
  let p = null, id = 0, ch = null;
  return {
    async signal(m) {
      try {
        if (m.sdp) {
          p?.pc.close(); id = m.id; const mine = m.id, me = p = peer((x) => signal({ ...x, id: mine }));
          me.pc.ondatachannel = (e) => { ch = e.channel; const c = ch; c.onmessage = (ev) => { if (typeof ev.data === 'string' && ev.data.length < 4096) onmessage(JSON.parse(ev.data), (o) => c.readyState === 'open' && c.send(JSON.stringify(o))); }; };
          await me.remote(m.sdp); await me.pc.setLocalDescription(); signal({ sdp: me.pc.localDescription.toJSON(), id: mine });
        } else if (m.id === id) await p?.ice(m.ice);
      } catch { /* si resta sul ponte */ }
    },
    send(o) { if (ch?.readyState !== 'open') return false; try { ch.send(JSON.stringify(o)); return true; } catch { return false; } },
    close() { p?.pc.close(); p = null; },
  };
}
