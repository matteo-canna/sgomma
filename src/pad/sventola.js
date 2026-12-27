// La bandiera a scacchi di un tasto sventola quando lo si preme, e continua finché lo si tiene premuto. Un tocco svelto fa comunque un giro intero.
let held = null;
const stop = (b) => b.classList.remove('sventola');
export function wave(root = document) {
  root.addEventListener('pointerdown', (e) => { const b = e.target.closest?.('.go,.slab'); if (!b || b.disabled) return; held = b; b.classList.add('sventola'); }, { passive: true });
  for (const k of ['pointerup', 'pointercancel']) root.addEventListener(k, () => { held = null; }, { passive: true });
  // A fine giro si ferma, se il dito non c'è più. Anche se la pagina si nasconde a metà.
  for (const k of ['animationiteration', 'animationend', 'animationcancel']) root.addEventListener(k, (e) => { if (e.animationName === 'sventola' && (k !== 'animationiteration' || e.target !== held)) stop(e.target); });
}
