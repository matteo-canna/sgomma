// L'ingresso: prima schermata (Accedi, Registrati), home, impostazioni e personalizzazione del profilo.
// Registrazione, lista dei giocatori e PIN stanno in accesso.js; qui si decide solo che cosa si vede e quando.
import './ingresso.css';
import { hue } from '../colori.js';
import { charById } from '../game/characters.js';
import { img } from '../img.js';

/** Il modulo dei profili. Finché non c'è, in sviluppo se ne usa uno finto e nel gioco pubblicato resta l'ingresso di prima. */
export async function findAccounts() {
  const real = import.meta.glob('./accesso.js'), load = real['./accesso.js'];
  if (load) return load();
  return import.meta.env.DEV ? import('./accesso-finto.js') : null;
}

const calm = matchMedia('(prefers-reduced-motion: reduce)');
let film = null; // il video si scarica una volta sola, intero: così parte anche dove il server non sa mandarlo a pezzi
function loadFilm() {
  film ??= fetch('/demo.mp4').then((r) => { if (!r.ok || !/video|octet/.test(r.headers.get('content-type') ?? '')) throw new Error('niente video'); return r.blob(); }).then((b) => URL.createObjectURL(new Blob([b], { type: 'video/mp4' }))).catch(() => { film = null; return null; });
  return film;
}
/** Titolo e demo: uguali nella prima schermata e nella home. Senza video resta la foto. */
const MARQUEE = `<h1>Sgomma</h1><div class="demo"><img src="${img('demo')}" alt="Kart in gara su Sgomma"><video muted loop playsinline preload="none" aria-hidden="true" tabindex="-1" hidden></video></div>`;
async function roll(main, on) {
  const v = main.querySelector('video'); if (!on || calm.matches) return v.pause();
  if (!v.src) { const src = await loadFilm(); if (!src) return; v.src = src; v.onplaying = () => { v.hidden = false; }; }
  if (!main.hidden) v.play().catch(() => {}); // risparmio energetico: resta la foto
}

/** `o`: { multi, profile, prefs, login, register, leave } = che cosa fare a ogni pulsante. */
export function makeEntrance(o) {
  const start = document.createElement('main'), home = document.createElement('main'); let busy = false;
  start.id = 'start0'; home.id = 'home'; for (const m of [start, home]) { m.className = 'screen entry'; m.hidden = true; }
  start.innerHTML = `${MARQUEE}<div class="doors"><p role="status" hidden></p><button type="button" class="go" data-k="login">Accedi</button><button type="button" class="slab" data-k="register">Registrati</button></div>`;
  home.innerHTML = `<nav><button type="button" class="slab" data-k="profile"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4.500"/><path d="M3.500 21c.6-5 4-7 8.500-7s7.900 2 8.500 7z"/></svg>Profilo</button><button type="button" class="slab" data-k="prefs"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h9M18 6h3M3 12h3M12 12h9M3 18h10M19 18h2M12 6a3 3 0 106 0 3 3 0 10-6 0M6 12a3 3 0 106 0 3 3 0 10-6 0M13 18a3 3 0 106 0 3 3 0 10-6 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>Impostazioni</button></nav>${MARQUEE}<div id="hello"><p id="who"></p><button type="button" data-k="leave">Cambia giocatore</button></div><div class="doors"><button type="button" class="go" data-k="single" disabled>Single player<small>In arrivo</small></button><button type="button" class="go" data-k="multi">Multiplayer</button></div>`;
  for (const m of [start, home]) m.addEventListener('click', async (e) => { const k = e.target.closest('[data-k]')?.dataset.k; if (!k || busy) return; busy = true; try { await o[k]?.(); } finally { busy = false; } });
  document.body.prepend(start, home);
  document.addEventListener('visibilitychange', () => { for (const m of [start, home]) if (!m.hidden) roll(m, !document.hidden); });
  return {
    screens: { start0: start, home },
    /** Dopo ogni cambio di schermata: il video gira solo dove si vede. */
    awake() { for (const m of [start, home]) roll(m, !m.hidden); },
    note(text) { const p = start.querySelector('.doors p'); p.textContent = text; p.hidden = !text; },
    greet({ name, char, look }) { const c = hue(char, look?.color) ?? charById(char), w = home.querySelector('#who'); w.textContent = name; w.style.setProperty('--c', c.color); w.style.setProperty('--edge', c.id === 'nero' ? '#fff6e2' : '#16181d'); },
  };
}
