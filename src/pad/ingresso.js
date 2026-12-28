// L'ingresso: prima schermata (Accedi, Registrati), home, impostazioni e personalizzazione del profilo.
// Registrazione, lista dei giocatori e PIN stanno in accesso.js; qui si decide solo che cosa si vede e quando.
import { hue } from '../colori.js';
import { charById } from '../game/characters.js';
import { mountTitle } from '../titolo.js';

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
  start.innerHTML = `<h1>Formula Folle</h1><div class="doors"><p role="status" hidden></p><button type="button" class="go" data-k="login">Accedi</button><button type="button" class="slab" data-k="register">Registrati</button></div>`;
  home.innerHTML = `<nav class="cima"><button type="button" class="slab" data-k="profile">Profilo</button><button type="button" class="slab" data-k="prefs">Impostazioni</button></nav><h1>Formula Folle</h1><div class="doors"><button type="button" class="go" data-k="multi">Multiplayer</button><button type="button" class="slab" data-k="single" disabled>Single player<small>In arrivo</small></button></div><div id="hello"><p id="who"></p><button type="button" data-k="leave">Cambia giocatore</button></div>`;
  mountTitle(start.querySelector('h1'), 'hero');
  mountTitle(home.querySelector('h1'), 'hero');
  for (const m of [start, home]) m.addEventListener('click', async (e) => { const k = e.target.closest('[data-k]')?.dataset.k; if (!k || busy) return; busy = true; try { await o[k]?.(); } finally { busy = false; } });
  document.body.prepend(start, home);
  return {
    screens: { start0: start, home },
    note(text) { const p = start.querySelector('.doors p'); p.textContent = text; p.hidden = !text; },
    greet({ name, char, look }) { const c = hue(char, look?.color) ?? charById(char), w = home.querySelector('#who'); w.textContent = name; w.style.setProperty('--c', c.color); },
  };
}
