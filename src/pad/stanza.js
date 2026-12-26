// Trovare la stanza: dal codice scritto a mano, o dal QR letto con la fotocamera.
const OK = /^[A-HJ-NP-Z2-9]{6}$/;
export const isCode = (c) => OK.test(c);
/** Solo lettere e cifre che un codice può avere: niente I, O, 0 e 1, che si confondono. */
export const cleanCode = (t) => String(t).toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, '').slice(0, 6);
const HOME = /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|169\.254\.)[\d.]+(?::\d+)?$/;

/** Che cosa c'è nel QR: { code } per questa stessa pagina, { code, go } per un Mac sulla rete di casa, null se non è di Sgomma. */
export function readQr(text, here) {
  if (isCode(text)) return { code: text };
  let u; try { u = new URL(text); } catch { return null; }
  const code = u.searchParams.get('r') ?? ''; if (!/^\/pad(?:\.html)?$/.test(u.pathname) || !isCode(code)) return null;
  if (u.host === here && /^https?:$/.test(u.protocol)) return { code };
  return u.protocol === 'http:' && HOME.test(u.host) ? { code, go: `http://${u.host}/pad?r=${code}` } : null;
}

/** La fotocamera cerca un QR finché non ne trova uno buono: `found(testo)` restituisce vero per fermarla. */
export async function scan(video, found) {
  const cam = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
  let on = true, timer; const stop = () => { on = false; clearTimeout(timer); for (const t of cam.getTracks()) t.stop(); video.srcObject = null; };
  try {
    video.srcObject = cam; await video.play();
    // Safari su iPhone non sa leggere i QR da solo: si scarica il lettore, e solo quando serve.
    let quick = null; try { if ((await globalThis.BarcodeDetector?.getSupportedFormats?.())?.includes('qr_code')) quick = new BarcodeDetector({ formats: ['qr_code'] }); } catch { /* si usa l'altro */ }
    const slow = quick ? null : (await import('jsqr')).default, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    const read = async () => {
      if (quick) return (await quick.detect(video))[0]?.rawValue;
      const w = video.videoWidth, h = video.videoHeight, k = Math.min(1, 640 / Math.max(w, h)); if (!w) return null; c.width = w * k; c.height = h * k; x.drawImage(video, 0, 0, c.width, c.height);
      const d = x.getImageData(0, 0, c.width, c.height); return slow(d.data, d.width, d.height, { inversionAttempts: 'dontInvert' })?.data;
    };
    const look = async () => { if (!on) return; const t = await read().catch(() => null); if (!on) return; if (t && found(t)) return stop(); timer = setTimeout(look, 130); };
    look();
  } catch (e) { stop(); throw e; }
  return stop;
}
