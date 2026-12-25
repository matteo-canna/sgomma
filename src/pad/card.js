// La cartolina della serata: classifica e premi su un'immagine, da mandare in chat.
export async function drawCard(st, bg) {
  const W = 1080, H = 1920, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H;
  const pic = new Image(); pic.src = bg; await pic.decode(); await document.fonts.load("60px 'Lilita One'");
  x.drawImage(pic, 0, 0, W, H);
  const font = (n, f = "'Lilita One'") => { x.font = `${n}px ${f}`; }, fit = (t, size, max, f) => { do font(size--, f); while (x.measureText(t).width > max && size > 20); x.fillText(t, x.textAlign === 'center' ? W / 2 : 110, y); };
  let y = 1090; x.fillStyle = '#ffd21f'; x.textAlign = 'center';
  fit(new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }), 56, 900);
  y = 1190; const rows = st.rank.slice(0, st.given?.length ? 4 : 8);
  rows.forEach((r, i) => {
    x.fillStyle = i ? '#2a2f3b' : '#ffd21f'; x.beginPath(); x.roundRect(90, y - 58, W - 180, 78, 22); x.fill(); x.fillStyle = i ? '#fff6e2' : '#16181d';
    x.textAlign = 'left'; fit(`${i + 1}º  ${r.name}`, 50, 640); x.textAlign = 'right'; font(50); x.fillText(`${r.pts}`, W - 125, y); y += 90;
  });
  x.textAlign = 'center'; y += 20;
  for (const g of (st.given ?? []).slice(0, 4)) { x.fillStyle = '#fff6e2'; fit(`${g.titolo}: ${g.name}`, 42, 900); y += 58; }
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/png')), file = new File([blob], 'serata-sgomma.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
