// Quanto sono grandi i tasti di gara, e un banco per provarli. I tocchi di prova non arrivano al kart.
const MIN = 80, MAX = 110, BY = 5;
export function banco(root, hold, store, layout, buzz) {
  const scale = () => Math.min(MAX, Math.max(MIN, +store('ff.diametro') || 100));
  const size = document.createElement('div'), panel = document.createElement('details');
  size.className = 'opt feel'; size.id = 'grandi'; panel.className = 'opt'; panel.id = 'banco';
  size.innerHTML = '<b>Quanto sono grandi i tasti</b><div class="step"><button type="button" data-d="-1" aria-label="Tasti più piccoli">−</button><output></output><button type="button" data-d="1" aria-label="Tasti più grandi">+</button></div><small>Vale per i tasti che tocchi in gara.</small>';
  panel.innerHTML = `<summary><b>Prova i comandi</b></summary>
    <div><label>Sterzo<input type="range" min="-100" max="100" value="0"><output>0%</output></label>
    <section><button type="button">Gas</button><button type="button">Freno</button></section></div>
    <small>Prova anche con due dita insieme. In gara il gas è automatico.</small>`;
  root.querySelector('#turn').after(size, panel);
  const [less, more] = size.querySelectorAll('button'), wheel = panel.querySelector('input'), pads = panel.querySelectorAll('button');
  const paint = () => {
    const now = scale(); size.querySelector('output').textContent = `${now}%`; less.disabled = now === MIN; more.disabled = now === MAX;
    panel.querySelector('div').style.flexDirection = hold.swap ? 'row-reverse' : 'row';
    for (const b of pads) b.style.width = b.style.height = `${now * 0.72}px`;
    panel.querySelector('output').textContent = `${Math.round(+wheel.value * hold.turn / 100)}%`;
  };
  for (const b of [less, more]) b.onclick = () => { store('ff.diametro', String(Math.min(MAX, Math.max(MIN, scale() + b.dataset.d * BY)))); buzz(12); paint(); layout(); };
  panel.ontoggle = () => { paint(); if (panel.open) panel.scrollIntoView({ block: 'nearest' }); };
  wheel.oninput = paint; wheel.onchange = () => { wheel.value = 0; paint(); }; // lasciato, torna dritto come il volante
  for (const b of pads) {
    b.onpointerdown = (e) => { b.setPointerCapture(e.pointerId); b.classList.add('attivo'); buzz(25); };
    b.onlostpointercapture = () => b.classList.remove('attivo');
  }
  root.addEventListener('click', () => queueMicrotask(paint)); paint();
  return () => scale() / 100;
}
