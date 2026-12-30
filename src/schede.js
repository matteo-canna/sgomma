// Le schede delle mappe di un pianeta, da scorrere, e il gesto che le apre: tenere premuto.
import './schede.css';
import { danger, howMany, mapsOf, traits } from './game/pianeti.js';
import { img } from './img.js';

/** Un tocco fa `tap`, tenere premuto mezzo secondo fa `hold`. Col mouse vale anche il tasto destro; dalla tastiera, il tasto menu. */
export function holdable(el, tap, hold) {
  let timer = null, held = false, x = 0, y = 0; const stop = () => { clearTimeout(timer); timer = null; el.classList.remove('holding'); };
  const open = () => { stop(); if (held) return; held = true; hold(); };
  el.addEventListener('pointerdown', (e) => { held = false; x = e.clientX; y = e.clientY; stop(); if (e.button) return; el.classList.add('holding'); timer = setTimeout(open, 480); });
  el.addEventListener('pointermove', (e) => { if (Math.hypot(e.clientX - x, e.clientY - y) > 12) stop(); }); // sta scorrendo
  for (const t of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(t, stop);
  el.addEventListener('contextmenu', (e) => { e.preventDefault(); open(); });
  el.addEventListener('click', () => { if (held) { held = false; return; } tap(); });
}

/** Apre le schede; restituisce la funzione che le chiude. */
export function openMaps(planet) {
  document.getElementById('maps')?.querySelector('.shut').click(); const box = document.createElement('div'), back = document.activeElement; box.id = 'maps'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', `Le mappe di ${planet.nome}`); const all = mapsOf(planet);
  box.innerHTML = `<header><div><h2></h2><p></p></div><button type="button" class="shut" aria-label="Chiudi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></header><ol tabindex="0">${all.map((m, i) => `<li><div style="background-image:url(${img(m.id)})"><small>${i + 1} di ${all.length}</small></div><div><h3></h3><div class="tags">${traits(m).map(() => '<b></b>').join('')}</div><p></p><p></p></div></li>`).join('')}</ol>`;
  box.querySelector('h2').textContent = planet.nome; box.querySelector('header p').textContent = howMany(planet, 'pista', 'piste') + (all.length > 3 ? ': scorrete per vederle tutte' : '');
  [...box.querySelectorAll('ol > li')].forEach((li, i) => { const m = all[i], [a, b] = li.querySelectorAll('p'); li.querySelector('h3').textContent = m.name; a.textContent = m.testo; b.textContent = `${danger(m)}.`; li.querySelectorAll('.tags b').forEach((e, j) => { e.textContent = traits(m)[j]; }); });
  const behind = [...document.body.children].filter((e) => !e.inert), close = () => { removeEventListener('keydown', key, true); box.remove(); for (const e of behind) e.inert = false; back?.focus?.({ preventScroll: true }); }, list = box.querySelector('ol');
  function key(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); close(); } }
  addEventListener('keydown', key, true); box.addEventListener('contextmenu', (e) => e.preventDefault()); box.querySelector('.shut').onclick = close;
  // Il dito che ha aperto la finestra si sta ancora alzando: quel tocco non la deve richiudere.
  const born = performance.now(); box.onclick = (e) => { if ((e.target === box || e.target === list) && performance.now() - born > 500) close(); };
  for (const e of behind) e.inert = true; document.body.append(box); box.querySelector('.shut').focus({ preventScroll: true }); return close;
}
