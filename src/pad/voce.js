// I suoni che escono dal telefono: motore MK-Studio calibrato per altoparlanti smartphone
// (passa-alto anti-distorsione + limiter morbido + suoni Mario Kart nitidi per UI e gara).
import SOUNDS from '../contenuti/telefono.json' with { type: 'json' };
import { buildBank } from '../game/mkSounds.js';
import { makeStudio } from '../game/synth.js';

/** Mappa evento -> nome suono. */
const FOR = {
  // Gara & Formula/MotoGP
  hit: 'colpo', shrink: 'shrink', dizzy: 'dizzy', paint: 'paint', glue: 'impiccicato',
  blown: 'folata', robbed: 'rubato', crownlost: 'coronapersa', starlost: 'stellapersa',
  dispetto: 'dispetto', spud: 'patata', bump: 'botto', boost: 'turbo',
  elettrico: 'elettrico', scarica: 'scarica', verde: 'verde', viola: 'viola',
  push: 'spinta', crown: 'corona', star: 'stella', steal: 'preso', regalo: 'regalo', block: 'block',
  alert: 'avviso', n3: 'conto3', n2: 'conto2', n1: 'conto1', via: 'via',
  ready: 'pronto-oggetto', up: 'sorpasso', use: 'usa', horn: 'clacson',
  code: 'codice', pickup: 'scatola', land: 'atterra', tow: 'scia', mini: 'avviso', empty: 'vuoto',
  // UI & Menu telefono
  tap: 'tocco', confirm: 'conferma', cancel: 'annulla', error: 'errore',
  on: 'on', off: 'off', open: 'apri', close: 'chiudi',
  pick: 'scelta', stepUp: 'sceltaSu', stepDown: 'sceltaGiu',
  dice: 'dado', color: 'colore', kart: 'garage-kart', part: 'garage-parte',
  login: 'accedi', logo: 'logo', backspace: 'cancella',
  digit0: 'cifra0', digit1: 'cifra1', digit2: 'cifra2', digit3: 'cifra3', digit4: 'cifra4', digit5: 'cifra5',
};

/** Ogni oggetto e ogni pilota ha il suo suono dedicato. */
const nameOf = (what) => {
  if (!what) return undefined;
  if (FOR[what]) return FOR[what];
  if (what.startsWith('use-')) return SOUNDS[`usa-${what.slice(4)}`] ? `usa-${what.slice(4)}` : 'usa';
  if (what.startsWith('horn-')) return `clacson-${what.slice(5)}`;
  return undefined;
};

/** Mappa verso i nomi del banco MK-Studio. */
const BANK_ALIAS = {
  colpo: 'hit', botto: 'tamponamento', turbo: 'boost',
  atterra: 'land', scia: 'tow', conto: 'conto3', premio: 'premio',
  usa: 'conferma',
};

export function makeVoice(on = true) {
  const studio = makeStudio({ phone: true, gain: 0.72 });
  const bank = buildBank(studio);
  let at0 = -1;
  const last = {};

  return {
    get on() { return on; },
    set on(v) { on = v; },
    /** Safari lascia suonare solo dopo un tocco: va chiamata dentro un tocco. */
    wake() { if (on) studio.wake(); },
    play(what) {
      const name = nameOf(what);
      const fn = name ? (bank[name] ?? bank[BANK_ALIAS[name]]) : null;
      if (!on || !fn || !studio.ready()) return false;
      const now = studio.ctx.currentTime;
      const gap = name.startsWith('cifra') || name === 'tocco' ? 0.045 : 0.1;
      if (now - (last[name] ?? -1) < gap) return false;
      last[name] = now;
      at0 = performance.now();
      fn();
      return true;
    },
    /** Quando è partito l'ultimo suono. */
    get since() { return at0; },
  };
}

const BACK_RE = /\b(indietro|annulla|chiudi|esci|cambia giocatore)\b/i;
/** Decide il suono UI corretto per un pulsante del telefono. */
export function uiCue(btn) {
  if (!btn) return 'tap';
  if (btn.disabled) return 'error';
  const id = btn.id ?? '', cls = btn.classList, k = btn.dataset?.k ?? '', txt = (btn.textContent ?? '').trim();
  if (btn.getAttribute('role') === 'switch') return btn.getAttribute('aria-checked') === 'true' ? 'on' : 'off';
  if (cls.contains('back') || cls.contains('shut') || cls.contains('undo') || k === 'leave' || /^(toHome|prefsClose|cupsClose|unscan|change)$/.test(id) || BACK_RE.test(txt)) return 'cancel';
  if (cls.contains('go') || id === 'start' || id === 'enter' || id === 'shoot') return 'confirm';
  if (btn.closest('.seg, #tabs, .tiles, #modes, #tracks, .maps, .planets')) return 'pick';
  return 'tap';
}

export const heard = (what) => nameOf(what) ?? null;
