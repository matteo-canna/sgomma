// Piccoli gesti dell'interfaccia: far ripartire un'animazione, far salire un numero.
const calm = matchMedia('(prefers-reduced-motion:reduce)');

/** Fa ripartire l'animazione legata alla classe `name`; `drop` = classi da togliere prima. */
export function kick(el, name, drop = [name]) { el.classList.remove(...drop); void el.offsetWidth; el.classList.add(name); }

/** I numeri salgono da zero al loro valore. */
export function countUp(list, ms = 900) {
  if (calm.matches) return;
  for (const el of list) {
    const end = Number(el.textContent), from = performance.now(); if (!Number.isFinite(end) || !end) continue;
    const go = (now) => { const f = Math.min(1, (now - from) / ms); el.textContent = Math.round(end * (1 - (1 - f) ** 3)); if (f < 1 && el.isConnected) requestAnimationFrame(go); }; go(from);
  }
}
