// Trovare la stanza: dal codice scritto a mano, o dal QR letto con la fotocamera.
const OK = /^[A-HJ-NP-Z2-9]{6}$/;
export const isCode = (c) => OK.test(c);
/** Solo lettere e cifre che un codice può avere: niente I, O, 0 e 1, che si confondono. */
export const cleanCode = (t) => String(t).toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, '').slice(0, 6);
const HOME = /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|169\.254\.)[\d.]+(?::\d+)?$/;

/** Che cosa c'è nel QR: { code } per questa stessa pagina, { code, go } per un Mac sulla rete di casa, null se non è di Formula Folle. */
export function readQr(text, here) {
  if (isCode(text)) return { code: text };
  let u; try { u = new URL(text); } catch { return null; }
  const code = u.searchParams.get('r') ?? ''; if (!/^\/pad(?:\.html)?$/.test(u.pathname) || !isCode(code)) return null;
  if (u.host === here && /^https?:$/.test(u.protocol)) return { code };
  return u.protocol === 'http:' && HOME.test(u.host) ? { code, go: `http://${u.host}/pad?r=${code}` } : null;
}

/** Il centro del riquadro nella pagina, in parti dello schermo: lo zoom ingrandisce da lì. */
export const AIM = { x: 0.5, y: 0.42 };
/** Quanto zoom fa la fotocamera (`lens`): fin dove arriva, partendo da `base`. Il resto lo fa la pagina ingrandendo l'immagine. */
export const lensFor = (f, base, caps) => (caps ? Math.min(caps.max, Math.max(caps.min, base * f)) : base);
/** La parte del video che si vede con l'ingrandimento z, quando il video riempie uno schermo W×H: è lì che si cerca il QR. */
export function cropFor(w, h, W, H, z) {
  if (z <= 1 || !W || !H) return [0, 0, w, h];
  const s = Math.max(W / w, H / h), vw = W / s, vh = H / s; return [(w - vw) / 2 + vw * AIM.x * (1 - 1 / z), (h - vh) / 2 + vh * AIM.y * (1 - 1 / z), vw / z, vh / z];
}
export const MAX_ZOOM = 6;

/** La fotocamera cerca un QR finché non ne trova uno buono: `found(testo)` restituisce vero per fermarla. Dà { stop, zoom }: `zoom(f)` ingrandisce da 1 a MAX_ZOOM e dice quanto ha preso. */
export async function scan(video, found) {
  const cam = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
  let on = true, timer; const stop = () => { on = false; clearTimeout(timer); for (const t of cam.getTracks()) t.stop(); video.srcObject = null; video.style.transform = ''; };
  const track = cam.getVideoTracks()[0]; let caps = null, base = 1; try { const k = track.getCapabilities?.().zoom; if (k?.max > k?.min) { caps = k; base = track.getSettings().zoom || 1; } } catch { /* zoom solo nella pagina */ }
  let want = 1, lens = base, z = 1, busy = false;
  const paint = () => { z = Math.max(1, (base * want) / lens); video.style.transform = z > 1 ? `scale(${z})` : ''; };
  // Una richiesta alla volta: mentre la fotocamera si muove, l'immagine ingrandita riempie il ritardo.
  const drive = async () => { if (busy) return; busy = true; while (on && caps) { const to = lensFor(want, base, caps); if (Math.abs(to - lens) < 0.01) break; try { await track.applyConstraints({ advanced: [{ zoom: to }] }); lens = to; } catch { caps = null; } paint(); } busy = false; };
  const zoom = (f) => { want = Math.min(MAX_ZOOM, Math.max(1, f)); paint(); drive(); return want; };
  try {
    video.srcObject = cam; await video.play();
    // Safari su iPhone non sa leggere i QR da solo: si scarica il lettore, e solo quando serve.
    let quick = null; try { if ((await globalThis.BarcodeDetector?.getSupportedFormats?.())?.includes('qr_code')) quick = new BarcodeDetector({ formats: ['qr_code'] }); } catch { /* si usa l'altro */ }
    const slow = quick ? null : (await import('jsqr')).default, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    const read = async () => {
      if (quick && z <= 1) return (await quick.detect(video))[0]?.rawValue; if (!video.videoWidth) return null;
      const [sx, sy, w, h] = cropFor(video.videoWidth, video.videoHeight, video.clientWidth, video.clientHeight, z), k = Math.min(1, 640 / Math.max(w, h)); c.width = w * k; c.height = h * k; x.drawImage(video, sx, sy, w, h, 0, 0, c.width, c.height); if (quick) return (await quick.detect(c))[0]?.rawValue;
      const d = x.getImageData(0, 0, c.width, c.height); return slow(d.data, d.width, d.height, { inversionAttempts: 'dontInvert' })?.data;
    };
    const look = async () => { if (!on) return; const t = await read().catch(() => null); if (!on) return; if (t && found(t)) return stop(); timer = setTimeout(look, 130); };
    look();
  } catch (e) { stop(); throw e; }
  return { stop, zoom };
}
