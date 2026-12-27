// La cartolina della serata: titolo, classifica, momento più buffo e premi su un'immagine, da mandare in chat.
import { img } from '../img.js';
import postcard from '../contenuti/cartolina.json' with { type: 'json' };

/** `space`: disegna il pianeta sulla cartolina, se c'è. */
export async function drawCard(st, space = null) {
  const W = 1080, H = 1920, P = 90, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H; await document.fonts.load("500 60px 'Saira Variable'");
  const sky = x.createLinearGradient(0, 0, W * 0.6, H); sky.addColorStop(0, '#13202f'); sky.addColorStop(0.55, '#080b11'); sky.addColorStop(1, '#050608'); x.fillStyle = sky; x.fillRect(0, 0, W, H); space?.(x, { w: W, h: H, x: W / 2, y: 1240, r: 640 });
  const shade = x.createLinearGradient(0, 700, 0, 1180); shade.addColorStop(0, 'rgb(7 9 14 / 0)'); shade.addColorStop(1, 'rgb(7 9 14 / .97)'); x.fillStyle = shade; x.fillRect(0, 700, W, H - 700);
  const win = st.rank[0], kart = new Image(); kart.src = img(`pilota-${win.char ?? st.you?.char ?? 'volpe'}`); await kart.decode().then(() => x.drawImage(kart, 60, 260, 960, 754)).catch(() => {});
  x.textBaseline = 'alphabetic'; const write = (t, px, y, size, color = '#eef1f5', weight = 500, max = W - P * 2, side = 'left') => { do x.font = `${weight} ${size--}px 'Saira Variable'`; while (x.measureText(t).width > max && size > 20); x.fillStyle = color; x.textAlign = side; x.fillText(t, px, y); };
  // Lo stesso titolo per tutti i telefoni della serata: dipende dal giorno e da chi è in testa.
  const seed = [...(new Date().toDateString() + win.name)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  write('Formula Folle', P, 170, 92); write(new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }), P, 226, 36, '#98a2af', 400); write(postcard.titoli[seed % postcard.titoli.length], P, 1130, 76);
  let y = 1215; const rows = st.rank.slice(0, st.given?.length ? 4 : 7);
  rows.forEach((r, i) => { x.fillStyle = i ? 'rgb(255 255 255 / .2)' : '#ffffff'; x.fillRect(P, y - 8, W - P * 2, i ? 1 : 3); write(`${i + 1}`, P, y + 52, 46, '#98a2af', 300); write(r.name, P + 80, y + 52, 46, '#eef1f5', i ? 400 : 600, 620); write(`${r.pts}`, W - P, y + 52, 46, '#eef1f5', i ? 300 : 600, 200, 'right'); y += 78; });
  y += 44; if (st.fun) { write(st.fun, P, y, 36); y += 52; } for (const g of (st.given ?? []).slice(0, st.fun ? 3 : 4)) { write(`${g.titolo}: ${g.name}`, P, y, 34, '#c3cad4', 400); y += 48; }
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/png')), file = new File([blob], 'serata-formula-folle.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
