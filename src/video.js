// Il video dell'arrivo: registra il replay con nome e pista scritti sopra, pronto da salvare o da mandare ai telefoni.
const W = 1280, H = 720, KINDS = ['video/mp4;codecs=avc1.4D401F,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4;codecs=avc1.42E01F', 'video/webm;codecs=vp9,opus', 'video/webm'];
/** Byte per pezzo: con il testo attorno sta sotto i 4 KB che il ponte accetta. */
export const PIECE = 2100;
export const kindOf = (can) => KINDS.find(can) ?? null;

export function makeFilmer(screen, sound) {
  let now = null;
  return {
    /** `title` grande, `note` piccola. Se il computer non sa registrare non succede nulla. */
    start(title, note) {
      const kind = globalThis.MediaRecorder && kindOf((k) => MediaRecorder.isTypeSupported(k)); if (!kind || now) return;
      const c = document.createElement('canvas'); c.width = W; c.height = H; const stream = c.captureStream(30), ears = kind.includes('mp4a') || kind.includes('opus') ? sound() : null; for (const t of ears?.getAudioTracks() ?? []) stream.addTrack(t);
      const rec = new MediaRecorder(stream, { mimeType: kind, videoBitsPerSecond: 3.2e6, audioBitsPerSecond: 96e3 }), parts = []; rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
      now = { x: c.getContext('2d'), rec, parts, title, note, kind, stream, at: performance.now() }; rec.start(500);
    },
    /** Subito dopo ogni fotogramma del gioco. */
    frame(action) {
      if (!now) return; const { x, title, note } = now, sw = screen.width, sh = screen.height, k = Math.max(W / sw, H / sh); x.drawImage(screen, (W - sw * k) / 2, (H - sh * k) / 2, sw * k, sh * k);
      const write = (t, size, px, py, fill, align = 'left') => { x.font = `${size}px 'Folle'`; x.textAlign = align; x.lineJoin = 'round'; x.lineWidth = size * 0.24; x.strokeStyle = '#16181d'; x.strokeText(t, px, py); x.fillStyle = fill; x.fillText(t, px, py); };
      write('Formula Folle', 58, 40, 82, '#ffd21f'); write(action ?? title, 60, 40, H - 84, '#ffffff'); write(action ? 'Pianeta Formula' : note, 34, 40, H - 38, '#ffd21f');
    },
    /** Chiude. Restituisce { type, bytes } o null se è durato troppo poco. */
    async stop() {
      const n = now; now = null; if (!n) return null; const long = performance.now() - n.at > 2500; if (n.rec.state !== 'inactive') await new Promise((ok) => { n.rec.onstop = ok; n.rec.stop(); }); for (const t of n.stream.getTracks()) t.stop();
      const type = n.kind.split(';')[0], blob = new Blob(n.parts, { type }); return long && blob.size > 2e4 ? { type, bytes: new Uint8Array(await blob.arrayBuffer()) } : null;
    },
  };
}
export const fileName = (type) => `formula-folle-arrivo.${type.includes('mp4') ? 'mp4' : 'webm'}`;
export const pieces = (bytes) => Math.ceil(bytes.length / PIECE);
export const piece = (bytes, i) => btoa(String.fromCharCode(...bytes.subarray(i * PIECE, (i + 1) * PIECE)));
