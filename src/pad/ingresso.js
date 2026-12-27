// L'ingresso: prima schermata (Accedi, Registrati), home, impostazioni e personalizzazione del profilo.
// Registrazione, lista dei giocatori e PIN stanno in accesso.js; qui si decide solo che cosa si vede e quando.
import { hue } from '../colori.js';
import { charById } from '../game/characters.js';
import { img } from '../img.js';

/** Il modulo dei profili. Finché non c'è, in sviluppo se ne usa uno finto e nel gioco pubblicato resta l'ingresso di prima. */
export async function findAccounts() {
  const real = import.meta.glob('./accesso.js'), load = real['./accesso.js'];
  if (load) return load();
  return import.meta.env.DEV ? import('./accesso-finto.js') : null;
}

/** `o`: { multi, profile, prefs, login, register, leave } = che cosa fare a ogni pulsante. */
export function makeEntrance(o) {
  const start = document.createElement('main'), home = document.createElement('main'); let busy = false;
  start.id = 'start0'; home.id = 'home'; for (const m of [start, home]) { m.className = 'screen entry'; m.hidden = true; }
  start.innerHTML = `<div class="hero"><img class="cup" src="${img('coppa-campione')}" alt=""><h1>Sgomma</h1><img class="car" src="${img('pilota-volpe')}" alt=""><img class="car" src="${img('pilota-pinguino')}" alt=""></div><p class="lead">Il telefono è il volante. Lo schermo è quello del Mac.</p><div class="doors"><p role="status" hidden></p><button type="button" class="go" data-k="login">Accedi</button><button type="button" class="slab" data-k="register">Registrati</button></div>`;
  home.innerHTML = `<nav><button type="button" class="slab" data-k="profile"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4.500"/><path d="M3.500 21c.6-5 4-7 8.500-7s7.900 2 8.500 7z"/></svg>Profilo</button><button type="button" class="slab" data-k="prefs"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h9M18 6h3M3 12h3M12 12h9M3 18h10M19 18h2M12 6a3 3 0 106 0 3 3 0 10-6 0M6 12a3 3 0 106 0 3 3 0 10-6 0M13 18a3 3 0 106 0 3 3 0 10-6 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>Impostazioni</button></nav><h1>Sgomma</h1><div id="hello"><p id="who"></p><button type="button" data-k="leave">Cambia giocatore</button></div><img class="mine" alt=""><div class="doors"><button type="button" class="go" data-k="multi">Multiplayer</button><button type="button" class="slab" data-k="single" disabled>Single player<small>In arrivo</small></button></div>`;
  for (const m of [start, home]) m.addEventListener('click', async (e) => { const k = e.target.closest('[data-k]')?.dataset.k; if (!k || busy) return; busy = true; try { await o[k]?.(); } finally { busy = false; } });
  document.body.prepend(start, home);
  return {
    screens: { start0: start, home },
    note(text) { const p = start.querySelector('.doors p'); p.textContent = text; p.hidden = !text; },
    greet({ name, char, look }) { const c = hue(char, look?.color) ?? charById(char), w = home.querySelector('#who'); w.textContent = name; w.style.setProperty('--c', c.color); home.querySelector('.mine').src = img(`pilota-${charById(char) ? char : 'volpe'}`); },
  };
}
