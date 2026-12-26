// La cartolina della serata: titolo, classifica, momento più buffo e premi su un'immagine, da mandare in chat.
import postcard from '../contenuti/cartolina.json' with { type: 'json' };

export async function drawCard(st, bg) {
  const W = 1080, H = 1920, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H;
  const pic = new Image(); pic.src = bg; await pic.decode(); await document.fonts.load("60px 'Lilita One'");
  x.drawImage(pic, 0, 0, W, H);
  const font = (n, f = "'Lilita One'") => { x.font = `${n}px ${f}`; }, fit = (t, size, max, f) => { do font(size--, f); while (x.measureText(t).width > max && size > 20); x.fillText(t, x.textAlign === 'center' ? W / 2 : 110, y); };
  let y = 1105; x.fillStyle = '#ffd21f'; x.textAlign = 'center';
  // Lo stesso titolo per tutti i telefoni della serata: dipende dal giorno e da chi è in testa.
  const seed = [...(new Date().toDateString() + st.rank[0].name)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7); fit(postcard.titoli[seed % postcard.titoli.length], 74, 940); x.fillStyle = '#fff6e2';
  y = 1160;
  fit(new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }), 40, 900);
  y = 1245; const rows = st.rank.slice(0, st.given?.length ? 4 : 8);
  rows.forEach((r, i) => {
    x.fillStyle = i ? '#363b48' : '#ffd21f'; x.beginPath(); x.roundRect(90, y - 58, W - 180, 78, 22); x.fill(); x.fillStyle = i ? '#fff6e2' : '#16181d';
    x.textAlign = 'left'; fit(`${i + 1}º  ${r.name}`, 50, 640); x.textAlign = 'right'; font(50); x.fillText(`${r.pts}`, W - 125, y); y += 90;
  });
  x.textAlign = 'center'; y += 20;
  if (st.fun) { x.fillStyle = '#ffd21f'; fit(st.fun, 42, 940); y += 62; }
  for (const g of (st.given ?? []).slice(0, st.fun ? 3 : 4)) { x.fillStyle = '#fff6e2'; fit(`${g.titolo}: ${g.name}`, 42, 900); y += 58; }
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/png')), file = new File([blob], 'serata-sgomma.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
